import React, { useState, useEffect } from 'react';
import { Bike, ShieldAlert, Navigation, Star, DollarSign, CheckSquare, Compass, Send, RefreshCw } from 'lucide-react';

interface Props {
  onRefreshHistory: () => void;
}

export default function DriverDashboard({ onRefreshHistory }: Props) {
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isOnline, setIsOnline] = useState(true);
  const [otpInput, setOtpInput] = useState('');
  const [submittingOtp, setSubmittingOtp] = useState<number | null>(null);

  const fetchDriverOrders = async () => {
    setLoading(true);
    try {
      const token = window.sessionStorage.getItem('firebase_token') || 'demo_token';
      const res = await fetch('/api/orders/history', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      const data = await res.json();
      if (res.ok) {
        // filter orders that need delivery or are already delivered by this rider
        setOrders(data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDriverOrders();
  }, []);

  const handleVerifyOtp = async (orderId: number, correctOtp: string) => {
    if (otpInput !== correctOtp) {
      alert('Verification Error: Invalid Customer ID OTP. Handover denied under legal compliance rules.');
      return;
    }

    setSubmittingOtp(orderId);
    try {
      const token = window.sessionStorage.getItem('firebase_token') || 'demo_token';
      const res = await fetch(`/api/orders/${orderId}/status`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ status: 'delivered' })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to update order status');

      alert(`OTP Verified successfully! Order #${orderId} has been legally delivered. Payout credited to your wallet.`);
      setOtpInput('');
      onRefreshHistory();
      fetchDriverOrders();
    } catch (err: any) {
      console.error('Verify OTP error:', err);
      alert(`Delivery verification failed: ${err.message}`);
    } finally {
      setSubmittingOtp(null);
    }
  };

  // Active delivery items
  const activeDeliveries = orders.filter(o => o.status !== 'delivered' && o.status !== 'cancelled');
  const finishedDeliveries = orders.filter(o => o.status === 'delivered');

  // Payout calculation
  const totalPayout = finishedDeliveries.reduce((sum, o) => sum + 40 + o.tipAmount, 0); // ₹40 base payout per run + customer tips!

  return (
    <div className="space-y-6 max-w-4xl mx-auto p-4 md:p-6 bg-dark-bg text-white">
      {/* Rider Header */}
      <div className="glass-panel border border-dark-border p-5 rounded-3xl flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 bg-brand-primary/10 rounded-2xl flex items-center justify-center text-brand-primary border border-brand-primary/15">
            <Bike className="w-6 h-6 animate-bounce" />
          </div>
          <div>
            <h2 className="text-xl font-bold font-display text-white">Rider Cockpit (drinkit Champ)</h2>
            <p className="text-xs text-gray-400">Rider ID: #RID-5829 • Vehicle: Activa 6G (KA-03-EL-1293)</p>
          </div>
        </div>

        {/* Status switch */}
        <button
          onClick={() => setIsOnline(!isOnline)}
          className={`px-5 py-2.5 rounded-2xl font-bold text-xs tracking-wider uppercase border transition duration-150 ${
            isOnline
              ? 'bg-brand-primary/10 border-brand-primary/20 text-brand-primary'
              : 'bg-red-500/10 border-red-500/20 text-red-400'
          }`}
        >
          ● {isOnline ? 'Online & Active' : 'Offline'}
        </button>
      </div>

      {/* Grid: Rider earnings */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
        <div className="glass-panel border border-dark-border p-4 rounded-2xl flex items-center gap-3">
          <div className="p-2 bg-white/5 rounded-xl text-brand-accent">
            <DollarSign className="w-5 h-5" />
          </div>
          <div>
            <span className="block text-[9px] text-gray-500 uppercase font-bold tracking-wider">Today's Payouts</span>
            <span className="text-lg font-bold font-display text-white">₹{totalPayout}</span>
          </div>
        </div>

        <div className="glass-panel border border-dark-border p-4 rounded-2xl flex items-center gap-3">
          <div className="p-2 bg-white/5 rounded-xl text-brand-primary">
            <CheckSquare className="w-5 h-5" />
          </div>
          <div>
            <span className="block text-[9px] text-gray-500 uppercase font-bold tracking-wider">Completed Runs</span>
            <span className="text-lg font-bold font-display text-white">{finishedDeliveries.length} trips</span>
          </div>
        </div>

        <div className="col-span-2 sm:col-span-1 glass-panel border border-dark-border p-4 rounded-2xl flex items-center gap-3">
          <div className="p-2 bg-white/5 rounded-xl text-blue-400">
            <Star className="w-5 h-5" />
          </div>
          <div>
            <span className="block text-[9px] text-gray-500 uppercase font-bold tracking-wider">Service Rating</span>
            <span className="text-lg font-bold font-display text-white">4.92 / 5.00</span>
          </div>
        </div>
      </div>

      {/* Main Delivery Queue */}
      <div className="space-y-4">
        <div className="flex justify-between items-center">
          <h3 className="font-bold font-display text-sm text-white uppercase tracking-wider">Active Dispatch Tasks</h3>
          <button 
            onClick={fetchDriverOrders} 
            className="p-2 bg-white/5 rounded-xl hover:bg-white/10 text-brand-primary border border-white/5 transition duration-150"
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
        </div>

        {!isOnline ? (
          <div className="glass-panel border border-dark-border rounded-2xl p-8 text-center text-gray-500 text-xs">
            You are currently OFFLINE. Go online to accept nearby deliveries.
          </div>
        ) : loading ? (
          <div className="text-center py-8 text-gray-500 text-xs">Loading trips...</div>
        ) : activeDeliveries.length === 0 ? (
          <div className="glass-panel border border-dark-border rounded-2xl p-8 text-center text-gray-400 text-xs">
            No active runs. All Bangalore orders are fully dispatched!
          </div>
        ) : (
          <div className="space-y-4">
            {activeDeliveries.map((o) => (
              <div key={o.id} className="glass-panel border border-dark-border p-5 rounded-3xl space-y-4 relative overflow-hidden bg-dark-card/40">
                <div className="absolute top-0 right-0 w-24 h-24 bg-brand-accent/5 rounded-full blur-2xl"></div>
                
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-white/5 pb-3">
                  <div>
                    <span className="text-[10px] text-brand-accent font-mono">TASK ROUTE #{o.id}</span>
                    <h4 className="font-bold text-sm text-white mt-1">Pickup: Central Licensed Warehouse</h4>
                  </div>
                  <div className="text-right">
                    <span className="text-xs text-gray-400">Rider Fee: <span className="text-white font-semibold">₹40.00</span></span>
                    <span className="block text-[10px] text-brand-primary">Customer Tip: +₹{o.tipAmount}</span>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs text-gray-300">
                  <div className="flex items-start gap-2.5">
                    <Navigation className="w-4 h-4 text-brand-primary shrink-0 mt-0.5" />
                    <div>
                      <span className="font-semibold text-white block">Delivery Instructions:</span>
                      <p className="text-gray-400 text-[11px] leading-relaxed mt-0.5">
                        {o.deliveryInstructions || 'Leave at reception if unverified. Must complete face-to-face age scan.'}
                      </p>
                    </div>
                  </div>

                  {/* Compliance OTP verification form */}
                  <div className="bg-black/30 border border-white/5 p-4 rounded-2xl space-y-3">
                    <div className="flex items-center gap-1.5 text-[10px] font-bold text-brand-accent uppercase tracking-wider">
                      <Compass className="w-3.5 h-3.5" /> Mandated Age Handover verification
                    </div>
                    
                    <p className="text-[10px] text-gray-400 leading-normal">
                      Ask the customer for the secure OTP shown on their screen. Enter the 4-digit code below to legally complete delivery.
                    </p>

                    <div className="flex gap-2">
                      <input
                        type="text"
                        maxLength={4}
                        placeholder="e.g. 4820"
                        value={otpInput}
                        onChange={(e) => setOtpInput(e.target.value)}
                        className="flex-1 glass-input px-3 py-1.5 text-center text-xs font-mono font-bold tracking-widest rounded-xl"
                      />
                      <button
                        onClick={() => handleVerifyOtp(o.id, o.otp)}
                        disabled={submittingOtp === o.id || otpInput.length < 4}
                        className="bg-brand-primary hover:bg-brand-primary/95 disabled:opacity-50 text-white font-bold px-4 rounded-xl text-[10px] uppercase transition duration-150 shadow-md shadow-brand-primary/10"
                      >
                        Verify & Clear
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
