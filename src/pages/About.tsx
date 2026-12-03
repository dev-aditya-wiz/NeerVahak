/**
 * NeerVahak - About / Learn Page
 * Educational content about vessel stability, safety tips, and how to use the app
 */

import type { ReactNode } from 'react';
import { boats } from '../data/boats.json';
import type { BoatSpec } from '../engine/types';
import { Waves, Anchor, AlertTriangle, Shield, Settings, BarChart3, ArrowLeft } from 'lucide-react';
import { LiquidWaterLayout, WaterCard, WaterButton } from '../components';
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
    title: { en: 'Distribute Weight Evenly', ta: 'சமப்பள்ளியாக எடையைப் பரிமாறுங்கள்' },
    description: {
      en: 'Spread catch, fuel, and gear evenly across the deck. Avoid clustering weight on one side.',
      ta: 'வீட்டில் உள்ள எடையை சமப்பள்ளியாகப் பரிமாறுங்கள். ஒரு வழியில் எடையை மையமாகக் கொளுக்கவும்.'
    }
  },
  {
    title: { en: 'Check Before You Go', ta: 'செயல்படுத்துவதற்கும் முன்பு சரிபாருங்கள்' },
    description: {
      en: 'Always verify stability before departing the harbor. A 2-minute check can save lives.',
      ta: 'கடல்கரையிலிருந்து வெளிபடும்முன் எப்போதும் மாறுபாட்டைச் சரிபார்க்கவும். 2 நிமிடங்கள் செலவிட்டு வாழ்கங்களை வாச்படுத்தலாம்.'
    }
  },
  {
    title: { en: 'Mind the Freeboard', ta: 'இலசை வீதத்தை கவனித்துரைக்கவும்' },
    description: {
      en: 'Keep enough freeboard (space between waterline and deck). Waves can swamp an overloaded craft.',
      ta: 'நீர்த்தியிலிருந்து திரைவண்டதுக்கு கூடுதல் இலசை இருக்கவும். அதிக எடை கொண்ட கப்பல்கள் அடைக்கலாம்.'
    }
  },
  {
    title: { en: 'Use the Calibration Feature', ta: 'கேலிபிரேஷன் அம்மன்றைப் பயன்படுத்துங்கள்' },
    description: {
      en: 'Calibrate with your real boat for accurate measurements. Store baselines for future trips.',
      ta: 'உங்கள் உண்மையான கப்பலுக்கு கேலிபிரேஷன் செய்யவும். எதிர்காலம் செய்யும் பயணங்களுக்கு மூலைகளை சேமிக்கவும்.'
    }
  }
];

const stabilityConcepts = [
  {
    concept: 'GM (Metacentric Height)',
    formula: 'GM = KB + BM - KG',
    explanation: {
      en: 'GM measures initial stability. Positive GM means the boat will right itself. Higher GM = stiffer, but harsher rolling.',
      ta: 'GM என்பது ஆரம்ப நிலைத்தன்மையை測�ிக்கிறது. நேதிநிலையில் GM எதிர்வடிவம். அதிக GM = நிலையான ஆனால் வீணாட்டம் �கடுமையானது.'
    }
  },
  {
    concept: 'Center of Gravity (KG)',
    formula: 'KG = Σ(weight × height) / Σ(weight)',
    explanation: {
      en: 'The vertical position of the weight center. Lower KG = more stable. Move heavy catches downward.',
      ta: 'எடை மையத்தின் விரிமாண இடம். கீழKG = மேற்கொள்ளல் மிக்கது. எடை நிறுக்கங்களை கீழே இடுங்கள்.'
    }
  },
  {
    concept: 'Righting Arm (GZ)',
    formula: 'GZ = GM × sin(θ)',
    explanation: {
      en: 'The lever arm creating the righting moment. GZ must stay positive up to 30-35° heel.',
      ta: 'நேர்மாற்றும் வலிமையை உருவாக்கும் லெவர். GZ 30-35° வரை நேதிநிலையில் இருக்க வேண்டும்.'
    }
  }
];

