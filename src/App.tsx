/**
 * NeerVahak - Main App with Hash-based Routing
 * PWA-ready URL routing for all 14 pages wrapped in unified AppShell
 */

import { lazy, Suspense, useState, useEffect, useMemo } from 'react';
import { Home } from './pages/Home';
import { Check } from './pages/Check';
import { AppShell, type AppRoute } from './components/layout/AppShell';
import {
  VoiceOnboardingGuide,
  shouldAutoOpenVoiceGuide,
} from './components/VoiceOnboardingGuide';
import { useRollPeriod } from './hooks/useRollPeriod';
import { calculatePhysics, estimateGMFromRollPeriod, fuseGM } from './engine/physics';
import type { BoatSpec, LoadState, PhysicsResult } from './engine/types';
import {
  loadSavedLanguage,
  normalizeLangCode,
  speakWithFallback,
  switchVoicePack,
  type LangCode,
} from './utils/voice';
import { loadCustomBoats } from './utils/storage';
import { boats } from './data/boats.json';
import type { ReactNode } from 'react';

const DemoMode = lazy(() => import('./pages/DemoMode').then((m) => ({ default: m.DemoMode })));
const Details = lazy(() => import('./pages/Details').then((m) => ({ default: m.Details })));
const Calibrate = lazy(() => import('./pages/Calibrate').then((m) => ({ default: m.Calibrate })));
const AdvancedStability = lazy(() => import('./pages/AdvancedStability').then((m) => ({ default: m.AdvancedStability })));
const HullStudio = lazy(() => import('./pages/HullStudio').then((m) => ({ default: m.HullStudio })));
const About = lazy(() => import('./pages/About').then((m) => ({ default: m.About })));
const BoatGallery = lazy(() => import('./pages/BoatGallery').then((m) => ({ default: m.BoatGallery })));
const FAQ = lazy(() => import('./pages/FAQ').then((m) => ({ default: m.FAQ })));
const History = lazy(() => import('./pages/History').then((m) => ({ default: m.History })));
const Contact = lazy(() => import('./pages/Contact').then((m) => ({ default: m.Contact })));
const Tutorial = lazy(() => import('./pages/Tutorial').then((m) => ({ default: m.Tutorial })));
const RegionGuide = lazy(() => import('./pages/RegionGuide').then((m) => ({ default: m.RegionGuide })));

const _boats = boats as unknown as BoatSpec[];

const EMPTY_LOAD: LoadState = {
  items: [],
  totalWeight: 0,
  totalCatchWeight: 0,
  totalCrewWeight: 0,
  totalFuelWeight: 0,
  totalGearWeight: 0,
  totalIceWeight: 0,
  freeSurfaceOptions: {
    looseCatchOnDeck: false,
    bilgeWaterDepthCm: 0,
  },
};

// Hash router map (all 14 existing routes preserved)
const routeMap: Record<string, AppRoute> = {
  '': 'home',
  '#/': 'home',
  '#/check': 'check',
  '#/demo': 'demo',
  '#/details': 'details',
  '#/calibrate': 'calibrate',
  '#/advanced': 'advanced',
  '#/studio': 'studio',
  '#/about': 'about',
  '#/gallery': 'gallery',
  '#/faq': 'faq',
  '#/history': 'history',
  '#/contact': 'contact',
  '#/tutorial': 'tutorial',
  '#/region': 'region',
};

function getPhaseFromHash(): AppRoute {
  const hash = window.location.hash || '#/';
  return routeMap[hash] || 'home';
}

function setHash(phase: AppRoute) {
  const hash = `#/${phase === 'home' ? '' : phase}`;
  window.history.pushState(null, '', hash);
}

