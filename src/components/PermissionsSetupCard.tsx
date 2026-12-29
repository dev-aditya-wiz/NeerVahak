/**
 * PermissionsSetupCard - Fisherman-friendly 3-row permissions manager
 * Location (GPS), Camera (Neer Lens), Notifications (Rough-Sea Alerts).
 * Never auto-prompts on mount; each row has an explicit 1-tap Allow button
 * and a colorblind-safe Allowed / Needed / Blocked status pill.
 */

import { useState, type ReactNode } from 'react';
import {
  MapPin,
  Camera,
  Bell,
  CheckCircle2,
  AlertTriangle,
  OctagonX,
  ShieldCheck,
  Loader2,
} from 'lucide-react';
import {
  requestCameraPermission,
  requestLocationPermission,
  requestNotificationPermission,
  type GeoCoords,
  type PermissionKind,
  type PermissionsSnapshot,
  type PermissionStatus,
} from '../utils/permissions';
import { t } from '../i18n/translations';
import { triggerHaptic } from '../utils/accessibility';
import { SurfaceCard } from './ui/SurfaceCard';
import { cn } from '../utils/cn';

export interface PermissionsSetupCardProps {
  currentLanguage: string;
  permissions: PermissionsSnapshot;
  onPermissionsChange: (next: PermissionsSnapshot) => void;
  onLocationGranted?: (coords: GeoCoords) => void;
  compact?: boolean;
  className?: string;
}

const STATUS_META: Record<
  PermissionStatus,
  { labelKey: string; pillClass: string; Icon: typeof CheckCircle2 }
> = {
  granted: {
    labelKey: 'permAllowed',
    pillClass: 'bg-[#DCFCE7] text-[#14532D] border-[#15803D]',
    Icon: CheckCircle2,
  },
  prompt: {
    labelKey: 'permNeeded',
    pillClass: 'bg-[#FEF3C7] text-[#78350F] border-[#D97706]',
    Icon: AlertTriangle,
  },
  denied: {
    labelKey: 'permBlocked',
    pillClass: 'bg-[#FEE2E2] text-[#7F1D1D] border-[#DC2626]',
    Icon: OctagonX,
  },
};

export function PermissionsSetupCard({
  currentLanguage,
  permissions,
  onPermissionsChange,
  onLocationGranted,
  compact = false,
  className,
}: PermissionsSetupCardProps): ReactNode {
  const [busy, setBusy] = useState<PermissionKind | null>(null);

  const handleRequest = async (kind: PermissionKind) => {
    triggerHaptic('TAP');
    setBusy(kind);
    try {
      if (kind === 'location') {
        const res = await requestLocationPermission();
        onPermissionsChange({ ...permissions, location: res.status });
        if (res.status === 'granted' && res.coords && onLocationGranted) {
          onLocationGranted(res.coords);
        }
      } else if (kind === 'camera') {
        const status = await requestCameraPermission();
        onPermissionsChange({ ...permissions, camera: status });
      } else {
        const status = await requestNotificationPermission();
        onPermissionsChange({ ...permissions, notifications: status });
      }
    } finally {
      setBusy(null);
    }
  };

  const rows: Array<{
    kind: PermissionKind;
    labelKey: string;
    descKey: string;
    Icon: typeof MapPin;
  }> = [
    {
      kind: 'location',
      labelKey: 'permLocationLabel',
      descKey: 'permLocationDesc',
      Icon: MapPin,
    },
    {
      kind: 'camera',
      labelKey: 'permCameraLabel',
      descKey: 'permCameraDesc',
      Icon: Camera,
    },
    {
      kind: 'notifications',
      labelKey: 'permNotifLabel',
      descKey: 'permNotifDesc',
      Icon: Bell,
    },
  ];

  const anyBlocked =
    permissions.location === 'denied' ||
    permissions.camera === 'denied' ||
    permissions.notifications === 'denied';

  return (
    <SurfaceCard
      padding={compact ? 'sm' : 'md'}
      className={cn('space-y-3', className)}
      data-testid="permissions-setup-card"
    >
      <div className="flex items-start gap-2.5">
        <div className="w-9 h-9 rounded-xl bg-[#E0F2FE] border border-[#BAE6FD] text-[#0369A1] flex items-center justify-center shrink-0">
          <ShieldCheck className="w-5 h-5" aria-hidden="true" />
        </div>
        <div className="min-w-0">
          <h3 className="text-sm sm:text-base font-bold text-[#0B1F3A] m-0 leading-tight">
            {t('permTitle', currentLanguage)}
          </h3>
          <p className="text-xs text-[#475569] m-0 mt-0.5 leading-snug">
            {t('permSubtitle', currentLanguage)}
          </p>
        </div>
      </div>

      <div className="space-y-2">
        {rows.map(({ kind, labelKey, descKey, Icon }) => {
          const status = permissions[kind];
          const meta = STATUS_META[status];
          const StatusIcon = meta.Icon;
          const isBusy = busy === kind;

          return (
            <div
              key={kind}
              className="flex flex-col min-[420px]:flex-row min-[420px]:items-center justify-between gap-2.5 p-3 rounded-xl bg-[#F6F8FA] border border-[#E2E8F0]"
              data-testid={`perm-row-${kind}`}
            >
              <div className="flex items-start gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-white border border-[#E2E8F0] text-[#0369A1] flex items-center justify-center shrink-0">
                  <Icon className="w-4 h-4" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-bold text-[#0B1F3A] leading-tight">
                    {t(labelKey, currentLanguage)}
                  </div>
                  <div className="text-xs text-[#475569] mt-0.5 leading-snug">
                    {t(descKey, currentLanguage)}
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 shrink-0">
                <span
                  className={cn(
                    'inline-flex items-center gap-1 px-2.5 py-1 rounded-md border text-xs font-bold whitespace-nowrap',
                    meta.pillClass
                  )}
                  data-testid={`perm-status-${kind}`}
                >
                  <StatusIcon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>{t(meta.labelKey, currentLanguage)}</span>
                </span>

                {status !== 'granted' && (
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => void handleRequest(kind)}
                    data-testid={`perm-allow-${kind}`}
                    className="min-h-[44px] px-3.5 py-1.5 rounded-lg bg-[#0369A1] hover:bg-[#075985] border border-[#0369A1] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60 whitespace-nowrap transition-colors"
                  >
                    {isBusy && <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />}
                    <span>{t('permAllow', currentLanguage)}</span>
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {anyBlocked && (
        <p className="text-xs font-semibold text-[#7F1D1D] bg-[#FEE2E2] border border-[#DC2626] rounded-xl px-3 py-2 m-0">
          {t('permBlockedHint', currentLanguage)}
        </p>
      )}
    </SurfaceCard>
  );
}
