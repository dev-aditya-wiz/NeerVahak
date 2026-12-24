/**
 * InstallPWAPrompt - Outdoor-readable "Add to Home Screen" prompt for offline reliability.
 * Shows automatically when the browser fires beforeinstallprompt, or displays a concise
 * iOS Safari instruction hint when applicable.
 */

import { useState, type ReactNode } from 'react';
import { Download, Share2, X, CheckCircle2 } from 'lucide-react';
import { promptInstall, usePWAState } from '../../utils/pwa';
import { t } from '../../i18n/translations';
import { cn } from '../../utils/cn';

const DISMISS_KEY = 'neervahak_install_dismissed';

export interface InstallPWAPromptProps {
  currentLanguage: string;
  compact?: boolean;
  className?: string;
}

export function InstallPWAPrompt({
  currentLanguage,
  compact = false,
  className,
}: InstallPWAPromptProps): ReactNode {
  const { canInstall, isInstalled, isIOSInstallable } = usePWAState();
  const [dismissed, setDismissed] = useState(() => {
    try {
      return sessionStorage.getItem(DISMISS_KEY) === 'true';
    } catch {
      return false;
    }
  });
  const [installing, setInstalling] = useState(false);

  if (isInstalled) {
    if (!compact) return null;
    return (
      <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-[#DCFCE7] dark:bg-[#0B331E] border border-[#15803D] text-[#14532D] dark:text-[#BBF7D0] text-sm font-bold">
        <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
        <span>{t('appInstalled', currentLanguage)}</span>
      </div>
    );
  }

  if (!canInstall && !isIOSInstallable) return null;
  if (!compact && dismissed) return null;

  const handleInstall = async () => {
    setInstalling(true);
    try {
      await promptInstall();
    } finally {
      setInstalling(false);
    }
  };

  const handleDismiss = () => {
    setDismissed(true);
    try {
      sessionStorage.setItem(DISMISS_KEY, 'true');
    } catch {
      // Ignore storage errors
    }
  };

  if (compact) {
    if (!canInstall && isIOSInstallable) {
      return (
        <div className="flex items-start gap-2.5 p-3 rounded-xl bg-[#E0F2FE] dark:bg-[#0C2D48] border border-[#075985] dark:border-[#38BDF8] text-[#0C4A6E] dark:text-[#E0F2FE] text-sm font-semibold">
          <Share2 className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
          <span>{t('iosInstallHint', currentLanguage)}</span>
        </div>
      );
    }

    return (
      <button
        type="button"
        onClick={() => void handleInstall()}
        disabled={installing}
        className={cn(
          'w-full min-h-[48px] px-4 py-2.5 rounded-xl bg-[#075985] hover:bg-[#0C4A6E] text-white font-bold text-sm flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60',
          className
        )}
      >
        <Download className="w-5 h-5 shrink-0" aria-hidden="true" />
        <span>{t('installApp', currentLanguage)}</span>
      </button>
    );
  }

  return (
    <div
      role="region"
      aria-label={t('installApp', currentLanguage)}
      className={cn(
        'no-print rounded-2xl border-2 border-[#075985] dark:border-[#38BDF8] bg-[#FFFFFF] dark:bg-[#132236] p-3.5 sm:p-4 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3',
        className
      )}
    >
      <div className="flex items-start gap-3 min-w-0">
        <div className="w-11 h-11 rounded-xl bg-[#E0F2FE] dark:bg-[#0C4A6E] text-[#075985] dark:text-[#7DD3FC] flex items-center justify-center shrink-0">
          {canInstall ? (
            <Download className="w-5 h-5" aria-hidden="true" />
          ) : (
            <Share2 className="w-5 h-5" aria-hidden="true" />
          )}
        </div>
        <div className="min-w-0">
          <div className="text-base font-extrabold text-[#0F172A] dark:text-[#F8FAFC]">
            {t('installApp', currentLanguage)}
          </div>
          <p className="text-sm text-[#334155] dark:text-[#CBD5E1] m-0 mt-0.5 leading-snug">
            {canInstall
              ? t('installAppDesc', currentLanguage)
              : t('iosInstallHint', currentLanguage)}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        {canInstall && (
          <button
            type="button"
            onClick={() => void handleInstall()}
            disabled={installing}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-[#075985] hover:bg-[#0C4A6E] text-white text-sm font-bold cursor-pointer disabled:opacity-60"
          >
            {t('addHomeScreen', currentLanguage)}
          </button>
        )}
        <button
          type="button"
          onClick={handleDismiss}
          aria-label={t('dismissLabel', currentLanguage)}
          className="min-h-[44px] min-w-[44px] rounded-xl border border-[#CBD5E1] dark:border-[#263B54] bg-[#F8FAFC] dark:bg-[#0F1C2E] text-[#0F172A] dark:text-[#F8FAFC] flex items-center justify-center hover:bg-[#E2E8F0] dark:hover:bg-[#1B2F48] cursor-pointer"
        >
          <X className="w-5 h-5" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
