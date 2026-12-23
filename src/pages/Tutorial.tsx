/**
 * NeerVahak - Interactive Tutorial Page
 * Step-by-step pre-departure walkthrough in Daylight/Night maritime style.
 */

import { useState, type ReactNode } from 'react';
import {
  Home,
  Ship,
  Weight,
  Activity,
  Shield,
  CheckCircle,
  BarChart3,
  ArrowLeft,
  ArrowRight,
} from 'lucide-react';
import { SurfaceCard, ActionButton } from '../components';

interface TutorialProps {
  currentLanguage: string;
  onBack: () => void;
  onComplete: () => void;
}

const tutorialSteps = [
  {
    id: 'welcome',
    title: { en: 'Welcome to NeerVahak', ta: 'வரவேற்பு!' },
    description: {
      en: 'NeerVahak helps you check vessel stability before fishing trips. Follow this short guide to get started.',
      ta: 'NeerVahak உங்கள் பயணங்களுக்கு முன் கப்பல் நிலைத்தன்மையைச் சரிபார்க்க உதவுகிறது.',
    },
    tip: 'This app works 100% offline. No internet or cellular connection needed.',
    icon: Home,
  },
  {
    id: 'select',
    title: { en: 'Step 1: Select Your Boat', ta: 'படி 1: உங்கள் கப்பலை தேர்ந்தெடுக்கவும்' },
    description: {
      en: 'Choose from 8 traditional Indian craft types or create a custom profile in Hull Studio.',
      ta: '8 பாரம்பரிய இந்திய கப்பல் வகைகளில் இருந்து தேர்ந்தெடுக்கவும்.',
    },
    tip: 'Check the Region Guide to find the common craft used along your coast.',
    icon: Ship,
  },
  {
    id: 'load',
    title: { en: 'Step 2: Enter Load Details', ta: 'படி 2: எடை விவரங்களைப் பதிவு செய்யவும்' },
    description: {
      en: 'Add crew count, catch weight, fuel, ice, and gear. Choose Port, Center, or Starboard placement.',
      ta: 'குழுவினர், மீன் எடை, எரிபொருள், பனி மற்றும் கருவிகளைச் சேர்க்கவும்.',
    },
    tip: 'Enable loose catch or bilge water if water is sloshing on deck or below.',
    icon: Weight,
  },
  {
    id: 'measure',
    title: { en: 'Step 3: Measure or Calculate', ta: 'படி 3: அளவிடவும் அல்லது கணக்கிடவும்' },
    description: {
      en: 'Use phone sensors for live roll period measurement or continue with calculated stability.',
      ta: 'நேரடி ரோல் காலத்தை அளவிட போன் சென்ஸார்களைப் பயன்படுத்தவும்.',
    },
    tip: 'Place your phone flat on the deck for accurate sensor measurements.',
    icon: Activity,
  },
  {
    id: 'check',
    title: { en: 'Step 4: Review Results', ta: 'படி 4: முடிவைப் பாருங்கள்' },
    description: {
      en: 'Check GM, freeboard, and stability verdict. Green = Safe, Amber = Caution, Red = Danger.',
      ta: 'GM, இலசை மற்றும் நிலைத்தன்மை முடிவைச் சரிபாருங்கள்.',
    },
    tip: 'Always check wind, wave height, and tide alerts alongside your stability result.',
    icon: Shield,
  },
  {
    id: 'details',
    title: { en: 'Step 5: View Technical Details', ta: 'படி 5: தொழில்நுட்ப விவரங்கள்' },
    description: {
      en: 'Expand Technical / Naval Details for Wolfson freeboard, GZ curves, and CSV export.',
      ta: 'GZ வளைவு மற்றும் CSV ஏற்றுமதிக்காக தொழில்நுட்ப விவரங்களைப் பாருங்கள்.',
    },
    tip: 'Exported CSV files can be shared with captains or harbor safety officers.',
    icon: CheckCircle,
  },
  {
    id: 'advanced',
    title: { en: 'Step 6: Advanced Analysis', ta: 'படி 6: மேம்பட்ட நிலைத்தன்மை' },
    description: {
      en: 'Use Advanced Stability and Hull Studio for what-if tests, IMO criteria, and custom hulls.',
      ta: 'What-if மற்றும் IMO விதிமுறை சரிபார்ப்பிற்கு மேம்பட்ட பக்கத்தைப் பயன்படுத்தவும்.',
    },
    tip: 'Test raising cargo weight to see how high top-loads reduce righting stability.',
    icon: BarChart3,
  },
];

