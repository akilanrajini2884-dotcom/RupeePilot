import React, { useEffect, useRef, useState } from 'react';
import {
  Camera,
  Check,
  Loader2,
  Mic,
  MicOff,
  Sparkles,
  Upload,
  X,
  AlertCircle,
} from 'lucide-react';
import { parseReceiptImage, parseVoiceTranscript } from '../api/client';
import { useLanguage } from '../context/LanguageContext';

const CATEGORIES = [
  'Family',
  'Friends',
  'Workplace',
  'Food',
  'Vehicle',
  'Education',
  'Marriage',
  'Gold & Jewellery',
  'House Loan',
  'Future Scope',
  'EMI & Loans',
  'Rent & Housing',
  'Groceries',
  'Bills',
  'Shopping',
  'SIP & Investments',
  'Salary',
  'Freelance',
  'Others',
];

export default function MultimodalCaptureModal({
  isOpen,
  initialMode = 'voice', // 'voice' | 'receipt'
  onClose,
  onSaveTransaction,
}) {
  const { language, speechLang } = useLanguage();
  const [mode, setMode] = useState(initialMode);
  const [listening, setListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [parsing, setParsing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [imagePreview, setImagePreview] = useState('');
  const [draft, setDraft] = useState(null);

  const recognitionRef = useRef(null);
  const fileRef = useRef(null);

  useEffect(() => {
    if (isOpen) {
      setMode(initialMode);
      setError(null);
      setDraft(null);
      setTranscript('');
      setImagePreview('');
    } else {
      recognitionRef.current?.stop();
      setListening(false);
    }
  }, [isOpen, initialMode]);

  if (!isOpen) return null;

  const toggleMic = () => {
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRec) {
      setError(
        'Browser speech recognition is not supported here. You can still type what you spent below and let AI parse it!'
      );
      return;
    }

    if (listening) {
      recognitionRef.current?.stop();
      setListening(false);
      return;
    }

    setError(null);
    const rec = new SpeechRec();
    rec.lang = speechLang;
    rec.interimResults = true;
    rec.continuous = false;

    rec.onresult = (event) => {
      const text = Array.from(event.results)
        .map((r) => r[0].transcript)
        .join(' ');
      setTranscript(text);
    };
    rec.onerror = (ev) => {
      setError(`Voice capture error: ${ev.error}. Please try again or type manually.`);
      setListening(false);
    };
    rec.onend = () => {
      setListening(false);
    };

    recognitionRef.current = rec;
    setListening(true);
    rec.start();
  };

  const handleParseVoice = async () => {
    if (!transcript.trim()) {
      setError('Speak or type an expense/income sentence first.');
      return;
    }
    setParsing(true);
    setError(null);
    try {
      const res = await parseVoiceTranscript(transcript.trim(), language, false);
      setDraft({ ...res.parsed, source: 'voice' });
    } catch (err) {
      setError(err.message || 'Could not parse voice transcript.');
    } finally {
      setParsing(false);
    }
  };

  const handleImageSelect = (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setError(null);
    const reader = new FileReader();
    reader.onload = async () => {
      const dataUrl = String(reader.result || '');
      setImagePreview(dataUrl);
      setParsing(true);
      try {
        const res = await parseReceiptImage(dataUrl, file.type || 'image/jpeg', language, false);
        setDraft({ ...res.parsed, source: 'image' });
      } catch (err) {
        setError(err.message || 'Could not extract receipt data. Try a clearer image.');
      } finally {
        setParsing(false);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleConfirmSave = async () => {
    if (!draft || !Number(draft.amount)) {
      setError('Please enter a valid positive amount before saving.');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const signed =
        draft.type === 'expense'
          ? -Math.abs(Number(draft.amount))
          : Math.abs(Number(draft.amount));
      await onSaveTransaction({
        date: draft.date || new Date().toISOString().slice(0, 10),
        description: draft.description || 'Captured Entry',
        amount: signed,
        type: draft.type,
        category: draft.category || 'Others',
        subCategory: draft.subCategory || '',
        mode: draft.mode || (mode === 'voice' ? 'Voice' : 'UPI'),
        source: mode === 'voice' ? 'voice' : 'image',
        isMaintenance: Boolean(draft.isMaintenance),
        isEmi: Boolean(draft.isEmi),
      });
      onClose();
    } catch (err) {
      setError(err.message || 'Failed to save transaction.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      <div
        className="w-full max-w-lg rounded-3xl bg-rp-surface border border-rp-borderStrong shadow-2xl overflow-hidden max-h-[92vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 bg-gradient-to-r from-[#4B5EFF] to-[#6B7AFF] text-white flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Sparkles className="w-5 h-5" />
            <div>
              <h3 className="text-sm font-extrabold">AI Smart Capture</h3>
              <p className="text-[11px] text-white/85">Voice-to-Data &amp; Receipt Vision OCR (+10 pts)</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-full hover:bg-white/20 text-white transition-colors"
            aria-label="Close capture modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-4">
          {/* Mode Switcher */}
          <div className="grid grid-cols-2 gap-1.5 p-1 rounded-full bg-rp-alt border border-rp-border">
            <button
              type="button"
              onClick={() => {
                setMode('voice');
                setDraft(null);
                setError(null);
              }}
              className={`py-2 rounded-full text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-all ${
                mode === 'voice'
                  ? 'bg-[#5264FF] text-white shadow-pill'
                  : 'text-rp-muted hover:text-rp-text'
              }`}
            >
              <Mic className="w-3.5 h-3.5" /> Voice Assistant
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('receipt');
                setDraft(null);
                setError(null);
              }}
              className={`py-2 rounded-full text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-all ${
                mode === 'receipt'
                  ? 'bg-[#5264FF] text-white shadow-pill'
                  : 'text-rp-muted hover:text-rp-text'
              }`}
            >
              <Camera className="w-3.5 h-3.5" /> Scan Receipt
            </button>
          </div>

          {error && (
            <div className="rounded-2xl bg-[#FB7185]/12 border border-[#FB7185]/35 px-3.5 py-2.5 text-xs text-rp-coral flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {/* Voice Mode */}
          {mode === 'voice' && (
            <div className="space-y-3">
              <div className="flex flex-col items-center gap-3 py-4 rounded-2xl bg-rp-alt border border-rp-border">
                <button
                  type="button"
                  onClick={toggleMic}
                  className={`w-16 h-16 rounded-full flex items-center justify-center text-white shadow-pill transition-all ${
                    listening
                      ? 'bg-[#FB7185] animate-pulse scale-105'
                      : 'bg-[#5264FF] hover:bg-[#4355EE]'
                  }`}
                  aria-label={listening ? 'Stop listening' : 'Start speaking'}
                >
                  {listening ? <MicOff className="w-7 h-7" /> : <Mic className="w-7 h-7" />}
                </button>
                <p className="text-xs font-semibold text-rp-muted">
                  {listening
                    ? 'Listening... e.g. "Spent 450 on petrol via UPI"'
                    : 'Tap the mic and speak in English, Tamil, Tanglish, Hindi, etc.'}
                </p>
              </div>

              <textarea
                rows={2}
                value={transcript}
                onChange={(e) => setTranscript(e.target.value)}
                placeholder='e.g. "Paid 1200 for bike service maintenance" or "Salary received 55000"'
                className="w-full rounded-2xl bg-rp-input border border-rp-borderStrong px-4 py-2.5 text-xs text-rp-text placeholder:text-rp-subtle focus:outline-none focus:border-[#5264FF]"
              />

              <button
                type="button"
                disabled={parsing || !transcript.trim()}
                onClick={handleParseVoice}
                className="w-full py-2.5 rounded-full bg-[#5264FF] hover:bg-[#4355EE] disabled:opacity-50 text-white text-xs font-bold inline-flex items-center justify-center gap-2 shadow-pill"
              >
                {parsing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                {parsing ? 'Extracting with AI...' : 'Convert Voice to Transaction'}
              </button>
            </div>
          )}

          {/* Receipt Mode */}
          {mode === 'receipt' && (
            <div className="space-y-3">
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                capture="environment"
                onChange={handleImageSelect}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="w-full py-7 px-4 rounded-2xl border-2 border-dashed border-rp-borderStrong hover:border-[#5264FF] bg-rp-alt flex flex-col items-center justify-center gap-2 transition-colors"
              >
                {parsing ? (
                  <Loader2 className="w-8 h-8 text-[#5264FF] animate-spin" />
                ) : (
                  <Upload className="w-8 h-8 text-[#5264FF]" />
                )}
                <span className="text-xs font-bold text-rp-text">
                  {parsing ? 'Scanning bill with Gemini Vision...' : 'Upload or Capture Bill / UPI Screenshot'}
                </span>
                <span className="text-[11px] text-rp-muted">
                  Auto-extracts merchant, date, amount &amp; category
                </span>
              </button>

              {imagePreview && (
                <img
                  src={imagePreview}
                  alt="Receipt preview"
                  className="max-h-44 w-full object-contain rounded-2xl border border-rp-border bg-rp-alt"
                />
              )}
            </div>
          )}

          {/* Extracted Transaction Preview & Edit */}
          {draft && (
            <div className="rounded-2xl bg-rp-alt border border-[#5264FF]/40 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <p className="text-xs font-extrabold text-rp-text">Review &amp; Save Entry</p>
                <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-[#4ADE80]/15 text-rp-green">
                  {draft.source || 'AI'}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div className="col-span-2">
                  <label className="text-[11px] text-rp-muted font-semibold">Description / Merchant</label>
                  <input
                    type="text"
                    value={draft.description}
                    onChange={(e) => setDraft({ ...draft, description: e.target.value })}
                    className="w-full mt-1 rounded-xl bg-rp-input border border-rp-borderStrong px-3 py-1.5 text-xs text-rp-text focus:outline-none focus:border-[#5264FF]"
                  />
                </div>
                <div>
                  <label className="text-[11px] text-rp-muted font-semibold">Type</label>
                  <select
                    value={draft.type}
                    onChange={(e) => setDraft({ ...draft, type: e.target.value })}
                    className="w-full mt-1 rounded-xl bg-rp-input border border-rp-borderStrong px-3 py-1.5 text-xs text-rp-text focus:outline-none focus:border-[#5264FF]"
                  >
                    <option value="expense">Expense (-₹)</option>
                    <option value="income">Income (+₹)</option>
                  </select>
                </div>
                <div>
                  <label className="text-[11px] text-rp-muted font-semibold">Amount (₹)</label>
                  <input
                    type="number"
                    min="1"
                    value={draft.amount}
                    onChange={(e) => setDraft({ ...draft, amount: Number(e.target.value) })}
                    className="w-full mt-1 rounded-xl bg-rp-input border border-rp-borderStrong px-3 py-1.5 text-xs font-bold text-rp-text focus:outline-none focus:border-[#5264FF]"
                  />
                </div>
                <div>
                  <label className="text-[11px] text-rp-muted font-semibold">Category</label>
                  <select
                    value={draft.category}
                    onChange={(e) => setDraft({ ...draft, category: e.target.value })}
                    className="w-full mt-1 rounded-xl bg-rp-input border border-rp-borderStrong px-3 py-1.5 text-xs text-rp-text focus:outline-none focus:border-[#5264FF]"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-[11px] text-rp-muted font-semibold">Date</label>
                  <input
                    type="date"
                    value={draft.date}
                    onChange={(e) => setDraft({ ...draft, date: e.target.value })}
                    className="w-full mt-1 rounded-xl bg-rp-input border border-rp-borderStrong px-3 py-1.5 text-xs text-rp-text focus:outline-none focus:border-[#5264FF]"
                  />
                </div>
              </div>

              <div className="flex flex-wrap gap-4 text-xs text-rp-text">
                <label className="inline-flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(draft.isMaintenance)}
                    onChange={(e) => setDraft({ ...draft, isMaintenance: e.target.checked })}
                    className="accent-[#5264FF]"
                  />
                  Vehicle Maintenance
                </label>
                <label className="inline-flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(draft.isEmi)}
                    onChange={(e) => setDraft({ ...draft, isEmi: e.target.checked })}
                    className="accent-[#5264FF]"
                  />
                  EMI Payment
                </label>
              </div>

              <button
                type="button"
                disabled={saving}
                onClick={handleConfirmSave}
                className="w-full py-2.5 rounded-full bg-[#4ADE80] hover:bg-[#22C55E] disabled:opacity-50 text-[#05060F] text-xs font-extrabold inline-flex items-center justify-center gap-1.5"
              >
                {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                {saving ? 'Saving...' : 'Confirm & Save to Ledger'}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
