import React from 'react';
import { Globe, ChevronDown } from 'lucide-react';
import { languages } from '../data/phrases.json';

interface LanguageSelectorProps {
  currentLanguage: string;
  onChange: (language: string) => void;
  compact?: boolean;
}

export const LanguageSelector: React.FC<LanguageSelectorProps> = ({
  currentLanguage,
  onChange,
  compact = false,
}) => {
  return (
    <div
      className={
        compact
          ? 'apple-glass-pill relative inline-flex items-center gap-1 sm:gap-1.5 shrink-0 min-h-[40px] sm:min-h-[44px] px-2 sm:px-3 bg-[#071B33]/55 backdrop-blur-md border border-sky-200/30 text-white hover:bg-sky-400/20 hover:border-sky-300/60 hover:shadow-[0_0_20px_rgba(56,189,248,0.28)] focus-within:ring-[3px] focus-within:ring-[#38BDF8]'
          : 'apple-glass-pill relative inline-flex items-center gap-2 shrink-0 min-h-[48px] pl-3.5 pr-3 bg-[#071B33]/55 backdrop-blur-md border border-sky-200/30 text-white hover:bg-sky-400/20 hover:border-sky-300/60 hover:shadow-[0_0_20px_rgba(56,189,248,0.28)] focus-within:ring-[3px] focus-within:ring-[#38BDF8]'
      }
    >
      <Globe
        className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-sky-300 pointer-events-none shrink-0"
        aria-hidden="true"
      />
      <select
        aria-label="Select Language and Voice Pack"
        className={
          compact
            ? 'appearance-none bg-transparent border-0 outline-none max-w-[92px] sm:max-w-none whitespace-nowrap py-1.5 sm:py-2 pr-4 sm:pr-5 text-xs sm:text-sm font-bold text-white cursor-pointer truncate'
            : 'appearance-none bg-transparent border-0 outline-none whitespace-nowrap py-2.5 pr-6 text-sm sm:text-base font-bold text-white cursor-pointer'
        }
        value={currentLanguage}
        onChange={(e) => onChange(e.target.value)}
      >
        {languages.map((lang) => (
          <option
            key={lang.code}
            value={lang.code}
            className="bg-[#071B33] text-[#F0F9FF]"
          >
            {lang.nativeName}
          </option>
        ))}
      </select>
      <ChevronDown
        className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-sky-200/80 pointer-events-none absolute right-1.5 sm:right-2 shrink-0"
        aria-hidden="true"
      />
    </div>
  );
};
