import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bot,
  SendHorizontal,
  Sparkles,
  User,
  ArrowUpRight,
  Loader2,
  AlertTriangle,
  Cpu,
} from 'lucide-react';
import { sendAgentMessage } from '../api/client';
import { formatCompactINR, formatINR } from '../utils/formatINR';

const QUICK_PROMPTS = [
  'Analyze my spending leaks',
  'How can I save ₹5,000 more this month?',
  'New vs Old Tax Regime?',
  'Suggest a monthly SIP split',
];

function EngineBadge({ engine, model }) {
  if (!engine) return null;

  const isGemini = engine === 'gemini';
  return (
    <span
      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold border ${
        isGemini
          ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
          : 'bg-amber-500/15 text-amber-300 border-amber-500/30'
      }`}
    >
      {isGemini ? (
        <Sparkles className="w-2.5 h-2.5 text-emerald-400" />
      ) : (
        <Cpu className="w-2.5 h-2.5 text-amber-400" />
      )}
      {isGemini
        ? model
          ? `Live Gemini AI (${model})`
          : 'Live Gemini AI'
        : 'Rule-Based Fallback'}
    </span>
  );
}

export default function AgentChatPage({ transactions, goals, budget }) {
  const [messages, setMessages] = useState([
    {
      id: 'welcome-1',
      sender: 'agent',
      timestamp: new Date().toTimeString().slice(0, 5),
      text: 'Namaste! I am RupeePilot, your Personal Finance Planning Agent. Every question you ask is analyzed against your real transactions, spending totals, budget, and goals in the database. Tap a quick prompt below or ask your own question.',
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
    const balance = income - expense;
    const budgetLimit = Number(budget?.monthlyLimit ?? budget?.monthlyBudget ?? 80000);
    return { income, expense, balance, budgetLimit };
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

    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setSending(true);
    setChatError(null);

    try {
      const res = await sendAgentMessage(trimmed);
      const replyText =
        res?.reply || 'Received an empty response from the RupeePilot agent.';

      setLastEngine({ engine: res.engine, model: res.model });
      setMessages((prev) => [
        ...prev,
        {
          id: `agent-${Date.now()}`,
          sender: 'agent',
          timestamp: new Date().toTimeString().slice(0, 5),
          text: replyText,
          engine: res.engine,
          model: res.model,
        },
      ]);
    } catch (err) {
      setChatError(err.message || 'Failed to reach POST /api/agent/chat.');
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          sender: 'agent',
          timestamp: new Date().toTimeString().slice(0, 5),
          isError: true,
          text: err?.isOffline
            ? 'Unable to connect to POST /api/agent/chat on http://localhost:5000. Please start your Express backend server and try again.'
            : `Agent error: ${err.message}`,
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    handleSend(input);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 h-[calc(100vh-140px)] min-h-[560px]">
      {/* Chat Panel */}
      <div className="lg:col-span-8 flex flex-col rounded-2xl bg-[#111827] border border-slate-800/90 overflow-hidden">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
              <Bot className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-slate-100">
                RupeePilot AI Planning Agent
              </h2>
              <p className="text-[11px] text-emerald-400 flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                Live DB Analysis · POST /api/agent/chat
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {lastEngine ? (
              <EngineBadge engine={lastEngine.engine} model={lastEngine.model} />
            ) : (
              <span className="inline-flex items-center gap-1 text-[11px] px-2.5 py-1 rounded-full bg-[#0B0F19] border border-slate-800 text-slate-300">
                <Sparkles className="w-3 h-3 text-emerald-400" />
                {transactions.length} Txns · {goals.length} Goals
              </span>
            )}
          </div>
        </div>

        {chatError && (
          <div className="mx-5 mt-3 rounded-xl bg-amber-500/10 border border-amber-500/30 px-3.5 py-2 text-xs text-amber-300 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{chatError}</span>
          </div>
        )}

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {messages.map((msg) => {
            const isAgent = msg.sender === 'agent';
            return (
              <div
                key={msg.id}
                className={`flex gap-3 ${isAgent ? 'justify-start' : 'justify-end'}`}
              >
                {isAgent && (
                  <div
                    className={`w-8 h-8 rounded-xl border flex items-center justify-center shrink-0 mt-0.5 ${
                      msg.isError
                        ? 'bg-rose-500/15 border-rose-500/30 text-rose-400'
                        : 'bg-emerald-500/15 border-emerald-500/25 text-emerald-400'
                    }`}
                  >
                    <Bot className="w-4 h-4" />
                  </div>
                )}

                <div
                  className={`max-w-[84%] rounded-2xl px-4 py-3 text-xs leading-relaxed space-y-2 ${
                    isAgent
                      ? msg.isError
                        ? 'bg-rose-500/10 border border-rose-500/30 text-rose-200'
                        : 'bg-[#0B0F19] border border-slate-800 text-slate-200 whitespace-pre-wrap'
                      : 'bg-emerald-500 text-slate-950 font-medium'
                  }`}
                >
                  {isAgent && msg.engine && (
                    <div className="flex items-center justify-between gap-2 pb-1 border-b border-slate-800/80">
                      <EngineBadge engine={msg.engine} model={msg.model} />
                    </div>
                  )}

                  <p>{msg.text}</p>

                  <p
                    className={`text-[10px] ${
                      isAgent ? 'text-slate-500' : 'text-slate-900/70 text-right'
                    }`}
                  >
                    {msg.timestamp}
                  </p>
                </div>

                {!isAgent && (
                  <div className="w-8 h-8 rounded-xl bg-slate-800 border border-slate-700 flex items-center justify-center text-slate-300 shrink-0 mt-0.5">
                    <User className="w-4 h-4" />
                  </div>
                )}
              </div>
            );
          })}

          {sending && (
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-xl bg-emerald-500/15 border border-emerald-500/25 flex items-center justify-center text-emerald-400">
                <Loader2 className="w-4 h-4 animate-spin" />
              </div>
              <div className="px-4 py-2.5 rounded-2xl bg-[#0B0F19] border border-slate-800 text-xs text-slate-400">
                Analyzing your database transactions &amp; goals...
              </div>
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        {/* Quick-Action Prompt Chips + Input Form */}
        <div className="border-t border-slate-800 bg-[#0B0F19]/60 p-4 space-y-3">
          <div className="flex flex-wrap gap-2">
            {QUICK_PROMPTS.map((prompt) => (
              <button
                key={prompt}
                type="button"
                disabled={sending}
                onClick={() => handleSend(prompt)}
                className="px-3 py-1.5 rounded-full bg-[#111827] hover:bg-slate-800 border border-slate-700/80 hover:border-emerald-500/40 text-[11px] font-medium text-slate-200 disabled:opacity-50 transition-colors"
              >
                {prompt}
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmit} className="flex items-center gap-3">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask RupeePilot about spending leaks, ₹5,000 savings, tax regime, or SIPs..."
              className="flex-1 rounded-xl bg-[#111827] border border-slate-800 px-4 py-2.5 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-emerald-500"
            />
            <button
              type="submit"
              disabled={!input.trim() || sending}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 disabled:cursor-not-allowed text-slate-950 font-semibold text-xs transition-colors"
            >
              {sending ? 'Thinking...' : 'Send'}
              <SendHorizontal className="w-4 h-4" />
            </button>
          </form>
        </div>
      </div>

      {/* Right Context Panel */}
      <div className="lg:col-span-4 space-y-4">
        <div className="rounded-2xl bg-[#111827] border border-slate-800/90 p-5 space-y-3">
          <h3 className="text-sm font-semibold text-slate-100">Quick Financial Checks</h3>
          <p className="text-xs text-slate-400">
            Click any prompt to query your live backend ledger via Gemini AI or fallback rules:
          </p>
          <div className="space-y-2">
            {QUICK_PROMPTS.map((q) => (
              <button
                key={q}
                type="button"
                disabled={sending}
                onClick={() => handleSend(q)}
                className="w-full text-left px-3.5 py-2.5 rounded-xl bg-[#0B0F19] hover:bg-slate-800/80 border border-slate-800 hover:border-emerald-500/30 text-xs text-slate-200 flex items-center justify-between gap-2 disabled:opacity-50 transition-colors"
              >
                <span>{q}</span>
                <ArrowUpRight className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              </button>
            ))}
          </div>
        </div>

        <div className="rounded-2xl bg-[#111827] border border-slate-800/90 p-5 space-y-3">
          <h3 className="text-sm font-semibold text-slate-100">Synced Database Snapshot</h3>
          <div className="space-y-2 text-xs">
            <div className="flex justify-between py-1.5 border-b border-slate-800/70">
              <span className="text-slate-400">Net Balance</span>
              <span className="font-semibold text-emerald-400">
                {formatCompactINR(liveStats.balance)}
              </span>
            </div>
            <div className="flex justify-between py-1.5 border-b border-slate-800/70">
              <span className="text-slate-400">Total Inflow</span>
              <span className="font-semibold text-slate-100">{formatINR(liveStats.income)}</span>
            </div>
            <div className="flex justify-between py-1.5 border-b border-slate-800/70">
              <span className="text-slate-400">Total Outflow</span>
              <span className="font-semibold text-rose-400">{formatINR(liveStats.expense)}</span>
            </div>
            <div className="flex justify-between py-1.5 border-b border-slate-800/70">
              <span className="text-slate-400">Monthly Budget</span>
              <span className="font-semibold text-amber-400">
                {formatINR(liveStats.budgetLimit)}
              </span>
            </div>
            <div className="flex justify-between py-1.5">
              <span className="text-slate-400">Active Goals</span>
              <span className="font-semibold text-slate-100">{goals.length}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
