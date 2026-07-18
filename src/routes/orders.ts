import { Router, Response } from 'express';
import { db } from '../db/index.ts';
import { orders, orderItems, products, users, wallets, walletTransactions, coupons } from '../db/schema.ts';
import { requireAuth, AuthRequest } from '../middleware/auth.ts';
import { eq, desc, and } from 'drizzle-orm';

const router = Router();

// Helper to generate a 4-digit numeric OTP
function generateOtp(): string {
  return Math.floor(1000 + Math.random() * 9000).toString();
}

// 1. Get Coupon Details & Validate
router.post('/coupons/validate', requireAuth, async (req: AuthRequest, res: Response) => {
  const { code, subtotal } = req.body;

  if (!code || !subtotal) {
    return res.status(400).json({ error: 'Promo code and subtotal are required' });
  }

  try {
    const codeRecord = await db.select().from(coupons)
      .where(and(eq(coupons.code, code.toUpperCase()), eq(coupons.isActive, true)))
      .limit(1);

    if (codeRecord.length === 0) {
      return res.status(400).json({ error: 'Invalid or expired promo code' });
    }

    const promo = codeRecord[0];
    if (subtotal < promo.minOrderAmount) {
      return res.status(400).json({ error: `Minimum order value to apply this coupon is ₹${promo.minOrderAmount}` });
    }

    if (new Date() > new Date(promo.expiresAt)) {
      return res.status(400).json({ error: 'This promo code has expired' });
    }

    // Calculate discount
    let discountAmount = (subtotal * promo.discountPercent) / 100;
    if (discountAmount > promo.maxDiscountAmount) {
      discountAmount = promo.maxDiscountAmount;
    }

    res.json({
      valid: true,
      code: promo.code,
      discountAmount,
      description: promo.description,
    });
  } catch (error: any) {
    console.error('Coupon validation error:', error);
    res.status(500).json({ error: 'Failed to validate coupon', details: error.message });
  }
});

