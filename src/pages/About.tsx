/**
 * NeerVahak - About / Learn Page
 * Honest overview of vessel stability, safety tips, and supported craft.
 */

import type { ReactNode } from 'react';
import { boats } from '../data/boats.json';
import type { BoatSpec } from '../engine/types';
import {
  Waves,
  Anchor,
  AlertTriangle,
  Shield,
  Settings,
  BarChart3,
  ArrowLeft,
} from 'lucide-react';
import { SurfaceCard, ActionButton } from '../components';
import { t } from '../i18n/translations';

const _boats = boats as unknown as BoatSpec[];

interface AboutProps {
  currentLanguage: string;
  onBack: () => void;
  onOpenGallery?: () => void;
  onOpenTutorial?: () => void;
}

const safetyTips = [
  {
    title: { en: 'Distribute Weight Evenly', ta: 'சமமாக எடையைப் பரிமாறுங்கள்' },
    description: {
      en: 'Spread catch, fuel, and gear evenly across the deck. Avoid clustering weight on one side.',
      ta: 'மீன், எரிபொருள் மற்றும் கருவிகளை சமமாக வைக்கவும்.',
    },
  },
  {
    title: { en: 'Check Before You Go', ta: 'புறப்படுவதற்கு முன் சரிபாருங்கள்' },
    description: {
      en: 'Always verify stability before departing the harbor. A 2-minute check can save lives.',
      ta: 'துறைமுகத்திலிருந்து புறப்படுவதற்கு முன் எப்போதும் நிலைத்தன்மையைச் சரிபார்க்கவும்.',
    },
  },
  {
    title: { en: 'Mind the Freeboard', ta: 'இலசை உயரத்தைக் கவனிக்கவும்' },
    description: {
      en: 'Keep enough freeboard between the waterline and deck edge. Waves can swamp an overloaded craft.',
      ta: 'நீர் மட்டத்திற்கும் படகு விளிம்பிற்கும் இடையில் போதுமான இடைவெளி இருக்க வேண்டும்.',
    },
  },
  {
    title: { en: 'Use Roll Calibration', ta: 'ரோல் அளவீட்டைப் பயன்படுத்தவும்' },
    description: {
      en: 'Calibrate with your real boat in calm harbor water to refine GM estimates for future trips.',
      ta: 'துல்லியமான அளவீட்டிற்கு உங்கள் படகுடன் கேலிபிரேஷன் செய்யவும்.',
    },
  },
];

const stabilityConcepts = [
  {
    concept: 'GM (Metacentric Height)',
    formula: 'GM = KB + BM - KG',
    explanation: {
      en: 'GM measures initial stability. Positive GM means the boat tries to right itself. Higher GM feels stiffer; low or negative GM increases capsize risk.',
      ta: 'GM என்பது ஆரம்ப நிலைத்தன்மையை அளவிடுகிறது.',
    },
  },
  {
    concept: 'Center of Gravity (KG)',
    formula: 'KG = Σ(weight × height) / Σ(weight)',
    explanation: {
      en: 'Vertical height of combined vessel and cargo weight above the keel. Lower KG gives better stability.',
      ta: 'குறைந்த KG அதிக நிலைத்தன்மையை தரும்.',
    },
  },
  {
    concept: 'Righting Arm (GZ)',
    formula: 'GZ = GM × sin(θ)',
    explanation: {
      en: 'The lever arm creating the righting force when heeled. GZ should remain positive across safe heel angles.',
      ta: 'GZ என்பது படகை நிமிர வைக்கும் சக்தியாகும்.',
    },
  },
];

