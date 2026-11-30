/**
 * NeerVahak - PWA Utilities
 * Service worker registration, install prompt, and offline handling
 */

import { savePreferences, loadPreferences } from './storage';

let deferredPrompt: any = null;
let isInstalled = false;

/**
 * Register service worker for PWA
 */
export async function registerServiceWorker(): Promise<void> {
  if ('serviceWorker' in navigator) {
    try {
      const serviceWorkerUrl = import.meta.env.DEV ? '/dev-sw.js?dev-sw' : '/sw.js';
      const registration = await navigator.serviceWorker.register(serviceWorkerUrl);
      console.log('Service Worker registered:', registration);

      // Update ready to handle install prompts
      navigator.serviceWorker.ready.then(registration => {
        console.log('Service Worker ready:', registration);
        checkIfInstalled();
      });
    } catch (error) {
      console.error('Service Worker registration failed:', error);
    }
  }
}

/**
 * Check if app is already installed (running as standalone)
 */
export function checkIfInstalled(): boolean {
  isInstalled = window.matchMedia('(display-mode: standalone)').matches ||
                (window.navigator as any).standalone === true ||
                document.referrer.includes('android-app://');
  return isInstalled;
}

/**
 * Listen for beforeinstallprompt event
 */
export function setupInstallPrompt(): void {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e;
    // Show install button in UI
    dispatchEvent(new CustomEvent('pwa-install-available'));
  });

  window.addEventListener('appinstalled', () => {
    isInstalled = true;
    deferredPrompt = null;
    dispatchEvent(new CustomEvent('pwa-installed'));
    console.log('PWA was installed');
  });
}

/**
 * Trigger PWA installation
 */
export async function promptInstall(): Promise<boolean> {
  if (!deferredPrompt) {
    return false;
  }

  deferredPrompt.prompt();
  const { outcome } = await deferredPrompt.wait();

  if (outcome === 'accepted') {
    isInstalled = true;
    deferredPrompt = null;
  }

  return outcome === 'accepted';
}

/**
 * Check if PWA can be installed
 */
export function canInstall(): boolean {
  return deferredPrompt !== null && !isInstalled;
}

/**
 * Get installation status
 */
export function getInstallStatus(): { canInstall: boolean; isInstalled: boolean } {
  return {
    canInstall: canInstall(),
    isInstalled,
  };
}

/**
 * Handle offline fallback
 */
export function handleOffline(): void {
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.controller?.postMessage({
      type: 'CACHE_FALLBACK',
    });
  }
}

/**
 * Clear all caches (for debugging/testing)
 */
export async function clearAllCaches(): Promise<void> {
  if ('caches' in window) {
    const cacheNames = await caches.keys();
    await Promise.all(cacheNames.map(name => caches.delete(name)));
  }
}

/**
 * Check network status
 */
export function isOnline(): boolean {
  return navigator.onLine !== undefined ? navigator.onLine : true;
}

/**
 * Listen for network changes
 */
export function onNetworkChange(callback: (online: boolean) => void): () => void {
  const handler = () => callback(navigator.onLine || false);
  window.addEventListener('online', handler);
  window.addEventListener('offline', handler);

  return () => {
    window.removeEventListener('online', handler);
    window.removeEventListener('offline', handler);
  };
}

/**
 * Update last used boat in preferences
 */
export async function updateLastUsedBoat(boatId: string): Promise<void> {
  const prefs = await loadPreferences();
  await savePreferences({ ...prefs, lastUsedBoat: boatId });
}

/**
 * Get last used boat
 */
export async function getLastUsedBoat(): Promise<string | undefined> {
  const prefs = await loadPreferences();
  return prefs?.lastUsedBoat;
}

/**
 * Initialize PWA
 */
export async function initPWA(): Promise<void> {
  setupInstallPrompt();
  await registerServiceWorker();
}

/**
 * Dispatch custom events for PWA state changes
 */
function dispatchEvent(event: CustomEvent): void {
  window.dispatchEvent(event);
}

// Export hooks for React components
export const usePWAState = () => {
  const [canInstall, setCanInstall] = React.useState(canInstall());
  const [isInstalledState, setIsInstalled] = React.useState(checkIfInstalled());
  const [isOnlineState, setIsOnline] = React.useState(isOnline());

  React.useEffect(() => {
    // Initialize install state
    const handleInstallAvailable = () => setCanInstall(true);
    const handleInstalled = () => {
      setIsInstalled(true);
      setCanInstall(false);
    };

    window.addEventListener('pwa-install-available', handleInstallAvailable);
    window.addEventListener('pwa-installed', handleInstalled);

    // Network status
    const Unsubscribe = onNetworkChange(setIsOnline);

    // Check initial state
    setIsInstalled(checkIfInstalled());
    setCanInstall(canInstall());

    return () => {
      Unsubscribe();
      window.removeEventListener('pwa-install-available', handleInstallAvailable);
      window.removeEventListener('pwa-installed', handleInstalled);
    };
  }, []);

  return { canInstall, isInstalled: isInstalledState, isOnline: isOnlineState };
};