import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useState } from 'react';

export interface LanguageOption {
  code: string;
  label: string;
  nativeLabel: string;
  dir?: 'ltr' | 'rtl';
}

export const LANGUAGE_OPTIONS: LanguageOption[] = [
  { code: 'en', label: 'English', nativeLabel: 'English' },
  { code: 'bn', label: 'Bengali', nativeLabel: 'বাংলা' },
  { code: 'hi', label: 'Hindi', nativeLabel: 'हिन्दी' },
  { code: 'ta', label: 'Tamil', nativeLabel: 'தமிழ்' },
  { code: 'te', label: 'Telugu', nativeLabel: 'తెలుగు' },
  { code: 'mr', label: 'Marathi', nativeLabel: 'मराठी' },
  { code: 'gu', label: 'Gujarati', nativeLabel: 'ગુજરાતી' },
  { code: 'kn', label: 'Kannada', nativeLabel: 'ಕನ್ನಡ' },
  { code: 'ml', label: 'Malayalam', nativeLabel: 'മലയാളം' },
  { code: 'pa', label: 'Punjabi', nativeLabel: 'ਪੰਜਾਬੀ' },
  { code: 'or', label: 'Odia', nativeLabel: 'ଓଡ଼ିଆ' },
  { code: 'as', label: 'Assamese', nativeLabel: 'অসমীয়া' },
  { code: 'ur', label: 'Urdu', nativeLabel: 'اردو', dir: 'rtl' },
  { code: 'ne', label: 'Nepali', nativeLabel: 'नेपाली' },
  { code: 'es', label: 'Spanish', nativeLabel: 'Español' },
  { code: 'fr', label: 'French', nativeLabel: 'Français' },
  { code: 'de', label: 'German', nativeLabel: 'Deutsch' },
  { code: 'pt', label: 'Portuguese', nativeLabel: 'Português' },
  { code: 'ar', label: 'Arabic', nativeLabel: 'العربية', dir: 'rtl' },
  { code: 'zh', label: 'Chinese', nativeLabel: '中文' },
  { code: 'ja', label: 'Japanese', nativeLabel: '日本語' },
  { code: 'ko', label: 'Korean', nativeLabel: '한국어' },
  { code: 'ru', label: 'Russian', nativeLabel: 'Русский' },
  { code: 'id', label: 'Indonesian', nativeLabel: 'Bahasa Indonesia' },
  { code: 'vi', label: 'Vietnamese', nativeLabel: 'Tiếng Việt' },
  { code: 'tr', label: 'Turkish', nativeLabel: 'Türkçe' },
];

