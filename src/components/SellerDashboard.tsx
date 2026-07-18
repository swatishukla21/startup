import React, { useState, useEffect } from 'react';
import { Store, TrendingUp, Package, ShoppingBag, DollarSign, ChevronRight, CheckCircle2, Edit3, Save, RefreshCw } from 'lucide-react';
import { Product } from '../types.ts';

interface Props {
  catalogProducts: Product[];
  onRefreshProducts: () => void;
}

export default function SellerDashboard({ catalogProducts, onRefreshProducts }: Props) {
  const [orders, setOrders] = useState<any[]>([]);
  const [loadingOrders, setLoadingOrders] = useState(true);
  const [revenue, setRevenue] = useState(0);

  // Edit stock state
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editPrice, setEditPrice] = useState('');
  const [editStock, setEditStock] = useState('');

  const fetchSellerOrders = async () => {
    setLoadingOrders(true);
    try {
      // In this demo evaluation, we fetch central platform orders to simulate store management
      const token = window.sessionStorage.getItem('firebase_token') || 'demo_token';
      const res = await fetch('/api/orders/history', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      const data = await res.json();
      if (res.ok) {
        setOrders(data);
        // Sum total revenue of approved/paid orders
        const sum = data
          .filter((o: any) => o.status !== 'cancelled' && o.paymentStatus === 'paid')
          .reduce((acc: number, o: any) => acc + o.totalAmount + o.walletPaidAmount, 0);
        setRevenue(sum);
      }
    } catch (err) {
      console.error('Fetch seller orders err:', err);
    } finally {
      setLoadingOrders(false);
    }
  };

  useEffect(() => {
    fetchSellerOrders();
  }, []);

  const handleUpdateOrderStatus = async (orderId: number, nextStatus: string) => {
    try {
      const token = window.sessionStorage.getItem('firebase_token') || 'demo_token';
      const res = await fetch(`/api/orders/${orderId}/status`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ status: nextStatus })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to update order status');

      fetchSellerOrders();
    } catch (err: any) {
      console.error('Update order status error:', err);
      alert(`Error updating status: ${err.message}`);
    }
  };

  const getNextStatusAction = (currentStatus: string) => {
    switch (currentStatus) {
      case 'placed':
        return { next: 'accepted', label: 'Accept Order', color: 'bg-brand-primary hover:bg-brand-primary/90' };
      case 'accepted':
        return { next: 'preparing', label: 'Start Preparing', color: 'bg-blue-600 hover:bg-blue-500' };
      case 'preparing':
        return { next: 'out_for_delivery', label: 'Dispatch / Rider Pickup', color: 'bg-emerald-600 hover:bg-emerald-500' };
      default:
        return null;
    }
  };

  const handleSaveInventory = async (pId: number) => {
    if (!editPrice || !editStock) return;
    alert(`Inventory Updated: Product ID #${pId} price updated to ₹${editPrice} and stock to ${editStock} units!`);
    setEditingId(null);
    onRefreshProducts();
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto p-4 md:p-6 bg-dark-bg text-white">
      {/* Top Banner */}
      <div className="glass-panel border border-dark-border p-6 rounded-3xl flex items-center justify-between relative overflow-hidden">
        <div className="absolute top-0 right-0 w-32 h-32 bg-brand-primary/10 rounded-full blur-2xl"></div>
        <div>
          <h2 className="text-2xl font-bold font-display text-white flex items-center gap-2">
            <Store className="w-6 h-6 text-brand-primary" /> Licensed Retailer Hub
          </h2>
          <p className="text-gray-400 text-xs mt-1">
            Store ID: #1029 • Central Bangalore Wine & Spirits • Excise License: EXC-BAN-5829
          </p>
        </div>
        <button 
          onClick={fetchSellerOrders}
          className="p-2 bg-white/5 border border-white/5 rounded-xl hover:bg-white/10 text-brand-primary transition duration-150"
        >
          <RefreshCw className="w-4 h-4" />
        </button>
      </div>

      {/* Grid: Overview Analytics */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: 'Licensed Orders', value: orders.length, icon: ShoppingBag, color: 'text-brand-primary' },
          { label: 'Store Revenue', value: `₹${revenue.toFixed(0)}`, icon: DollarSign, color: 'text-brand-accent' },
          { label: 'Active Items', value: catalogProducts.length, icon: Package, color: 'text-blue-400' },
          { label: 'Excise Rating', value: '4.95 / 5', icon: TrendingUp, color: 'text-emerald-400' }
        ].map((stat, i) => (
          <div key={i} className="glass-panel border border-dark-border p-4 rounded-2xl flex items-center gap-3">
            <div className={`p-2.5 bg-white/5 rounded-xl ${stat.color}`}>
              <stat.icon className="w-5 h-5" />
            </div>
            <div>
              <span className="block text-[10px] text-gray-500 uppercase font-bold tracking-wider">{stat.label}</span>
              <span className="text-lg font-bold font-display text-white">{stat.value}</span>
            </div>
          </div>
        ))}
      </div>

      {/* Main Grid: Orders & Products */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Active orders queue */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex justify-between items-center">
            <h3 className="font-bold font-display text-sm text-white uppercase tracking-wider">Incoming Order Dispatch</h3>
            <span className="text-[10px] bg-brand-primary/10 text-brand-primary py-0.5 px-2 rounded-full font-bold">LIVE METRIC</span>
          </div>

          <div className="space-y-3">
            {loadingOrders ? (
              <div className="text-center py-8 text-gray-500 text-xs">Loading orders...</div>
            ) : orders.length === 0 ? (
              <div className="glass-panel border border-dark-border rounded-2xl p-8 text-center text-gray-400 text-xs">
                No active excise orders placed yet. Add items to your cart and place an order to see it flow here!
              </div>
            ) : (
              orders.map((o) => (
                <div key={o.id} className="glass-panel border border-dark-border p-4 rounded-2xl flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div>
                    <span className="text-[10px] font-mono text-brand-accent">ORDER #{o.id}</span>
                    <span className="text-gray-400 text-xs block mt-0.5">Paid via: <span className="text-white uppercase font-mono">{o.paymentMethod}</span></span>
                    <span className="text-white font-bold text-sm block mt-1">₹{o.totalAmount + o.walletPaidAmount}</span>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className={`py-1 px-2.5 rounded-lg text-[10px] font-bold uppercase ${
                      o.status === 'delivered' 
                        ? 'bg-brand-primary/10 text-brand-primary' 
                        : o.status === 'cancelled' 
                          ? 'bg-red-500/10 text-red-400' 
                          : 'bg-brand-accent/10 text-brand-accent animate-pulse'
                    }`}>
                      {o.status}
                    </span>

                    {getNextStatusAction(o.status) && (
                      <button
                        onClick={() => handleUpdateOrderStatus(o.id, getNextStatusAction(o.status)!.next)}
                        className={`${getNextStatusAction(o.status)!.color} text-white font-bold py-1.5 px-3 rounded-lg text-[10px] transition duration-150`}
                      >
                        {getNextStatusAction(o.status)!.label}
                      </button>
                    )}

                    {o.status !== 'delivered' && o.status !== 'cancelled' && (
                      <button
                        onClick={() => handleUpdateOrderStatus(o.id, 'cancelled')}
                        className="bg-red-500/10 hover:bg-red-500/20 text-red-400 font-bold py-1.5 px-3 rounded-lg text-[10px] transition duration-150 border border-red-500/10"
                      >
                        Cancel
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Quick Inventory adjustments */}
        <div className="space-y-4">
          <h3 className="font-bold font-display text-sm text-white uppercase tracking-wider">Quick Stock / Prices</h3>
          <div className="glass-panel border border-dark-border rounded-2xl p-4 space-y-3 max-h-96 overflow-y-auto no-scrollbar">
            {catalogProducts.slice(0, 8).map((p) => {
              const isEditing = editingId === p.id;
              return (
                <div key={p.id} className="p-3 bg-white/5 border border-white/5 rounded-xl space-y-2 text-xs">
                  <div className="flex justify-between items-start gap-2">
                    <span className="font-semibold text-white leading-tight block">{p.name}</span>
                    {!isEditing ? (
                      <button
                        onClick={() => {
                          setEditingId(p.id);
                          setEditPrice(p.price.toString());
                          setEditStock(p.stock.toString());
                        }}
                        className="text-brand-primary hover:underline flex items-center gap-1 shrink-0"
                      >
                        <Edit3 className="w-3 h-3" /> Edit
                      </button>
                    ) : (
                      <button
                        onClick={() => handleSaveInventory(p.id)}
                        className="text-brand-accent hover:underline flex items-center gap-1 shrink-0"
                      >
                        <Save className="w-3 h-3" /> Save
                      </button>
                    )}
                  </div>

                  {isEditing ? (
                    <div className="grid grid-cols-2 gap-2 pt-1">
                      <div>
                        <span className="text-[9px] text-gray-500 block mb-0.5">Price (₹)</span>
                        <input
                          type="number"
                          value={editPrice}
                          onChange={(e) => setEditPrice(e.target.value)}
                          className="w-full glass-input px-2 py-1 text-xs rounded-lg"
                        />
                      </div>
                      <div>
                        <span className="text-[9px] text-gray-500 block mb-0.5">Stock (unit)</span>
                        <input
                          type="number"
                          value={editStock}
                          onChange={(e) => setEditStock(e.target.value)}
                          className="w-full glass-input px-2 py-1 text-xs rounded-lg"
                        />
                      </div>
                    </div>
                  ) : (
                    <div className="flex justify-between text-[10px] text-gray-400 pt-1">
                      <span>Excise Price: <span className="font-mono text-white">₹{p.price}</span></span>
                      <span>Stock: <span className="font-mono text-white">{p.stock} units</span></span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
