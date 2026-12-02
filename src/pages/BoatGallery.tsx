/**
 * NeerVahak - Boat Gallery / Library Page
 * Searchable showcase of all craft types with live interactive 3D GLB boat figures,
 * multilingual labels, and liquid glass cards.
 */

import { useMemo, useState, type ReactNode } from 'react';
import { boats } from '../data/boats.json';
import type { BoatSpec } from '../engine/types';
import { Search, X, Eye } from 'lucide-react';
import {
  LiquidWaterLayout,
  PageContent,
  WaterCard,
  WaterButton,
  WaveDivider,
  AnimatedBoat3D,
} from '../components';
import { LanguageSelector } from '../components/LanguageSelector';
import { t } from '../i18n/translations';

const _boats = boats as unknown as BoatSpec[];

interface BoatGalleryProps {
  currentLanguage: string;
  onLanguageChange?: (lang: string) => void;
  onBack: () => void;
  onSelectBoat: (boat: BoatSpec) => void;
}

const regions = [
  'Tamil Nadu',
  'Kerala',
  'Andhra Pradesh',
  'Karnataka',
  'Goa',
  'Maharashtra',
  'Andaman & Nicobar',
  'Odisha',
  'West Bengal',
  'Gujarat',
];

export function BoatGallery({
  currentLanguage,
  onLanguageChange,
  onBack,
  onSelectBoat,
}: BoatGalleryProps): ReactNode {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedRegion, setSelectedRegion] = useState<string>('');
  const [selectedDeckType, setSelectedDeckType] = useState<'all' | 'open' | 'decked'>('all');
  const [previewBoat, setPreviewBoat] = useState<BoatSpec>(_boats[0]);

  const filteredBoats = useMemo(() => {
    return _boats.filter((boat) => {
      const matchesSearch =
        boat.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        boat.nameLocal?.[currentLanguage]?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        boat.description?.toLowerCase().includes(searchTerm.toLowerCase());

      const matchesRegion = selectedRegion === '' || boat.region?.includes(selectedRegion);
      const matchesDeck = selectedDeckType === 'all' || boat.deckType === selectedDeckType;

      return matchesSearch && matchesRegion && matchesDeck;
    });
  }, [searchTerm, selectedRegion, selectedDeckType, currentLanguage]);

  const clearFilters = () => {
    setSearchTerm('');
    setSelectedRegion('');
    setSelectedDeckType('all');
  };

  const hasFilters = searchTerm !== '' || selectedRegion !== '' || selectedDeckType !== 'all';

  return (
    <LiquidWaterLayout backgroundVariant="ocean">
      <PageContent className="max-w-7xl py-6">
        {/* Header */}
        <div className="flex flex-wrap justify-between items-center gap-3 mb-2">
          <WaterButton variant="secondary" size="sm" onClick={onBack}>
            ← {t('back', currentLanguage)}
          </WaterButton>
          <h1 className="text-2xl sm:text-3xl font-extrabold m-0 text-white">
            {t('gallery', currentLanguage)}
          </h1>
          {onLanguageChange && (
            <LanguageSelector currentLanguage={currentLanguage} onChange={onLanguageChange} />
          )}
        </div>

        {/* Interactive 3D Boat Figure Showcase */}
        <WaterCard
          title={t('allCrafts3D', currentLanguage)}
          subtitle={`${previewBoat.nameLocal?.[currentLanguage] || previewBoat.name} • ${t('fleetSubtitle', currentLanguage)}`}
        >
          <AnimatedBoat3D model={previewBoat} showFigureSwitcher />
        </WaterCard>

        <WaveDivider color="sky" height="sm" />

        {/* Search & Filters */}
        <WaterCard>
          <div className="flex flex-col md:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-sea-300" />
              <input
                type="text"
                placeholder={t('searchCrafts', currentLanguage)}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full min-h-[48px] pl-10 pr-4 py-2.5 rounded-xl border border-white/15 bg-navy-900/75 text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-sea-400"
              />
            </div>

            <select
              value={selectedRegion}
              onChange={(e) => setSelectedRegion(e.target.value)}
              className="min-h-[48px] px-4 py-2.5 rounded-xl border border-white/15 bg-navy-900/75 text-white focus:outline-none focus:ring-2 focus:ring-sea-400"
            >
              <option value="">{t('allRegions', currentLanguage)}</option>
              {regions.map((region) => (
                <option key={region} value={region}>
                  {region}
                </option>
              ))}
            </select>

            <select
              value={selectedDeckType}
              onChange={(e) => setSelectedDeckType(e.target.value as typeof selectedDeckType)}
              className="min-h-[48px] px-4 py-2.5 rounded-xl border border-white/15 bg-navy-900/75 text-white focus:outline-none focus:ring-2 focus:ring-sea-400"
            >
              <option value="all">{t('allDeckTypes', currentLanguage)}</option>
              <option value="open">{t('openCraft', currentLanguage)}</option>
              <option value="decked">{t('deckedCraft', currentLanguage)}</option>
            </select>

            {hasFilters && (
              <WaterButton variant="secondary" size="sm" onClick={clearFilters}>
                <X className="w-4 h-4" />
              </WaterButton>
            )}
          </div>

          <div className="text-xs text-slate-300 mt-2 tabular-nums">
            {filteredBoats.length} craft{filteredBoats.length !== 1 ? 's' : ''}
          </div>
        </WaterCard>

        {/* Boat Cards Grid */}
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredBoats.length > 0 ? (
            filteredBoats.map((boat) => (
              <BoatCard
                key={boat.id}
                boat={boat}
                currentLanguage={currentLanguage}
                isPreviewing={previewBoat.id === boat.id}
                onPreview3D={() => setPreviewBoat(boat)}
                onSelect={() => onSelectBoat(boat)}
              />
            ))
          ) : (
            <WaterCard className="col-span-full text-center py-10">
              <Search className="w-10 h-10 mx-auto text-sea-300 mb-2" />
              <h3 className="font-bold text-white mb-2">No craft found</h3>
              {hasFilters && (
                <WaterButton variant="outline" size="sm" onClick={clearFilters}>
                  Clear All Filters
                </WaterButton>
              )}
            </WaterCard>
          )}
        </div>
      </PageContent>
    </LiquidWaterLayout>
  );
}

