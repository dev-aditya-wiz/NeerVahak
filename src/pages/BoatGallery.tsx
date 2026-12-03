/**
 * NeerVahak - Boat Gallery / Library Page (Apple Liquid Glass UI)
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
        <div className="flex flex-wrap justify-between items-center gap-3 mb-2">
          <WaterButton variant="secondary" size="sm" onClick={onBack} className="bg-white/10 text-white border-white/15">
            ← {t('back', currentLanguage)}
          </WaterButton>
          <h1 className="text-2xl sm:text-3xl font-bold m-0 text-white">{t('gallery', currentLanguage)}</h1>
          {onLanguageChange && (
            <LanguageSelector currentLanguage={currentLanguage} onChange={onLanguageChange} />
          )}
        </div>

        <WaterCard
          title={t('allCrafts3D', currentLanguage)}
          subtitle={`${previewBoat.nameLocal?.[currentLanguage] || previewBoat.name} • ${t('fleetSubtitle', currentLanguage)}`}
          className="bg-slate-900/55 border-white/15"
        >
          <AnimatedBoat3D model={previewBoat} showFigureSwitcher />
        </WaterCard>

        <WaveDivider />

        <WaterCard className="bg-slate-900/55 border-white/15">
          <div className="flex flex-col md:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="text"
                placeholder={t('searchCrafts', currentLanguage)}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full min-h-[48px] pl-10 pr-4 py-2.5 rounded-2xl border border-white/15 bg-slate-950/60 text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-400"
              />
            </div>

            <select
              value={selectedRegion}
              onChange={(e) => setSelectedRegion(e.target.value)}
              className="min-h-[48px] px-4 py-2.5 rounded-2xl border border-white/15 bg-slate-950/60 text-white focus:outline-none focus:ring-2 focus:ring-sky-400"
            >
              <option value="">{t('allRegions', currentLanguage)}</option>
              {regions.map((region) => (
                <option key={region} value={region}>{region}</option>
              ))}
            </select>

            <select
              value={selectedDeckType}
              onChange={(e) => setSelectedDeckType(e.target.value as typeof selectedDeckType)}
              className="min-h-[48px] px-4 py-2.5 rounded-2xl border border-white/15 bg-slate-950/60 text-white focus:outline-none focus:ring-2 focus:ring-sky-400"
            >
              <option value="all">{t('allDeckTypes', currentLanguage)}</option>
              <option value="open">{t('openCraft', currentLanguage)}</option>
              <option value="decked">{t('deckedCraft', currentLanguage)}</option>
            </select>

            {hasFilters && (
              <WaterButton variant="secondary" size="sm" onClick={clearFilters} className="bg-white/10 text-white border-white/15">
                <X className="w-4 h-4" />
              </WaterButton>
            )}
          </div>
        </WaterCard>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredBoats.map((boat) => (
            <WaterCard
              key={boat.id}
              className={`bg-slate-900/60 border-white/15 ${previewBoat.id === boat.id ? 'ring-1 ring-sky-400/60 border-sky-400/50' : ''}`}
            >
              <div className="relative aspect-[16/10] w-full rounded-2xl overflow-hidden bg-slate-950 border border-white/10 mb-3">
                <img
                  src={boat.image || '/boats/fishing-boat.png'}
                  alt={boat.nameLocal?.[currentLanguage] || boat.name}
                  loading="lazy"
                  className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                />
                <span className="absolute top-2 right-2 text-[10px] font-semibold uppercase px-2.5 py-0.5 rounded-full bg-slate-950/75 border border-white/15 text-sky-200 backdrop-blur-md">
                  {boat.deckType === 'open' ? t('openCraft', currentLanguage) : t('deckedCraft', currentLanguage)}
                </span>
              </div>

              <h3 className="font-bold text-base text-white m-0">
                {boat.nameLocal?.[currentLanguage as keyof typeof boat.nameLocal] || boat.name}
              </h3>
              {boat.region && <div className="text-xs text-sky-200/85 mt-0.5 mb-3">{boat.region.join(', ')}</div>}

              <div className="grid grid-cols-3 gap-2 mb-3 p-2.5 rounded-xl bg-slate-950/55 border border-white/10 text-center tabular-nums">
                <div>
                  <div className="text-sm font-bold text-white">{boat.L}m</div>
                  <div className="text-[10px] text-slate-200">Length</div>
                </div>
                <div>
                  <div className="text-sm font-bold text-white">{boat.B}m</div>
                  <div className="text-[10px] text-slate-200">Width</div>
                </div>
                <div>
                  <div className="text-sm font-bold text-sky-300">{boat.T}m</div>
                  <div className="text-[10px] text-slate-200">Depth</div>
                </div>
              </div>

              {boat.description && <p className="text-xs text-slate-100 line-clamp-2 mb-4">{boat.description}</p>}

              <div className="grid grid-cols-2 gap-2">
                <WaterButton size="sm" variant="secondary" onClick={() => setPreviewBoat(boat)} className="bg-white/10 text-white border-white/15">
                  <Eye className="w-4 h-4" />
                  3D
                </WaterButton>
                <WaterButton size="sm" variant="primary" haptic onClick={() => onSelectBoat(boat)}>
                  {t('checkStability', currentLanguage)}
                </WaterButton>
              </div>
            </WaterCard>
          ))}
        </div>
      </PageContent>
    </LiquidWaterLayout>
  );
}