export const EN_MESSAGES = {
  navPrices: 'Prices',
  navPredictions: 'Predictions',
  navReports: 'Reports',
  navSources: 'Sources',
  reportPrice: 'Report Price',
  language: 'Language',
  translating: 'Translating...',
  viewingFree: 'Viewing prices requires no registration',
  register: 'Register',
  registeredAs: 'Registered as',
  farmer: 'Farmer',
  customer: 'Customer',
  switchMarket: 'Switch market area',
  marketPricesSuffix: 'Market Prices',
  heroSubtitle:
    'Compare current farm-gate, wholesale, and consumer prices grounded in local reports and mandi benchmarks.',
  runForecast: 'Run Price Forecast',
  trackedCommodities: 'Tracked Commodities',
  acrossCategories: 'Across 6 categories',
  weeklyDirection: '7-Day Market Direction',
  weeklyMovement: 'Weekly retail movement',
  avgGap: 'Avg Farm-to-Retail Gap',
  transportMargin: 'Transport & retail margin',
  crowdReportsLinked: 'Crowd Reports Linked',
  contributeRate: "Contribute today's rate",
  searchPlaceholder: 'Search item, e.g. Potato, Aloo, Rice, Chili...',
  filterAll: 'All',
  trendRising: 'Rising',
  trendFalling: 'Falling',
  trendStable: 'Stable',
  colCommodity: 'Commodity',
  colRetail: 'Retail',
  colWholesale: 'Wholesale',
  colFarmGate: 'Farm-gate',
  colTrend: '7-Day Trend',
  colGap: 'Gap',
  colReports: 'Reports',
  colAction: 'Action',
  actionForecast: 'Forecast',
  noMatchingItems: 'No matching commodities',
  resetFilters: 'Reset filters',
  spreadChartTitle: 'Farm-to-Retail Price Gap',
  spreadChartSubtitle:
    'Side-by-side comparison of farmer realization, wholesale mandi rate, and consumer retail price (₹ per unit).',
  predTitle: 'Price Trend Predictions',
  predSubtitle:
    'Select a market area and agricultural item to forecast whether local prices are likely to move up, fall down, or stay steady over the coming days.',
  predSingleTab: 'Single Item Forecast',
  predRegionalTab: 'Regional Market Scan',
  generateForecast: 'Generate Forecast',
  analyzing: 'Analyzing...',
  savedForecasts: 'Saved Forecasts',
  reportsTitle: 'Crowdsourced Price Reports',
  reportsSubtitle:
    "Every submitted farm sale and retail purchase feeds directly into Pricexact's live prices and regional forecasts.",
  submitReport: 'Submit Report',
  allReports: 'All Reports',
  farmerSold: 'Farmer Sold',
  consumerBought: 'Consumer Bought',
  sourcesTitle: 'External Market Sources',
  fetchMarketBrief: 'Fetch Live Market Brief',
  regionalIndexTitle: 'Regional Market Area Index',
  registerTitle: 'Register to Submit Prices',
  registerSubtitle:
    'Browsing prices is always open. Registration keeps submitted farmer and customer rates authentic and limits duplicate entries.',
  farmerRoleTitle: 'Farmer (Rural only)',
  farmerRoleDesc: 'Register with your mobile number and verified rural/agricultural location only.',
  customerRoleTitle: 'Customer / Consumer',
  customerRoleDesc: 'Register with your unique mobile number only.',
  fullNameLabel: 'Full name',
  mobileLabel: 'Mobile number',
  locationLabel: 'Village / Block / Rural Location',
  locationHint: 'Urban metro addresses are restricted for farmer accounts.',
  completeRegistration: 'Complete Registration',
  registerTab: 'Register',
  loginTab: 'Log in',
  loginButton: 'Log in with Mobile',
  accountNotFoundError: 'No account found for this mobile number. Switch to Register to create one.',
  dailyLimitTitle: 'Daily submission limit reached',
  dailyLimitDesc:
    'You already submitted a price for this commodity at this market today. Only one entry per market and item is allowed per day.',
  editTodaysReport: "Edit Today's Report",
  duplicateMobileError: 'This mobile number is already registered with another account.',
  urbanRejectedTitle: 'Urban area restricted for farmers',
  switchToCustomer: 'Register as Customer instead',
  signInGoogleFirst: 'Enter your registered mobile number to log in',
  signOut: 'Log out',
  cancel: 'Cancel',
  saveChanges: 'Save Changes',
  publishReport: 'Publish Report',
  pricePerUnit: 'Price per unit (₹)',
  quantity: 'Quantity',
  lotQuality: 'Lot quality',
  marketNote: 'Market note (optional)',
  footerTagline: 'Agricultural market prices & local forecasts',
  catAll: 'All',
  catVegetables: 'Vegetables',
  catGrains: 'Grains & Rice',
  catPulses: 'Pulses',
  catSpices: 'Spices & Aromatics',
  catFruits: 'Fruits',
  catOilseeds: 'Oilseeds & Oils',
  customLanguagePlaceholder: 'Type any language (e.g. Swahili, Thai)...',
  applyLanguage: 'Translate',
};

export type MessageKey = keyof typeof EN_MESSAGES;
export type MessageDict = Record<MessageKey, string>;