// 2. Place Order (with cart calculations & compliance block)
router.post('/place', requireAuth, async (req: AuthRequest, res: Response) => {
  const { 
    items, 
    addressId, 
    couponCode, 
    paymentMethod, 
    useWallet, 
    tipAmount, 
    deliveryInstructions, 
    scheduledFor 
  } = req.body;
  const userId = req.user!.id;

  // 1. Legal Compliance Gate: User must be age-verified
  if (!req.user!.isAgeVerified && req.user!.ageVerificationStatus !== 'approved') {
    return res.status(403).json({ 
      error: 'Age Verification Required', 
      complianceBlock: true,
      message: 'You must complete legal age verification (21+) before you can purchase alcoholic beverages.' 
    });
  }

  if (!items || !Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ error: 'Shopping cart is empty' });
  }

  if (!addressId) {
    return res.status(400).json({ error: 'Delivery address is required' });
  }

  try {
    // 2. Calculate Cart Prices from Database to prevent frontend manipulation
    let calculatedSubtotal = 0;
    const dbItemsWithPrices = [];

    for (const item of items) {
      const pId = Number(item.productId);
      const productRecord = await db.select().from(products).where(eq(products.id, pId)).limit(1);

      if (productRecord.length === 0) {
        return res.status(400).json({ error: `Product ID ${pId} not found` });
      }

      const p = productRecord[0];
      if (p.stock < item.quantity) {
        return res.status(400).json({ error: `Insufficient stock for ${p.name}. Only ${p.stock} available.` });
      }

      // Calculate price with product discounts applied
      const finalPrice = p.price * (1 - p.discount / 100);
      calculatedSubtotal += finalPrice * item.quantity;
      dbItemsWithPrices.push({
        productId: p.id,
        quantity: item.quantity,
        price: finalPrice,
        productRecord: p,
      });
    }

    // 3. Setup Delivery Fees, Taxes & Tips
    const deliveryFee = calculatedSubtotal >= 1000 ? 0 : 49.00; // Free delivery above 1000 INR
    const tax = Number((calculatedSubtotal * 0.18).toFixed(2)); // 18% alcohol VAT
    const tip = Number(tipAmount) || 0;

    // 4. Handle Coupons
    let discountAmount = 0;
    if (couponCode) {
      const codeRecord = await db.select().from(coupons).where(eq(coupons.code, couponCode.toUpperCase())).limit(1);
      if (codeRecord.length > 0 && calculatedSubtotal >= codeRecord[0].minOrderAmount) {
        const promo = codeRecord[0];
        discountAmount = (calculatedSubtotal * promo.discountPercent) / 100;
        if (discountAmount > promo.maxDiscountAmount) {
          discountAmount = promo.maxDiscountAmount;
        }
      }
    }

    let remainingTotal = calculatedSubtotal + deliveryFee + tax + tip - discountAmount;
    if (remainingTotal < 0) remainingTotal = 0;

    // 5. Handle Wallet Deduction
    let walletPaidAmount = 0;
    if (useWallet) {
      const walletRecord = await db.select().from(wallets).where(eq(wallets.userId, userId)).limit(1);
      if (walletRecord.length > 0 && walletRecord[0].balance > 0) {
        const balance = walletRecord[0].balance;
        if (balance >= remainingTotal) {
          walletPaidAmount = remainingTotal;
          remainingTotal = 0;
        } else {
          walletPaidAmount = balance;
          remainingTotal -= balance;
        }

        // Deduct from wallet database
        const newBalance = balance - walletPaidAmount;
        await db.update(wallets).set({ balance: newBalance }).where(eq(wallets.id, walletRecord[0].id));
      }
    }

    const finalPaymentMethod = remainingTotal === 0 ? 'wallet' : paymentMethod || 'razorpay';
    const paymentStatus = finalPaymentMethod === 'cod' ? 'pending' : 'paid';
    const paymentId = finalPaymentMethod === 'cod' ? null : `pay_mock_${Math.random().toString(36).substring(2, 11).toUpperCase()}`;

    // 6. Create the main Order Record
    const deliveryOtp = generateOtp();
    const newOrder = await db.insert(orders)
      .values({
        userId,
        retailerId: 1, // Link to central licensed store
        driverId: 1, // Assigned to dynamic simulated delivery partner
        addressId: Number(addressId),
        status: 'placed',
        subtotal: calculatedSubtotal,
        deliveryFee,
        tax,
        tipAmount: tip,
        discountAmount,
        walletPaidAmount,
        totalAmount: remainingTotal,
        paymentStatus,
        paymentMethod: finalPaymentMethod,
        paymentId,
        otp: deliveryOtp,
        scheduledFor: scheduledFor || 'instant',
        deliveryInstructions: deliveryInstructions || '',
      })
      .returning();

    const createdOrder = newOrder[0];

    // 7. Create Order Items & Decrement Stock
    for (const item of dbItemsWithPrices) {
      await db.insert(orderItems)
        .values({
          orderId: createdOrder.id,
          productId: item.productId,
          quantity: item.quantity,
          price: item.price,
        });

      // Update inventory
      const newStock = item.productRecord.stock - item.quantity;
      await db.update(products).set({ stock: newStock }).where(eq(products.id, item.productId));
    }

    // 8. Log Wallet debit transaction
    if (walletPaidAmount > 0) {
      const walletRecord = await db.select().from(wallets).where(eq(wallets.userId, userId)).limit(1);
      await db.insert(walletTransactions)
        .values({
          walletId: walletRecord[0].id,
          amount: walletPaidAmount,
          type: 'debit',
          description: `Paid for order #${createdOrder.id} 🍾`,
        });
    }

    res.status(201).json({
      success: true,
      message: 'Order placed successfully!',
      order: createdOrder,
    });
  } catch (error: any) {
    console.error('Order creation error:', error);
    res.status(500).json({ error: 'Failed to place order', details: error.message });
  }
});

// 3. Get User Order History
router.get('/history', requireAuth, async (req: AuthRequest, res: Response) => {
  const userId = req.user!.id;

  try {
    const list = await db.select().from(orders).where(eq(orders.userId, userId)).orderBy(desc(orders.id));
    res.json(list);
  } catch (error: any) {
    console.error('Fetch order history error:', error);
    res.status(500).json({ error: 'Failed to retrieve order history', details: error.message });
  }
});

