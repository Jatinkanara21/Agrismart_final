import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

export type Lang = 'en' | 'gu';

const STORAGE_KEY = 'agrismart-lang';

const dict = {
  // navigation
  'nav.dashboard': { en: 'Dashboard', gu: 'ડેશબોર્ડ' },
  'nav.farms': { en: 'Farms', gu: 'ખેતરો' },
  'nav.expenses': { en: 'Expenses', gu: 'ખર્ચ' },
  'nav.disease': { en: 'Disease Detection', gu: 'રોગ ઓળખ' },
  'nav.fertilizer': { en: 'Fertilizer', gu: 'ખાતર' },
  'nav.market': { en: 'Market Prices', gu: 'બજાર ભાવ' },
  'nav.weather': { en: 'Weather', gu: 'હવામાન' },
  'nav.admin': { en: 'Admin', gu: 'એડમિન' },
  'nav.settings': { en: 'Settings', gu: 'સેટિંગ્સ' },
  'nav.signout': { en: 'Sign Out', gu: 'સાઇન આઉટ' },
  // landing
  'home.signin': { en: 'Sign In', gu: 'સાઇન ઇન' },
  'home.start': { en: 'Get Started', gu: 'શરૂ કરો' },
  'home.badge': { en: 'The modern operating system for your farm', gu: 'તમારા ખેતર માટેની આધુનિક વ્યવસ્થા' },
  'home.title1': { en: 'Manage your farm with', gu: 'તમારું ખેતર સંભાળો' },
  'home.title2': { en: 'confidence.', gu: 'વિશ્વાસ સાથે.' },
  'home.sub': {
    en: 'AgriSmart provides farm-management tools, weather information, and official market-price access when the secure server feed is configured.',
    gu: 'AgriSmart ખેડૂતોને ખેતર વ્યવસ્થાપન, હવામાનની માહિતી અને સુરક્ષિત સર્વર ઉપલબ્ધ હોય ત્યારે સત્તાવાર બજાર ભાવની સુવિધા આપે છે.',
  },
  'home.cta': { en: 'Start Managing Your Farm', gu: 'તમારું ખેતર સંભાળવાનું શરૂ કરો' },
  'home.cta2': { en: 'Sign In to Dashboard', gu: 'ડેશબોર્ડમાં સાઇન ઇન કરો' },
  // dashboard
  'dash.title': { en: 'Overview', gu: 'ઝાંખી' },
  'dash.sub': { en: "Here's what's happening on your farms today.", gu: 'આજે તમારા ખેતરોમાં શું ચાલી રહ્યું છે તે અહીં છે.' },
  'dash.farms': { en: 'Total Farms', gu: 'કુલ ખેતરો' },
  'dash.crops': { en: 'Active Crops', gu: 'ચાલુ પાક' },
  'dash.expenses': { en: 'Total Expenses', gu: 'કુલ ખર્ચ' },
  'dash.profit': { en: 'Net Profit', gu: 'ચોખ્ખો નફો' },
  'dash.breakdown': { en: 'Expense Breakdown', gu: 'ખર્ચની વિગત' },
  'dash.harvests': { en: 'Upcoming Harvests', gu: 'આવનારી લણણી' },
  // misc
  'lang.switch': { en: 'ગુજરાતી', gu: 'English' },
} as const;

export type TKey = keyof typeof dict;

interface LangCtx {
  lang: Lang;
  t: (key: TKey) => string;
  toggle: () => void;
}

const Ctx = createContext<LangCtx>({ lang: 'en', t: (k) => dict[k].en, toggle: () => {} });

function initialLang(): Lang {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved === 'gu' || saved === 'en') return saved;
  } catch {
    // storage blocked: fall through
  }
  return 'en';
}

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLang] = useState<Lang>(initialLang);

  useEffect(() => {
    document.documentElement.lang = lang;
    try {
      window.localStorage.setItem(STORAGE_KEY, lang);
    } catch {
      // ignore
    }
  }, [lang]);

  const t = useCallback((key: TKey) => dict[key][lang], [lang]);
  const toggle = useCallback(() => setLang((l) => (l === 'en' ? 'gu' : 'en')), []);
  const value = useMemo(() => ({ lang, t, toggle }), [lang, t, toggle]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useT = () => useContext(Ctx);