const BN_MESSAGES: MessageDict = {
  navPrices: 'বাজারদর',
  navPredictions: 'পূর্বাভাস',
  navReports: 'রিপোর্ট',
  navSources: 'উৎস',
  reportPrice: 'দাম জমা দিন',
  language: 'ভাষা',
  translating: 'অনুবাদ হচ্ছে...',
  viewingFree: 'দাম দেখতে কোনো নিবন্ধন লাগে না',
  register: 'নিবন্ধন',
  registeredAs: 'নিবন্ধিত:',
  farmer: 'কৃষক',
  customer: 'ক্রেতা',
  switchMarket: 'বাজার এলাকা পরিবর্তন করুন',
  marketPricesSuffix: 'বাজার দর',
  heroSubtitle: 'স্থানীয় রিপোর্ট এবং মান্ডি তথ্যের ভিত্তিতে খামার, পাইকারি ও খুচরা দামের তুলনা করুন।',
  runForecast: 'দামের পূর্বাভাস দেখুন',
  trackedCommodities: 'মোট পণ্য',
  acrossCategories: '৬টি বিভাগে',
  weeklyDirection: '৭ দিনের প্রবণতা',
  weeklyMovement: 'সাপ্তাহিক খুচরা পরিবর্তন',
  avgGap: 'গড় খামার-খুচরা পার্থক্য',
  transportMargin: 'পরিবহন ও খুচরা মার্জিন',
  crowdReportsLinked: 'যুক্ত স্থানীয় রিপোর্ট',
  contributeRate: 'আজকের দাম জানান',
  searchPlaceholder: 'পণ্য খুঁজুন, যেমন আলু, চাল, লঙ্কা, পেঁয়াজ...',
  filterAll: 'সব',
  trendRising: 'বাড়ছে',
  trendFalling: 'কমছে',
  trendStable: 'স্থিতিশীল',
  colCommodity: 'পণ্য',
  colRetail: 'খুচরা',
  colWholesale: 'পাইকারি',
  colFarmGate: 'খামার দাম',
  colTrend: '৭ দিনের গতি',
  colGap: 'পার্থক্য',
  colReports: 'রিপোর্ট',
  colAction: 'কাজ',
  actionForecast: 'পূর্বাভাস',
  noMatchingItems: 'কোনো পণ্য পাওয়া যায়নি',
  resetFilters: 'ফিল্টার রিসেট করুন',
  spreadChartTitle: 'খামার থেকে খুচরা দামের পার্থক্য',
  spreadChartSubtitle: 'কৃষকের বিক্রয়মূল্য, পাইকারি মান্ডি দর ও ক্রেতার খুচরা দামের তুলনা (₹ প্রতি একক)।',
  predTitle: 'দামের প্রবণতা পূর্বাভাস',
  predSubtitle: 'নির্দিষ্ট বাজার ও পণ্যের দাম আগামী দিনে বাড়বে, কমবে না স্থিতিশীল থাকবে তা জানুন।',
  predSingleTab: 'একক পণ্যের পূর্বাভাস',
  predRegionalTab: 'এলাকাভিত্তিক বাজার স্ক্যান',
  generateForecast: 'পূর্বাভাস তৈরি করুন',
  analyzing: 'বিশ্লেষণ হচ্ছে...',
  savedForecasts: 'সংরক্ষিত পূর্বাভাস',
  reportsTitle: 'কৃষক ও ক্রেতার বাজার রিপোর্ট',
  reportsSubtitle: 'প্রতিটি বিক্রয় ও ক্রয় তথ্য সরাসরি বর্তমান বাজারদর ও পূর্বাভাসে যুক্ত হয়।',
  submitReport: 'রিপোর্ট জমা দিন',
  allReports: 'সব রিপোর্ট',
  farmerSold: 'কৃষক বিক্রি',
  consumerBought: 'ক্রেতা কেনা',
  sourcesTitle: 'বাহ্যিক বাজার উৎস',
  fetchMarketBrief: 'লাইভ বাজার তথ্য আনুন',
  regionalIndexTitle: 'আঞ্চলিক বাজার সূচক',
  registerTitle: 'দাম জমা দিতে নিবন্ধন করুন',
  registerSubtitle: 'দাম দেখা সবার জন্য উন্মুক্ত। সঠিক তথ্য নিশ্চিত করতে ও ভুয়া এন্ট্রি রোধে নিবন্ধন প্রয়োজন।',
  farmerRoleTitle: 'কৃষক (শুধুমাত্র গ্রামীণ এলাকা)',
  farmerRoleDesc: 'শুধুমাত্র মোবাইল নম্বর এবং যাচাইকৃত গ্রামীণ/কৃষি এলাকা দিয়ে নিবন্ধন করুন।',
  customerRoleTitle: 'ক্রেতা / ভোক্তা',
  customerRoleDesc: 'শুধুমাত্র আপনার মোবাইল নম্বর দিয়ে নিবন্ধন করুন।',
  fullNameLabel: 'পূর্ণ নাম',
  mobileLabel: 'মোবাইল নম্বর',
  locationLabel: 'গ্রাম / ব্লক / গ্রামীণ এলাকা',
  locationHint: 'শহরের ঠিকানায় কৃষক নিবন্ধন অনুমোদিত নয়।',
  completeRegistration: 'নিবন্ধন সম্পন্ন করুন',
  registerTab: 'নিবন্ধন',
  loginTab: 'লগ ইন',
  loginButton: 'মোবাইল দিয়ে লগ ইন করুন',
  accountNotFoundError: 'এই মোবাইল নম্বরে কোনো অ্যাকাউন্ট পাওয়া যায়নি। অনুগ্রহ করে নিবন্ধন করুন।',
  dailyLimitTitle: 'আজকের সীমা পূর্ণ হয়েছে',
  dailyLimitDesc: 'এই বাজার ও পণ্যের জন্য আপনি আজকে আগেই দাম জমা দিয়েছেন। দিনে একবারই জমা দেওয়া যাবে।',
  editTodaysReport: 'আজকের রিপোর্ট সম্পাদনা করুন',
  duplicateMobileError: 'এই মোবাইল নম্বরটি ইতিমধ্যেই অন্য অ্যাকাউন্টে নিবন্ধিত।',
  urbanRejectedTitle: 'কৃষকের জন্য শহুরে এলাকা নিষিদ্ধ',
  switchToCustomer: 'পরিবর্তে ক্রেতা হিসেবে নিবন্ধন করুন',
  signInGoogleFirst: 'লগ ইন করতে আপনার নিবন্ধিত মোবাইল নম্বর দিন',
  signOut: 'লগ আউট',
  cancel: 'বাতিল',
  saveChanges: 'পরিবর্তন সংরক্ষণ',
  publishReport: 'রিপোর্ট প্রকাশ করুন',
  pricePerUnit: 'প্রতি এককের দাম (₹)',
  quantity: 'পরিমাণ',
  lotQuality: 'গুণমান',
  marketNote: 'মন্তব্য (ঐচ্ছিক)',
  footerTagline: 'কৃষি বাজারদর ও স্থানীয় পূর্বাভাস',
  catAll: 'সব',
  catVegetables: 'সবজি',
  catGrains: 'শস্য ও চাল',
  catPulses: 'ডাল',
  catSpices: 'মসলা',
  catFruits: 'ফল',
  catOilseeds: 'তেলবীজ ও তেল',
  customLanguagePlaceholder: 'যেকোনো ভাষা লিখুন...',
  applyLanguage: 'অনুবাদ',
};

