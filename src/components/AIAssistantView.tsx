import React, { useState } from 'react';
import { Send, Loader2, Sparkles } from 'lucide-react';
import { askStudyAssistantApi } from '../lib/api';
import { SUBJECT_OPTIONS } from '../lib/demoData';
import { SafeText } from './SafeText';

type AssistantMode = 'explain' | 'practice' | 'wrong_answer' | 'summarize' | 'step_by_step' | 'revise';

const MODE_OPTIONS: { id: AssistantMode; label: string; placeholder: string }[] = [
  {
    id: 'explain',
    label: 'Explain Simply',
    placeholder: 'Ask about a topic (e.g., Why does recursion need a base case?)',
  },
  {
    id: 'step_by_step',
    label: 'Step-by-Step',
    placeholder: 'Paste a problem or concept you want broken down step by step...',
  },
  {
    id: 'wrong_answer',
    label: 'Explain Wrong Answer',
    placeholder: 'Share the question and your incorrect answer to find the misconception...',
  },
  {
    id: 'practice',
    label: 'Practice Questions',
    placeholder: 'Enter a topic to generate 3 conceptual practice questions...',
  },
  {
    id: 'summarize',
    label: 'Summarize Notes',
    placeholder: 'Paste study material or lecture notes to summarize concisely...',
  },
  {
    id: 'revise',
    label: 'Revision Plan',
    placeholder: 'List topics you find tricky to receive a focused revision sequence...',
  },
];

interface ChatTurn {
  id: string;
  role: 'user' | 'assistant';
  mode: AssistantMode;
  content: string;
}

export function AIAssistantView() {
  const [mode, setMode] = useState<AssistantMode>('explain');
  const [subject, setSubject] = useState('Physics');
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [messages, setMessages] = useState<ChatTurn[]>([
    {
      id: 'welcome',
      role: 'assistant',
      mode: 'explain',
      content:
        'Hi—I am your ClassConnect AI Study Assistant powered by Gemini.\n\nPick a learning mode above and ask anything: simplify a tough concept, walk through a wrong answer, summarize notes, or generate targeted practice questions.',
    },
  ]);

  const currentMode = MODE_OPTIONS.find((m) => m.id === mode)!;

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    const prompt = input.trim();
    if (!prompt || loading) return;

    const userMsg: ChatTurn = {
      id: `u_${Date.now()}`,
      role: 'user',
      mode,
      content: prompt,
    };
    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput('');
    setError('');
    setLoading(true);

    try {
      const res = await askStudyAssistantApi({
        mode,
        subject,
        prompt,
        history: nextHistory
          .filter((m) => m.id !== 'welcome')
          .slice(-6)
          .map((m) => ({ role: m.role, content: m.content })),
      });
      setMessages((prev) => [
        ...prev,
        { id: `a_${Date.now()}`, role: 'assistant', mode, content: res.reply },
      ]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reach AI Study Assistant.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto flex flex-col gap-5 h-[calc(100vh-8.5rem)] min-h-[540px]">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-display font-bold text-2xl text-[#0F172A] tracking-tight">
            AI Study Assistant
          </h2>
          <p className="text-xs text-[#64748B] mt-0.5">
            Gemini AI · Live responses tailored for conceptual clarity
          </p>
        </div>

        <select
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          className="px-3 py-2 rounded-lg border border-[#CBD5E1] bg-white text-sm font-medium text-[#0F172A] self-start sm:self-auto"
        >
          {SUBJECT_OPTIONS.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
      </div>

      {/* Mode Buttons */}
      <div className="flex flex-wrap gap-2">
        {MODE_OPTIONS.map((opt) => (
          <button
            key={opt.id}
            type="button"
            onClick={() => setMode(opt.id)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap ${
              mode === opt.id
                ? 'bg-[#6D5BD0] border-[#6D5BD0] text-white'
                : 'bg-white border-[#E2E8F0] text-[#475569] hover:border-[#CBD5E1]'
            }`}
          >
            {opt.label}
          </button>
        ))}
      </div>

      {/* Messages Container */}
      <div className="flex-1 bg-white border border-[#E2E8F0] rounded-xl p-5 overflow-y-auto space-y-5">
        {messages.map((m) => (
          <div key={m.id} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div
              className={`max-w-[85%] rounded-xl px-4 py-3 ${
                m.role === 'user'
                  ? 'bg-[#2563EB] text-white text-sm leading-relaxed'
                  : 'bg-[#F8FAFC] border border-[#E2E8F0] text-[#0F172A]'
              }`}
            >
              {m.role === 'assistant' && m.id !== 'welcome' && (
                <p className="text-[11px] font-medium text-[#6D5BD0] mb-1.5 flex items-center gap-1">
                  <Sparkles className="w-3 h-3" /> Gemini AI · {MODE_OPTIONS.find((o) => o.id === m.mode)?.label}
                </p>
              )}
              {m.role === 'assistant' ? <SafeText text={m.content} /> : m.content}
            </div>
          </div>
        ))}

        {loading && (
          <div className="flex items-center gap-2 text-sm text-[#64748B]">
            <Loader2 className="w-4 h-4 animate-spin text-[#6D5BD0]" />
            <span>Thinking through your question...</span>
          </div>
        )}
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#B91C1C]">
          {error}
        </div>
      )}

      <form onSubmit={handleSend} className="flex gap-2.5">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={currentMode.placeholder}
          className="flex-1 px-4 py-3 rounded-xl border border-[#CBD5E1] bg-white text-sm focus:outline-none focus:border-[#2563EB]"
        />
        <button
          type="submit"
          disabled={loading || !input.trim()}
          className="px-5 py-3 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] disabled:opacity-50 text-white text-sm font-medium inline-flex items-center gap-2 cursor-pointer whitespace-nowrap"
        >
          <Send className="w-4 h-4" />
          Send
        </button>
      </form>
    </div>
  );
}
