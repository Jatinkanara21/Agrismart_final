import { useMemo, useState, type FormEvent } from 'react';
import { Bot, MessageCircle, Send, Sprout, X } from 'lucide-react';

type Message = { role: 'bot' | 'user'; text: string };

const answers: Array<{ keys: string[]; answer: string; gujarati: string }> = [
  { keys: ['hello', 'hi', 'hey', 'નમસ્તે', 'kem cho'], answer: 'Hello! I can help with basic farm records, crop care, fertilizer concepts, weather and using AgriSmart. What would you like to know?', gujarati: 'નમસ્તે! હું ખેતર, પાકની સંભાળ, ખાતર અને AgriSmart વાપરવામાં સામાન્ય મદદ કરી શકું છું. તમને શું જાણવું છે?' },
  { keys: ['fertilizer', 'npk', 'ખાતર', 'urea', 'dap'], answer: 'Fertilizer needs depend on the crop, growth stage and a recent soil test. Check the N-P-K values and soil pH, follow the product label and local agriculture department guidance. Avoid applying a dose based only on a generic online suggestion.', gujarati: 'ખાતરની જરૂરિયાત પાક, વૃદ્ધિનો તબક્કો અને માટીના પરીક્ષણ પર આધારિત છે. N-P-K અને pH તપાસો અને કૃષિ અધિકારીની સલાહ મુજબ જ ખાતર આપો.' },
  { keys: ['disease', 'leaf', 'spots', 'પાન', 'રોગ'], answer: 'Take a clear close-up photo in natural light and check both sides of the leaf. AgriSmart currently performs colour-based screening only; it is not a trained disease detector. Do not spray chemicals based only on this result. Ask a KVK/agronomist to confirm the cause.', gujarati: 'પાનની બંને બાજુનો કુદરતી પ્રકાશમાં સ્પષ્ટ ફોટો લો. AgriSmartનું પરિણામ માત્ર રંગ આધારિત પ્રાથમિક તપાસ છે, રોગનું નિદાન નથી. દવા છાંટતા પહેલાં KVK અથવા કૃષિ નિષ્ણાતની સલાહ લો.' },
  { keys: ['weather', 'rain', 'વરસાદ', 'હવામાન'], answer: 'Open the Weather page, choose your location or allow location access, then review the forecast before irrigation, spraying or harvesting. Forecasts can change; recheck before taking action.', gujarati: 'હવામાન પેજ ખોલો અને તમારું સ્થાન પસંદ કરો. સિંચાઈ, છંટકાવ કે કાપણી પહેલાં આગાહી ફરી તપાસો.' },
  { keys: ['market', 'mandi', 'price', 'ભાવ', 'બજાર'], answer: 'The public GitHub Pages demo does not show live mandi prices because the official data.gov.in key must remain on a private server. Do not treat sample values as live market rates. Check your local APMC/mandi for today’s verified price.', gujarati: 'જાહેર ડેમોમાં લાઇવ મંડી ભાવ ઉપલબ્ધ નથી. આજના સાચા ભાવ માટે સ્થાનિક APMC અથવા મંડીમાં તપાસો.' },
  { keys: ['farm', 'crop', 'add', 'પાક', 'ખેતર'], answer: 'Open Farms from the side menu. Create a farm first, then open it to add crops. Record the crop variety, planting date, expected harvest and yield so the dashboard can summarize your entries.', gujarati: 'સાઇડ મેનુમાંથી Farms ખોલો. પહેલાં ખેતર બનાવો, પછી તેમાં પાક ઉમેરો અને વાવણી તથા કાપણીની વિગતો નોંધો.' },
  { keys: ['expense', 'cost', 'ખર્ચ'], answer: 'Open Expenses to record a cost. Choose the correct farm and category, enter the amount and date, and link the expense to a crop when possible. This makes later crop-cost review more useful.', gujarati: 'Expenses પેજમાં ખર્ચ ઉમેરો. યોગ્ય ખેતર, કેટેગરી, રકમ અને તારીખ પસંદ કરો. શક્ય હોય તો ખર્ચને પાક સાથે જોડો.' },
  { keys: ['login', 'sign in', 'password', 'લોગિન'], answer: 'This GitHub Pages version is a demo with browser-only identities, not secure password authentication. Use it only for demonstration. The full server-backed application uses Clerk authentication.', gujarati: 'GitHub Pages આવૃત્તિ માત્ર ડેમો છે; તેમાં સુરક્ષિત પાસવર્ડ આધારિત લોગિન નથી. સંપૂર્ણ એપમાં Clerk authentication વપરાય છે.' },
];

const suggestions = ['How do I add a crop?', 'How should I use fertilizer?', 'Is disease detection AI?', 'Where are mandi prices?'];

