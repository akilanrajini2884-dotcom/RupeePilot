import React, { createContext, useContext, useState } from 'react';

const LANG_STORAGE_KEY = 'rupeepilot_language';

export const LANGUAGE_OPTIONS = [
  { code: 'en', label: 'English', native: 'English', speechLang: 'en-IN' },
  { code: 'ta', label: 'Tamil', native: 'தமிழ்', speechLang: 'ta-IN' },
  { code: 'tanglish', label: 'Tanglish', native: 'Tanglish', speechLang: 'en-IN' },
  { code: 'hi', label: 'Hindi', native: 'हिन्दी', speechLang: 'hi-IN' },
  { code: 'te', label: 'Telugu', native: 'తెలుగు', speechLang: 'te-IN' },
  { code: 'ml', label: 'Malayalam', native: 'മലയാളം', speechLang: 'ml-IN' },
  { code: 'kn', label: 'Kannada', native: 'ಕನ್ನಡ', speechLang: 'kn-IN' },
];

const TRANSLATIONS = {
  en: {
    nav_dashboard: 'Dashboard',
    nav_expenses: 'Expenses & UPI',
    nav_analytics: '12M Analytics',
    nav_savings: 'Life Savings',
    nav_autopay: 'Autopay',
    nav_simulator: 'What-If Simulator',
    nav_chat: 'Buddy AI',
    nav_community: 'Community',
    nav_rewards: 'Rewards & Blend',
    nav_profile: 'Profile',
    total_balance: 'Total Balance',
    add_income: 'Add Income',
    add_expense: 'Add Expense',
    ask_buddy: 'Ask Buddy',
    voice_log: 'Voice Log',
    scan_bill: 'Scan Bill',
    spending_trend: 'Spending Trend',
    income_vs_expense: 'Income vs Spending',
    max_spend: 'Max Spending Highlight',
    monthly_income: 'Monthly Income',
    monthly_spend: 'Monthly Spending',
    savings_rate: 'Savings %',
    spending_pct: 'Spending %',
    emi_label: 'Monthly EMI',
    logout: 'Log Out',
    search_placeholder: 'Search Swiggy, Rent, Vehicle, SIPs, or UPI...',
  },
  ta: {
    nav_dashboard: 'முகப்பு',
    nav_expenses: 'செலவுகள் & UPI',
    nav_analytics: '12 மாத ஆய்வு',
    nav_savings: 'சேமிப்பு இலக்குகள்',
    nav_autopay: 'ஆட்டோபே',
    nav_simulator: 'திட்ட சிமுலேட்டர்',
    nav_chat: 'Buddy AI',
    nav_community: 'சமூகம்',
    nav_rewards: 'புள்ளிகள் & இணைப்பு',
    nav_profile: 'சுயவிவரம்',
    total_balance: 'மொத்த இருப்பு',
    add_income: 'வருமானம் சேர்',
    add_expense: 'செலவு சேர்',
    ask_buddy: 'Buddy கேள்',
    voice_log: 'குரல் பதிவு',
    scan_bill: 'பில் ஸ்கேன்',
    spending_trend: 'செலவு போக்கு',
    income_vs_expense: 'வருமானம் vs செலவு',
    max_spend: 'அதிகபட்ச செலவு',
    monthly_income: 'மாத வருமானம்',
    monthly_spend: 'மாத செலவு',
    savings_rate: 'சேமிப்பு %',
    spending_pct: 'செலவு %',
    emi_label: 'மாத EMI',
    logout: 'வெளியேறு',
    search_placeholder: 'Swiggy, வாடகை, வாகனம், SIP தேடுங்கள்...',
  },
  tanglish: {
    nav_dashboard: 'Dashboard',
    nav_expenses: 'Selavugal & UPI',
    nav_analytics: '12M Analytics',
    nav_savings: 'Life Savings',
    nav_autopay: 'Autopay',
    nav_simulator: 'What-If Plan',
    nav_chat: 'Buddy AI',
    nav_community: 'Community',
    nav_rewards: 'Points & Blend',
    nav_profile: 'Profile',
    total_balance: 'Total Balance',
    add_income: 'Varavu Ser',
    add_expense: 'Selavu Ser',
    ask_buddy: 'Buddy Kelu',
    voice_log: 'Voice Log',
    scan_bill: 'Bill Scan',
    spending_trend: 'Selavu Trend',
    income_vs_expense: 'Varavu vs Selavu',
    max_spend: 'Max Selavu',
    monthly_income: 'Monthly Varavu',
    monthly_spend: 'Monthly Selavu',
    savings_rate: 'Samippu %',
    spending_pct: 'Selavu %',
    emi_label: 'Monthly EMI',
    logout: 'Log Out',
    search_placeholder: 'Swiggy, Rent, Vehicle, SIP thedu...',
  },
  hi: {
    nav_dashboard: 'डैशबोर्ड',
    nav_expenses: 'खर्च और UPI',
    nav_analytics: '12 माह विश्लेषण',
    nav_savings: 'जीवन बचत',
    nav_autopay: 'ऑटोपे',
    nav_simulator: 'सिम्युलेटर',
    nav_chat: 'Buddy AI',
    nav_community: 'समुदाय',
    nav_rewards: 'रिवार्ड्स & ब्लेंड',
    nav_profile: 'प्रोफ़ाइल',
    total_balance: 'कुल बैलेंस',
    add_income: 'आय जोड़ें',
    add_expense: 'खर्च जोड़ें',
    ask_buddy: 'Buddy से पूछें',
    voice_log: 'वॉइस लॉग',
    scan_bill: 'बिल स्कैन',
    spending_trend: 'खर्च ट्रेंड',
    income_vs_expense: 'आय बनाम खर्च',
    max_spend: 'अधिकतम खर्च',
    monthly_income: 'मासिक आय',
    monthly_spend: 'मासिक खर्च',
    savings_rate: 'बचत %',
    spending_pct: 'खर्च %',
    emi_label: 'मासिक EMI',
    logout: 'लॉग आउट',
    search_placeholder: 'Swiggy, किराया, वाहन, SIP खोजें...',
  },
  te: {
    nav_dashboard: 'డాష్‌బోర్డ్',
    nav_expenses: 'ఖర్చులు & UPI',
    nav_analytics: '12 నెలల విశ్లేషణ',
    nav_savings: 'పొదుపు లక్ష్యాలు',
    nav_autopay: 'ఆటోపే',
    nav_simulator: 'సిమ్యులేటర్',
    nav_chat: 'Buddy AI',
    nav_community: 'కమ్యూనిటీ',
    nav_rewards: 'పాయింట్లు & బ్లెండ్',
    nav_profile: 'ప్రొఫైల్',
    total_balance: 'మొత్తం బ్యాలెన్స్',
    add_income: 'ఆదాయం జోడించు',
    add_expense: 'ఖర్చు జోడించు',
    ask_buddy: 'Buddy ని అడగండి',
    voice_log: 'వాయిస్ లాగ్',
    scan_bill: 'బిల్ స్కాన్',
    spending_trend: 'ఖర్చు ట్రెండ్',
    income_vs_expense: 'ఆదాయం vs ఖర్చు',
    max_spend: 'గరిష్ట ఖర్చు',
    monthly_income: 'నెలవారీ ఆదాయం',
    monthly_spend: 'నెలవారీ ఖర్చు',
    savings_rate: 'పొదుపు %',
    spending_pct: 'ఖర్చు %',
    emi_label: 'నెలవారీ EMI',
    logout: 'లాగ్ అవుట్',
    search_placeholder: 'Swiggy, అద్దె, వాహనం, SIP వెతకండి...',
  },
  ml: {
    nav_dashboard: 'ഡാഷ്‌ബോർഡ്',
    nav_expenses: 'ചെലവുകൾ & UPI',
    nav_analytics: '12 മാസ അനലിറ്റിക്സ്',
    nav_savings: 'സേവിംഗ്സ്',
    nav_autopay: 'ഓട്ടോപേ',
    nav_simulator: 'സിമുലേറ്റർ',
    nav_chat: 'Buddy AI',
    nav_community: 'കമ്മ്യൂണിറ്റി',
    nav_rewards: 'റിവാർഡുകൾ',
    nav_profile: 'പ്രൊഫൈൽ',
    total_balance: 'ആകെ ബാലൻസ്',
    add_income: 'വരുമാനം ചേർക്കുക',
    add_expense: 'ചെലവ് ചേർക്കുക',
    ask_buddy: 'Buddy ചോദിക്കുക',
    voice_log: 'വോയ്‌സ് ലോഗ്',
    scan_bill: 'ബിൽ സ്കാൻ',
    spending_trend: 'ചെലവ് ട്രെൻഡ്',
    income_vs_expense: 'വരുമാനം vs ചെലവ്',
    max_spend: 'കൂടിയ ചെലവ്',
    monthly_income: 'മാസ വരുമാനം',
    monthly_spend: 'മാസ ചെലവ്',
    savings_rate: 'സേവിംഗ്സ് %',
    spending_pct: 'ചെലവ് %',
    emi_label: 'മാസ EMI',
    logout: 'ലോഗ് ഔട്ട്',
    search_placeholder: 'Swiggy, വാടക, വാഹനം, SIP തിരയുക...',
  },
};

const LanguageContext = createContext(null);

export function LanguageProvider({ children }) {
  const [language, setLanguageState] = useState(() => {
    try {
      return localStorage.getItem(LANG_STORAGE_KEY) || 'en';
    } catch {
      return 'en';
    }
  });

  const setLanguage = (code) => {
    const clean = String(code || 'en').trim() || 'en';
    setLanguageState(clean);
    try {
      localStorage.setItem(LANG_STORAGE_KEY, clean);
    } catch {
      // ignore
    }
  };

  const t = (key, fallback) => {
    const dict = TRANSLATIONS[language] || TRANSLATIONS.en;
    return dict[key] || TRANSLATIONS.en[key] || fallback || key;
  };

  const speechLang =
    LANGUAGE_OPTIONS.find((l) => l.code === language)?.speechLang || 'en-IN';

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t, speechLang }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  return useContext(LanguageContext);
}
