/**
 * NeerVahak - Interactive Tutorial Page
 * Guided tour for first-time users
 */

import { useState, type ReactNode } from 'react';
import { Home, Ship, Weight, Activity, Shield, CheckCircle, BarChart3 } from 'lucide-react';
import { LiquidWaterBackground } from '../components/LiquidWaterBackground';

interface TutorialProps {
  currentLanguage: string;
  onBack: () => void;
  onComplete: () => void;
}

const tutorialSteps = [
  {
    id: 'welcome',
    title: { en: 'Welcome!', ta: 'வரவேற்பு!' },
    description: {
      en: 'NeerVahak helps you check vessel stability before fishing trips. Follow this guide to get started.',
      ta: 'NeerVahak உங்கள் மன பயணங்களுக்கு முன் எண்ணக் கப்பல் நிலைத்தன்மையைச் சரிபார்க்கவும் உதவுகிறது. இந்த வழிமுறையை பின்பற்றி தொடங்குங்கள்.'
    },
    icon: Home
  },
  {
    id: 'select',
    title: { en: 'Step 1: Select Your Boat', ta: 'படி 1: உங்கள் கப்பலை தேர்ந்தெடுக்கவும்' },
    description: {
      en: 'Choose from 8 traditional Indian craft types or create a custom profile in CAD Studio.',
      ta: '8 பாரம்பரிய இந்திய கப்பல் வகைகளில் இருந்து தேர்ந்தெடுக்கவும் அல்லது CAD Studioஇல் தனிப்பயன் தகவதை உருவாக்கவும்.'
    },
    icon: Ship
  },
  {
    id: 'load',
    title: { en: 'Step 2: Enter Load Details', ta: 'படி 2: எடை விவரங்களைப் பொறுக்கவும்' },
    description: {
      en: 'Add crew count, catch weight, fuel, ice, and gear. Position items correctly on the boat.',
      ta: 'கலைவாணிகள் எண்ணம், வீட்டு எடை, தேவே, ஊர் மற்றும் கருவிகளைச் சேர்க்கவும். பொருட்களை கப்பலில் சரியான இடத்தில் இடுங்கள்.'
    },
    icon: Weight
  },
  {
    id: 'measure',
    title: { en: 'Step 3: Measure or Calculate', ta: 'படி 3: அளிக்கவும் அல்லது கணக்கிடவும்' },
    description: {
      en: 'Use phone sensors for live roll period measurement or estimate from dimensions. Calibration gives best accuracy.',
      ta: '஫ோன் சென்ஸார்களைப் பயன்படுத்தி நேர்மாறு வளைவு பரிமாணத்தைப் பொறுக்கவும் இல்லாத் வரை மதிப்பிடவும். கேலிபிரேஷன் உத்யம துல்லியத்தை வழங்கும்.'
    },
    icon: Activity
  },
  {
    id: 'check',
    title: { en: 'Step 4: Review Results', ta: 'படி 4: முடிவைப் பாருங்கள்' },
    description: {
      en: 'Check GM, freeboard, and stability verdict. Green = Safe, Amber = Caution, Red = Danger.',
      ta: 'GM, இலசை மற்றும் நிலைத்தன்மை வாக்குச்சொலையைச் சரிபாருங்கள். பச்சை = பாதுகாப்பு, ஆம்பர் = எச்சரிக்கை, சிவயா = அபாயம்.'
    },
    icon: Shield
  },
  {
    id: 'details',
    title: { en: 'Step 5: View Technical Details', ta: 'படி 5: தொழில்நுட்ப விவரங்களைப் பாருங்கள்' },
    description: {
      en: 'Tap "Show Math" to see formulas, GZ curve, and hull marks. Export as CSV for your records.',
      ta: '"Show Math"க்கு தடிக்கவும் வெடிக்கி, GZ வளைவை மற்றும் கப்பல் மெக்களைப் பாருங்கள். வரிகளுக்காக CSVஆக ஏற்றுமதி செய்யவும்.'
    },
    icon: CheckCircle
  },
  {
    id: 'advanced',
    title: { en: 'Step 6: Try Advanced Features', ta: 'படி 6: மேம்பட்ட அம்சங்களை முயற்சிக்கவும்' },
    description: {
      en: 'Use Advanced Stability for what-if analysis, IMO criteria checking, and live 3D preview.',
      ta: 'What-if விரலாக்கம், IMO விதிமுறைகள் பரிஶோதனை, மற்றும் நேர்மாறு 3D பார்வைக்கு மேம்பட்ட நிலைத்தன்மையைப் பயன்படுத்தவும்.'
    },
    icon: BarChart3
  }
];

