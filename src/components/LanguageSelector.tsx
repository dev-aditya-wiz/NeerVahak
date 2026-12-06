import React from 'react';
import { Globe, ChevronDown } from 'lucide-react';
import { languages } from '../data/phrases.json';

interface LanguageSelectorProps {
  currentLanguage: string;
  onChange: (language: string) => void;
}

export const LanguageSelector: React.FC<LanguageSelectorProps> = ({
  currentLanguage,
  onChange,
}) => {
  return (
    <div className="relative inline-flex items-center">
      <Globe
        className="w-4 h-4 text-sky-300 pointer-events-none absolute left-3.5 z-10"
        aria-hidden="true"
      />
      <select
        aria-label="Select Language and Voice Pack"
        className="min-h-[44px] appearance-none bg-white/10 hover:bg-white/16 text-white border border-white/25 hover:border-sky-300/60 rounded-full pl-9 pr-8 py-2 text-xs sm:text-sm font-semibold cursor-pointer shadow-[inset_0_1px_0_rgba(255,255,255,0.2)] focus:outline-none focus:ring-2 focus:ring-sky-400 transition-all backdrop-blur-xl"
        value={currentLanguage}
        onChange={(e) => onChange(e.target.value)}
      >
        {languages.map((lang) => (
          <option
            key={lang.code}
            value={lang.code}
            className="bg-[#071f36] text-white"
          >
            {lang.flag} {lang.nativeName}
          </option>
        ))}
      </select>
      <ChevronDown
        className="w-4 h-4 text-sky-200 pointer-events-none absolute right-2.5 z-10"
        aria-hidden="true"
      />
    </div>
  );
};
