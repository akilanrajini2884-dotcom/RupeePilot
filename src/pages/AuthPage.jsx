import React, { useState } from 'react';
import { GoogleLogin } from '@react-oauth/google';
import {
  IndianRupee,
  Loader2,
  Mail,
  Lock,
  User,
  Sparkles,
  ShieldCheck,
  Mic,
  Camera,
  Users,
  Sun,
  Moon,
  Monitor,
  Globe,
  AlertCircle,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { LANGUAGE_OPTIONS, useLanguage } from '../context/LanguageContext';

const hasGoogleClient = Boolean(
  (import.meta.env.VITE_GOOGLE_CLIENT_ID || '').trim() &&
    !(import.meta.env.VITE_GOOGLE_CLIENT_ID || '').trim().startsWith('your_google')
);

export default function AuthPage() {
  const { login, register, googleLogin } = useAuth();
  const { themeMode, setThemeMode } = useTheme();
  const { language, setLanguage } = useLanguage();

  const [mode, setMode] = useState('login'); // 'login' | 'register'
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      if (mode === 'register') {
        await register({ name: name.trim(), email: email.trim(), password });
      } else {
        await login({ email: email.trim(), password });
      }
    } catch (err) {
      setError(err.message || 'Authentication failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleSuccess = async (credentialResponse) => {
    if (!credentialResponse?.credential) return;
    setError(null);
    setSubmitting(true);
    try {
      await googleLogin(credentialResponse.credential);
    } catch (err) {
      setError(err.message || 'Google Sign-In failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col justify-center items-center p-4 sm:p-6 relative overflow-hidden">
      {/* Top-right compact theme & language controls */}
      <div className="fixed top-4 right-4 z-20 flex items-center gap-2">
        <div className="flex items-center gap-1 p-1 rounded-full bg-rp-surface border border-rp-border shadow-soft">
          {[
            { id: 'light', icon: Sun, label: 'Light' },
            { id: 'dark', icon: Moon, label: 'Dark' },
            { id: 'system', icon: Monitor, label: 'System' },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                title={`${item.label} theme`}
                onClick={() => setThemeMode(item.id)}
                className={`p-1.5 rounded-full transition-colors ${
                  themeMode === item.id
                    ? 'bg-[#5264FF] text-white'
                    : 'text-rp-muted hover:text-rp-text'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
              </button>
            );
          })}
        </div>

        <div className="relative flex items-center">
          <Globe className="w-3.5 h-3.5 text-rp-muted absolute left-3 pointer-events-none" />
          <select
            value={language}
            onChange={(e) => setLanguage(e.target.value)}
            aria-label="Language"
            className="rounded-full bg-rp-surface border border-rp-border pl-8 pr-3 py-1.5 text-xs font-semibold text-rp-text shadow-soft focus:outline-none focus:border-[#5264FF]"
          >
            {LANGUAGE_OPTIONS.map((l) => (
              <option key={l.code} value={l.code}>
                {l.native}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch mt-12 lg:mt-0">
        {/* Left Feature Showcase */}
        <div className="lg:col-span-6 rounded-3xl bg-gradient-to-br from-[#4B5EFF] to-[#6B7AFF] text-white p-7 sm:p-9 shadow-hero flex flex-col justify-between gap-8 relative overflow-hidden">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-16 -top-16 w-56 h-56 rounded-full bg-white/15 blur-2xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -left-16 -bottom-16 w-56 h-56 rounded-full bg-[#0B0E1D]/35 blur-2xl"
          />

          <div className="relative space-y-5">
            <div className="inline-flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-white text-[#5264FF] flex items-center justify-center shadow-lg">
                <IndianRupee className="w-6 h-6 stroke-[2.5]" />
              </div>
              <div>
                <h1 className="text-2xl font-extrabold tracking-tight leading-none">
                  RupeePilot
                </h1>
                <p className="text-xs text-white/80 font-medium mt-1">
                  AI Personal Finance Partner (INR)
                </p>
              </div>
            </div>

            <div className="space-y-2.5 pt-2">
              <h2 className="text-2xl sm:text-3xl font-extrabold leading-tight">
                Your money, isolated securely &amp; powered by Buddy AI.
              </h2>
              <p className="text-sm text-white/85 leading-relaxed">
                Start completely fresh with ₹0 balance, private MongoDB storage, 12-month looping salary cycles, voice &amp; receipt scanning, multilingual chat, and shared household blending.
              </p>
            </div>
          </div>

          <div className="relative grid grid-cols-2 gap-3 text-xs">
            {[
              { icon: ShieldCheck, label: 'Private & Fresh Start' },
              { icon: Mic, label: 'Voice-to-Expense AI' },
              { icon: Camera, label: 'Receipt Vision OCR' },
              { icon: Users, label: 'Blend & Community' },
            ].map((f) => {
              const Icon = f.icon;
              return (
                <div
                  key={f.label}
                  className="rounded-2xl bg-white/15 backdrop-blur-sm border border-white/20 px-3.5 py-3 flex items-center gap-2.5 font-semibold"
                >
                  <Icon className="w-4 h-4 shrink-0 text-[#4ADE80]" />
                  <span>{f.label}</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Auth Card */}
        <div className="lg:col-span-6 rounded-3xl bg-rp-surface border border-rp-border shadow-soft p-7 sm:p-9 flex flex-col justify-center gap-5">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="text-xl font-extrabold text-rp-text">
                {mode === 'login' ? 'Welcome back' : 'Create your account'}
              </h3>
              <p className="text-xs text-rp-muted mt-1">
                {mode === 'login'
                  ? 'Sign in with your Email or User ID (e.g., RP-NAME-1234)'
                  : 'New accounts start fresh with ₹0 income, spending & balance'}
              </p>
            </div>
            <span className="p-2.5 rounded-2xl bg-[#5264FF]/15 text-[#5264FF] shrink-0">
              <Sparkles className="w-5 h-5" />
            </span>
          </div>

          {/* Toggle Pills */}
          <div className="grid grid-cols-2 gap-1.5 p-1 rounded-full bg-rp-alt border border-rp-border">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError(null);
              }}
              className={`py-2 rounded-full text-xs font-bold transition-all ${
                mode === 'login'
                  ? 'bg-[#5264FF] text-white shadow-pill'
                  : 'text-rp-muted hover:text-rp-text'
              }`}
            >
              Log In
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setError(null);
              }}
              className={`py-2 rounded-full text-xs font-bold transition-all ${
                mode === 'register'
                  ? 'bg-[#5264FF] text-white shadow-pill'
                  : 'text-rp-muted hover:text-rp-text'
              }`}
            >
              Sign Up
            </button>
          </div>

          {error && (
            <div className="rounded-2xl bg-[#FB7185]/12 border border-[#FB7185]/35 px-4 py-3 text-xs text-rp-coral flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3.5">
            {mode === 'register' && (
              <div>
                <label className="block text-xs font-semibold text-rp-text mb-1.5">
                  User Name *
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-rp-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    minLength={2}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g., Akilan"
                    className="w-full rounded-2xl bg-rp-input border border-rp-borderStrong pl-10 pr-4 py-2.5 text-sm text-rp-text placeholder:text-rp-subtle focus:outline-none focus:border-[#5264FF]"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-rp-text mb-1.5">
                {mode === 'login' ? 'Email or User ID *' : 'Email Address *'}
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-rp-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type={mode === 'login' ? 'text' : 'email'}
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={mode === 'login' ? 'you@email.com or RP-AKILAN-1234' : 'you@email.com'}
                  className="w-full rounded-2xl bg-rp-input border border-rp-borderStrong pl-10 pr-4 py-2.5 text-sm text-rp-text placeholder:text-rp-subtle focus:outline-none focus:border-[#5264FF]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-rp-text mb-1.5">
                Password *
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-rp-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  className="w-full rounded-2xl bg-rp-input border border-rp-borderStrong pl-10 pr-4 py-2.5 text-sm text-rp-text placeholder:text-rp-subtle focus:outline-none focus:border-[#5264FF]"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 rounded-full bg-[#5264FF] hover:bg-[#4355EE] disabled:opacity-60 text-white text-sm font-bold shadow-pill transition-colors inline-flex items-center justify-center gap-2"
            >
              {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
              {mode === 'login' ? 'Sign In to RupeePilot' : 'Create Fresh Account'}
            </button>
          </form>

          {/* Divider */}
          <div className="relative flex items-center justify-center">
            <span className="w-full border-t border-rp-border" />
            <span className="bg-rp-surface px-3 text-[11px] font-semibold text-rp-muted shrink-0">
              OR
            </span>
            <span className="w-full border-t border-rp-border" />
          </div>

          {/* Google Sign-In */}
          <div className="flex flex-col items-center gap-2">
            {hasGoogleClient ? (
              <GoogleLogin
                onSuccess={handleGoogleSuccess}
                onError={() => setError('Google Sign-In was cancelled or failed.')}
                shape="pill"
                theme={themeMode === 'light' ? 'outline' : 'filled_black'}
                text={mode === 'login' ? 'signin_with' : 'signup_with'}
                width="320"
              />
            ) : (
              <div className="w-full rounded-2xl bg-rp-alt border border-rp-border px-4 py-3 text-center text-[11px] text-rp-muted">
                Google Sign-In activates automatically once{' '}
                <code className="px-1.5 py-0.5 rounded bg-rp-surface border border-rp-border text-rp-text">
                  VITE_GOOGLE_CLIENT_ID
                </code>{' '}
                and{' '}
                <code className="px-1.5 py-0.5 rounded bg-rp-surface border border-rp-border text-rp-text">
                  GOOGLE_CLIENT_ID
                </code>{' '}
                are set in your environment.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
