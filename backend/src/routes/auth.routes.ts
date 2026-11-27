import { Router } from 'express';
import { GmailService } from '../services/gmail.service';
import { logger } from '../utils/logger';
import prisma from '../utils/prisma';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import Razorpay from 'razorpay';
import { requireAuth, AuthenticatedRequest } from '../middleware/auth';
import { hasActiveSubscription } from '../middleware/paid';
import {
  getAdminPasscode,
  getFrontendUrl,
  getJwtSecret,
  getSuperAdminCredentials,
  isConfiguredAdminEmail,
  PLAN_CATALOG,
  PlanKey,
} from '../config/env';

const router = Router();

// Helper to encode state object to base64
function encodeState(data: any): string {
  return Buffer.from(JSON.stringify(data)).toString('base64');
}

// Helper to decode base64 state string
function decodeState(stateStr: string): any {
  try {
    const jsonStr = Buffer.from(stateStr, 'base64').toString('utf8');
    return JSON.parse(jsonStr);
  } catch (err) {
    if (stateStr === 'login') {
      return { action: 'login' };
    }
    const num = Number(stateStr);
    if (!isNaN(num)) {
      return { userId: num };
    }
    return {};
  }
}

// Retrieve Gmail authentication URL
router.get('/url', (req, res) => {
  try {
    const action = req.query.action as string;
    const origin = (req.query.origin as string) || getFrontendUrl();

    if (action === 'login') {
      const state = encodeState({ action: 'login', origin });
      const url = GmailService.getAuthUrl(state);
      return res.json({ url });
    }

    // Connect Gmail inside settings requires requireAuth
    requireAuth(req as any, res as any, async () => {
      try {
        const userId = (req as any).user!.id;
        const user = await prisma.user.findUnique({ where: { id: userId } });
        if (!user) {
          return res.status(404).json({ error: 'User not found' });
        }
        const { hasAccess } = hasActiveSubscription(user);
        if (!hasAccess) {
          return res.status(403).json({
            error: 'Upgrade required: your free trial has expired. Please subscribe to link your Gmail account.',
          });
        }
        const state = encodeState({ userId, origin });
        const url = GmailService.getAuthUrl(state);
        res.json({ url });
      } catch (err: any) {
        res.status(500).json({ error: err.message || 'Failed to generate OAuth URL' });
      }
    });
  } catch (error: any) {
    res.status(500).json({ error: 'Failed to generate OAuth URL' });
  }
});

// OAuth Callback from Google redirect (public callback)
router.get('/callback', async (req, res) => {
  const code = req.query.code as string;
  const state = req.query.state as string;
  const defaultOrigin = getFrontendUrl();

  if (!code) {
    await logger.error('OAUTH', 'Google OAuth callback received without a code parameter');
    return res.redirect(`${defaultOrigin}/?error=no_code`);
  }

  const stateData = decodeState(state);
  const redirectOrigin = stateData.origin || defaultOrigin;

  try {
    if (stateData.action === 'login') {
      // 1. SIGN IN / SIGN UP FLOW
      const { email } = await GmailService.getEmailFromCode(code);
      const normalizedEmail = email.trim().toLowerCase();

      let user = await prisma.user.findUnique({
        where: { email: normalizedEmail },
      });

      const isAdminEmail = isConfiguredAdminEmail(normalizedEmail);

      if (!user) {
        const trialEndsAt = new Date();
        trialEndsAt.setDate(trialEndsAt.getDate() + 3);

        user = await prisma.user.create({
          data: {
            email: normalizedEmail,
            paid: isAdminEmail,
            role: isAdminEmail ? 'admin' : 'paid_user',
            trialEndsAt,
          },
        });
      } else if (isAdminEmail && user.role !== 'admin' && user.role !== 'super_admin') {
        user = await prisma.user.update({
          where: { id: user.id },
          data: { role: 'admin', paid: true },
        });
      }

      const token = jwt.sign({ id: user.id, role: user.role }, getJwtSecret(), { expiresIn: '365d' });
      return res.redirect(`${redirectOrigin}/?token=${token}`);
    } else {
      // 2. CONNECT GMAIL ACCOUNT FLOW
      const userId = stateData.userId;
      if (!userId) {
        return res.redirect(`${redirectOrigin}/settings?error=missing_user_state`);
      }
      const user = await prisma.user.findUnique({ where: { id: userId } });
      if (!user) {
        return res.redirect(`${redirectOrigin}/settings?error=user_not_found`);
      }
      const { hasAccess } = hasActiveSubscription(user);
      if (!hasAccess) {
        return res.redirect(`${redirectOrigin}/settings?error=trial_expired`);
      }
      const email = await GmailService.handleCallback(code, userId);
      res.redirect(`${redirectOrigin}/settings?connected=true&email=${encodeURIComponent(email)}`);
    }
  } catch (error: any) {
    await logger.error('OAUTH', 'OAuth callback exchange failed', error);
    if (stateData && stateData.userId) {
      return res.redirect(`${redirectOrigin}/settings?error=${encodeURIComponent(error.message || 'auth_failed')}`);
    }
    res.redirect(`${redirectOrigin}/?error=${encodeURIComponent(error.message || 'auth_failed')}`);
  }
});

