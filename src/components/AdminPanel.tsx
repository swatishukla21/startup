import React, { useState, useEffect } from 'react';
import { ShieldCheck, BarChart3, Users, DollarSign, Sparkles, Check, X, ShieldAlert, RefreshCw } from 'lucide-react';
import { User } from '../types.ts';
import DrinkitLogo from './DrinkitLogo.tsx';

interface Props {
  onRefreshUser: () => void;
}

export default function AdminPanel({ onRefreshUser }: Props) {
  const [metrics, setMetrics] = useState<any>(null);
  const [ageQueue, setAgeQueue] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [actioningId, setActioningId] = useState<number | null>(null);

  const fetchAdminData = async () => {
    setLoading(true);
    try {
      const token = window.sessionStorage.getItem('firebase_token') || 'demo_token';
      
      // Fetch stats
      const statsRes = await fetch('/api/admin/dashboard', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const stats = await statsRes.json();
      if (statsRes.ok) {
        setMetrics(stats.metrics);
      }

      // Fetch pending age list
      const queueRes = await fetch('/api/admin/age-queue', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const queue = await queueRes.json();
      if (queueRes.ok) {
        setAgeQueue(queue);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAdminData();
  }, []);

  const handleApproveAge = async (userId: number, approve: boolean) => {
    setActioningId(userId);
    try {
      const token = window.sessionStorage.getItem('firebase_token') || 'demo_token';
      const res = await fetch('/api/admin/age-approve', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({ userId, approve }),
      });

      if (res.ok) {
        alert(approve ? 'User Age KYC approved successfully! They are now legally cleared to order alcohol.' : 'Verification rejected.');
        onRefreshUser();
        fetchAdminData();
      } else {
        const d = await res.json();
        alert(d.error || 'Failed to update age verification');
      }
    } catch (err) {
      console.error(err);
    } finally {
      setActioningId(null);
    }
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto p-4 md:p-6 bg-dark-bg text-white">
      {/* Admin Title */}
      <div className="glass-panel border border-dark-border p-6 rounded-3xl flex items-center justify-between relative overflow-hidden">
        <div className="absolute top-0 right-0 w-32 h-32 bg-brand-primary/10 rounded-full blur-2xl"></div>
        <div>
          <h2 className="text-2xl font-bold font-display text-white flex items-center gap-2">
            <ShieldCheck className="w-6 h-6 text-brand-primary" /> <DrinkitLogo sizeClassName="text-2xl" /> Compliance & Operations
          </h2>
          <p className="text-gray-400 text-xs mt-1">
            Excise Regulation Officer Panel • Authorized State Portal
          </p>
        </div>
        <button 
          onClick={fetchAdminData}
          className="p-2 bg-white/5 rounded-xl hover:bg-white/10 text-brand-primary transition duration-150"
        >
          <RefreshCw className="w-4 h-4" />
        </button>
      </div>

      {/* Stats Summary Grid */}
      {metrics && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { label: 'Platform Revenue', value: `₹${metrics.totalRevenue}`, icon: DollarSign, color: 'text-brand-primary' },
            { label: 'Total Placed Orders', value: metrics.totalOrders, icon: BarChart3, color: 'text-brand-accent' },
            { label: 'Licensed Retailers', value: metrics.totalRetailers, icon: ShieldCheck, color: 'text-blue-400' },
            { label: 'Platform Users', value: metrics.totalUsers, icon: Users, color: 'text-purple-400' }
          ].map((item, i) => (
            <div key={i} className="glass-panel border border-dark-border p-4 rounded-2xl flex items-center gap-3">
              <div className="p-2.5 bg-white/5 rounded-xl text-brand-primary">
                <item.icon className="w-5 h-5" />
              </div>
              <div>
                <span className="block text-[10px] text-gray-500 uppercase font-bold tracking-wider">{item.label}</span>
                <span className="text-lg font-bold font-display text-white">{item.value}</span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Interactive Compliance Queue */}
      <div className="glass-panel border border-dark-border p-6 rounded-3xl space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-bold font-display text-base text-white">Age Verification Approvals</h3>
            <p className="text-xs text-gray-400">Review government-issued IDs for state age compliance check.</p>
          </div>
          <span className="text-[10px] font-bold text-brand-accent bg-brand-accent/10 py-1 px-2.5 rounded-full uppercase tracking-wider animate-pulse">
            {ageQueue.length} Pending
          </span>
        </div>

        {loading ? (
          <div className="text-center py-8 text-gray-500 text-xs">Accessing encryption queues...</div>
        ) : ageQueue.length === 0 ? (
          <div className="text-center py-10 bg-white/5 border border-dashed border-white/5 rounded-2xl text-gray-400 text-xs">
            🎉 Compliance clean! No pending age verifications in the queue.
            <p className="text-[10px] text-gray-500 mt-1">Users are auto-notified when they submit document scans.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {ageQueue.map((user) => {
              // Calculate DOB year
              const yearsOld = user.dob ? new Date().getFullYear() - new Date(user.dob).getFullYear() : 'N/A';

              return (
                <div key={user.id} className="p-5 bg-white/5 border border-white/5 rounded-2xl flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="space-y-2">
                    <div>
                      <span className="text-xs text-gray-400 block font-mono">USER ID #{user.id}</span>
                      <span className="font-bold text-sm text-white">{user.name || 'Anonymous User'}</span>
                      <span className="text-gray-400 text-xs block mt-0.5">{user.email}</span>
                    </div>

                    <div className="grid grid-cols-2 gap-4 text-xs">
                      <div>
                        <span className="text-gray-500 text-[10px] uppercase font-bold">Declared DOB</span>
                        <p className="font-semibold text-white mt-0.5">{user.dob || 'N/A'}</p>
                      </div>
                      <div>
                        <span className="text-gray-500 text-[10px] uppercase font-bold">Document Type</span>
                        <p className="font-semibold text-brand-accent uppercase mt-0.5">{user.govIdType || 'License'}</p>
                      </div>
                    </div>
                  </div>

                  {/* ID Document mock container */}
                  <div className="grid grid-cols-2 gap-2 text-center text-[10px]">
                    <div className="p-2 border border-white/5 bg-black/20 rounded-xl">
                      <span className="text-gray-500 block">ID Copy</span>
                      <a href={user.govIdUrl || '#'} target="_blank" referrerPolicy="no-referrer" className="text-brand-primary font-semibold hover:underline block mt-1">View ID Doc</a>
                    </div>
                    <div className="p-2 border border-white/5 bg-black/20 rounded-xl">
                      <span className="text-gray-500 block">Live Selfie</span>
                      <a href={user.selfieUrl || '#'} target="_blank" referrerPolicy="no-referrer" className="text-brand-primary font-semibold hover:underline block mt-1">View Portrait</a>
                    </div>
                  </div>

                  {/* Approve Action buttons */}
                  <div className="flex items-center gap-2 border-t md:border-t-0 border-white/5 pt-3 md:pt-0">
                    <button
                      onClick={() => handleApproveAge(user.id, false)}
                      disabled={actioningId === user.id}
                      className="p-2.5 bg-red-500/10 hover:bg-red-500/20 rounded-xl text-red-400 border border-red-500/15 transition duration-150"
                      title="Reject verification"
                    >
                      <X className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleApproveAge(user.id, true)}
                      disabled={actioningId === user.id}
                      className="flex items-center gap-1.5 py-2 px-4 bg-brand-primary hover:bg-brand-primary/95 text-white font-bold rounded-xl text-xs transition duration-150 shadow-md shadow-brand-primary/10"
                    >
                      <Check className="w-4 h-4" /> Approve KYC
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