const HI_MESSAGES: MessageDict = {
  navPrices: 'भाव',
  navPredictions: 'पूर्वानुमान',
  navReports: 'रिपोर्ट',
  navSources: 'स्रोत',
  reportPrice: 'भाव दर्ज करें',
  language: 'भाषा',
  translating: 'अनुवाद हो रहा है...',
  viewingFree: 'भाव देखने के लिए पंजीकरण आवश्यक नहीं',
  register: 'पंजीकरण',
  registeredAs: 'पंजीकृत:',
  farmer: 'किसान',
  customer: 'ग्राहक',
  switchMarket: 'मंडी क्षेत्र बदलें',
  marketPricesSuffix: 'बाज़ार भाव',
  heroSubtitle: 'स्थानीय रिपोर्ट और मंडी मानकों के आधार पर खेत, थोक और खुदरा भावों की तुलना करें।',
  runForecast: 'भाव पूर्वानुमान देखें',
  trackedCommodities: 'कुल वस्तुएं',
  acrossCategories: '6 श्रेणियों में',
  weeklyDirection: '7-दिन की दिशा',
  weeklyMovement: 'साप्ताहिक खुदरा बदलाव',
  avgGap: 'औसत खेत-खुदरा अंतर',
  transportMargin: 'परिवहन व खुदरा मार्जिन',
  crowdReportsLinked: 'जुड़ी स्थानीय रिपोर्ट',
  contributeRate: 'आज का भाव जोड़ें',
  searchPlaceholder: 'वस्तु खोजें, जैसे आलू, चावल, मिर्च, प्याज़...',
  filterAll: 'सभी',
  trendRising: 'बढ़ रहा',
  trendFalling: 'गिर रहा',
  trendStable: 'स्थिर',
  colCommodity: 'वस्तु',
  colRetail: 'खुदरा',
  colWholesale: 'थोक',
  colFarmGate: 'खेत भाव',
  colTrend: '7-दिन रुझान',
  colGap: 'अंतर',
  colReports: 'रिपोर्ट',
  colAction: 'कार्य',
  actionForecast: 'अनुमान',
  noMatchingItems: 'कोई वस्तु नहीं मिली',
  resetFilters: 'फ़िल्टर रीसेट करें',
  spreadChartTitle: 'खेत से खुदरा मूल्य अंतर',
  spreadChartSubtitle: 'किसान प्राप्ति, थोक मंडी भाव और खुदरा मूल्य की तुलना (₹ प्रति इकाई)।',
  predTitle: 'मूल्य रुझान पूर्वानुमान',
  predSubtitle: 'किसी मंडी और वस्तु का भाव अगले दिनों में बढ़ेगा, घटेगा या स्थिर रहेगा इसका अनुमान देखें।',
  predSingleTab: 'एकल वस्तु अनुमान',
  predRegionalTab: 'क्षेत्रीय बाज़ार स्कैन',
  generateForecast: 'पूर्वानुमान बनाएं',
  analyzing: 'विश्लेषण जारी...',
  savedForecasts: 'सहेजे गए अनुमान',
  reportsTitle: 'किसान व ग्राहक भाव रिपोर्ट',
  reportsSubtitle: 'हर दर्ज बिक्री और खरीद सीधे ताज़ा भाव और पूर्वानुमान को बेहतर बनाती है।',
  submitReport: 'रिपोर्ट दर्ज करें',
  allReports: 'सभी रिपोर्ट',
  farmerSold: 'किसान बिक्री',
  consumerBought: 'ग्राहक खरीद',
  sourcesTitle: 'बाहरी बाज़ार स्रोत',
  fetchMarketBrief: 'ताज़ा मंडी जानकारी लाएं',
  regionalIndexTitle: 'क्षेत्रीय बाज़ार सूचकांक',
  registerTitle: 'भाव दर्ज करने के लिए पंजीकरण करें',
  registerSubtitle: 'भाव देखना सबके लिए खुला है। विश्वसनीयता के लिए भाव दर्ज करने से पहले पंजीकरण आवश्यक है।',
  farmerRoleTitle: 'किसान (केवल ग्रामीण क्षेत्र)',
  farmerRoleDesc: 'केवल अपने मोबाइल नंबर और सत्यापित ग्रामीण/कृषि स्थान से पंजीकरण करें।',
  customerRoleTitle: 'ग्राहक / उपभोक्ता',
  customerRoleDesc: 'केवल अपने अद्वितीय मोबाइल नंबर से पंजीकरण करें।',
  fullNameLabel: 'पूरा नाम',
  mobileLabel: 'मोबाइल नंबर',
  locationLabel: 'गाँव / ब्लॉक / ग्रामीण क्षेत्र',
  locationHint: 'शहरी पते पर किसान पंजीकरण की अनुमति नहीं है।',
  completeRegistration: 'पंजीकरण पूरा करें',
  registerTab: 'पंजीकरण',
  loginTab: 'लॉग इन',
  loginButton: 'मोबाइल से लॉग इन करें',
  accountNotFoundError: 'इस मोबाइल नंबर से कोई खाता नहीं मिला। कृपया पंजीकरण करें।',
  dailyLimitTitle: 'आज की सीमा पूरी हुई',
  dailyLimitDesc: 'इस बाज़ार और वस्तु के लिए आप आज पहले ही भाव दर्ज कर चुके हैं। दिन में एक बार ही अनुमति है।',
  editTodaysReport: 'आज की रिपोर्ट संपादित करें',
  duplicateMobileError: 'यह मोबाइल नंबर पहले से किसी अन्य खाते में पंजीकृत है।',
  urbanRejectedTitle: 'किसान पंजीकरण के लिए शहरी क्षेत्र वर्जित',
  switchToCustomer: 'ग्राहक के रूप में पंजीकरण करें',
  signInGoogleFirst: 'लॉग इन करने के लिए अपना पंजीकृत मोबाइल नंबर दर्ज करें',
  signOut: 'लॉग आउट',
  cancel: 'रद्द करें',
  saveChanges: 'बदलाव सहेजें',
  publishReport: 'रिपोर्ट प्रकाशित करें',
  pricePerUnit: 'प्रति इकाई मूल्य (₹)',
  quantity: 'मात्रा',
  lotQuality: 'गुणवत्ता',
  marketNote: 'टिप्पणी (वैकल्पिक)',
  footerTagline: 'कृषि बाज़ार भाव व स्थानीय पूर्वानुमान',
  catAll: 'सभी',
  catVegetables: 'सब्ज़ियां',
  catGrains: 'अनाज व चावल',
  catPulses: 'दालें',
  catSpices: 'मसाले',
  catFruits: 'फल',
  catOilseeds: 'तिलहन व तेल',
  customLanguagePlaceholder: 'कोई भी भाषा लिखें...',
  applyLanguage: 'अनुवाद',
};

