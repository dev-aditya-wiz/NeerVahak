/**
 * NeerVahak - FAQ / Safety Guide Page
 * Common questions about loading, fishing safety, and interpreting results
 */

import { useState, type ReactNode } from 'react';
import { ChevronDown, AlertCircle, HelpCircle, Shield, Fish, Waves, Settings, ArrowLeft } from 'lucide-react';
import { LiquidWaterLayout, WaterCard, WaterButton } from '../components';
import { t } from '../i18n/translations';

interface FAQProps {
  currentLanguage: string;
  onBack: () => void;
}

const faqCategories = [
  {
    id: 'loading',
    title: { en: 'Loading & Weight Distribution', ta: 'எடை மற்றும் பரிமாற்றம்' },
    icon: Fish,
    questions: [
      {
        q: { en: 'How much does each catch weigh?', ta: 'ஒவ்வொரு வீட்டு எடை எவ்வளவு?' },
        a: {
          en: 'Common average weights: Small fish (sardine, anchovy) 5-15kg per crate, Medium (fish, squid) 10-20kg, Large (tuna, shark) 50-100kg. Use the "Add Item" button to enter custom weights.',
          ta: 'பொதுவான ஒரே எடைகள்: சிறிய மற்றும் இரும்பு (சார்டின், ஆண்ட்ரோ) 5-15kg ஒலிப்பு, இரண்டாம் வகை (மீன், கடலூர்) 10-20kg, பெரிய (துன்னா, வெள்ளைநெல்லை) 50-100kg. "Add Item" பொருட்தானை அழித்து தனிப்பயன் எடைகளை உள்ளிடவும்.'
        }
      },
      {
        q: { en: 'Should I count fuel weight?', ta: 'தேவே எடையை கணக்கிட்டுக்கொள்வோ?' },
        a: {
          en: 'Yes! Fuel weight affects KG and GM. 1 liter of diesel weighs ~1kg. Include fuel tanks at their current level, not empty.',
          ta: 'ஆம்! தேவே எடை GM மற்றும் KGயைப் பாதிக்கிறது. 1 லிடர் டீசல் வசதி ~1kg. இருக்கும் தேவே வாலர்களை வீணாக இருக்கும் வரை கணக்கிடவும்.'
        }
      },
      {
        q: { en: 'How do I enter position of items?', ta: 'உபயோகங்களின் இடம் எப்படி உள்ளிடுவோ?' },
        a: {
          en: 'Use x (fore-aft), y (port-starboard), z (vertical from keel). Position 0,0 is centerline at keel level. Positive x is forward, positive y is starboard.',
          ta: 'x (முன்-பின்), y (புற்-மேற்கு), z (கீல் நிலையிலிருந்து வெ�_above). 0,0 என்பது மையஸ்தன் கீல் நிலையில் உள்ளது. நேர்மாறு x பொருட்கள், starboard y பொருட்கள்.'
        }
      },
      {
        q: { en: 'What is free-surface effect?', ta: 'இலசை வெஸ்ட் எப்படி?' },
        a: {
          en: 'Loose liquids (water, liquid cargo) shift with boat motion, reducing GM. Enable "Loose catch on deck" to add this correction.',
          ta: 'இலகு தரவண்ணங்கள் (நீர், தரவுக்கோப்பு) பயணத்துடன் நகரும், GMஐ குறைக்கின்றன. "Deck on loose catch" ஐ னைப் பயன்படுத்தி இந்த சரிபார்ப்பை சேர்க்கவும்.'
        }
      }
    ]
  },
  {
    id: 'interpretation',
    title: { en: 'Reading Results', ta: 'பிரதிவாசனைகளைப் படிப்பது' },
    icon: Shield,
    questions: [
      {
        q: { en: 'What does "Safe" verdict mean?', ta: '"Safe" வாக்குச்சொல் என்ன?' },
        a: {
          en: 'GM is above the safe threshold (typically 0.3-0.5m for traditional craft). You can depart, but still monitor conditions.',
          ta: 'GM இன்னும் பாதுகாப்பான வர்த்தக வரம்பின் (பொதுவாக 0.3-0.5m) வரை உள்ளது. நீங்கள் செயல்பட முடியும், ஆனால் நினைவு பாதுகாப்பை கண்காணிக்க வேண்டும்.'
        }
      },
      {
        q: { en: 'What does "Caution" mean?', ta: '"Caution" என்ன அர்த்தம்?' },
        a: {
          en: 'GM is approaching danger zone. Reduce load, move weight to center, or reconsider if departure is necessary. Check again after adjustments.',
          ta: 'GM இன்னும் அபாய பகுதியில் உள்ளது. எடையை குறைக்கவும், எடையை மையத்தில் இடுங்கள், அல்லது செயல்படுத்த வேண்டியிருக்கிறதா என்று மீண்டும் நினைவு கொள்ளவும்.'
        }
      },
      {
        q: { en: 'Why does it say "Danger"?', ta: '"Danger" என்று எப்படி வந்தது?' },
        a: {
          en: 'GM is too low (≤ 0.15m) or negative. Do NOT depart. Redistribute weight, reduce load, or find a more stable craft. This is a clear capsize warning.',
          ta: 'GM மிகச் குறைவு (≤ 0.15m) அல்லது தவறானது. செயல்படுத்த வேண்டாம். எடையைப் பரிமாற்றவும், எடையை குறைக்கவும், அல்லது மேமான வாகனத்தை பயன்படுத்தவும். இன்னும் உலர்ந்து விழாமையறி.'
        }
      },
      {
        q: { en: 'What is Wolfson Zone?', ta: 'Wolfson பகுதி என்ன?' },
        a: {
          en: 'Based on UK MCA MGN 526, it grades freeboard into Green (safe), Amber (caution), Red (danger) zones based on expected wave height.',
          ta: 'UK MCA MGN 526 அடிப்படையில், எதிர்கால வெப்ப உயரத்தின் அடிப்படையில் இலசையை Green (பாதுகாப்பு), Amber (எச்சரிக்கை), Red (அபாயம்) பகுதிகளாக வகைப்படுத்துகிறது.'
        }
      }
    ]
  },
  {
    id: 'safety',
    title: { en: 'General Fishing Safety', ta: 'பொதுவான வீணிய பாதுகாப்பு' },
    icon: Waves,
    questions: [
      {
        q: { en: 'What weather should I avoid?', ta: 'என்ன வானிலையை வ�ி?' },
        a: {
          en: 'Avoid heavy seas (Hs > 1.5m for small craft), strong winds, and incoming tides. Check local marine forecasts before departing.',
          ta: 'சிறிய கப்பல்களுக்கு (Hs > 1.5m) கிருப்தமான கடல்கள், வலிமை �வீன்கள் மற்றும் வரும் தரைவெறி தொடுவவை. வெளிபடும்முன் உள்ளூர் கடல் முன்னறிவிப்பைச் சரிபாருங்கள்.'
        }
      },
      {
        q: { en: 'How much crew should be on board?', ta: 'எவ்வளவு கலைவாணிகள் கொள்ளாடியிருக்க வேண்டும்?' },
        a: {
          en: 'At minimum 2 people for small craft (1 to operate, 1 to help). More crew distributes weight better and provides help if someone falls overboard.',
          ta: 'சிறிய கப்பல்களுக்கு குறைந்தவே 2 பேர் (ஒருவர் செயல்படுத்த, உள்ளீட்டுக்கு உதவ). அதிக கலைவாணிகள் எடையை நேர்மாற்றும் உதவியும் வழங்கும்.'
        }
      },
      {
        q: { en: 'What safety equipment should I carry?', ta: 'என்ன பாதுகாப்பு உபகரணங்கள் கொண்டு வர வேண்டும்?' },
        a: {
          en: 'Life vests for all, whistle or radio, first aid kit, flashlight, and emergency flare. Always wear life vests in open water.',
          ta: 'அனைவருக்கும் லைவ் வெஸ்டுகள், விடுகை அல்லது ரேடியோ, முதல் வழிமுறை கிட், விழுமணி, மற்றும் அவசரம் பிரேர். த௱வண்டுக்குத் திருவிட்டு Life vest ஐ எப்போதும் நீங்கள் அணியவும்.'
        }
      },
      {
        q: { en: 'What if I lose communication?', ta: 'ஒப்பந்தம் தீருவதற்கு?' },
        a: {
          en: 'NeerVahak works 100% offline. Your safety check will still work without signal or GPS. The app is designed for remote fishing areas.',
          ta: 'NeerVahak 100% அல்லோன் வேலைசெய்யும். உங்கள் பாதுகாப்பான சரிபார்ப்பு பயனிழக்கும், சி஗்னல் அல்லது GPS இல்லாமல். இந்த பயன்பாடு தூர வீணிய இடங்களுக்கு வடிவமைக்கப்பட்டுள்ளது.'
        }
      }
    ]
  },
  {
    id: 'app',
    title: { en: 'App Usage Questions', ta: 'பயன்பாட்டு கேள்விகள்' },
    icon: Settings,
    questions: [
      {
        q: { en: 'How do I install this app?', ta: 'இந்த பயன்பாடை எப்படி நிறுஒக்கிவே?' },
        a: {
          en: 'Open in Safari/Chrome on mobile → Share → "Add to Home Screen". The app will work completely offline after installation.',
          ta: 'மொபைல் Safari/Chrome இல் திறங்க → பகிர்ந்து வெளிப்படு → "Home Screenஇல் சேர்க்கவும்". நிறுஒப்பின் பிறகு பயன்பாடு 100% அல்லோன் வேலைசெய்யும்.'
        }
      },
      {
        q: { en: 'How accurate is this?', ta: 'இது எவ்வளவு சரியானது?' },
        a: {
          en: 'For traditional craft, this provides estimates within ±0.1-0.2m GM accuracy. More accurate than eyeballing. Not a replacement for proper naval architecture.',
          ta: 'பாரம்பரிய கப்பல்களுக்கு, இது ±0.1-0.2m GM சரியானவள்வு வழங்கும். பார்வையிலிருந்து மேற்கொள்வதற்கு இது சிறந்தது. பொருத்தமான நாவல் வடிவமைப்பில் பதிலாகாம்.'
        }
      },
      {
        q: { en: 'Can I save my boat profile?', ta: 'நான் என் கப்பல் தகவதை சேமிக்க முடியுமா?' },
        a: {
          en: 'Yes! Use the CAD Studio or Settings page to create and save custom boat profiles. They persist offline in IndexedDB.',
          ta: 'ஆம்! CAD Studio அல்லது Settings பகுதியைப் பயன்படுத்தி தனிப்பயன் கப்பல் தகவங்களை உருவாக்கவும் சேமிக்கவும். இவை IndexedDBல் இருந்து இருக்கின்றன.'
        }
      }
    ]
  }
];

