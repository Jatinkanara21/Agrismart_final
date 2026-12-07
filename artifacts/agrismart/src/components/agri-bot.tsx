import { useEffect, useRef, useState } from 'react';
import { Bot, MessageCircle, Send, Sprout, X } from 'lucide-react';

type ChatMessage = { role: 'assistant' | 'user'; text: string };

const suggestions = [
  'How do I add a farm?',
  'How do I track expenses?',
  'How does disease screening work?',
  'Why are mandi prices unavailable?',
];

function getAnswer(question: string): string {
  const q = question.toLowerCase();
  const gujarati = /[\u0A80-\u0AFF]/.test(question);

  if (gujarati) {
    if (/ખાતર|ફર્ટિલાઇઝર|npk/.test(q)) return 'ખાતરની સલાહ માટે Fertilizer પેજ ખોલો અને તમારા ખેતરની જમીન, પાક તથા N-P-K અને pH મૂલ્યો દાખલ કરો. માટી પરીક્ષણના આધારે કૃષિ નિષ્ણાતની સલાહ પણ લો.';
    if (/હવામાન|વરસાદ/.test(q)) return 'Weather પેજમાં તમારું સ્થાન પસંદ કરો. ત્યાં ઉપલબ્ધ 7 દિવસની આગાહી અને ખેતી માટેની સૂચનાઓ જુઓ. હવામાન બદલાઈ શકે છે, તેથી કામ પહેલાં ફરી તપાસો.';
    if (/રોગ|પાન|લીલું|છોડ/.test(q)) return 'Disease Screening માં ખેતર પસંદ કરીને પાનનો સ્પષ્ટ ફોટો અપલોડ કરો. આ માત્ર રંગ આધારિત પ્રાથમિક તપાસ છે, AI નિદાન નથી. દવા વાપરતાં પહેલાં કૃષિ નિષ્ણાતને બતાવો.';
    if (/ખેતર|ફાર્મ/.test(q)) return 'Farms પેજ ખોલો અને Add Farm પસંદ કરો. ખેતરનું નામ, સ્થાન, વિસ્તાર અને જમીનનો પ્રકાર ભરો. પછી તેમાં પાક ઉમેરી શકો છો.';
    if (/ભાવ|મંડી|બજાર/.test(q)) return 'લાઇવ મંડી ભાવ માટે સુરક્ષિત સર્વર પર સરકારી data.gov.in કી જરૂરી છે. જાહેર GitHub Pages ડેમોમાં કી નથી, તેથી ત્યાં ભાવ બતાવવામાં આવતા નથી.';
    return 'હું AgriSmart નો સરળ, ઑફલાઇન મદદગાર છું. તમે ખેતર, પાક, ખર્ચ, ખાતર, હવામાન અથવા પાનની તપાસ વિશે પૂછો.';
  }

  if (/hello|hi|hey|નમસ્તે|નમસ્કાર/.test(q)) return 'Hello! 👋 I’m AgriBot, your AgriSmart guide. I can explain how to use the app and its farming tools. What would you like help with?';
  if (/add.*farm|create.*farm|farm.*add|ખેતર/.test(q)) return 'To add a farm: open Farms → choose Add Farm → enter the farm name, location, area and soil type → save. Then open that farm to add crops and track their planting and harvest dates.';
  if (/crop|plant|harvest|પાક/.test(q)) return 'Open Farms, select a farm, then add a crop. Record its variety, planting date, expected harvest date and expected yield. Update the crop after harvest with actual yield and sale price so the profit estimate can use recorded figures.';
  if (/expense|cost|ખર્ચ/.test(q)) return 'Open Expenses → Add Expense. Choose the farm, category, amount and date. Link the expense to a crop when it belongs to one; this helps calculate the recorded net result for harvested crops.';
  if (/disease|leaf|plant health|screen|રોગ|પાન/.test(q)) return 'Open Disease Detection, select your farm and optionally a crop, then upload a clear close-up leaf photo. Important: this is a colour-based screening aid, not a trained AI model or a reliable diagnosis. Similar symptoms can have different causes. Confirm with a qualified agronomist before treatment.';
  if (/fertili|npk|soil|ખાતર/.test(q)) return 'Open Fertilizer and enter the farm, crop and soil readings (nitrogen, phosphorus, potassium and pH). The app provides rule-based guidance, not a laboratory soil report. Use a current soil test and local agricultural expert before applying fertilizer.';
  if (/pest|insect|કીટ|જીવાત/.test(q)) return 'For a pest concern, note the crop, affected plant part, visible symptoms and how quickly it is spreading. Take clear photos and ask your local Krishi Vigyan Kendra or agriculture officer to confirm the pest before choosing a treatment. I cannot safely prescribe a pesticide.';
  if (/irrigat|water|સિંચાઈ|પાણી/.test(q)) return 'Before irrigation, check soil moisture, crop growth stage, recent rainfall and the condition of your irrigation system. Avoid relying on a fixed schedule alone. Your local agriculture office can advise on crop- and soil-specific water needs.';
  if (/seed|sow|વાવણી|બીજ/.test(q)) return 'For seed and sowing decisions, check the recommended variety, season, seed quality and sowing window for your district. Use guidance from your state agricultural university or local Krishi Vigyan Kendra rather than a generic recommendation.';
  if (/weather|rain|forecast|હવામાન|વરસાદ/.test(q)) return 'Open Weather and choose or enter your location. AgriSmart requests the Open-Meteo forecast and shows farming-oriented guidance. Forecasts can change, so check again before irrigation, spraying or harvesting.';
  if (/mandi|market|price|ભાવ|બજાર/.test(q)) return 'The public GitHub Pages demo does not show live mandi prices because the official data.gov.in API key must remain private on a server. No prices are fabricated. The full server deployment can show official data when DATA_GOV_IN_API_KEY is configured securely.';
  if (/dashboard|profit|revenue/.test(q)) return 'The Dashboard summarises your farms, active crops, current-year expenses, recent alerts and harvests due in the next 30 days. Net profit is calculated only from harvested crops with recorded actual yield and sale price, minus expenses linked to those crops.';
  if (/demo|login|sign.?in|account|password/.test(q)) return 'This GitHub Pages site is a demo. Use the demo sign-in options shown on the sign-in page. Demo data is stored in this browser only; it is not a secure real account and will not sync to another device. Do not enter private passwords.';
  if (/gujarati|language|ભાષા/.test(q)) return 'Use the language button in the sidebar (or the home-page header) to switch between English and Gujarati. Gujarati translations currently cover the navigation, landing page and dashboard; some detailed pages remain in English.';
  if (/help|support|contact|મદદ/.test(q)) return 'I can guide you through Farms, Crops, Expenses, Disease Screening, Fertilizer, Weather, Mandi Prices and the Dashboard. Ask a question or tap one of the suggested topics. For urgent crop treatment decisions, contact your local agriculture extension office or qualified agronomist.';
  return 'I can help with using AgriSmart: adding farms and crops, recording expenses, understanding the dashboard, weather, fertilizer guidance, mandi-price availability and the limits of leaf screening. Try asking about one of those topics. I work offline and do not send your message to an AI service.';
}

