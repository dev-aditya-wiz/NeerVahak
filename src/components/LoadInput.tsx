import React, { useState } from 'react';
import { Plus, Minus, Fish, Users, Fuel, Box, IceCream, Waves, Droplets } from 'lucide-react';
import type { BoatSpec, LoadState } from '../engine/types';
import { speakWithFallback, type LangCode } from '../utils/voice';
import { t } from '../i18n/translations';
import speciesData from '../data/species.json';
const species = speciesData.species;

interface LoadInputProps {
  load: LoadState;
  onChange: (load: LoadState) => void;
  boat: BoatSpec;
  currentLanguage: string;
  deckZoneY?: number;
}

const loadTypes = [
  { id: 'catch', labelKey: 'catchBuckets', icon: Fish },
  { id: 'crew', labelKey: 'crew', icon: Users },
  { id: 'fuel', labelKey: 'fuel', icon: Fuel },
  { id: 'gear', labelKey: 'gearNets', icon: Box },
  { id: 'ice', labelKey: 'iceWater', icon: IceCream },
];

export const LoadInput: React.FC<LoadInputProps> = ({
  load,
  onChange,
  boat: _boat,
  currentLanguage,
  deckZoneY = 0,
}) => {
  const [selectedSpeciesId, setSelectedSpeciesId] = useState<string>('sardine');
  const fseOptions = load.freeSurfaceOptions ?? { looseCatchOnDeck: false, bilgeWaterDepthCm: 0 };

  const toggleLooseCatch = () => {
    const nextLoose = !fseOptions.looseCatchOnDeck;
    onChange({
      ...load,
      freeSurfaceOptions: {
        ...fseOptions,
        looseCatchOnDeck: nextLoose,
      },
    });
    if (nextLoose) {
      void speakWithFallback('free_surface_warning', (currentLanguage || 'en') as LangCode);
    }
  };

  const setBilgeDepth = (depthCm: number) => {
    const clamped = Math.max(0, Math.min(30, depthCm));
    const wasDry = fseOptions.bilgeWaterDepthCm === 0;
    onChange({
      ...load,
      freeSurfaceOptions: {
        ...fseOptions,
        bilgeWaterDepthCm: clamped,
      },
    });
    if (wasDry && clamped > 0) {
      void speakWithFallback('free_surface_warning', (currentLanguage || 'en') as LangCode);
    }
  };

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
    const found = loadTypes.find(lt => lt.id === typeId);
    return found ? t(found.labelKey, currentLanguage) : typeId;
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
      if (delta > 0) {
        existingItem.position = { ...existingItem.position, y: deckZoneY };
      }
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
        position: { x: 0, y: deckZoneY, z: 0 },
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
        <h3 className="font-semibold mb-2 tabular-nums">
          {t('totalLoad', currentLanguage)}: {load.totalWeight} kg
        </h3>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs tabular-nums">
          <div><span className="text-muted-light dark:text-slate-300">{t('catchBuckets', currentLanguage)}:</span> {load.totalCatchWeight} kg</div>
          <div><span className="text-muted-light dark:text-slate-300">{t('crew', currentLanguage)}:</span> {load.totalCrewWeight} kg</div>
          <div><span className="text-muted-light dark:text-slate-300">{t('fuel', currentLanguage)}:</span> {load.totalFuelWeight} kg</div>
          <div><span className="text-muted-light dark:text-slate-300">{t('gearNets', currentLanguage)}:</span> {load.totalGearWeight} kg</div>
          <div><span className="text-muted-light dark:text-slate-300">{t('iceWater', currentLanguage)}:</span> {load.totalIceWeight} kg</div>
        </div>
      </div>

      <div className="space-y-4">
        {loadTypes.map((type) => {
          const localizedName = t(type.labelKey, currentLanguage);
          return (
          <div key={type.id} className="bg-card-light dark:bg-card-dark border border-border-light dark:border-border-dark rounded-xl p-4">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <type.icon className="w-5 h-5 text-accent-light dark:text-accent-dark" />
                <h4 className="font-bold">{localizedName}</h4>
              </div>

              <div className="flex items-center gap-2">
                <button
                  className="touch-target flex items-center justify-center rounded-xl bg-danger-light dark:bg-danger-dark text-white shadow-sm hover:shadow-md transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                  onClick={() => updateItemCount(type.id, -1)}
                  disabled={getItemCount(type.id) <= 0}
                  aria-label={`Decrease ${localizedName}`}
                >
                  <Minus className="w-5 h-5" />
                </button>

                <span className="text-xl font-bold w-12 text-center tabular-nums">
                  {getItemCount(type.id)}
                </span>

                <button
                  className="touch-target flex items-center justify-center rounded-xl bg-success-light dark:bg-success-dark text-white shadow-sm hover:shadow-md transition-all"
                  onClick={() => updateItemCount(type.id, 1)}
                  aria-label={`Increase ${localizedName}`}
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
                    {(s.nameLocal as Record<string, string>)?.[currentLanguage] || s.name} ({s.avgWeightKg} kg / {s.bucketWeightKg} kg)
                  </option>
                ))}
              </select>
            )}
          </div>
          );
        })}
      </div>

      {/* Free-Surface Effect (MGN 526): Loose Catch & Bilge Water */}
      <div className="bg-amber-50 dark:bg-amber-950/30 border-2 border-amber-300 dark:border-amber-700 rounded-2xl p-4 space-y-4">
        <div className="flex items-center gap-2">
          <Waves className="w-5 h-5 text-amber-700 dark:text-amber-400 shrink-0" />
          <div>
            <h4 className="font-bold text-base text-fg-light dark:text-fg-dark">
              {t('looseCatchTitle', currentLanguage)}
            </h4>
            <p className="text-xs text-muted-light dark:text-muted-dark">
              {t('looseCatchSub', currentLanguage)}
            </p>
          </div>
        </div>

        {/* Glove-friendly 64px+ toggle for Loose Catch on Deck / Bilge Water */}
        <button
          type="button"
          onClick={toggleLooseCatch}
          aria-pressed={fseOptions.looseCatchOnDeck}
          className={`w-full min-h-[64px] px-4 py-3 rounded-xl border-2 flex items-center justify-between gap-3 text-left transition-all ${
            fseOptions.looseCatchOnDeck
              ? 'bg-amber-600 text-white border-amber-700 shadow-md'
              : 'bg-white dark:bg-navy-900 text-fg-light dark:text-fg-dark border-border-light dark:border-border-dark'
          }`}
        >
          <div className="flex items-center gap-3">
            <Waves className="w-7 h-7 shrink-0" />
            <div>
              <div className="font-bold text-base">{t('looseCatchButton', currentLanguage)}</div>
              <div className={`text-xs ${fseOptions.looseCatchOnDeck ? 'text-amber-100' : 'text-muted-light dark:text-muted-dark'}`}>
                {fseOptions.looseCatchOnDeck ? 'ON' : 'OFF'}
              </div>
            </div>
          </div>
          <span
            className={`px-3 py-1.5 rounded-lg text-sm font-extrabold uppercase shrink-0 ${
              fseOptions.looseCatchOnDeck
                ? 'bg-white text-amber-700'
                : 'bg-slate-200 dark:bg-navy-800 text-slate-700 dark:text-slate-300'
            }`}
          >
            {fseOptions.looseCatchOnDeck ? 'ON' : 'OFF'}
          </span>
        </button>

        {/* Glove-friendly Bilge Water Depth Control */}
        <div className="bg-white dark:bg-navy-900 rounded-xl p-3 border border-border-light dark:border-border-dark">
          <div className="flex items-center justify-between gap-2 mb-2">
            <div className="flex items-center gap-2">
              <Droplets className="w-5 h-5 text-sky-600 dark:text-sky-400" />
              <span className="font-semibold text-sm">{t('bilgeDepth', currentLanguage)}</span>
            </div>
            <span className="font-bold text-base text-sky-700 dark:text-sky-300 tabular-nums">
              {fseOptions.bilgeWaterDepthCm} cm
            </span>
          </div>
          <div className="grid grid-cols-4 gap-2">
            {[0, 5, 10, 15].map((depth) => (
              <button
                key={depth}
                type="button"
                onClick={() => setBilgeDepth(depth)}
                className={`min-h-[64px] rounded-xl font-bold text-sm border-2 transition-all tabular-nums ${
                  fseOptions.bilgeWaterDepthCm === depth
                    ? 'bg-sky-600 text-white border-sky-700 shadow-sm'
                    : 'bg-slate-50 dark:bg-navy-800 text-fg-light dark:text-fg-dark border-border-light dark:border-border-dark'
                }`}
              >
                {depth === 0 ? t('dry', currentLanguage) : `${depth} cm`}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};