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
          ? 'apple-glass-pill relative inline-flex items-center gap-1 sm:gap-1.5 shrink-0 min-h-[40px] sm:min-h-[44px] px-2 sm:px-3 bg-[#FFFFFF] dark:bg-[#1B2F48] hover:bg-[#F1F5F9] dark:hover:bg-[#263B54] text-[#0F172A] dark:text-[#F8FAFC] border-[1.5px] border-[#94A3B8] dark:border-[#3B5575] focus-within:ring-[3px] focus-within:ring-[#075985] dark:focus-within:ring-[#7DD3FC]'
          : 'apple-glass-pill relative inline-flex items-center gap-2 shrink-0 min-h-[48px] pl-3.5 pr-3 bg-[#FFFFFF] dark:bg-[#1B2F48] hover:bg-[#F1F5F9] dark:hover:bg-[#263B54] text-[#0F172A] dark:text-[#F8FAFC] border-[1.5px] border-[#94A3B8] dark:border-[#3B5575] focus-within:ring-[3px] focus-within:ring-[#075985] dark:focus-within:ring-[#7DD3FC]'
      }
    >
      <Globe
        className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#075985] dark:text-[#7DD3FC] pointer-events-none shrink-0"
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
            className="bg-[#FFFFFF] dark:bg-[#132236] text-[#0F172A] dark:text-[#F8FAFC]"
          >
            {lang.nativeName}
          </option>
        ))}
      </select>
      <ChevronDown
        className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#334155] dark:text-[#CBD5E1] pointer-events-none absolute right-1.5 sm:right-2 shrink-0"
        aria-hidden="true"
      />
    </div>
  );
};
