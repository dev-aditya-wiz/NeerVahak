import React from 'react';
import { AlertCircle, AlertTriangle, CheckCircle } from 'lucide-react';
import type { BoatSpec, PhysicsResult } from '../engine/types';
import { GooeyGauge } from './GooeyGauge';
import { WaterCard } from './WaterCard';

interface StabilityMeterProps {
  physics: PhysicsResult;
  boat: BoatSpec;
  currentLanguage: string;
}

export const StabilityMeter: React.FC<StabilityMeterProps> = ({
  physics,
  boat,
  currentLanguage,
}) => {
  const [tilt, setTilt] = React.useState(0);

  React.useEffect(() => {
    const handleOrientation = (e: DeviceOrientationEvent) => {
      if (e.gamma !== null) setTilt(e.gamma);
    };
    window.addEventListener('deviceorientation', handleOrientation);
    return () => window.removeEventListener('deviceorientation', handleOrientation);
  }, []);

  const getVerdictColor = (verdict: 'safe' | 'caution' | 'danger') => {
    switch (verdict) {
      case 'safe': return '#059669';
      case 'caution': return '#d97706';
      case 'danger': return '#dc2626';
    }
  };

  const getVerdictBg = (verdict: 'safe' | 'caution' | 'danger') => {
    switch (verdict) {
      case 'safe': return '#d1fae5';
      case 'caution': return '#fef3c7';
      case 'danger': return '#fee2e2';
    }
  };

  const getVerdictIcon = (verdict: 'safe' | 'caution' | 'danger') => {
    switch (verdict) {
      case 'safe': return <CheckCircle className="w-6 h-6" />;
      case 'caution': return <AlertTriangle className="w-6 h-6" />;
      case 'danger': return <AlertCircle className="w-6 h-6" />;
    }
  };

  const verdictText = {
    safe: currentLanguage === 'hi' ? 'सुरक्षित' :
          currentLanguage === 'ta' ? 'நிலைமை பாதுகாப்பானது' :
          currentLanguage === 'gu' ? 'સુરક્ષિત છે' :
          currentLanguage === 'ml' ? 'സുരക്ഷിതമാണ്' :
          currentLanguage === 'bn' ? 'নিরাপদ' :
          currentLanguage === 'or' ? 'ସୁରକ୍ଷିତ' :
          'SAFE',
    caution: currentLanguage === 'hi' ? 'सावधानी' :
             currentLanguage === 'ta' ? 'எச்சரிக்கை' :
             currentLanguage === 'gu' ? 'સાવચેતી' :
             currentLanguage === 'ml' ? 'ജാഗ്രത' :
             currentLanguage === 'bn' ? 'সতর্ক' :
             currentLanguage === 'or' ? 'ସତର୍କ' :
             'CAUTION',
    danger: currentLanguage === 'hi' ? 'खतरा' :
            currentLanguage === 'ta' ? 'ஆபத்து' :
            currentLanguage === 'gu' ? 'જોખમ' :
            currentLanguage === 'ml' ? 'അപകടം' :
            currentLanguage === 'bn' ? 'ঝুঁকি' :
            currentLanguage === 'or' ? 'ବିପଦ' :
            'DANGER',
  };

  return (
    <div className="space-y-6">
      {/* Verdict Banner */}
      <div
        className="border-2 border-border-light dark:border-border-dark rounded-2xl p-6 text-center text-slate-900"
        style={{
          backgroundColor: getVerdictBg(physics.verdict),
          borderColor: getVerdictColor(physics.verdict),
        }}
      >
        <div className="flex items-center justify-center gap-3 mb-3">
          <div
            className="flex items-center justify-center w-12 h-12 rounded-full text-white"
            style={{ backgroundColor: getVerdictColor(physics.verdict) }}
          >
            {getVerdictIcon(physics.verdict)}
          </div>
          <h3 className="text-2xl font-extrabold text-slate-900 m-0">
            {verdictText[physics.verdict]}
          </h3>
        </div>

        <p className="text-lg font-bold text-slate-900 m-0">
          GM: {physics.GM.toFixed(2)} m
        </p>

        <p className="text-sm text-slate-700 mt-1 mb-0">
          Confidence: {Math.round(physics.confidence * 100)}%
          {physics.GM_measured && (
            <span className="block">
              (Measured: {physics.GM_measured.toFixed(2)} m)
            </span>
          )}
        </p>
      </div>

      {/* Gooey Liquid Stability Gauge with Live Tilt */}
      <WaterCard
        title="Live Stability Gauge"
        subtitle={`Tilt phone to simulate boat roll: ${tilt.toFixed(1)}°`}
      >
        <GooeyGauge
          value={Math.max(0, physics.GM)}
          max={Math.max(0.6, boat.GM_safe * 1.4)}
          verdict={physics.verdict}
          tiltDeg={tilt}
          size="lg"
          hapticOnVerdictChange
        />
      </WaterCard>
    </div>
  );
};
