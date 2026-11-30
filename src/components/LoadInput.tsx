import React, { useState } from 'react';
import { Plus, Minus, Fish, Users, Fuel, Box, IceCream } from 'lucide-react';
import type { BoatSpec, LoadState } from '../engine/types';
import speciesData from '../data/species.json';
const species = speciesData.species;

interface LoadInputProps {
  load: LoadState;
  onChange: (load: LoadState) => void;
  boat: BoatSpec;
  currentLanguage: string;
}

const loadTypes = [
  { id: 'catch', name: 'Catch Buckets', icon: Fish },
  { id: 'crew', name: 'Crew', icon: Users },
  { id: 'fuel', name: 'Fuel', icon: Fuel },
  { id: 'gear', name: 'Gear/Nets', icon: Box },
  { id: 'ice', name: 'Ice/Water', icon: IceCream },
];

export const LoadInput: React.FC<LoadInputProps> = ({
  load,
  onChange,
  boat: _boat,
  currentLanguage,
}) => {
  const [selectedSpeciesId, setSelectedSpeciesId] = useState<string>('sardine');

  const getItemCount = (typeId: string): number => {
    const item = load.items.find(i => i.type === typeId);
    return item?.count || 0;
  };

  const getTypeDefaultWeight = (typeId: string): number => {
    switch (typeId) {
      case 'catch': {
        const sp = species.find(s => s.id === selectedSpeciesId);
        return sp?.bucketWeightKg || 15;
      }
      case 'crew':
        return 70; // kg per person
      case 'fuel':
        return 8.5; // kg per liter (0.85 × 10L bucket)
      case 'gear':
        return 20;
      case 'ice':
        return 25;
      default:
        return 10;
    }
  };

  const getTypeName = (typeId: string): string => {
    return loadTypes.find(t => t.id === typeId)?.name || typeId;
  };

  const updateItemCount = (typeId: string, delta: number) => {
    const items = [...load.items];
    const existingItem = items.find(i => i.type === typeId);

    if (delta < 0 && (!existingItem || existingItem.count <= 0)) {
      return;
    }

    if (existingItem) {
      existingItem.count += delta;
      existingItem.totalWeight = existingItem.count * existingItem.weightPerUnit;
    } else {
      const type = typeId as 'catch' | 'crew' | 'fuel' | 'gear' | 'ice';
      const weightPerUnit = getTypeDefaultWeight(typeId);
      items.push({
        id: `${typeId}_${Date.now()}`,
        type,
        name: getTypeName(type),
        count: Math.max(0, delta),
        weightPerUnit,
        totalWeight: Math.max(0, delta) * weightPerUnit,
        position: { x: 0, y: 0, z: 0 },
        speciesId: type === 'catch' ? selectedSpeciesId : undefined,
      });
    }

    const totals = {
      totalWeight: 0,
      totalCatchWeight: 0,
      totalCrewWeight: 0,
      totalFuelWeight: 0,
      totalGearWeight: 0,
      totalIceWeight: 0,
    };

    items.forEach(item => {
      totals.totalWeight += item.totalWeight;
      if (item.type === 'catch') totals.totalCatchWeight += item.totalWeight;
      if (item.type === 'crew') totals.totalCrewWeight += item.totalWeight;
      if (item.type === 'fuel') totals.totalFuelWeight += item.totalWeight;
      if (item.type === 'gear') totals.totalGearWeight += item.totalWeight;
      if (item.type === 'ice') totals.totalIceWeight += item.totalWeight;
    });

    onChange({ ...load, items, ...totals });
  };

  return (
    <div className="space-y-6">
      <div className="bg-card-light dark:bg-card-dark border border-border-light dark:border-border-dark rounded-xl p-4 mb-6">
        <h3 className="font-semibold mb-2">Total Load: {load.totalWeight} kg</h3>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
          <div><span className="text-muted-light">Catch:</span> {load.totalCatchWeight} kg</div>
          <div><span className="text-muted-light">Crew:</span> {load.totalCrewWeight} kg</div>
          <div><span className="text-muted-light">Fuel:</span> {load.totalFuelWeight} kg</div>
          <div><span className="text-muted-light">Gear:</span> {load.totalGearWeight} kg</div>
          <div><span className="text-muted-light">Ice:</span> {load.totalIceWeight} kg</div>
        </div>
      </div>

      <div className="space-y-4">
        {loadTypes.map((type) => (
          <div key={type.id} className="bg-card-light dark:bg-card-dark border border-border-light dark:border-border-dark rounded-xl p-4">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <type.icon className="w-5 h-5 text-accent-light dark:text-accent-dark" />
                <h4 className="font-medium">{type.name}</h4>
              </div>

              <div className="flex items-center gap-2">
                <button
                  className="touch-target flex items-center justify-center rounded-xl bg-danger-light dark:bg-danger-dark text-white shadow-sm hover:shadow-md transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                  onClick={() => updateItemCount(type.id, -1)}
                  disabled={getItemCount(type.id) <= 0}
                  aria-label={`Decrease ${type.name}`}
                >
                  <Minus className="w-5 h-5" />
                </button>

                <span className="text-xl font-bold w-12 text-center">
                  {getItemCount(type.id)}
                </span>

                <button
                  className="touch-target flex items-center justify-center rounded-xl bg-success-light dark:bg-success-dark text-white shadow-sm hover:shadow-md transition-all"
                  onClick={() => updateItemCount(type.id, 1)}
                  aria-label={`Increase ${type.name}`}
                >
                  <Plus className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="text-sm text-muted-light dark:text-muted-dark">
              Count × {getTypeDefaultWeight(type.id)} kg = {load.items.find(i => i.type === type.id)?.totalWeight || 0} kg
              {type.id === 'catch' && (
                <span className="ml-2">
                  (Species: {(species.find(s => s.id === selectedSpeciesId)?.nameLocal as Record<string, string>)?.[currentLanguage] || 'Sardine'})
                </span>
              )}
            </div>

            {type.id === 'catch' && (
              <select
                className="mt-2 w-full px-3 py-2 border border-border-light dark:border-border-dark rounded-xl bg-card-light dark:bg-card-dark text-fg-light dark:text-fg-dark text-sm"
                value={selectedSpeciesId}
                onChange={(e) => {
                  setSelectedSpeciesId(e.target.value);
                  // Update existing catch item with new species weight
                  const items = [...load.items];
                  const catchItem = items.find(i => i.type === 'catch');
                  if (catchItem) {
                    const newSpecies = species.find(s => s.id === e.target.value);
                    if (newSpecies) {
                      catchItem.weightPerUnit = newSpecies.bucketWeightKg;
                      catchItem.totalWeight = catchItem.count * newSpecies.bucketWeightKg;
                      catchItem.speciesId = e.target.value;
                    }
                  }
                  // Update totals
                  const totals = {
                    totalWeight: 0,
                    totalCatchWeight: 0,
                    totalCrewWeight: 0,
                    totalFuelWeight: 0,
                    totalGearWeight: 0,
                    totalIceWeight: 0,
                  };
                  items.forEach(item => {
                    totals.totalWeight += item.totalWeight;
                    if (item.type === 'catch') totals.totalCatchWeight += item.totalWeight;
                    if (item.type === 'crew') totals.totalCrewWeight += item.totalWeight;
                    if (item.type === 'fuel') totals.totalFuelWeight += item.totalWeight;
                    if (item.type === 'gear') totals.totalGearWeight += item.totalWeight;
                    if (item.type === 'ice') totals.totalIceWeight += item.totalWeight;
                  });
                  onChange({ ...load, items, ...totals });
                }}
              >
                {species.map(s => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.avgWeightKg} kg avg / {s.bucketWeightKg} kg bucket)
                  </option>
                ))}
              </select>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};