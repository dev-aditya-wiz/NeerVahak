import React from 'react';
import { AlertCircle, AlertTriangle, CheckCircle } from 'lucide-react';
import type { BoatSpec, PhysicsResult } from '../engine/types';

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
      // Gamma is roll in degrees
      if (e.gamma !== null) setTilt(e.gamma);
    };
    window.addEventListener('deviceorientation', handleOrientation);
    return () => window.removeEventListener('deviceorientation', handleOrientation);
  }, []);

  const getVerdictColor = (verdict: 'safe' | 'caution' | 'danger') => {
    // ... (rest of the code)
    switch (verdict) {
      case 'safe': return '#059669';
      case 'caution': return '#d97706';
      case 'danger': return '#dc2626';
    }
  };

  // ... rest of the helper functions unchanged ...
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
    safe: currentLanguage === 'ta' ? 'நிலைமை பாதுகாப்பானது' :
          currentLanguage === 'gu' ? 'સુરક્ષિત છે' :
          currentLanguage === 'ml' ? 'സുരക്ഷിതമാണ്' :
          currentLanguage === 'bn' ? 'নিরাপদ' :
          currentLanguage === 'or' ? 'ସୁରକ୍ଷିତ' :
          'SAFE',
    caution: currentLanguage === 'ta' ? 'எச்சரிக்கை' :
             currentLanguage === 'gu' ? 'સાવચેતી' :
             currentLanguage === 'ml' ? 'അവസരം' :
             currentLanguage === 'bn' ? 'সতর্ক' :
             currentLanguage === 'or' ? 'ସତର୍କ' :
             'CAUTION',
    danger: currentLanguage === 'ta' ? 'ஆபத்து' :
            currentLanguage === 'gu' ? 'અપાય' :
            currentLanguage === 'ml' ? 'അപകടം' :
            currentLanguage === 'bn' ? 'ঝুঁকি' :
            currentLanguage === 'or' ? 'ଅପାୟ' :
            'DANGER',
  };

  return (
    <div className="space-y-6">
      {/* ... verdict banner unchanged ... */}
      <div
        className="border border-border-light dark:border-border-dark rounded-xl p-6 text-center"
        style={{ backgroundColor: getVerdictBg(physics.verdict) }}
      >
        <div className="flex items-center justify-center gap-3 mb-3">
          <div
            className="flex items-center justify-center w-12 h-12 rounded-full text-white"
            style={{ backgroundColor: getVerdictColor(physics.verdict) }}
          >
            {getVerdictIcon(physics.verdict)}
          </div>
          <h3 className="text-2xl font-bold text-fg-light dark:text-fg-dark">
            {verdictText[physics.verdict]}
          </h3>
        </div>

        <p className="text-lg font-medium text-fg-light dark:text-fg-dark">
          GM: {physics.GM.toFixed(2)} m
        </p>

        <p className="text-sm text-muted-light dark:text-muted-dark mt-2">
          Confidence: {Math.round(physics.confidence * 100)}%
          {physics.GM_measured && (
            <span className="block">
              (Measured: {physics.GM_measured.toFixed(2)} m)
            </span>
          )}
        </p>
      </div>

      {/* Stability Gauge - Now with live tilt */}
      <div className="bg-card-light dark:bg-card-dark border border-border-light dark:border-border-dark rounded-xl p-6">
        <h3 className="font-semibold mb-4">Live Stability Gauge</h3>
        <p className="text-xs text-muted-light mb-2">Tilt phone to simulate boat roll: {tilt.toFixed(1)}°</p>

        <div className="mb-2">
          <div className="relative h-12 bg-bg-light dark:bg-bg-dark rounded-full overflow-hidden border border-border-light dark:border-border-dark">
            {/* Pointer with tilt influence */}
            <div
              className="absolute top-0 h-full w-1 border-4 border-accent-light bg-accent-light rounded-full flex items-center justify-center transition-transform"
              style={{
                left: `${Math.min(100, Math.max(0, (physics.GM / boat.GM_safe) * 100 + tilt * 0.5))}%`,
              }}
            />
          </div>
        </div>
      </div>
      {/* ... rest of the component unchanged ... */}
    </div>
  );
};