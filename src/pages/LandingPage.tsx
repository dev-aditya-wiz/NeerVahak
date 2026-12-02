/**
 * NeerVahak - Modern Landing Page
 * Inspired by Saildrone, OpenTyphoon, Windy.com, Global Fishing Watch
 * Visual-first, voice-first fisherman flow with high-contrast sunlight mode
 */

import { lazy, Suspense, useState, useEffect, type ReactNode } from 'react';
import { motion } from 'framer-motion';
import {
  Shield, Waves, Globe, Zap, Users, Award, Ship,
  TrendingUp, Anchor, Fish, Sun, Moon,
  BarChart3, Target, Compass, Home,
  CheckCircle, XCircle, AlertTriangle, Info,
  Volume2, MapPin, BookOpen, HelpCircle, History as HistoryIcon,
  Settings, Waves as WavesIcon, ChevronDown, Menu
} from 'lucide-react';
import { LanguageSelector } from '../components/LanguageSelector';
import { speakWithFallback, type LangCode } from '../utils/voice';
import { AnimatedBackground } from '../components/ui/AnimatedBackground';
import { FeatureCard, HeroStatCard, MissionMetrics, StatusIndicator, Badge, AlertBanner, ExpandableCard } from '../components/ui/FeatureCard';
import { WaveHeightChart, SwellDirectionChart, WaveStatCard } from '../components/ui/WaveChart';
import { SmoothScrollProvider } from '../components/ui/SmoothScroll';
import { WaterButton, WaveDivider, WaveAccent } from '../components';

const LazyOceanScene = lazy(() =>
  import('../components/OceanScene').then((m) => ({ default: m.OceanScene }))
);

interface LandingPageProps {
  currentLanguage: string;
  onLanguageChange?: (lang: string) => void;
  onSelectBoat?: () => void;
  onOpenDemo?: () => void;
  onOpenStudio?: () => void;
  onOpenAbout?: () => void;
  onOpenGallery?: () => void;
  onOpenFAQ?: () => void;
  onOpenHistory?: () => void;
  onOpenRegionGuide?: () => void;
  onOpenContact?: () => void;
}

