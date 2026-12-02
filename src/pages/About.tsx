/**
 * NeerVahak - About / Learn Page
 * Educational content about vessel stability, safety tips, and how to use the app
 */

import type { ReactNode } from 'react';
import { boats } from '../data/boats.json';
import type { BoatSpec } from '../engine/types';
import { Waves, Anchor, AlertTriangle, Shield, Settings, BarChart3 } from 'lucide-react';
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
    <div className="min-h-screen bg-bg-light dark:bg-bg-dark text-fg-light dark:text-fg-dark">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {/* Header */}
        <div className="flex justify-between items-center mb-6">
          <button
            className="btn btn-outline btn-sm flex items-center gap-2"
            onClick={onBack}
          >
            ← {t('back', currentLanguage)}
          </button>
          <h1 className="text-2xl font-bold">{t('about', currentLanguage)}</h1>
        </div>

        {/* Hero Section */}
        <section className="bg-card-light dark:bg-card-dark border border-border-light dark:border-border-dark rounded-2xl p-6 mb-6">
          <h2 className="text-xl font-bold mb-3 flex items-center gap-2">
            <Shield className="w-5 h-5 text-sky-600" />
            What is NeerVahak?
          </h2>
          <p className="text-muted-light dark:text-muted-dark mb-3">
            NeerVahak (नीरवाहक) is an offline-capable Progressive Web App (PWA) that provides real-time vessel stability assessment for traditional Indian fishing craft.
          </p>
          <p className="text-sm text-muted-light dark:text-muted-dark">
            The name means "stabilizer" or "balancer" in Hindi/Urdu, reflecting our mission to keep fishing crafts level and safe on the water.
          </p>
        </section>

        {/* The Problem */}
        <section className="bg-card-light dark:bg-card-dark border border-border-light dark:border-border-dark rounded-2xl p-6 mb-6">
          <h2 className="text-xl font-bold mb-3 flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-red-600 dark:text-red-400" />
            The Problem
          </h2>
          <ul className="space-y-2 text-sm text-muted-light dark:text-muted-dark">
            <li>
              <strong>400+ fishermen die annually</strong> from vessel capsizing (CMFRI/NCRB data)
            </li>
            <li>
              <strong>Traditional craft have no stability calculations</strong> - built by oral tradition, not engineering
            </li>
            <li>
              <strong>Overloading is common</strong> - too many catches, uneven distribution, sudden weather changes
            </li>
            <li>
              <strong>No warning systems</strong> - capsizing can happen in seconds with no prior indication
            </li>
          </ul>
        </section>

        {/* Safety Tips */}
        <section className="mb-6">
          <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
            <Waves className="w-5 h-5 text-sky-600" />
            Pre-Departure Safety Tips
          </h2>
          <div className="grid md:grid-cols-2 gap-4">
            {safetyTips.map((tip, idx) => (
              <div key={idx} className="bg-card-light dark:bg-card-dark border border-border-light dark:border-border-dark rounded-xl p-4">
                <h3 className="font-semibold text-sm mb-2 flex items-center gap-2">
                  <Anchor className="w-4 h-4 text-sky-500" />
                  <span className="text-foreground">{tip.title[currentLanguage as keyof typeof tip.title] || tip.title.en}</span>
                </h3>
                <p className="text-xs text-muted-light dark:text-muted-dark">
                  {tip.description[currentLanguage as keyof typeof tip.description] || tip.description.en}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Stability Concepts */}
        <section className="mb-6">
          <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-emerald-600" />
            Key Stability Concepts
          </h2>
          <div className="space-y-4">
            {stabilityConcepts.map((concept, idx) => (
              <div key={idx} className="bg-card-light dark:bg-card-dark border border-border-light dark:border-border-dark rounded-xl p-4">
                <h3 className="font-semibold mb-2">{concept.concept}</h3>
                <div className="text-sm text-muted-light dark:text-muted-dark mb-2">
                  Formula: <code className="bg-bg-light dark:bg-navy-900 px-1.5 py-0.5 rounded font-mono">{concept.formula}</code>
                </div>
                <p className="text-xs text-muted-light dark:text-muted-dark">
                  {concept.explanation[currentLanguage as keyof typeof concept.explanation] || concept.explanation.en}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* How It Works */}
        <section className="bg-card-light dark:bg-card-dark border border-border-light dark:border-border-dark rounded-2xl p-6 mb-6">
          <h2 className="text-xl font-bold mb-3 flex items-center gap-2">
            <Settings className="w-5 h-5 text-amber-600" />
            How It Works
          </h2>
          <ol className="space-y-3 text-sm text-muted-light dark:text-muted-dark">
            <li>
              <strong>Step 1: Select Your Boat</strong> – Choose from 8 traditional Indian craft types or create a custom profile
            </li>
            <li>
              <strong>Step 2: Enter Load Details</strong> – Add crew count, catch weight, fuel, ice, and gear with positions
            </li>
            <li>
              <strong>Step 3: Measure or Calculate</strong> – Use your phone's sensors for real roll period or estimate from dimensions
            </li>
            <li>
              <strong>Step 4: Get Safety Verdict</strong> – Receive GO/NO-GO guidance based on GM, Wolfson freeboard, and stability criteria
            </li>
          </ol>
        </section>

        {/* Craft Types Shown */}
        <section className="mb-6">
          <h2 className="text-xl font-bold mb-4">Supported Craft Types ({_boats.length})</h2>
          <div className="grid md:grid-cols-2 gap-3">
            {_boats.map((boat) => (
              <div key={boat.id} className="bg-bg-light dark:bg-navy-900 border border-border-light dark:border-border-dark rounded-lg p-3">
                <div className="font-semibold text-sm">{boat.name}</div>
                <div className="text-xs text-muted-light">{boat.region?.join(', ')}</div>
              </div>
            ))}
          </div>
        </section>

        {/* Action Buttons */}
        <div className="flex flex-wrap gap-3">
          {onOpenGallery && (
            <button
              type="button"
              onClick={onOpenGallery}
              className="btn btn-outline btn-sm flex items-center gap-2"
            >
              Boat Gallery
            </button>
          )}
          {onOpenTutorial && (
            <button
              type="button"
              onClick={onOpenTutorial}
              className="btn btn-outline btn-sm flex items-center gap-2"
            >
              Interactive Tutorial
            </button>
          )}
          <button
            type="button"
            onClick={() => window.open('https://github.com/neervahak/neervahak', '_blank')}
            className="btn btn-outline btn-sm"
          >
            View on GitHub
          </button>
        </div>
      </div>
    </div>
  );
}