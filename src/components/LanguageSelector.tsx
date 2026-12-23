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
          ? 'apple-glass-pill relative inline-flex items-center gap-1.5 shrink-0 min-h-[42px] pl-3 pr-2.5 bg-white/70 dark:bg-white/10 hover:bg-white/90 dark:hover:bg-white/20 text-[#0F172A] dark:text-[#F8FAFC] border border-white/80 dark:border-white/20 focus-within:ring-2 focus-within:ring-[#0369A1] dark:focus-within:ring-[#7DD3FC]'
          : 'apple-glass-pill relative inline-flex items-center gap-2 shrink-0 min-h-[44px] pl-3.5 pr-3 bg-white/70 dark:bg-white/10 hover:bg-white/90 dark:hover:bg-white/20 text-[#0F172A] dark:text-[#F8FAFC] border border-white/80 dark:border-white/20 focus-within:ring-2 focus-within:ring-[#0369A1] dark:focus-within:ring-[#7DD3FC]'
      }
    >
      <Globe
        className="w-4 h-4 text-[#0369A1] dark:text-[#7DD3FC] pointer-events-none shrink-0"
        aria-hidden="true"
      />
      <select
        aria-label="Select Language and Voice Pack"
        className={
          compact
            ? 'appearance-none bg-transparent border-0 outline-none max-w-[110px] sm:max-w-none whitespace-nowrap py-1.5 pr-5 text-xs font-bold text-current cursor-pointer'
            : 'appearance-none bg-transparent border-0 outline-none whitespace-nowrap py-2 pr-6 text-xs sm:text-sm font-bold text-current cursor-pointer'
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
        className="w-3.5 h-3.5 text-[#475569] dark:text-[#CBD5E1] pointer-events-none absolute right-2.5 shrink-0"
        aria-hidden="true"
      />
    </div>
  );
};
