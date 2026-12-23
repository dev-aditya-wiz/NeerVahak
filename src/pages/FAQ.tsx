/**
 * NeerVahak - FAQ / Safety Guide Page
 * High-contrast Daylight/Night accordion reference and emergency contacts.
 */

import { useState, type ReactNode } from 'react';
import {
  ChevronDown,
  AlertCircle,
  HelpCircle,
  Shield,
  Fish,
  Waves,
  Settings,
  ArrowLeft,
} from 'lucide-react';
import { SurfaceCard, ActionButton } from '../components';
import { t } from '../i18n/translations';
import { cn } from '../utils/cn';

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
          en: 'Common average weights: Small fish (sardine, anchovy) 5-15 kg per crate, Medium (fish, squid) 10-20 kg, Large (tuna, shark) 50-100 kg.',
          ta: 'சிறிய மீன் 5-15 kg, நடுத்தரம் 10-20 kg, பெரிய மீன் 50-100 kg.',
        },
      },
      {
        q: { en: 'Should I count fuel weight?', ta: 'எரிபொருள் எடையை கணக்கிட வேண்டுமா?' },
        a: {
          en: 'Yes! Fuel weight affects KG and GM. 1 liter of diesel weighs ~0.85 kg. Include current fuel levels.',
          ta: 'ஆம்! எரிபொருள் எடை GM மற்றும் KGயைப் பாதிக்கிறது.',
        },
      },
      {
        q: { en: 'What is free-surface effect?', ta: 'இலசை விளைவு என்றால் என்ன?' },
        a: {
          en: 'Loose liquids (bilge water, sloshing catch) shift with boat motion, reducing GM. Enable "Loose catch on deck" or set bilge water depth to account for this.',
          ta: 'தளர்வான நீர் அல்லது மீன் கப்பல் அசைவுடன் நகர்ந்து நிலைத்தன்மையை குறைக்கிறது.',
        },
      },
    ],
  },
  {
    id: 'interpretation',
    title: { en: 'Reading Results', ta: 'முடிவுகளைப் படிப்பது' },
    icon: Shield,
    questions: [
      {
        q: { en: 'What does "Safe" verdict mean?', ta: '"Safe" என்றால் என்ன?' },
        a: {
          en: 'GM is above the safe threshold for the selected vessel. You can depart, while still monitoring waves and wind.',
          ta: 'GM பாதுகாப்பான வரம்பை விட அதிகமாக உள்ளது.',
        },
      },
      {
        q: { en: 'What does "Caution" mean?', ta: '"Caution" என்றால் என்ன?' },
        a: {
          en: 'GM is approaching the danger zone. Reduce load, move weight low and to the center, and re-check before departing.',
          ta: 'எடையை குறைத்து மையத்திற்கு நகர்த்தி மீண்டும் சரிபார்க்கவும்.',
        },
      },
      {
        q: { en: 'Why does it say "Danger"?', ta: '"Danger" ஏன் காட்டுகிறது?' },
        a: {
          en: 'GM is too low or negative. Do NOT depart. Redistribute weight, remove excess load, or choose a larger craft.',
          ta: 'GM மிகக் குறைவு. கடலுக்குச் செல்ல வேண்டாம்.',
        },
      },
      {
        q: { en: 'What is Wolfson Zone?', ta: 'Wolfson பகுதி என்றால் என்ன?' },
        a: {
          en: 'Based on UK MCA MGN 526, it grades remaining freeboard into Green (safe), Amber (caution), and Red (danger) wave-height guidance zones.',
          ta: 'UK MCA MGN 526 அடிப்படையில் இலசையை Green, Amber, Red பகுதிகளாக வகைப்படுத்துகிறது.',
        },
      },
    ],
  },
  {
    id: 'safety',
    title: { en: 'General Fishing Safety', ta: 'பொதுவான மீன்பிடி பாதுகாப்பு' },
    icon: Waves,
    questions: [
      {
        q: { en: 'What weather should I avoid?', ta: 'எந்த வானிலையைத் தவிர்க்க வேண்டும்?' },
        a: {
          en: 'Avoid heavy seas (Hs > 1.5 m for small craft), strong gusts, and incoming storm warnings. Check local marine forecasts.',
          ta: 'சிறிய கப்பல்களுக்கு பெரிய அலைகள் மற்றும் புயல் எச்சரிக்கைகளின்போது செல்ல வேண்டாம்.',
        },
      },
      {
        q: { en: 'What safety equipment should I carry?', ta: 'என்ன பாதுகாப்பு உபகரணங்கள் வேண்டும்?' },
        a: {
          en: 'Life vests for every crew member, whistle or VHF radio, first aid kit, flashlight, and emergency flare.',
          ta: 'அனைவருக்கும் லைஃப் ஜாக்கெட், ரேடியோ, முதலுதவிப் பெட்டி மற்றும் டார்ச்.',
        },
      },
    ],
  },
  {
    id: 'app',
    title: { en: 'App Usage & Offline Mode', ta: 'பயன்பாடு & ஆஃப்லைன்' },
    icon: Settings,
    questions: [
      {
        q: { en: 'How do I install this app?', ta: 'இந்த செயலியை எப்படி நிறுவுவது?' },
        a: {
          en: 'Open in Chrome or Safari on mobile and tap "Add to Home Screen". NeerVahak works 100% offline once installed.',
          ta: 'மொபைல் பிரவுசரில் "Add to Home Screen" என்பதைத் தேர்ந்தெடுக்கவும்.',
        },
      },
      {
        q: { en: 'How accurate is this?', ta: 'இது எவ்வளவு துல்லியமானது?' },
        a: {
          en: 'Provides pre-departure decision-support estimates based on parametric hull geometry, MGN 526 (F), and IMO IS Code 2008. Not a substitute for formal naval architecture surveys.',
          ta: 'பாரம்பரிய கப்பல்களுக்கு இது ஒரு முன்-புறப்பாடு பாதுகாப்பு உதவியாளர் மட்டுமே.',
        },
      },
    ],
  },
];

