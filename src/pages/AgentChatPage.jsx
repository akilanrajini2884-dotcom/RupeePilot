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
import { API_BASE_URL, sendAgentMessage } from '../api/client';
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
      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
        isGemini
          ? 'bg-[#ECFDF3] text-[#16A34A] border-[#BBF7D0]'
          : 'bg-[#FEF2F2] text-[#E11D2E] border-[#FECACA]'
      }`}
    >
      {isGemini ? (
        <Sparkles className="w-2.5 h-2.5" />
      ) : (
        <Cpu className="w-2.5 h-2.5" />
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
      text: 'Namaste! I am Buddy, your RupeePilot Personal Finance Planning Agent. Ask me any question about your expenses, UPI leaks, SIPs, EMI, or taxes—I will answer using your live database numbers and remember our conversation.',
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
    const budgetLimit = Number(budget?.monthlyLimit ?? budget?.monthlyBudget ?? 85000);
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

    const recentHistory = messages
      .filter((m) => m.id !== 'welcome-1' && !m.isError && m.text)
      .slice(-10)
      .map((m) => ({
        role: m.sender === 'user' ? 'user' : 'assistant',
        text: m.text,
      }));

    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setSending(true);
    setChatError(null);

    try {
      const res = await sendAgentMessage(trimmed, recentHistory);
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
            ? `Unable to connect to ${API_BASE_URL}/agent/chat. Please ensure the backend server is running and try again.`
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
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 h-[calc(100vh-205px)] min-h-[540px]">
      {/* Chat Panel */}
      <div className="lg:col-span-8 flex flex-col rounded-2xl bg-white border border-[#ECEEF2] shadow-soft overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 border-b border-[#ECEEF2] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[#E11D2E] flex items-center justify-center text-white relative">
              <Bot className="w-5 h-5" />
              <span className="w-2.5 h-2.5 rounded-full bg-[#4ADE80] border-2 border-white absolute -bottom-0.5 -right-0.5" />
            </div>
            <div>
              <h2 className="text-sm font-extrabold text-[#111827]">
                Buddy — RupeePilot AI Agent
              </h2>
              <p className="text-[11px] text-[#16A34A] font-semibold flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-[#22C55E] animate-pulse" />
                Multi-turn Live DB Analysis
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {lastEngine ? (
              <EngineBadge engine={lastEngine.engine} model={lastEngine.model} />
            ) : (
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-3 py-1 rounded-full bg-[#FEF2F2] border border-[#FECACA] text-[#E11D2E]">
                <Sparkles className="w-3 h-3" />
                {transactions.length} Txns · {goals.length} Goals
              </span>
            )}
          </div>
        </div>

        {chatError && (
          <div className="mx-5 mt-3 rounded-2xl bg-[#FEF2F2] border border-[#FECACA] px-3.5 py-2 text-xs text-[#E11D2E] flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{chatError}</span>
          </div>
        )}

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4 bg-[#F8F9FA]">
          {messages.map((msg) => {
            const isAgent = msg.sender === 'agent';
            return (
              <div
                key={msg.id}
                className={`flex gap-3 ${isAgent ? 'justify-start' : 'justify-end'}`}
              >
                {isAgent && (
                  <div
                    className={`w-8 h-8 rounded-full border flex items-center justify-center shrink-0 mt-0.5 ${
                      msg.isError
                        ? 'bg-[#FEF2F2] border-[#FECACA] text-[#E11D2E]'
                        : 'bg-[#FEF2F2] border-[#FECACA] text-[#E11D2E]'
                    }`}
                  >
                    <Bot className="w-4 h-4" />
                  </div>
                )}

                <div
                  className={`max-w-[84%] rounded-2xl px-4 py-3 text-xs leading-relaxed space-y-2 shadow-sm ${
                    isAgent
                      ? msg.isError
                        ? 'bg-[#FEF2F2] border border-[#FECACA] text-[#991B1B]'
                        : 'bg-white border border-[#ECEEF2] text-[#111827] whitespace-pre-wrap'
                      : 'bg-[#E11D2E] text-white font-medium'
                  }`}
                >
                  {isAgent && msg.engine && (
                    <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-[#F8F9FA]">
                      <EngineBadge engine={msg.engine} model={msg.model} />
                    </div>
                  )}

                  <p>{msg.text}</p>

                  <p
                    className={`text-[10px] ${
                      isAgent ? 'text-[#6B7280]' : 'text-white/75 text-right'
                    }`}
                  >
                    {msg.timestamp}
                  </p>
                </div>

                {!isAgent && (
                  <div className="w-8 h-8 rounded-full bg-[#111827] flex items-center justify-center text-white shrink-0 mt-0.5">
                    <User className="w-4 h-4" />
                  </div>
                )}
              </div>
            );
          })}

          {sending && (
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-[#FEF2F2] border border-[#FECACA] flex items-center justify-center text-[#E11D2E]">
                <Loader2 className="w-4 h-4 animate-spin" />
              </div>
              <div className="px-4 py-2.5 rounded-2xl bg-white border border-[#ECEEF2] text-xs text-[#6B7280]">
                Buddy is analyzing your database transactions &amp; goals...
              </div>
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        {/* Quick-Action Prompt Chips + Input Form */}
        <div className="border-t border-[#ECEEF2] bg-white p-4 space-y-3">
          <div className="flex flex-wrap gap-2">
            {QUICK_PROMPTS.map((prompt) => (
              <button
                key={prompt}
                type="button"
                disabled={sending}
                onClick={() => handleSend(prompt)}
                className="px-3.5 py-1.5 rounded-full bg-[#F8F9FA] hover:bg-[#FEF2F2] border border-[#ECEEF2] hover:border-[#FECACA] text-[11px] font-semibold text-[#111827] hover:text-[#E11D2E] disabled:opacity-50 transition-colors"
              >
                {prompt}
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmit} className="flex items-center gap-2.5">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask Buddy about spending leaks, ₹5,000 savings, tax regime, or SIPs..."
              className="flex-1 rounded-full bg-[#F8F9FA] border border-[#ECEEF2] px-4 py-2.5 text-xs text-[#111827] placeholder:text-[#6B7280] focus:outline-none focus:border-[#E11D2E]"
            />
            <button
              type="submit"
              disabled={!input.trim() || sending}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#E11D2E] hover:bg-[#C81E2B] disabled:opacity-40 disabled:cursor-not-allowed text-white font-semibold text-xs transition-colors"
            >
              {sending ? 'Thinking...' : 'Send'}
              <SendHorizontal className="w-4 h-4" />
            </button>
          </form>
        </div>
      </div>

      {/* Right Context Panel */}
      <div className="lg:col-span-4 space-y-4">
        <div className="rounded-2xl bg-white border border-[#ECEEF2] shadow-soft p-5 space-y-3">
          <h3 className="text-sm font-bold text-[#111827]">Quick Financial Checks</h3>
          <p className="text-xs text-[#6B7280]">
            Click any prompt to query your live backend ledger:
          </p>
          <div className="space-y-2">
            {QUICK_PROMPTS.map((q) => (
              <button
                key={q}
                type="button"
                disabled={sending}
                onClick={() => handleSend(q)}
                className="w-full text-left px-4 py-2.5 rounded-2xl bg-[#F8F9FA] hover:bg-[#FEF2F2] border border-[#ECEEF2] hover:border-[#FECACA] text-xs font-semibold text-[#111827] hover:text-[#E11D2E] flex items-center justify-between gap-2 disabled:opacity-50 transition-colors"
              >
                <span>{q}</span>
                <ArrowUpRight className="w-3.5 h-3.5 shrink-0" />
              </button>
            ))}
          </div>
        </div>

        <div className="rounded-2xl bg-white border border-[#ECEEF2] shadow-soft p-5 space-y-3">
          <h3 className="text-sm font-bold text-[#111827]">Synced Database Snapshot</h3>
          <div className="space-y-2 text-xs">
            <div className="flex justify-between py-1.5 border-b border-[#F8F9FA]">
              <span className="text-[#6B7280]">Net Balance</span>
              <span className="font-extrabold text-[#16A34A]">
                {formatCompactINR(liveStats.balance)}
              </span>
            </div>
            <div className="flex justify-between py-1.5 border-b border-[#F8F9FA]">
              <span className="text-[#6B7280]">Total Inflow</span>
              <span className="font-bold text-[#111827]">{formatINR(liveStats.income)}</span>
            </div>
            <div className="flex justify-between py-1.5 border-b border-[#F8F9FA]">
              <span className="text-[#6B7280]">Total Outflow</span>
              <span className="font-bold text-[#E11D2E]">{formatINR(liveStats.expense)}</span>
            </div>
            <div className="flex justify-between py-1.5 border-b border-[#F8F9FA]">
              <span className="text-[#6B7280]">Monthly Budget</span>
              <span className="font-bold text-[#111827]">
                {formatINR(liveStats.budgetLimit)}
              </span>
            </div>
            <div className="flex justify-between py-1.5">
              <span className="text-[#6B7280]">Active Goals</span>
              <span className="font-bold text-[#111827]">{goals.length}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