function BoatCard({
  boat,
  currentLanguage,
  isPreviewing,
  onPreview3D,
  onSelect,
}: {
  boat: BoatSpec;
  currentLanguage: string;
  isPreviewing: boolean;
  onPreview3D: () => void;
  onSelect: () => void;
}): ReactNode {
  return (
    <WaterCard
      className={isPreviewing ? 'border-sea-400/70 ring-1 ring-sea-400/50' : ''}
    >
      <div className="flex justify-between items-start gap-2 mb-2">
        <h3 className="font-extrabold text-base text-white m-0">
          {boat.nameLocal?.[currentLanguage as keyof typeof boat.nameLocal] || boat.name}
        </h3>
        <span className="text-[11px] font-extrabold uppercase px-2.5 py-0.5 rounded-full bg-sea-500/20 border border-sea-400/35 text-sea-200 shrink-0">
          {boat.deckType === 'open' ? t('openCraft', currentLanguage) : t('deckedCraft', currentLanguage)}
        </span>
      </div>

      {boat.region && (
        <div className="text-xs text-slate-300 mb-3">
          {boat.region.join(', ')}
        </div>
      )}

      <div className="grid grid-cols-4 gap-2 mb-3 p-2.5 rounded-xl bg-navy-950/60 border border-white/10 text-center tabular-nums">
        <div>
          <div className="text-sm font-bold text-white">{boat.L}m</div>
          <div className="text-[10px] text-slate-400">LOA</div>
        </div>
        <div>
          <div className="text-sm font-bold text-white">{boat.B}m</div>
          <div className="text-[10px] text-slate-400">Beam</div>
        </div>
        <div>
          <div className="text-sm font-bold text-white">{boat.T}m</div>
          <div className="text-[10px] text-slate-400">Draft</div>
        </div>
        <div>
          <div className="text-sm font-bold text-reef-400">{boat.GM_safe}m</div>
          <div className="text-[10px] text-slate-400">GM Safe</div>
        </div>
      </div>

      {boat.description && (
        <p className="text-xs text-slate-300 line-clamp-2 mb-4">{boat.description}</p>
      )}

      <div className="grid grid-cols-2 gap-2">
        <WaterButton size="sm" variant="secondary" onClick={onPreview3D}>
          <Eye className="w-4 h-4" />
          3D
        </WaterButton>
        <WaterButton size="sm" variant="primary" haptic onClick={onSelect}>
          {t('checkStability', currentLanguage)}
        </WaterButton>
      </div>
    </WaterCard>
  );
}