const t = (key: string, lang: string): string => {
  const translations: Record<string, Record<string, string>> = {
    en: {
      getStarted: 'Get Started',
      gallery: 'Boat Gallery',
      demo: 'Demo',
      about: 'About',
      faq: 'FAQ',
      history: 'History',
      regionGuide: 'Regional Guide',
      safety: 'Pre-Departure Boat Stability Check',
      description: 'Place phone on boat deck and check stability in seconds',
      selectBoat: 'Select Your Vessel',
      mission: 'Mission',
      stats: 'Impact',
      features: 'Features',
      waves: 'Wave Intelligence',
      engineerMode: 'Engineer / Judge Mode',
      sunlight: 'Sunlight Mode',
      listen: 'Listen',
      voice: 'Voice Alerts',
      offline: 'Works Offline',
      safetyFirst: 'Safety First',
      smartTech: 'Smart Technology',
      globalReach: 'Global Reach',
      realtime: 'Real-time Data',
      coastal: 'Coastal Communities',
      protect: 'Protect Lives',
    },
    hi: {
      getStarted: 'शुरू करें',
      gallery: 'नौका गैलरी',
      demo: 'डेमो',
      about: 'के बारे में',
      faq: 'प्रश्न उत्तर',
      history: 'इतिहास',
      regionGuide: 'क्षेत्रीय मार्गदर्शन',
      safety: 'यात्रा से पहले जहाज स्थिरता जाँच',
      description: 'कैंपी डेक पर रखकर सेकंड में स्थिरता जाँचें',
      selectBoat: 'आपकी नौका चुनें',
      mission: 'मिशन',
      stats: 'प्रभाव',
      features: 'विशेषताएं',
      waves: 'लहर बुद्धिमत्ता',
      engineerMode: 'इंजीनियर / जज मोड',
      sunlight: 'धूप मोड',
      listen: 'सुनें',
      voice: 'आवाज चेतावनी',
      offline: 'ऑफलाइन काम करता है',
      safetyFirst: 'सुरक्षा पहले',
      smartTech: 'स्मार्ट तकनीक',
      globalReach: 'वैश्विक पहुंच',
      realtime: 'रियल-टाइम डेटा',
      coastal: 'तटीय समुदाय',
      protect: 'जीवन बचाएं',
    },
    ta: {
      getStarted: 'தொடங்குங்கள்',
      gallery: 'கப்பல் அலங்காரம்',
      demo: 'டெமோ',
      about: 'வழிமுறை',
      faq: 'வினோத்திரி',
      history: 'வரலாறு',
      regionGuide: 'பிரதேச வழிமுறை',
      safety: 'முன்னூட்டப்பட்ட பயண நிலைத்தன்மை சரிபார்ப்பு',
      description: 'போட்டு டெக்கில் வைத்து செக்கிங்கில் நிலைத்தன்மை',
      selectBoat: 'உங்கள் கப்பலை தேர்ந்தெடுக்கவும்',
      mission: 'மிஷன்',
      stats: 'தாக்கம்',
      features: 'அம்சங்கள்',
      waves: 'அலைகள் ஞானம்',
      engineerMode: 'எஞ்சீனியர் / ஜட்ஜ் மோட்',
      sunlight: 'சூரிய ஒளி பயன்முறை',
      listen: 'கேளுங்கள்',
      voice: 'குரல் எச்சரிக்கைகள்',
      offline: 'ஆஃப்லைன் வேலை செய்கிறது',
      safetyFirst: 'பாதுகாப்பு முதலில்',
      smartTech: 'ஸ்மார்ட் தொழில்நுட்பம்',
      globalReach: 'உலகளாவிய அணுகல்',
      realtime: 'நேரடி தரவு',
      coastal: 'கடற்கரை சமூகங்கள்',
      protect: 'உழவřel்களை பாதுகாக்கவும்',
    },
    ml: {
      getStarted: 'ആരംഭിക്കുക',
      gallery: 'പുതിവരെ',
      demo: 'ഡയം',
      about: 'കൂടിയത്',
      faq: 'അക്കത്ത്',
      history: 'ഇതിഹാസം',
      regionGuide: 'പ്രദേശ മാർഗ്ഗനിർദ്ദാനം',
      safety: 'പൂര്വ-പ്രസ്ഥ ജലകമ്പം നിലയിക്കുക',
      description: 'ബോട്ടിന് ഡെക്കിൽ വെച്ച് സെക്കൻഡിൽ സ്ഥിരത ചെക്കുക',
      selectBoat: 'നിങ്ങളുടെ ജലകം തിരഞ്ഞെടുക്കുക',
      mission: 'മിഷൻ',
      stats: 'അसर',
      features: 'വിശേഷതകൾ',
      waves: 'തരംഗ ബുദ്ധിമുട്ട്',
      engineerMode: 'എഞ്ചിനീയർ / ജഡ്ജ് മോഡ്',
      sunlight: 'സൂര്യപ്രകാശ മോഡ്',
      listen: 'കേൾക്കുക',
      voice: 'വോയ്സ് അലേർട്ടുകൾ',
      offline: 'ഓഫ്ലൈൻ പ്രവർത്തിക്കുന്നു',
      safetyFirst: 'സുരക്ഷ ആദ്യം',
      smartTech: 'സ്മാർട്ട് സാങ്കേതികവിദ്യ',
      globalReach: 'ഗ്ലോബൽ റീച്ച്',
      realtime: 'റിയൽ-ടൈം ഡാറ്റ',
      coastal: 'കടൽ തീരം സമൂഹങ്ങൾ',
      protect: 'ജീവൻ സംരക്ഷിക്കുക',
    },
    gu: {
      getStarted: 'શરૂ કરો',
      gallery: 'ગેલેરી',
      demo: 'ડેમો',
      about: 'શું વિશે',
      faq: 'પ્રશ્નોત્તરણ',
      history: 'ઇતિહાસ',
      regionGuide: 'પ્રદેશ માર્ગદર્શન',
      safety: 'પૂર્વ-પ્રસ્થ જહાજ સ્થિરતા જાઁચ',
      description: 'કેને રાખીને સેકંડમાં સ્થિરતા જાઁચો',
      selectBoat: 'તમારા નૌકા પસંદ કરો',
      mission: 'મિશન',
      stats: 'અસર',
      features: 'વિશેષતાઓ',
      waves: 'તરંગ બુદ્ધિ',
      engineerMode: 'ઇંજિનિયર / જજ મોડ',
      sunlight: 'સૂર્યપ્રકાશ મોડ',
      listen: 'સાંભળો',
      voice: 'વૉયસ ચેતવણીઓ',
      offline: 'ઓફલાઇન કામ કરે છે',
      safetyFirst: 'સુરક્ષા પહેલા',
      smartTech: 'સ્માર્ટ ટેકનોલોજી',
      globalReach: 'વૈશ્વિક પહોંચ',
      realtime: 'રియલ-ટાઈમ ડેટા',
      coastal: 'કિનਾਰા સમાજો',
      protect: 'જીવન બચાવો',
    },
    bn: {
      getStarted: 'শুরু করুন',
      gallery: 'গ্যালারি',
      demo: 'ডেমো',
      about: 'এখানে কি',
      faq: 'প্রশ্ন উত্তর',
      history: 'ইতিহাস',
      regionGuide: 'অঞ্চল গাইড',
      safety: 'পূর্ব-প্রস্থ জাহাজ স্থিরতা পরীক্ষা',
      description: 'ডেকে রাখে এবং সেকেন্ডে স্থিরতা যাচাই করুন',
      selectBoat: 'আপনার নৌকা নির্বাচন করুন',
      mission: 'মিশন',
      stats: 'প্রভাব',
      features: 'বৈশিষ্ট্য',
      waves: 'তরঙ্গ বুদ্ধিমত্তা',
      engineerMode: 'এঞ্জিনিয়ার / জজ মোড',
      sunlight: 'সূর্যালোক মোড',
      listen: 'শুনুন',
      voice: 'ভয়েস সতর্কতা',
      offline: 'অফলাইন কাজ করে',
      safetyFirst: 'নিরাপত্তা প্রথমে',
      smartTech: 'স্মার্ট প্রযুক্তি',
      globalReach: 'বিশ্বব্যাপী působন',
      realtime: 'রিয়েল-টাইম ডেটা',
      coastal: 'উপকূলια সম্প্রদায়',
      protect: 'জীবন রক্ষা করুন',
    },
    or: {
      getStarted: 'ଆରମ୍ଭ କରନ୍ତୁ',
      gallery: 'ଗ୍ୟାଲେରୀ',
      demo: 'ଡେମୋ',
      about: 'ବନ୍ଧବନ୍ଧ',
      faq: 'ପ୍ରଶ୍ନ ଓ ଉତ୍ତର',
      history: 'ଇତିହାସ',
      regionGuide: 'ଅଞ୍ଚଳ ମାର୍ଗଦର୍ଶନ',
      safety: 'ପୂର୍ବ-ପ୍ରସ୍ଥ ଜାହାଜ ସ୍ଥିରତା ପରୀକ୍ଷା',
      description: 'ଡେକରେ ରଖି ଏବଂ ସେକେଣ୍ଡରେ ସ୍ଥିରତା ଯାଚାଇ କରନ୍ତୁ',
      selectBoat: 'ଆପଣଙ୍କର ଜାହାଜ ବାଛନ୍ତୁ',
      mission: 'ମିଶନ',
      stats: 'ପ୍ରଭାବ',
      features: 'ବିଶେଷତା',
      waves: 'ତରଙ୍ଗ ବୁଦ୍ଧି',
      engineerMode: 'ଇନ୍ଜିନିୟର / ଜଜ୍ ମୋଡ୍',
      sunlight: 'ସୂର୍ଯ୍ୟ ମୋଡ୍',
      listen: 'ଶୁଣନ୍ତୁ',
      voice: 'ସ୍ୱର ସତର୍କତା',
      offline: 'ଅଫଲାଇନ୍ କାର୍ଯ୍ୟ କରେ',
      safetyFirst: 'ସୁରକ୍ଷା ପ୍ରଥମେ',
      smartTech: 'ସ୍ମାର୍ଟ ପ୍ରଯୁକ୍ତି',
      globalReach: 'ବିଶ୍ବବ୍ୟାପୀ ପହଞ୍ଚ',
      realtime: 'ରିଅଲ-ଟାଇମ ଡାଟା',
      coastal: 'କଣିକା ସମୂହ',
      protect: 'ଜୀବନ ରକ୍ଷା କରନ୍ତୁ',
    }
  };
  return translations[lang]?.[key] || translations.en?.[key] || key;
};