// Get current authenticated user profile
router.get('/me', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const userId = req.user!.id;
    let user: any = await prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user && req.user?.email) {
      user = await prisma.user.findFirst({
        where: { email: req.user.email },
      });
    }

    if (!user) {
      return res.status(404).json({ error: 'User account not found.' });
    }

    const { isPaid } = hasActiveSubscription(user);

    res.json({
      id: user.id,
      email: user.email,
      role: user.role,
      paid: isPaid,
      plan: user.plan,
      paidUntil: user.paidUntil,
      trialEndsAt: user.trialEndsAt,
      createdAt: user.createdAt,
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to retrieve user profile' });
  }
});

// Check authentication connection status
router.get('/status', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const userId = req.user!.id;
    const status = await GmailService.getConnectionStatus(userId);
    res.json(status);
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to check connection status' });
  }
});

// Disconnect Gmail OAuth credentials
router.post('/disconnect', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const userId = req.user!.id;
    await GmailService.disconnect(userId);
    res.json({ success: true });
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to disconnect Gmail' });
  }
});

// Admin passcode login (only active if ADMIN_PASSWORD is configured)
router.post('/login', async (req, res) => {
  const { password } = req.body;
  const configuredPassword = getAdminPasscode();

  if (!configuredPassword) {
    return res.status(503).json({ error: 'Admin passcode login is not configured on this server.' });
  }

  if (!password) {
    return res.status(400).json({ error: 'Password is required' });
  }

  try {
    if (password === configuredPassword) {
      let user = await prisma.user.findFirst({ where: { role: 'admin', email: null } });
      if (!user) {
        user = await prisma.user.create({ data: { role: 'admin', paid: true } });
      }

      const token = jwt.sign({ id: user.id, role: 'admin' }, getJwtSecret(), { expiresIn: '365d' });
      return res.json({ success: true, token, role: 'admin' });
    }

    return res.status(401).json({ error: 'Incorrect password' });
  } catch (error: any) {
    return res.status(500).json({ error: error.message || 'Authentication error' });
  }
});

// Create Razorpay order (protected by requireAuth)
router.post('/razorpay/order', requireAuth, async (req: AuthenticatedRequest, res) => {
  const { plan } = req.body as { plan?: string };

  if (!plan || !(plan in PLAN_CATALOG)) {
    return res.status(400).json({ error: 'Valid plan (monthly, six_months, yearly, or lifetime) is required.' });
  }

  const planKey = plan as PlanKey;
  const amount = PLAN_CATALOG[planKey].amountPaise;
  const userId = req.user!.id;

  try {
    const keyId = (process.env.RAZORPAY_KEY_ID || '').trim();
    if (!keyId || keyId.includes('yourkeyid')) {
      return res.json({
        id: `order_mock_${planKey}_${Date.now()}`,
        amount,
        currency: 'INR',
        mock: true,
        plan: planKey,
      });
    }

    const razorpay = new Razorpay({
      key_id: keyId,
      key_secret: process.env.RAZORPAY_KEY_SECRET || '',
    });

    const order = await razorpay.orders.create({
      amount,
      currency: 'INR',
      receipt: `receipt_${Date.now()}`,
      notes: {
        plan: planKey,
        userId: String(userId),
      },
    });

    const orderData = JSON.parse(JSON.stringify(order));
    return res.json({
      ...orderData,
      key_id: keyId,
      plan: planKey,
    });
  } catch (error: any) {
    return res.status(500).json({ error: error.message || 'Razorpay order creation failed' });
  }
});