export function AgriBot() {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([
    { role: 'assistant', text: 'Hi! 👋 I’m AgriBot. I can help you use AgriSmart and explain its farming tools. Ask me anything about the app.' },
  ]);
  const [showSuggestions, setShowSuggestions] = useState(true);
  const bottomRef = useRef<HTMLDivElement | null>(null);
  const canSend = draft.trim().length > 0;

  useEffect(() => {
    if (open) bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages, open]);

  function send(text = draft) {
    const question = text.trim();
    if (!question) return;
    setMessages((current) => [...current, { role: 'user', text: question }, { role: 'assistant', text: getAnswer(question) }]);
    setDraft('');
    setShowSuggestions(false);
  }

  return (
    <div className="fixed bottom-4 right-4 z-[100] flex flex-col items-end gap-3">
      {open && (
        <section className="flex h-[min(560px,70vh)] max-h-[calc(100dvh-6rem)] w-[min(380px,calc(100vw-2rem))] flex-col overflow-hidden rounded-2xl border bg-card shadow-2xl" aria-label="AgriBot chat">
          <header className="flex items-center gap-3 bg-primary px-4 py-3 text-primary-foreground">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white/15"><Sprout className="h-5 w-5" /></span>
            <div className="min-w-0 flex-1">
              <p className="font-semibold">AgriBot</p>
              <p className="text-xs text-primary-foreground/80">Friendly offline app guide · No API key</p>
            </div>
            <button type="button" onClick={() => setOpen(false)} className="rounded-full p-2 hover:bg-white/15" aria-label="Close AgriBot"><X className="h-5 w-5" /></button>
          </header>
          <div className="flex-1 space-y-3 overflow-y-auto bg-muted/30 p-3" aria-live="polite">
            {messages.map((message, index) => (
              <div key={index} className={message.role === 'user' ? 'flex justify-end' : 'flex justify-start'}>
                <p className={message.role === 'user' ? 'max-w-[88%] whitespace-pre-wrap rounded-2xl rounded-br-sm bg-primary px-3 py-2.5 text-sm text-primary-foreground' : 'max-w-[92%] whitespace-pre-wrap rounded-2xl rounded-bl-sm border bg-card px-3 py-2.5 text-sm leading-relaxed text-card-foreground'}>
                  {message.text}
                </p>
              </div>
            ))}
            {showSuggestions && (
              <div className="flex flex-wrap gap-2 pt-1">
                {suggestions.map((suggestion) => <button key={suggestion} type="button" onClick={() => send(suggestion)} className="rounded-full border bg-card px-3 py-2 text-left text-xs text-foreground hover:border-primary hover:text-primary">{suggestion}</button>)}
              </div>
            )}
            <div ref={bottomRef} />
          </div>
          <form onSubmit={(event) => { event.preventDefault(); send(); }} className="flex items-center gap-2 border-t bg-card p-3">
            <input value={draft} maxLength={500} onChange={(event) => setDraft(event.target.value)} placeholder="Ask AgriBot..." aria-label="Message AgriBot" className="h-10 min-w-0 flex-1 rounded-full border bg-background px-4 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20" />
            <button type="submit" disabled={!canSend} className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-40" aria-label="Send message"><Send className="h-4 w-4" /></button>
          </form>
          <p className="border-t bg-card px-3 pb-2 text-[10px] text-muted-foreground">Offline guide only. It does not diagnose crops or replace an agricultural expert.</p>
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
