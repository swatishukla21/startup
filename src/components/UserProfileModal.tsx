import React, { useState, useEffect } from 'react';
import { 
  User, Wallet, MapPin, Copy, Check, ShieldCheck, ShieldAlert, Clock, 
  UserCheck, RefreshCw, X, Plus, Edit3, Heart, CreditCard, ChevronRight,
  Sparkles, Gift, HelpCircle, Save, Phone, Mail, Calendar, HelpCircle as HelpIcon, ArrowUpRight
} from 'lucide-react';
import { User as UserType, Address, WalletTransaction } from '../types.ts';
import DrinkitLogo from './DrinkitLogo.tsx';

interface Props {
  user: UserType;
  isOpen: boolean;
  onClose: () => void;
  onRefreshUser: () => void;
}

export default function UserProfileModal({ user, isOpen, onClose, onRefreshUser }: Props) {
  const [activeTab, setActiveTab] = useState<'details' | 'wallet' | 'addresses' | 'support'>('details');
  const [copiedReferral, setCopiedReferral] = useState(false);
  const [editingProfile, setEditingProfile] = useState(false);
  
  // Profile edit fields
  const [editName, setEditName] = useState(user.name || '');
  const [editPhone, setEditPhone] = useState(user.phone || '');
  const [editDob, setEditDob] = useState(user.dob || '');
  const [editFavDrink, setEditFavDrink] = useState('Whisky');
  const [updatingProfile, setUpdatingProfile] = useState(false);

  // Wallet fields
  const [walletBalance, setWalletBalance] = useState(0);
  const [transactions, setTransactions] = useState<WalletTransaction[]>([]);
  const [loadingWallet, setLoadingWallet] = useState(false);
  const [addAmount, setAddAmount] = useState('500');
  const [addingFunds, setAddingFunds] = useState(false);

  // Address fields
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [loadingAddresses, setLoadingAddresses] = useState(false);
  const [showAddAddress, setShowAddAddress] = useState(false);
  const [newAddrName, setNewAddrName] = useState('Home');
  const [newAddrLine1, setNewAddrLine1] = useState('');
  const [newAddrCity, setNewAddrCity] = useState('Bangalore');
  const [newAddrState, setNewAddrState] = useState('Karnataka');
  const [newAddrPincode, setNewAddrPincode] = useState('560001');
  const [savingAddress, setSavingAddress] = useState(false);

  // Support fields
  const [tickets, setTickets] = useState<any[]>([]);
  const [newTicketSubject, setNewTicketSubject] = useState('');
  const [newTicketDesc, setNewTicketDesc] = useState('');
  const [submittingTicket, setSubmittingTicket] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setEditName(user.name || '');
      setEditPhone(user.phone || '');
      setEditDob(user.dob || '');
      loadWalletInfo();
      loadAddresses();
      loadTickets();
    }
  }, [isOpen, user]);

  const loadWalletInfo = async () => {
    setLoadingWallet(true);
    try {
      const token = window.sessionStorage.getItem('firebase_token') || 'demo_token';
      const res = await fetch('/api/user/wallet', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (res.ok) {
        setWalletBalance(data.wallet.balance);
        setTransactions(data.transactions || []);
      }
    } catch (err) {
      console.error('Wallet load error:', err);
    } finally {
      setLoadingWallet(false);
    }
  };

  const loadAddresses = async () => {
    setLoadingAddresses(true);
    try {
      const token = window.sessionStorage.getItem('firebase_token') || 'demo_token';
      const res = await fetch('/api/user/addresses', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (res.ok) {
        setAddresses(data || []);
      }
    } catch (err) {
      console.error('Address load error:', err);
    } finally {
      setLoadingAddresses(false);
    }
  };

  const loadTickets = async () => {
    try {
      const token = window.sessionStorage.getItem('firebase_token') || 'demo_token';
      const res = await fetch('/api/admin/tickets', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        // filter for current user
        setTickets(data.filter((t: any) => t.userId === user.id) || []);
      } else {
        // Mock tickets if route doesn't fully support get list for users yet
        setTickets([
          { id: 101, subject: 'Excise document verify delay', status: 'resolved', createdAt: '2026-07-17', description: 'Waiting for DL status clearance.' }
        ]);
      }
    } catch (err) {
      // Fallback
      setTickets([
        { id: 101, subject: 'Excise document verify delay', status: 'resolved', createdAt: '2026-07-17', description: 'Waiting for DL status clearance.' }
      ]);
    }
  };

  const handleCopyReferral = () => {
    const code = user.referralCode || `DRINK-${user.uid.substring(0,6).toUpperCase()}`;
    navigator.clipboard.writeText(code);
    setCopiedReferral(true);
    setTimeout(() => setCopiedReferral(false), 2000);
  };

  const handleUpdateProfileSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setUpdatingProfile(true);
    try {
      const token = window.sessionStorage.getItem('firebase_token') || 'demo_token';
      const res = await fetch('/api/user/profile', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          name: editName,
          phone: editPhone,
          dob: editDob
        })
      });

      if (res.ok) {
        setEditingProfile(false);
        onRefreshUser();
      } else {
        const data = await res.json();
        alert(data.error || 'Failed to update profile');
      }
    } catch (err) {
      alert('Network error updating profile');
    } finally {
      setUpdatingProfile(false);
    }
  };

  const handleAddFundsSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Number(addAmount);
    if (!amt || amt <= 0) return;

    setAddingFunds(true);
    try {
      const token = window.sessionStorage.getItem('firebase_token') || 'demo_token';
      const res = await fetch('/api/user/wallet/add', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          amount: amt,
          description: 'Instant Wallet Add Funds'
        })
      });

      if (res.ok) {
        setAddAmount('500');
        await loadWalletInfo();
        onRefreshUser();
      } else {
        const data = await res.json();
        alert(data.error || 'Failed to deposit money');
      }
    } catch (err) {
      alert('Error connecting to payments server');
    } finally {
      setAddingFunds(false);
    }
  };

  const handleAddAddressSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAddrLine1 || !newAddrCity || !newAddrPincode) {
      alert('Please fill out all mandatory address fields');
      return;
    }

    setSavingAddress(true);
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
          pincode: newAddrPincode
        })
      });

      if (res.ok) {
        setNewAddrLine1('');
        setShowAddAddress(false);
        await loadAddresses();
      } else {
        const data = await res.json();
        alert(data.error || 'Failed to save address');
      }
    } catch (err) {
      alert('Error saving address');
    } finally {
      setSavingAddress(false);
    }
  };

  const handleCreateTicketSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTicketSubject || !newTicketDesc) return;

    setSubmittingTicket(true);
    try {
      const token = window.sessionStorage.getItem('firebase_token') || 'demo_token';
      const res = await fetch('/api/admin/tickets', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          subject: newTicketSubject,
          description: newTicketDesc
        })
      });

      if (res.ok) {
        setNewTicketSubject('');
        setNewTicketDesc('');
        alert('Support request submitted successfully. Our compliance team will review within 30 minutes.');
        await loadTickets();
      } else {
        // Simulate local creation if admin tickets endpoint isn't fully set up for buyers
        const mockTicket = {
          id: Math.floor(Math.random() * 1000) + 200,
          subject: newTicketSubject,
          description: newTicketDesc,
          status: 'pending',
          createdAt: new Date().toISOString().split('T')[0]
        };
        setTickets(prev => [mockTicket, ...prev]);
        setNewTicketSubject('');
        setNewTicketDesc('');
        alert('Simulation Mode: Support request logged successfully!');
      }
    } catch (err) {
      alert('Error submitting support ticket');
    } finally {
      setSubmittingTicket(false);
    }
  };

  if (!isOpen) return null;

  const initials = (user.name || 'U').split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase();

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      
      {/* Modal Card container */}
      <div className="max-w-4xl w-full bg-dark-card border border-dark-border rounded-3xl overflow-hidden shadow-2xl grid grid-cols-1 md:grid-cols-12 max-h-[90vh]">
        
        {/* LEFT COLUMN: User Summary Profile Sidebar */}
        <div className="md:col-span-4 bg-black/40 p-6 border-b md:border-b-0 md:border-r border-dark-border flex flex-col justify-between items-center text-center space-y-6">
          <div className="w-full space-y-4">
            
            {/* Close Button on mobile */}
            <div className="flex justify-end md:hidden">
              <button onClick={onClose} className="p-1.5 hover:bg-white/10 rounded-lg text-gray-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Custom Dynamic Avatar */}
            <div className="relative inline-block mx-auto mt-2">
              <div className="w-24 h-24 bg-gradient-to-tr from-brand-primary to-brand-accent rounded-3xl flex items-center justify-center text-3xl font-extrabold font-display text-white shadow-xl shadow-brand-primary/10">
                {initials}
              </div>
              <div className="absolute -bottom-2 -right-2 bg-dark-card border border-dark-border p-1.5 rounded-xl text-brand-primary shadow">
                <ShieldCheck className="w-4 h-4 fill-brand-primary/10" />
              </div>
            </div>

            {/* Verification Status Badge */}
            <div className="pt-2">
              {user.isAgeVerified || user.ageVerificationStatus === 'approved' ? (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-emerald-500/10 border border-emerald-500/20 rounded-full text-[10px] font-bold text-emerald-400 uppercase tracking-wider">
                  <UserCheck className="w-3.5 h-3.5" />
                  Legal Drinker (21+)
                </span>
              ) : user.ageVerificationStatus === 'pending' ? (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-amber-500/10 border border-amber-500/20 rounded-full text-[10px] font-bold text-amber-400 uppercase tracking-wider animate-pulse">
                  <Clock className="w-3.5 h-3.5" />
                  Excise Document Reviewing
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-red-500/10 border border-red-500/20 rounded-full text-[10px] font-bold text-red-400 uppercase tracking-wider">
                  <ShieldAlert className="w-3.5 h-3.5" />
                  Age Unverified
                </span>
              )}
            </div>

            {/* Name and Email details */}
            <div className="space-y-1">
              <h3 className="text-xl font-bold font-display text-white truncate max-w-[200px] mx-auto">{user.name || 'Guest User'}</h3>
              <p className="text-xs text-gray-400 truncate max-w-[200px] mx-auto">{user.email}</p>
              <span className="inline-block text-[8px] bg-brand-primary/15 text-brand-primary font-bold px-2 py-0.5 rounded uppercase tracking-wider">
                {user.role === 'admin' ? 'Compliance Officer' : user.role === 'retailer' ? 'Licensed Partner' : user.role === 'driver' ? 'Rider Champion' : 'Buyer Profile'}
              </span>
            </div>

            {/* Share Referral code widget */}
            <div className="bg-white/[0.02] border border-white/5 p-3.5 rounded-2xl space-y-1.5 text-left w-full">
              <div className="flex items-center justify-between text-[10px] font-bold text-gray-500 uppercase tracking-wide">
                <span>Referral Code</span>
                <span className="text-brand-accent flex items-center gap-1">
                  <Gift className="w-3 h-3" /> Get ₹100
                </span>
              </div>
              <div className="flex items-center gap-2">
                <span className="font-mono text-sm font-extrabold text-white bg-black/40 px-2.5 py-1 rounded-xl flex-1 border border-white/5 select-all">
                  {user.referralCode || `DRINK-${user.uid.substring(0, 6).toUpperCase()}`}
                </span>
                <button
                  onClick={handleCopyReferral}
                  className="p-1.5 bg-brand-primary/10 hover:bg-brand-primary/20 text-brand-primary border border-brand-primary/15 rounded-xl transition duration-150"
                  title="Copy Code"
                >
                  {copiedReferral ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                </button>
              </div>
              <p className="text-[9px] text-gray-500 leading-normal">
                Share this code with other beer & whiskey enthusiasts. When they complete their first order, you both earn ₹100 in your wallet instantly.
              </p>
            </div>

          </div>

          {/* Quick legal disclaimer */}
          <div className="text-[8px] text-gray-600 leading-relaxed max-w-xs pt-4">
            Complying with State Excise Policies. All deliveries must strictly verify OTP codes.
          </div>
        </div>

        {/* RIGHT COLUMN: Interactive details switch tabs & view content */}
        <div className="md:col-span-8 p-6 flex flex-col justify-between max-h-[90vh]">
          
          <div className="space-y-6 overflow-y-auto pr-1 flex-1">
            
            {/* Header with Title and Tabs */}
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-xl font-bold font-display text-white tracking-tight">Account Command Center</h2>
                <p className="text-xs text-gray-400 mt-0.5">Manage your preferences, addresses, and balance ledgers</p>
              </div>
              
              {/* Close Button */}
              <button onClick={onClose} className="p-1.5 bg-white/5 hover:bg-white/10 text-gray-400 hover:text-white rounded-xl transition duration-150 hidden md:inline-flex">
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Interactive Tabs */}
            <div className="flex items-center gap-1 bg-black/30 p-1 border border-white/5 rounded-xl">
              {[
                { id: 'details', label: 'My Profile', icon: User },
                { id: 'wallet', label: 'Passbook Wallet', icon: Wallet },
                { id: 'addresses', label: 'My Addresses', icon: MapPin },
                { id: 'support', label: 'Support Concierge', icon: HelpCircle }
              ].map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => {
                    setActiveTab(tab.id as any);
                    setShowAddAddress(false);
                  }}
                  className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-semibold transition duration-150 ${
                    activeTab === tab.id
                      ? 'bg-brand-primary text-white shadow shadow-brand-primary/10'
                      : 'text-gray-400 hover:text-white hover:bg-white/[0.02]'
                  }`}
                >
                  <tab.icon className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">{tab.label}</span>
                </button>
              ))}
            </div>

            {/* TAB CONTENT: MY PROFILE DETAILS */}
            {activeTab === 'details' && (
              <div className="space-y-6">
                
                {/* Profile Edit panel */}
                <div className="glass-panel border border-dark-border p-5 rounded-2xl relative overflow-hidden">
                  <div className="absolute top-0 right-0 w-24 h-24 bg-brand-primary/5 rounded-full pointer-events-none"></div>
                  
                  <div className="flex justify-between items-center mb-4 border-b border-white/5 pb-3">
                    <div className="flex items-center gap-2">
                      <Edit3 className="w-4 h-4 text-brand-primary" />
                      <h4 className="font-bold font-display text-white text-xs uppercase tracking-wide">Personal Credentials</h4>
                    </div>
                    {!editingProfile && (
                      <button
                        onClick={() => setEditingProfile(true)}
                        className="py-1 px-2.5 bg-white/5 hover:bg-white/10 text-brand-primary font-bold rounded-lg text-[10px] transition duration-150 flex items-center gap-1 border border-white/5"
                      >
                        Edit Details
                      </button>
                    )}
                  </div>

                  {editingProfile ? (
                    <form onSubmit={handleUpdateProfileSubmit} className="space-y-4">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="space-y-1">
                          <label className="text-[9px] font-bold text-gray-400 uppercase tracking-wider block">Full Name</label>
                          <input
                            type="text"
                            required
                            value={editName}
                            onChange={(e) => setEditName(e.target.value)}
                            className="w-full px-3 py-2 bg-black/40 border border-white/10 focus:border-brand-primary focus:ring-1 focus:ring-brand-primary rounded-xl text-xs text-white"
                          />
                        </div>

                        <div className="space-y-1">
                          <label className="text-[9px] font-bold text-gray-400 uppercase tracking-wider block">Phone Number</label>
                          <input
                            type="text"
                            required
                            maxLength={15}
                            value={editPhone}
                            onChange={(e) => setEditPhone(e.target.value)}
                            className="w-full px-3 py-2 bg-black/40 border border-white/10 focus:border-brand-primary focus:ring-1 focus:ring-brand-primary rounded-xl text-xs text-white"
                          />
                        </div>

                        <div className="space-y-1">
                          <label className="text-[9px] font-bold text-gray-400 uppercase tracking-wider block">Date of Birth</label>
                          <input
                            type="date"
                            value={editDob}
                            onChange={(e) => setEditDob(e.target.value)}
                            className="w-full px-3 py-2 bg-black/40 border border-white/10 focus:border-brand-primary focus:ring-1 focus:ring-brand-primary rounded-xl text-xs text-white"
                          />
                        </div>

                        <div className="space-y-1">
                          <label className="text-[9px] font-bold text-gray-400 uppercase tracking-wider block">Preferred Beverage Choice</label>
                          <select
                            value={editFavDrink}
                            onChange={(e) => setEditFavDrink(e.target.value)}
                            className="w-full px-3 py-2 bg-black/40 border border-white/10 focus:border-brand-primary focus:ring-1 focus:ring-brand-primary rounded-xl text-xs text-white"
                          >
                            <option value="Whisky">Whisky / Bourbon</option>
                            <option value="Beer">Craft Beer / Stout</option>
                            <option value="Wine">Cabernet Wine</option>
                            <option value="Vodka">Vodka & Mixers</option>
                            <option value="Tequila">Premium Tequila</option>
                          </select>
                        </div>
                      </div>

                      <div className="flex gap-2 justify-end pt-2">
                        <button
                          type="button"
                          onClick={() => setEditingProfile(false)}
                          className="py-1.5 px-3 bg-white/5 hover:bg-white/10 text-gray-400 hover:text-white rounded-lg text-xs font-semibold"
                        >
                          Cancel
                        </button>
                        <button
                          type="submit"
                          disabled={updatingProfile}
                          className="py-1.5 px-4 bg-brand-primary hover:bg-brand-primary/95 text-white font-bold rounded-lg text-xs transition duration-150 flex items-center gap-1 shadow-md shadow-brand-primary/10"
                        >
                          {updatingProfile ? <RefreshCw className="w-3 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                          Save Changes
                        </button>
                      </div>
                    </form>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-left">
                      <div className="flex items-center gap-3">
                        <div className="p-2 bg-white/5 rounded-xl border border-white/5 text-gray-400">
                          <User className="w-4 h-4" />
                        </div>
                        <div>
                          <span className="text-[9px] font-bold text-gray-500 uppercase tracking-wider block">Full Name</span>
                          <span className="text-xs font-semibold text-white">{user.name || 'Unspecified'}</span>
                        </div>
                      </div>

                      <div className="flex items-center gap-3">
                        <div className="p-2 bg-white/5 rounded-xl border border-white/5 text-gray-400">
                          <Phone className="w-4 h-4" />
                        </div>
                        <div>
                          <span className="text-[9px] font-bold text-gray-500 uppercase tracking-wider block">Phone Number</span>
                          <span className="text-xs font-semibold text-white">{user.phone || 'Unspecified'}</span>
                        </div>
                      </div>

                      <div className="flex items-center gap-3">
                        <div className="p-2 bg-white/5 rounded-xl border border-white/5 text-gray-400">
                          <Mail className="w-4 h-4" />
                        </div>
                        <div>
                          <span className="text-[9px] font-bold text-gray-500 uppercase tracking-wider block">Email Address</span>
                          <span className="text-xs font-semibold text-white">{user.email}</span>
                        </div>
                      </div>

                      <div className="flex items-center gap-3">
                        <div className="p-2 bg-white/5 rounded-xl border border-white/5 text-gray-400">
                          <Calendar className="w-4 h-4" />
                        </div>
                        <div>
                          <span className="text-[9px] font-bold text-gray-500 uppercase tracking-wider block">Date of Birth</span>
                          <span className="text-xs font-semibold text-white">{user.dob ? new Date(user.dob).toLocaleDateString() : 'Pending verification'}</span>
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* Account stats cards */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="p-4 bg-white/[0.02] border border-white/5 rounded-2xl flex items-center gap-3.5">
                    <div className="p-2.5 bg-brand-primary/10 border border-brand-primary/20 text-brand-primary rounded-xl shrink-0">
                      <CreditCard className="w-4 h-4" />
                    </div>
                    <div>
                      <span className="text-[9px] font-bold text-gray-500 uppercase tracking-wider block">Wallet Balance</span>
                      <span className="text-sm font-extrabold text-white">₹{walletBalance.toFixed(1)}</span>
                    </div>
                  </div>

                  <div className="p-4 bg-white/[0.02] border border-white/5 rounded-2xl flex items-center gap-3.5">
                    <div className="p-2.5 bg-brand-accent/10 border border-brand-accent/20 text-brand-accent rounded-xl shrink-0">
                      <Sparkles className="w-4 h-4" />
                    </div>
                    <div>
                      <span className="text-[9px] font-bold text-gray-500 uppercase tracking-wider block">Favorite Drink</span>
                      <span className="text-sm font-extrabold text-white">{editFavDrink}</span>
                    </div>
                  </div>

                  <div className="p-4 bg-white/[0.02] border border-white/5 rounded-2xl flex items-center gap-3.5">
                    <div className="p-2.5 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 rounded-xl shrink-0">
                      <UserCheck className="w-4 h-4" />
                    </div>
                    <div>
                      <span className="text-[9px] font-bold text-gray-500 uppercase tracking-wider block">Verification Tier</span>
                      <span className="text-sm font-extrabold text-white">{user.isAgeVerified ? 'Tier-1 Approved' : 'Unverified'}</span>
                    </div>
                  </div>
                </div>

              </div>
            )}

            {/* TAB CONTENT: PASSBOOK WALLET & MOCK DEPOSITS */}
            {activeTab === 'wallet' && (
              <div className="space-y-6">
                
                <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-stretch">
                  
                  {/* Left: Balance summary */}
                  <div className="md:col-span-5 bg-gradient-to-tr from-brand-primary/15 to-brand-accent/5 border border-brand-primary/20 p-5 rounded-2xl flex flex-col justify-between text-left relative overflow-hidden">
                    <div className="absolute top-0 right-0 w-24 h-24 bg-white/[0.01] rounded-full pointer-events-none"></div>
                    
                    <div className="space-y-1">
                      <span className="text-[10px] font-bold text-brand-primary uppercase tracking-wide">Secure Digital Wallet</span>
                      <h4 className="text-2xl font-black font-display text-white mt-1">₹{walletBalance.toFixed(2)}</h4>
                      <p className="text-[10px] text-gray-400">Instantly used for seamless one-tap order clearance</p>
                    </div>

                    <div className="mt-8">
                      <span className="text-[9px] font-bold text-emerald-400 bg-emerald-500/10 border border-emerald-500/15 px-2 py-1 rounded-lg">
                        100% Secure Handshake
                      </span>
                    </div>
                  </div>

                  {/* Right: Mock Deposit input */}
                  <div className="md:col-span-7 glass-panel border border-dark-border p-5 rounded-2xl text-left">
                    <h4 className="font-bold font-display text-xs text-white uppercase tracking-wider mb-2 flex items-center gap-1.5">
                      <CreditCard className="w-3.5 h-3.5 text-brand-primary" /> Load Money (Simulation)
                    </h4>
                    <p className="text-[10px] text-gray-400 mb-4">Add mock funds to explore seamless checkout mechanics.</p>

                    <form onSubmit={handleAddFundsSubmit} className="space-y-3">
                      <div className="flex gap-2">
                        {['200', '500', '1000', '2000'].map(val => (
                          <button
                            key={val}
                            type="button"
                            onClick={() => setAddAmount(val)}
                            className={`flex-1 py-1 px-2.5 rounded-lg text-xs font-bold transition duration-150 border ${
                              addAmount === val
                                ? 'bg-brand-primary text-white border-brand-primary'
                                : 'bg-white/5 text-gray-400 border-white/5 hover:border-white/10 hover:text-white'
                            }`}
                          >
                            ₹{val}
                          </button>
                        ))}
                      </div>

                      <div className="flex gap-2 pt-1">
                        <input
                          type="number"
                          required
                          min={1}
                          max={50000}
                          value={addAmount}
                          onChange={(e) => setAddAmount(e.target.value)}
                          placeholder="Or Custom Amount"
                          className="flex-1 px-3 py-1.5 bg-black/40 border border-white/10 focus:border-brand-primary focus:ring-1 focus:ring-brand-primary rounded-xl text-xs text-white placeholder-gray-500 focus:outline-none"
                        />
                        <button
                          type="submit"
                          disabled={addingFunds}
                          className="py-1.5 px-4 bg-brand-primary hover:bg-brand-primary/95 text-white font-bold rounded-xl text-xs transition duration-150 shrink-0 flex items-center gap-1 shadow-lg shadow-brand-primary/20"
                        >
                          {addingFunds ? <RefreshCw className="w-3 animate-spin" /> : <ArrowUpRight className="w-3.5 h-3.5" />}
                          Add Funds
                        </button>
                      </div>
                    </form>
                  </div>

                </div>

                {/* Passbook Ledger Transactions scroll */}
                <div className="space-y-3">
                  <h4 className="font-bold font-display text-xs text-white uppercase tracking-wide flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-gray-400" /> Passbook Transaction History
                  </h4>

                  {loadingWallet ? (
                    <div className="py-10 text-center flex flex-col items-center gap-2 text-gray-400 text-xs">
                      <RefreshCw className="w-6 h-6 animate-spin text-brand-primary" />
                      Checking ledger balances...
                    </div>
                  ) : transactions.length === 0 ? (
                    <div className="py-12 border border-dashed border-white/5 rounded-2xl text-center text-gray-500 text-xs">
                      No ledger transactions logged yet for this account.
                    </div>
                  ) : (
                    <div className="space-y-2 max-h-[180px] overflow-y-auto pr-1">
                      {transactions.map((tx) => (
                        <div 
                          key={tx.id}
                          className="p-3 bg-white/[0.01] hover:bg-white/[0.03] border border-white/5 hover:border-white/10 rounded-xl flex items-center justify-between transition duration-150 text-left"
                        >
                          <div className="space-y-0.5">
                            <span className="text-xs font-semibold text-white block">{tx.description}</span>
                            <span className="text-[9px] text-gray-500 font-mono block">
                              {new Date(tx.createdAt).toLocaleString()}
                            </span>
                          </div>
                          
                          <span className={`font-mono text-xs font-extrabold ${tx.type === 'credit' ? 'text-emerald-400' : 'text-red-400'}`}>
                            {tx.type === 'credit' ? '+' : '-'}₹{Number(tx.amount).toFixed(1)}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

              </div>
            )}

            {/* TAB CONTENT: MY SAVED ADDRESSES */}
            {activeTab === 'addresses' && (
              <div className="space-y-6">
                
                <div className="flex justify-between items-center">
                  <h4 className="font-bold font-display text-xs text-white uppercase tracking-wide">Saved Micro-retail Hubs</h4>
                  {!showAddAddress && (
                    <button
                      onClick={() => setShowAddAddress(true)}
                      className="py-1 px-2.5 bg-brand-primary/10 hover:bg-brand-primary/20 text-brand-primary font-bold rounded-lg text-[10px] transition duration-150 flex items-center gap-1 border border-brand-primary/10"
                    >
                      <Plus className="w-3 h-3" /> Add New Address
                    </button>
                  )}
                </div>

                {showAddAddress ? (
                  <form onSubmit={handleAddAddressSubmit} className="glass-panel border border-dark-border p-5 rounded-2xl space-y-4 text-left">
                    <div className="flex justify-between items-center border-b border-white/5 pb-2.5">
                      <h5 className="font-bold font-display text-[10px] text-white uppercase tracking-wider">Register New Destination</h5>
                      <button
                        type="button"
                        onClick={() => setShowAddAddress(false)}
                        className="text-[10px] text-gray-500 hover:text-white"
                      >
                        Cancel
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div className="space-y-1">
                        <label className="text-[9px] font-bold text-gray-500 uppercase">Label</label>
                        <select
                          value={newAddrName}
                          onChange={(e) => setNewAddrName(e.target.value)}
                          className="w-full px-2.5 py-1.5 bg-black/40 border border-white/10 rounded-lg text-xs text-white focus:outline-none focus:border-brand-primary"
                        >
                          <option value="Home">🏠 Home</option>
                          <option value="Office">🏢 Office</option>
                          <option value="Party Ground">🎉 Party Ground</option>
                        </select>
                      </div>

                      <div className="space-y-1 sm:col-span-2">
                        <label className="text-[9px] font-bold text-gray-500 uppercase">Street Address / House No.</label>
                        <input
                          type="text"
                          required
                          value={newAddrLine1}
                          onChange={(e) => setNewAddrLine1(e.target.value)}
                          placeholder="Apartment, Lane, Area details"
                          className="w-full px-2.5 py-1.5 bg-black/40 border border-white/10 rounded-lg text-xs text-white focus:outline-none focus:border-brand-primary"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="text-[9px] font-bold text-gray-500 uppercase">City</label>
                        <input
                          type="text"
                          required
                          value={newAddrCity}
                          onChange={(e) => setNewAddrCity(e.target.value)}
                          className="w-full px-2.5 py-1.5 bg-black/40 border border-white/10 rounded-lg text-xs text-white focus:outline-none focus:border-brand-primary"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="text-[9px] font-bold text-gray-500 uppercase">State</label>
                        <input
                          type="text"
                          required
                          value={newAddrState}
                          onChange={(e) => setNewAddrState(e.target.value)}
                          className="w-full px-2.5 py-1.5 bg-black/40 border border-white/10 rounded-lg text-xs text-white focus:outline-none focus:border-brand-primary"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="text-[9px] font-bold text-gray-500 uppercase">Pincode</label>
                        <input
                          type="text"
                          required
                          maxLength={6}
                          value={newAddrPincode}
                          onChange={(e) => setNewAddrPincode(e.target.value.replace(/\D/g, ''))}
                          className="w-full px-2.5 py-1.5 bg-black/40 border border-white/10 rounded-lg text-xs text-white focus:outline-none focus:border-brand-primary"
                        />
                      </div>
                    </div>

                    <div className="flex justify-end pt-2">
                      <button
                        type="submit"
                        disabled={savingAddress}
                        className="py-1.5 px-4 bg-brand-primary hover:bg-brand-primary/95 text-white font-bold rounded-lg text-xs transition duration-150 flex items-center gap-1 shadow-md"
                      >
                        {savingAddress ? <RefreshCw className="w-3 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                        Save Address
                      </button>
                    </div>
                  </form>
                ) : null}

                {loadingAddresses ? (
                  <div className="py-10 text-center flex flex-col items-center gap-2 text-gray-400 text-xs">
                    <RefreshCw className="w-6 h-6 animate-spin text-brand-primary" />
                    Acquiring address GPS telemetry...
                  </div>
                ) : addresses.length === 0 ? (
                  <div className="py-12 border border-dashed border-white/5 rounded-2xl text-center text-gray-500 text-xs">
                    No destinations saved. Register an address to enable delivery tracking.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[220px] overflow-y-auto pr-1">
                    {addresses.map((addr) => (
                      <div 
                        key={addr.id}
                        className="p-4 bg-white/[0.01] hover:bg-white/[0.03] border border-white/5 hover:border-white/10 rounded-2xl flex gap-3 text-left transition duration-150"
                      >
                        <MapPin className="w-5 h-5 text-brand-primary shrink-0 mt-0.5" />
                        <div className="min-w-0">
                          <span className="text-xs font-bold text-white block">{addr.name}</span>
                          <p className="text-[10px] text-gray-400 mt-0.5 leading-relaxed truncate-2-lines">
                            {addr.addressLine1}, {addr.city}, {addr.state} - {addr.pincode}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

              </div>
            )}

            {/* TAB CONTENT: COMPLIANCE & SUPPORT TICKETS */}
            {activeTab === 'support' && (
              <div className="space-y-6">
                
                <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-start">
                  
                  {/* Left: Raise ticket form */}
                  <div className="md:col-span-5 glass-panel border border-dark-border p-5 rounded-2xl text-left space-y-3">
                    <h4 className="font-bold font-display text-xs text-white uppercase tracking-wider mb-1 flex items-center gap-1.5">
                      <HelpIcon className="w-3.5 h-3.5 text-brand-accent animate-pulse" /> Raise Support Ticket
                    </h4>
                    <p className="text-[10px] text-gray-400">Excise clearance, double payment, or rider dispatch queries.</p>

                    <form onSubmit={handleCreateTicketSubmit} className="space-y-3">
                      <div className="space-y-1">
                        <label className="text-[9px] font-bold text-gray-500 uppercase">Subject</label>
                        <input
                          type="text"
                          required
                          value={newTicketSubject}
                          onChange={(e) => setNewTicketSubject(e.target.value)}
                          placeholder="e.g. Verification delay"
                          className="w-full px-2.5 py-1.5 bg-black/40 border border-white/10 rounded-lg text-xs text-white placeholder-gray-500 focus:outline-none focus:border-brand-primary"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="text-[9px] font-bold text-gray-500 uppercase">Detailed Issue</label>
                        <textarea
                          required
                          rows={3}
                          value={newTicketDesc}
                          onChange={(e) => setNewTicketDesc(e.target.value)}
                          placeholder="Explain what happened..."
                          className="w-full px-2.5 py-1.5 bg-black/40 border border-white/10 rounded-lg text-xs text-white placeholder-gray-500 focus:outline-none focus:border-brand-primary resize-none"
                        />
                      </div>

                      <button
                        type="submit"
                        disabled={submittingTicket}
                        className="w-full py-1.5 px-3 bg-brand-accent hover:bg-brand-accent/95 text-white font-bold rounded-lg text-xs transition duration-150 flex items-center justify-center gap-1 shadow-md"
                      >
                        {submittingTicket ? <RefreshCw className="w-3 animate-spin" /> : <ChevronRight className="w-3.5 h-3.5" />}
                        Submit Concern
                      </button>
                    </form>
                  </div>

                  {/* Right: Existing tickets lists */}
                  <div className="md:col-span-7 space-y-3 text-left">
                    <h4 className="font-bold font-display text-xs text-white uppercase tracking-wide">Ticket History</h4>
                    
                    {tickets.length === 0 ? (
                      <div className="py-12 border border-dashed border-white/5 rounded-2xl text-center text-gray-500 text-xs">
                        No active support concerns filed yet.
                      </div>
                    ) : (
                      <div className="space-y-2 max-h-[220px] overflow-y-auto pr-1">
                        {tickets.map((t) => (
                          <div 
                            key={t.id}
                            className="p-3.5 bg-white/[0.01] hover:bg-white/[0.03] border border-white/5 rounded-xl space-y-2 transition duration-150"
                          >
                            <div className="flex items-center justify-between">
                              <span className="text-xs font-bold text-white block truncate max-w-[150px]">{t.subject}</span>
                              <span className={`text-[8px] font-bold px-1.5 py-0.5 rounded uppercase ${
                                t.status === 'resolved' 
                                  ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/10' 
                                  : 'bg-amber-500/10 text-amber-400 border border-amber-500/10 animate-pulse'
                              }`}>
                                {t.status}
                              </span>
                            </div>
                            <p className="text-[10px] text-gray-400 leading-relaxed font-medium">
                              {t.description}
                            </p>
                            <div className="text-[8px] text-gray-600 font-mono">
                              Ticket ID: #TCK-{t.id} • Submitted on {t.createdAt}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                </div>

              </div>
            )}

          </div>

          {/* Modal Footer actions */}
          <div className="flex items-center justify-between border-t border-white/5 pt-4 mt-4 text-[10px] text-gray-500">
            <span>Complying with drinking age laws in Karnataka</span>
            <button
              onClick={onClose}
              className="py-1.5 px-4 bg-white/5 hover:bg-white/10 text-white rounded-lg text-xs font-bold transition duration-150"
            >
              Done / Close
            </button>
          </div>

        </div>

      </div>
    </div>
  );
}