export function FAQ({ currentLanguage, onBack }: FAQProps): ReactNode {
  const [openCategory, setOpenCategory] = useState<string | null>('loading');
  const [openQuestion, setOpenQuestion] = useState<string | null>('loading-0');

  return (
    <div className="max-w-4xl mx-auto space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold m-0 text-[#0F172A] dark:text-[#F8FAFC]">
            FAQ &amp; Safety Guide
          </h1>
          <p className="text-sm text-[#475569] dark:text-[#CBD5E1] m-0 mt-0.5">
            Common questions on loading, verdicts, and offshore safety
          </p>
        </div>
        <ActionButton variant="outline" size="sm" onClick={onBack}>
          <ArrowLeft className="w-4 h-4" />
          <span>{t('back', currentLanguage)}</span>
        </ActionButton>
      </div>

      <SurfaceCard tone="info" padding="sm">
        <div className="flex items-start gap-2.5 text-sm">
          <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
          <div>
            <strong>Quick Safety Reminder:</strong> NeerVahak is a pre-departure decision-support tool. It helps estimate stability but cannot guarantee safety. Always monitor sea state and local advisories.
          </div>
        </div>
      </SurfaceCard>

      {/* Accordion Categories */}
      <div className="space-y-3">
        {faqCategories.map((category) => {
          const Icon = category.icon;
          const isActive = openCategory === category.id;
          return (
            <SurfaceCard key={category.id} padding="none" className="overflow-hidden">
              <button
                type="button"
                className="w-full min-h-[56px] px-5 py-3.5 flex justify-between items-center hover:bg-[#F8FAFC] dark:hover:bg-[#1B2F48] transition-colors text-left cursor-pointer"
                onClick={() => setOpenCategory(isActive ? null : category.id)}
                aria-expanded={isActive}
              >
                <div className="flex items-center gap-3">
                  <Icon className="w-5 h-5 text-[#0369A1] dark:text-[#7DD3FC] shrink-0" />
                  <h2 className="font-bold text-base text-[#0F172A] dark:text-[#F8FAFC] m-0">
                    {category.title[currentLanguage as keyof typeof category.title] || category.title.en}
                  </h2>
                </div>
                <ChevronDown
                  className={cn(
                    'w-5 h-5 text-[#475569] dark:text-[#CBD5E1] transition-transform',
                    isActive && 'rotate-180'
                  )}
                />
              </button>

              {isActive && (
                <div className="px-5 pb-4 border-t border-[#CBD5E1] dark:border-[#263B54] divide-y divide-[#CBD5E1] dark:divide-[#263B54]">
                  {category.questions.map((qitem, qidx) => {
                    const key = `${category.id}-${qidx}`;
                    const open = openQuestion === key;
                    return (
                      <div key={key} className="py-2.5">
                        <button
                          type="button"
                          className="w-full min-h-[44px] flex justify-between items-center gap-3 text-left text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC] hover:text-[#0369A1] dark:hover:text-[#7DD3FC] cursor-pointer"
                          onClick={() => setOpenQuestion(open ? null : key)}
                          aria-expanded={open}
                        >
                          <span>{qitem.q[currentLanguage as keyof typeof qitem.q] || qitem.q.en}</span>
                          <ChevronDown
                            className={cn(
                              'w-4 h-4 shrink-0 text-[#475569] dark:text-[#CBD5E1] transition-transform',
                              open && 'rotate-180'
                            )}
                          />
                        </button>
                        {open && (
                          <p className="mt-1.5 mb-1 pl-3 border-l-2 border-[#0369A1] dark:border-[#7DD3FC] text-sm text-[#475569] dark:text-[#CBD5E1]">
                            {qitem.a[currentLanguage as keyof typeof qitem.a] || qitem.a.en}
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </SurfaceCard>
          );
        })}
      </div>

      {/* Emergency Contacts */}
      <SurfaceCard
        title="Emergency Contacts (India)"
        icon={<HelpCircle className="w-5 h-5 text-[#B45309] dark:text-[#FCD34D]" />}
      >
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm tabular-nums">
          <div className="bg-[#F8FAFC] dark:bg-[#0F1C2E] border border-[#CBD5E1] dark:border-[#263B54] rounded-lg p-3">
            <div className="font-semibold text-[#475569] dark:text-[#CBD5E1] text-xs">Coast Guard</div>
            <div className="text-[#0369A1] dark:text-[#7DD3FC] font-mono text-base font-bold mt-0.5">1554</div>
          </div>
          <div className="bg-[#F8FAFC] dark:bg-[#0F1C2E] border border-[#CBD5E1] dark:border-[#263B54] rounded-lg p-3">
            <div className="font-semibold text-[#475569] dark:text-[#CBD5E1] text-xs">Marine Rescue</div>
            <div className="text-[#14532D] dark:text-[#86EFAC] font-mono text-base font-bold mt-0.5">108</div>
          </div>
          <div className="bg-[#F8FAFC] dark:bg-[#0F1C2E] border border-[#CBD5E1] dark:border-[#263B54] rounded-lg p-3">
            <div className="font-semibold text-[#475569] dark:text-[#CBD5E1] text-xs">Ambulance</div>
            <div className="text-[#78350F] dark:text-[#FCD34D] font-mono text-base font-bold mt-0.5">102</div>
          </div>
          <div className="bg-[#F8FAFC] dark:bg-[#0F1C2E] border border-[#CBD5E1] dark:border-[#263B54] rounded-lg p-3">
            <div className="font-semibold text-[#475569] dark:text-[#CBD5E1] text-xs">Police</div>
            <div className="text-[#0F172A] dark:text-[#F8FAFC] font-mono text-base font-bold mt-0.5">100</div>
          </div>
        </div>
      </SurfaceCard>
    </div>
  );
}
