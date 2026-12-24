import React, { useEffect, useRef, useState } from 'react';
import {
  Bot,
  Camera,
  Mic,
  RotateCcw,
  SendHorizontal,
  Sparkles,
  X,
} from 'lucide-react';
import { API_BASE_URL, sendAgentMessage } from '../api/client';
import { useLanguage } from '../context/LanguageContext';

export default function FloatingBuddyChat({ userName = 'Friend', onOpenCapture }) {
  const { language } = useLanguage();
  const welcomeMessage = {
    id: 'buddy-welcome',
    sender: 'agent',
    text: `Hii ${userName}! I'm Buddy, your finance partner. Talk to me in any language — English, Tamil, Tanglish, Hindi & more!`,
  };

  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([welcomeMessage]);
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

  const handleSend = async (rawText) => {
    const trimmed = String(rawText ?? input).trim();
    if (!trimmed || sending) return;

    const userMsg = { id: `user-${Date.now()}`, sender: 'user', text: trimmed };
    const recentHistory = messages
      .filter((m) => m.id !== 'buddy-welcome' && !m.isError && m.text)
      .slice(-10)
      .map((m) => ({
        role: m.sender === 'user' ? 'user' : 'assistant',
        text: m.text,
      }));

    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setSending(true);

    try {
      const res = await sendAgentMessage(trimmed, recentHistory, language);
      setMessages((prev) => [
        ...prev,
        {
          id: `buddy-${Date.now()}`,
          sender: 'agent',
          text: res?.reply || 'Hmm, I got an empty reply. Ask again!',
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
            ? `Unable to reach ${API_BASE_URL}/agent/chat right now.`
            : `Sorry, something went wrong: ${err.message}`,
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  return (
    <>
      {isOpen && (
        <div
          role="dialog"
          aria-label="Buddy AI Finance Partner"
          className="fixed bottom-36 inset-x-4 sm:left-auto sm:right-4 lg:bottom-24 lg:right-6 z-50 sm:w-[372px] h-[62vh] max-h-[520px] rounded-2xl bg-rp-surface border border-rp-borderStrong shadow-2xl flex flex-col overflow-hidden"
        >
          {/* #112D1F Forest Green Popup Header */}
          <div className="bg-[#112D1F] text-white px-4 py-3.5 flex items-center justify-between gap-2 shrink-0 border-b border-[#25412E]">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-2xl bg-[#1A3627] border border-[#C69A3A]/40 flex items-center justify-center shrink-0 relative">
                <Bot className="w-5 h-5 text-[#C69A3A]" />
                <span className="w-2.5 h-2.5 rounded-full bg-[#789474] border-2 border-[#112D1F] absolute -bottom-0.5 -right-0.5" />
              </div>
              <div className="min-w-0">
                <h3 className="text-sm font-extrabold leading-tight flex items-center gap-1.5 text-white">
                  Buddy <Sparkles className="w-3.5 h-3.5 text-[#C69A3A]" />
                </h3>
                <p className="text-[11px] text-[#E8ECDF]/80 truncate">Multilingual Finance Partner</p>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => !sending && setMessages([welcomeMessage])}
                title="Clear chat"
                className="p-2 rounded-full hover:bg-[#25412E] text-[#E8ECDF] hover:text-white"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                title="Close chat"
                className="p-2 rounded-full hover:bg-[#25412E] text-[#E8ECDF] hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Messages: user bubbles #25412E (white text), Buddy bubbles #E8ECDF (#112D1F text) */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-rp-surface">
            {messages.map((msg) => {
              const isUser = msg.sender === 'user';
              return (
                <div key={msg.id} className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}>
                  <div
                    className={`max-w-[85%] px-3.5 py-2.5 text-xs leading-relaxed whitespace-pre-wrap ${
                      isUser
                        ? 'bg-[#25412E] text-white rounded-2xl rounded-br-md font-medium shadow-sm'
                        : msg.isError
                        ? 'bg-[#F8E4E2] text-[#A95A42] border border-[#A95A42]/30 rounded-2xl rounded-bl-md'
                        : 'bg-[#E8ECDF] text-[#112D1F] rounded-2xl rounded-bl-md font-medium'
                    }`}
                  >
                    {msg.text}
                  </div>
                </div>
              );
            })}

            {sending && (
              <div className="flex justify-start">
                <div className="px-3.5 py-2.5 rounded-2xl rounded-bl-md bg-[#E8ECDF] text-[#112D1F] text-xs inline-flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#C69A3A] animate-bounce [animation-delay:-0.2s]" />
                  <span className="w-1.5 h-1.5 rounded-full bg-[#C69A3A] animate-bounce [animation-delay:-0.1s]" />
                  <span className="w-1.5 h-1.5 rounded-full bg-[#C69A3A] animate-bounce" />
                  <span className="ml-1 font-medium">Buddy is thinking...</span>
                </div>
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSend(input);
            }}
            className="p-3 bg-rp-elevated border-t border-rp-border flex items-center gap-1.5 shrink-0"
          >
            {onOpenCapture && (
              <>
                <button
                  type="button"
                  onClick={() => onOpenCapture('voice')}
                  title="Voice log expense"
                  className="w-8 h-8 rounded-full bg-rp-sage text-[#112D1F] dark:text-[#E8ECDF] hover:opacity-85 flex items-center justify-center shrink-0"
                >
                  <Mic className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onOpenCapture('receipt')}
                  title="Scan receipt"
                  className="w-8 h-8 rounded-full bg-rp-sand text-[#C69A3A] hover:opacity-85 flex items-center justify-center shrink-0"
                >
                  <Camera className="w-4 h-4" />
                </button>
              </>
            )}
            <input
              ref={inputRef}
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Chat in any language..."
              className="flex-1 min-w-0 rounded-full bg-rp-input border border-rp-borderStrong px-3.5 py-2 text-xs text-rp-text placeholder:text-rp-subtle focus:outline-none focus:border-[#C69A3A]"
            />
            <button
              type="submit"
              disabled={!input.trim() || sending}
              className="w-9 h-9 rounded-full bg-[#112D1F] hover:bg-[#1A3627] disabled:opacity-40 text-[#C69A3A] flex items-center justify-center shrink-0 shadow-pill border border-[#25412E]"
            >
              <SendHorizontal className="w-4 h-4" />
            </button>
          </form>
        </div>
      )}

      {/* Floating Buddy Button: #112D1F with #C69A3A sparkle/chat icon */}
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-label={isOpen ? 'Close Buddy chat' : 'Open Buddy AI chat'}
        className="fixed bottom-20 right-4 lg:bottom-6 lg:right-6 z-50 w-14 h-14 rounded-full bg-[#112D1F] hover:bg-[#1A3627] text-[#C69A3A] shadow-hero hover:scale-105 active:scale-95 transition-all flex items-center justify-center border border-[#C69A3A]/50"
      >
        {isOpen ? (
          <X className="w-6 h-6 text-white" />
        ) : (
          <div className="relative flex items-center justify-center">
            <Sparkles className="w-6 h-6 text-[#C69A3A]" />
            <span className="w-2.5 h-2.5 rounded-full bg-[#789474] border-2 border-[#112D1F] absolute -top-1 -right-1" />
          </div>
        )}
      </button>
    </>
  );
}
