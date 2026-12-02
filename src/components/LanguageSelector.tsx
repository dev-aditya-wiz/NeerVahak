import React, { useEffect, useState } from 'react';
import { Volume2 } from 'lucide-react';
import { languages } from '../data/phrases.json';
import {
  getAvailableVoices,
  getVoicePackInfo,
  speakWithFallback,
  type LangCode,
} from '../utils/voice';

interface LanguageSelectorProps {
  currentLanguage: string;
  onChange: (language: string) => void;
}

export const LanguageSelector: React.FC<LanguageSelectorProps> = ({
  currentLanguage,
  onChange,
}) => {
  const [voiceReady, setVoiceReady] = useState(() => getVoicePackInfo(currentLanguage));

  useEffect(() => {
    let active = true;
    void getAvailableVoices().then(() => {
      if (active) {
        setVoiceReady(getVoicePackInfo(currentLanguage));
      }
    });
    return () => {
      active = false;
    };
  }, [currentLanguage]);

  return (
    <div className="inline-flex items-center gap-1.5">
      <div className="relative inline-block">
        <select
          aria-label="Select Language and Voice Pack"
          className="min-h-[48px] appearance-none bg-white/90 dark:bg-navy-800/90 text-fg-light dark:text-white border border-sky-400/35 rounded-xl px-3.5 py-2 pr-9 text-sm font-semibold cursor-pointer shadow-sm hover:border-sky-400 focus:outline-none focus:ring-2 focus:ring-sky-400 transition-all backdrop-blur-md"
          value={currentLanguage}
          onChange={(e) => onChange(e.target.value)}
        >
          {languages.map((lang) => (
            <option
              key={lang.code}
              value={lang.code}
              className="bg-white text-slate-900 dark:bg-slate-900 dark:text-white"
            >
              {lang.flag} {lang.nativeName} ({lang.name})
            </option>
          ))}
        </select>
        <div className="absolute inset-y-0 right-2.5 flex items-center pointer-events-none">
          <svg
            className="w-4 h-4 text-sky-600 dark:text-sky-300"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
            aria-hidden="true"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
        </div>
      </div>

      {/* Active Voice Pack Test Pill */}
      <button
        type="button"
        onClick={() => void speakWithFallback('greeting', (currentLanguage || 'en') as LangCode)}
        title={`Voice Pack: ${voiceReady.voiceName}`}
        aria-label={`Play voice greeting in ${voiceReady.nativeName}`}
        className="min-h-[48px] px-2.5 py-2 rounded-xl bg-sky-500/20 border border-sky-400/35 text-xs font-mono font-bold text-sky-900 dark:text-sky-200 hover:bg-sky-500/30 transition-colors inline-flex items-center gap-1"
      >
        <Volume2 className="w-3.5 h-3.5" />
        <span className="hidden md:inline">{voiceReady.bcp47}</span>
      </button>
    </div>
  );
};
