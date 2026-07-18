export interface User {
  id: number;
  uid: string;
  email: string;
  name: string;
  phone: string;
  role: string; // 'user' | 'retailer' | 'driver' | 'admin'
  dob: string | null;
  isAgeVerified: boolean;
  govIdType: string | null;
  govIdUrl: string | null;
  selfieUrl: string | null;
  ageVerificationStatus: string; // 'unverified' | 'pending' | 'approved' | 'rejected'
  referralCode: string;
  referredBy: string | null;
  createdAt: string;
}

export interface Category {
  id: number;
  name: string;
  slug: string;
  imageUrl: string;
  description: string;
}

export interface Product {
  id: number;
  categoryId: number;
  name: string;
  brand: string;
  size: string;
  alcoholPercentage: number;
  price: number;
  discount: number;
  description: string;
  imageUrl: string;
  stock: number;
  rating: number;
  deliveryEta: string;
}

export interface CartItem {
  product: Product;
  quantity: number;
}

export interface Address {
  id: number;
  userId: number;
  name: string;
  addressLine1: string;
  addressLine2: string | null;
  city: string;
  state: string;
  pincode: string;
  latitude: number;
  longitude: number;
}

export interface Coupon {
  id: number;
  code: string;
  discountPercent: number;
  maxDiscountAmount: number;
  minOrderAmount: number;
  description: string;
  isActive: boolean;
  expiresAt: string;
}

export interface Wallet {
  id: number;
  userId: number;
  balance: number;
  createdAt: string;
}

export interface WalletTransaction {
  id: number;
  walletId: number;
  amount: number;
  type: string; // 'credit' | 'debit'
  description: string;
  createdAt: string;
}

export interface Order {
  id: number;
  userId: number;
  retailerId: number | null;
  driverId: number | null;
  addressId: number;
  status: string; // 'placed' | 'accepted' | 'preparing' | 'out_for_delivery' | 'delivered' | 'cancelled'
  subtotal: number;
  deliveryFee: number;
  tax: number;
  tipAmount: number;
  discountAmount: number;
  walletPaidAmount: number;
  totalAmount: number;
  paymentStatus: string; // 'pending' | 'paid' | 'failed'
  paymentMethod: string; // 'razorpay' | 'cod' | 'wallet'
  paymentId: string | null;
  otp: string;
  scheduledFor: string;
  deliveryInstructions: string | null;
  createdAt: string;
}

export interface OrderTrackPayload {
  order: Order;
  items: Array<{
    id: number;
    quantity: number;
    price: number;
    name: string;
    imageUrl: string;
  }>;
  eta: string;
  driverLocation: {
    latitude: number;
    longitude: number;
    name: string;
    phone: string;
    rating: number;
  };
  payoutDetails: {
    driverTip: number;
    subtotal: number;
    tax: number;
    deliveryFee: number;
    discount: number;
    total: number;
  };
}

export interface PartyPlan {
  summary: string;
  drinks: Array<{
    name: string;
    category: string;
    qty: string;
    estimatedCost: number;
  }>;
  mixers: Array<{
    name: string;
    qty: string;
    estimatedCost: number;
  }>;
  snacks: Array<{
    name: string;
    qty: string;
    estimatedCost: number;
  }>;
  budgetBreakdown: {
    alcoholCost: number;
    otherCost: number;
    totalPlannedCost: number;
    remainingBuffer: number;
  };
}
