'use client';
import { ANALYTICS_ORIGIN, analyticsContext, analyticsEvent } from './analytics-policy';
type EventValue = string | number | boolean;
let currentPageContext: ReturnType<typeof analyticsContext> = null;
export const ANALYTICS_PREFERENCE_KEY = 'ke-consent-v1';
let preferenceWriteFailed = false;
declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}
export function readAnalyticsPreference(): 'accepted' | 'essential' | null {
  if (preferenceWriteFailed) return 'essential';
  try {
    const value = window.localStorage.getItem(ANALYTICS_PREFERENCE_KEY);
    return value === 'accepted' || value === 'essential' ? value : null;
  } catch {
    // A blocked read may hide a saved refusal.
    return 'essential';
  }
}

export function saveAnalyticsPreference(value: 'accepted' | 'essential'): boolean {
  // A failed storage write must still revoke an earlier acceptance in this view.
  try {
    window.localStorage.setItem(ANALYTICS_PREFERENCE_KEY, value);
    preferenceWriteFailed = false;
  } catch {
    preferenceWriteFailed = true;
  }
  window.dispatchEvent(new Event('ke-consent-change'));
  return !preferenceWriteFailed;
}

export function setAnalyticsPageContext(path: string, referrer: string) {
  currentPageContext = analyticsContext(path, referrer);
  return currentPageContext;
}

/** True means queued locally, not that Google received or reported an event. */
export function track(name: string, values: Record<string, EventValue> = {}): boolean {
  try {
    if (typeof window === 'undefined' || window.location.origin !== ANALYTICS_ORIGIN) return false;
    if (readAnalyticsPreference() !== 'accepted' || !window.gtag) return false;
    const freshContext = analyticsContext(window.location.pathname, document.referrer);
    const context =
      currentPageContext?.page_path === freshContext?.page_path ? currentPageContext : freshContext;
    const safeValues = analyticsEvent(name, values);
    if (!context || !safeValues) return false;
    window.gtag('event', name, { ...safeValues, ...context });
    return true;
  } catch {
    // Optional measurement must never interrupt a save, calculation or share action.
    return false;
  }
}