export function Tutorial({ currentLanguage, onBack, onComplete }: TutorialProps): ReactNode {
  const [currentStep, setCurrentStep] = useState(0);
  const [completed, setCompleted] = useState(false);

  const handleNext = () => {
    if (currentStep < tutorialSteps.length - 1) {
      setCurrentStep(currentStep + 1);
    } else {
      setCompleted(true);
    }
  };

  const handleBack = () => {
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1);
    }
  };

  const handleSkip = () => {
    onComplete();
  };

  const step = tutorialSteps[currentStep];
  const Icon = step.icon;

  if (completed) {
    return (
      <div className="relative min-h-screen bg-[#041627] text-white flex items-center justify-center overflow-x-hidden">
        <div className="fixed inset-0 z-0 pointer-events-none" aria-hidden="true">
          <LiquidWaterBackground variant="calm" />
        </div>
        <div className="relative z-10 max-w-md mx-auto px-4 sm:px-6 lg:px-8 py-6 text-center liquid-glass-ocean rounded-3xl">
          <div className="w-16 h-16 bg-emerald-500/20 border border-emerald-400/40 rounded-full flex items-center justify-center mx-auto mb-4">
            <CheckCircle className="w-8 h-8 text-emerald-300" />
          </div>
          <h2 className="text-2xl font-extrabold text-white mb-3">Tutorial Complete!</h2>
          <p className="text-slate-100 mb-6">
            You&apos;ve learned the basics of using NeerVahak for safe fishing.
          </p>
          <button
            type="button"
            onClick={onComplete}
            className="btn btn-primary btn-large"
          >
            Start Using NeerVahak
          </button>
          <button
            type="button"
            onClick={() => {
              setCurrentStep(0);
              setCompleted(false);
            }}
            className="block mx-auto mt-3 text-sm text-sky-200 hover:underline"
          >
            Review Tutorial
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="relative min-h-screen bg-[#041627] text-white overflow-x-hidden">
      <div className="fixed inset-0 z-0 pointer-events-none" aria-hidden="true">
        <LiquidWaterBackground variant="calm" />
      </div>
      <div className="relative z-10 max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {/* Progress */}
        <div className="flex justify-between items-center mb-6">
          <button
            className="btn btn-outline btn-sm flex items-center gap-2"
            onClick={onBack}
          >
            ← Back
          </button>
          <h1 className="text-2xl font-bold">Tutorial</h1>
        </div>

        {/* Step Content */}
        <div className="space-y-6">
          {/* Step Header */}
          <div className="text-center space-y-4">
            <div className="w-20 h-20 bg-cyan-500/20 border border-cyan-300/35 rounded-full flex items-center justify-center mx-auto mb-4">
              <Icon className="w-10 h-10 text-cyan-300" />
            </div>
            <h2 className="text-2xl font-bold text-white">
              {step.title[currentLanguage as keyof typeof step.title] || step.title.en}
            </h2>
            <p className="text-slate-200 max-w-lg mx-auto text-balance">
              {step.description[currentLanguage as keyof typeof step.description] || step.description.en}
            </p>
          </div>

          {/* Step-specific tips */}
          <div className="liquid-glass-ocean border border-cyan-300/30 rounded-2xl p-5 mb-6 text-white">
            <h3 className="font-bold text-sm text-white mb-2 flex items-center gap-2">
              <Shield className="w-4 h-4 text-cyan-300" />
              Quick Tip
            </h3>
            {currentStep === 0 && (
              <p className="text-sm text-muted-light">
                This app works 100% offline. No internet or cellular connection needed.
              </p>
            )}
            {currentStep === 1 && (
              <p className="text-sm text-muted-light">
                Long press a craft type to see regional variants and local names.
              </p>
            )}
            {currentStep === 2 && (
              <p className="text-sm text-muted-light">
                Tap the position dots on items to adjust their placement in 3D.
              </p>
            )}
            {currentStep === 3 && (
              <p className="text-sm text-muted-light">
                Place your phone flat on the deck for accurate sensor measurements.
              </p>
            )}
            {currentStep === 4 && (
              <p className="text-sm text-muted-light">
                A safe GM (&gt; 0.3m) means you can confidently depart. Check waves and wind too!
              </p>
            )}
            {currentStep === 5 && (
              <p className="text-sm text-muted-light">
                Export CSV files can be shared with boat captains or safety officers.
              </p>
            )}
            {currentStep === 6 && (
              <p className="text-sm text-muted-light">
                Try moving weight around in Advanced to see how it affects stability.
              </p>
            )}
          </div>
        </div>

        {/* Navigation */}
        <div className="flex gap-3">
          <button
            type="button"
            onClick={handleBack}
            disabled={currentStep === 0}
            className="btn btn-outline btn-sm"
          >
            Back
          </button>
          <button
            type="button"
            onClick={handleSkip}
            className="btn btn-outline btn-sm text-sm"
          >
            Skip Tutorial
          </button>
          <button
            type="button"
            onClick={handleNext}
            className="btn btn-primary btn-sm flex items-center gap-2"
          >
            {currentStep === tutorialSteps.length - 1 ? 'Finish' : 'Next'}
            {currentStep === tutorialSteps.length - 1 ? '' : '→'}
          </button>
        </div>
      </div>
    </div>
  );
}