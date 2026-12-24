import React, { useEffect, useRef, useState } from 'react';
import {
  Bot,
  Camera,
  MessageCircle,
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
          className="fixed bottom-36 inset-x-4 sm:left-auto sm:right-4 lg:bottom-24 lg:right-6 z-50 sm:w-[372px] h-[62vh] max-h-[520px] rounded-3xl bg-rp-surface border border-rp-borderStrong shadow-2xl flex flex-col overflow-hidden"
        >
          <div className="bg-gradient-to-r from-[#4B5EFF] to-[#6B7AFF] text-white px-4 py-3.5 flex items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-2xl bg-white/20 border border-white/25 flex items-center justify-center shrink-0 relative">
                <Bot className="w-5 h-5 text-white" />
                <span className="w-2.5 h-2.5 rounded-full bg-[#4ADE80] border-2 border-[#4B5EFF] absolute -bottom-0.5 -right-0.5" />
              </div>
              <div className="min-w-0">
                <h3 className="text-sm font-extrabold leading-tight flex items-center gap-1.5">
                  Buddy <Sparkles className="w-3.5 h-3.5" />
                </h3>
                <p className="text-[11px] text-white/85 truncate">Multilingual Finance Partner</p>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => !sending && setMessages([welcomeMessage])}
                title="Clear chat"
                className="p-2 rounded-full hover:bg-white/15 text-white/85 hover:text-white"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                title="Close chat"
                className="p-2 rounded-full hover:bg-white/15 text-white/85 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-rp-surface">
            {messages.map((msg) => {
              const isUser = msg.sender === 'user';
              return (
                <div key={msg.id} className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}>
                  <div
                    className={`max-w-[85%] px-3.5 py-2.5 text-xs leading-relaxed whitespace-pre-wrap ${
                      isUser
                        ? 'bg-[#5264FF] text-white rounded-2xl rounded-br-md font-medium shadow-pill'
                        : msg.isError
                        ? 'bg-[#FB7185]/15 text-rp-coral border border-[#FB7185]/30 rounded-2xl rounded-bl-md'
                        : 'bg-rp-bubble text-rp-text border border-rp-border rounded-2xl rounded-bl-md'
                    }`}
                  >
                    {msg.text}
                  </div>
                </div>
              );
            })}

            {sending && (
              <div className="flex justify-start">
                <div className="px-3.5 py-2.5 rounded-2xl rounded-bl-md bg-rp-bubble border border-rp-border text-rp-muted text-xs inline-flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#5264FF] animate-bounce [animation-delay:-0.2s]" />
                  <span className="w-1.5 h-1.5 rounded-full bg-[#5264FF] animate-bounce [animation-delay:-0.1s]" />
                  <span className="w-1.5 h-1.5 rounded-full bg-[#5264FF] animate-bounce" />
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
                  className="w-8 h-8 rounded-full bg-rp-alt hover:bg-[#5264FF]/20 text-rp-muted hover:text-[#6B7AFF] flex items-center justify-center shrink-0"
                >
                  <Mic className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onOpenCapture('receipt')}
                  title="Scan receipt"
                  className="w-8 h-8 rounded-full bg-rp-alt hover:bg-[#5264FF]/20 text-rp-muted hover:text-[#6B7AFF] flex items-center justify-center shrink-0"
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
              className="flex-1 min-w-0 rounded-full bg-rp-input border border-rp-borderStrong px-3.5 py-2 text-xs text-rp-text placeholder:text-rp-subtle focus:outline-none focus:border-[#5264FF]"
            />
            <button
              type="submit"
              disabled={!input.trim() || sending}
              className="w-9 h-9 rounded-full bg-[#5264FF] hover:bg-[#4355EE] disabled:opacity-40 text-white flex items-center justify-center shrink-0 shadow-pill"
            >
              <SendHorizontal className="w-4 h-4" />
            </button>
          </form>
        </div>
      )}

      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-label={isOpen ? 'Close Buddy chat' : 'Open Buddy AI chat'}
        className="fixed bottom-20 right-4 lg:bottom-6 lg:right-6 z-50 w-14 h-14 rounded-full bg-[#5264FF] hover:bg-[#4355EE] text-white shadow-[0_12px_32px_-6px_rgba(82,100,255,0.7)] hover:scale-105 active:scale-95 transition-all flex items-center justify-center border border-white/15"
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