export function About({
  currentLanguage,
  onBack,
  onOpenGallery,
  onOpenTutorial,
}: AboutProps): ReactNode {
  return (
    <div className="max-w-5xl mx-auto space-y-5">
      <div className="flex flex-wrap justify-between items-center gap-3">
        <div>
          <h1 className="text-2xl font-bold m-0 text-[#0F172A] dark:text-[#F8FAFC]">
            {t('about', currentLanguage)}
          </h1>
          <p className="text-sm text-[#475569] dark:text-[#CBD5E1] m-0 mt-0.5">
            Mission, stability fundamentals, and supported craft profiles
          </p>
        </div>
        <ActionButton variant="outline" size="sm" onClick={onBack}>
          <ArrowLeft className="w-4 h-4" />
          <span>{t('back', currentLanguage)}</span>
        </ActionButton>
      </div>

      <SurfaceCard
        title="What is NeerVahak?"
        icon={<Shield className="w-5 h-5 text-[#0369A1] dark:text-[#7DD3FC]" />}
      >
        <p className="text-sm sm:text-base text-[#0F172A] dark:text-[#F8FAFC] mt-0 mb-2">
          NeerVahak (नीरवाहक) is an offline-capable Progressive Web App (PWA) providing pre-departure vessel stability estimates for traditional Indian fishing craft.
        </p>
        <p className="text-sm text-[#475569] dark:text-[#CBD5E1] m-0">
          The name means &ldquo;stabilizer&rdquo; or &ldquo;balancer&rdquo;, reflecting its role as a practical harbor checklist for safer departures.
        </p>
      </SurfaceCard>

      <SurfaceCard
        tone="danger"
        title="The Safety Problem"
        icon={<AlertTriangle className="w-5 h-5" />}
      >
        <ul className="space-y-1.5 text-sm m-0 p-0 list-none">
          <li>• <strong>400+ fishermen die annually</strong> from vessel capsizing (CMFRI / NCRB data).</li>
          <li>• <strong>Traditional craft rarely carry stability booklets</strong> — built from oral tradition rather than hydrostatic charts.</li>
          <li>• <strong>Overloading and uneven catch placement</strong> reduce freeboard and righting stability rapidly.</li>
          <li>• <strong>Capsizing can happen in seconds</strong> when free-surface water sloshes across open decks.</li>
        </ul>
      </SurfaceCard>

      <section className="space-y-3">
        <h2 className="text-lg font-bold flex items-center gap-2 m-0 text-[#0F172A] dark:text-[#F8FAFC]">
          <Waves className="w-5 h-5 text-[#0369A1] dark:text-[#7DD3FC]" />
          <span>Pre-Departure Safety Tips</span>
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {safetyTips.map((tip, idx) => (
            <SurfaceCard key={idx} padding="sm" className="space-y-1.5">
              <h3 className="font-bold text-sm sm:text-base flex items-center gap-2 m-0 text-[#0F172A] dark:text-[#F8FAFC]">
                <Anchor className="w-4 h-4 text-[#0369A1] dark:text-[#7DD3FC] shrink-0" />
                <span>{tip.title[currentLanguage as keyof typeof tip.title] || tip.title.en}</span>
              </h3>
              <p className="text-sm text-[#475569] dark:text-[#CBD5E1] m-0">
                {tip.description[currentLanguage as keyof typeof tip.description] || tip.description.en}
              </p>
            </SurfaceCard>
          ))}
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-bold flex items-center gap-2 m-0 text-[#0F172A] dark:text-[#F8FAFC]">
          <BarChart3 className="w-5 h-5 text-[#15803D] dark:text-[#86EFAC]" />
          <span>Key Stability Concepts</span>
        </h2>
        <div className="space-y-3">
          {stabilityConcepts.map((item, idx) => (
            <SurfaceCard key={idx} padding="sm" className="space-y-1.5">
              <h3 className="font-bold text-base m-0 text-[#0F172A] dark:text-[#F8FAFC]">
                {item.concept}
              </h3>
              <div className="text-xs font-mono font-bold bg-[#F8FAFC] dark:bg-[#0F1C2E] border border-[#CBD5E1] dark:border-[#263B54] text-[#0369A1] dark:text-[#7DD3FC] px-2.5 py-1 rounded-md inline-block">
                {item.formula}
              </div>
              <p className="text-sm text-[#475569] dark:text-[#CBD5E1] m-0">
                {item.explanation[currentLanguage as keyof typeof item.explanation] || item.explanation.en}
              </p>
            </SurfaceCard>
          ))}
        </div>
      </section>

      <SurfaceCard
        title="How NeerVahak Works"
        icon={<Settings className="w-5 h-5 text-[#B45309] dark:text-[#FCD34D]" />}
      >
        <ol className="space-y-2 text-sm text-[#0F172A] dark:text-[#F8FAFC] m-0 pl-5">
          <li><strong>Select Your Boat:</strong> Choose from 8 traditional Indian craft profiles or create a custom hull.</li>
          <li><strong>Enter Load Details:</strong> Add crew, catch, fuel, ice, gear, deck zone, and bilge water depth.</li>
          <li><strong>Motion Check:</strong> Measure live roll period with your phone sensor or use calculated estimates.</li>
          <li><strong>Review Verdict:</strong> Get GO / CAUTION / STOP guidance backed by GM and Wolfson freeboard limits.</li>
        </ol>
      </SurfaceCard>

      <section className="space-y-3">
        <h2 className="text-lg font-bold m-0 text-[#0F172A] dark:text-[#F8FAFC]">
          Supported Craft Types ({_boats.length})
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {_boats.map((boat) => (
            <SurfaceCard key={boat.id} padding="sm" className="flex items-center gap-3">
              <img
                src={boat.image || '/boats/fishing-boat.webp'}
                alt={boat.name}
                className="w-12 h-10 rounded-md object-cover border border-[#CBD5E1] dark:border-[#263B54] shrink-0"
              />
              <div className="min-w-0">
                <div className="font-bold text-sm text-[#0F172A] dark:text-[#F8FAFC] truncate">
                  {boat.name}
                </div>
                <div className="text-xs text-[#475569] dark:text-[#CBD5E1] truncate">
                  {boat.region?.join(', ')}
                </div>
              </div>
            </SurfaceCard>
          ))}
        </div>
      </section>

      <div className="flex flex-wrap gap-3">
        {onOpenGallery && (
          <ActionButton variant="primary" size="md" onClick={onOpenGallery}>
            {t('gallery', currentLanguage)}
          </ActionButton>
        )}
        {onOpenTutorial && (
          <ActionButton variant="outline" size="md" onClick={onOpenTutorial}>
            {t('tutorial', currentLanguage)}
          </ActionButton>
        )}
      </div>
    </div>
  );
}
