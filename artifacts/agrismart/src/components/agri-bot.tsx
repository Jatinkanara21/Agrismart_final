import { useEffect, useRef, useState } from 'react';
import { getOfflineAgriBotReply, type AgriBotLang, type AgriBotReply } from '@workspace/agri-core';
import { customFetch } from '@workspace/api-client-react';
import { Bot, MessageCircle, Send, Sprout, X } from 'lucide-react';

type ChatMessage = {
  role: 'assistant' | 'user';
  text: string;
  source?: string;
};

const SUGGESTIONS_BY_LANG: Record<AgriBotLang, string[]> = {
  en: [
    'How do I check Gujarat mandi prices?',
    'Which crop suits Kharif in Gujarat?',
    'How does yield prediction work?',
    'How does disease screening work?',
  ],
  hi: [
    'गुजरात मंडी भाव कैसे देखें?',
    'सही फसल सुझाव कैसे मिलेगा?',
    'उपज का अनुमान कैसे लगाएं?',
    'पत्ती की जांच कैसे काम करती है?',
  ],
  gu: [
    'ગુજરાત મંડી ભાવ કેવી રીતે જોવા?',
    'ખેતર કેવી રીતે ઉમેરવું?',
    'પાકની ભલામણ કેવી રીતે મેળવવી?',
    'હવામાન અને છંટકાવ સલાહ જુઓ',
  ],
};

const GREETING_BY_LANG: Record<AgriBotLang, string> = {
  en: 'Hi! 👋 I am AgriBot. Ask me in English, हिंदी, or ગુજરાતી about farms, crops, mandi trends, weather, or yield estimates.',
  hi: 'नमस्ते! 👋 मैं AgriBot हूँ। आप खेत, फसल, मंडी भाव, मौसम या उपज के बारे में हिंदी, English या ગુજરાતી में पूछ सकते हैं।',
  gu: 'નમસ્તે! 👋 હું AgriBot છું. તમે ખેતર, પાક, મંડી ભાવ, હવામાન કે ઉપજ વિશે ગુજરાતી, हिंदी અથવા English માં પૂછી શકો છો.',
};

