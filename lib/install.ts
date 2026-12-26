// Pure PWA install-prompt logic. Not naggy by design: the banner only
// appears when the browser actually offers install (beforeinstallprompt)
// or on iOS Safari (manual Add to Home Screen), never when already
// installed, and a dismissal silences it for INSTALL_DISMISS_DAYS.

export const INSTALL_DISMISS_DAYS = 30;
export const INSTALL_DISMISSED_KEY = "pawllo-install-dismissed-at";

export function isIosDevice(userAgent: string): boolean {
  return /iphone|ipad|ipod/i.test(userAgent);
}

export function isStandaloneDisplay(input: {
  standaloneMedia?: boolean;
  navigatorStandalone?: boolean;
}): boolean {
  return Boolean(input.standaloneMedia || input.navigatorStandalone);
}

export function shouldShowInstallPrompt(input: {
  standalone: boolean;
  hasDeferredPrompt: boolean;
  isIos: boolean;
  dismissedAt: number | null;
  now: number;
}): boolean {
  if (input.standalone) return false;
  if (!input.hasDeferredPrompt && !input.isIos) return false;
  if (input.dismissedAt != null) {
    const windowMs = INSTALL_DISMISS_DAYS * 24 * 60 * 60 * 1000;
    if (input.now - input.dismissedAt < windowMs) return false;
  }
  return true;
}
