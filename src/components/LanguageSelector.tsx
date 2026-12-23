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
    <div className="relative inline-flex items-center shrink-0">
      <Globe
        className="w-4 h-4 text-[#0369A1] dark:text-[#7DD3FC] pointer-events-none absolute left-2.5 z-10"
        aria-hidden="true"
      />
      <select
        aria-label="Select Language and Voice Pack"
        className={
          compact
            ? 'min-h-[40px] w-[104px] sm:w-auto appearance-none bg-[#FFFFFF] dark:bg-[#132236] hover:bg-[#F1F5F9] dark:hover:bg-[#1B2F48] text-[#0F172A] dark:text-[#F8FAFC] border border-[#CBD5E1] dark:border-[#263B54] rounded-lg pl-8 pr-7 py-1.5 text-xs font-semibold cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#0369A1] dark:focus:ring-[#7DD3FC]'
            : 'min-h-[44px] appearance-none bg-[#FFFFFF] dark:bg-[#132236] hover:bg-[#F1F5F9] dark:hover:bg-[#1B2F48] text-[#0F172A] dark:text-[#F8FAFC] border border-[#CBD5E1] dark:border-[#263B54] rounded-lg pl-8 pr-8 py-2 text-xs sm:text-sm font-semibold cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#0369A1] dark:focus:ring-[#7DD3FC]'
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
            {lang.flag} {lang.nativeName}
          </option>
        ))}
      </select>
      <ChevronDown
        className="w-4 h-4 text-[#475569] dark:text-[#CBD5E1] pointer-events-none absolute right-2 z-10"
        aria-hidden="true"
      />
    </div>
  );
};
