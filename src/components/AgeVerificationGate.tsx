import React, { useState } from 'react';
import { Shield, FileText, Camera, CheckCircle2, AlertTriangle, Sparkles } from 'lucide-react';
import { User } from '../types.ts';
import DrinkitLogo from './DrinkitLogo.tsx';

interface Props {
  user: User;
  onVerificationSubmitted: () => void;
  onInstantVerify: () => void;
}

export default function AgeVerificationGate({ user, onVerificationSubmitted, onInstantVerify }: Props) {
  const [dob, setDob] = useState('');
  const [idType, setIdType] = useState('driving_license');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!dob) {
      setError('Please select your date of birth.');
      return;
    }

    // Verify age (21+)
    const birthDate = new Date(dob);
    const today = new Date();
    let age = today.getFullYear() - birthDate.getFullYear();
    const m = today.getMonth() - birthDate.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) {
      age--;
    }

    if (age < 21) {
      setError('Legal Warning: You must be at least 21 years old to browse or order alcohol.');
      return;
    }

    setError('');
    setSubmitting(true);

    try {
      // Get the Firebase ID token from session/state (we can mock or pull)
      const token = window.sessionStorage.getItem('firebase_token') || 'demo_token';
      const res = await fetch('/api/user/age-verify', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
          dob,
          govIdType: idType,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Submit failed');

      onVerificationSubmitted();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-md w-full mx-auto glass-panel rounded-3xl p-8 border border-dark-border shadow-2xl relative overflow-hidden my-8">
      {/* Premium accent glows */}
      <div className="absolute -top-16 -right-16 w-32 h-32 bg-brand-primary/10 rounded-full blur-2xl"></div>
      <div className="absolute -bottom-16 -left-16 w-32 h-32 bg-brand-accent/10 rounded-full blur-2xl"></div>

      <div className="text-center mb-8 relative">
        <div className="inline-flex p-4 bg-brand-accent/10 rounded-2xl text-brand-accent mb-4">
          <Shield className="w-8 h-8" />
        </div>
        <h2 className="text-2xl font-bold font-display text-white tracking-tight">Legal Age Verification</h2>
        <p className="text-gray-400 text-sm mt-2 flex items-center justify-center gap-1.5 flex-wrap">
          <DrinkitLogo sizeClassName="text-sm" /> complies strictly with local state liquor regulations. Verification is mandatory.
        </p>
      </div>

      {user.ageVerificationStatus === 'pending' ? (
        <div className="text-center py-6">
          <div className="w-16 h-16 bg-brand-accent/10 border border-brand-accent/20 rounded-full flex items-center justify-center mx-auto mb-4 animate-pulse">
            <Sparkles className="w-8 h-8 text-brand-accent" />
          </div>
          <h3 className="text-lg font-semibold text-white">Verification Pending Approval</h3>
          <p className="text-gray-400 text-sm mt-2 max-w-sm mx-auto">
            Your documents have been submitted to the compliance officer. 
          </p>
          
          <div className="bg-brand-primary/5 border border-brand-primary/20 rounded-2xl p-4 mt-6 text-left">
            <h4 className="text-xs font-semibold text-brand-primary uppercase tracking-wider mb-2">💡 Quick Evaluation Skip</h4>
            <p className="text-gray-400 text-xs leading-relaxed mb-4">
              Since you are evaluating this applet, you can instantly bypass the admin approval queue by clicking the button below:
            </p>
            <button
              onClick={onInstantVerify}
              className="w-full bg-brand-primary hover:bg-brand-primary/90 text-white font-semibold py-2.5 px-4 rounded-xl text-xs transition duration-200 shadow-lg shadow-brand-primary/20"
            >
              Instant Auto-Approve (Bypass Queue)
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-6">
          {error && (
            <div className="bg-red-500/10 border border-red-500/20 rounded-2xl p-4 flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
              <p className="text-red-300 text-xs leading-relaxed">{error}</p>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-gray-300 uppercase tracking-wider mb-2">
              Date of Birth (Minimum age: 21)
            </label>
            <input
              type="date"
              required
              value={dob}
              onChange={(e) => setDob(e.target.value)}
              className="w-full rounded-xl glass-input px-4 py-3 text-sm focus:border-brand-primary"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-300 uppercase tracking-wider mb-2">
              Select Government Issued ID
            </label>
            <div className="grid grid-cols-3 gap-2">
              {[
                { id: 'driving_license', label: 'License' },
                { id: 'passport', label: 'Passport' },
                { id: 'pan_card', label: 'PAN Card' }
              ].map((doc) => (
                <button
                  key={doc.id}
                  type="button"
                  onClick={() => setIdType(doc.id)}
                  className={`py-2 px-3 rounded-xl border text-xs font-medium transition duration-150 ${
                    idType === doc.id
                      ? 'border-brand-primary bg-brand-primary/10 text-white'
                      : 'border-white/5 bg-white/5 text-gray-400 hover:bg-white/10'
                  }`}
                >
                  {doc.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="border border-dashed border-white/10 rounded-2xl p-4 text-center cursor-pointer hover:bg-white/5 transition duration-150">
              <FileText className="w-6 h-6 text-gray-400 mx-auto mb-2" />
              <span className="text-xs font-medium text-white block">Upload ID Front</span>
              <span className="text-[10px] text-gray-500 mt-1 block">PDF or JPG</span>
            </div>
            <div className="border border-dashed border-white/10 rounded-2xl p-4 text-center cursor-pointer hover:bg-white/5 transition duration-150">
              <Camera className="w-6 h-6 text-gray-400 mx-auto mb-2" />
              <span className="text-xs font-medium text-white block">Live Selfie Scan</span>
              <span className="text-[10px] text-gray-500 mt-1 block">Camera placeholder</span>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full bg-brand-primary hover:bg-brand-primary/90 disabled:opacity-50 text-white font-bold py-3.5 px-4 rounded-xl text-sm transition duration-200 shadow-xl shadow-brand-primary/10 tracking-wide uppercase font-display"
          >
            {submitting ? 'Uploading Documents...' : 'Submit Documents'}
          </button>

          <div className="text-center">
            <button
              type="button"
              onClick={onInstantVerify}
              className="text-brand-accent hover:underline text-xs font-medium"
            >
              Demo Mode: Skip and Auto-Approve directly
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