export function AgriBot() {
  const [open, setOpen] = useState(false);
  const [lang, setLang] = useState<AgriBotLang>('en');
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    { role: 'assistant', text: GREETING_BY_LANG.en, source: 'local_rule_guide' },
  ]);
  const [showSuggestions, setShowSuggestions] = useState(true);
  const bottomRef = useRef<HTMLDivElement | null>(null);
  const canSend = draft.trim().length > 0 && !sending;

  useEffect(() => {
    if (open) bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages, open]);

  async function send(text = draft) {
    const question = text.trim();
    if (!question || sending) return;

    setMessages((current) => [...current, { role: 'user', text: question }]);
    setDraft('');
    setShowSuggestions(false);
    setSending(true);

    const hasBackendOnStaticHost =
      !window.location.hostname.endsWith('github.io') || Boolean(import.meta.env.VITE_API_BASE_URL);

    if (!hasBackendOnStaticHost) {
      const fallback = getOfflineAgriBotReply(question, lang);
      setMessages((current) => [
        ...current,
        { role: 'assistant', text: fallback.reply, source: fallback.source },
      ]);
      setSending(false);
      return;
    }

    try {
      const reply = await customFetch<AgriBotReply>('/api/chat', {
        method: 'POST',
        body: JSON.stringify({ message: question, language: lang }),
      });
      setMessages((current) => [
        ...current,
        { role: 'assistant', text: reply.reply, source: reply.source },
      ]);
    } catch {
      const fallback = getOfflineAgriBotReply(question, lang);
      setMessages((current) => [
        ...current,
        { role: 'assistant', text: fallback.reply, source: fallback.source },
      ]);
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="fixed bottom-4 right-4 z-[100] flex flex-col items-end gap-3">
      {open && (
        <section
          className="flex h-[min(560px,72vh)] max-h-[calc(100dvh-6rem)] w-[min(390px,calc(100vw-2rem))] flex-col overflow-hidden rounded-2xl border bg-card shadow-2xl"
          aria-label="AgriBot chat"
        >
          <header className="flex items-center gap-3 bg-primary px-4 py-3 text-primary-foreground">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white/15">
              <Sprout className="h-5 w-5" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="font-semibold">AgriBot (EN · हिं · ગુ)</p>
              <p className="text-[11px] text-primary-foreground/80">
                Multilingual farmer guide · Safe offline fallback
              </p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="rounded-full p-2 hover:bg-white/15"
              aria-label="Close AgriBot"
            >
              <X className="h-5 w-5" />
            </button>
          </header>

          <div className="flex items-center justify-between border-b bg-muted/40 px-3 py-1.5 text-xs">
            <span className="text-muted-foreground">Language:</span>
            <div className="flex gap-1">
              {(
                [
                  ['en', 'English'],
                  ['hi', 'हिंदी'],
                  ['gu', 'ગુજરાતી'],
                ] as const
              ).map(([code, label]) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => setLang(code)}
                  className={`rounded-full px-2.5 py-0.5 font-medium transition-colors ${
                    lang === code
                      ? 'bg-primary text-primary-foreground'
                      : 'bg-background text-foreground hover:bg-muted'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex-1 space-y-3 overflow-y-auto bg-muted/30 p-3" aria-live="polite">
            {messages.map((message, index) => (
              <div
                key={index}
                className={message.role === 'user' ? 'flex justify-end' : 'flex flex-col items-start gap-1'}
              >
                <p
                  className={
                    message.role === 'user'
                      ? 'max-w-[88%] whitespace-pre-wrap rounded-2xl rounded-br-sm bg-primary px-3 py-2.5 text-sm text-primary-foreground'
                      : 'max-w-[92%] whitespace-pre-wrap rounded-2xl rounded-bl-sm border bg-card px-3 py-2.5 text-sm leading-relaxed text-card-foreground'
                  }
                >
                  {message.text}
                </p>
                {message.role === 'assistant' && message.source && (
                  <span className="px-1 text-[10px] text-muted-foreground">
                    {message.source === 'external_ai' ? 'AI-assisted reply' : 'Built-in safe farmer guide'}
                  </span>
                )}
              </div>
            ))}
            {showSuggestions && (
              <div className="flex flex-wrap gap-2 pt-1">
                {SUGGESTIONS_BY_LANG[lang].map((suggestion) => (
                  <button
                    key={suggestion}
                    type="button"
                    onClick={() => void send(suggestion)}
                    className="rounded-full border bg-card px-3 py-1.5 text-left text-xs text-foreground hover:border-primary hover:text-primary"
                  >
                    {suggestion}
                  </button>
                ))}
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          <form
            onSubmit={(event) => {
              event.preventDefault();
              void send();
            }}
            className="flex items-center gap-2 border-t bg-card p-3"
          >
            <input
              value={draft}
              maxLength={500}
              onChange={(event) => setDraft(event.target.value)}
              placeholder={
                lang === 'gu'
                  ? 'AgriBot ને પૂછો...'
                  : lang === 'hi'
                    ? 'AgriBot से पूछें...'
                    : 'Ask AgriBot...'
              }
              aria-label="Message AgriBot"
              className="h-10 min-w-0 flex-1 rounded-full border bg-background px-4 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
            />
            <button
              type="submit"
              disabled={!canSend}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-40"
              aria-label="Send message"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
          <p className="border-t bg-card px-3 pb-2 text-[10px] text-muted-foreground">
            Never invents schemes, live prices, or chemical dosages. Confirm treatments with KVK.
          </p>
        </section>
      )}
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        className="flex h-11 sm:h-12 items-center gap-2 rounded-full bg-primary px-4 sm:px-5 text-xs sm:text-sm font-semibold text-primary-foreground shadow-lg transition-transform hover:scale-[1.02] hover:bg-primary/90"
        aria-expanded={open}
        aria-label={open ? 'Close AgriBot' : 'Open AgriBot'}
      >
        {open ? <X className="h-5 w-5" /> : <MessageCircle className="h-5 w-5" />}
        <span>{open ? 'Close chat' : 'Ask AgriBot'}</span>
        {!open && <Bot className="h-4 w-4" />}
      </button>
    </div>
  );
}
