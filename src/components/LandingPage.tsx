import React, { useState, useEffect } from 'react';
import { 
  ShoppingBag, Search, Sparkles, MapPin, Percent, HelpCircle, 
  Wallet, User, LogOut, CheckCircle2, ShieldCheck, ShieldAlert,
  ArrowRight, Plus, Minus, X, Trash2, Bot, PartyPopper, Check, Info, Heart
} from 'lucide-react';
import { Category, Product, CartItem, Address, Coupon, User as UserType } from '../types.ts';

interface Props {
  user: UserType;
  onLogout: () => void;
  categories: Category[];
  products: Product[];
  onRefreshProducts: () => void;
  onRefreshUser: () => void;
  onOpenAiPlanner: () => void;
  onOpenProfile: () => void;
  onPlaceOrderSuccess: (orderId: number) => void;
}

export default function LandingPage({
  user,
  onLogout,
  categories,
  products,
  onRefreshProducts,
  onRefreshUser,
  onOpenAiPlanner,
  onOpenProfile,
  onPlaceOrderSuccess,
}: Props) {
  // Shopping Catalog States
  const [selectedCategory, setSelectedCategory] = useState<number | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [aiSearchQuery, setAiSearchQuery] = useState('');
  const [aiSearching, setAiSearching] = useState(false);
  const [aiExplanation, setAiExplanation] = useState('');
  const [displayProducts, setDisplayProducts] = useState<Product[]>([]);

  // Cart Drawer State
  const [cart, setCart] = useState<CartItem[]>([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [couponCode, setCouponCode] = useState('');
  const [discount, setDiscount] = useState(0);
  const [appliedCoupon, setAppliedCoupon] = useState('');
  const [couponError, setCouponError] = useState('');
  const [driverTip, setDriverTip] = useState(30); // default ₹30 tip
  const [useWallet, setUseWallet] = useState(false);
  const [walletBalance, setWalletBalance] = useState(100.0);

  // Address States
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [selectedAddressId, setSelectedAddressId] = useState<number | null>(null);
  const [showAddAddress, setShowAddAddress] = useState(false);
  const [newAddrName, setNewAddrName] = useState('Home');
  const [newAddrLine1, setNewAddrLine1] = useState('');
  const [newAddrCity, setNewAddrCity] = useState('Bangalore');
  const [newAddrState, setNewAddrState] = useState('Karnataka');
  const [newAddrPincode, setNewAddrPincode] = useState('560001');

  // Support Ticket States
  const [showSupport, setShowSupport] = useState(false);
  const [tickets, setTickets] = useState<any[]>([]);
  const [ticketSubject, setTicketSubject] = useState('');
  const [ticketDesc, setTicketDesc] = useState('');

  // Wishlist
  const [wishlistIds, setWishlistIds] = useState<number[]>([]);

  // Initialize display products and address list
  useEffect(() => {
    setDisplayProducts(products);
  }, [products]);

  const loadUserData = async () => {
    try {
      const token = window.sessionStorage.getItem('firebase_token') || 'demo_token';
      
      // Load addresses
      const addrRes = await fetch('/api/user/addresses', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const addrData = await addrRes.json();
      if (addrRes.ok) {
        setAddresses(addrData);
        if (addrData.length > 0) {
          setSelectedAddressId(addrData[0].id);
        }
      }

      // Load wallet info
      const walletRes = await fetch('/api/user/wallet', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const walletData = await walletRes.json();
      if (walletRes.ok) {
        setWalletBalance(walletData.wallet.balance);
      }

      // Load wishlist favorites
      const wishRes = await fetch('/api/products/wishlist/all', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const wishData = await wishRes.json();
      if (wishRes.ok) {
        setWishlistIds(wishData.map((p: any) => p.id));
      }
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    loadUserData();
  }, [user]);

  // Standard Catalog Search & Categories
  useEffect(() => {
    let filtered = products;
    if (selectedCategory !== null) {
      filtered = filtered.filter(p => p.categoryId === selectedCategory);
    }
    if (searchTerm.trim() !== '') {
      const s = searchTerm.toLowerCase();
      filtered = filtered.filter(p => 
        p.name.toLowerCase().includes(s) || 
        p.brand.toLowerCase().includes(s)
      );
    }
    setDisplayProducts(filtered);
    setAiExplanation('');
  }, [selectedCategory, searchTerm, products]);

  // AI-Powered Sommelier Search
  const handleAiSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!aiSearchQuery.trim()) return;

    setAiSearching(true);
    setAiExplanation('');
    try {
      const token = window.sessionStorage.getItem('firebase_token') || 'demo_token';
      const res = await fetch(`/api/products?aiSearch=${encodeURIComponent(aiSearchQuery)}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (res.ok && data.products) {
        setDisplayProducts(data.products);
        if (data.aiExplanation) {
          setAiExplanation(data.aiExplanation);
        }
      }
    } catch (err) {
      console.error('AI Search failed:', err);
    } finally {
      setAiSearching(false);
    }
  };

  // Cart operations
  const handleAddToCart = (product: Product) => {
    setCart(prev => {
      const existing = prev.find(item => item.product.id === product.id);
      if (existing) {
        return prev.map(item => 
          item.product.id === product.id 
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      }
      return [...prev, { product, quantity: 1 }];
    });
    setIsCartOpen(true);
  };

  const updateCartQuantity = (productId: number, delta: number) => {
    setCart(prev => prev.map(item => {
      if (item.product.id === productId) {
        const newQty = item.quantity + delta;
        return newQty > 0 ? { ...item, quantity: newQty } : null;
      }
      return item;
    }).filter(Boolean) as CartItem[]);
  };

  const handleToggleFavorite = async (productId: number) => {
    try {
      const token = window.sessionStorage.getItem('firebase_token') || 'demo_token';
      const res = await fetch(`/api/products/${productId}/favorite`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        setWishlistIds(prev => 
          prev.includes(productId) ? prev.filter(id => id !== productId) : [...prev, productId]
        );
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Add address handler
  const handleAddAddressSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAddrLine1) return;

    try {
      const token = window.sessionStorage.getItem('firebase_token') || 'demo_token';
      const res = await fetch('/api/user/addresses', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          name: newAddrName,
          addressLine1: newAddrLine1,
          city: newAddrCity,
          state: newAddrState,
          pincode: newAddrPincode,
        }),
      });

      if (res.ok) {
        const added = await res.json();
        setAddresses(prev => [added, ...prev]);
        setSelectedAddressId(added.id);
        setNewAddrLine1('');
        setShowAddAddress(false);
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Apply discount coupon
  const handleApplyCoupon = async () => {
    setCouponError('');
    if (!couponCode) return;

    try {
      const token = window.sessionStorage.getItem('firebase_token') || 'demo_token';
      const res = await fetch('/api/orders/coupons/validate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          code: couponCode,
          subtotal,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setCouponError(data.error || 'Failed to apply coupon');
        setDiscount(0);
        setAppliedCoupon('');
      } else {
        setDiscount(data.discountAmount);
        setAppliedCoupon(data.code);
        setCouponError('');
      }
    } catch (err) {
      setCouponError('Error connecting to promotion servers.');
    }
  };

  // Cart Calculations
  const subtotal = cart.reduce((sum, item) => {
    const finalPrice = item.product.price * (1 - item.product.discount / 100);
    return sum + finalPrice * item.quantity;
  }, 0);

  const deliveryFee = subtotal >= 1000 ? 0 : 49.00;
  const tax = subtotal * 0.18; // 18% excise tax
  const walletDeduction = useWallet ? Math.min(walletBalance, subtotal + deliveryFee + tax + driverTip - discount) : 0;
  const grandTotal = Math.max(0, subtotal + deliveryFee + tax + driverTip - discount - walletDeduction);

  // Checkout order placement
  const handlePlaceOrder = async () => {
    if (!selectedAddressId) {
      alert('Please save and select a delivery address first.');
      return;
    }

    try {
      const token = window.sessionStorage.getItem('firebase_token') || 'demo_token';
      const res = await fetch('/api/orders/place', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          items: cart.map(item => ({ productId: item.product.id, quantity: item.quantity })),
          addressId: selectedAddressId,
          couponCode: appliedCoupon,
          paymentMethod: useWallet && grandTotal === 0 ? 'wallet' : 'cod',
          useWallet,
          tipAmount: driverTip,
          deliveryInstructions: 'Ages 21+ verification required. Ring doorbell.',
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        if (data.complianceBlock) {
          alert(`Compliance Block: ${data.message}`);
        } else {
          alert(data.error || 'Checkout failed');
        }
      } else {
        setCart([]);
        setIsCartOpen(false);
        onRefreshProducts();
        onRefreshUser();
        onPlaceOrderSuccess(data.order.id);
      }
    } catch (err) {
      alert('Network error placing your order.');
    }
  };

  return (
    <div className="min-h-screen bg-dark-bg text-white pb-12">
      {/* Search Header Banner */}
      <div className="bg-gradient-to-b from-dark-card/80 to-dark-bg p-6 pb-10 border-b border-dark-border relative overflow-hidden">
        {/* Decorative glows */}
        <div className="absolute top-0 left-1/4 w-96 h-96 bg-brand-primary/10 rounded-full blur-3xl"></div>
        <div className="absolute top-1/2 right-1/4 w-96 h-96 bg-brand-accent/5 rounded-full blur-3xl"></div>

        <div className="max-w-6xl mx-auto flex flex-col md:flex-row md:items-center justify-between gap-6 relative">
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-brand-primary">
              <span className="flex h-2 w-2 rounded-full bg-brand-primary animate-pulse"></span>
              Ultra-fast 10-Min Delivery Active in Bangalore
            </div>
            <h1 className="text-4xl font-extrabold font-display text-white tracking-tight">
              Chilled Drinks, <span className="text-brand-accent">Delivered Instantly</span>
            </h1>
            <p className="text-gray-400 text-sm max-w-lg leading-relaxed">
              Order chilled beers, single malts, classic wines and RTD mixers. Fully certified under Karnataka Excise rules.
            </p>
          </div>

          {/* User Widget card */}
          <div 
            onClick={onOpenProfile}
            className="glass-panel border border-dark-border hover:border-brand-primary/30 p-4 rounded-2xl flex items-center gap-4 shrink-0 bg-dark-card/40 hover:bg-dark-card/60 max-w-xs cursor-pointer transition duration-150 group"
          >
            <div className="w-10 h-10 bg-white/5 group-hover:bg-brand-primary/10 rounded-xl border border-white/10 group-hover:border-brand-primary/20 flex items-center justify-center text-brand-accent group-hover:text-brand-primary transition duration-150">
              <User className="w-5 h-5" />
            </div>
            <div className="flex-1 min-w-0">
              <span className="text-xs text-gray-500 group-hover:text-gray-300 block truncate transition duration-150">Hello, {user.name || 'Friend'}</span>
              <div className="flex items-center gap-1.5 mt-0.5">
                <Wallet className="w-3.5 h-3.5 text-brand-primary" />
                <span className="font-mono text-xs font-bold text-white">₹{walletBalance.toFixed(1)}</span>
                <span className="text-[9px] bg-brand-primary/10 text-brand-primary font-bold px-1.5 py-0.5 rounded">Manage Profile</span>
              </div>
            </div>
            <button 
              onClick={(e) => {
                e.stopPropagation();
                onLogout();
              }}
              className="p-2 bg-white/5 hover:bg-white/10 text-red-400 border border-white/5 rounded-xl transition duration-150 relative z-10"
              title="Sign out"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* AI search and normal search bar */}
        <div className="max-w-3xl mx-auto mt-8 relative">
          <form onSubmit={handleAiSearch} className="flex gap-2 p-1 bg-black/40 border border-white/10 rounded-2xl">
            <div className="flex-1 flex items-center px-3.5 gap-2.5">
              <Search className="w-5 h-5 text-gray-400" />
              <input
                type="text"
                placeholder="Ask our AI Sommelier... e.g. Suggest a fruity white wine under ₹1500"
                value={aiSearchQuery}
                onChange={(e) => setAiSearchQuery(e.target.value)}
                className="w-full bg-transparent border-0 text-sm focus:outline-none text-white py-2"
              />
            </div>
            <button
              type="submit"
              disabled={aiSearching}
              className="bg-brand-primary hover:bg-brand-primary/95 text-white font-bold py-2.5 px-5 rounded-xl text-xs transition duration-150 tracking-wide uppercase font-display flex items-center gap-1.5 shadow-lg shadow-brand-primary/20"
            >
              <Bot className="w-4 h-4" />
              {aiSearching ? 'Analyzing Catalog...' : 'AI Ask'}
            </button>
          </form>

          {/* AI Search Explanation Alert */}
          {aiExplanation && (
            <div className="bg-brand-primary/5 border border-brand-primary/15 rounded-2xl p-4 mt-3 text-xs text-gray-300 leading-relaxed flex gap-2.5">
              <Sparkles className="w-4 h-4 text-brand-primary shrink-0 mt-0.5" />
              <p>{aiExplanation}</p>
            </div>
          )}
        </div>
      </div>

      {/* Main Container */}
      <div className="max-w-6xl mx-auto p-4 md:p-6 grid grid-cols-1 lg:grid-cols-4 gap-8">
        
        {/* Left column sidebar (Address management, Coupon codes, support tickets) */}
        <div className="space-y-6">
          {/* Active legal compliance badge */}
          <div className="p-4 rounded-2xl glass-panel border border-brand-primary/20 flex gap-3">
            <ShieldCheck className="w-5 h-5 text-brand-primary shrink-0 mt-0.5" />
            <div>
              <span className="text-xs font-bold text-white block">Excise Compliant</span>
              <p className="text-[10px] text-gray-400 leading-normal mt-0.5">
                Age verification verified by regional administration officers.
              </p>
            </div>
          </div>

          {/* Address Card Selector */}
          <div className="glass-panel border border-dark-border p-4 rounded-2xl space-y-3 bg-dark-card/30">
            <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider flex items-center justify-between">
              <span>Delivery Address</span>
              <MapPin className="w-4 h-4 text-brand-primary" />
            </h3>

            {addresses.length === 0 ? (
              <p className="text-[11px] text-gray-500 leading-normal">
                No delivery addresses added yet. Add your address for 10-Min GPS delivery routing.
              </p>
            ) : (
              <div className="space-y-2 max-h-36 overflow-y-auto no-scrollbar pr-1">
                {addresses.map((addr) => (
                  <div
                    key={addr.id}
                    onClick={() => setSelectedAddressId(addr.id)}
                    className={`p-2.5 rounded-xl border text-left cursor-pointer transition duration-150 ${
                      selectedAddressId === addr.id
                        ? 'border-brand-primary bg-brand-primary/5'
                        : 'border-white/5 bg-white/5 hover:bg-white/10'
                    }`}
                  >
                    <span className="font-semibold text-xs text-white block">{addr.name}</span>
                    <p className="text-[10px] text-gray-400 leading-snug mt-0.5 truncate">{addr.addressLine1}</p>
                  </div>
                ))}
              </div>
            )}

            {!showAddAddress ? (
              <button
                onClick={() => setShowAddAddress(true)}
                className="w-full py-2 bg-white/5 hover:bg-white/10 text-white font-medium border border-white/5 rounded-xl text-xs transition duration-150"
              >
                + Add New Address
              </button>
            ) : (
              <form onSubmit={handleAddAddressSubmit} className="space-y-2 border-t border-white/5 pt-3">
                <input
                  type="text"
                  required
                  placeholder="Address (e.g., flat, apartment, lane)"
                  value={newAddrLine1}
                  onChange={(e) => setNewAddrLine1(e.target.value)}
                  className="w-full rounded-lg glass-input px-3 py-1.5 text-xs"
                />
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    required
                    placeholder="Pincode"
                    value={newAddrPincode}
                    onChange={(e) => setNewAddrPincode(e.target.value)}
                    className="w-full rounded-lg glass-input px-3 py-1.5 text-xs"
                  />
                  <button
                    type="submit"
                    className="bg-brand-primary hover:bg-brand-primary/95 text-white font-bold rounded-lg text-xs"
                  >
                    Save Address
                  </button>
                </div>
              </form>
            )}
          </div>

          {/* Coupon promotions slider card */}
          <div className="glass-panel border border-dark-border p-4 rounded-2xl space-y-2">
            <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider flex items-center gap-1">
              <Percent className="w-4 h-4 text-brand-accent" /> Active Promos
            </h3>
            <div className="p-3 bg-brand-accent/5 border border-brand-accent/15 rounded-xl text-left">
              <span className="font-mono font-bold text-xs text-brand-accent">DRINKITNEW</span>
              <p className="text-[10px] text-gray-300 mt-1">20% Off up to ₹500 on first order over ₹1000!</p>
            </div>
            <div className="p-3 bg-white/5 border border-white/5 rounded-xl text-left">
              <span className="font-mono font-bold text-xs text-white">CHILLOUT</span>
              <p className="text-[10px] text-gray-400 mt-1">10% Off up to ₹200 on all orders over ₹500.</p>
            </div>
          </div>
        </div>

        {/* Right 3 columns (Horizontal scroll categories and Products Catalog grid) */}
        <div className="lg:col-span-3 space-y-8">
          
          {/* Horizontal Scrolling Categories */}
          <div className="space-y-3">
            <h3 className="font-bold font-display text-sm text-white uppercase tracking-wider">Browse Categories</h3>
            <div className="flex gap-3 overflow-x-auto pb-2 no-scrollbar">
              <button
                onClick={() => setSelectedCategory(null)}
                className={`py-2 px-4 rounded-full text-xs font-semibold shrink-0 transition duration-150 border ${
                  selectedCategory === null
                    ? 'bg-brand-primary border-brand-primary text-white shadow-lg shadow-brand-primary/20'
                    : 'border-white/5 bg-white/5 text-gray-400 hover:bg-white/10'
                }`}
              >
                All Drinks
              </button>
              {categories.map((cat) => (
                <button
                  key={cat.id}
                  onClick={() => setSelectedCategory(cat.id)}
                  className={`py-2 px-4 rounded-full text-xs font-semibold shrink-0 transition duration-150 border ${
                    selectedCategory === cat.id
                      ? 'bg-brand-primary border-brand-primary text-white shadow-lg shadow-brand-primary/20'
                      : 'border-white/5 bg-white/5 text-gray-400 hover:bg-white/10'
                  }`}
                >
                  {cat.name}
                </button>
              ))}
            </div>
          </div>

          {/* Products Grid */}
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <h3 className="font-bold font-display text-sm text-white uppercase tracking-wider">Trending Spirits</h3>
              <button
                onClick={onOpenAiPlanner}
                className="text-brand-accent hover:underline text-xs font-bold flex items-center gap-1 bg-brand-accent/10 py-1.5 px-3.5 rounded-xl border border-brand-accent/20"
              >
                <PartyPopper className="w-4 h-4 animate-bounce" /> Plan Party with AI
              </button>
            </div>

            {displayProducts.length === 0 ? (
              <div className="text-center py-12 text-gray-500 text-sm">
                No products found in our excise catalogs matching your query.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6">
                {displayProducts.map((p) => {
                  const isFav = wishlistIds.includes(p.id);
                  const isOutOfStock = p.stock === 0;

                  return (
                    <div 
                      key={p.id} 
                      className="glass-panel border border-dark-border rounded-3xl p-4 flex flex-col justify-between group hover:border-white/10 transition duration-150 bg-dark-card/45 relative"
                    >
                      {/* Product discount badge */}
                      {p.discount > 0 && (
                        <span className="absolute top-3 left-3 bg-brand-accent text-dark-bg font-extrabold text-[9px] px-2 py-0.5 rounded-full uppercase tracking-wider z-10 animate-pulse">
                          {p.discount}% OFF
                        </span>
                      )}

                      {/* Favorite button */}
                      <button 
                        onClick={() => handleToggleFavorite(p.id)}
                        className={`absolute top-3 right-3 p-1.5 rounded-full border border-white/5 transition duration-150 z-10 ${
                          isFav ? 'bg-red-500/10 text-red-500' : 'bg-black/30 text-gray-400 hover:text-white'
                        }`}
                      >
                        <Heart className={`w-3.5 h-3.5 ${isFav ? 'fill-red-500' : ''}`} />
                      </button>

                      {/* Image Frame */}
                      <div className="w-full h-40 rounded-2xl overflow-hidden bg-black/20 mb-4 flex items-center justify-center relative">
                        <img 
                          src={p.imageUrl} 
                          alt={p.name} 
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover group-hover:scale-105 transition duration-200" 
                        />
                      </div>

                      {/* Brand & Name */}
                      <div className="space-y-1">
                        <span className="text-[10px] font-bold text-gray-500 uppercase tracking-wider">{p.brand}</span>
                        <h4 className="font-bold font-display text-sm text-white group-hover:text-brand-primary transition duration-150 truncate leading-tight">
                          {p.name}
                        </h4>
                        
                        <div className="flex items-center gap-2 text-[10px] text-gray-400 pt-0.5">
                          <span>{p.size}</span>
                          <span>•</span>
                          <span className="text-brand-accent font-medium">{p.alcoholPercentage}% ABV</span>
                        </div>
                      </div>

                      {/* Footer Cost and Add to Cart button */}
                      <div className="flex items-center justify-between mt-4 pt-3 border-t border-white/5">
                        <div>
                          <span className="text-xs text-gray-500 line-through">
                            {p.discount > 0 ? `₹${p.price}` : ''}
                          </span>
                          <span className="text-base font-extrabold font-display text-white block">
                            ₹{p.discount > 0 ? (p.price * (1 - p.discount / 100)).toFixed(0) : p.price}
                          </span>
                        </div>

                        {isOutOfStock ? (
                          <span className="text-[10px] text-red-400 font-bold uppercase py-1.5 px-3 border border-red-500/10 bg-red-500/5 rounded-xl">
                            Sold Out
                          </span>
                        ) : (
                          <button
                            onClick={() => handleAddToCart(p)}
                            className="bg-brand-primary hover:bg-brand-primary/95 text-white font-bold py-2 px-4 rounded-xl text-xs transition duration-150 shadow-md shadow-brand-primary/10 flex items-center gap-1"
                          >
                            Add <Plus className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Shopping Cart Slider Drawer overlay */}
      {isCartOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex justify-end">
          <div className="w-full max-w-md bg-dark-bg h-full shadow-2xl border-l border-dark-border flex flex-col justify-between relative">
            
            {/* Drawer top */}
            <div className="p-4 border-b border-dark-border bg-dark-card/50 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <ShoppingBag className="w-5 h-5 text-brand-primary" />
                <span className="font-bold text-sm">Checkout Basket ({cart.length} items)</span>
              </div>
              <button 
                onClick={() => setIsCartOpen(false)}
                className="p-1.5 bg-white/5 border border-white/5 hover:bg-white/10 rounded-xl transition duration-150 text-gray-400"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Drawer middle scrollable body */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4 no-scrollbar">
              {cart.length === 0 ? (
                <div className="text-center py-20 text-gray-500 text-xs">
                  Your delivery basket is currently empty.
                </div>
              ) : (
                <div className="space-y-4">
                  {/* Item Rows */}
                  <div className="space-y-3">
                    {cart.map((item) => {
                      const discountPrice = item.product.price * (1 - item.product.discount / 100);
                      return (
                        <div key={item.product.id} className="p-3 bg-white/5 border border-white/5 rounded-2xl flex items-center gap-3">
                          <img src={item.product.imageUrl} alt={item.product.name} className="w-12 h-12 object-cover rounded-lg shrink-0 bg-black/10" />
                          <div className="flex-1 min-w-0">
                            <span className="font-semibold text-xs text-white block truncate leading-snug">{item.product.name}</span>
                            <span className="text-[10px] text-gray-400 block mt-0.5">{item.product.size} • ₹{discountPrice.toFixed(0)}</span>
                          </div>
                          
                          {/* Quantity selector */}
                          <div className="flex items-center gap-2 bg-black/40 border border-white/10 rounded-xl p-1 shrink-0">
                            <button onClick={() => updateCartQuantity(item.product.id, -1)} className="p-1 text-gray-400 hover:text-white">
                              <Minus className="w-3.5 h-3.5" />
                            </button>
                            <span className="font-mono text-xs font-semibold px-1 text-white">{item.quantity}</span>
                            <button onClick={() => updateCartQuantity(item.product.id, 1)} className="p-1 text-gray-400 hover:text-white">
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Driver Tip Sliding Scale */}
                  <div className="bg-white/5 border border-white/5 rounded-2xl p-4 text-left">
                    <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block">Deliver Partner Tips (Karnataka Region)</span>
                    <p className="text-[10px] text-gray-500 mt-0.5">100% of tips are credited to Rohan's wallet.</p>
                    <div className="grid grid-cols-4 gap-2 mt-2.5">
                      {[15, 30, 50, 75].map((tip) => (
                        <button
                          key={tip}
                          onClick={() => setDriverTip(tip)}
                          className={`py-1.5 rounded-xl border text-xs font-semibold transition duration-150 ${
                            driverTip === tip
                              ? 'border-brand-primary bg-brand-primary/10 text-white'
                              : 'border-white/5 bg-white/5 text-gray-400 hover:bg-white/10'
                          }`}
                        >
                          ₹{tip}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Promo Input */}
                  <div className="space-y-1.5 bg-white/5 border border-white/5 rounded-2xl p-4">
                    <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block">Apply Promo Coupon</span>
                    <div className="flex gap-2 mt-1.5">
                      <input
                        type="text"
                        placeholder="e.g. DRINKITNEW"
                        value={couponCode}
                        onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                        className="flex-1 glass-input px-3.5 py-1.5 text-xs rounded-xl font-mono uppercase"
                      />
                      <button
                        onClick={handleApplyCoupon}
                        className="bg-brand-primary hover:bg-brand-primary/95 text-white font-bold py-1 px-4 rounded-xl text-xs"
                      >
                        Apply
                      </button>
                    </div>
                    {couponError && <span className="text-[10px] text-red-400">{couponError}</span>}
                    {appliedCoupon && <span className="text-[10px] text-brand-primary font-bold">Successfully applied coupon {appliedCoupon}! Discount ₹{discount}</span>}
                  </div>

                  {/* Wallet Check offset */}
                  {walletBalance > 0 && (
                    <div className="bg-white/5 border border-white/5 rounded-2xl p-4 flex items-center justify-between">
                      <div className="text-left">
                        <span className="text-xs font-semibold text-white block">Pay using wallet balance</span>
                        <span className="text-[10px] text-gray-400">Current balance: ₹{walletBalance.toFixed(1)}</span>
                      </div>
                      <input
                        type="checkbox"
                        checked={useWallet}
                        onChange={(e) => setUseWallet(e.target.checked)}
                        className="accent-brand-primary h-4 w-4"
                      />
                    </div>
                  )}

                  {/* Billing Details breakdown */}
                  <div className="bg-white/5 border border-white/5 rounded-2xl p-4 space-y-2 text-xs">
                    <div className="flex justify-between">
                      <span className="text-gray-400">Cart Subtotal</span>
                      <span className="font-mono text-white">₹{subtotal.toFixed(1)}</span>
                    </div>
                    {discount > 0 && (
                      <div className="flex justify-between text-brand-primary">
                        <span>Coupon Discount</span>
                        <span className="font-mono">-₹{discount.toFixed(1)}</span>
                      </div>
                    )}
                    <div className="flex justify-between">
                      <span className="text-gray-400">Delivery Charge</span>
                      <span className="font-mono text-white">{deliveryFee === 0 ? 'FREE' : `₹${deliveryFee.toFixed(1)}`}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-400">Excise Stamp Tax (18% GST)</span>
                      <span className="font-mono text-white">₹{tax.toFixed(1)}</span>
                    </div>
                    {driverTip > 0 && (
                      <div className="flex justify-between">
                        <span className="text-gray-400">Driver Tip</span>
                        <span className="font-mono text-white">₹{driverTip.toFixed(1)}</span>
                      </div>
                    )}
                    {useWallet && walletDeduction > 0 && (
                      <div className="flex justify-between text-brand-primary">
                        <span>Paid from Wallet</span>
                        <span className="font-mono">-₹{walletDeduction.toFixed(1)}</span>
                      </div>
                    )}
                    <div className="border-t border-white/5 pt-2 flex justify-between items-center text-sm font-bold">
                      <span>Total Amount Payable</span>
                      <span className="font-mono text-brand-accent">₹{grandTotal.toFixed(1)}</span>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Drawer bottom buttons */}
            {cart.length > 0 && (
              <div className="p-4 bg-dark-card/50 border-t border-dark-border space-y-3">
                <button
                  onClick={handlePlaceOrder}
                  className="w-full bg-brand-primary hover:bg-brand-primary/95 text-white font-bold py-3.5 rounded-xl text-xs transition duration-150 tracking-wider uppercase shadow-xl shadow-brand-primary/20 flex items-center justify-center gap-1.5"
                >
                  Place Cash on Delivery / COD Order <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
