import { Router, Response } from 'express';
import { db } from '../db/index.ts';
import { users, wallets, walletTransactions, addresses } from '../db/schema.ts';
import { requireAuth, AuthRequest } from '../middleware/auth.ts';
import { eq, desc, and } from 'drizzle-orm';

const router = Router();

// 1. Get Current User Profile
router.get('/profile', requireAuth, (req: AuthRequest, res: Response) => {
  res.json(req.user);
});

// 2. Update Profile Information (DOB, Phone, Name)
router.put('/profile', requireAuth, async (req: AuthRequest, res: Response) => {
  const { name, phone, dob } = req.body;
  const userId = req.user!.id;

  try {
    const updated = await db.update(users)
      .set({
        name: name !== undefined ? name : req.user!.name,
        phone: phone !== undefined ? phone : req.user!.phone,
        dob: dob !== undefined ? dob : req.user!.dob,
      })
      .where(eq(users.id, userId))
      .returning();

    res.json(updated[0]);
  } catch (error: any) {
    console.error('Update profile error:', error);
    res.status(500).json({ error: 'Failed to update profile', details: error.message });
  }
});

// 3. Submit Age Verification (KYC status flows to 'pending')
router.post('/age-verify', requireAuth, async (req: AuthRequest, res: Response) => {
  const { dob, govIdType, govIdUrl, selfieUrl } = req.body;
  const userId = req.user!.id;

  if (!dob || !govIdType) {
    return res.status(400).json({ error: 'Date of birth and government ID type are required' });
  }

  try {
    // Basic validation to check if user is at least 21 years old
    const birthDate = new Date(dob);
    const today = new Date();
    let age = today.getFullYear() - birthDate.getFullYear();
    const monthDiff = today.getMonth() - birthDate.getMonth();
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
      age--;
    }

    if (age < 21) {
      return res.status(400).json({ error: 'You must be 21 years or older to order alcohol.' });
    }

    const updated = await db.update(users)
      .set({
        dob,
        govIdType,
        govIdUrl: govIdUrl || 'https://images.unsplash.com/photo-1554774853-aae0a22c8aa4?auto=format&fit=crop&q=80&w=300', // mock ID card
        selfieUrl: selfieUrl || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=300', // mock selfie
        ageVerificationStatus: 'pending', // flows to admin approval queue
        isAgeVerified: false,
      })
      .where(eq(users.id, userId))
      .returning();

    res.json({ message: 'Verification submitted successfully. Admin will review.', user: updated[0] });
  } catch (error: any) {
    console.error('Age verification submit error:', error);
    res.status(500).json({ error: 'Failed to submit verification', details: error.message });
  }
});

// 4. Wallet Info and Transactions
router.get('/wallet', requireAuth, async (req: AuthRequest, res: Response) => {
  const userId = req.user!.id;

  try {
    // Get or create wallet
    let wallet = await db.select().from(wallets).where(eq(wallets.userId, userId)).limit(1);

    if (wallet.length === 0) {
      const newWallet = await db.insert(wallets)
        .values({
          userId,
          balance: 100.0, // Pre-load 100 ₹ as sign-up/referral bonus!
        })
        .returning();
      wallet = newWallet;

      // Add a transaction for the sign-up bonus
      await db.insert(walletTransactions)
        .values({
          walletId: wallet[0].id,
          amount: 100.0,
          type: 'credit',
          description: 'drinkit Welcome Bonus! 🥂',
        });
    }

    const transactions = await db.select()
      .from(walletTransactions)
      .where(eq(walletTransactions.walletId, wallet[0].id))
      .orderBy(desc(walletTransactions.createdAt));

    res.json({ wallet: wallet[0], transactions });
  } catch (error: any) {
    console.error('Wallet fetch error:', error);
    res.status(500).json({ error: 'Failed to fetch wallet information', details: error.message });
  }
});

// 5. Add Money to Wallet (or Mock refund/cashback)
router.post('/wallet/add', requireAuth, async (req: AuthRequest, res: Response) => {
  const { amount, description } = req.body;
  const userId = req.user!.id;

  if (!amount || amount <= 0) {
    return res.status(400).json({ error: 'Valid amount is required' });
  }

  try {
    let wallet = await db.select().from(wallets).where(eq(wallets.userId, userId)).limit(1);

    if (wallet.length === 0) {
      const newWallet = await db.insert(wallets)
        .values({ userId, balance: 0.0 })
        .returning();
      wallet = newWallet;
    }

    const currentBalance = wallet[0].balance;
    const newBalance = currentBalance + Number(amount);

    await db.update(wallets)
      .set({ balance: newBalance })
      .where(eq(wallets.id, wallet[0].id));

    const tx = await db.insert(walletTransactions)
      .values({
        walletId: wallet[0].id,
        amount: Number(amount),
        type: 'credit',
        description: description || 'Added money to wallet',
      })
      .returning();

    res.json({ balance: newBalance, transaction: tx[0] });
  } catch (error: any) {
    console.error('Add wallet funds error:', error);
    res.status(500).json({ error: 'Failed to add funds', details: error.message });
  }
});

// 6. Get Saved Addresses
router.get('/addresses', requireAuth, async (req: AuthRequest, res: Response) => {
  const userId = req.user!.id;
  try {
    const list = await db.select().from(addresses).where(eq(addresses.userId, userId)).orderBy(desc(addresses.id));
    res.json(list);
  } catch (error: any) {
    console.error('Fetch addresses error:', error);
    res.status(500).json({ error: 'Failed to fetch addresses', details: error.message });
  }
});

// 7. Save New Address
router.post('/addresses', requireAuth, async (req: AuthRequest, res: Response) => {
  const { name, addressLine1, addressLine2, city, state, pincode, latitude, longitude } = req.body;
  const userId = req.user!.id;

  if (!addressLine1 || !city || !state || !pincode) {
    return res.status(400).json({ error: 'Address details are incomplete' });
  }

  try {
    const newAddr = await db.insert(addresses)
      .values({
        userId,
        name: name || 'Home',
        addressLine1,
        addressLine2,
        city,
        state,
        pincode,
        latitude: latitude || 12.9716, // Bangalore default lat
        longitude: longitude || 77.5946, // Bangalore default lng
      })
      .returning();

    res.json(newAddr[0]);
  } catch (error: any) {
    console.error('Create address error:', error);
    res.status(500).json({ error: 'Failed to save address', details: error.message });
  }
});

export default router;
