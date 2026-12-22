import { useCallback, useEffect, useMemo, useState } from 'react';
import { X } from 'lucide-react';
import { useI18n } from '../../lib/i18n';
import { useCms } from '../../lib/cms/context';
import type { HelpOnboardingTourId } from '../../lib/cms/types';

const STORAGE_KEY = 'rifad_help_onboarding_v1';

function readDismissed(): Set<string> {
  if (typeof window === 'undefined') return new Set();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    const list = raw ? (JSON.parse(raw) as string[]) : [];
    return new Set(list.filter((x) => typeof x === 'string'));
  } catch {
    return new Set();
  }
}

function persistDismissed(set: Set<string>) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify([...set]));
  } catch {
  }
}

const TOUR_ROUTE: Record<HelpOnboardingTourId, (pathname: string) => boolean> = {
  'first-listing': (p) => p === '/add' || p.startsWith('/add'),
  'account-center': (p) => p.startsWith('/dashboard') || p === '/account',
  'breeder-profile': (p) => p.startsWith('/dashboard'),
  'search-filters': (p) => p === '/listings' || p.startsWith('/listings'),
};

export function HelpOnboardingCoach({ onOpenPath }: { onOpenPath: (path: string) => void }) {
  const { dir, isEn } = useI18n();
  const { docs, text } = useCms();
  const onboarding = docs.helpCenter.onboarding;
  const [dismissed, setDismissed] = useState<Set<string>>(() => readDismissed());
  const [stepIdx, setStepIdx] = useState(0);
  const [hidden, setHidden] = useState(false);

  const path = typeof window !== 'undefined' ? window.location.pathname : '/';

  const activeTour = useMemo(() => {
    if (!onboarding.enabled || hidden) return null;
    const steps = onboarding.steps.filter((s) => s.enabled && !dismissed.has(s.tourId));
    for (const step of steps) {
      const match = TOUR_ROUTE[step.tourId];
      if (match && match(path)) return step;
    }
    return null;
  }, [onboarding, dismissed, hidden, path]);

  const reducedMotion = useMemo(() => {
    if (typeof window === 'undefined') return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }, []);

  const dismissTour = useCallback(
    (tourId: string, finished: boolean) => {
      setDismissed((prev) => {
        const next = new Set(prev);
        next.add(tourId);
        persistDismissed(next);
        return next;
      });
      if (finished) setHidden(true);
    },
    []
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!activeTour) return;
      if (e.key === 'Escape') dismissTour(activeTour.tourId, false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeTour, dismissTour]);

  if (!activeTour) return null;

  const stepsForTour = onboarding.steps.filter((s) => s.tourId === activeTour.tourId && s.enabled);
  const current = stepsForTour[stepIdx] ?? activeTour;
  const total = stepsForTour.length;

  return (
    <div
      dir={dir}
      role="dialog"
      aria-labelledby="rifad-onboarding-title"
      className="fixed z-[85] bottom-[calc(74px+env(safe-area-inset-bottom))] md:bottom-4 start-auto end-2.5 sm:end-4 w-[min(258px,calc(100vw-20px))] sm:w-auto sm:max-w-sm rounded-xl sm:rounded-2xl border border-[#C79A54]/45 bg-[var(--color-surface)] shadow-lg p-2.5 sm:p-4 space-y-1.5 sm:space-y-3"
      style={{ animation: reducedMotion ? undefined : 'fadeIn 0.2s ease' }}
    >
      <div className="flex items-start justify-between gap-1.5 sm:gap-2">
        <h2
          id="rifad-onboarding-title"
          data-preserve-size
          className="font-display text-[10.5px] sm:text-sm font-extrabold leading-tight text-[#4E3B29] dark:text-[#E4D1AB]"
        >
          {text(current.title)}
        </h2>
        <button
          type="button"
          data-preserve-size
          aria-label={isEn ? 'Close' : 'إغلاق'}
          onClick={() => dismissTour(activeTour.tourId, false)}
          className="rifad-hero-focus shrink-0 h-5 w-5 sm:h-auto sm:w-auto flex items-center justify-center p-0.5 sm:p-1 rounded-md sm:rounded-lg text-[var(--color-muted)] hover:text-[var(--color-ink)] cursor-pointer"
        >
          <X className="h-3 w-3 sm:h-4 sm:w-4" aria-hidden="true" />
        </button>
      </div>
      <p
        data-preserve-size
        className="text-[9.5px] sm:text-xs text-[var(--color-muted)] leading-snug sm:leading-relaxed"
      >
        {text(current.body)}
      </p>
      <div className="flex flex-nowrap items-center gap-1.5 sm:gap-2 pt-0.5 sm:pt-0">
        {stepIdx > 0 && (
          <button
            type="button"
            data-preserve-size
            className="rifad-hero-focus h-[24px] sm:h-[36px] px-2 sm:px-3 rounded-[6px] sm:rounded-lg border border-[var(--color-border)] text-[9.5px] sm:text-xs font-bold whitespace-nowrap cursor-pointer"
            onClick={() => setStepIdx((i) => Math.max(0, i - 1))}
          >
            {isEn ? 'Back' : 'السابق'}
          </button>
        )}
        {stepIdx < total - 1 ? (
          <button
            type="button"
            data-preserve-size
            className="rifad-hero-focus h-[24px] sm:h-[36px] px-2.5 sm:px-3 rounded-[6px] sm:rounded-lg bg-[#96734B] hover:bg-[#C79A54] text-white text-[9.5px] sm:text-xs font-extrabold whitespace-nowrap cursor-pointer"
            onClick={() => setStepIdx((i) => i + 1)}
          >
            {isEn ? 'Next' : 'التالي'}
          </button>
        ) : (
          <button
            type="button"
            data-preserve-size
            className="rifad-hero-focus h-[24px] sm:h-[36px] px-2.5 sm:px-3 rounded-[6px] sm:rounded-lg bg-[#4E3B29] hover:bg-[#96734B] text-white text-[9.5px] sm:text-xs font-extrabold whitespace-nowrap cursor-pointer"
            onClick={() => dismissTour(activeTour.tourId, true)}
          >
            {isEn ? 'Finish' : 'تم'}
          </button>
        )}
        <button
          type="button"
          data-preserve-size
          className="rifad-hero-focus h-[24px] sm:h-[36px] px-1.5 sm:px-3 rounded-[6px] sm:rounded-lg text-[9.5px] sm:text-xs font-bold text-[var(--color-muted)] whitespace-nowrap cursor-pointer"
          onClick={() => dismissTour(activeTour.tourId, false)}
        >
          {isEn ? 'Skip' : 'تخطّي'}
        </button>
        <button
          type="button"
          data-preserve-size
          className="rifad-hero-focus h-[24px] sm:h-[36px] px-1.5 sm:px-3 rounded-[6px] sm:rounded-lg text-[9.5px] sm:text-xs font-bold text-[#96734B] whitespace-nowrap cursor-pointer ms-auto"
          onClick={() => onOpenPath('/help')}
        >
          {isEn ? 'Help center' : 'مركز المساعدة'}
        </button>
      </div>
    </div>
  );
}