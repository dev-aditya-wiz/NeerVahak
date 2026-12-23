import React from 'react';
import { Globe } from 'lucide-react';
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
    <div className="relative inline-flex items-center shrink-0">
      <Globe
        className="w-4 h-4 text-[#0369A1] dark:text-[#7DD3FC] pointer-events-none absolute left-2.5 z-10"
        aria-hidden="true"
      />
      <select
        aria-label="Select Language and Voice Pack"
        className={
          compact
            ? 'apple-glass-pill min-h-[42px] max-w-[132px] sm:max-w-none whitespace-nowrap bg-white/70 dark:bg-white/10 hover:bg-white/90 dark:hover:bg-white/20 text-[#0F172A] dark:text-[#F8FAFC] border border-white/80 dark:border-white/20 pl-8 pr-2.5 py-1.5 text-xs font-bold cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#0369A1] dark:focus:ring-[#7DD3FC]'
            : 'apple-glass-pill min-h-[44px] whitespace-nowrap bg-white/70 dark:bg-white/10 hover:bg-white/90 dark:hover:bg-white/20 text-[#0F172A] dark:text-[#F8FAFC] border border-white/80 dark:border-white/20 pl-8 pr-3 py-2 text-xs sm:text-sm font-bold cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#0369A1] dark:focus:ring-[#7DD3FC]'
        }
        value={currentLanguage}
        onChange={(e) => onChange(e.target.value)}
      >
        {languages.map((lang) => (
          <option
            key={lang.code}
            value={lang.code}
            className="bg-[#FFFFFF] dark:bg-[#132236] text-[#0F172A] dark:text-[#F8FAFC]"
          >
            {lang.nativeName}
          </option>
        ))}
      </select>
    </div>
  );
};
