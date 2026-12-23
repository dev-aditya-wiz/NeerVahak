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
    const item = load.items.find((i) => i.type === typeId);
    return item?.count || 0;
  };

  const getTypeDefaultWeight = (typeId: string): number => {
    switch (typeId) {
      case 'catch': {
        const sp = species.find((s) => s.id === selectedSpeciesId);
        return sp?.bucketWeightKg || 15;
      }
      case 'crew':
        return 70;
      case 'fuel':
        return 8.5;
      case 'gear':
        return 20;
      case 'ice':
        return 25;
      default:
        return 10;
    }
  };

  const getTypeName = (typeId: string): string => {
    const found = loadTypes.find((lt) => lt.id === typeId);
    return found ? t(found.labelKey, currentLanguage) : typeId;
  };

  const updateItemCount = (typeId: string, delta: number) => {
    const items = [...load.items];
    const existingItem = items.find((i) => i.type === typeId);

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

    items.forEach((item) => {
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
    <div className="space-y-4">
      {/* Totals Summary */}
      <div className="bg-[#F8FAFC] dark:bg-[#0F1C2E] border border-[#CBD5E1] dark:border-[#263B54] rounded-xl p-3.5">
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs font-bold uppercase tracking-wider text-[#475569] dark:text-[#CBD5E1]">
            {t('totalLoad', currentLanguage)}
          </span>
          <span className="text-lg font-mono font-bold tabular-nums text-[#0F172A] dark:text-[#F8FAFC]">
            {load.totalWeight} kg
          </span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-3 gap-y-1 text-xs tabular-nums text-[#475569] dark:text-[#CBD5E1]">
          <div>{t('catchBuckets', currentLanguage)}: <strong className="text-[#0F172A] dark:text-[#F8FAFC]">{load.totalCatchWeight} kg</strong></div>
          <div>{t('crew', currentLanguage)}: <strong className="text-[#0F172A] dark:text-[#F8FAFC]">{load.totalCrewWeight} kg</strong></div>
          <div>{t('fuel', currentLanguage)}: <strong className="text-[#0F172A] dark:text-[#F8FAFC]">{load.totalFuelWeight} kg</strong></div>
          <div>{t('gearNets', currentLanguage)}: <strong className="text-[#0F172A] dark:text-[#F8FAFC]">{load.totalGearWeight} kg</strong></div>
          <div>{t('iceWater', currentLanguage)}: <strong className="text-[#0F172A] dark:text-[#F8FAFC]">{load.totalIceWeight} kg</strong></div>
        </div>
      </div>

      {/* Stepper Rows */}
      <div className="space-y-2.5">
        {loadTypes.map((type) => {
          const localizedName = t(type.labelKey, currentLanguage);
          const count = getItemCount(type.id);
          const unitWeight = getTypeDefaultWeight(type.id);
          const rowWeight = load.items.find((i) => i.type === type.id)?.totalWeight || 0;

          return (
            <div
              key={type.id}
              className="bg-[#FFFFFF] dark:bg-[#0F1C2E] border border-[#CBD5E1] dark:border-[#263B54] rounded-xl p-3.5 space-y-2.5"
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-10 h-10 rounded-lg bg-[#E0F2FE] dark:bg-[#0C4A6E] text-[#0369A1] dark:text-[#7DD3FC] flex items-center justify-center shrink-0">
                    <type.icon className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <h4 className="font-bold text-sm sm:text-base m-0 text-[#0F172A] dark:text-[#F8FAFC] truncate">
                      {localizedName}
                    </h4>
                    <div className="text-xs font-mono tabular-nums text-[#475569] dark:text-[#CBD5E1]">
                      {unitWeight} kg ea • Total {rowWeight} kg
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                  <button
                    type="button"
                    className="min-h-[52px] min-w-[52px] md:min-h-[48px] md:min-w-[48px] flex items-center justify-center rounded-xl bg-[#FEE2E2] dark:bg-[#3F1215] border border-[#B91C1C] dark:border-[#EF4444] text-[#7F1D1D] dark:text-[#FECACA] hover:bg-[#FECACA] dark:hover:bg-[#5C1A1F] cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                    onClick={() => updateItemCount(type.id, -1)}
                    disabled={count <= 0}
                    aria-label={`Decrease ${localizedName}`}
                  >
                    <Minus className="w-5 h-5" />
                  </button>

                  <span className="text-lg font-mono font-bold w-10 text-center tabular-nums text-[#0F172A] dark:text-[#F8FAFC]">
                    {count}
                  </span>

                  <button
                    type="button"
                    className="min-h-[52px] min-w-[52px] md:min-h-[48px] md:min-w-[48px] flex items-center justify-center rounded-xl bg-[#15803D] border border-[#15803D] text-white hover:bg-[#166534] cursor-pointer transition-colors"
                    onClick={() => updateItemCount(type.id, 1)}
                    aria-label={`Increase ${localizedName}`}
                  >
                    <Plus className="w-5 h-5" />
                  </button>
                </div>
              </div>

              {type.id === 'catch' && (
                <select
                  aria-label="Select catch species"
                  className="w-full min-h-[44px] px-3 py-2 border border-[#CBD5E1] dark:border-[#263B54] rounded-lg bg-[#F8FAFC] dark:bg-[#132236] text-[#0F172A] dark:text-[#F8FAFC] text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#0369A1] dark:focus:ring-[#7DD3FC]"
                  value={selectedSpeciesId}
                  onChange={(e) => {
                    setSelectedSpeciesId(e.target.value);
                    const items = [...load.items];
                    const catchItem = items.find((i) => i.type === 'catch');
                    if (catchItem) {
                      const newSpecies = species.find((s) => s.id === e.target.value);
                      if (newSpecies) {
                        catchItem.weightPerUnit = newSpecies.bucketWeightKg;
                        catchItem.totalWeight = catchItem.count * newSpecies.bucketWeightKg;
                        catchItem.speciesId = e.target.value;
                      }
                    }
                    const totals = {
                      totalWeight: 0,
                      totalCatchWeight: 0,
                      totalCrewWeight: 0,
                      totalFuelWeight: 0,
                      totalGearWeight: 0,
                      totalIceWeight: 0,
                    };
                    items.forEach((item) => {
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
                  {species.map((s) => (
                    <option key={s.id} value={s.id}>
                      {(s.nameLocal as Record<string, string>)?.[currentLanguage] || s.name} ({s.avgWeightKg} kg / {s.bucketWeightKg} kg bucket)
                    </option>
                  ))}
                </select>
              )}
            </div>
          );
        })}
      </div>

      {/* Free-Surface Effect (MGN 526): Loose Catch & Bilge Water */}
      <div className="bg-[#FEF3C7] dark:bg-[#3A2308] border border-[#B45309] dark:border-[#F59E0B] rounded-xl p-4 space-y-3">
        <div className="flex items-start gap-2.5">
          <Waves className="w-5 h-5 text-[#78350F] dark:text-[#FCD34D] shrink-0 mt-0.5" />
          <div>
            <h4 className="font-bold text-sm sm:text-base m-0 text-[#78350F] dark:text-[#FDE68A]">
              {t('looseCatchTitle', currentLanguage)}
            </h4>
            <p className="text-xs m-0 mt-0.5 text-[#78350F]/90 dark:text-[#FDE68A]/90">
              {t('looseCatchSub', currentLanguage)}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={toggleLooseCatch}
          aria-pressed={fseOptions.looseCatchOnDeck}
          className={`w-full min-h-[52px] px-4 py-2.5 rounded-xl border flex items-center justify-between gap-3 text-left cursor-pointer transition-colors ${
            fseOptions.looseCatchOnDeck
              ? 'bg-[#B45309] text-white border-[#92400E]'
              : 'bg-[#FFFFFF] dark:bg-[#132236] text-[#0F172A] dark:text-[#F8FAFC] border-[#CBD5E1] dark:border-[#263B54]'
          }`}
        >
          <span className="font-bold text-sm">{t('looseCatchButton', currentLanguage)}</span>
          <span
            className={`px-2.5 py-1 rounded-md text-xs font-extrabold uppercase shrink-0 ${
              fseOptions.looseCatchOnDeck
                ? 'bg-white text-[#78350F]'
                : 'bg-[#F1F5F9] dark:bg-[#1B2F48] text-[#475569] dark:text-[#CBD5E1]'
            }`}
          >
            {fseOptions.looseCatchOnDeck ? 'ON' : 'OFF'}
          </span>
        </button>

        <div className="bg-[#FFFFFF] dark:bg-[#132236] rounded-xl p-3 border border-[#CBD5E1] dark:border-[#263B54] space-y-2">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-[#0F172A] dark:text-[#F8FAFC]">
              <Droplets className="w-4 h-4 text-[#0369A1] dark:text-[#7DD3FC]" />
              <span className="font-bold text-sm">{t('bilgeDepth', currentLanguage)}</span>
            </div>
            <span className="font-mono font-bold text-sm text-[#0369A1] dark:text-[#7DD3FC] tabular-nums">
              {fseOptions.bilgeWaterDepthCm} cm
            </span>
          </div>
          <div className="grid grid-cols-4 gap-2">
            {[0, 5, 10, 15].map((depth) => (
              <button
                key={depth}
                type="button"
                onClick={() => setBilgeDepth(depth)}
                className={`min-h-[48px] rounded-lg font-bold text-xs sm:text-sm border cursor-pointer tabular-nums transition-colors ${
                  fseOptions.bilgeWaterDepthCm === depth
                    ? 'bg-[#0369A1] text-white border-[#0369A1]'
                    : 'bg-[#F8FAFC] dark:bg-[#0F1C2E] text-[#0F172A] dark:text-[#F8FAFC] border-[#CBD5E1] dark:border-[#263B54] hover:border-[#0369A1]'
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