export function LandingPage({
  currentLanguage,
  onLanguageChange,
  onSelectBoat,
  onOpenDemo,
  onOpenStudio,
  onOpenAbout,
  onOpenGallery,
  onOpenFAQ,
  onOpenHistory,
  onOpenRegionGuide,
  onOpenContact,
}: LandingPageProps): ReactNode {
  const [highContrast, setHighContrast] = useState(false);
  const [showWaveChart, setShowWaveChart] = useState(true);
  const [showEngineerMode, setShowEngineerMode] = useState(false);

  useEffect(() => {
    document.documentElement.classList.toggle('high-contrast', highContrast);
  }, [highContrast]);

  const mockWaveData = [
    { time: '06:00', height: 0.8, period: 4.2, direction: 180 },
    { time: '09:00', height: 1.2, period: 5.1, direction: 185 },
    { time: '12:00', height: 1.8, period: 6.3, direction: 190 },
    { time: '15:00', height: 2.1, period: 7.2, direction: 195 },
    { time: '18:00', height: 1.5, period: 5.8, direction: 200 },
    { time: '21:00', height: 1.0, period: 4.5, direction: 190 },
  ];

  const mockSwellData = [
    { time: '06:00', direction: 180, height: 0.8, period: 4.2 },
    { time: '09:00', direction: 185, height: 1.2, period: 5.1 },
    { time: '12:00', direction: 190, height: 1.8, period: 6.3 },
    { time: '15:00', direction: 195, height: 2.1, period: 7.2 },
    { time: '18:00', direction: 200, height: 1.5, period: 5.8 },
    { time: '21:00', direction: 190, height: 1.0, period: 4.5 },
  ];

  return (
    <SmoothScrollProvider>
      <div className={`min-h-screen bg-slate-900 text-white relative ${highContrast ? 'high-contrast' : ''}`}>
        {/* Persistent Header */}
        <header className="fixed top-0 left-0 right-0 z-50 flex justify-between items-center max-w-7xl mx-auto px-4 py-4">
          {/* Left: Logo + Menu */}
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-sky-500/20 flex items-center justify-center">
              <Waves className="w-5 h-5 text-sky-300" />
            </div>
            <span className="text-xl font-extrabold tracking-tight text-white">NeerVahak</span>
          </div>

          {/* Center: Navigation */}
          <nav className="hidden md:flex items-center gap-6">
            {onOpenAbout && (
              <motion.button
                onClick={onOpenAbout}
                className="text-slate-300 hover:text-white transition-colors text-sm font-medium"
                whileHover={{ y: -2 }}
              >
                {t('about', currentLanguage)}
              </motion.button>
            )}
            {onOpenGallery && (
              <motion.button
                onClick={onOpenGallery}
                className="text-slate-300 hover:text-white transition-colors text-sm font-medium"
                whileHover={{ y: -2 }}
              >
                {t('gallery', currentLanguage)}
              </motion.button>
            )}
            {onOpenFAQ && (
              <motion.button
                onClick={onOpenFAQ}
                className="text-slate-300 hover:text-white transition-colors text-sm font-medium"
                whileHover={{ y: -2 }}
              >
                {t('faq', currentLanguage)}
              </motion.button>
            )}
            {onOpenHistory && (
              <motion.button
                onClick={onOpenHistory}
                className="text-slate-300 hover:text-white transition-colors text-sm font-medium"
                whileHover={{ y: -2 }}
              >
                {t('history', currentLanguage)}
              </motion.button>
            )}
            {onOpenRegionGuide && (
              <motion.button
                onClick={onOpenRegionGuide}
                className="text-slate-300 hover:text-white transition-colors text-sm font-medium"
                whileHover={{ y: -2 }}
              >
                {t('regionGuide', currentLanguage)}
              </motion.button>
            )}
          </nav>

          {/* Right: High-Contrast Toggle + Language */}
          <div className="flex items-center gap-3">
            {/* Engineer Mode Toggle */}
            {onOpenStudio && (
              <motion.button
                onClick={() => { setShowEngineerMode(!showEngineerMode); onOpenStudio(); }}
                className={`min-h-[44px] px-4 py-2 rounded-xl transition-all ${
                  showEngineerMode
                    ? 'bg-sky-500/30 text-sky-200 border border-sky-400/50'
                    : 'bg-white/5 border border-white/10 text-slate-300 hover:bg-white/10'
                }`}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
              >
                <Compass className="w-4 h-4 mr-1" />
                <span className="hidden sm:inline">Engineer Mode</span>
              </motion.button>
            )}

            {/* High-Contrast Sunlight Mode */}
            <motion.button
              onClick={() => setHighContrast(!highContrast)}
              className={`min-h-[44px] px-4 py-2 rounded-xl transition-all ${
                highContrast
                  ? 'bg-amber-500/30 text-amber-200 border border-amber-400/50'
                  : 'bg-white/5 border border-white/10 text-slate-300 hover:bg-white/10'
              }`}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
            >
              {highContrast ? <Sun className="w-4 h-4 mr-1" /> : <Moon className="w-4 h-4 mr-1" />}
              <span className="hidden sm:inline">{t('sunlight', currentLanguage)}</span>
            </motion.button>

            {/* Voice Button */}
            <motion.button
              onClick={() => void speakWithFallback('greeting', (currentLanguage || 'en') as LangCode)}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-white/5 border border-white/10 text-slate-300 hover:bg-white/10 transition-colors"
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
            >
              <Volume2 className="w-4 h-4 mr-1" />
              <span className="hidden sm:inline">{t('listen', currentLanguage)}</span>
            </motion.button>

            {/* Language Selector */}
            {onLanguageChange && (
              <LanguageSelector currentLanguage={currentLanguage} onChange={onLanguageChange} />
            )}
          </div>
        </header>

        {/* Hero Section with Animated Background */}
        <section className="relative min-h-screen flex items-center justify-center pt-20">
          <AnimatedBackground variant="waves">
            <div className="relative z-10 max-w-7xl mx-auto px-4 py-20 text-center">
              {/* Boat Silhouette */}
              <motion.div
                className="flex justify-center mb-12"
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.8 }}
              >
                <svg className="w-80 h-40 text-white/10" viewBox="0 0 320 160" preserveAspectRatio="none">
                  <path
                    d="M40,100 Q20,50 80,30 Q160,10 240,30 Q280,50 280,100 Z"
                    stroke="currentColor"
                    strokeWidth="3"
                    fill="none"
                    filter="drop-shadow(0 0 20px rgba(14,165,233,0.3))"
                  />
                  <path d="M100,100 L100,80" stroke="currentColor" strokeWidth="2" opacity="0.3" />
                  <path d="M160,100 L160,75" stroke="currentColor" strokeWidth="2" opacity="0.3" />
                  <path d="M220,100 L220,80" stroke="currentColor" strokeWidth="2" opacity="0.3" />
                </svg>
              </motion.div>

              <motion.div
                className="space-y-6"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.8, delay: 0.2 }}
              >
                <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-sky-500/20 border border-sky-400/30">
                  <Waves className="w-4 h-4 text-sky-300" />
                  <span className="text-sm font-medium text-sky-200">Pre-Departure Safety Check</span>
                </div>

                <h1 className="text-5xl md:text-6xl lg:text-7xl font-extrabold text-balance leading-tight">
                  <span className="bg-clip-text text-transparent bg-gradient-to-r from-sky-300 via-cyan-300 to-teal-300">
                    {t('safety', currentLanguage)}
                  </span>
                </h1>

                <p className="text-lg text-slate-300 max-w-2xl mx-auto text-balance">
                  {t('description', currentLanguage)}
                </p>

                {/* Visual-First CTA Buttons */}
                <motion.div
                  className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-8"
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.8, delay: 0.4 }}
                >
                  <motion.button
                    onClick={onSelectBoat}
                    className="w-full sm:w-auto px-8 py-4 rounded-xl bg-gradient-to-r from-sky-500 to-cyan-500 text-white font-bold text-lg shadow-[0_10px_40px_rgba(14,165,233,0.4)] hover:from-sky-400 hover:to-cyan-400 transition-all"
                    whileHover={{ scale: 1.02, y: -2 }}
                    whileTap={{ scale: 0.98 }}
                  >
                    <Ship className="w-5 h-5 mr-2 inline" />
                    {t('getStarted', currentLanguage)}
                  </motion.button>

                  {onOpenGallery && (
                    <motion.button
                      onClick={onOpenGallery}
                      className="w-full sm:w-auto px-8 py-4 rounded-xl border-2 border-sky-400/50 text-sky-300 font-bold text-lg hover:bg-sky-500/10 transition-all"
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                    >
                      <MapPin className="w-5 h-5 mr-2 inline" />
                      {t('gallery', currentLanguage)}
                    </motion.button>
                  )}

                  {onOpenStudio && (
                    <motion.button
                      onClick={onOpenStudio}
                      className="w-full sm:w-auto px-8 py-4 rounded-xl border-2 border-sky-400/50 text-sky-300 font-bold text-lg hover:bg-sky-500/10 transition-all"
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                    >
                      <Compass className="w-5 h-5 mr-2 inline" />
                      {t('engineerMode', currentLanguage)}
                    </motion.button>
                  )}
                </motion.div>

                {/* Status Indicators */}
                <motion.div
                  className="flex flex-wrap items-center justify-center gap-4 mt-12"
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.8, delay: 0.6 }}
                >
                  <StatusIndicator status="safe" size="lg" pulse />
                  <StatusIndicator status="caution" size="lg" pulse />
                  <StatusIndicator status="danger" size="lg" pulse />
                </motion.div>
              </motion.div>
            </div>
          </AnimatedBackground>
        </section>

        {/* Mission Metrics */}
        <section className="relative z-10 max-w-7xl mx-auto px-4 py-16">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
          >
            <div className="text-center mb-12">
              <h2 className="text-3xl md:text-4xl font-extrabold text-white mb-4">
                {t('mission', currentLanguage)}
              </h2>
              <p className="text-slate-300 text-lg max-w-2xl mx-auto">
                Protecting coastal fishing communities with real-time vessel stability intelligence
              </p>
            </div>
            <MissionMetrics />
          </motion.div>
        </section>

        {/* Wave Intelligence Section */}
        <section className="relative z-10 max-w-7xl mx-auto px-4 py-16">
          <div className="text-center mb-12">
            <h2 className="text-3xl md:text-4xl font-extrabold text-white mb-4">
              {t('waves', currentLanguage)}
            </h2>
            <p className="text-slate-300 text-lg max-w-2xl mx-auto">
              Real-time wave height, period, and direction forecasting for safe passage
            </p>
          </div>

          <div className="grid lg:grid-cols-2 gap-8 mb-8">
            <WaveHeightChart data={[
              { time: '06:00', height: 0.8, period: 4.2, direction: 180 },
              { time: '09:00', height: 1.2, period: 5.1, direction: 185 },
              { time: '12:00', height: 1.8, period: 6.3, direction: 190 },
              { time: '15:00', height: 2.1, period: 7.2, direction: 195 },
              { time: '18:00', height: 1.5, period: 5.8, direction: 200 },
              { time: '21:00', height: 1.0, period: 4.5, direction: 190 },
            ]} />
            <SwellDirectionChart data={[
              { time: '06:00', direction: 180, height: 0.8, period: 4.2 },
              { time: '09:00', direction: 185, height: 1.2, period: 5.1 },
              { time: '12:00', direction: 190, height: 1.8, period: 6.3 },
              { time: '15:00', direction: 195, height: 2.1, period: 7.2 },
              { time: '18:00', direction: 200, height: 1.5, period: 5.8 },
              { time: '21:00', direction: 190, height: 1.0, period: 4.5 },
            ]} />
          </div>

          {/* Wave Stat Cards */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <WaveStatCard
              label="Current Height"
              value={2.1}
              unit="m"
              trend="up"
              icon={<Waves className="w-8 h-8 text-sky-400" />}
            />
            <WaveStatCard
              label="Swell Period"
              value={7.2}
              unit="s"
              trend="stable"
              icon={<Clock className="w-8 h-8 text-amber-400" />}
            />
            <WaveStatCard
              label="Direction"
              value={195}
              unit="°"
              trend="up"
              icon={<Compass className="w-8 h-8 text-emerald-400" />}
            />
            <WaveStatCard
              label="Risk Level"
              value="High"
              unit=""
              trend="up"
              icon={<AlertTriangle className="w-8 h-8 text-red-400" />}
            />
          </div>
        </section>

        {/* Features Section */}
        <section className="relative z-10 max-w-7xl mx-auto px-4 py-16">
          <div className="text-center mb-12">
            <h2 className="text-3xl md:text-4xl font-extrabold text-white mb-4">
              {t('features', currentLanguage)}
            </h2>
            <p className="text-slate-300 text-lg max-w-2xl mx-auto">
              Built for fishermen, designed for safety, engineered for reliability
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            <FeatureCard
              icon={<Shield className="w-6 h-6 text-emerald-400" />}
              title={t('safetyFirst', currentLanguage)}
              description="Traffic-light verdict system with instant GO/NO-GO guidance in 6 coastal languages"
              variant="highlight"
            >
              <StatusIndicator status="safe" size="sm" label="Safe" />
              <StatusIndicator status="caution" size="sm" label="Caution" />
              <StatusIndicator status="danger" size="sm" label="Danger" />
            </FeatureCard>

            <FeatureCard
              icon={<Zap className="w-6 h-6 text-amber-400" />}
              title={t('smartTech', currentLanguage)}
              description="Auto voice alerts, offline-first PWA, real-time roll period measurement via phone sensors"
              metric="100%"
              metricLabel={t('offline', currentLanguage)}
              trend="up"
            />

            <FeatureCard
              icon={<Globe className="w-6 h-6 text-sky-400" />}
              title={t('globalReach', currentLanguage)}
              description="8 traditional Indian craft profiles, 6 coastal languages, regional weather integration"
              metric="8/6"
              metricLabel="Crafts/Langs"
              trend="up"
            />

            <FeatureCard
              icon={<Waves className="w-6 h-6 text-emerald-400" />}
              title={t('realtime', currentLanguage)}
              description="Live wave height, period, direction forecasting with MGN 526 freeboard compliance"
              variant="highlight"
            >
              <WaveStatCard
                label="Height"
                value={1.8}
                unit="m"
                trend="up"
                icon={<Waves className="w-5 h-5 text-sky-400" />}
              />
            </FeatureCard>

            <FeatureCard
              icon={<Users className="w-6 h-6 text-amber-400" />}
              title={t('coastal', currentLanguage)}
              description="Designed with fishing communities across Tamil Nadu, Kerala, Gujarat, Odisha, West Bengal"
              metric="5"
              metricLabel="States"
              trend="up"
            />

            <FeatureCard
              icon={<Target className="w-6 h-6 text-red-400" />}
              title={t('protect', currentLanguage)}
              description="Preventing 400+ annual capsizing deaths with predictive stability intelligence"
              metric="400+"
              metricLabel="Lives/Year"
              trend="up"
            />
          </div>
        </section>

        {/* Engineer Mode Expandable */}
        <ExpandableCard
          title={t('engineerMode', currentLanguage)}
          icon={<Compass className="w-6 h-6 text-sky-400" />}
          defaultOpen={showEngineerMode}
        >
          <div className="grid md:grid-cols-2 gap-6">
            <FeatureCard
              icon={<BarChart3 className="w-6 h-6 text-sky-400" />}
              title="Technical Analysis"
              description="GZ curves, GM calculations, IMO criteria, Wolfson freeboard, hull paint marks"
              variant="bordered"
            />
            <FeatureCard
              icon={<Settings className="w-6 h-6 text-amber-400" />}
              title="Hull Studio"
              description="Parametric CAD design, 3D waterline visualization, STL export, custom boat profiles"
              variant="bordered"
            />
          </div>
        </ExpandableCard>

        <WaveDivider color="sky" height="md" />

        {/* Ocean Scene Integration */}
        <section className="relative z-10 max-w-7xl mx-auto px-4 py-16">
          <div className="text-center mb-8">
            <h2 className="text-3xl md:text-4xl font-extrabold text-white mb-4">
              Live Ocean Visualization
            </h2>
            <p className="text-slate-300 text-lg max-w-2xl mx-auto">
              Real-time 3D water rendering with wave physics simulation
            </p>
          </div>

          <div className="aspect-video rounded-2xl overflow-hidden border border-white/10 bg-slate-900/50">
            <Suspense
              fallback={
                <div className="w-full h-full flex items-center justify-center text-sky-300 text-sm">
                  Loading 3D Ocean Simulation…
                </div>
              }
            >
              <LazyOceanScene className="w-full h-full" />
            </Suspense>
          </div>
        </section>

        <WaveDivider color="cyan" height="sm" direction="up" />

        {/* CTA Section */}
        <section className="relative z-10 max-w-4xl mx-auto px-4 py-16 text-center">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
          >
            <h2 className="text-3xl md:text-4xl font-extrabold text-white mb-6">
              Ready for Safer Fishing?
            </h2>
            <p className="text-slate-300 text-lg mb-8 max-w-xl mx-auto">
              Join thousands of fishermen using NeerVahak for pre-departure stability checks
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <WaterButton size="lg" variant="primary" haptic onClick={onSelectBoat}>
                {t('getStarted', currentLanguage)}
              </WaterButton>
              {onOpenGallery && (
                <WaterButton size="lg" variant="outline" onClick={onOpenGallery}>
                  {t('gallery', currentLanguage)}
                </WaterButton>
              )}
            </div>
            <WaveAccent />
          </motion.div>
        </section>

        {/* Footer */}
        <footer className="relative z-10 border-t border-white/10 py-12">
          <div className="max-w-7xl mx-auto px-4">
            <div className="grid md:grid-cols-4 gap-8 mb-8">
              <div>
                <div className="flex items-center gap-2 mb-4">
                  <div className="w-8 h-8 rounded-xl bg-sky-500/20 flex items-center justify-center">
                    <Waves className="w-4 h-4 text-sky-300" />
                  </div>
                  <span className="text-xl font-extrabold text-white">NeerVahak</span>
                </div>
                <p className="text-slate-400 text-sm">
                  Protecting coastal fishing communities with intelligent vessel stability intelligence.
                </p>
              </div>
              <div>
                <h4 className="font-semibold text-white mb-4">Quick Links</h4>
                <div className="space-y-2 text-slate-400 text-sm">
                  {onOpenAbout && <a href="#" className="hover:text-white transition-colors">{t('about', currentLanguage)}</a>}
                  {onOpenGallery && <a href="#" className="hover:text-white transition-colors">{t('gallery', currentLanguage)}</a>}
                  {onOpenFAQ && <a href="#" className="hover:text-white transition-colors">{t('faq', currentLanguage)}</a>}
                  {onOpenHistory && <a href="#" className="hover:text-white transition-colors">{t('history', currentLanguage)}</a>}
                  {onOpenRegionGuide && <a href="#" className="hover:text-white transition-colors">{t('regionGuide', currentLanguage)}</a>}
                </div>
              </div>
              <div>
                <h4 className="font-semibold text-white mb-4">Safety</h4>
                <div className="space-y-2 text-slate-400 text-sm">
                  <a href="#" className="hover:text-white transition-colors">Traffic-Light System</a>
                  <a href="#" className="hover:text-white transition-colors">MGN 526 Compliance</a>
                  <a href="#" className="hover:text-white transition-colors">Voice Alerts</a>
                  <a href="#" className="hover:text-white transition-colors">Offline Mode</a>
                </div>
              </div>
              <div>
                <h4 className="font-semibold text-white mb-4">Community</h4>
                <div className="space-y-2 text-slate-400 text-sm">
                  <a href="#" className="hover:text-white transition-colors">Fishermen Stories</a>
                  <a href="#" className="hover:text-white transition-colors">Regional Guides</a>
                  <a href="#" className="hover:text-white transition-colors">Voice Languages</a>
                  <a href="#" className="hover:text-white transition-colors">Training Videos</a>
                </div>
              </div>
            </div>
            <div className="pt-8 border-t border-white/10 text-center text-slate-500 text-sm">
              Built for fishermen, by fishermen. Open source. Offline-first. Privacy-respecting.
            </div>
          </div>
        </footer>
      </div>
    </SmoothScrollProvider>
  );
}

import { Clock } from 'lucide-react';