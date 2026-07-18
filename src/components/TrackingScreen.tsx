import React, { useEffect, useState } from 'react';
import { MapPin, Phone, Star, ShieldCheck, Check, Clock, Bike, Compass, Receipt, RefreshCw } from 'lucide-react';
import { OrderTrackPayload } from '../types.ts';

interface Props {
  orderId: number;
  onClose: () => void;
}

export default function TrackingScreen({ orderId, onClose }: Props) {
  const [trackData, setTrackData] = useState<OrderTrackPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchTracking = async () => {
    try {
      const token = window.sessionStorage.getItem('firebase_token') || 'demo_token';
      const res = await fetch(`/api/orders/track/${orderId}`, {
        headers: {
          'Authorization': `Bearer ${token}`,
        }
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to fetch tracking');
      setTrackData(data);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTracking();
    // Poll every 5 seconds for real-time motion and state progression simulation!
    const interval = setInterval(fetchTracking, 5000);
    return () => clearInterval(interval);
  }, [orderId]);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center p-12 text-center text-gray-400">
        <RefreshCw className="w-8 h-8 animate-spin text-brand-primary mb-4" />
        <p className="text-sm font-semibold text-white">Connecting to GPS satellites...</p>
        <p className="text-xs mt-1">Locating assigned delivery rider</p>
      </div>
    );
  }

  if (error || !trackData) {
    return (
      <div className="p-8 text-center text-red-400 glass-panel rounded-2xl border border-red-500/20 max-w-sm mx-auto">
        <p className="text-sm font-semibold">Failed to load tracking path</p>
        <p className="text-xs mt-1 text-gray-400">{error || 'Unknown tracking issue'}</p>
        <button onClick={onClose} className="mt-4 text-xs font-semibold text-brand-primary underline">
          Go Back
        </button>
      </div>
    );
  }

  const { order, items, eta, driverLocation, payoutDetails } = trackData;

  // Active status progression helper
  const statuses = [
    { key: 'placed', label: 'Order Placed', desc: 'Awaiting retailer approval' },
    { key: 'accepted', label: 'Accepted', desc: 'Licensed store packing items' },
    { key: 'preparing', label: 'Preparing', desc: 'Age check & stamp certified' },
    { key: 'out_for_delivery', label: 'In Transit', desc: 'Rider speed-delivering' },
    { key: 'delivered', label: 'Delivered', desc: 'Handed over securely' },
  ];

  const getStatusIndex = (currStatus: string) => {
    return statuses.findIndex(s => s.key === currStatus);
  };

  const currIndex = getStatusIndex(order.status);

  // SVG dimensions for animated map tracking
  const width = 400;
  const height = 150;
  // Pin coordinates
  const storeX = 40;
  const storeY = 100;
  const userX = 360;
  const userY = 50;

  // Driver dynamic position along the path (X, Y) based on status
  let riderX = storeX;
  let riderY = storeY;
  
  if (order.status === 'out_for_delivery') {
    // Dynamically calculate mid-path rider position based on a small simulated swing
    const t = (Date.now() % 10000) / 10000; // loop progress 0 -> 1 every 10s
    riderX = storeX + (userX - storeX) * t;
    riderY = storeY + (userY - storeY) * t - Math.sin(t * Math.PI) * 20; // curve arc
  } else if (order.status === 'delivered') {
    riderX = userX;
    riderY = userY;
  }

  return (
    <div className="space-y-6 max-w-2xl mx-auto p-4 md:p-6 bg-dark-bg text-white">
      {/* Header card with ETA */}
      <div className="glass-panel border border-dark-border p-6 rounded-3xl flex flex-col md:flex-row md:items-center justify-between gap-4 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-32 h-32 bg-brand-primary/10 rounded-full blur-2xl"></div>
        <div>
          <span className="text-[10px] font-bold text-brand-primary bg-brand-primary/10 px-2.5 py-1 rounded-full uppercase tracking-wider">
            Simulated GPS Track Active
          </span>
          <h2 className="text-3xl font-black font-display text-white tracking-tight mt-3">
            {order.status === 'delivered' ? 'Arrived & Delivered! 🎉' : `Delivering in ${eta}`}
          </h2>
          <p className="text-gray-400 text-xs mt-1.5 flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-brand-accent" />
            Order #{order.id} • Pinned Bangalore Location
          </p>
        </div>

        {/* Secure OTP block */}
        <div className="bg-brand-accent/5 border border-brand-accent/20 rounded-2xl p-4 flex items-center gap-3 shrink-0">
          <div>
            <span className="block text-[9px] font-bold text-gray-400 uppercase tracking-wider mb-0.5">Secure Handover OTP</span>
            <span className="font-mono text-xl font-bold text-brand-accent tracking-widest">{order.otp}</span>
          </div>
          <div className="p-2 bg-brand-accent/10 rounded-xl text-brand-accent">
            <ShieldCheck className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* SVG Path Route Visual Tracker */}
      <div className="glass-panel border border-dark-border rounded-3xl p-4 overflow-hidden relative bg-black/40">
        <div className="absolute top-3 left-4 flex items-center gap-1 text-[10px] text-gray-500 font-mono">
          <Compass className="w-3 h-3 animate-spin" /> LIVE RADAR PATH (BANGALORE EAST CENTRAL)
        </div>
        
        <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-auto mt-4">
          {/* Path outline dotted */}
          <path
            d={`M ${storeX} ${storeY} Q ${(storeX+userX)/2} ${(storeY+userY)/2 - 20} ${userX} ${userY}`}
            fill="none"
            stroke="rgba(255, 255, 255, 0.08)"
            strokeWidth="4"
          />
          {/* Active progress colored path */}
          {order.status === 'out_for_delivery' || order.status === 'delivered' ? (
            <path
              d={`M ${storeX} ${storeY} Q ${(storeX+userX)/2} ${(storeY+userY)/2 - 20} ${riderX} ${riderY}`}
              fill="none"
              stroke="#12B76A"
              strokeWidth="4"
              strokeDasharray="4 2"
              className="animate-pulse"
            />
          ) : null}

          {/* Licensed Store node */}
          <circle cx={storeX} cy={storeY} r="8" fill="#12B76A" opacity="0.3" className="pulse-ring" />
          <circle cx={storeX} cy={storeY} r="5" fill="#12B76A" />
          <text x={storeX - 15} y={storeY + 20} fill="#9ca3af" fontSize="9" fontWeight="bold">LICENSED SHOP</text>

          {/* User target node */}
          <circle cx={userX} cy={userY} r="8" fill="#FDB022" opacity="0.3" />
          <circle cx={userX} cy={userY} r="5" fill="#FDB022" />
          <text x={userX - 25} y={userY - 12} fill="#9ca3af" fontSize="9" fontWeight="bold">YOUR HOME</text>

          {/* Rider animated node */}
          {order.status !== 'delivered' && (
            <g transform={`translate(${riderX - 10}, ${riderY - 10})`}>
              <rect width="20" height="20" rx="6" fill="#12B76A" className="shadow-lg" />
              <g transform="scale(0.8) translate(2, 2)">
                <path d="M5 22h14M5 2h14" stroke="#fff" strokeWidth="1.5" />
                <circle cx="12" cy="12" r="3" fill="#fff" />
              </g>
            </g>
          )}
        </svg>
      </div>

      {/* Grid: Driver profile and timeline */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Progress Timeline */}
        <div className="glass-panel border border-dark-border p-6 rounded-3xl space-y-5">
          <h3 className="font-bold font-display text-sm text-white uppercase tracking-wider">Step Progress</h3>
          <div className="space-y-6 relative before:absolute before:left-3 before:top-2 before:bottom-2 before:w-[1px] before:bg-white/5">
            {statuses.map((step, idx) => {
              const isDone = idx < currIndex;
              const isCurrent = idx === currIndex;
              return (
                <div key={step.key} className="flex gap-4 items-start relative z-10">
                  <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold transition duration-150 border ${
                    isDone 
                      ? 'bg-brand-primary border-brand-primary text-white' 
                      : isCurrent 
                        ? 'bg-brand-accent/20 border-brand-accent text-brand-accent animate-pulse' 
                        : 'bg-dark-bg border-white/5 text-gray-500'
                  }`}>
                    {isDone ? <Check className="w-3.5 h-3.5" /> : idx + 1}
                  </div>
                  <div>
                    <h4 className={`text-xs font-semibold ${isCurrent ? 'text-brand-accent' : isDone ? 'text-white' : 'text-gray-500'}`}>
                      {step.label}
                    </h4>
                    <p className="text-[10px] text-gray-400 mt-0.5">{step.desc}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Assigned Rider & Order Details */}
        <div className="space-y-6">
          {/* Driver Profile */}
          <div className="glass-panel border border-dark-border p-5 rounded-3xl flex items-center gap-4">
            <div className="w-12 h-12 bg-white/5 rounded-2xl flex items-center justify-center text-brand-primary border border-white/5 relative">
              <Bike className="w-6 h-6" />
              <span className="absolute bottom-0 right-0 w-3 h-3 bg-brand-primary border-2 border-dark-bg rounded-full"></span>
            </div>
            <div className="flex-1">
              <span className="block text-[9px] font-bold text-gray-500 uppercase tracking-wider">Delivery Partner</span>
              <h4 className="font-bold text-sm text-white">{driverLocation.name}</h4>
              <p className="text-gray-400 text-xs mt-0.5 flex items-center gap-1">
                <Star className="w-3.5 h-3.5 text-brand-accent fill-brand-accent" />
                {driverLocation.rating} • Bangalore Central Zone
              </p>
            </div>
            <a 
              href={`tel:${driverLocation.phone}`}
              className="p-3 bg-white/5 hover:bg-white/10 rounded-2xl border border-white/5 text-brand-primary transition duration-150"
            >
              <Phone className="w-4 h-4" />
            </a>
          </div>

          {/* Items Summary list */}
          <div className="glass-panel border border-dark-border p-5 rounded-3xl space-y-3">
            <h3 className="font-bold font-display text-xs text-white uppercase tracking-wider flex items-center justify-between">
              <span>Items list ({items.length})</span>
              <Receipt className="w-4 h-4 text-gray-400" />
            </h3>
            <div className="divide-y divide-white/5 max-h-36 overflow-y-auto pr-1 no-scrollbar">
              {items.map((it, i) => (
                <div key={i} className="py-2 flex justify-between items-center text-xs">
                  <div className="flex items-center gap-2.5">
                    <img src={it.imageUrl || ''} alt={it.name} className="w-8 h-8 rounded-lg object-cover" />
                    <div>
                      <span className="text-white font-medium block">{it.name}</span>
                      <span className="text-[10px] text-gray-400">Qty: {it.quantity}</span>
                    </div>
                  </div>
                  <span className="font-mono text-white">₹{it.price * it.quantity}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="text-center pt-2">
        <button
          onClick={onClose}
          className="bg-white/5 hover:bg-white/10 border border-white/5 rounded-xl py-2.5 px-6 text-xs font-semibold tracking-wide transition duration-150"
        >
          Return to Shopping Page
        </button>
      </div>
    </div>
  );
}
