import React from 'react';
import type { BoatSpec } from '../engine/types';
import { Ship } from 'lucide-react';

interface BoatSelectorProps {
  boats: BoatSpec[];
  onSelect: (boat: BoatSpec) => void;
  currentLanguage: string;
}

export const BoatSelector: React.FC<BoatSelectorProps> = ({
  boats,
  onSelect,
  currentLanguage,
}) => {
  return (
    <div className="space-y-6">
      <div className="text-center">
        <h1 className="text-3xl font-bold mb-2">Select Your Boat</h1>
        <p className="text-muted-light dark:text-muted-dark">
          Choose the traditional Indian fishing craft you're using
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {boats.map((boat) => (
          <button
            key={boat.id}
            className="card hover:shadow-xl transition-all duration-200"
            onClick={() => onSelect(boat)}
          >
            <div className="text-center">
              {/* Boat icon placeholder - will use actual images in production */}
              <div className="w-24 h-24 mx-auto mb-3 rounded-full bg-accent-bg-light dark:bg-accent-bg-dark flex items-center justify-center">
                <Ship className="w-12 h-12 text-accent-light dark:text-accent-dark" />
              </div>

              <h3 className="text-xl font-semibold mb-1 text-fg-light dark:text-fg-dark">
                {boat.name}
              </h3>

              <p className="text-sm text-muted-light dark:text-muted-dark mb-2">
                {boat.nameLocal?.[currentLanguage] || boat.name}
              </p>

              <div className="bg-card-light dark:bg-card-dark border border-border-light dark:border-border-dark rounded-lg p-3">
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div>
                    <span className="text-muted-light">Length:</span>
                    <span className="text-fg-light dark:text-fg-dark font-medium"> {boat.L}m</span>
                  </div>
                  <div>
                    <span className="text-muted-light">Beam:</span>
                    <span className="text-fg-light dark:text-fg-dark font-medium"> {boat.B}m</span>
                  </div>
                  <div>
                    <span className="text-muted-light">Draft:</span>
                    <span className="text-fg-light dark:text-fg-dark font-medium"> {boat.T}m</span>
                  </div>
                  <div>
                    <span className="text-muted-light">Regions:</span>
                    <span className="text-fg-light dark:text-fg-dark font-medium">
                      {boat.region.slice(0, 2).join(', ')}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
};