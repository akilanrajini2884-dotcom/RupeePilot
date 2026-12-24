import React, { useRef, useState } from 'react';
import {
  Camera,
  Check,
  Copy,
  Flame,
  Globe,
  Loader2,
  LogOut,
  Monitor,
  Moon,
  Sun,
  Trophy,
  User,
  Calendar,
  AlertCircle,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { LANGUAGE_OPTIONS, useLanguage } from '../context/LanguageContext';

function compressImageToDataUrl(file, maxDim = 256, quality = 0.8) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.onerror = reject;
      img.src = reader.result;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export default function ProfilePage({ onSalaryDayUpdated }) {
  const { user, updateProfile, logout } = useAuth();
  const { themeMode, setThemeMode } = useTheme();
  const { language, setLanguage } = useLanguage();

  const fileInputRef = useRef(null);
  const [form, setForm] = useState({
    name: user?.name || '',
    email: user?.email || '',
    age: user?.age ?? '',
    gender: user?.gender || '',
    occupation: user?.occupation || '',
    city: user?.city || '',
    bio: user?.bio || '',
    salaryDay: user?.salaryDay || 1,
    avatar: user?.avatar || '',
  });
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState(null);
  const [copied, setCopied] = useState(false);

  const handleAvatarChange = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const compressed = await compressImageToDataUrl(file);
      setForm((prev) => ({ ...prev, avatar: compressed }));
      setStatus({ type: 'success', text: 'Photo ready! Click Save Profile to apply.' });
    } catch {
      setStatus({ type: 'error', text: 'Could not process that image. Please try another file.' });
    }
  };

  const handleCopyCode = async () => {
    if (!user?.userCode) return;
    try {
      await navigator.clipboard.writeText(user.userCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setStatus(null);
    const salaryChanged = Number(form.salaryDay) !== Number(user?.salaryDay);
    try {
      await updateProfile({
        ...form,
        age: form.age === '' ? null : Number(form.age),
        salaryDay: Number(form.salaryDay) || 1,
        themeMode,
        language,
      });
      if (salaryChanged && onSalaryDayUpdated) onSalaryDayUpdated();
      setStatus({ type: 'success', text: 'Profile and preferences saved!' });
    } catch (err) {
      setStatus({ type: 'error', text: err.message || 'Could not save profile.' });
    } finally {
      setSaving(false);
    }
  };

  const handleQuickTheme = async (mode) => {
    setThemeMode(mode);
    try {
      await updateProfile({ themeMode: mode });
    } catch {
      // persisted locally anyway
    }
  };

  const handleQuickLang = async (code) => {
    setLanguage(code);
    try {
      await updateProfile({ language: code });
    } catch {
      // persisted locally anyway
    }
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {/* Top Hero Card */}
      <div className="rounded-3xl bg-gradient-to-br from-[#4B5EFF] to-[#6B7AFF] text-white p-6 sm:p-7 shadow-hero flex flex-wrap items-center justify-between gap-5">
        <div className="flex items-center gap-4 min-w-0">
          <div className="relative shrink-0">
            <div className="w-20 h-20 rounded-full bg-white/20 border-2 border-white/40 overflow-hidden flex items-center justify-center shadow-lg">
              {form.avatar ? (
                <img src={form.avatar} alt={form.name} className="w-full h-full object-cover" />
              ) : (
                <User className="w-9 h-9 text-white" />
              )}
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleAvatarChange}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              title="Upload profile photo"
              className="absolute -bottom-1 -right-1 w-8 h-8 rounded-full bg-white text-[#111528] shadow-md flex items-center justify-center hover:scale-105 transition-transform"
            >
              <Camera className="w-4 h-4" />
            </button>
          </div>

          <div className="min-w-0">
            <h2 className="text-xl sm:text-2xl font-extrabold truncate">
              Hii {String(user?.name || 'USER').toUpperCase()} !
            </h2>
            <p className="text-xs text-white/85 truncate">{user?.email}</p>
            <div className="flex flex-wrap items-center gap-2 mt-2">
              <button
                type="button"
                onClick={handleCopyCode}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 hover:bg-white/25 border border-white/25 text-[11px] font-bold transition-colors"
              >
                <span>ID: {user?.userCode}</span>
                {copied ? <Check className="w-3 h-3 text-[#4ADE80]" /> : <Copy className="w-3 h-3" />}
              </button>
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#0B0E1D]/30 text-[11px] font-bold text-[#FACC15]">
                <Flame className="w-3 h-3" /> {user?.streakCount || 0}d streak
              </span>
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#0B0E1D]/30 text-[11px] font-bold text-[#4ADE80]">
                <Trophy className="w-3 h-3" /> {user?.points || 0} pts
              </span>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={logout}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-white text-[#111528] hover:bg-slate-100 text-xs font-extrabold shadow-lg transition-colors"
        >
          <LogOut className="w-4 h-4" />
          Log Out
        </button>
      </div>

      {status && (
        <div
          className={`rounded-3xl border px-4 py-3 text-xs font-semibold flex items-center gap-2 ${
            status.type === 'success'
              ? 'bg-[#4ADE80]/12 border-[#4ADE80]/30 text-rp-green'
              : 'bg-[#FB7185]/12 border-[#FB7185]/30 text-rp-coral'
          }`}
        >
          {status.type === 'success' ? (
            <Check className="w-4 h-4 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0" />
          )}
          {status.text}
        </div>
      )}

      {/* Theme Mode & Language Preferences */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="rounded-3xl bg-rp-surface border border-rp-border shadow-soft p-5 space-y-3">
          <h3 className="text-sm font-bold text-rp-text">Appearance / Theme Mode</h3>
          <p className="text-xs text-rp-muted">Synced to this browser &amp; your account</p>
          <div className="grid grid-cols-3 gap-2">
            {[
              { id: 'light', label: 'Light', icon: Sun },
              { id: 'dark', label: 'Dark', icon: Moon },
              { id: 'system', label: 'System', icon: Monitor },
            ].map((opt) => {
              const Icon = opt.icon;
              const active = themeMode === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => handleQuickTheme(opt.id)}
                  className={`py-2.5 px-2 rounded-2xl border text-xs font-bold flex flex-col items-center gap-1.5 transition-all ${
                    active
                      ? 'bg-[#5264FF] border-[#5264FF] text-white shadow-pill'
                      : 'bg-rp-alt border-rp-border text-rp-muted hover:text-rp-text'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="rounded-3xl bg-rp-surface border border-rp-border shadow-soft p-5 space-y-3">
          <h3 className="text-sm font-bold text-rp-text flex items-center gap-2">
            <Globe className="w-4 h-4 text-[#5264FF]" />
            Language Preference
          </h3>
          <p className="text-xs text-rp-muted">
            Buddy AI automatically mirrors whatever language you type or speak.
          </p>
          <select
            value={language}
            onChange={(e) => handleQuickLang(e.target.value)}
            className="w-full rounded-2xl bg-rp-input border border-rp-borderStrong px-4 py-2.5 text-sm font-semibold text-rp-text focus:outline-none focus:border-[#5264FF]"
          >
            {LANGUAGE_OPTIONS.map((l) => (
              <option key={l.code} value={l.code}>
                {l.label} — {l.native}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Personal Details Form */}
      <form
        onSubmit={handleSave}
        className="rounded-3xl bg-rp-surface border border-rp-border shadow-soft p-6 space-y-5"
      >
        <div>
          <h3 className="text-base font-bold text-rp-text">Personal Details</h3>
          <p className="text-xs text-rp-muted mt-0.5">
            Update your name, email, age, gender, city, and monthly salary-day cycle
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-rp-muted mb-1">Full Name *</label>
            <input
              type="text"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full rounded-2xl bg-rp-input border border-rp-borderStrong px-4 py-2.5 text-sm text-rp-text focus:outline-none focus:border-[#5264FF]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-rp-muted mb-1">Email *</label>
            <input
              type="email"
              required
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="w-full rounded-2xl bg-rp-input border border-rp-borderStrong px-4 py-2.5 text-sm text-rp-text focus:outline-none focus:border-[#5264FF]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-rp-muted mb-1">Age</label>
            <input
              type="number"
              min="10"
              max="120"
              value={form.age}
              onChange={(e) => setForm({ ...form, age: e.target.value })}
              placeholder="e.g., 26"
              className="w-full rounded-2xl bg-rp-input border border-rp-borderStrong px-4 py-2.5 text-sm text-rp-text focus:outline-none focus:border-[#5264FF]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-rp-muted mb-1">Gender</label>
            <select
              value={form.gender}
              onChange={(e) => setForm({ ...form, gender: e.target.value })}
              className="w-full rounded-2xl bg-rp-input border border-rp-borderStrong px-4 py-2.5 text-sm text-rp-text focus:outline-none focus:border-[#5264FF]"
            >
              <option value="">Select...</option>
              <option value="Male">Male</option>
              <option value="Female">Female</option>
              <option value="Other">Other</option>
              <option value="Prefer not to say">Prefer not to say</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-rp-muted mb-1">Occupation</label>
            <input
              type="text"
              value={form.occupation}
              onChange={(e) => setForm({ ...form, occupation: e.target.value })}
              placeholder="e.g., Software Engineer"
              className="w-full rounded-2xl bg-rp-input border border-rp-borderStrong px-4 py-2.5 text-sm text-rp-text focus:outline-none focus:border-[#5264FF]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-rp-muted mb-1">City</label>
            <input
              type="text"
              value={form.city}
              onChange={(e) => setForm({ ...form, city: e.target.value })}
              placeholder="e.g., Chennai / Bengaluru"
              className="w-full rounded-2xl bg-rp-input border border-rp-borderStrong px-4 py-2.5 text-sm text-rp-text focus:outline-none focus:border-[#5264FF]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-rp-muted mb-1 flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-[#5264FF]" />
              Salary Day (1–28)
            </label>
            <input
              type="number"
              min="1"
              max="28"
              value={form.salaryDay}
              onChange={(e) => setForm({ ...form, salaryDay: Math.min(28, Math.max(1, Number(e.target.value) || 1)) })}
              className="w-full rounded-2xl bg-rp-input border border-rp-borderStrong px-4 py-2.5 text-sm font-bold text-rp-text focus:outline-none focus:border-[#5264FF]"
            />
            <p className="text-[11px] text-rp-muted mt-1">
              Starts a fresh monthly cycle on this day every month across a 12-month loop.
            </p>
          </div>

          <div>
            <label className="block text-xs font-semibold text-rp-muted mb-1">Bio / Financial Goal Note</label>
            <input
              type="text"
              value={form.bio}
              onChange={(e) => setForm({ ...form, bio: e.target.value })}
              placeholder="e.g., Saving for first home & gold"
              className="w-full rounded-2xl bg-rp-input border border-rp-borderStrong px-4 py-2.5 text-sm text-rp-text focus:outline-none focus:border-[#5264FF]"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-[#5264FF] hover:bg-[#4355EE] disabled:opacity-50 text-white text-xs font-bold shadow-pill transition-colors"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
            {saving ? 'Saving...' : 'Save Profile'}
          </button>
        </div>
      </form>
    </div>
  );
}
