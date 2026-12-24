/**
 * ResilientBoatImage - Shows a lightweight 2D boat silhouette while loading,
 * and a friendly localized tap-to-retry fallback if the image fails to load.
 */

import { useState, type ReactNode } from 'react';
import { RotateCw } from 'lucide-react';
import { BoatSilhouetteSVG } from './BoatLoadingSkeleton';
import { t } from '../../i18n/translations';
import { cn } from '../../utils/cn';

export interface ResilientBoatImageProps {
  src: string;
  alt: string;
  currentLanguage?: string;
  className?: string;
  imgClassName?: string;
  loading?: 'eager' | 'lazy';
  compact?: boolean;
}

export function ResilientBoatImage({
  src,
  alt,
  currentLanguage = 'en',
  className,
  imgClassName,
  loading = 'eager',
  compact = false,
}: ResilientBoatImageProps): ReactNode {
  const [loadedSrc, setLoadedSrc] = useState<string | null>(null);
  const [errorSrc, setErrorSrc] = useState<string | null>(null);
  const [retryCount, setRetryCount] = useState(0);

  const effectiveSrc =
    retryCount > 0
      ? `${src}${src.includes('?') ? '&' : '?'}retry=${retryCount}`
      : src;

  const isLoaded = loadedSrc === effectiveSrc;
  const hasError = errorSrc === effectiveSrc;

  const handleRetry = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    setErrorSrc(null);
    setLoadedSrc(null);
    setRetryCount((n) => n + 1);
  };

  if (hasError) {
    return (
      <div
        role="img"
        aria-label={`${alt} — ${t('boatLoadError', currentLanguage)}`}
        className={cn(
          'relative flex flex-col items-center justify-center gap-2 bg-[#F1F5F9] dark:bg-[#0F1C2E] text-[#075985] dark:text-[#7DD3FC] text-center',
          compact ? 'p-1' : 'p-4',
          className
        )}
      >
        <BoatSilhouetteSVG className={compact ? 'w-10 h-6' : 'w-24 h-12'} />
        {!compact && (
          <>
            <span className="text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC]">
              {t('boatLoadError', currentLanguage)}
            </span>
            <button
              type="button"
              onClick={handleRetry}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-[#075985] hover:bg-[#0C4A6E] text-white text-sm font-bold inline-flex items-center gap-2 cursor-pointer transition-colors"
            >
              <RotateCw className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{t('tapToRetry', currentLanguage)}</span>
            </button>
          </>
        )}
      </div>
    );
  }

  return (
    <div className={cn('relative overflow-hidden bg-[#E2E8F0] dark:bg-[#0B1522]', className)}>
      {!isLoaded && (
        <div
          aria-hidden="true"
          className="absolute inset-0 flex flex-col items-center justify-center gap-1.5 bg-[#F1F5F9] dark:bg-[#0F1C2E] text-[#075985] dark:text-[#7DD3FC]"
        >
          <BoatSilhouetteSVG className={compact ? 'w-9 h-5' : 'w-24 h-12 opacity-80'} />
        </div>
      )}
      <img
        src={effectiveSrc}
        alt={alt}
        loading={loading}
        decoding="async"
        onLoad={() => {
          setLoadedSrc(effectiveSrc);
          setErrorSrc(null);
        }}
        onError={() => setErrorSrc(effectiveSrc)}
        className={cn(
          'w-full h-full object-cover transition-opacity duration-200',
          isLoaded ? 'opacity-100' : 'opacity-0',
          imgClassName
        )}
      />
    </div>
  );
}
