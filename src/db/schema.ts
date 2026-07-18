import { relations } from 'drizzle-orm';
import { integer, pgTable, serial, text, timestamp, boolean, doublePrecision } from 'drizzle-orm/pg-core';

// 1. Users Table
export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(), // Firebase Auth UID
  email: text('email').notNull(),
  name: text('name').default(''),
  phone: text('phone').default(''),
  role: text('role').default('user').notNull(), // 'user', 'retailer', 'driver', 'admin'
  dob: text('dob'), // Date of birth
  isAgeVerified: boolean('is_age_verified').default(false).notNull(),
  govIdType: text('gov_id_type'), // 'passport', 'national_id', 'driving_license'
  govIdUrl: text('gov_id_url'),
  selfieUrl: text('selfie_url'),
  ageVerificationStatus: text('age_verification_status').default('unverified').notNull(), // 'unverified', 'pending', 'approved', 'rejected'
  referralCode: text('referral_code').unique(),
  referredBy: text('referred_by'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// 2. Retailers Table (KYC & store details)
export const retailers = pgTable('retailers', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').references(() => users.id).notNull().unique(),
  storeName: text('store_name').notNull(),
  licenseNumber: text('license_number').notNull(),
  licenseUrl: text('license_url'),
  address: text('address').notNull(),
  city: text('city').notNull(),
  state: text('state').notNull(),
  pincode: text('pincode').notNull(),
  latitude: doublePrecision('latitude').notNull(),
  longitude: doublePrecision('longitude').notNull(),
  deliveryRadius: doublePrecision('delivery_radius').default(5.0).notNull(), // in km
  storeTimings: text('store_timings').default('09:00 AM - 11:00 PM').notNull(),
  isKyced: boolean('is_kyced').default(false).notNull(),
  kycStatus: text('kyc_status').default('pending').notNull(), // 'pending', 'approved', 'rejected'
  isHoliday: boolean('is_holiday').default(false).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// 3. Drivers Table (Delivery Partners)
export const drivers = pgTable('drivers', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').references(() => users.id).notNull().unique(),
  vehicleNumber: text('vehicle_number').notNull(),
  vehicleType: text('vehicle_type').notNull(), // 'bike', 'scooter'
  licenseNumber: text('license_number').notNull(),
  isOnline: boolean('is_online').default(false).notNull(),
  isKyced: boolean('is_kyced').default(false).notNull(),
  kycStatus: text('kyc_status').default('pending').notNull(), // 'pending', 'approved', 'rejected'
  walletBalance: doublePrecision('wallet_balance').default(0.0).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// 4. Categories Table
export const categories = pgTable('categories', {
  id: serial('id').primaryKey(),
  name: text('name').notNull().unique(),
  slug: text('slug').notNull().unique(),
  imageUrl: text('image_url'),
  description: text('description'),
});

// 5. Products Table
export const products = pgTable('products', {
  id: serial('id').primaryKey(),
  categoryId: integer('category_id').references(() => categories.id).notNull(),
  name: text('name').notNull(),
  brand: text('brand').notNull(),
  size: text('size').notNull(), // e.g. "750ml", "330ml", "1L"
  alcoholPercentage: doublePrecision('alcohol_percentage').notNull(), // e.g. 42.8, 5.0
  price: doublePrecision('price').notNull(),
  discount: doublePrecision('discount').default(0.0).notNull(), // discount percentage
  description: text('description'),
  imageUrl: text('image_url'),
  stock: integer('stock').default(0).notNull(),
  rating: doublePrecision('rating').default(4.5).notNull(),
  deliveryEta: text('delivery_eta').default('15-20 mins').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// 6. Inventory Table
export const inventory = pgTable('inventory', {
  id: serial('id').primaryKey(),
  retailerId: integer('retailer_id').references(() => retailers.id).notNull(),
  productId: integer('product_id').references(() => products.id).notNull(),
  stock: integer('stock').default(0).notNull(),
  priceOverride: doublePrecision('price_override'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// 7. Addresses Table
export const addresses = pgTable('addresses', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').references(() => users.id).notNull(),
  name: text('name').default('Home').notNull(), // 'Home', 'Work', 'Other'
  addressLine1: text('address_line_1').notNull(),
  addressLine2: text('address_line_2'),
  city: text('city').notNull(),
  state: text('state').notNull(),
  pincode: text('pincode').notNull(),
  latitude: doublePrecision('latitude').notNull(),
  longitude: doublePrecision('longitude').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// 8. Coupons Table
export const coupons = pgTable('coupons', {
  id: serial('id').primaryKey(),
  code: text('code').notNull().unique(),
  discountPercent: doublePrecision('discount_percent').notNull(),
  maxDiscountAmount: doublePrecision('max_discount_amount').notNull(),
  minOrderAmount: doublePrecision('min_order_amount').notNull(),
  description: text('description').notNull(),
  isActive: boolean('is_active').default(true).notNull(),
  expiresAt: timestamp('expires_at').notNull(),
});

// 9. Wallet Table
export const wallets = pgTable('wallets', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').references(() => users.id).notNull().unique(),
  balance: doublePrecision('balance').default(0.0).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// 10. Wallet Transactions Table
export const walletTransactions = pgTable('wallet_transactions', {
  id: serial('id').primaryKey(),
  walletId: integer('wallet_id').references(() => wallets.id).notNull(),
  amount: doublePrecision('amount').notNull(),
  type: text('type').notNull(), // 'credit', 'debit'
  description: text('description').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// 11. Orders Table
export const orders = pgTable('orders', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').references(() => users.id).notNull(),
  retailerId: integer('retailer_id').references(() => retailers.id),
  driverId: integer('driver_id').references(() => drivers.id),
  addressId: integer('address_id').references(() => addresses.id).notNull(),
  status: text('status').default('placed').notNull(), // 'placed', 'accepted', 'preparing', 'out_for_delivery', 'delivered', 'cancelled'
  subtotal: doublePrecision('subtotal').notNull(),
  deliveryFee: doublePrecision('delivery_fee').notNull(),
  tax: doublePrecision('tax').notNull(),
  tipAmount: doublePrecision('tip_amount').default(0.0).notNull(),
  discountAmount: doublePrecision('discount_amount').default(0.0).notNull(),
  walletPaidAmount: doublePrecision('wallet_paid_amount').default(0.0).notNull(),
  totalAmount: doublePrecision('total_amount').notNull(),
  paymentStatus: text('payment_status').default('pending').notNull(), // 'pending', 'paid', 'failed', 'refunded'
  paymentMethod: text('payment_method').default('razorpay').notNull(), // 'razorpay', 'cod', 'wallet'
  paymentId: text('payment_id'), // Razorpay payment ID
  otp: text('otp').notNull(), // Delivery confirmation OTP
  scheduledFor: text('scheduled_for').default('instant').notNull(), // 'instant' or datetime string
  deliveryInstructions: text('delivery_instructions'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// 12. Order Items Table
export const orderItems = pgTable('order_items', {
  id: serial('id').primaryKey(),
  orderId: integer('order_id').references(() => orders.id).notNull(),
  productId: integer('product_id').references(() => products.id).notNull(),
  quantity: integer('quantity').notNull(),
  price: doublePrecision('price').notNull(),
});

// 13. Reviews Table
export const reviews = pgTable('reviews', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').references(() => users.id).notNull(),
  productId: integer('product_id').references(() => products.id).notNull(),
  rating: integer('rating').notNull(),
  comment: text('comment'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// 14. Notifications Table
export const notifications = pgTable('notifications', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').references(() => users.id).notNull(),
  title: text('title').notNull(),
  message: text('message').notNull(),
  type: text('type').default('system').notNull(), // 'order_update', 'offer', 'kyc_update', 'system'
  isRead: boolean('is_read').default(false).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// 15. Favorites Table
export const favorites = pgTable('favorites', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').references(() => users.id).notNull(),
  productId: integer('product_id').references(() => products.id).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// 16. Support Tickets Table
export const supportTickets = pgTable('support_tickets', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').references(() => users.id).notNull(),
  subject: text('subject').notNull(),
  description: text('description').notNull(),
  status: text('status').default('open').notNull(), // 'open', 'in_progress', 'resolved'
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// ==========================
// RELATION DEFINITIONS
// ==========================

export const usersRelations = relations(users, ({ one, many }) => ({
  retailerProfile: one(retailers, {
    fields: [users.id],
    references: [retailers.userId],
  }),
  driverProfile: one(drivers, {
    fields: [users.id],
    references: [drivers.userId],
  }),
  addresses: many(addresses),
  orders: many(orders),
  reviews: many(reviews),
  notifications: many(notifications),
  favorites: many(favorites),
  wallet: one(wallets, {
    fields: [users.id],
    references: [wallets.userId],
  }),
  tickets: many(supportTickets),
}));

export const retailersRelations = relations(retailers, ({ one, many }) => ({
  user: one(users, {
    fields: [retailers.userId],
    references: [users.id],
  }),
  inventoryItems: many(inventory),
  orders: many(orders),
}));

export const driversRelations = relations(drivers, ({ one, many }) => ({
  user: one(users, {
    fields: [drivers.userId],
    references: [users.id],
  }),
  orders: many(orders),
}));

export const categoriesRelations = relations(categories, ({ many }) => ({
  products: many(products),
}));

export const productsRelations = relations(products, ({ one, many }) => ({
  category: one(categories, {
    fields: [products.categoryId],
    references: [categories.id],
  }),
  inventoryItems: many(inventory),
  orderItems: many(orderItems),
  reviews: many(reviews),
  favorites: many(favorites),
}));

export const inventoryRelations = relations(inventory, ({ one }) => ({
  retailer: one(retailers, {
    fields: [inventory.retailerId],
    references: [retailers.id],
  }),
  product: one(products, {
    fields: [inventory.productId],
    references: [products.id],
  }),
}));

export const addressesRelations = relations(addresses, ({ one }) => ({
  user: one(users, {
    fields: [addresses.userId],
    references: [users.id],
  }),
}));

export const walletsRelations = relations(wallets, ({ one, many }) => ({
  user: one(users, {
    fields: [wallets.userId],
    references: [users.id],
  }),
  transactions: many(walletTransactions),
}));

export const walletTransactionsRelations = relations(walletTransactions, ({ one }) => ({
  wallet: one(wallets, {
    fields: [walletTransactions.walletId],
    references: [wallets.id],
  }),
}));

export const ordersRelations = relations(orders, ({ one, many }) => ({
  user: one(users, {
    fields: [orders.userId],
    references: [users.id],
  }),
  retailer: one(retailers, {
    fields: [orders.retailerId],
    references: [retailers.id],
  }),
  driver: one(drivers, {
    fields: [orders.driverId],
    references: [drivers.id],
  }),
  address: one(addresses, {
    fields: [orders.addressId],
    references: [addresses.id],
  }),
  items: many(orderItems),
}));

export const orderItemsRelations = relations(orderItems, ({ one }) => ({
  order: one(orders, {
    fields: [orderItems.orderId],
    references: [orders.id],
  }),
  product: one(products, {
    fields: [orderItems.productId],
    references: [products.id],
  }),
}));

export const reviewsRelations = relations(reviews, ({ one }) => ({
  user: one(users, {
    fields: [reviews.userId],
    references: [users.id],
  }),
  product: one(products, {
    fields: [reviews.productId],
    references: [products.id],
  }),
}));

export const favoritesRelations = relations(favorites, ({ one }) => ({
  user: one(users, {
    fields: [favorites.userId],
    references: [users.id],
  }),
  product: one(products, {
    fields: [favorites.productId],
    references: [products.id],
  }),
}));

export const supportTicketsRelations = relations(supportTickets, ({ one }) => ({
  user: one(users, {
    fields: [supportTickets.userId],
    references: [users.id],
  }),
}));
