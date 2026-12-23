/**
 * NeerVahak - Boat Gallery / Library Page
 * Clean filterable vessel grid with optional 3D preview modal.
 */

import { lazy, Suspense, useMemo, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { boats } from '../data/boats.json';
import type { BoatSpec } from '../engine/types';
import { Search, X, Eye, ArrowLeft } from 'lucide-react';
import { SurfaceCard, ActionButton } from '../components';
import { t } from '../i18n/translations';

const LazyAnimatedBoat3D = lazy(() =>
  import('../components/AnimatedBoat3D').then((m) => ({ default: m.AnimatedBoat3D }))
);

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
  onBack,
  onSelectBoat,
}: BoatGalleryProps): ReactNode {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedRegion, setSelectedRegion] = useState<string>('');
  const [selectedDeckType, setSelectedDeckType] = useState<'all' | 'open' | 'decked'>('all');
  const [previewBoat, setPreviewBoat] = useState<BoatSpec | null>(null);
  const [activePreviewBoat, setActivePreviewBoat] = useState<BoatSpec | null>(null);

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
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold m-0 text-[#0F172A] dark:text-[#F8FAFC]">
            {t('gallery', currentLanguage)}
          </h1>
          <p className="text-sm text-[#475569] dark:text-[#CBD5E1] m-0 mt-0.5">
            {t('compareDimensionsSub', currentLanguage)}
          </p>
        </div>
        <ActionButton variant="outline" size="sm" onClick={onBack}>
          <ArrowLeft className="w-4 h-4" />
          <span>{t('back', currentLanguage)}</span>
        </ActionButton>
      </div>

      {/* Filters */}
      <SurfaceCard padding="sm">
        <div className="flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#475569] dark:text-[#CBD5E1]" />
            <input
              type="text"
              placeholder={t('searchCrafts', currentLanguage)}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full min-h-[48px] pl-10 pr-4 py-2 rounded-lg border border-[#CBD5E1] dark:border-[#263B54] bg-[#F8FAFC] dark:bg-[#0F1C2E] text-[#0F172A] dark:text-[#F8FAFC] placeholder-[#64748B] dark:placeholder-[#94A3B8] text-sm focus:outline-none focus:ring-2 focus:ring-[#0369A1] dark:focus:ring-[#7DD3FC]"
            />
          </div>

          <select
            aria-label="Filter by region"
            value={selectedRegion}
            onChange={(e) => setSelectedRegion(e.target.value)}
            className="min-h-[48px] px-3.5 py-2 rounded-lg border border-[#CBD5E1] dark:border-[#263B54] bg-[#F8FAFC] dark:bg-[#0F1C2E] text-[#0F172A] dark:text-[#F8FAFC] text-sm focus:outline-none focus:ring-2 focus:ring-[#0369A1] dark:focus:ring-[#7DD3FC]"
          >
            <option value="">{t('allRegions', currentLanguage)}</option>
            {regions.map((region) => (
              <option key={region} value={region}>
                {region}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by deck type"
            value={selectedDeckType}
            onChange={(e) => setSelectedDeckType(e.target.value as typeof selectedDeckType)}
            className="min-h-[48px] px-3.5 py-2 rounded-lg border border-[#CBD5E1] dark:border-[#263B54] bg-[#F8FAFC] dark:bg-[#0F1C2E] text-[#0F172A] dark:text-[#F8FAFC] text-sm focus:outline-none focus:ring-2 focus:ring-[#0369A1] dark:focus:ring-[#7DD3FC]"
          >
            <option value="all">{t('allDeckTypes', currentLanguage)}</option>
            <option value="open">{t('openCraft', currentLanguage)}</option>
            <option value="decked">{t('deckedCraft', currentLanguage)}</option>
          </select>

          {hasFilters && (
            <ActionButton variant="secondary" size="md" onClick={clearFilters}>
              <X className="w-4 h-4" />
              <span>{t('clearLabel', currentLanguage)}</span>
            </ActionButton>
          )}
        </div>
      </SurfaceCard>

      {/* Vessel Grid */}
      {filteredBoats.length === 0 ? (
        <SurfaceCard className="text-center py-10">
          <p className="text-sm text-[#475569] dark:text-[#CBD5E1] m-0">
            {t('noVesselsMatch', currentLanguage)}
          </p>
        </SurfaceCard>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredBoats.map((boat) => {
            const label = boat.nameLocal?.[currentLanguage as keyof typeof boat.nameLocal] || boat.name;
            return (
              <SurfaceCard key={boat.id} padding="none" className="overflow-hidden flex flex-col">
                <div className="relative aspect-[16/10] w-full bg-gradient-to-b from-[#E0F2FE]/80 via-[#F8FAFC]/90 to-[#E0F2FE]/55 dark:from-[#0C2338] dark:to-[#0B1522] border-b border-[#CBD5E1] dark:border-[#263B54] flex items-center justify-center p-3">
                  <img
                    src={boat.image || '/boats/hodi.png?v=2'}
                    alt={label}
                    loading="lazy"
                    className="w-full h-full object-contain drop-shadow-[0_8px_14px_rgba(15,23,42,0.16)]"
                  />
                  <span className="absolute top-2 right-2 text-[10px] font-bold uppercase px-2 py-0.5 rounded-md bg-[#0F172A]/85 text-white">
                    {boat.deckType === 'open'
                      ? t('openCraft', currentLanguage)
                      : t('deckedCraft', currentLanguage)}
                  </span>
                </div>

                <div className="p-4 flex-1 flex flex-col gap-3">
                  <div>
                    <h3 className="font-bold text-base text-[#0F172A] dark:text-[#F8FAFC] m-0">
                      {label}
                    </h3>
                    {boat.region && (
                      <div className="text-xs text-[#0369A1] dark:text-[#7DD3FC] font-medium mt-0.5">
                        {boat.region.join(', ')}
                      </div>
                    )}
                  </div>

                  <div className="grid grid-cols-3 gap-2 p-2.5 rounded-lg bg-[#F8FAFC] dark:bg-[#0F1C2E] border border-[#CBD5E1] dark:border-[#263B54] text-center tabular-nums">
                    <div>
                      <div className="text-sm font-mono font-bold text-[#0F172A] dark:text-[#F8FAFC]">{boat.L}m</div>
                      <div className="text-[11px] text-[#475569] dark:text-[#CBD5E1]">{t('lengthLabel', currentLanguage)}</div>
                    </div>
                    <div>
                      <div className="text-sm font-mono font-bold text-[#0F172A] dark:text-[#F8FAFC]">{boat.B}m</div>
                      <div className="text-[11px] text-[#475569] dark:text-[#CBD5E1]">{t('beamLabel', currentLanguage)}</div>
                    </div>
                    <div>
                      <div className="text-sm font-mono font-bold text-[#0369A1] dark:text-[#7DD3FC]">{boat.T}m</div>
                      <div className="text-[11px] text-[#475569] dark:text-[#CBD5E1]">{t('draftLabel', currentLanguage)}</div>
                    </div>
                  </div>

                  {boat.description && (
                    <p className="text-xs text-[#475569] dark:text-[#CBD5E1] m-0 line-clamp-2 flex-1">
                      {boat.description}
                    </p>
                  )}

                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <ActionButton
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setPreviewBoat(boat);
                        setActivePreviewBoat(boat);
                      }}
                    >
                      <Eye className="w-4 h-4" />
                      <span>{t('view3D', currentLanguage)}</span>
                    </ActionButton>
                    <ActionButton
                      variant="primary"
                      size="sm"
                      onClick={() => onSelectBoat(boat)}
                    >
                      <span>{t('selectLabel', currentLanguage)}</span>
                    </ActionButton>
                  </div>
                </div>
              </SurfaceCard>
            );
          })}
        </div>
      )}

      {/* Optional 3D Preview Modal */}
      {previewBoat &&
        createPortal(
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-[#0B1522]/75 backdrop-blur-sm"
            role="dialog"
            aria-modal="true"
            aria-label={t('preview3D', currentLanguage)}
            onClick={() => {
              setPreviewBoat(null);
              setActivePreviewBoat(null);
            }}
          >
            <div
              className="w-full max-w-2xl max-h-[94vh] overflow-y-auto rounded-2xl bg-[#FFFFFF] dark:bg-[#132236] border border-[#CBD5E1] dark:border-[#263B54] p-4 space-y-3 shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-base font-bold m-0 text-[#0F172A] dark:text-[#F8FAFC] truncate">
                  {t('preview3D', currentLanguage)} —{' '}
                  {(activePreviewBoat ?? previewBoat).nameLocal?.[
                    currentLanguage as keyof typeof previewBoat.nameLocal
                  ] || (activePreviewBoat ?? previewBoat).name}
                </h2>
                <button
                  type="button"
                  onClick={() => {
                    setPreviewBoat(null);
                    setActivePreviewBoat(null);
                  }}
                  aria-label="Close 3D Preview"
                  className="min-h-[44px] min-w-[44px] shrink-0 rounded-lg border border-[#CBD5E1] dark:border-[#263B54] flex items-center justify-center text-[#0F172A] dark:text-[#F8FAFC] hover:bg-[#F1F5F9] dark:hover:bg-[#1E334D] transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <Suspense
                fallback={
                  <div className="h-[320px] rounded-xl bg-[#0B1522] flex items-center justify-center text-[#7DD3FC] text-sm font-semibold">
                    {t('loading3D', currentLanguage)}
                  </div>
                }
              >
                <LazyAnimatedBoat3D
                  model={previewBoat}
                  currentLanguage={currentLanguage}
                  showFigureSwitcher
                  onActiveBoatChange={(nextBoat) => setActivePreviewBoat(nextBoat)}
                />
              </Suspense>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
