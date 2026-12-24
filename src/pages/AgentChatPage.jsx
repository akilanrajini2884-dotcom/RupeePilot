import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Bot,
  Camera,
  Cpu,
  Loader2,
  Mic,
  SendHorizontal,
  Sparkles,
  User,
} from 'lucide-react';
import { API_BASE_URL, sendAgentMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { formatCompactINR, formatINR } from '../utils/formatINR';

const QUICK_PROMPTS = [
  'How should I start saving this month?',
  'Analyze my max spending category',
  'Suggest a balanced SIP split',
  'Enakku 5000 save panna idea kudu',
];

function EngineBadge({ engine, model }) {
  if (!engine) return null;
  const isGemini = engine === 'gemini';
  return (
    <span
      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
        isGemini
          ? 'bg-[#4ADE80]/15 text-rp-green border-[#4ADE80]/30'
          : 'bg-[#5264FF]/15 text-[#6B7AFF] border-[#5264FF]/30'
      }`}
    >
      {isGemini ? <Sparkles className="w-2.5 h-2.5" /> : <Cpu className="w-2.5 h-2.5" />}
      {isGemini ? (model ? `Gemini (${model})` : 'Gemini AI') : 'Local Mode'}
    </span>
  );
}

export default function AgentChatPage({ transactions, goals, budget, onOpenCapture }) {
  const { user } = useAuth();
  const { language } = useLanguage();
  const firstName = user?.name || 'Friend';

  const [messages, setMessages] = useState([
    {
      id: 'welcome-1',
      sender: 'agent',
      timestamp: new Date().toTimeString().slice(0, 5),
      text: `Hii ${firstName}! I'm Buddy, your AI finance partner. Chat with me naturally in English, Tamil, Tanglish, Hindi, Telugu, Malayalam — whatever language feels easiest!`,
    },
  ]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [chatError, setChatError] = useState(null);
  const [lastEngine, setLastEngine] = useState(null);
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, sending]);

  const liveStats = useMemo(() => {
    let income = 0;
    let expense = 0;
    transactions.forEach((t) => {
      if (t.amount >= 0) income += t.amount;
      else expense += Math.abs(t.amount);
    });
    return {
      income,
      expense,
      balance: income - expense,
      budgetLimit: Number(budget?.monthlyLimit ?? budget?.monthlyBudget ?? 0),
    };
  }, [transactions, budget]);

  const handleSend = async (text) => {
    const trimmed = text.trim();
    if (!trimmed || sending) return;

    const userMsg = {
      id: `user-${Date.now()}`,
      sender: 'user',
      timestamp: new Date().toTimeString().slice(0, 5),
      text: trimmed,
    };

    const recentHistory = messages
      .filter((m) => m.id !== 'welcome-1' && !m.isError && m.text)
      .slice(-12)
      .map((m) => ({
        role: m.sender === 'user' ? 'user' : 'assistant',
        text: m.text,
      }));

    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setSending(true);
    setChatError(null);

    try {
      const res = await sendAgentMessage(trimmed, recentHistory, language);
      setLastEngine({ engine: res.engine, model: res.model });
      setMessages((prev) => [
        ...prev,
        {
          id: `agent-${Date.now()}`,
          sender: 'agent',
          timestamp: new Date().toTimeString().slice(0, 5),
          text: res?.reply || 'Received an empty response.',
          engine: res.engine,
          model: res.model,
        },
      ]);
    } catch (err) {
      setChatError(err.message);
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          sender: 'agent',
          timestamp: new Date().toTimeString().slice(0, 5),
          isError: true,
          text: err?.isOffline
            ? `Unable to connect to ${API_BASE_URL}/agent/chat right now.`
            : `Error: ${err.message}`,
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 h-[calc(100vh-215px)] min-h-[540px]">
      <div className="lg:col-span-8 flex flex-col rounded-3xl bg-rp-surface border border-rp-border shadow-soft overflow-hidden">
        <div className="px-6 py-4 bg-rp-alt border-b border-rp-border flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[#5264FF] flex items-center justify-center text-white shadow-pill relative">
              <Bot className="w-5 h-5" />
              <span className="w-2.5 h-2.5 rounded-full bg-[#4ADE80] border-2 border-rp-surface absolute -bottom-0.5 -right-0.5" />
            </div>
            <div>
              <h2 className="text-sm font-extrabold text-rp-text">Buddy — Multilingual AI Partner</h2>
              <p className="text-[11px] text-rp-green font-semibold">Auto language matching · Multi-turn memory</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {onOpenCapture && (
              <>
                <button
                  type="button"
                  onClick={() => onOpenCapture('voice')}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-rp-surface border border-rp-border text-[11px] font-bold text-[#6B7AFF]"
                >
                  <Mic className="w-3.5 h-3.5" /> Voice
                </button>
                <button
                  type="button"
                  onClick={() => onOpenCapture('receipt')}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-rp-surface border border-rp-border text-[11px] font-bold text-[#A78BFA]"
                >
                  <Camera className="w-3.5 h-3.5" /> Receipt
                </button>
              </>
            )}
            <EngineBadge engine={lastEngine?.engine} model={lastEngine?.model} />
          </div>
        </div>

        {chatError && (
          <div className="mx-5 mt-3 rounded-2xl bg-[#FB7185]/10 border border-[#FB7185]/30 px-3.5 py-2 text-xs text-rp-coral flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{chatError}</span>
          </div>
        )}

        <div className="flex-1 overflow-y-auto p-5 space-y-4 bg-rp-elevated">
          {messages.map((msg) => {
            const isAgent = msg.sender === 'agent';
            return (
              <div key={msg.id} className={`flex gap-3 ${isAgent ? 'justify-start' : 'justify-end'}`}>
                {isAgent && (
                  <div className="w-8 h-8 rounded-full bg-rp-bubble text-[#6B7AFF] flex items-center justify-center shrink-0 mt-0.5">
                    <Bot className="w-4 h-4" />
                  </div>
                )}
                <div
                  className={`max-w-[84%] rounded-2xl px-4 py-3 text-xs leading-relaxed space-y-1.5 ${
                    isAgent
                      ? msg.isError
                        ? 'bg-[#FB7185]/15 border border-[#FB7185]/30 text-rp-coral'
                        : 'bg-rp-bubble border border-rp-border text-rp-text whitespace-pre-wrap'
                      : 'bg-[#5264FF] text-white font-medium shadow-pill'
                  }`}
                >
                  <p>{msg.text}</p>
                  <p className={`text-[10px] ${isAgent ? 'text-rp-muted' : 'text-white/75 text-right'}`}>
                    {msg.timestamp}
                  </p>
                </div>
                {!isAgent && (
                  <div className="w-8 h-8 rounded-full bg-rp-alt border border-rp-border flex items-center justify-center text-rp-text shrink-0 mt-0.5">
                    <User className="w-4 h-4" />
                  </div>
                )}
              </div>
            );
          })}

          {sending && (
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-rp-bubble flex items-center justify-center text-[#6B7AFF]">
                <Loader2 className="w-4 h-4 animate-spin" />
              </div>
              <div className="px-4 py-2.5 rounded-2xl bg-rp-bubble text-xs text-rp-muted">
                Buddy is replying...
              </div>
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        <div className="border-t border-rp-border bg-rp-surface p-4 space-y-3">
          <div className="flex flex-wrap gap-1.5">
            {QUICK_PROMPTS.map((prompt) => (
              <button
                key={prompt}
                type="button"
                disabled={sending}
                onClick={() => handleSend(prompt)}
                className="px-3 py-1.5 rounded-full bg-rp-alt hover:bg-[#5264FF]/15 border border-rp-border text-[11px] font-semibold text-rp-muted hover:text-rp-text"
              >
                {prompt}
              </button>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSend(input);
            }}
            className="flex items-center gap-2"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Talk to Buddy in English, Tamil, Tanglish, Hindi, Telugu..."
              className="flex-1 rounded-full bg-rp-input border border-rp-borderStrong px-4 py-2.5 text-xs text-rp-text focus:outline-none focus:border-[#5264FF]"
            />
            <button
              type="submit"
              disabled={!input.trim() || sending}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#5264FF] hover:bg-[#4355EE] disabled:opacity-40 text-white font-bold text-xs shadow-pill"
            >
              Send <SendHorizontal className="w-4 h-4" />
            </button>
          </form>
        </div>
      </div>

      <div className="lg:col-span-4 space-y-4">
        <div className="rounded-3xl bg-rp-surface border border-rp-border shadow-soft p-5 space-y-3">
          <h3 className="text-sm font-bold text-rp-text">Your Private Snapshot</h3>
          <div className="space-y-2 text-xs">
            {[
              { label: 'Net Balance', val: formatCompactINR(liveStats.balance), cls: 'text-rp-green font-extrabold' },
              { label: 'Total Inflow', val: formatINR(liveStats.income), cls: 'text-rp-text font-bold' },
              { label: 'Total Outflow', val: formatINR(liveStats.expense), cls: 'text-rp-coral font-bold' },
              { label: 'Monthly Limit', val: formatINR(liveStats.budgetLimit), cls: 'text-rp-text font-bold' },
              { label: 'Active Goals', val: String(goals.length), cls: 'text-[#A78BFA] font-bold' },
            ].map((row) => (
              <div key={row.label} className="flex justify-between py-2 border-b border-rp-border last:border-b-0">
                <span className="text-rp-muted">{row.label}</span>
                <span className={row.cls}>{row.val}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