// 4. Get Live Order Tracking & Location Simulation
router.get('/track/:id', requireAuth, async (req: AuthRequest, res: Response) => {
  const orderId = Number(req.params.id);
  const userId = req.user!.id;

  try {
    const orderRecord = await db.select().from(orders)
      .where(and(eq(orders.id, orderId), eq(orders.userId, userId)))
      .limit(1);

    if (orderRecord.length === 0) {
      return res.status(404).json({ error: 'Order not found' });
    }

    const order = orderRecord[0];

    // Get order items
    const items = await db.select({
      id: orderItems.id,
      quantity: orderItems.quantity,
      price: orderItems.price,
      name: products.name,
      imageUrl: products.imageUrl,
    })
    .from(orderItems)
    .innerJoin(products, eq(orderItems.productId, products.id))
    .where(eq(orderItems.orderId, orderId));

    // Dynamic Tracking State Machine: calculate status based on order age (elapsed time)
    const orderAgeMs = Date.now() - new Date(order.createdAt).getTime();
    const orderAgeSec = Math.floor(orderAgeMs / 1000);

    let currentStatus = order.status;
    let driverLat = 12.9716; // Central store lat
    let driverLng = 77.5946; // Central store lng
    let eta = '15 mins';

    const statusLevels: Record<string, number> = {
      'placed': 0,
      'accepted': 1,
      'preparing': 2,
      'out_for_delivery': 3,
      'delivered': 4,
      'cancelled': -1
    };

    if (order.status !== 'cancelled' && order.status !== 'delivered') {
      let simulatedStatus = 'placed';
      if (orderAgeSec < 15) {
        simulatedStatus = 'placed';
      } else if (orderAgeSec < 30) {
        simulatedStatus = 'accepted';
      } else if (orderAgeSec < 50) {
        simulatedStatus = 'preparing';
      } else if (orderAgeSec < 100) {
        simulatedStatus = 'out_for_delivery';
      } else {
        simulatedStatus = 'delivered';
      }

      const dbLevel = statusLevels[order.status] || 0;
      const simLevel = statusLevels[simulatedStatus] || 0;

      if (dbLevel > simLevel) {
        currentStatus = order.status;
      } else {
        currentStatus = simulatedStatus;
        if (simulatedStatus !== order.status) {
          await db.update(orders)
            .set({ 
              status: simulatedStatus, 
              paymentStatus: simulatedStatus === 'delivered' ? 'paid' : undefined 
            })
            .where(eq(orders.id, orderId));
        }
      }

      if (currentStatus === 'placed') {
        eta = '15-20 mins';
      } else if (currentStatus === 'accepted') {
        eta = '12-15 mins';
      } else if (currentStatus === 'preparing') {
        eta = '10-12 mins';
      } else if (currentStatus === 'out_for_delivery') {
        eta = '5-8 mins';
        const progress = Math.min(Math.max((orderAgeSec - 50) / 50, 0.3), 1);
        driverLat = 12.9716 + (12.9780 - 12.9716) * progress;
        driverLng = 77.5946 + (77.6100 - 77.5946) * progress;
      } else if (currentStatus === 'delivered') {
        eta = 'Delivered';
        driverLat = 12.9780;
        driverLng = 77.6100;
      }
    }

    res.json({
      order: {
        ...order,
        status: currentStatus,
      },
      items,
      eta,
      driverLocation: {
        latitude: driverLat,
        longitude: driverLng,
        name: 'Rohan Sharma (drinkit Champ)',
        phone: '+91 98765 43210',
        rating: 4.9,
      },
      payoutDetails: {
        driverTip: order.tipAmount,
        subtotal: order.subtotal,
        tax: order.tax,
        deliveryFee: order.deliveryFee,
        discount: order.discountAmount,
        total: order.totalAmount,
      }
    });
  } catch (error: any) {
    console.error('Order track error:', error);
    res.status(500).json({ error: 'Failed to retrieve order tracking information', details: error.message });
  }
});

// 5. Re-order items directly to Cart
router.post('/reorder/:id', requireAuth, async (req: AuthRequest, res: Response) => {
  const orderId = Number(req.params.id);

  try {
    const items = await db.select({
      productId: orderItems.productId,
      quantity: orderItems.quantity,
    })
    .from(orderItems)
    .where(eq(orderItems.orderId, orderId));

    res.json({ success: true, cartItems: items });
  } catch (error: any) {
    console.error('Re-order error:', error);
    res.status(500).json({ error: 'Failed to reorder items', details: error.message });
  }
});

// 6. Update Order Status (Seller / Driver Panels)
router.put('/:id/status', requireAuth, async (req: AuthRequest, res: Response) => {
  const orderId = Number(req.params.id);
  const { status } = req.body;

  const validStatuses = ['placed', 'accepted', 'preparing', 'out_for_delivery', 'delivered', 'cancelled'];
  if (!status || !validStatuses.includes(status)) {
    return res.status(400).json({ error: 'Invalid or missing status' });
  }

  try {
    const updated = await db.update(orders)
      .set({ 
        status,
        paymentStatus: status === 'delivered' ? 'paid' : undefined
      })
      .where(eq(orders.id, orderId))
      .returning();

    if (updated.length === 0) {
      return res.status(404).json({ error: 'Order not found' });
    }

    res.json({ success: true, order: updated[0] });
  } catch (error: any) {
    console.error('Update order status error:', error);
    res.status(500).json({ error: 'Failed to update order status', details: error.message });
  }
});

export default router;
