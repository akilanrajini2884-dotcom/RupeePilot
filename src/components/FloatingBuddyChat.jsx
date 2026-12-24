import React, { useEffect, useRef, useState } from 'react';
import {
  Bot,
  MessageCircle,
  RotateCcw,
  SendHorizontal,
  Sparkles,
  X,
} from 'lucide-react';
import { API_BASE_URL, sendAgentMessage } from '../api/client';

const WELCOME_MESSAGE = {
  id: 'buddy-welcome',
  sender: 'agent',
  text: 'Hi! I am Buddy, your AI Finance Assistant. Ask me anything about your spending, UPI leaks, SIPs, EMI, or taxes!',
};

const MINI_PROMPTS = [
  'Analyze my spending leaks',
  'How to save ₹5,000?',
  'Suggest a SIP split',
];

export default function FloatingBuddyChat() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([WELCOME_MESSAGE]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);

  const bottomRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    if (isOpen) {
      bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
      setTimeout(() => inputRef.current?.focus(), 80);
    }
  }, [isOpen, messages, sending]);

  const handleClearChat = () => {
    if (sending) return;
    setMessages([WELCOME_MESSAGE]);
  };

  const handleSend = async (rawText) => {
    const trimmed = String(rawText ?? input).trim();
    if (!trimmed || sending) return;

    const userMsg = {
      id: `user-${Date.now()}`,
      sender: 'user',
      text: trimmed,
    };

    const recentHistory = messages
      .filter((m) => m.id !== WELCOME_MESSAGE.id && !m.isError && m.text)
      .slice(-10)
      .map((m) => ({
        role: m.sender === 'user' ? 'user' : 'assistant',
        text: m.text,
      }));

    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setSending(true);

    try {
      const res = await sendAgentMessage(trimmed, recentHistory);
      const replyText =
        res?.reply || 'Sorry, I received an empty response. Please try asking again.';

      setMessages((prev) => [
        ...prev,
        {
          id: `buddy-${Date.now()}`,
          sender: 'agent',
          text: replyText,
        },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          sender: 'agent',
          isError: true,
          text: err?.isOffline
            ? `Unable to reach ${API_BASE_URL}/agent/chat right now. Please try again in a moment.`
            : `Sorry, something went wrong: ${err.message}`,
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
    <>
      {/* Floating Chat Popup Window */}
      {isOpen && (
        <div
          role="dialog"
          aria-label="Buddy AI Finance Assistant"
          className="fixed bottom-36 inset-x-4 sm:left-auto sm:right-4 lg:bottom-24 lg:right-6 z-50 sm:w-[368px] h-[62vh] max-h-[520px] rounded-3xl bg-[#111528] border border-white/[0.1] shadow-[0_24px_60px_-15px_rgba(0,0,0,0.85)] flex flex-col overflow-hidden"
        >
          {/* Electric Indigo Header */}
          <div className="bg-gradient-to-r from-[#4B5EFF] to-[#6B7AFF] text-white px-4 py-3.5 flex items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-2xl bg-white/20 border border-white/25 flex items-center justify-center shrink-0 relative">
                <Bot className="w-5 h-5 text-white" />
                <span className="w-2.5 h-2.5 rounded-full bg-[#4ADE80] border-2 border-[#4B5EFF] absolute -bottom-0.5 -right-0.5" />
              </div>
              <div className="min-w-0">
                <h3 className="text-sm font-extrabold leading-tight flex items-center gap-1.5">
                  Buddy
                  <Sparkles className="w-3.5 h-3.5 text-white/90" />
                </h3>
                <p className="text-[11px] text-white/85 font-medium truncate">
                  AI Finance Assistant
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={handleClearChat}
                disabled={sending}
                title="Clear chat"
                aria-label="Clear chat"
                className="p-2 rounded-full hover:bg-white/15 text-white/85 hover:text-white disabled:opacity-40 transition-colors"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                title="Close chat"
                aria-label="Close chat"
                className="p-2 rounded-full hover:bg-white/15 text-white/85 hover:text-white transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Messages Area */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-[#111528]">
            {messages.map((msg) => {
              const isUser = msg.sender === 'user';
              return (
                <div
                  key={msg.id}
                  className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[85%] px-3.5 py-2.5 text-xs leading-relaxed whitespace-pre-wrap ${
                      isUser
                        ? 'bg-[#5264FF] text-white rounded-2xl rounded-br-md font-medium shadow-[0_6px_18px_-6px_rgba(82,100,255,0.65)]'
                        : msg.isError
                        ? 'bg-[#FB7185]/15 text-[#FB7185] border border-[#FB7185]/30 rounded-2xl rounded-bl-md'
                        : 'bg-[#1E2542] text-white border border-white/[0.06] rounded-2xl rounded-bl-md'
                    }`}
                  >
                    {msg.text}
                  </div>
                </div>
              );
            })}

            {messages.length === 1 && !sending && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {MINI_PROMPTS.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => handleSend(prompt)}
                    className="px-3 py-1.5 rounded-full bg-[#161B33] hover:bg-[#5264FF]/20 border border-white/[0.08] hover:border-[#5264FF]/50 text-[11px] font-semibold text-[#94A3B8] hover:text-white transition-colors"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            )}

            {sending && (
              <div className="flex justify-start">
                <div className="px-3.5 py-2.5 rounded-2xl rounded-bl-md bg-[#1E2542] border border-white/[0.06] text-[#94A3B8] text-xs inline-flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#6B7AFF] animate-bounce [animation-delay:-0.2s]" />
                  <span className="w-1.5 h-1.5 rounded-full bg-[#6B7AFF] animate-bounce [animation-delay:-0.1s]" />
                  <span className="w-1.5 h-1.5 rounded-full bg-[#6B7AFF] animate-bounce" />
                  <span className="ml-1 font-medium">Buddy is typing...</span>
                </div>
              </div>
            )}

            <div ref={bottomRef} />
          </div>

          {/* Input Bar */}
          <form
            onSubmit={handleSubmit}
            className="p-3 bg-[#0B0E1D] border-t border-white/[0.08] flex items-center gap-2 shrink-0"
          >
            <input
              ref={inputRef}
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask Buddy anything..."
              className="flex-1 rounded-full bg-[#161B33] border border-white/[0.1] px-4 py-2 text-xs text-white placeholder:text-[#94A3B8] focus:outline-none focus:border-[#5264FF]"
            />
            <button
              type="submit"
              disabled={!input.trim() || sending}
              aria-label="Send message"
              className="w-9 h-9 rounded-full bg-[#5264FF] hover:bg-[#4355EE] disabled:opacity-40 disabled:cursor-not-allowed text-white flex items-center justify-center shrink-0 shadow-pill transition-colors"
            >
              <SendHorizontal className="w-4 h-4" />
            </button>
          </form>
        </div>
      )}

      {/* Floating Action Button */}
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-label={isOpen ? 'Close Buddy chat' : 'Open Buddy AI chat'}
        className="fixed bottom-20 right-4 lg:bottom-6 lg:right-6 z-50 w-14 h-14 rounded-full bg-[#5264FF] hover:bg-[#4355EE] text-white shadow-[0_12px_32px_-6px_rgba(82,100,255,0.75)] hover:scale-105 active:scale-95 transition-all flex items-center justify-center border border-white/15"
      >
        {isOpen ? (
          <X className="w-6 h-6" />
        ) : (
          <div className="relative flex items-center justify-center">
            <MessageCircle className="w-6 h-6" />
            <span className="w-2.5 h-2.5 rounded-full bg-[#4ADE80] border-2 border-[#5264FF] absolute -top-1 -right-1" />
          </div>
        )}
      </button>
    </>
  );
}
