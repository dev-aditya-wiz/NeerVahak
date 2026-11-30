import React from 'react';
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
    <div className="relative inline-block">
      <select
        className="appearance-none bg-card-light dark:bg-card-dark border border-border-light dark:border-border-dark rounded-xl px-4 py-2 pr-10 text-sm text-fg-light dark:text-fg-dark cursor-pointer hover:shadow-md transition-all"
        value={currentLanguage}
        onChange={(e) => onChange(e.target.value)}
      >
        {languages.map((lang) => (
          <option key={lang.code} value={lang.code}>
            <span role="img" aria-label={lang.name} className="mr-2">
              {lang.flag}
            </span>
            {lang.name}
          </option>
        ))}
      </select>
      <div className="absolute inset-y-0 right-0 flex items-center pointer-events-none">
        <svg className="w-4 h-4 text-muted-light dark:text-muted-dark" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </div>
    </div>
  );
};