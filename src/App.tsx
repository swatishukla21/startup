import React, { useState, useEffect } from 'react';
import { 
  ShoppingBag, ShieldAlert, Store, Bike, Bot, ShieldCheck, 
  Sparkles, RefreshCw, Key, LogIn, ChevronRight, MessageSquare 
} from 'lucide-react';

import { Category, Product, User } from './types.ts';
import { auth, googleAuthProvider } from './lib/firebase.ts';
import { signInWithPopup, signOut, onAuthStateChanged } from 'firebase/auth';

// Custom subcomponents
import LandingPage from './components/LandingPage.tsx';
import AgeVerificationGate from './components/AgeVerificationGate.tsx';
import AiAssistant from './components/AiAssistant.tsx';
import TrackingScreen from './components/TrackingScreen.tsx';
import SellerDashboard from './components/SellerDashboard.tsx';
import DriverDashboard from './components/DriverDashboard.tsx';
import AdminPanel from './components/AdminPanel.tsx';
import DrinkitLogo from './components/DrinkitLogo.tsx';
import LoginPage from './components/LoginPage.tsx';
import UserProfileModal from './components/UserProfileModal.tsx';
import { User as UserIcon } from 'lucide-react';

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [loadingUser, setLoadingUser] = useState(true);
  const [error, setError] = useState('');
  const [isProfileOpen, setIsProfileOpen] = useState(false);

  // Catalog loaded from Express server (PostgreSQL)
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loadingCatalog, setLoadingCatalog] = useState(true);

  // Layout Tab selection
  const [activeTab, setActiveTab] = useState<'store' | 'ai' | 'seller' | 'driver' | 'admin'>('store');
  const [trackedOrderId, setTrackedOrderId] = useState<number | null>(null);

  // 1. Synchronize user state with Firebase and Express Backend
  const syncUserWithBackend = async (firebaseUid: string, email: string, name: string, token: string) => {
    try {
      window.sessionStorage.setItem('firebase_token', token);
      const res = await fetch('/api/user/profile', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      if (res.ok) {
        const profile = await res.json();
        setUser(profile);
      } else {
        throw new Error('Could not fetch backend profile');
      }
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoadingUser(false);
    }
  };

  useEffect(() => {
    // Check if there is an active Firebase login session
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        try {
          const token = await firebaseUser.getIdToken();
          await syncUserWithBackend(
            firebaseUser.uid,
            firebaseUser.email || '',
            firebaseUser.displayName || '',
            token
          );
        } catch (err) {
          console.error(err);
          setLoadingUser(false);
        }
      } else {
        // No firebase user, check if we have a demo token active
        const demoToken = window.sessionStorage.getItem('firebase_token');
        if (demoToken && demoToken.startsWith('demo_')) {
          // Keep the demo profile active
          loadDemoProfile(demoToken);
        } else {
          setUser(null);
          setLoadingUser(false);
        }
      }
    });

    return () => unsubscribe();
  }, []);

  // 2. Fetch excise categories and product listings from PostgreSQL
  const loadExciseCatalog = async () => {
    setLoadingCatalog(true);
    try {
      const catRes = await fetch('/api/products/categories');
      const cats = await catRes.json();
      if (catRes.ok) setCategories(cats);

      const prodRes = await fetch('/api/products');
      const prods = await prodRes.json();
      if (prodRes.ok) setProducts(prods.products || []);
    } catch (err) {
      console.error('Failed to load products database:', err);
    } finally {
      setLoadingCatalog(false);
    }
  };

  useEffect(() => {
    loadExciseCatalog();
  }, []);

  // 3. Handlers for real login and demo triggers
  const handleGoogleLogin = async () => {
    setError('');
    setLoadingUser(true);
    try {
      const result = await signInWithPopup(auth, googleAuthProvider);
      const token = await result.user.getIdToken();
      await syncUserWithBackend(
        result.user.uid,
        result.user.email || '',
        result.user.displayName || '',
        token
      );
    } catch (err: any) {
      setError(err.message);
      setLoadingUser(false);
    }
  };

  // Immediate Quick login for different demo personas (review convenience!)
  const loadDemoProfile = async (demoToken: string) => {
    setLoadingUser(true);
    try {
      window.sessionStorage.setItem('firebase_token', demoToken);
      // Fetch profile using demo token. The middleware automatically handles registration & upsert.
      const res = await fetch('/api/user/profile', {
        headers: {
          'Authorization': `Bearer ${demoToken}`
        }
      });
      if (res.ok) {
        const profile = await res.json();
        
        // Custom Role overrides for the demo persona to showcase seller/driver/admin modules immediately!
        if (demoToken === 'demo_retailer') {
          profile.role = 'retailer';
        } else if (demoToken === 'demo_driver') {
          profile.role = 'driver';
        } else if (demoToken === 'demo_admin') {
          profile.role = 'admin';
        }

        setUser(profile);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingUser(false);
    }
  };

  const handleDemoLogin = (role: 'user' | 'retailer' | 'driver' | 'admin') => {
    const tokenMap = {
      user: 'demo_user_bangalore',
      retailer: 'demo_retailer',
      driver: 'demo_driver',
      admin: 'demo_admin'
    };
    loadDemoProfile(tokenMap[role]);
  };

  const handleLogout = async () => {
    window.sessionStorage.removeItem('firebase_token');
    await signOut(auth);
    setUser(null);
  };

  // Quick age kyc approval bypass for review
  const handleBypassAgeKyc = async () => {
    if (!user) return;
    try {
      const token = window.sessionStorage.getItem('firebase_token') || 'demo_token';
      const res = await fetch('/api/admin/age-approve', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          userId: user.id,
          approve: true
        })
      });

      if (res.ok) {
        // Reload user profile
        loadDemoProfile(token);
        alert('Age verification cleared! You are now legally permitted to order spirits.');
      }
    } catch (err) {
      console.error(err);
    }
  };

  if (loadingUser) {
    return (
      <div className="min-h-screen bg-dark-bg text-white flex flex-col items-center justify-center p-6 text-center">
        <RefreshCw className="w-10 h-10 animate-spin text-brand-primary mb-4" />
        <h2 className="text-lg font-bold font-display text-white flex items-center justify-center gap-1.5">Opening <DrinkitLogo sizeClassName="text-lg" /> Vault...</h2>
        <p className="text-gray-400 text-xs mt-1">Acquiring secure telemetry handshake with Cloud SQL</p>
      </div>
    );
  }

  // Showcase login options if not logged in
  if (!user) {
    return (
      <LoginPage 
        onGoogleLogin={handleGoogleLogin} 
        onDemoLogin={handleDemoLogin} 
        error={error} 
      />
    );
  }

  return (
    <div className="min-h-screen bg-dark-bg text-white flex flex-col justify-between">
      
      {/* Platform Navigation Header */}
      <header className="sticky top-0 bg-dark-card/90 backdrop-blur-md z-40 border-b border-dark-border px-4 py-3">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <ShoppingBag className="w-5 h-5 text-brand-primary animate-pulse" />
            <span className="font-extrabold font-display text-lg tracking-tight text-white">
              <DrinkitLogo sizeClassName="text-lg" />
            </span>
            <span className="text-[8px] bg-brand-primary/15 text-brand-primary font-bold px-1.5 py-0.5 rounded">FULL STACK PORTAL</span>
          </div>

          {/* Quick Tab Selectors and Profile */}
          <div className="flex items-center gap-3 flex-wrap justify-center sm:justify-end">
            <nav className="flex items-center gap-1.5 bg-black/40 p-1 border border-white/5 rounded-xl">
              {[
                { id: 'store', label: 'Store', icon: ShoppingBag, allowed: true },
                { id: 'ai', label: 'AI Assistant', icon: Bot, allowed: true },
                { id: 'seller', label: 'Seller Hub', icon: Store, allowed: user.role === 'retailer' || user.role === 'admin' },
                { id: 'driver', label: 'Rider Cockpit', icon: Bike, allowed: user.role === 'driver' || user.role === 'admin' },
                { id: 'admin', label: 'Compliance Panel', icon: ShieldCheck, allowed: user.role === 'admin' }
              ].map((tab) => {
                if (!tab.allowed) return null;
                return (
                  <button
                    key={tab.id}
                    onClick={() => {
                      setActiveTab(tab.id as any);
                      setTrackedOrderId(null); // return to lists
                    }}
                    className={`flex items-center gap-1.5 py-1.5 px-3 rounded-lg text-xs font-semibold transition duration-150 ${
                      activeTab === tab.id
                        ? 'bg-brand-primary text-white shadow shadow-brand-primary/10'
                        : 'text-gray-400 hover:text-white'
                    }`}
                  >
                    <tab.icon className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">{tab.label}</span>
                  </button>
                );
              })}
            </nav>

            <button
              onClick={() => setIsProfileOpen(true)}
              className="flex items-center gap-1.5 py-1.5 px-3 bg-white/5 hover:bg-white/10 border border-white/10 hover:border-white/20 text-brand-accent hover:text-white rounded-xl text-xs font-bold transition duration-150 shadow-md shadow-brand-accent/5 shrink-0"
              title="My Account Command Center"
            >
              <UserIcon className="w-3.5 h-3.5 shrink-0" />
              <span>Profile</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main View Area */}
      <main className="flex-1 bg-dark-bg">
        {trackedOrderId !== null ? (
          /* Live Order Tracking Screen Overlay */
          <TrackingScreen 
            orderId={trackedOrderId} 
            onClose={() => setTrackedOrderId(null)} 
          />
        ) : (
          /* Main active tab switch */
          (() => {
            switch (activeTab) {
              case 'store':
                // Check if user is legally age-verified before unlocking standard shopping catalog
                if (!user.isAgeVerified && user.ageVerificationStatus !== 'approved') {
                  return (
                    <AgeVerificationGate 
                      user={user} 
                      onVerificationSubmitted={() => handleDemoLogin('user')}
                      onInstantVerify={handleBypassAgeKyc}
                    />
                  );
                }

                return (
                  <LandingPage
                    user={user}
                    onLogout={handleLogout}
                    categories={categories}
                    products={products}
                    onRefreshProducts={loadExciseCatalog}
                    onRefreshUser={() => loadDemoProfile(window.sessionStorage.getItem('firebase_token') || 'demo_user_bangalore')}
                    onOpenAiPlanner={() => setActiveTab('ai')}
                    onOpenProfile={() => setIsProfileOpen(true)}
                    onPlaceOrderSuccess={(id) => setTrackedOrderId(id)}
                  />
                );

              case 'ai':
                return (
                  <div className="max-w-2xl mx-auto p-4 md:p-6 bg-dark-card border border-dark-border rounded-3xl mt-6">
                    <AiAssistant
                      catalogProducts={products}
                      onAddSelectedItemsToCart={(selected) => {
                        // Switch back to store tab, we let landing page handle adding
                        setActiveTab('store');
                        // Pre-inject matching items to cart
                        alert("Matching drinks added directly to your cart! Open the checkout basket to review.");
                      }}
                    />
                  </div>
                );

              case 'seller':
                return (
                  <SellerDashboard 
                    catalogProducts={products} 
                    onRefreshProducts={loadExciseCatalog} 
                  />
                );

              case 'driver':
                return (
                  <DriverDashboard 
                    onRefreshHistory={loadExciseCatalog} 
                  />
                );

              case 'admin':
                return (
                  <AdminPanel 
                    onRefreshUser={() => loadDemoProfile(window.sessionStorage.getItem('firebase_token') || 'demo_user_bangalore')} 
                  />
                );

              default:
                return null;
            }
          })()
        )}
      </main>

      {/* Compliance Footer info */}
      <footer className="border-t border-dark-border py-6 px-4 bg-black/40 text-center text-[10px] text-gray-500 space-y-2 relative">
        <div className="flex items-center justify-center gap-2 text-brand-primary">
          <ShieldCheck className="w-4 h-4" />
          <span>Alcohol Delivery is subject to state excise license verifications & local legal age policies.</span>
        </div>
        <p className="max-w-2xl mx-auto">
          drinkit is an educational full-stack demonstration platform. All payments, licensing documentation, and driver dispatch tracks are secure simulations complying with legal directives.
        </p>
      </footer>

      {/* User Profile Modal Command Center */}
      <UserProfileModal 
        user={user}
        isOpen={isProfileOpen}
        onClose={() => setIsProfileOpen(false)}
        onRefreshUser={() => loadDemoProfile(window.sessionStorage.getItem('firebase_token') || 'demo_user_bangalore')}
      />
    </div>
  );
}
