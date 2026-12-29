/**
 * NeerVahak - Boat Gallery / Library Page
 * Clean filterable vessel grid with optional 3D preview modal.
 */

import { lazy, Suspense, useMemo, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { boats } from '../data/boats.json';
import type { BoatSpec } from '../engine/types';
import { Search, X, Eye, ArrowLeft, CheckCircle2 } from 'lucide-react';
import {
  SurfaceCard,
  ActionButton,
  ResilientBoatImage,
  BoatLoadingSkeleton,
} from '../components';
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
  selectedBoatId?: string;
  engineerMode?: boolean;
}

function getSimpleBoatSizeKey(lengthM: number): string {
  if (lengthM < 6.5) return 'boatSizeSmall';
  if (lengthM < 9.5) return 'boatSizeMedium';
  return 'boatSizeBig';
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
  selectedBoatId,
  engineerMode = false,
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
          <h1 className="text-2xl font-extrabold m-0 text-[var(--fg)] abyssal-text-glow">
            {engineerMode ? t('gallery', currentLanguage) : t('yourBoat', currentLanguage)}
          </h1>
          {engineerMode && (
            <p className="text-sm text-[var(--muted)] m-0 mt-0.5">
              {t('compareDimensionsSub', currentLanguage)}
            </p>
          )}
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
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#7DD3FC] [.daylight-harbor_&]:text-[#475569]" />
            <input
              type="text"
              placeholder={engineerMode ? t('searchCrafts', currentLanguage) : t('searchBoatPlaceholder', currentLanguage)}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full min-h-[48px] pl-10 pr-4 py-2 rounded-xl border border-sky-200/28 bg-[rgba(4,15,34,0.65)] text-[var(--fg)] placeholder-sky-200/50 [.daylight-harbor_&]:bg-[#F8FAFC] [.daylight-harbor_&]:border-[#CBD5E1] [.daylight-harbor_&]:placeholder-[#64748B] text-sm focus:outline-none focus:ring-2 focus:ring-[#38BDF8]"
            />
          </div>

          <select
            aria-label="Filter by region"
            value={selectedRegion}
            onChange={(e) => setSelectedRegion(e.target.value)}
            className="min-h-[48px] px-3.5 py-2 rounded-xl border border-sky-200/28 bg-[rgba(4,15,34,0.65)] text-[var(--fg)] [.daylight-harbor_&]:bg-[#F8FAFC] [.daylight-harbor_&]:border-[#CBD5E1] text-sm focus:outline-none focus:ring-2 focus:ring-[#38BDF8]"
          >
            <option value="">{t('allRegions', currentLanguage)}</option>
            {regions.map((region) => (
              <option key={region} value={region}>
                {region}
              </option>
            ))}
          </select>

          {engineerMode && (
            <select
              aria-label="Filter by deck type"
              value={selectedDeckType}
              onChange={(e) => setSelectedDeckType(e.target.value as typeof selectedDeckType)}
              className="min-h-[48px] px-3.5 py-2 rounded-xl border border-sky-200/28 bg-[rgba(4,15,34,0.65)] text-[var(--fg)] [.daylight-harbor_&]:bg-[#F8FAFC] [.daylight-harbor_&]:border-[#CBD5E1] text-sm focus:outline-none focus:ring-2 focus:ring-[#38BDF8]"
            >
              <option value="all">{t('allDeckTypes', currentLanguage)}</option>
              <option value="open">{t('openCraft', currentLanguage)}</option>
              <option value="decked">{t('deckedCraft', currentLanguage)}</option>
            </select>
          )}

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
            const isSelected = selectedBoatId === boat.id;
            return (
              <SurfaceCard
                key={boat.id}
                padding="none"
                className={
                  isSelected
                    ? 'overflow-hidden flex flex-col ring-2 ring-emerald-400 border-emerald-400/70 shadow-[0_0_28px_-10px_rgba(34,197,94,0.55)] transition-transform duration-200 hover:-translate-y-1'
                    : 'overflow-hidden flex flex-col hover:border-sky-300/60 hover:-translate-y-1 transition-all duration-200'
                }
              >
                <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#020c1b] border-b border-sky-200/18">
                  <ResilientBoatImage
                    src={boat.image || '/boats/hodi.webp?v=5'}
                    alt={label}
                    loading="lazy"
                    currentLanguage={currentLanguage}
                    className="w-full h-full"
                    imgClassName="transition-transform duration-300 hover:scale-[1.03]"
                  />
                  <span className="absolute top-2 right-2 text-xs font-bold uppercase px-2.5 py-1 rounded-md bg-[#0F172A] text-white">
                    {engineerMode
                      ? boat.deckType === 'open'
                        ? t('openCraft', currentLanguage)
                        : t('deckedCraft', currentLanguage)
                      : t(getSimpleBoatSizeKey(boat.L), currentLanguage)}
                  </span>
                  {isSelected && (
                    <span className="absolute top-2 left-2 inline-flex items-center gap-1 text-xs font-bold px-2.5 py-1 rounded-md bg-[#15803D] text-white">
                      <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{t('selectedBoatBadge', currentLanguage)}</span>
                    </span>
                  )}
                </div>

                <div className="p-4 flex-1 flex flex-col gap-3">
                  <div>
                    <h3 className="font-bold text-lg text-[var(--fg)] m-0">
                      {label}
                    </h3>
                    {boat.region && (
                      <div className="text-xs text-[#7DD3FC] [.daylight-harbor_&]:text-[#0369A1] font-medium mt-0.5">
                        {boat.region.join(', ')}
                      </div>
                    )}
                  </div>

                  {engineerMode && (
                    <>
                      <div className="grid grid-cols-3 gap-2 p-2.5 rounded-xl bg-[rgba(2,12,28,0.55)] border border-sky-200/18 [.daylight-harbor_&]:bg-[#F8FAFC] [.daylight-harbor_&]:border-[#CBD5E1] text-center tabular-nums">
                        <div>
                          <div className="text-sm font-mono font-bold text-[var(--fg)]">{boat.L}m</div>
                          <div className="text-[11px] text-[var(--muted)]">{t('lengthLabel', currentLanguage)}</div>
                        </div>
                        <div>
                          <div className="text-sm font-mono font-bold text-[var(--fg)]">{boat.B}m</div>
                          <div className="text-[11px] text-[var(--muted)]">{t('beamLabel', currentLanguage)}</div>
                        </div>
                        <div>
                          <div className="text-sm font-mono font-bold text-[#38BDF8] [.daylight-harbor_&]:text-[#0369A1]">{boat.T}m</div>
                          <div className="text-[11px] text-[var(--muted)]">{t('draftLabel', currentLanguage)}</div>
                        </div>
                      </div>

                      {boat.description && (
                        <p className="text-xs text-[var(--muted)] m-0 line-clamp-2 flex-1">
                          {boat.description}
                        </p>
                      )}
                    </>
                  )}

                  {engineerMode ? (
                    <div className="grid grid-cols-2 gap-2 pt-1 mt-auto">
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
                  ) : (
                    <ActionButton
                      variant={isSelected ? 'safe' : 'primary'}
                      size="md"
                      fullWidth
                      onClick={() => onSelectBoat(boat)}
                      className="mt-auto min-h-[52px] rounded-xl"
                    >
                      <CheckCircle2 className="w-5 h-5 shrink-0" aria-hidden="true" />
                      <span>{t('selectThisBoat', currentLanguage)}</span>
                    </ActionButton>
                  )}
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
              className="w-full max-w-2xl max-h-[94vh] overflow-y-auto rounded-2xl bg-[rgba(6,20,42,0.92)] backdrop-blur-xl border border-sky-200/32 [.daylight-harbor_&]:bg-white [.daylight-harbor_&]:border-[#CBD5E1] p-4 space-y-3 shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-base font-bold m-0 text-[var(--fg)] truncate">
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
                  className="min-h-[44px] min-w-[44px] shrink-0 rounded-lg border border-sky-200/32 flex items-center justify-center text-[var(--fg)] hover:bg-sky-400/15 transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <Suspense
                fallback={
                  <BoatLoadingSkeleton
                    dark
                    currentLanguage={currentLanguage}
                    className="h-[320px]"
                  />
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
