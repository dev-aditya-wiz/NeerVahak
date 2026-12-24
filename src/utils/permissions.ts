/**
 * NeerVahak - Permissions Manager
 * Passive permission checks (no auto-popups on load) + explicit 1-tap request helpers
 * for Location (GPS), Camera (Neer Lens), and Notifications (Rough-Sea Alerts).
 */

export type PermissionKind = 'location' | 'camera' | 'notifications';
export type PermissionStatus = 'granted' | 'prompt' | 'denied';

export interface PermissionsSnapshot {
  location: PermissionStatus;
  camera: PermissionStatus;
  notifications: PermissionStatus;
}

export interface GeoCoords {
  lat: number;
  lon: number;
  capturedAt?: number;
}

const LAST_COORDS_KEY = 'neervahak_last_coords';
const LAST_NOTIF_KEY = 'neervahak_last_safety_notif';

export function normalizePermissionState(state?: string): PermissionStatus {
  if (state === 'granted') return 'granted';
  if (state === 'denied') return 'denied';
  return 'prompt';
}

export function saveLastCoords(coords: GeoCoords): void {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(
      LAST_COORDS_KEY,
      JSON.stringify({
        lat: coords.lat,
        lon: coords.lon,
        capturedAt: coords.capturedAt ?? Date.now(),
      })
    );
  } catch {
    // Ignore storage errors
  }
}

export function loadLastCoords(): GeoCoords | null {
  if (typeof localStorage === 'undefined') return null;
  try {
    const raw = localStorage.getItem(LAST_COORDS_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<GeoCoords>;
    if (typeof parsed.lat === 'number' && typeof parsed.lon === 'number') {
      return {
        lat: parsed.lat,
        lon: parsed.lon,
        capturedAt: typeof parsed.capturedAt === 'number' ? parsed.capturedAt : undefined,
      };
    }
    return null;
  } catch {
    return null;
  }
}

async function queryBrowserPermission(name: 'geolocation' | 'camera'): Promise<PermissionStatus> {
  if (typeof navigator === 'undefined') return 'prompt';
  if (!navigator.permissions?.query) return 'prompt';
  try {
    const status = await navigator.permissions.query({ name: name as PermissionName });
    return normalizePermissionState(status.state);
  } catch {
    return 'prompt';
  }
}

export async function getPermissionsSnapshot(): Promise<PermissionsSnapshot> {
  const [location, camera] = await Promise.all([
    queryBrowserPermission('geolocation'),
    queryBrowserPermission('camera'),
  ]);

  let notifications: PermissionStatus = 'prompt';
  if (typeof Notification !== 'undefined') {
    notifications = normalizePermissionState(
      Notification.permission === 'default' ? 'prompt' : Notification.permission
    );
  }

  return { location, camera, notifications };
}

export async function requestLocationPermission(): Promise<{
  status: PermissionStatus;
  coords?: GeoCoords;
}> {
  if (typeof navigator === 'undefined' || !('geolocation' in navigator)) {
    return { status: 'denied' };
  }

  return new Promise((resolve) => {
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords: GeoCoords = {
          lat: Number(pos.coords.latitude.toFixed(4)),
          lon: Number(pos.coords.longitude.toFixed(4)),
          capturedAt: Date.now(),
        };
        saveLastCoords(coords);
        resolve({ status: 'granted', coords });
      },
      (err) => {
        if (err.code === err.PERMISSION_DENIED) {
          resolve({ status: 'denied' });
        } else {
          resolve({ status: 'prompt' });
        }
      },
      { enableHighAccuracy: false, timeout: 9000, maximumAge: 300000 }
    );
  });
}

export async function requestCameraPermission(): Promise<PermissionStatus> {
  if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
    return 'denied';
  }
  try {
    const stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: { ideal: 'environment' } },
      audio: false,
    });
    stream.getTracks().forEach((track) => track.stop());
    return 'granted';
  } catch (err) {
    if (
      err instanceof DOMException &&
      (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError')
    ) {
      return 'denied';
    }
    return 'prompt';
  }
}

export async function requestNotificationPermission(): Promise<PermissionStatus> {
  if (typeof Notification === 'undefined') return 'denied';
  try {
    const perm = await Notification.requestPermission();
    return normalizePermissionState(perm === 'default' ? 'prompt' : perm);
  } catch {
    return 'denied';
  }
}

export function sendSafetyNotification(title: string, body: string): boolean {
  if (typeof Notification === 'undefined' || Notification.permission !== 'granted') {
    return false;
  }
  try {
    const lastTs = Number(sessionStorage.getItem(LAST_NOTIF_KEY) || '0');
    if (Date.now() - lastTs < 60 * 60 * 1000) {
      return false;
    }
    sessionStorage.setItem(LAST_NOTIF_KEY, String(Date.now()));
  } catch {
    // Ignore storage errors
  }

  try {
    new Notification(title, {
      body,
      icon: '/pwa-192.png',
      badge: '/pwa-192.png',
      tag: 'neervahak-sea-alert',
    });
    return true;
  } catch {
    return false;
  }
}