export function FAQ({ currentLanguage, onBack }: FAQProps): ReactNode {
  const [openCategory, setOpenCategory] = useState<string | null>(null);
  const [openQuestion, setOpenQuestion] = useState<string | null>(null);

  return (
    <LiquidWaterLayout backgroundVariant="calm" className="text-white">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        {/* Header */}
        <div className="flex justify-between items-center gap-3">
          <WaterButton variant="secondary" size="sm" onClick={onBack}>
            <ArrowLeft className="w-4 h-4" />
            <span>{t('back', currentLanguage)}</span>
          </WaterButton>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white">FAQ &amp; Safety Guide</h1>
        </div>

        {/* Quick Help Banner */}
        <WaterCard className="p-5 bg-sky-500/12 border-sky-300/35 text-white">
          <div className="flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-sky-300 shrink-0 mt-0.5" />
            <div>
              <h2 className="font-bold text-base text-white mb-1">Quick Safety Reminder</h2>
              <p className="text-sm text-sky-100/90 m-0">
                NeerVahak is a pre-departure decision-support tool. It helps estimate stability but cannot guarantee safety. Always exercise caution and check local regulations.
              </p>
            </div>
          </div>
        </WaterCard>

        {/* FAQ Categories */}
        <div className="space-y-3">
          {faqCategories.map((category) => {
            const Icon = category.icon;
            const isActive = openCategory === category.id;
            return (
              <WaterCard key={category.id} className="p-0 overflow-hidden text-white">
                <button
                  type="button"
                  className="w-full px-5 py-4 flex justify-between items-center hover:bg-white/5 transition-colors text-left"
                  onClick={() => setOpenCategory(isActive ? null : category.id)}
                >
                  <div className="flex items-center gap-3">
                    <Icon className="w-5 h-5 text-sky-300 shrink-0" />
                    <h3 className="font-bold text-base text-white m-0">
                      {category.title[currentLanguage as keyof typeof category.title] || category.title.en}
                    </h3>
                  </div>
                  <ChevronDown
                    className={`w-5 h-5 text-sky-200 transition-transform ${isActive ? 'rotate-180' : ''}`}
                  />
                </button>

                {isActive && (
                  <div className="px-5 pb-4 space-y-1">
                    {category.questions.map((qitem, qidx) => {
                      const questionKey = `${category.id}-${qidx}`;
                      const isQuestionOpen = openQuestion === questionKey;
                      return (
                        <div
                          key={questionKey}
                          className="border-t border-white/12 pt-3"
                        >
                          <button
                            type="button"
                            className="w-full flex justify-between items-center text-left py-1.5 text-white hover:text-sky-200 transition-colors"
                            onClick={() => setOpenQuestion(isQuestionOpen ? null : questionKey)}
                          >
                            <span className="font-semibold text-sm">
                              {qitem.q[currentLanguage as keyof typeof qitem.q] || qitem.q.en}
                            </span>
                            <ChevronDown
                              className={`w-4 h-4 text-sky-300 shrink-0 transition-transform ${isQuestionOpen ? 'rotate-180' : ''}`}
                            />
                          </button>
                          {isQuestionOpen && (
                            <div className="mt-2 mb-3 pl-4 border-l-2 border-sky-400/50 text-sm text-slate-100">
                              {qitem.a[currentLanguage as keyof typeof qitem.a] || qitem.a.en}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </WaterCard>
            );
          })}
        </div>

        {/* Emergency Contacts Section */}
        <WaterCard className="p-5 text-white space-y-3">
          <h2 className="text-lg font-extrabold text-white flex items-center gap-2 m-0">
            <HelpCircle className="w-5 h-5 text-amber-300" />
            <span>Emergency Contacts</span>
          </h2>
          <div className="grid sm:grid-cols-2 md:grid-cols-4 gap-3 text-sm tabular-nums">
            <div className="bg-slate-950/55 border border-white/15 rounded-2xl p-3.5">
              <div className="font-bold text-white mb-0.5">Coast Guard</div>
              <div className="text-sky-300 font-mono text-base font-bold">1554 / 100</div>
            </div>
            <div className="bg-slate-950/55 border border-white/15 rounded-2xl p-3.5">
              <div className="font-bold text-white mb-0.5">Marine Rescue</div>
              <div className="text-emerald-300 font-mono text-base font-bold">108</div>
            </div>
            <div className="bg-slate-950/55 border border-white/15 rounded-2xl p-3.5">
              <div className="font-bold text-white mb-0.5">Ambulance</div>
              <div className="text-amber-300 font-mono text-base font-bold">102</div>
            </div>
            <div className="bg-slate-950/55 border border-white/15 rounded-2xl p-3.5">
              <div className="font-bold text-white mb-0.5">Police</div>
              <div className="text-sky-200 font-mono text-base font-bold">100</div>
            </div>
          </div>
        </WaterCard>

        {/* Regional Craft Reference */}
        <WaterCard className="p-5 text-white space-y-2.5">
          <h2 className="text-lg font-extrabold text-white m-0">Regional Craft Safety Tips</h2>
          <div className="space-y-2 text-sm text-slate-100">
            <div>
              <strong className="text-sky-200">Coastal Tamil Nadu:</strong> Kattumarams good for 2–3 people max. Watch freeboard in surf zones.
            </div>
            <div>
              <strong className="text-sky-200">Kerala Backwaters:</strong> Plank vallams stable in sheltered waters. Avoid during gusts.
            </div>
            <div>
              <strong className="text-sky-200">Gujarat Coast:</strong> Hodi and similar craft have good reserve buoyancy. Load toward center.
            </div>
            <div>
              <strong className="text-sky-200">West Bengal / Odisha:</strong> Chandipur boats handle swells well. Check tide timing.
            </div>
          </div>
        </WaterCard>
      </div>
    </LiquidWaterLayout>
  );
}