export function About({ currentLanguage, onBack, onOpenGallery, onOpenTutorial }: AboutProps): ReactNode {
  return (
    <LiquidWaterLayout backgroundVariant="calm" className="text-white">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        {/* Header */}
        <div className="flex flex-wrap justify-between items-center gap-3">
          <WaterButton variant="secondary" size="sm" onClick={onBack}>
            <ArrowLeft className="w-4 h-4" />
            <span>{t('back', currentLanguage)}</span>
          </WaterButton>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white">{t('about', currentLanguage)}</h1>
        </div>

        {/* Hero Section */}
        <WaterCard className="p-6 text-white space-y-3">
          <h2 className="text-xl font-extrabold flex items-center gap-2.5 text-white">
            <Shield className="w-5 h-5 text-sky-300" />
            <span>What is NeerVahak?</span>
          </h2>
          <p className="text-sm sm:text-base text-slate-100">
            NeerVahak (नीरवाहक) is an offline-capable Progressive Web App (PWA) that provides real-time vessel stability assessment for traditional Indian fishing craft.
          </p>
          <p className="text-sm text-sky-100/85">
            The name means &ldquo;stabilizer&rdquo; or &ldquo;balancer&rdquo;, reflecting our mission to keep fishing craft level and safe on the water.
          </p>
        </WaterCard>

        {/* The Problem */}
        <WaterCard className="p-6 text-white border-red-400/30 space-y-3">
          <h2 className="text-xl font-extrabold flex items-center gap-2.5 text-white">
            <AlertTriangle className="w-5 h-5 text-red-400" />
            <span>The Problem</span>
          </h2>
          <ul className="space-y-2.5 text-sm text-slate-100">
            <li>
              <strong className="text-white">400+ fishermen die annually</strong> from vessel capsizing (CMFRI / NCRB data).
            </li>
            <li>
              <strong className="text-white">Traditional craft have no stability charts</strong> — built by oral tradition rather than hydrostatic modeling.
            </li>
            <li>
              <strong className="text-white">Overloading is common</strong> — heavy catches, uneven placement, or sudden swells.
            </li>
            <li>
              <strong className="text-white">No simple warning system</strong> — capsizing can happen in seconds without warning.
            </li>
          </ul>
        </WaterCard>

        {/* Safety Tips */}
        <section className="space-y-4">
          <h2 className="text-xl font-extrabold text-white flex items-center gap-2.5">
            <Waves className="w-5 h-5 text-sky-300" />
            <span>Pre-Departure Safety Tips</span>
          </h2>
          <div className="grid md:grid-cols-2 gap-4">
            {safetyTips.map((tip, idx) => (
              <WaterCard key={idx} className="p-5 text-white space-y-2">
                <h3 className="font-bold text-base flex items-center gap-2 text-white m-0">
                  <Anchor className="w-4 h-4 text-sky-300 shrink-0" />
                  <span>{tip.title[currentLanguage as keyof typeof tip.title] || tip.title.en}</span>
                </h3>
                <p className="text-sm text-slate-200 mb-0">
                  {tip.description[currentLanguage as keyof typeof tip.description] || tip.description.en}
                </p>
              </WaterCard>
            ))}
          </div>
        </section>

        {/* Stability Concepts */}
        <section className="space-y-4">
          <h2 className="text-xl font-extrabold text-white flex items-center gap-2.5">
            <BarChart3 className="w-5 h-5 text-emerald-300" />
            <span>Key Stability Concepts</span>
          </h2>
          <div className="space-y-3">
            {stabilityConcepts.map((concept, idx) => (
              <WaterCard key={idx} className="p-5 text-white space-y-2">
                <h3 className="font-bold text-base text-white m-0">{concept.concept}</h3>
                <div className="text-xs sm:text-sm text-sky-100">
                  Formula:{' '}
                  <code className="bg-slate-950/75 border border-white/15 text-sky-200 px-2 py-0.5 rounded-lg font-mono">
                    {concept.formula}
                  </code>
                </div>
                <p className="text-sm text-slate-200 mb-0">
                  {concept.explanation[currentLanguage as keyof typeof concept.explanation] || concept.explanation.en}
                </p>
              </WaterCard>
            ))}
          </div>
        </section>

        {/* How It Works */}
        <WaterCard className="p-6 text-white space-y-3">
          <h2 className="text-xl font-extrabold flex items-center gap-2.5 text-white">
            <Settings className="w-5 h-5 text-amber-300" />
            <span>How It Works</span>
          </h2>
          <ol className="space-y-2.5 text-sm text-slate-100">
            <li>
              <strong className="text-white">Step 1: Select Your Boat</strong> — Choose from 8 traditional Indian craft types or create a custom profile.
            </li>
            <li>
              <strong className="text-white">Step 2: Enter Load Details</strong> — Add crew count, catch weight, fuel, ice, and gear with positions.
            </li>
            <li>
              <strong className="text-white">Step 3: Measure or Calculate</strong> — Use your phone&apos;s motion sensor or estimate from dimensions.
            </li>
            <li>
              <strong className="text-white">Step 4: Get Safety Verdict</strong> — Receive GO / CAUTION / STOP guidance from GM and Wolfson freeboard limits.
            </li>
          </ol>
        </WaterCard>

        {/* Craft Types Shown */}
        <section className="space-y-4">
          <h2 className="text-xl font-extrabold text-white">
            Supported Craft Types ({_boats.length})
          </h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {_boats.map((boat) => (
              <WaterCard key={boat.id} className="p-3.5 text-white flex items-center gap-3">
                <img
                  src={boat.image || '/boats/fishing-boat.png'}
                  alt={boat.name}
                  className="w-12 h-10 rounded-xl object-cover border border-white/15 shrink-0"
                />
                <div className="min-w-0">
                  <div className="font-bold text-sm text-white truncate">{boat.name}</div>
                  <div className="text-xs text-sky-200/85 truncate">{boat.region?.join(', ')}</div>
                </div>
              </WaterCard>
            ))}
          </div>
        </section>

        {/* Action Buttons */}
        <div className="flex flex-wrap gap-3">
          {onOpenGallery && (
            <WaterButton variant="primary" size="sm" onClick={onOpenGallery}>
              {t('gallery', currentLanguage)}
            </WaterButton>
          )}
          {onOpenTutorial && (
            <WaterButton variant="secondary" size="sm" onClick={onOpenTutorial}>
              {t('tutorial', currentLanguage)}
            </WaterButton>
          )}
        </div>
      </div>
    </LiquidWaterLayout>
  );
}