export function Tutorial({ currentLanguage, onBack, onComplete }: TutorialProps): ReactNode {
  const [currentStep, setCurrentStep] = useState(0);
  const [completed, setCompleted] = useState(false);

  const step = tutorialSteps[currentStep];
  const Icon = step.icon;

  if (completed) {
    return (
      <div className="max-w-lg mx-auto py-6">
        <SurfaceCard tone="safe" padding="lg" className="text-center space-y-4">
          <CheckCircle className="w-12 h-12 mx-auto" />
          <h1 className="text-2xl font-bold m-0 text-current">Tutorial Complete</h1>
          <p className="text-sm m-0 text-current opacity-90">
            You are ready to run pre-departure stability checks with NeerVahak.
          </p>
          <div className="flex flex-col gap-2 pt-2">
            <ActionButton variant="safe" size="lg" fullWidth onClick={onComplete}>
              Start Using NeerVahak
            </ActionButton>
            <ActionButton
              variant="outline"
              size="sm"
              fullWidth
              onClick={() => {
                setCurrentStep(0);
                setCompleted(false);
              }}
              className="bg-[#FFFFFF] dark:bg-[#132236]"
            >
              Review Tutorial
            </ActionButton>
          </div>
        </SurfaceCard>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto space-y-5">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold m-0 text-[#0F172A] dark:text-[#F8FAFC]">Tutorial</h1>
          <p className="text-xs font-mono font-bold text-[#475569] dark:text-[#CBD5E1] m-0 mt-0.5 tabular-nums">
            Step {currentStep + 1} of {tutorialSteps.length}
          </p>
        </div>
        <ActionButton variant="outline" size="sm" onClick={onBack}>
          <ArrowLeft className="w-4 h-4" />
          <span>Back</span>
        </ActionButton>
      </div>

      {/* Progress Bar */}
      <div className="h-2 w-full rounded-full bg-[#E2E8F0] dark:bg-[#1B2F48] overflow-hidden">
        <div
          className="h-full bg-[#0369A1] dark:bg-[#38BDF8] transition-all duration-200"
          style={{ width: `${((currentStep + 1) / tutorialSteps.length) * 100}%` }}
        />
      </div>

      <SurfaceCard padding="lg" className="space-y-5">
        <div className="text-center space-y-3">
          <div className="w-16 h-16 rounded-xl bg-[#E0F2FE] dark:bg-[#0C4A6E] text-[#0369A1] dark:text-[#7DD3FC] border border-[#0369A1]/30 flex items-center justify-center mx-auto">
            <Icon className="w-8 h-8" />
          </div>
          <h2 className="text-xl sm:text-2xl font-bold m-0 text-[#0F172A] dark:text-[#F8FAFC]">
            {step.title[currentLanguage as keyof typeof step.title] || step.title.en}
          </h2>
          <p className="text-sm sm:text-base text-[#475569] dark:text-[#CBD5E1] max-w-lg mx-auto m-0">
            {step.description[currentLanguage as keyof typeof step.description] || step.description.en}
          </p>
        </div>

        <SurfaceCard tone="info" padding="sm">
          <div className="flex items-start gap-2 text-sm">
            <Shield className="w-4 h-4 shrink-0 mt-0.5" />
            <div>
              <strong>Quick Tip: </strong>
              {step.tip}
            </div>
          </div>
        </SurfaceCard>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#CBD5E1] dark:border-[#263B54]">
          <ActionButton
            variant="outline"
            size="sm"
            disabled={currentStep === 0}
            onClick={() => setCurrentStep((s) => Math.max(0, s - 1))}
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Previous</span>
          </ActionButton>

          <ActionButton variant="ghost" size="sm" onClick={onComplete}>
            Skip Tutorial
          </ActionButton>

          <ActionButton
            variant="primary"
            size="md"
            onClick={() => {
              if (currentStep < tutorialSteps.length - 1) {
                setCurrentStep((s) => s + 1);
              } else {
                setCompleted(true);
              }
            }}
          >
            <span>{currentStep === tutorialSteps.length - 1 ? 'Finish' : 'Next'}</span>
            <ArrowRight className="w-4 h-4" />
          </ActionButton>
        </div>
      </SurfaceCard>
    </div>
  );
}
