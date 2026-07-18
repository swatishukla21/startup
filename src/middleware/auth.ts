import { Request, Response, NextFunction } from 'express';
import { adminAuth } from '../lib/firebase-admin.ts';
import { db } from '../db/index.ts';
import { users } from '../db/schema.ts';
import { eq } from 'drizzle-orm';

export interface AuthRequest extends Request {
  firebaseUser?: any;
  user?: typeof users.$inferSelect;
}

export const requireAuth = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Unauthorized: Missing or malformed token' });
  }

  const token = authHeader.split('Bearer ')[1];
  try {
    let decodedToken;
    if (token && token.startsWith('demo_')) {
      // Bypassing real Firebase validation for the demo profiles
      let name = 'Demo User';
      let email = 'demo@drinkit.com';
      let uid = token;
      let role = 'user';
      let isAgeVerified = false;
      let ageVerificationStatus = 'unverified';

      if (token === 'demo_retailer') {
        name = 'Licensed Retailer';
        email = 'retailer@drinkit.com';
        role = 'retailer';
        isAgeVerified = true;
        ageVerificationStatus = 'approved';
      } else if (token === 'demo_driver') {
        name = 'Delivery Rider Rohan';
        email = 'driver@drinkit.com';
        role = 'driver';
        isAgeVerified = true;
        ageVerificationStatus = 'approved';
      } else if (token === 'demo_admin') {
        name = 'Compliance Officer';
        email = 'admin@drinkit.com';
        role = 'admin';
        isAgeVerified = true;
        ageVerificationStatus = 'approved';
      } else if (token === 'demo_user_bangalore') {
        name = 'Bangalore Buyer';
        email = 'buyer@drinkit.com';
        role = 'user';
        isAgeVerified = true;
        ageVerificationStatus = 'approved';
      }

      decodedToken = {
        uid,
        email,
        name,
        role,
        isAgeVerified,
        ageVerificationStatus,
      };
    } else {
      decodedToken = await adminAuth.verifyIdToken(token);
    }

    req.firebaseUser = decodedToken;

    // Get or create the PostgreSQL user record
    const email = decodedToken.email || '';
    const name = decodedToken.name || email.split('@')[0] || 'User';
    const uid = decodedToken.uid;

    // Fetch existing user
    let userRecord = await db.select().from(users).where(eq(users.uid, uid)).limit(1);

    if (userRecord.length === 0) {
      // Create user if not exists (upsert pattern)
      const newUser = await db.insert(users)
        .values({
          uid,
          email,
          name,
          role: (decodedToken as any).role || 'user',
          isAgeVerified: (decodedToken as any).isAgeVerified || false,
          ageVerificationStatus: (decodedToken as any).ageVerificationStatus || 'unverified',
          referralCode: `DRINK-${uid.substring(0, 6).toUpperCase()}`,
        })
        .onConflictDoNothing({ target: users.uid })
        .returning();

      if (newUser.length > 0) {
        userRecord = newUser;
      } else {
        // Fetch again in case of race condition conflict
        userRecord = await db.select().from(users).where(eq(users.uid, uid)).limit(1);
      }
    } else if (token && token.startsWith('demo_')) {
      // Dynamically sync standard role/status for the demo login personas
      const targetRole = (decodedToken as any).role || 'user';
      const targetVerified = (decodedToken as any).isAgeVerified || false;
      const targetStatus = (decodedToken as any).ageVerificationStatus || 'unverified';

      if (
        userRecord[0].role !== targetRole ||
        userRecord[0].isAgeVerified !== targetVerified ||
        userRecord[0].ageVerificationStatus !== targetStatus
      ) {
        const updated = await db.update(users)
          .set({
            role: targetRole,
            isAgeVerified: targetVerified,
            ageVerificationStatus: targetStatus,
          })
          .where(eq(users.uid, uid))
          .returning();
        if (updated.length > 0) {
          userRecord = updated;
        }
      }
    }

    req.user = userRecord[0];
    next();
  } catch (error: any) {
    console.error('Error verifying Firebase ID token:', error);
    return res.status(401).json({ error: 'Unauthorized: Invalid token', details: error.message });
  }
};
