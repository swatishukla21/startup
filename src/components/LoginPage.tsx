import React, { useState, useEffect } from 'react';
import { 
  ShoppingBag, Phone, Sparkles, Mail, ShieldCheck, ArrowRight, 
  ChevronRight, Laptop, Key, RefreshCw, Bike, Store, ShieldAlert,
  AlertCircle, CheckCircle, Info, Lock
} from 'lucide-react';
import DrinkitLogo from './DrinkitLogo.tsx';

interface Props {
  onGoogleLogin: () => void;
  onDemoLogin: (role: 'user' | 'retailer' | 'driver' | 'admin') => void;
  error?: string;
}

export default function LoginPage({ onGoogleLogin, onDemoLogin, error }: Props) {
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [step, setStep] = useState<'phone' | 'otp'>('phone');
  const [countdown, setCountdown] = useState(30);
  const [submittingPhone, setSubmittingPhone] = useState(false);
  const [submittingOtp, setSubmittingOtp] = useState(false);
  const [customError, setCustomError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Automatic hero slider feature rotation
  const [activeSlide, setActiveSlide] = useState(0);
  const features = [
    {
      title: "10-Minute Delivery",
      desc: "Chilled spirits, premium beers, and mixers delivered at your doorstep in Bangalore.",
      icon: Bike,
      color: "text-brand-accent bg-brand-accent/10 border-brand-accent/20"
    },
    {
      title: "AI Sommelier Guide",
      desc: "Ask our expert AI Assistant for beverage recommendations based on your budget & food pairings.",
      icon: Sparkles,
      color: "text-brand-primary bg-brand-primary/10 border-brand-primary/20"
    },
    {
      title: "Secure Verification",
      desc: "Fully compliant digital age checking to ensure responsible & legal enjoyment.",
      icon: ShieldCheck,
      color: "text-emerald-400 bg-emerald-400/10 border-emerald-400/20"
    }
  ];

  useEffect(() => {
    const timer = setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % features.length);
    }, 4500);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (step === 'otp' && countdown > 0) {
      timer = setTimeout(() => setCountdown(countdown - 1), 1000);
    }
    return () => clearTimeout(timer);
  }, [step, countdown]);

  const handlePhoneSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setCustomError('');
    if (!phone || phone.length < 10) {
      setCustomError('Please enter a valid 10-digit mobile number');
      return;
    }
    setSubmittingPhone(true);
    setTimeout(() => {
      setSubmittingPhone(false);
      setStep('otp');
      setCountdown(30);
      setSuccessMsg('OTP code 2026 sent successfully!');
    }, 1200);
  };

  const handleOtpSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setCustomError('');
    if (!otp) {
      setCustomError('Please enter the verification OTP');
      return;
    }
    setSubmittingOtp(true);
    setTimeout(() => {
      setSubmittingOtp(false);
      if (otp === '2026' || otp === '1234' || otp.length === 4) {
        // Log in as standard user on success
        onDemoLogin('user');
      } else {
        setCustomError('Invalid OTP code. Try entering 2026 or any 4 digit pin.');
      }
    }, 1000);
  };

  return (
    <div className="min-h-screen bg-dark-bg text-white flex items-center justify-center p-4 md:p-8 relative overflow-hidden">
      {/* Dynamic decorative backdrop glows */}
      <div className="absolute top-[-20%] left-[-25%] w-[80%] h-[80%] bg-brand-primary/10 rounded-full blur-[140px] pointer-events-none"></div>
      <div className="absolute bottom-[-10%] right-[-15%] w-[60%] h-[60%] bg-brand-accent/5 rounded-full blur-[120px] pointer-events-none"></div>

      <div className="max-w-5xl w-full grid grid-cols-1 lg:grid-cols-12 gap-8 items-center relative z-10">
        
        {/* Left Side: Brand presentation with animated features info */}
        <div className="lg:col-span-7 space-y-8 pr-0 lg:pr-6">
          <div className="space-y-4">
            <div className="inline-flex items-center gap-2 bg-brand-primary/10 border border-brand-primary/20 px-3 py-1.5 rounded-full text-xs font-semibold text-brand-primary shadow-sm">
              <span className="flex h-2 w-2 rounded-full bg-brand-primary animate-ping"></span>
              Ultra-fast Liquors Delivery Portal
            </div>
            
            <h1 className="text-5xl md:text-6xl font-extrabold font-display text-white tracking-tight leading-none">
              Chilled Spirits, <br />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-brand-primary via-brand-accent to-pink-500">
                Delivered in 10 Mins.
              </span>
            </h1>
            
            <p className="text-gray-400 text-sm max-w-lg leading-relaxed">
              Experience Bangalore's most compliant, modern, and lightning-fast digital alcohol concierge. 
              Powered by our smart AI Sommelier recommendations.
            </p>
          </div>

          {/* Feature Highlight Slideshow */}
          <div className="relative">
            <div className="glass-panel border border-dark-border p-6 rounded-2xl relative overflow-hidden transition-all duration-300">
              <div className="absolute top-0 right-0 w-24 h-24 bg-white/[0.01] rounded-full pointer-events-none"></div>
              
              <div className="flex gap-4 items-start">
                {React.createElement(features[activeSlide].icon, {
                  className: `w-10 h-10 p-2 rounded-xl border shrink-0 ${features[activeSlide].color}`
                })}
                <div className="space-y-1">
                  <h3 className="font-bold font-display text-white text-sm">
                    {features[activeSlide].title}
                  </h3>
                  <p className="text-xs text-gray-400 leading-relaxed">
                    {features[activeSlide].desc}
                  </p>
                </div>
              </div>
            </div>

            {/* Slide Indicators */}
            <div className="flex gap-1.5 mt-3 px-1">
              {features.map((_, idx) => (
                <button
                  key={idx}
                  onClick={() => setActiveSlide(idx)}
                  className={`h-1.5 rounded-full transition-all duration-300 ${
                    idx === activeSlide ? 'w-6 bg-brand-primary' : 'w-1.5 bg-gray-600'
                  }`}
                />
              ))}
            </div>
          </div>

          <div className="flex items-center gap-6 text-xs text-gray-500 border-t border-white/5 pt-6">
            <div className="flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>Govt. Excise Approved</span>
            </div>
            <div className="flex items-center gap-1.5">
              <Lock className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>Age Enforced Gateway</span>
            </div>
          </div>
        </div>

        {/* Right Side: High fidelity custom Login panel */}
        <div className="lg:col-span-5 w-full">
          <div className="glass-panel border border-dark-border p-8 rounded-3xl space-y-6 shadow-2xl relative">
            
            {/* Header with drinkit logo */}
            <div className="text-center space-y-2">
              <div className="inline-flex p-3 bg-brand-primary/10 border border-brand-primary/15 rounded-2xl text-brand-primary mb-1">
                <ShoppingBag className="w-6 h-6" />
              </div>
              <h2 className="text-2xl font-bold font-display tracking-tight text-white flex items-center justify-center gap-1.5">
                Sign in to <DrinkitLogo sizeClassName="text-2xl" />
              </h2>
              <p className="text-xs text-gray-400">Unlock Bangalore's premium micro-retail network</p>
            </div>

            {/* Error alerts */}
            {(error || customError) && (
              <div className="bg-red-500/10 border border-red-500/15 rounded-2xl p-4 text-xs text-red-400 flex gap-2.5 items-start">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <p>{customError || error}</p>
              </div>
            )}

            {/* Success alert */}
            {successMsg && (
              <div className="bg-emerald-500/10 border border-emerald-500/15 rounded-2xl p-3 text-xs text-emerald-400 flex gap-2.5 items-start">
                <CheckCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <p>{successMsg}</p>
              </div>
            )}

            {/* Phone/OTP flow */}
            {step === 'phone' ? (
              <form onSubmit={handlePhoneSubmit} className="space-y-4">
                <div className="space-y-2">
                  <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block">
                    Mobile Number
                  </label>
                  <div className="relative">
                    <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-xs font-semibold text-gray-400">
                      +91
                    </span>
                    <input
                      type="tel"
                      maxLength={10}
                      value={phone}
                      onChange={(e) => setPhone(e.target.value.replace(/\D/g, ''))}
                      placeholder="Enter 10-digit phone"
                      className="w-full pl-12 pr-4 py-3 bg-black/40 border border-white/10 focus:border-brand-primary focus:ring-1 focus:ring-brand-primary rounded-xl text-sm text-white placeholder-gray-500 transition duration-150 focus:outline-none"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submittingPhone}
                  className="w-full py-3 px-4 bg-brand-primary hover:bg-brand-primary/90 text-white font-bold rounded-xl text-xs transition duration-150 tracking-wider uppercase font-display flex items-center justify-center gap-2 shadow-lg shadow-brand-primary/20"
                >
                  {submittingPhone ? (
                    <>
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      Sending OTP...
                    </>
                  ) : (
                    <>
                      Get OTP Code
                      <ArrowRight className="w-3.5 h-3.5" />
                    </>
                  )}
                </button>
              </form>
            ) : (
              <form onSubmit={handleOtpSubmit} className="space-y-4">
                <div className="space-y-2">
                  <div className="flex justify-between items-center">
                    <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block">
                      Verification OTP Code
                    </label>
                    <button
                      type="button"
                      onClick={() => setStep('phone')}
                      className="text-[10px] text-brand-primary hover:underline font-bold"
                    >
                      Change Phone
                    </button>
                  </div>
                  <input
                    type="password"
                    maxLength={4}
                    value={otp}
                    onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                    placeholder="Enter 4-digit OTP (e.g. 2026)"
                    className="w-full px-4 py-3 text-center tracking-[1em] bg-black/40 border border-white/10 focus:border-brand-primary focus:ring-1 focus:ring-brand-primary rounded-xl text-base text-white placeholder-gray-500 transition duration-150 focus:outline-none"
                  />
                  <div className="flex justify-between items-center text-[10px] text-gray-500 px-1 mt-1">
                    <span>Sent to +91 {phone}</span>
                    {countdown > 0 ? (
                      <span>Resend OTP in {countdown}s</span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setCountdown(30);
                          setSuccessMsg('New OTP code 2026 sent!');
                        }}
                        className="text-brand-accent hover:underline font-bold"
                      >
                        Resend OTP code
                      </button>
                    )}
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submittingOtp}
                  className="w-full py-3 px-4 bg-brand-accent hover:bg-brand-accent/90 text-white font-bold rounded-xl text-xs transition duration-150 tracking-wider uppercase font-display flex items-center justify-center gap-2 shadow-lg shadow-brand-accent/20"
                >
                  {submittingOtp ? (
                    <>
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      Verifying...
                    </>
                  ) : (
                    <>
                      Verify OTP & Login
                      <CheckCircle className="w-3.5 h-3.5" />
                    </>
                  )}
                </button>
              </form>
            )}

            <div className="relative flex py-1 items-center">
              <div className="flex-grow border-t border-white/5"></div>
              <span className="flex-shrink mx-3 text-gray-600 text-[9px] font-bold uppercase tracking-widest">Or Google Account</span>
              <div className="flex-grow border-t border-white/5"></div>
            </div>

            {/* Google Authentication */}
            <button
              onClick={onGoogleLogin}
              className="w-full py-3 px-4 bg-white hover:bg-gray-100 text-dark-bg font-bold rounded-xl text-xs transition duration-150 tracking-wider uppercase font-display flex items-center justify-center gap-2.5 shadow-xl shadow-white/5"
            >
              <Key className="w-3.5 h-3.5 shrink-0" />
              Sign in with Google OAuth
            </button>

            <div className="relative flex py-1 items-center">
              <div className="flex-grow border-t border-white/5"></div>
              <span className="flex-shrink mx-3 text-gray-600 text-[9px] font-bold uppercase tracking-widest">Evaluate Role Dashboards</span>
              <div className="flex-grow border-t border-white/5"></div>
            </div>

            {/* Quick Demo Persona Shortcuts */}
            <div className="grid grid-cols-2 gap-2 text-left">
              {[
                { role: 'user', icon: ShoppingBag, label: 'Buyer', desc: 'Shop drinks & AI', badge: 'Active' },
                { role: 'retailer', icon: Store, label: 'Seller Hub', desc: 'Inventory control', badge: 'Lic.' },
                { role: 'driver', icon: Bike, label: 'Rider Cockpit', desc: 'Accept routing', badge: 'Rider' },
                { role: 'admin', icon: ShieldCheck, label: 'Compliance', desc: 'Review & verify', badge: 'Officer' }
              ].map((persona) => (
                <button
                  key={persona.role}
                  onClick={() => onDemoLogin(persona.role as any)}
                  className="p-2.5 bg-white/[0.02] hover:bg-white/[0.06] border border-white/5 hover:border-white/10 rounded-xl text-left flex flex-col justify-between transition duration-150 group"
                >
                  <div className="flex items-center justify-between w-full">
                    {React.createElement(persona.icon, {
                      className: "w-3.5 h-3.5 text-brand-primary group-hover:scale-110 transition duration-150"
                    })}
                    <span className="text-[7px] bg-white/5 text-gray-400 group-hover:bg-brand-primary/10 group-hover:text-brand-primary px-1 py-0.5 rounded font-bold uppercase">
                      {persona.badge}
                    </span>
                  </div>
                  <div className="mt-1.5">
                    <span className="font-semibold text-[10px] text-white block group-hover:text-brand-primary transition duration-150">
                      {persona.label}
                    </span>
                    <span className="text-[8px] text-gray-500 block truncate leading-none mt-0.5">
                      {persona.desc}
                    </span>
                  </div>
                </button>
              ))}
            </div>

            <p className="text-[9px] text-gray-500 leading-relaxed text-center max-w-xs mx-auto">
              Compliance enforcement verified. By clicking above, you certify you satisfy local drinking age legal conditions.
            </p>

          </div>
        </div>

      </div>
    </div>
  );
}
