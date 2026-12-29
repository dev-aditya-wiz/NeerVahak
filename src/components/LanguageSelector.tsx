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
          ? 'apple-glass-pill relative inline-flex items-center gap-1 sm:gap-1.5 shrink-0 min-h-[40px] sm:min-h-[44px] px-2 sm:px-3 bg-white/95 hover:bg-sky-50 text-[#0B1B2B] border border-slate-300 dark:bg-[#061832]/85 dark:hover:bg-[#0B2347]/90 dark:text-[#F0F9FF] dark:border-sky-300/30 dark:backdrop-blur-md shadow-sm focus-within:ring-[3px] focus-within:ring-[#0284C7] dark:focus-within:ring-[#38BDF8]'
          : 'apple-glass-pill relative inline-flex items-center gap-2 shrink-0 min-h-[48px] pl-3.5 pr-3 bg-white/95 hover:bg-sky-50 text-[#0B1B2B] border border-slate-300 dark:bg-[#061832]/85 dark:hover:bg-[#0B2347]/90 dark:text-[#F0F9FF] dark:border-sky-300/30 dark:backdrop-blur-md shadow-sm focus-within:ring-[3px] focus-within:ring-[#0284C7] dark:focus-within:ring-[#38BDF8]'
      }
    >
      <Globe
        className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#0284C7] dark:text-[#38BDF8] pointer-events-none shrink-0"
        aria-hidden="true"
      />
      <select
        aria-label="Select Language and Voice Pack"
        className={
          compact
            ? 'appearance-none bg-transparent border-0 outline-none max-w-[92px] sm:max-w-none whitespace-nowrap py-1.5 sm:py-2 pr-4 sm:pr-5 text-xs sm:text-sm font-bold text-current cursor-pointer truncate'
            : 'appearance-none bg-transparent border-0 outline-none whitespace-nowrap py-2.5 pr-6 text-sm sm:text-base font-bold text-current cursor-pointer'
        }
        value={currentLanguage}
        onChange={(e) => onChange(e.target.value)}
      >
        {languages.map((lang) => (
          <option
            key={lang.code}
            value={lang.code}
            className="bg-white text-[#0B1B2B] dark:bg-[#061832] dark:text-[#F0F9FF]"
          >
            {lang.nativeName}
          </option>
        ))}
      </select>
      <ChevronDown
        className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-slate-600 dark:text-sky-200/80 pointer-events-none absolute right-1.5 sm:right-2 shrink-0"
        aria-hidden="true"
      />
    </div>
  );
};
