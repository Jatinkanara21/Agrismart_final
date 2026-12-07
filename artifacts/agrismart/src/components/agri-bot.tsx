import { useEffect, useRef, useState } from 'react';
import { Bot, MessageCircle, RotateCcw, Send, Sprout, X } from 'lucide-react';

type ChatMessage = { role: 'assistant' | 'user'; text: string };

const welcome: ChatMessage = {
  role: 'assistant',
  text: 'Hi! 👋 I’m AgriBot, your friendly AgriSmart guide. I can help you find features, understand farm records, and explain the limits of our farming tools. What would you like help with?',
};

const suggestions = [
  'How do I add a farm?',
  'How do I add crops and track harvest?',
  'How can I record farm expenses?',
  'How does leaf screening work?',
  'How do I use fertilizer guidance?',
  'Why are mandi prices unavailable?',
];

function getAnswer(question: string): string {
  const q = question.toLowerCase();
  const gujarati = /[\u0A80-\u0AFF]/.test(question);

  if (gujarati) {
    if (/ખાતર|ફર્ટિલાઇઝર|npk|માટી/.test(q)) return 'ખાતરની માર્ગદર્શિકા માટે Fertilizer પેજ ખોલો. ખેતર પસંદ કરો અને માટી પરીક્ષણના N, P, K અને pH મૂલ્યો દાખલ કરો. આ નિયમ આધારિત માર્ગદર્શન છે, ખાતરીપૂર્વકની માત્રા નથી. ખાતર નાખતાં પહેલાં માટી પરીક્ષણ અને સ્થાનિક કૃષિ નિષ્ણાતની સલાહ લો.';
    if (/હવામાન|વરસાદ/.test(q)) return 'Weather પેજ ખોલો અને સ્થાન પસંદ કરો. ઉપલબ્ધ 7 દિવસની આગાહી જુઓ. આગાહી બદલાઈ શકે છે, તેથી સિંચાઈ, છંટકાવ અથવા કાપણી પહેલાં ફરી તપાસો.';
    if (/રોગ|પાન|છોડ|જીવાત/.test(q)) return 'Disease Detection માં ખેતર પસંદ કરીને પાનનો નજીકથી અને સ્પષ્ટ ફોટો અપલોડ કરો. આ રંગ આધારિત પ્રાથમિક સ્ક્રીનિંગ છે, AI નિદાન નથી. દવા વાપરતાં પહેલાં કૃષિ નિષ્ણાતને બતાવો.';
    if (/ખેતર|ફાર્મ/.test(q)) return 'Farms પેજ ખોલો અને Add Farm પસંદ કરો. ખેતરનું નામ, સ્થાન, વિસ્તાર અને જમીનનો પ્રકાર ભરીને Save કરો. પછી ખેતર ખોલીને પાક ઉમેરો.';
    if (/પાક|વાવેતર|લણણી/.test(q)) return 'Farms માં તમારું ખેતર ખોલો અને Add Crop પસંદ કરો. પાકનું નામ, જાત, વાવેતરની તારીખ અને અંદાજિત લણણીની તારીખ દાખલ કરો. લણણી પછી વાસ્તવિક ઉપજ અને વેચાણ ભાવ અપડેટ કરો.';
    if (/ખર્ચ|નાણાં|પૈસા/.test(q)) return 'Expenses પેજમાં Add Expense પસંદ કરો. ખેતર, ખર્ચની શ્રેણી, રકમ અને તારીખ દાખલ કરો. ખર્ચ ચોક્કસ પાકનો હોય તો તે પાક સાથે જોડો.';
    if (/ભાવ|મંડી|બજાર/.test(q)) return 'જાહેર GitHub Pages ડેમોમાં લાઇવ મંડી ભાવ ઉપલબ્ધ નથી, કારણ કે સરકારી data.gov.in કી ખાનગી સર્વર પર જ રાખવી પડે છે. અહીં ખોટા ભાવ બતાવવામાં આવતા નથી.';
    return 'હું AgriSmart નો ઑફલાઇન મદદગાર છું. ખેતર, પાક, ખર્ચ, હવામાન, ખાતર, પાનની તપાસ અથવા મંડી ભાવ વિશે પૂછો.';
  }

  if (/^(hi|hello|hey|good morning|good evening)\b/.test(q)) return 'Hello! 👋 Welcome to AgriSmart. I can guide you around the app and explain what each tool can and cannot do. What are you working on today?';
  if (/add.*farm|create.*farm|farm.*add|ખેતર/.test(q)) return 'To add a farm: open Farms → select Add Farm → enter the farm name, location, area and soil type → save. Open the farm afterwards to add its crops. You can edit the farm details later.';
  if (/crop|plant|sow|planting|harvest|yield/.test(q)) return 'Open Farms → choose your farm → Add Crop. Enter the crop name, variety, planting date and expected harvest date. After harvest, update actual yield and sale price. These recorded values help the dashboard calculate revenue for harvested crops.';
  if (/expense|cost|spend|ખર્ચ/.test(q)) return 'Open Expenses → Add Expense. Select the farm, category, amount and date. Link the expense to a crop when it belongs to that crop; this makes the recorded crop-level profit estimate more useful. Check the date and amount before saving.';
  if (/disease|leaf|plant health|screen|pest|insect|રોગ|પાન/.test(q)) return 'Open Disease Detection, select your farm and optionally a crop, then upload a clear close-up leaf photo. The tool measures image colour patterns; it is not a trained AI model and its score is not diagnostic confidence. Spots, yellowing or curling can have several causes. Do not spray based only on this result—ask a qualified agronomist or local agriculture extension office.';
  if (/fertili|npk|soil|ph\b|ખાતર/.test(q)) return 'Open Fertilizer and select a farm. Enter nitrogen (N), phosphorus (P), potassium (K) and pH from a recent soil test, then generate the guidance. The output is rule-based, not a laboratory report or guaranteed prescription. Confirm crop-specific dose and timing with your soil-test report and local agricultural expert.';
  if (/weather|rain|forecast|વરસાદ|હવામાન/.test(q)) return 'Open Weather and choose or enter your location. The app requests a 7-day Open-Meteo forecast and displays farming-oriented guidance. Forecasts can change; check again before irrigation, spraying or harvesting.';
  if (/mandi|market|price|ભાવ|બજાર/.test(q)) return 'Live mandi prices are not available in the public GitHub Pages demo because the official data.gov.in key must stay private on a server. The demo shows an unavailable message instead of invented prices. A separately hosted server can request official prices when securely configured.';
  if (/dashboard|profit|revenue|harvest/.test(q)) return 'The Dashboard summarises your farms, crops, current-year expenses, recent leaf-screening alerts and harvests due within 30 days. Revenue is counted only for harvested crops with recorded actual yield and sale price. The estimate subtracts expenses linked to those crops; it is not a complete accounting statement.';
  if (/demo|login|sign.?in|account|password|privacy/.test(q)) return 'This public site is a browser-only demo. Use the sample farmer or admin access on the sign-in page. Demo data stays in this browser and does not sync across devices. There are no real passwords here—never enter a private password or confidential farm information.';
  if (/gujarati|language|ભાષા/.test(q)) return 'Use the language button in the sidebar or home-page header to switch between English and Gujarati. Gujarati translation coverage is partial, so some detailed screens may remain in English.';
  if (/report|pdf|export/.test(q)) return 'Open Expenses and use the report/export control to create the available PDF expense report. Review the selected date range and figures before sharing the report.';
  if (/help|support|contact/.test(q)) return 'I can guide you through Farms, Crops, Expenses, Dashboard, Weather, Fertilizer, Mandi Prices and Leaf Screening. For urgent crop treatment or pesticide decisions, contact your local agriculture extension office or a qualified agronomist.';
  return 'I can help with adding farms and crops, recording expenses, reading the dashboard, weather, soil-test-based fertilizer guidance, mandi-price availability and leaf-photo screening. Try asking one of those questions. I work offline: your message stays in this page and is not sent to an AI service.';
}