function replyTo(question: string, gujaratiMode: boolean): string {
  const normalized = question.toLocaleLowerCase();
  const match = answers.find((item) => item.keys.some((key) => normalized.includes(key)));
  if (match) return gujaratiMode ? match.gujarati : match.answer;
  return gujaratiMode
    ? 'માફ કરશો, આ પ્રશ્ન માટે મારી પાસે તૈયાર જવાબ નથી. પાક, ખાતર, હવામાન, મંડી ભાવ અથવા એપ વાપરવા વિશે પૂછો. ચોક્કસ સલાહ માટે સ્થાનિક કૃષિ નિષ્ણાતનો સંપર્ક કરો.'
    : 'I don’t have a verified answer for that yet. Try asking about adding a farm or crop, expenses, fertilizer basics, leaf screening, weather or mandi prices. For crop-specific treatment decisions, contact your local KVK or an agronomist.';
}

export function AgriHelpChat() {
  const [open, setOpen] = useState(false);
  const [gujarati, setGujarati] = useState(false);
  const [draft, setDraft] = useState('');
  const [messages, setMessages] = useState<Message[]>([
    { role: 'bot', text: 'Hi! I’m AgriHelp 🌱. I can answer common questions about using AgriSmart and basic farming topics. I use a small offline FAQ, not generative AI. How can I help?' },
  ]);
  const quick = useMemo(() => suggestions, []);

  function send(text: string) {
    const value = text.trim();
    if (!value) return;
    setMessages((old) => [...old, { role: 'user', text: value }, { role: 'bot', text: replyTo(value, gujarati) }]);
    setDraft('');
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    send(draft);
  }

  return (
    <div className="fixed bottom-4 right-4 z-[70]">
      {open && (
        <section className="mb-3 flex h-[min(32rem,calc(100dvh-7rem))] w-[min(23rem,calc(100vw-2rem))] flex-col overflow-hidden rounded-2xl border bg-card shadow-2xl" aria-label="AgriHelp chat">
          <header className="flex items-center gap-3 bg-primary px-4 py-3 text-primary-foreground">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white/15"><Sprout className="h-5 w-5" /></span>
            <div className="min-w-0 flex-1"><p className="font-semibold">AgriHelp</p><p className="text-xs text-primary-foreground/80">Offline farming FAQ · English / ગુજરાતી</p></div>
            <button type="button" onClick={() => setGujarati((v) => !v)} className="rounded-lg px-2 py-1 text-xs hover:bg-white/15" aria-label="Switch language">{gujarati ? 'EN' : 'ગુજરાતી'}</button>
            <button type="button" onClick={() => setOpen(false)} className="rounded-lg p-1 hover:bg-white/15" aria-label="Close chat"><X className="h-5 w-5" /></button>
          </header>
          <div className="flex-1 space-y-3 overflow-y-auto bg-muted/20 p-3" aria-live="polite">
            {messages.map((message, index) => (
              <div key={index} className={message.role === 'user' ? 'flex justify-end' : 'flex justify-start'}>
                <p className={message.role === 'user' ? 'max-w-[85%] rounded-2xl rounded-br-sm bg-primary px-3 py-2 text-sm text-primary-foreground' : 'max-w-[88%] rounded-2xl rounded-bl-sm border bg-card px-3 py-2 text-sm leading-relaxed'}>{message.text}</p>
              </div>
            ))}
            {messages.length === 1 && <div className="flex flex-wrap gap-2">{quick.map((item) => <button key={item} type="button" onClick={() => send(item)} className="rounded-full border bg-card px-3 py-1.5 text-left text-xs hover:bg-accent">{item}</button>)}</div>}
          </div>
          <form onSubmit={submit} className="flex gap-2 border-t bg-card p-3">
            <input value={draft} onChange={(event) => setDraft(event.target.value)} placeholder={gujarati ? 'તમારો પ્રશ્ન લખો...' : 'Ask a farming question...'} aria-label="Message AgriHelp" className="min-w-0 flex-1 rounded-xl border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-primary" />
            <button type="submit" disabled={!draft.trim()} aria-label="Send message" className="rounded-xl bg-primary px-3 text-primary-foreground disabled:opacity-50"><Send className="h-4 w-4" /></button>
          </form>
          <p className="px-3 pb-2 text-[10px] text-muted-foreground">General information only. Confirm treatment and fertilizer decisions with a qualified local expert.</p>
        </section>
      )}
      <button type="button" onClick={() => setOpen((v) => !v)} aria-label={open ? 'Close AgriHelp' : 'Open AgriHelp'} className="ml-auto flex h-14 w-14 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg transition hover:scale-105">
        {open ? <X className="h-6 w-6" /> : <MessageCircle className="h-6 w-6" />}
      </button>
    </div>
  );
}