// Verify Razorpay payment signature (protected by requireAuth)
router.post('/razorpay/verify', requireAuth, async (req: AuthenticatedRequest, res) => {
  const { razorpay_order_id, razorpay_payment_id, razorpay_signature, plan } = req.body;
  const userId = req.user!.id;

  if (!razorpay_order_id || !razorpay_payment_id) {
    return res.status(400).json({ error: 'Order ID and Payment ID are required' });
  }

  try {
    const handleSuccessPayment = async (resolvedPlan: PlanKey) => {
      const planSpec = PLAN_CATALOG[resolvedPlan];
      let paidUntil: Date | null = null;
      if (planSpec.months) {
        paidUntil = new Date();
        paidUntil.setMonth(paidUntil.getMonth() + planSpec.months);
      }

      const user = await prisma.user.update({
        where: { id: userId },
        data: {
          paid: true,
          plan: resolvedPlan,
          paidUntil,
        },
      });

      const token = jwt.sign({ id: user.id, role: user.role }, getJwtSecret(), { expiresIn: '365d' });
      return res.json({ success: true, token, role: user.role });
    };

    // Mock order only allowed when Razorpay is not configured with live/test credentials
    const keyId = (process.env.RAZORPAY_KEY_ID || '').trim();
    const isMockAllowed = !keyId || keyId.includes('yourkeyid');

    if (razorpay_order_id.startsWith('order_mock_')) {
      if (!isMockAllowed) {
        return res.status(400).json({ error: 'Mock orders are disabled when Razorpay credentials are configured.' });
      }
      let resolvedPlan: PlanKey = 'monthly';
      if (razorpay_order_id.includes('_six_months_')) {
        resolvedPlan = 'six_months';
      } else if (razorpay_order_id.includes('_yearly_')) {
        resolvedPlan = 'yearly';
      } else if (razorpay_order_id.includes('_lifetime_')) {
        resolvedPlan = 'lifetime';
      }
      return await handleSuccessPayment(resolvedPlan);
    }

    const secret = process.env.RAZORPAY_KEY_SECRET || '';
    const shasum = crypto.createHmac('sha256', secret);
    shasum.update(`${razorpay_order_id}|${razorpay_payment_id}`);
    const digest = shasum.digest('hex');

    if (digest === razorpay_signature) {
      let resolvedPlan: string = plan;
      try {
        const razorpay = new Razorpay({
          key_id: keyId,
          key_secret: secret,
        });
        const order = await razorpay.orders.fetch(razorpay_order_id);
        if (order && order.notes && order.notes.plan) {
          resolvedPlan = String(order.notes.plan);
        }
      } catch (fetchErr) {
        console.error('Failed to fetch Razorpay order notes, falling back to request body plan:', fetchErr);
      }

      const validPlan: PlanKey = resolvedPlan && resolvedPlan in PLAN_CATALOG ? (resolvedPlan as PlanKey) : 'monthly';
      return await handleSuccessPayment(validPlan);
    } else {
      return res.status(400).json({ error: 'Invalid payment signature' });
    }
  } catch (error: any) {
    return res.status(500).json({ error: error.message || 'Payment signature verification failed' });
  }
});

// Admin Portal Login configured via SUPER_ADMIN_USERNAME / SUPER_ADMIN_PASSWORD
router.post('/admin-login', async (req, res) => {
  const { username, password } = req.body;
  const creds = getSuperAdminCredentials();

  if (!creds) {
    return res.status(503).json({
      error: 'Super admin portal login is not configured. Set SUPER_ADMIN_USERNAME and SUPER_ADMIN_PASSWORD in backend/.env.',
    });
  }

  if (!username || !password) {
    return res.status(400).json({ error: 'Username and password are required' });
  }

  try {
    if (username === creds.username && password === creds.password) {
      let user = await prisma.user.findFirst({
        where: { role: 'super_admin', email: creds.email },
      });

      if (!user) {
        user = await prisma.user.create({
          data: {
            email: creds.email,
            role: 'super_admin',
            paid: true,
          },
        });
      }

      const token = jwt.sign({ id: user.id, role: 'super_admin' }, getJwtSecret(), { expiresIn: '365d' });

      return res.json({
        success: true,
        token,
        role: 'super_admin',
      });
    }

    return res.status(401).json({ error: 'Invalid admin credentials' });
  } catch (error: any) {
    return res.status(500).json({ error: error.message || 'Authentication error' });
  }
});

export default router;