export function AgriBot() {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([welcome]);
  const [showSuggestions, setShowSuggestions] = useState(true);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const canSend = draft.trim().length > 0;

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages, open]);

  function send(text = draft) {
    const question = text.trim();
    if (!question) return;
    setMessages((current) => [...current, { role: 'user', text: question }, { role: 'assistant', text: getAnswer(question) }]);
    setDraft('');
    setShowSuggestions(false);
  }

  function resetChat() {
    setMessages([welcome]);
    setDraft('');
    setShowSuggestions(true);
  }

  return (
    <div className="fixed bottom-4 right-4 z-[100] flex flex-col items-end gap-3">
      {open && (
        <section className="flex h-[min(600px,calc(100dvh-6rem))] w-[min(400px,calc(100vw-2rem))] flex-col overflow-hidden rounded-2xl border bg-card shadow-2xl" aria-label="AgriBot chat">
          <header className="flex items-center gap-3 bg-primary px-4 py-3 text-primary-foreground">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/15"><Sprout className="h-5 w-5" /></span>
            <div className="min-w-0 flex-1">
              <p className="font-semibold">AgriBot</p>
              <p className="text-xs text-primary-foreground/80">Friendly offline guide · No API key needed</p>
            </div>
            <button type="button" onClick={resetChat} className="rounded-full p-2 hover:bg-white/15" aria-label="Start a new chat" title="Start a new chat"><RotateCcw className="h-4 w-4" /></button>
            <button type="button" onClick={() => setOpen(false)} className="rounded-full p-2 hover:bg-white/15" aria-label="Close AgriBot"><X className="h-5 w-5" /></button>
          </header>
          <div className="flex-1 space-y-3 overflow-y-auto bg-muted/30 p-3" aria-live="polite" aria-relevant="additions">
            {messages.map((message, index) => (
              <div key={index} className={message.role === 'user' ? 'flex justify-end' : 'flex justify-start'}>
                <p className={message.role === 'user' ? 'max-w-[88%] whitespace-pre-wrap rounded-2xl rounded-br-sm bg-primary px-3 py-2.5 text-sm text-primary-foreground' : 'max-w-[92%] whitespace-pre-wrap rounded-2xl rounded-bl-sm border bg-card px-3 py-2.5 text-sm leading-relaxed text-card-foreground'}>
                  {message.text}
                </p>
              </div>
            ))}
            {showSuggestions && (
              <div className="flex flex-wrap gap-2 pt-1">
                {suggestions.map((suggestion) => <button key={suggestion} type="button" onClick={() => send(suggestion)} className="rounded-full border bg-card px-3 py-2 text-left text-xs text-foreground transition-colors hover:border-primary hover:text-primary">{suggestion}</button>)}
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>
          <form onSubmit={(event) => { event.preventDefault(); send(); }} className="flex items-center gap-2 border-t bg-card p-3">
            <input value={draft} onChange={(event) => setDraft(event.target.value)} placeholder="Ask about your farm..." aria-label="Message AgriBot" autoComplete="off" className="h-11 min-w-0 flex-1 rounded-full border bg-background px-4 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20" />
            <button type="submit" disabled={!canSend} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground transition-colors hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-40" aria-label="Send message"><Send className="h-4 w-4" /></button>
          </form>
          <p className="border-t bg-card px-3 pb-2 text-center text-[10px] text-muted-foreground">Offline help only · Not a crop diagnosis or a replacement for an agricultural expert</p>
        </section>
      )}
      <button type="button" onClick={() => setOpen((value) => !value)} className="flex h-14 items-center gap-2 rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground shadow-lg transition-transform hover:scale-[1.02] hover:bg-primary/90" aria-expanded={open} aria-label={open ? 'Close AgriBot' : 'Open AgriBot'}>
        {open ? <X className="h-5 w-5" /> : <MessageCircle className="h-5 w-5" />}
        <span>{open ? 'Close chat' : 'Ask AgriBot'}</span>
        {!open && <Bot className="h-4 w-4" />}
      </button>
    </div>
  );
}
