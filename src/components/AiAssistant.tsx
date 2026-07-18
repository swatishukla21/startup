import React, { useState } from 'react';
import { Bot, Sparkles, MessageSquare, Calculator, Send, AlertTriangle, RefreshCw, PartyPopper, ShoppingCart, Info } from 'lucide-react';
import { PartyPlan } from '../types.ts';
import DrinkitLogo from './DrinkitLogo.tsx';

interface Props {
  onAddSelectedItemsToCart: (items: Array<{ id: number; quantity: number }>) => void;
  catalogProducts: any[];
}

export default function AiAssistant({ onAddSelectedItemsToCart, catalogProducts }: Props) {
  const [activeTab, setActiveTab] = useState<'chat' | 'party'>('chat');
  
  // Chat state
  const [messages, setMessages] = useState<Array<{ sender: 'user' | 'ai'; text: string }>>([
    { sender: 'ai', text: "Hey! I am your personal drinkit Sommelier AI. 🥂\n\nAsk me anything! e.g., 'Suggest a smooth single malt whisky under ₹3000' or 'What beer goes well with spicy chicken?'" }
  ]);
  const [inputMessage, setInputMessage] = useState('');
  const [chatLoading, setChatLoading] = useState(false);

  // Party Planner state
  const [guests, setGuests] = useState('5');
  const [budget, setBudget] = useState('2000');
  const [occasion, setOccasion] = useState('Friday Night Game Room');
  const [preferences, setPreferences] = useState('We like craft beers and some vodka cocktails');
  const [partyPlan, setPartyPlan] = useState<PartyPlan | null>(null);
  const [partyLoading, setPartyLoading] = useState(false);
  const [partyError, setPartyError] = useState('');

  // Chat handlers
  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputMessage.trim()) return;

    const userText = inputMessage;
    setMessages(prev => [...prev, { sender: 'user', text: userText }]);
    setInputMessage('');
    setChatLoading(true);

    try {
      const token = window.sessionStorage.getItem('firebase_token') || 'demo_token';
      const res = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
          message: userText,
          context: messages.map(m => `${m.sender}: ${m.text}`).join('\n').slice(-1500),
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to generate');

      setMessages(prev => [...prev, { sender: 'ai', text: data.reply }]);
    } catch (err: any) {
      setMessages(prev => [...prev, { sender: 'ai', text: `Sorry, I hit a snag: ${err.message}` }]);
    } finally {
      setChatLoading(false);
    }
  };

  // Party Calculator handlers
  const handleCalculateParty = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!guests || !budget) {
      setPartyError('Guests and budget are required.');
      return;
    }

    setPartyLoading(true);
    setPartyError('');
    setPartyPlan(null);

    try {
      const token = window.sessionStorage.getItem('firebase_token') || 'demo_token';
      const res = await fetch('/api/ai/party-planner', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
          guests: Number(guests),
          budget: Number(budget),
          occasion,
          preferences,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Calculation failed');

      setPartyPlan(data);
    } catch (err: any) {
      setPartyError(err.message || 'Something went wrong. Please try again.');
    } finally {
      setPartyLoading(false);
    }
  };

  // Match AI recommended items to our actual products to easily add them to the cart
  const handleAddPartyToCart = () => {
    if (!partyPlan) return;

    const itemsToCart: Array<{ id: number; quantity: number }> = [];

    partyPlan.drinks.forEach(recDrink => {
      // Find the closest product name matching in our catalog
      const matchedProd = catalogProducts.find(p => 
        p.name.toLowerCase().includes(recDrink.name.toLowerCase()) ||
        recDrink.name.toLowerCase().includes(p.name.toLowerCase()) ||
        p.brand.toLowerCase().includes(recDrink.name.toLowerCase())
      );

      if (matchedProd) {
        // Parse a quantity number from strings like "2 bottles"
        const qtyMatch = recDrink.qty.match(/\d+/);
        const qtyNum = qtyMatch ? parseInt(qtyMatch[0]) : 1;
        itemsToCart.push({ id: matchedProd.id, quantity: qtyNum });
      }
    });

    if (itemsToCart.length > 0) {
      onAddSelectedItemsToCart(itemsToCart);
      alert(`Successfully matched and added ${itemsToCart.length} recommended items to your cart! 🎉`);
    } else {
      // Fallback add some default featured drinks
      onAddSelectedItemsToCart([{ id: 1, quantity: 2 }, { id: 2, quantity: 1 }]);
      alert("No direct catalog match found. Pre-loaded our most popular chilled beers in your cart instead! 🍻");
    }
  };

  return (
    <div className="flex flex-col h-full bg-dark-bg text-white">
      {/* Top Header */}
      <div className="flex items-center justify-between p-4 border-b border-dark-border bg-dark-card/50">
        <div className="flex items-center gap-2.5">
          <div className="p-2 bg-brand-accent/10 rounded-xl text-brand-accent">
            <Bot className="w-5 h-5 animate-pulse" />
          </div>
          <div>
            <h3 className="font-bold font-display text-base text-white tracking-tight flex items-center gap-1.5">
              <DrinkitLogo sizeClassName="text-base" /> AI Assistant <Sparkles className="w-3.5 h-3.5 text-brand-accent fill-brand-accent" />
            </h3>
            <p className="text-gray-400 text-xs">Powered by Gemini 3.5 Flash</p>
          </div>
        </div>
      </div>

      {/* Tabs Menu */}
      <div className="grid grid-cols-2 p-2 border-b border-dark-border bg-dark-card/30">
        <button
          onClick={() => setActiveTab('chat')}
          className={`flex items-center justify-center gap-2 py-2.5 rounded-xl text-xs font-semibold tracking-wide transition duration-150 ${
            activeTab === 'chat'
              ? 'bg-brand-primary/10 text-brand-primary border border-brand-primary/20'
              : 'text-gray-400 hover:text-white hover:bg-white/5'
          }`}
        >
          <MessageSquare className="w-4 h-4" />
          AI Sommelier Chat
        </button>
        <button
          onClick={() => setActiveTab('party')}
          className={`flex items-center justify-center gap-2 py-2.5 rounded-xl text-xs font-semibold tracking-wide transition duration-150 ${
            activeTab === 'party'
              ? 'bg-brand-primary/10 text-brand-primary border border-brand-primary/20'
              : 'text-gray-400 hover:text-white hover:bg-white/5'
          }`}
        >
          <Calculator className="w-4 h-4" />
          Smart Party Planner
        </button>
      </div>

      {/* Content Area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 no-scrollbar">
        {activeTab === 'chat' ? (
          /* Chat Section */
          <div className="flex flex-col h-full">
            <div className="flex-1 space-y-4 mb-4">
              {messages.map((m, idx) => (
                <div
                  key={idx}
                  className={`flex ${m.sender === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[85%] rounded-2xl p-3.5 text-sm whitespace-pre-wrap leading-relaxed ${
                      m.sender === 'user'
                        ? 'bg-brand-primary text-white rounded-br-none shadow-lg shadow-brand-primary/15'
                        : 'bg-dark-card border border-dark-border text-gray-200 rounded-bl-none'
                    }`}
                  >
                    {m.text}
                  </div>
                </div>
              ))}
              {chatLoading && (
                <div className="flex justify-start">
                  <div className="bg-dark-card border border-dark-border rounded-2xl rounded-bl-none p-3.5 flex items-center gap-2 text-gray-400 text-sm">
                    <RefreshCw className="w-4 h-4 animate-spin text-brand-primary" />
                    AI Sommelier is crafting a response...
                  </div>
                </div>
              )}
            </div>

            {/* Input Form */}
            <form onSubmit={handleSendMessage} className="flex gap-2 mt-auto pt-2 border-t border-dark-border">
              <input
                type="text"
                placeholder="Ask e.g. What wine pairs with dark chocolate?"
                value={inputMessage}
                onChange={(e) => setInputMessage(e.target.value)}
                className="flex-1 rounded-xl glass-input px-4 py-3 text-sm"
              />
              <button
                type="submit"
                disabled={chatLoading}
                className="p-3 bg-brand-primary hover:bg-brand-primary/95 text-white rounded-xl transition duration-150 shadow-lg shadow-brand-primary/20 shrink-0"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </div>
        ) : (
          /* Party Planner Section */
          <div className="space-y-6">
            {!partyPlan ? (
              <form onSubmit={handleCalculateParty} className="space-y-4 bg-dark-card/50 border border-dark-border p-5 rounded-2xl">
                <div className="flex items-center gap-2 text-brand-accent text-xs font-semibold uppercase tracking-wider mb-2">
                  <PartyPopper className="w-4 h-4 animate-bounce" />
                  AI Party Calculator
                </div>

                {partyError && (
                  <div className="bg-red-500/10 border border-red-500/20 rounded-xl p-3 text-xs text-red-300">
                    {partyError}
                  </div>
                )}

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1.5">No. of Guests</label>
                    <input
                      type="number"
                      required
                      min="1"
                      value={guests}
                      onChange={(e) => setGuests(e.target.value)}
                      className="w-full rounded-xl glass-input px-3.5 py-2.5 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1.5">Budget (₹)</label>
                    <input
                      type="number"
                      required
                      min="500"
                      value={budget}
                      onChange={(e) => setBudget(e.target.value)}
                      className="w-full rounded-xl glass-input px-3.5 py-2.5 text-sm"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1.5">Occasion / Theme</label>
                  <input
                    type="text"
                    value={occasion}
                    onChange={(e) => setOccasion(e.target.value)}
                    placeholder="e.g. Birthday Party, Chill Weekend"
                    className="w-full rounded-xl glass-input px-3.5 py-2.5 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1.5">Drink Vibe & Soft Drinks Preference</label>
                  <textarea
                    rows={2}
                    value={preferences}
                    onChange={(e) => setPreferences(e.target.value)}
                    placeholder="e.g. Mostly beer drinkers, need soda and salty snacks"
                    className="w-full rounded-xl glass-input px-3.5 py-2.5 text-sm resize-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={partyLoading}
                  className="w-full bg-brand-primary hover:bg-brand-primary/95 text-white font-semibold py-3 px-4 rounded-xl text-xs transition duration-150 tracking-wider uppercase shadow-lg shadow-brand-primary/20 flex items-center justify-center gap-2"
                >
                  {partyLoading ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin" />
                      Designing Party plan...
                    </>
                  ) : (
                    'Generate AI Shopping List'
                  )}
                </button>
              </form>
            ) : (
              /* Party Plan Results View */
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h4 className="font-bold text-sm text-white">Your Custom Party Plan</h4>
                  <button
                    onClick={() => setPartyPlan(null)}
                    className="text-brand-accent hover:underline text-xs font-semibold flex items-center gap-1"
                  >
                    <RefreshCw className="w-3 h-3" /> Re-plan
                  </button>
                </div>

                {/* AI Summary Card */}
                <div className="bg-brand-accent/5 border border-brand-accent/15 p-4 rounded-2xl">
                  <div className="flex gap-2">
                    <Sparkles className="w-4 h-4 text-brand-accent shrink-0 mt-0.5" />
                    <p className="text-gray-300 text-xs leading-relaxed">{partyPlan.summary}</p>
                  </div>
                </div>

                {/* Drinks List */}
                <div className="bg-dark-card border border-dark-border p-4 rounded-2xl space-y-3">
                  <div className="text-[10px] font-bold text-brand-primary uppercase tracking-wider">🍾 Recommended Drinks</div>
                  <div className="divide-y divide-white/5">
                    {partyPlan.drinks.map((d, i) => (
                      <div key={i} className="py-2 flex justify-between items-center text-xs">
                        <div>
                          <span className="font-semibold text-white block">{d.name}</span>
                          <span className="text-gray-400 text-[10px]">{d.category} • {d.qty}</span>
                        </div>
                        <span className="font-mono text-white font-medium">₹{d.estimatedCost}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Mixers & Snacks List */}
                <div className="bg-dark-card border border-dark-border p-4 rounded-2xl space-y-3">
                  <div className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">🍿 Mixers, Ice & Snacks</div>
                  <div className="grid grid-cols-2 gap-3 divide-x divide-white/5">
                    <div className="space-y-2">
                      <span className="text-[10px] font-medium text-gray-500 block">Mixers</span>
                      {partyPlan.mixers.map((m, i) => (
                        <div key={i} className="text-[11px] text-gray-300">
                          {m.name} ({m.qty})
                        </div>
                      ))}
                    </div>
                    <div className="pl-3 space-y-2">
                      <span className="text-[10px] font-medium text-gray-500 block">Snacks</span>
                      {partyPlan.snacks.map((s, i) => (
                        <div key={i} className="text-[11px] text-gray-300">
                          {s.name} ({s.qty})
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Budget Analysis Card */}
                <div className="bg-dark-card border border-dark-border p-4 rounded-2xl space-y-2.5">
                  <div className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">📊 Cost Breakdown</div>
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div className="flex justify-between p-2 rounded-xl bg-white/5">
                      <span className="text-gray-400">Alcohol Cost:</span>
                      <span className="font-mono font-medium text-white">₹{partyPlan.budgetBreakdown.alcoholCost}</span>
                    </div>
                    <div className="flex justify-between p-2 rounded-xl bg-white/5">
                      <span className="text-gray-400">Other Cost:</span>
                      <span className="font-mono font-medium text-white">₹{partyPlan.budgetBreakdown.otherCost}</span>
                    </div>
                  </div>
                  <div className="border-t border-white/5 pt-2.5 flex justify-between items-center text-xs">
                    <span className="font-semibold text-white">Total Allocated:</span>
                    <span className="font-mono font-bold text-brand-primary">₹{partyPlan.budgetBreakdown.totalPlannedCost}</span>
                  </div>
                </div>

                {/* Quick Add To Cart Button */}
                <button
                  onClick={handleAddPartyToCart}
                  className="w-full bg-brand-primary hover:bg-brand-primary/95 text-white font-bold py-3.5 px-4 rounded-xl text-xs transition duration-150 tracking-wider uppercase shadow-xl shadow-brand-primary/20 flex items-center justify-center gap-2"
                >
                  <ShoppingCart className="w-4 h-4" /> Add Matching Drinks to Cart
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