const BUILTIN_DICTS: Record<string, MessageDict> = {
  en: EN_MESSAGES,
  bn: BN_MESSAGES,
  hi: HI_MESSAGES,
};

const STORAGE_LANG_KEY = 'pricexact_lang_v1';
const STORAGE_CACHE_PREFIX = 'pricexact_i18n_v1_';

interface I18nContextValue {
  language: string;
  languageName: string;
  isTranslating: boolean;
  translateError: string;
  t: (key: MessageKey) => string;
  tCategory: (category: string) => string;
  changeLanguage: (code: string, customName?: string) => Promise<void>;
}

const I18nContext = createContext<I18nContextValue | null>(null);

export function I18nProvider({ children }: { children: ReactNode }) {
  const [language, setLanguage] = useState<string>(() => {
    try {
      return localStorage.getItem(STORAGE_LANG_KEY) || 'en';
    } catch {
      return 'en';
    }
  });
  const [languageName, setLanguageName] = useState<string>(() => {
    const saved = (() => {
      try {
        return localStorage.getItem(STORAGE_LANG_KEY) || 'en';
      } catch {
        return 'en';
      }
    })();
    return LANGUAGE_OPTIONS.find((l) => l.code === saved)?.label || saved;
  });
  const [dict, setDict] = useState<MessageDict>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_LANG_KEY) || 'en';
      if (BUILTIN_DICTS[saved]) return BUILTIN_DICTS[saved];
      const cached = localStorage.getItem(`${STORAGE_CACHE_PREFIX}${saved}`);
      if (cached) return { ...EN_MESSAGES, ...JSON.parse(cached) };
    } catch {
      // fallback to English
    }
    return EN_MESSAGES;
  });
  const [isTranslating, setIsTranslating] = useState(false);
  const [translateError, setTranslateError] = useState('');

  useEffect(() => {
    const opt = LANGUAGE_OPTIONS.find((l) => l.code === language);
    document.documentElement.lang = language;
    document.documentElement.dir = opt?.dir || 'ltr';
  }, [language]);

  const changeLanguage = useCallback(async (rawCode: string, customName?: string) => {
    const code = rawCode.trim().toLowerCase() || 'en';
    const known = LANGUAGE_OPTIONS.find((l) => l.code === code);
    const resolvedName = customName?.trim() || known?.label || rawCode.trim();
    setTranslateError('');

    if (BUILTIN_DICTS[code]) {
      setLanguage(code);
      setLanguageName(resolvedName);
      setDict(BUILTIN_DICTS[code]);
      try {
        localStorage.setItem(STORAGE_LANG_KEY, code);
      } catch {
        // ignore storage errors
      }
      return;
    }

    // Check cache first
    try {
      const cached = localStorage.getItem(`${STORAGE_CACHE_PREFIX}${code}`);
      if (cached) {
        setLanguage(code);
        setLanguageName(resolvedName);
        setDict({ ...EN_MESSAGES, ...JSON.parse(cached) });
        localStorage.setItem(STORAGE_LANG_KEY, code);
        return;
      }
    } catch {
      // proceed to fetch
    }

    setIsTranslating(true);
    try {
      const resp = await fetch('/api/translate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          targetLanguage: code,
          languageName: resolvedName,
          entries: EN_MESSAGES,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        throw new Error(data?.error || 'Translation failed.');
      }
      const merged: MessageDict = { ...EN_MESSAGES, ...(data.translated || {}) };
      setLanguage(code);
      setLanguageName(resolvedName);
      setDict(merged);
      try {
        localStorage.setItem(STORAGE_LANG_KEY, code);
        localStorage.setItem(`${STORAGE_CACHE_PREFIX}${code}`, JSON.stringify(data.translated || {}));
      } catch {
        // ignore storage quota errors
      }
    } catch (err) {
      setTranslateError(err instanceof Error ? err.message : 'Unable to translate right now.');
    } finally {
      setIsTranslating(false);
    }
  }, []);

  const t = useCallback((key: MessageKey) => dict[key] || EN_MESSAGES[key], [dict]);

  const tCategory = useCallback(
    (category: string) => {
      switch (category) {
        case 'All':
          return t('catAll');
        case 'Vegetables':
          return t('catVegetables');
        case 'Grains & Rice':
          return t('catGrains');
        case 'Pulses':
          return t('catPulses');
        case 'Spices & Aromatics':
          return t('catSpices');
        case 'Fruits':
          return t('catFruits');
        case 'Oilseeds & Oils':
          return t('catOilseeds');
        default:
          return category;
      }
    },
    [t],
  );

  const value = useMemo(
    () => ({
      language,
      languageName,
      isTranslating,
      translateError,
      t,
      tCategory,
      changeLanguage,
    }),
    [language, languageName, isTranslating, translateError, t, tCategory, changeLanguage],
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error('useI18n must be used inside I18nProvider');
  return ctx;
}
