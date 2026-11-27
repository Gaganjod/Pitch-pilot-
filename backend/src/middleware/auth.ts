import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { verifyToken, clerkClient } from '@clerk/express';
import prisma from '../utils/prisma';
import { getClerkKeys } from '../config/clerk';
import { getJwtSecret, isConfiguredAdminEmail } from '../config/env';

export interface AuthenticatedRequest extends Request {
  user?: {
    id: number;
    role: 'admin' | 'paid_user' | 'super_admin';
    email?: string;
  };
}

export async function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  // Bypass check for standard CORS preflight
  if (req.method === 'OPTIONS') {
    return next();
  }

  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Access denied. Authorization token missing.' });
  }

  const token = authHeader.split(' ')[1];
  if (!token || token === 'null' || token === 'undefined') {
    return res.status(401).json({ error: 'Access denied. Authorization token invalid.' });
  }

  const clerkSecretKey = (process.env.CLERK_SECRET_KEY || getClerkKeys().secretKey || '').trim();

  // Inspect unverified claims strictly to route Clerk vs internal JWT verification
  const decodedHeaderOrClaims = jwt.decode(token) as any;
  const looksLikeClerkToken = Boolean(
    decodedHeaderOrClaims &&
      ((typeof decodedHeaderOrClaims.iss === 'string' && decodedHeaderOrClaims.iss.includes('clerk')) ||
        (typeof decodedHeaderOrClaims.sub === 'string' && decodedHeaderOrClaims.sub.startsWith('user_')) ||
        decodedHeaderOrClaims.azp ||
        decodedHeaderOrClaims.clerk_user_id)
  );

  // 1. Verify Clerk JWT cryptographically via Clerk SDK
  if (looksLikeClerkToken) {
    if (!clerkSecretKey || clerkSecretKey.includes('your_clerk_secret_key')) {
      return res.status(500).json({ error: 'Server authentication is not configured (missing Clerk secret key).' });
    }

    let verifiedPayload: any;
    try {
      verifiedPayload = await verifyToken(token, { secretKey: clerkSecretKey });
    } catch (verifyErr: any) {
      return res.status(401).json({ error: 'Access denied. Invalid or expired Clerk session token.' });
    }

    const clerkUserId = verifiedPayload?.sub;
    if (!clerkUserId) {
      return res.status(401).json({ error: 'Access denied. Invalid Clerk token subject.' });
    }

    let email: string | null = verifiedPayload.email || verifiedPayload.email_address || null;
    let user: any = null;

    try {
      user = await prisma.user.findFirst({
        where: {
          OR: [{ clerkId: clerkUserId }, ...(email ? [{ email }] : [])],
        },
      });

      if (!user) {
        if (!email) {
          try {
            const clerkUser = await clerkClient.users.getUser(clerkUserId);
            email =
              clerkUser.emailAddresses.find((e) => e.id === clerkUser.primaryEmailAddressId)?.emailAddress ||
              clerkUser.emailAddresses[0]?.emailAddress ||
              null;
          } catch (clerkApiErr) {
            console.warn('[Clerk API Warning] Could not fetch user details from Clerk API:', clerkApiErr);
          }
        }

        const effectiveEmail = (email || `${clerkUserId}@user.clerk`).toLowerCase();
        const isAdminEmail = isConfiguredAdminEmail(effectiveEmail);

        const trialEndsAt = new Date();
        trialEndsAt.setDate(trialEndsAt.getDate() + 3);

        try {
          user = await prisma.user.create({
            data: {
              clerkId: clerkUserId,
              email: effectiveEmail,
              paid: isAdminEmail,
              role: isAdminEmail ? 'admin' : 'paid_user',
              trialEndsAt,
            },
          });
        } catch (createErr) {
          // Handle concurrent create race condition
          user = await prisma.user.findFirst({
            where: {
              OR: [{ email: effectiveEmail }, { clerkId: clerkUserId }],
            },
          });

          if (user && !user.clerkId) {
            user = await prisma.user
              .update({
                where: { id: user.id },
                data: { clerkId: clerkUserId },
              })
              .catch(() => user);
          }

          if (!user) {
            const uniqueFallbackEmail = `${clerkUserId}_${Date.now()}@user.clerk`;
            user = await prisma.user.create({
              data: {
                clerkId: clerkUserId,
                email: uniqueFallbackEmail,
                paid: isAdminEmail,
                role: isAdminEmail ? 'admin' : 'paid_user',
                trialEndsAt,
              },
            });
          }
        }
      } else if (!user.clerkId) {
        user = await prisma.user
          .update({
            where: { id: user.id },
            data: { clerkId: clerkUserId },
          })
          .catch(() => user);
      }

      if (user && isConfiguredAdminEmail(user.email) && user.role !== 'admin' && user.role !== 'super_admin') {
        user = await prisma.user
          .update({
            where: { id: user.id },
            data: { role: 'admin', paid: true },
          })
          .catch(() => user);
      }
    } catch (dbErr) {
      console.error('[DB Auth Error] Database lookup failed during Clerk auth:', dbErr);
      return res.status(503).json({ error: 'Authentication service temporarily unavailable. Please retry.' });
    }

    if (!user) {
      return res.status(401).json({ error: 'Unable to resolve user account.' });
    }

    req.user = {
      id: user.id,
      role: user.role as 'admin' | 'paid_user' | 'super_admin',
      email: user.email || undefined,
    };

    prisma.user
      .update({
        where: { id: user.id },
        data: { lastActiveAt: new Date() },
      })
      .catch(() => {});

    return next();
  }

  // 2. Verify backend-issued JWT (admin login / Google OAuth login)
  try {
    const decoded = jwt.verify(token, getJwtSecret()) as {
      id: number;
      role: 'admin' | 'paid_user' | 'super_admin';
    };
    req.user = decoded;

    prisma.user
      .update({
        where: { id: decoded.id },
        data: { lastActiveAt: new Date() },
      })
      .catch(() => {});

    return next();
  } catch (error) {
    return res.status(401).json({ error: 'Access denied. Invalid or expired token.' });
  }
}
