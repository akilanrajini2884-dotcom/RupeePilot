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
      setStatus({ type: 'error', text: 'Could not process that image.' });
    }
  };

  const handleCopyCode = async () => {
    if (!user?.userCode) return;
    await navigator.clipboard.writeText(user.userCode).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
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
    try { await updateProfile({ themeMode: mode }); } catch { /* local */ }
  };

  const handleQuickLang = async (code) => {
    setLanguage(code);
    try { await updateProfile({ language: code }); } catch { /* local */ }
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div className="rounded-2xl bg-gradient-to-br from-[#112D1F] to-[#1A3627] border border-[#25412E] text-white p-6 sm:p-7 shadow-hero flex flex-wrap items-center justify-between gap-5">
        <div className="flex items-center gap-4 min-w-0">
          <div className="relative shrink-0">
            <div className="w-20 h-20 rounded-full bg-[#25412E] border-2 border-[#C69A3A] overflow-hidden flex items-center justify-center shadow-lg">
              {form.avatar ? (
                <img src={form.avatar} alt={form.name} className="w-full h-full object-cover" />
              ) : (
                <User className="w-9 h-9 text-[#C69A3A]" />
              )}
            </div>
            <input ref={fileInputRef} type="file" accept="image/*" onChange={handleAvatarChange} className="hidden" />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              title="Upload profile photo"
              className="absolute -bottom-1 -right-1 w-8 h-8 rounded-full bg-[#C69A3A] text-white shadow-md flex items-center justify-center hover:scale-105 transition-transform"
            >
              <Camera className="w-4 h-4" />
            </button>
          </div>

          <div className="min-w-0">
            <h2 className="text-xl sm:text-2xl font-extrabold truncate">
              Hii {String(user?.name || 'USER').toUpperCase()} !
            </h2>
            <p className="text-xs text-[#E8ECDF]/80 truncate">{user?.email}</p>
            <div className="flex flex-wrap items-center gap-2 mt-2">
              <button
                type="button"
                onClick={handleCopyCode}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#25412E] hover:bg-[#31543D] border border-[#C69A3A]/35 text-[11px] font-bold"
              >
                <span>ID: {user?.userCode}</span>
                {copied ? <Check className="w-3 h-3 text-[#C69A3A]" /> : <Copy className="w-3 h-3" />}
              </button>
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#C69A3A] text-[11px] font-bold text-white">
                <Flame className="w-3 h-3" /> {user?.streakCount || 0}d streak
              </span>
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#E8ECDF] text-[11px] font-bold text-[#112D1F]">
                <Trophy className="w-3 h-3" /> {user?.points || 0} pts
              </span>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={logout}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#FEF8F5] text-[#112D1F] hover:bg-[#F9EEE0] text-xs font-extrabold shadow-lg transition-colors"
        >
          <LogOut className="w-4 h-4" />
          Log Out
        </button>
      </div>

      {status && (
        <div
          className={`rounded-2xl border px-4 py-3 text-xs font-semibold flex items-center gap-2 ${
            status.type === 'success'
              ? 'bg-rp-sage border-[#789474]/40 text-rp-green'
              : 'bg-rp-blush border-[#A95A42]/35 text-rp-coral'
          }`}
        >
          {status.type === 'success' ? <Check className="w-4 h-4 shrink-0" /> : <AlertCircle className="w-4 h-4 shrink-0" />}
          {status.text}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="rounded-2xl bg-rp-surface border border-rp-border shadow-soft p-5 space-y-3">
          <h3 className="text-sm font-bold text-rp-text">Appearance / Theme Mode</h3>
          <p className="text-xs text-rp-muted">Warm Cream &amp; Forest (Light), Deep Forest (Dark), or System</p>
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
                  className={`py-2.5 px-2 rounded-xl border text-xs font-bold flex flex-col items-center gap-1.5 transition-all ${
                    active
                      ? 'bg-[#112D1F] border-[#C69A3A] text-white shadow-pill'
                      : 'bg-rp-sand border-rp-border text-rp-muted hover:text-rp-text'
                  }`}
                >
                  <Icon className={`w-4 h-4 ${active ? 'text-[#C69A3A]' : ''}`} />
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="rounded-2xl bg-rp-surface border border-rp-border shadow-soft p-5 space-y-3">
          <h3 className="text-sm font-bold text-rp-text flex items-center gap-2">
            <Globe className="w-4 h-4 text-[#C69A3A]" />
            Language Preference
          </h3>
          <p className="text-xs text-rp-muted">Buddy AI automatically mirrors whatever language you type or speak.</p>
          <select
            value={language}
            onChange={(e) => handleQuickLang(e.target.value)}
            className="w-full rounded-xl bg-rp-input border border-rp-borderStrong px-4 py-2.5 text-sm font-semibold text-rp-text focus:outline-none focus:border-[#C69A3A]"
          >
            {LANGUAGE_OPTIONS.map((l) => (
              <option key={l.code} value={l.code}>{l.label} — {l.native}</option>
            ))}
          </select>
        </div>
      </div>

      <form onSubmit={handleSave} className="rounded-2xl bg-rp-surface border border-rp-border shadow-soft p-6 space-y-5">
        <div>
          <h3 className="text-base font-bold text-rp-text">Personal Details</h3>
          <p className="text-xs text-rp-muted mt-0.5">Update your name, email, age, gender, city, and monthly salary-day cycle</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-rp-muted mb-1">Full Name *</label>
            <input type="text" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full rounded-xl bg-rp-input border border-rp-borderStrong px-4 py-2.5 text-sm text-rp-text focus:outline-none focus:border-[#C69A3A]" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-rp-muted mb-1">Email *</label>
            <input type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="w-full rounded-xl bg-rp-input border border-rp-borderStrong px-4 py-2.5 text-sm text-rp-text focus:outline-none focus:border-[#C69A3A]" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-rp-muted mb-1">Age</label>
            <input type="number" min="10" max="120" value={form.age} onChange={(e) => setForm({ ...form, age: e.target.value })} placeholder="e.g., 26" className="w-full rounded-xl bg-rp-input border border-rp-borderStrong px-4 py-2.5 text-sm text-rp-text focus:outline-none focus:border-[#C69A3A]" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-rp-muted mb-1">Gender</label>
            <select value={form.gender} onChange={(e) => setForm({ ...form, gender: e.target.value })} className="w-full rounded-xl bg-rp-input border border-rp-borderStrong px-4 py-2.5 text-sm text-rp-text focus:outline-none focus:border-[#C69A3A]">
              <option value="">Select...</option>
              <option value="Male">Male</option>
              <option value="Female">Female</option>
              <option value="Other">Other</option>
              <option value="Prefer not to say">Prefer not to say</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-rp-muted mb-1">Occupation</label>
            <input type="text" value={form.occupation} onChange={(e) => setForm({ ...form, occupation: e.target.value })} placeholder="e.g., Software Engineer" className="w-full rounded-xl bg-rp-input border border-rp-borderStrong px-4 py-2.5 text-sm text-rp-text focus:outline-none focus:border-[#C69A3A]" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-rp-muted mb-1">City</label>
            <input type="text" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} placeholder="e.g., Chennai / Bengaluru" className="w-full rounded-xl bg-rp-input border border-rp-borderStrong px-4 py-2.5 text-sm text-rp-text focus:outline-none focus:border-[#C69A3A]" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-rp-muted mb-1 flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-[#C69A3A]" />
              Salary Day (1–28)
            </label>
            <input type="number" min="1" max="28" value={form.salaryDay} onChange={(e) => setForm({ ...form, salaryDay: Math.min(28, Math.max(1, Number(e.target.value) || 1)) })} className="w-full rounded-xl bg-rp-input border border-rp-borderStrong px-4 py-2.5 text-sm font-bold text-rp-text focus:outline-none focus:border-[#C69A3A]" />
            <p className="text-[11px] text-rp-muted mt-1">Starts a fresh monthly cycle on this day across a 12-month loop.</p>
          </div>
          <div>
            <label className="block text-xs font-semibold text-rp-muted mb-1">Bio / Financial Goal Note</label>
            <input type="text" value={form.bio} onChange={(e) => setForm({ ...form, bio: e.target.value })} placeholder="e.g., Saving for first home & gold" className="w-full rounded-xl bg-rp-input border border-rp-borderStrong px-4 py-2.5 text-sm text-rp-text focus:outline-none focus:border-[#C69A3A]" />
          </div>
        </div>

        <div className="flex justify-end pt-2">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-[#112D1F] hover:bg-[#1A3627] disabled:opacity-50 text-white text-xs font-bold shadow-pill border border-[#25412E]"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin text-[#C69A3A]" /> : <Check className="w-4 h-4 text-[#C69A3A]" />}
            {saving ? 'Saving...' : 'Save Profile'}
          </button>
        </div>
      </form>
    </div>
  );
}
