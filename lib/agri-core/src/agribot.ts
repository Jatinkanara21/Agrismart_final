export type AgriBotLang = "en" | "hi" | "gu";

export interface AgriBotReply {
  reply: string;
  language: AgriBotLang;
  source: "local_rule_guide" | "external_ai";
  disclaimer: string;
}

export function detectAgriBotLanguage(text: string, preferred?: AgriBotLang): AgriBotLang {
  if (/[\u0A80-\u0AFF]/.test(text)) return "gu";
  if (/[\u0900-\u097F]/.test(text)) return "hi";
  return preferred ?? "en";
}

export function getOfflineAgriBotReply(question: string, preferredLang?: AgriBotLang): AgriBotReply {
  const lang = detectAgriBotLanguage(question, preferredLang);
  const q = question.toLowerCase();

  if (lang === "gu") {
    let reply =
      "હું AgriSmart નો સરળ મદદગાર છું. તમે ખેતર, પાકની ભલામણ, ઉપજ અંદાજ, મંડી ભાવ, ખાતર, હવામાન અથવા પાનના રોગની તપાસ વિશે પૂછી શકો છો.";
    if (/નમસ્તે|નમસ્કાર|hello|hi/.test(q)) {
      reply = "નમસ્તે! 👋 હું AgriBot છું. ખેતર ઉમેરવા, પાક પસંદગી, મંડી ભાવ, ખાતર કે હવામાન વિશે સરળ માર્ગદર્શન માટે પૂછો.";
    } else if (/ખેતર|ફાર્મ|farm/.test(q)) {
      reply = "ખેતર ઉમેરવા માટે Farms પેજ ખોલો → Add Farm પર ક્લિક કરો → નામ, સ્થાન (જિલ્લો/રાજ્ય), વિસ્તાર (એકર) અને જમીનનો પ્રકાર દાખલ કરો.";
    } else if (/પાક.*ભલામણ|કયો પાક|recommend/.test(q)) {
      reply = "યોગ્ય પાક જાણવા Crop Recommendation પેજ ખોલો. તમારી જમીન, જિલ્લો, સીઝન (ખરીફ/રવિ/જાયદ) અને સિંચાઈની સુવિધા પસંદ કરો — એપ ઉપયુક્ત પાક અને તેના કારણો બતાવશે.";
    } else if (/ઉપજ|ઉત્પાદન|yield/.test(q)) {
      reply = "ઉપજ અંદાજ માટે Yield Prediction પેજ પર પાક, એકર વિસ્તાર, જમીન અને સિંચાઈ વિગતો ભરો. પરિણામ ક્વિન્ટલ/એકર અને અંદાજિત રેન્જમાં મળશે.";
    } else if (/ખાતર|ફર્ટિલાઇઝર|npk|fertilizer/.test(q)) {
      reply = "Fertilizer પેજ ખોલી જમીનનો પ્રકાર, N-P-K અને pH દાખલ કરો. આ પ્રાથમિક નિયમ-આધારિત માર્ગદર્શન છે; ઉપયોગ પહેલાં માટી પરીક્ષણ અને KVK નિષ્ણાતની સલાહ લો.";
    } else if (/હવામાન|વરસાદ|weather/.test(q)) {
      reply = "Weather પેજમાં તમારો ગુજરાત જિલ્લો પસંદ કરો અથવા GPS વાપરો. ત્યાં Open-Meteo પરથી 7 દિવસની આગાહી, છંટકાવ સલાહ અને ચેતવણીઓ દેખાશે.";
    } else if (/રોગ|પાન|disease/.test(q)) {
      reply = "Disease Detection પેજ પર પાનનો સ્પષ્ટ ફોટો અપલોડ કરો. નોંધ: લોકલ સ્ક્રીનિંગ રંગ-આધારિત પ્રાથમિક તપાસ છે, તાલીમ પામેલું AI નિદાન નથી. દવા પહેલાં કૃષિ નિષ્ણાતને બતાવો.";
    } else if (/ભાવ|મંડી|બજાર|mandi|price/.test(q)) {
      reply = "Market Prices પેજમાં ડેમો ગુજરાત APMC ભાવ (DEMO / SIMULATED તરીકે લેબલ કરેલ) સાથે 7/15/30 દિવસના અંદાજો અને CSV આયાત ઉપલબ્ધ છે. લાઇવ સરકારી ભાવ માટે સુરક્ષિત બેકએન્ડ પર data.gov.in કી જરૂરી છે.";
    } else if (/દવા|કીટ|જીવાત|pesticide|scheme|યોજના|સબસિડી/.test(q)) {
      reply = "હું ખોટી સરકારી યોજના, સબસિડી કે જંતુનાશક દવાની માત્રા જાતે બનાવતો નથી. ચોક્કસ દવા અથવા યોજના માટે તમારા નજીકના કૃષિ વિજ્ઞાન કેન્દ્ર (KVK) અથવા ગ્રામસેવકનો સંપર્ક કરો.";
    }
    return {
      reply,
      language: "gu",
      source: "local_rule_guide",
      disclaimer: "ઑફલાઇન માર્ગદર્શન માત્ર માહિતી માટે છે; ખેતીના મોટા નિર્ણય પહેલાં કૃષિ નિષ્ણાતની સલાહ લો.",
    };
  }

  if (lang === "hi") {
    let reply =
      "मैं AgriSmart का सरल किसान सहायक हूँ। आप खेत जोड़ने, फसल सुझाव, उपज अनुमान, मंडी भाव, खाद, मौसम या पत्ती की जांच के बारे में पूछ सकते हैं।";
    if (/नमस्ते|नमस्कार|hello|hi/.test(q)) {
      reply = "नमस्ते! 👋 मैं AgriBot हूँ। मैं आपको खेत, फसल चयन, मंडी भाव, मौसम और खाद की जानकारी सरल भाषा में समझाने में मदद कर सकता हूँ।";
    } else if (/खेत|फार्म|farm/.test(q)) {
      reply = "नया खेत जोड़ने के लिए Farms पेज खोलें → Add Farm दबाएं → खेत का नाम, जिला/राज्य, एकड़ क्षेत्र और मिट्टी का प्रकार भरकर सेव करें।";
    } else if (/फसल.*सुझाव|कौन सी फसल|recommend/.test(q)) {
      reply = "सही फसल चुनने के लिए Crop Recommendation पेज खोलें। अपनी मिट्टी, राज्य/जिला, मौसम (खरीफ/रबी/जायद) और सिंचाई की स्थिति चुनें।";
    } else if (/उपज|पैदावार|yield/.test(q)) {
      reply = "अनुमानित उपज देखने के लिए Yield Prediction पेज में फसल, एकड़ रकबा, मिट्टी और सिंचाई चुनें। यह क्विंटल/एकड़ में अनुमानित रेंज दिखाता है।";
    } else if (/खाद|उर्वरक|npk|fertilizer/.test(q)) {
      reply = "Fertilizer पेज में अपनी मिट्टी, N-P-K और pH मान डालें। यह नियम-आधारित सुझाव है; खाद डालने से पहले मिट्टी परीक्षण और कृषि विशेषज्ञ की सलाह जरूर लें।";
    } else if (/मौसम|बारिश|weather/.test(q)) {
      reply = "Weather पेज पर अपना जिला चुनें या GPS लोकेशन उपयोग करें। वहां Open-Meteo से 7 दिन का पूर्वानुमान और छिड़काव/सिंचाई चेतावनी मिलती है।";
    } else if (/रोग|बीमारी|पत्ती|disease/.test(q)) {
      reply = "Disease Detection पेज पर पत्ती की साफ फोटो अपलोड करें। ध्यान दें: स्थानीय जांच रंग-आधारित प्रारंभिक जांच है, वास्तविक AI निदान नहीं। दवा से पहले कृषि विज्ञान केंद्र (KVK) से जांच कराएं।";
    } else if (/भाव|मंडी|बाजार|mandi|price/.test(q)) {
      reply = "Market Prices पेज पर गुजरात और भारत के डेमो APMC रिकॉर्ड (DEMO / SIMULATED लेबल सहित), 7/15/30 दिन का ट्रेंड अनुमान और CSV अपलोड उपलब्ध है। लाइव सरकारी भाव के लिए सर्वर पर data.gov.in कुंजी आवश्यक है।";
    } else if (/दवा|कीटनाशक|योजना|सब्सिडी|pesticide|scheme/.test(q)) {
      reply = "मैं सरकारी योजनाओं, सब्सिडी या कीटनाशक की खुराक का अनुमान नहीं बनाता। सटीक दवा और योजना जानकारी के लिए अपने नजदीकी कृषि विज्ञान केंद्र (KVK) या कृषि अधिकारी से संपर्क करें।";
    }
    return {
      reply,
      language: "hi",
      source: "local_rule_guide",
      disclaimer: "ऑफ़लाइन मार्गदर्शिका केवल सहायता के लिए है; उपचार से पहले कृषि विशेषज्ञ से पुष्टि करें।",
    };
  }

  // English fallback
  let reply =
    "I can guide you through Farms, Crops, Crop Recommendation, Yield Prediction, Mandi Market Prices, Weather Alerts, Fertilizer Guidance, Expense Tracking, and Leaf Screening. Ask about any of those topics!";
  if (/^(hello|hi|hey|namaste)\b/.test(q)) {
    reply =
      "Hello! 👋 I'm AgriBot, your AgriSmart assistant. Ask me how to use any farming tool, check Gujarat mandi trends, or interpret weather & soil guidance.";
  } else if (/add.*farm|create.*farm|farm/.test(q)) {
    reply =
      "To add a farm: open Farms → Add Farm → enter the farm name, location (village/district), area in acres, and soil type. Then open the farm to add crops.";
  } else if (/recommend|which crop|crop.*grow|season|kharif|rabi|zaid/.test(q)) {
    reply =
      "Open Crop Recommendation, choose your state/district, soil type, season (Kharif, Rabi, or Zaid), and water availability. AgriSmart scores suitable crops and explains why each fits and its growing requirements.";
  } else if (/yield|harvest.*estimate|quintal/.test(q)) {
    reply =
      "Open Yield Prediction and enter your crop, acreage, soil type, irrigation, nutrient level, and weather outlook. AgriSmart computes an estimated yield range in quintals/acre and total quintals with transparent uncertainty.";
  } else if (/expense|cost|pdf|report/.test(q)) {
    reply =
      "Open Expenses → Add Expense to log seeds, fertilizers, labor, irrigation, or equipment. You can filter by farm and export a PDF report anytime.";
  } else if (/disease|leaf|plant health|screen/.test(q)) {
    reply =
      "Open Disease Detection, choose a farm, and upload a close-up leaf photo (JPEG/PNG/WebP up to 5MB). Unless an external vision model is configured on the server, AgriSmart uses a local colour-pattern screening heuristic — never a trained AI diagnosis. Confirm with an agronomist before spraying.";
  } else if (/fertili|npk|soil|ph/.test(q)) {
    reply =
      "Open Fertilizer and enter your soil type, N, P, K (kg/ha), and pH from your Soil Health Card. It provides rule-based guidance; confirm dosage with your local agriculture officer.";
  } else if (/mandi|market|price|onion|groundnut|cotton|cumin|wheat/.test(q)) {
    reply =
      "Open Market Prices to view clearly labeled DEMO / SIMULATED Gujarat & India APMC sample data, compare mandis, import verified AGMARKNET CSV files, and view 7/15/30-day statistical forecasts. Live official data.gov.in prices appear when DATA_GOV_IN_API_KEY is configured on the backend server.";
  } else if (/weather|rain|forecast|spray/.test(q)) {
    reply =
      "Open Weather and pick a Gujarat/India district, search a town, or use GPS. AgriSmart fetches the live 7-day Open-Meteo forecast with spraying-window and rainfall alerts.";
  } else if (/scheme|subsidy|pm-kisan|loan|pesticide|chemical|dose/.test(q)) {
    reply =
      "To avoid giving inaccurate information, I never invent government subsidy eligibility, live prices, or chemical pesticide prescriptions. Please consult your nearest Krishi Vigyan Kendra (KVK) or state agriculture department portal.";
  } else if (/demo|login|sign.?in|account|password/.test(q)) {
    reply =
      "In the public static demo, accounts are stored only in your browser's localStorage for testing. In full server mode, real Farmer and Admin accounts are secured via Clerk authentication and PostgreSQL.";
  }

  return {
    reply,
    language: "en",
    source: "local_rule_guide",
    disclaimer: "Built-in offline guide. It does not invent schemes, live prices, or chemical prescriptions.",
  };
}
