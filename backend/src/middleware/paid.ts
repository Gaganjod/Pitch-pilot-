import { Response, NextFunction } from 'express';
import { AuthenticatedRequest } from './auth';
import prisma from '../utils/prisma';

export function hasActiveSubscription(user: {
  role?: string | null;
  paid?: boolean;
  plan?: string | null;
  paidUntil?: Date | string | null;
  trialEndsAt?: Date | string | null;
}): { isPaid: boolean; isTrialActive: boolean; hasAccess: boolean } {
  if (user.role === 'admin' || user.role === 'super_admin') {
    return { isPaid: true, isTrialActive: false, hasAccess: true };
  }

  const paidUntilDate = user.paidUntil ? new Date(user.paidUntil) : null;
  const isPaid = Boolean(
    user.paid &&
      (user.plan === 'lifetime' || !paidUntilDate || paidUntilDate > new Date())
  );

  const trialEndsDate = user.trialEndsAt ? new Date(user.trialEndsAt) : null;
  const isTrialActive = Boolean(trialEndsDate && trialEndsDate > new Date());

  return { isPaid, isTrialActive, hasAccess: isPaid || isTrialActive };
}

export async function requirePaid(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    if (!req.user) {
      return res.status(401).json({ error: 'Access denied. Authenticated session required.' });
    }

    if (req.user.role === 'admin' || req.user.role === 'super_admin') {
      return next();
    }

    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
    });

    if (!user) {
      return res.status(404).json({ error: 'User account not found.' });
    }

    const { hasAccess } = hasActiveSubscription(user);
    if (!hasAccess) {
      return res.status(402).json({
        error: 'Payment required. Please subscribe to access this feature.',
        code: 'PAYMENT_REQUIRED',
      });
    }

    next();
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Internal server error during payment verification.' });
  }
}
