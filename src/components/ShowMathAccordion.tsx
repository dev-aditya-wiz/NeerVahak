import { useState, type ReactNode } from 'react';
import { ChevronDown, ChevronUp, Calculator } from 'lucide-react';
import type { FormulaExplanation } from '../engine/stability';

interface ShowMathAccordionProps {
  label: string;
  explanation: FormulaExplanation;
  defaultOpen?: boolean;
}

export function ShowMathAccordion({
  label,
  explanation,
  defaultOpen = false,
}: ShowMathAccordionProps): ReactNode {
  const [isOpen, setIsOpen] = useState(defaultOpen);

  return (
    <div className="mt-2 border border-border-light dark:border-border-dark rounded-xl overflow-hidden bg-bg-light/60 dark:bg-navy-900/60">
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        aria-expanded={isOpen}
        className="w-full px-3 py-2 flex items-center justify-between text-xs font-semibold text-accent-light dark:text-accent-dark hover:bg-accent-bg-light/40 dark:hover:bg-navy-800 transition-colors"
      >
        <span className="flex items-center gap-1.5">
          <Calculator className="w-3.5 h-3.5" />
          Show Math — {label}
        </span>
        {isOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
      </button>

      {isOpen && (
        <div className="px-3 pb-3 pt-1 space-y-1.5 text-xs border-t border-border-light dark:border-border-dark">
          <div>
            <span className="font-semibold text-muted-light dark:text-muted-dark">Formula: </span>
            <code className="font-mono text-[11px]">{explanation.formula}</code>
          </div>
          <div className="font-mono text-[11px] text-fg-light dark:text-fg-dark bg-card-light dark:bg-navy-950 rounded-lg p-2 border border-border-light dark:border-border-dark break-words">
            {explanation.substituted}
          </div>
          <div className="flex items-center justify-between text-[11px] pt-0.5">
            <span className="text-muted-light dark:text-muted-dark">
              Standard: <strong className="text-fg-light dark:text-fg-dark">{explanation.standard}</strong>
            </span>
            <span className="font-bold text-accent-light dark:text-accent-dark">
              = {explanation.result}
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
