import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

export type Lang = 'en' | 'hi' | 'gu';

const STORAGE_KEY = 'agrismart-lang';

const dict = {
  // navigation
  'nav.dashboard': { en: 'Dashboard', hi: 'डैशबोर्ड', gu: 'ડેશબોર્ડ' },
  'nav.farms': { en: 'Farms', hi: 'खेत', gu: 'ખેતરો' },
  'nav.cropRec': { en: 'Crop Advisor', hi: 'फसल सुझाव', gu: 'પાક સલાહ' },
  'nav.yield': { en: 'Yield Prediction', hi: 'उपज अनुमान', gu: 'ઉપજ અંદાજ' },
  'nav.expenses': { en: 'Expenses', hi: 'खर्च', gu: 'ખર્ચ' },
  'nav.disease': { en: 'Disease Screening', hi: 'रोग जांच', gu: 'રોગ ઓળખ' },
  'nav.fertilizer': { en: 'Fertilizer', hi: 'खाद', gu: 'ખાતર' },
  'nav.market': { en: 'Market Prices', hi: 'मंडी भाव', gu: 'બજાર ભાવ' },
  'nav.weather': { en: 'Weather', hi: 'मौसम', gu: 'હવામાન' },
  'nav.admin': { en: 'Admin', hi: 'एडमिन', gu: 'એડમિન' },
  'nav.settings': { en: 'Settings', hi: 'सेटिंग्स', gu: 'સેટિંગ્સ' },
  'nav.signout': { en: 'Sign Out', hi: 'साइन आउट', gu: 'સાઇન આઉટ' },
  // landing
  'home.signin': { en: 'Sign In', hi: 'साइन इन', gu: 'સાઇન ઇન' },
  'home.start': { en: 'Get Started', hi: 'शुरू करें', gu: 'શરૂ કરો' },
  'home.badge': {
    en: 'The modern operating system for Indian & Gujarat farms',
    hi: 'भारतीय और गुजरात के किसानों के लिए आधुनिक कृषि मंच',
    gu: 'ગુજરાત અને ભારતના ખેડૂતો માટે આધુનિક કૃષિ વ્યવસ્થા',
  },
  'home.title1': { en: 'Manage your farm with', hi: 'अपना खेत संभालें', gu: 'તમારું ખેતર સંભાળો' },
  'home.title2': { en: 'confidence.', hi: 'पूरे विश्वास से।', gu: 'વિશ્વાસ સાથે.' },
  'home.sub': {
    en: 'AgriSmart combines farm records, Gujarat mandi analysis, weather alerts, crop & yield tools, and transparent estimates.',
    hi: 'AgriSmart खेत रिकॉर्ड, मंडी विश्लेषण, मौसम चेतावनी, फसल व उपज सुझाव और पारदर्शी अनुमान प्रदान करता है।',
    gu: 'AgriSmart ખેતર વ્યવસ્થાપન, ગુજરાત મંડી વિશ્લેષણ, હવામાન ચેતવણી અને પાક-ઉપજ માર્ગદર્શન આપે છે.',
  },
  'home.cta': { en: 'Start Managing Your Farm', hi: 'खेती प्रबंधन शुरू करें', gu: 'તમારું ખેતર સંભાળવાનું શરૂ કરો' },
  'home.cta2': { en: 'Sign In to Dashboard', hi: 'डैशबोर्ड में साइन इन करें', gu: 'ડેશબોર્ડમાં સાઇન ઇન કરો' },
  // dashboard
  'dash.title': { en: 'Farmer Overview', hi: 'किसान डैशबोर्ड', gu: 'ખેડૂત ઝાંખી' },
  'dash.sub': {
    en: "Here's what's happening across your farms, weather, and markets today.",
    hi: 'आज आपके खेतों, मौसम और मंडी बाजार का सारांश यहाँ देखें।',
    gu: 'આજે તમારા ખેતરો, હવામાન અને બજારની સ્થિતિ અહીં જુઓ.',
  },
  'dash.farms': { en: 'Total Farms', hi: 'कुल खेत', gu: 'કુલ ખેતરો' },
  'dash.crops': { en: 'Active Crops', hi: 'सक्रिय फसलें', gu: 'ચાલુ પાક' },
  'dash.expenses': { en: 'Total Expenses', hi: 'कुल खर्च', gu: 'કુલ ખર્ચ' },
  'dash.profit': { en: 'Net Profit', hi: 'शुद्ध लाभ', gu: 'ચોખ્ખો નફો' },
  'dash.breakdown': { en: 'Expense Breakdown', hi: 'खर्च का विवरण', gu: 'ખર્ચની વિગત' },
  'dash.harvests': { en: 'Upcoming Harvests', hi: 'आने वाली कटाई', gu: 'આવનારી લણણી' },
  // misc
  'lang.switch': { en: 'EN → हिं / ગુ', hi: 'हिं → ગુ / EN', gu: 'ગુ → EN / हिं' },
} as const;

export type TKey = keyof typeof dict;

interface LangCtx {
  lang: Lang;
  t: (key: TKey) => string;
  toggle: () => void;
  setLang: (lang: Lang) => void;
}

const Ctx = createContext<LangCtx>({
  lang: 'en',
  t: (k) => dict[k].en,
  toggle: () => {},
  setLang: () => {},
});

function initialLang(): Lang {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved === 'gu' || saved === 'hi' || saved === 'en') return saved;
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
  const toggle = useCallback(
    () => setLang((l) => (l === 'en' ? 'hi' : l === 'hi' ? 'gu' : 'en')),
    [],
  );
  const value = useMemo(() => ({ lang, t, toggle, setLang }), [lang, t, toggle]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useT = () => useContext(Ctx);