export function App(): ReactNode {
  const [currentLanguage, setCurrentLanguage] = useState<LangCode>(() => loadSavedLanguage());
  const [selectedBoat, setSelectedBoat] = useState<BoatSpec | null>(() => {
    try {
      const savedId = localStorage.getItem('neervahak_last_boat');
      return _boats.find((b) => b.id === savedId) ?? _boats[0];
    } catch {
      return _boats[0];
    }
  });

  useEffect(() => {
    document.documentElement.lang = currentLanguage;
  }, [currentLanguage]);

  const handleLanguageChange = (lang: string, announce = true) => {
    const next = normalizeLangCode(lang);
    setCurrentLanguage(next);
    void switchVoicePack(next, announce);
  };

  const [load, setLoad] = useState<LoadState>(EMPTY_LOAD);
  const [calibratedGM, setCalibratedGM] = useState<{ gm: number; confidence: number } | null>(null);
  const [customBoats, setCustomBoats] = useState<BoatSpec[]>([]);

  // URL routing
  const [currentPhase, setCurrentPhase] = useState<AppRoute>(getPhaseFromHash);
  const [showCalibration, setShowCalibration] = useState(false);
  const [showVoiceGuide, setShowVoiceGuide] = useState<boolean>(() => shouldAutoOpenVoiceGuide());

  // Browser Back button handling
  useEffect(() => {
    const handlePopState = () => {
      setCurrentPhase(getPhaseFromHash());
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  // Sync phase changes to URL and remember selected boat
  useEffect(() => {
    setHash(currentPhase);
  }, [currentPhase]);

  useEffect(() => {
    if (!selectedBoat) return;
    try {
      localStorage.setItem('neervahak_last_boat', selectedBoat.id);
    } catch {
      // Ignore storage failures
    }
  }, [selectedBoat]);

  const refreshCustomBoats = () => {
    loadCustomBoats()
      .then(setCustomBoats)
      .catch(() => {});
  };

  useEffect(() => {
    refreshCustomBoats();
  }, []);

  // Sensor integration
  const rollPeriodResult = useRollPeriod(showCalibration, 30000);

  const activeBoat = selectedBoat ?? _boats[0];

  const currentPhysics = useMemo<PhysicsResult | null>(() => {
    if (!activeBoat) return null;

    const basePhysics = calculatePhysics(activeBoat, load);

    if (calibratedGM && calibratedGM.confidence > 0.3) {
      const { fusedGM } = fuseGM(basePhysics.GM, calibratedGM.gm, calibratedGM.confidence);
      return {
        ...basePhysics,
        GM: fusedGM,
        confidence: calibratedGM.confidence,
        GM_measured: calibratedGM.gm,
      };
    }

    if (rollPeriodResult.period && rollPeriodResult.confidence > 0.5) {
      const measuredGM = estimateGMFromRollPeriod(rollPeriodResult.period, activeBoat.B);
      const { fusedGM } = fuseGM(basePhysics.GM, measuredGM, rollPeriodResult.confidence);
      return {
        ...basePhysics,
        GM: fusedGM,
        confidence: rollPeriodResult.confidence,
        GM_measured: measuredGM,
      };
    }

    return basePhysics;
  }, [activeBoat, load, calibratedGM, rollPeriodResult.period, rollPeriodResult.confidence]);

  const calibrationComplete =
    calibratedGM !== null || (rollPeriodResult.confidence > 0.7 && rollPeriodResult.period !== null);

  // Trigger voice alert on verdict change after calibration
  useEffect(() => {
    if (currentPhysics && calibrationComplete) {
      void speakWithFallback(currentPhysics.verdict, currentLanguage);
    }
  }, [currentPhysics, currentLanguage, calibrationComplete]);

  const handleLoadChange = (newLoad: LoadState) => {
    setLoad(newLoad);
  };

  const handleStartCalibration = () => {
    setShowCalibration(true);
    rollPeriodResult.startCalibration();
  };

  const handleStopCalibration = () => {
    rollPeriodResult.stopCalibration();
    setShowCalibration(false);
  };

  const handleCalibrationComplete = (measuredGM: number, confidence: number) => {
    setShowCalibration(false);
    setCalibratedGM({ gm: measuredGM, confidence });
    setCurrentPhase('check');
  };

  const handleDemoScenario = (boat: BoatSpec, demoLoad: LoadState) => {
    setSelectedBoat(boat);
    setLoad(demoLoad);
    setCalibratedGM(null);
    setCurrentPhase('check');
  };

  return (
    <>
    <AppShell
      currentRoute={currentPhase}
      onNavigate={(route) => setCurrentPhase(route)}
      currentLanguage={currentLanguage}
      onLanguageChange={handleLanguageChange}
      selectedBoatName={activeBoat?.nameLocal?.[currentLanguage] || activeBoat?.name}
      onOpenGuide={() => setShowVoiceGuide(true)}
    >
      {currentPhase === 'home' && (
        <Home
          currentLanguage={currentLanguage}
          selectedBoat={activeBoat}
          onSelectBoat={(boat) => {
            setSelectedBoat(boat);
            setCalibratedGM(null);
            setCurrentPhase('check');
          }}
          onStartCheck={() => setCurrentPhase('check')}
          onOpenGuide={() => setShowVoiceGuide(true)}
          onOpenDemo={() => setCurrentPhase('demo')}
          onOpenStudio={() => setCurrentPhase('studio')}
          onOpenAbout={() => setCurrentPhase('about')}
          onOpenGallery={() => setCurrentPhase('gallery')}
          onOpenFAQ={() => setCurrentPhase('faq')}
          onOpenHistory={() => setCurrentPhase('history')}
          onOpenRegionGuide={() => setCurrentPhase('region')}
          customBoats={customBoats}
        />
      )}

      {currentPhase === 'check' && activeBoat && currentPhysics && (
        <Check
          currentLanguage={currentLanguage}
          onBack={() => setCurrentPhase('home')}
          boat={activeBoat}
          load={load}
          physics={currentPhysics}
          showCalibration={showCalibration}
          calibrationComplete={calibrationComplete}
          onCalibrationStart={handleStartCalibration}
          onCalibrationStop={handleStopCalibration}
          showDemoMode={() => setCurrentPhase('demo')}
          onLoadChange={handleLoadChange}
          showDetails={() => setCurrentPhase('details')}
          showAdvanced={() => setCurrentPhase('advanced')}
          showCalibratePage={() => setCurrentPhase('calibrate')}
          onChangeBoat={() => setCurrentPhase('gallery')}
        />
      )}

      <Suspense
        fallback={
          <div className="min-h-[40vh] flex items-center justify-center text-[#0369A1] dark:text-[#7DD3FC] text-sm font-semibold">
            Loading…
          </div>
        }
      >
        {currentPhase === 'demo' && (
          <DemoMode
            currentLanguage={currentLanguage}
            onBack={() => setCurrentPhase(selectedBoat ? 'check' : 'home')}
            onScenarioSelect={handleDemoScenario}
          />
        )}

        {currentPhase === 'details' && activeBoat && currentPhysics && (
          <Details
            physics={currentPhysics}
            boat={activeBoat}
            load={load}
            currentLanguage={currentLanguage}
            onBack={() => setCurrentPhase('check')}
            onAdvanced={() => setCurrentPhase('advanced')}
            onOpenStudio={() => setCurrentPhase('studio')}
          />
        )}

        {currentPhase === 'studio' && (
          <HullStudio
            initialBoat={activeBoat}
            customBoats={customBoats}
            onCustomBoatsChanged={refreshCustomBoats}
            onUseInCheck={(prototypeBoat) => {
              setSelectedBoat(prototypeBoat);
              setCalibratedGM(null);
              setCurrentPhase('check');
            }}
            onBack={() => setCurrentPhase(selectedBoat ? 'check' : 'home')}
          />
        )}

        {currentPhase === 'calibrate' && activeBoat && currentPhysics && (
          <Calibrate
            boat={activeBoat}
            load={load}
            physics={currentPhysics}
            currentLanguage={currentLanguage}
            onComplete={handleCalibrationComplete}
            onCancel={() => {
              setShowCalibration(false);
              setCurrentPhase('check');
            }}
          />
        )}

        {currentPhase === 'advanced' && activeBoat && currentPhysics && (
          <AdvancedStability
            physics={currentPhysics}
            boat={activeBoat}
            load={load}
            currentLanguage={currentLanguage}
            onBack={() => setCurrentPhase('check')}
          />
        )}

        {currentPhase === 'about' && (
          <About
            currentLanguage={currentLanguage}
            onBack={() => setCurrentPhase('home')}
            onOpenGallery={() => setCurrentPhase('gallery')}
            onOpenTutorial={() => setCurrentPhase('tutorial')}
          />
        )}

        {currentPhase === 'gallery' && (
          <BoatGallery
            currentLanguage={currentLanguage}
            onBack={() => setCurrentPhase('home')}
            onSelectBoat={(boat) => {
              setSelectedBoat(boat);
              setCalibratedGM(null);
              setCurrentPhase('check');
            }}
          />
        )}

        {currentPhase === 'faq' && (
          <FAQ currentLanguage={currentLanguage} onBack={() => setCurrentPhase('home')} />
        )}

        {currentPhase === 'history' && (
          <History
            currentLanguage={currentLanguage}
            onBack={() => setCurrentPhase('home')}
            onSelectSession={(session) => {
              const boat = _boats.find((b) => b.id === session.boatId);
              if (boat) {
                setSelectedBoat(boat);
                setLoad(session.load);
                setCalibratedGM({ gm: session.physics.GM, confidence: 1 });
                setCurrentPhase('details');
              } else {
                setCurrentPhase('home');
              }
            }}
          />
        )}

        {currentPhase === 'contact' && (
          <Contact currentLanguage={currentLanguage} onBack={() => setCurrentPhase('home')} />
        )}

        {currentPhase === 'tutorial' && (
          <Tutorial
            currentLanguage={currentLanguage}
            onBack={() => setCurrentPhase('home')}
            onComplete={() => setCurrentPhase('home')}
          />
        )}

        {currentPhase === 'region' && (
          <RegionGuide
            currentLanguage={currentLanguage}
            onBack={() => setCurrentPhase('home')}
            onSelectBoat={(boat) => {
              setSelectedBoat(boat);
              setCalibratedGM(null);
              setCurrentPhase('check');
            }}
          />
        )}
      </Suspense>
    </AppShell>
    <VoiceOnboardingGuide
      open={showVoiceGuide}
      currentLanguage={currentLanguage}
      onLanguageChange={(lang, announce) => handleLanguageChange(lang, announce ?? false)}
      onClose={() => setShowVoiceGuide(false)}
    />
    </>
  );
}
