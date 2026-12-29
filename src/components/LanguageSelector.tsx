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
          ? 'relative inline-flex items-center gap-1.5 shrink-0 min-h-[44px] px-2.5 sm:px-3 rounded-lg bg-white border border-[#CBD5E1] text-[#0B1F3A] hover:bg-[#F1F5F9] hover:border-[#94A3B8] transition-colors focus-within:ring-[3px] focus-within:ring-[#0369A1]'
          : 'relative inline-flex items-center gap-2 shrink-0 min-h-[48px] pl-3.5 pr-3 rounded-xl bg-white border border-[#CBD5E1] text-[#0B1F3A] hover:bg-[#F1F5F9] hover:border-[#94A3B8] transition-colors focus-within:ring-[3px] focus-within:ring-[#0369A1]'
      }
    >
      <Globe
        className="w-4 h-4 text-[#0369A1] pointer-events-none shrink-0"
        aria-hidden="true"
      />
      <select
        aria-label="Select Language and Voice Pack"
        className={
          compact
            ? 'appearance-none bg-transparent border-0 outline-none max-w-[92px] sm:max-w-none whitespace-nowrap py-2 pr-4 sm:pr-5 text-xs sm:text-sm font-semibold text-[#0B1F3A] cursor-pointer truncate'
            : 'appearance-none bg-transparent border-0 outline-none whitespace-nowrap py-2.5 pr-6 text-sm sm:text-base font-semibold text-[#0B1F3A] cursor-pointer'
        }
        value={currentLanguage}
        onChange={(e) => onChange(e.target.value)}
      >
        {languages.map((lang) => (
          <option
            key={lang.code}
            value={lang.code}
            className="bg-white text-[#0B1F3A]"
          >
            {lang.nativeName}
          </option>
        ))}
      </select>
      <ChevronDown
        className="w-4 h-4 text-[#475569] pointer-events-none absolute right-2 shrink-0"
        aria-hidden="true"
      />
    </div>
  );
};
