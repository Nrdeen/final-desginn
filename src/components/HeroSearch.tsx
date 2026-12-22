import { StyledSelect } from './StyledSelect';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  MapPin,
  Pause,
  Play,
  Search,
  SlidersHorizontal,
  Tag,
  X,
} from 'lucide-react';
import type { Breed, Category, Region } from '../types/marketplace';
import { useI18n } from '../lib/i18n';
import { useCms, useCmsNavigate } from '../lib/cms/context';
import { hexToRgba } from '../lib/cms/color';
import { focalToPosition, isSlideLive, pickList, pickResponsiveRef, resolveImageRef } from '../lib/cms/runtime';
import type { BannerHeight, CmsCta, ResponsiveImageSet } from '../lib/cms/types';
import {
  resolveHeroKeyAction,
  resolveHeroSwipeDirection,
  stepHeroSlide,
} from '../lib/hero-slider';

export interface QuickFilterValues {
  q: string;
  categoryId: string;
  breedId: string;
  regionId: string;
  maxPrice: string;
}

interface HeroSearchProps {
  categories: Category[];
  breeds: Breed[];
  regions: Region[];
  theme?: 'light' | 'dark';
  onSearch: (filters: QuickFilterValues) => void;
  onBrowseAll: () => void;
  onAddListing?: () => void;
  onExploreBreeds?: () => void;
  onHowItWorks?: () => void;
}

interface HeroSlideDef {
  id: string;
  kicker: string;
  title: string;
  description: string;
  showSearchBar: boolean;
  primaryCta: { label: string; target: string } | null;
  secondaryCta: { label: string; target: string } | null;
  images: ResponsiveImageSet;
  alt: string;
  posMobile: string;
  posTablet: string;
  posDesktop: string;
  /** Optional desktop framing cap so tall foreground subjects never get awkwardly bottom-cropped */
  balancedDesktopFrame: boolean;
  overlayColor: string;
  overlayOpacity: number;
  textAlign: 'start' | 'center' | 'end';
  textColor: string;
}

const HERO_MOBILE_HEIGHT: Record<BannerHeight, string> = {
  compact: 'h-[124px]',
  standard: 'h-[138px]',
  tall: 'h-[160px]',
};

const HERO_TABLET_HEIGHT: Record<BannerHeight, string> = {
  compact: 'sm:h-[212px]',
  standard: 'sm:h-[238px]',
  tall: 'sm:h-[272px]',
};

function findCategoryId(categories: Category[], keywords: string[]): string {
  const match = categories.find((cat) => {
    const haystack = `${cat.id} ${cat.slug} ${cat.name}`.toLowerCase();
    return keywords.some((kw) => haystack.includes(kw.toLowerCase()));
  });
  return match?.id ?? '';
}

export function HeroSearch({
  categories,
  regions,
  theme,
  onSearch,
  onBrowseAll,
  onAddListing,
  onExploreBreeds,
  onHowItWorks,
}: HeroSearchProps) {
  const { isEn, dir, lang } = useI18n();
  const { docs, text, media, nowMs } = useCms();
  const cmsNavigate = useCmsNavigate();
  const carousel = docs.homeHero.carousel;
  const heroHeights = docs.responsive.heroImageHeight;
  const promo = docs.pages.promoOffer;
  const autoplayIntervalMs = carousel.intervalMs;
  const isRtl = dir === 'rtl';

  const topCategories = useMemo(
    () => categories.filter((c) => !c.parentId),
    [categories],
  );
  const topRegions = useMemo(
    () => regions.filter((r) => !r.parentId),
    [regions],
  );

  const slides = useMemo<HeroSlideDef[]>(() => {
    const live = docs.homeHero.slides.filter((slide) => isSlideLive(slide, nowMs));
    const source = live.length ? live : docs.homeHero.slides.slice(0, 1);
    const cta = (c: CmsCta) => {
      const label = text(c.label);
      return label && c.target ? { label, target: c.target } : null;
    };
    return source.map((slide) => ({
      id: slide.id,
      kicker: text(slide.eyebrow),
      title: text(slide.title),
      description: text(slide.description),
      showSearchBar: slide.showSearch,
      primaryCta: cta(slide.primaryCta),
      secondaryCta: cta(slide.secondaryCta),
      images: slide.images,
      alt: text(slide.alt),
      posMobile: focalToPosition(slide.focal.mobile),
      posTablet: focalToPosition(slide.focal.tablet),
      posDesktop: focalToPosition(slide.focal.desktop),
      balancedDesktopFrame: slide.balancedFrame,
      overlayColor: slide.overlayColor,
      overlayOpacity: slide.overlayOpacity,
      textAlign: slide.textAlign,
      textColor: slide.textColor,
    }));
  }, [docs.homeHero.slides, nowMs, text]);

  const totalSlides = slides.length;
  const [activeSlide, setActiveSlide] = useState(0);
  const [slideEpoch, setSlideEpoch] = useState(0);
  const [userPaused, setUserPaused] = useState(false);
  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const [isFocusInside, setIsFocusInside] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const [isHiddenTab, setIsHiddenTab] = useState(false);
  const [offerModalOpen, setOfferModalOpen] = useState(false);
  const [loadedSlides, setLoadedSlides] = useState<Set<number>>(() => new Set([0]));
  const [failedSlides, setFailedSlides] = useState<Set<string>>(() => new Set());
  const [domIsDark, setDomIsDark] = useState<boolean>(
    () => typeof document !== 'undefined' && document.documentElement.classList.contains('dark'),
  );

  // Slide 1 integrated search form state
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategoryId, setSelectedCategoryId] = useState('');
  const [selectedRegionId, setSelectedRegionId] = useState('');
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);

  const touchStartRef = useRef<{ x: number; y: number } | null>(null);
  const mobileFilterBtnRef = useRef<HTMLButtonElement | null>(null);
  const remainingRef = useRef<number>(autoplayIntervalMs);
  const lastTickRef = useRef<number>(Date.now());

  const safeSlide = ((activeSlide % totalSlides) + totalSlides) % totalSlides;
  const currentSlide = slides[safeSlide] ?? slides[0];
  const isDark = theme ? theme === 'dark' : domIsDark;

  const searchPausesAutoplay = isSearchFocused && Boolean(currentSlide?.showSearchBar);
  const isEffectivelyPaused =
    !carousel.autoplay ||
    userPaused ||
    offerModalOpen ||
    mobileFilterOpen ||
    searchPausesAutoplay ||
    (carousel.pauseOnHover && isHovered) ||
    isHiddenTab ||
    totalSlides <= 1;
  const [reducedMotion, setReducedMotion] = useState(false);
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    setReducedMotion(window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }, []);

  // Sync dark mode from DOM when theme prop is omitted
  useEffect(() => {
    if (typeof document === 'undefined') return;
    const root = document.documentElement;
    const sync = () => setDomIsDark(root.classList.contains('dark'));
    sync();
    const observer = new MutationObserver(sync);
    observer.observe(root, { attributes: true, attributeFilter: ['class'] });
    return () => observer.disconnect();
  }, []);

  // Reset active slide when switching AR/EN
  useEffect(() => {
    setActiveSlide(0);
    setSlideEpoch((e) => e + 1);
    remainingRef.current = autoplayIntervalMs;
  }, [lang, autoplayIntervalMs]);

  useEffect(() => {
    setIsSearchFocused(false);
    setIsFocusInside(false);
    setUserPaused(false);
  }, [safeSlide]);

  // Preload remaining WebP slides after initial paint
  useEffect(() => {
    const id = window.setTimeout(() => {
      setLoadedSlides((prev) => {
        const next = new Set(prev);
        slides.forEach((_, i) => next.add(i));
        return next;
      });
    }, 600);
    return () => window.clearTimeout(id);
  }, [slides]);

  // Pause autoplay when tab is hidden
  useEffect(() => {
    const onVisibility = () => setIsHiddenTab(document.hidden);
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, []);

  const goToSlide = useCallback(
    (index: number) => {
      const normalized = ((index % totalSlides) + totalSlides) % totalSlides;
      setLoadedSlides((prev) => {
        const next = new Set(prev);
        next.add(normalized);
        return next;
      });
      setActiveSlide(normalized);
      setSlideEpoch((e) => e + 1);
      remainingRef.current = autoplayIntervalMs;
      lastTickRef.current = Date.now();
    },
    [totalSlides, autoplayIntervalMs],
  );

  const handleStep = useCallback(
    (direction: 'next' | 'prev') => {
      goToSlide(stepHeroSlide(safeSlide, totalSlides, direction));
    },
    [goToSlide, safeSlide, totalSlides],
  );

  // Accurate pause/resume autoplay timer
  useEffect(() => {
    if (isEffectivelyPaused) return;
    lastTickRef.current = Date.now();
    const timer = window.setTimeout(() => {
      goToSlide(stepHeroSlide(safeSlide, totalSlides, 'next'));
    }, Math.max(remainingRef.current, 250));

    return () => {
      window.clearTimeout(timer);
      const elapsed = Date.now() - lastTickRef.current;
      remainingRef.current = Math.max(remainingRef.current - elapsed, 0);
    };
  }, [isEffectivelyPaused, safeSlide, totalSlides, slideEpoch, goToSlide]);

  // Escape closes commission offer modal
  useEffect(() => {
    if (!offerModalOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOfferModalOpen(false);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [offerModalOpen]);

  // Escape closes mobile filter bottom sheet and locks background scroll
  useEffect(() => {
    if (!mobileFilterOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setMobileFilterOpen(false);
        mobileFilterBtnRef.current?.focus();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener('keydown', onKey);
    };
  }, [mobileFilterOpen]);

  const handleHeroKeyDown = (e: React.KeyboardEvent) => {
    const tag = (e.target as HTMLElement).tagName;
    if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return;
    const action = resolveHeroKeyAction(e.key, dir);
    if (!action) return;
    e.preventDefault();
    if (action === 'next') handleStep('next');
    else if (action === 'prev') handleStep('prev');
    else if (action === 'first') goToSlide(0);
    else if (action === 'last') goToSlide(totalSlides - 1);
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    const target = e.target as HTMLElement;
    if (target.closest('input, select, button, a, form')) return;
    const touch = e.changedTouches[0];
    if (!touch) return;
    touchStartRef.current = { x: touch.clientX, y: touch.clientY };
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    const start = touchStartRef.current;
    const touch = e.changedTouches[0];
    touchStartRef.current = null;
    if (!start || !touch) return;
    const swipe = resolveHeroSwipeDirection(
      touch.clientX - start.x,
      touch.clientY - start.y,
      46,
    );
    if (!swipe) return;
    const baseDir: 'next' | 'prev' = swipe === 'next' ? 'next' : 'prev';
    const mapped: 'next' | 'prev' = isRtl
      ? baseDir === 'next'
        ? 'prev'
        : 'next'
      : baseDir;
    handleStep(mapped);
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSearch({
      q: searchQuery.trim(),
      categoryId: selectedCategoryId,
      breedId: '',
      regionId: selectedRegionId,
      maxPrice: '',
    });
  };

  const handleCtaTarget = (target: string) => {
    switch (target) {
      case 'action:explore-breeds':
        handleCtaClick('breeds');
        return;
      case 'action:browse-sheep':
        handleCtaClick('sheep');
        return;
      case 'action:browse-camels':
        handleCtaClick('camels');
        return;
      case 'action:add-listing':
        handleCtaClick('add');
        return;
      case 'action:promo-offer':
        handleCtaClick('commission-offer');
        return;
      case 'action:how-it-works':
        onHowItWorks?.();
        return;
      default:
        cmsNavigate(target);
    }
  };

  const handleCtaClick = (kind: 'breeds' | 'sheep' | 'camels' | 'add' | 'commission-offer') => {
    switch (kind) {
      case 'breeds':
        if (onExploreBreeds) onExploreBreeds();
        else onBrowseAll();
        break;
      case 'sheep': {
        const sheepId = findCategoryId(topCategories, ['sheep', 'غنم', 'أغنام']);
        if (sheepId) {
          onSearch({ q: '', categoryId: sheepId, breedId: '', regionId: '', maxPrice: '' });
        } else {
          onSearch({ q: isEn ? 'sheep' : 'غنم', categoryId: '', breedId: '', regionId: '', maxPrice: '' });
        }
        break;
      }
      case 'camels': {
        const camelId = findCategoryId(topCategories, ['camel', 'إبل', 'جمال']);
        if (camelId) {
          onSearch({ q: '', categoryId: camelId, breedId: '', regionId: '', maxPrice: '' });
        } else {
          onSearch({ q: isEn ? 'camel' : 'إبل', categoryId: '', breedId: '', regionId: '', maxPrice: '' });
        }
        break;
      }
      case 'add':
        onAddListing?.();
        break;
      case 'commission-offer':
        setOfferModalOpen(true);
        break;
    }
  };

  const PrevIcon = isRtl ? ChevronRight : ChevronLeft;
  const NextIcon = isRtl ? ChevronLeft : ChevronRight;
  const DirArrow = isRtl ? ArrowLeft : ArrowRight;

  return (
    <div className="bg-[var(--color-canvas)] transition-colors">
      <section
        dir={dir}
        aria-label={isEn ? 'RIFAD Featured Livestock Marketplace' : 'سوق المواشي الموثوق — رِفاد'}
        aria-roledescription="carousel"
        data-testid="home-hero-carousel"
        tabIndex={-1}
        onFocus={() => setIsFocusInside(true)}
        onBlur={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
            setIsFocusInside(false);
          }
        }}
        onKeyDown={handleHeroKeyDown}
        onTouchStart={carousel.swipe ? handleTouchStart : undefined}
        onTouchEnd={carousel.swipe ? handleTouchEnd : undefined}
        className="relative isolate w-full overflow-hidden border-b border-[#8a6238]/12 bg-[#fbf5ea] outline-none transition-colors dark:border-[#c79a54]/18 dark:bg-[#16100b] [container-type:inline-size]"
      >
        {/*
          Unified panoramic banner composition across ALL viewports:
          - Mobile (<md): exact miniature of the desktop wide composition (~3.1:1) with animals
            framed cleanly on the left (~0–32%) and text + CTAs in the open right zone (~41–97%).
          - Desktop (md+): exact approved 420–448px composition untouched.
        */}
        <div className="relative flex h-[clamp(118px,32cqi,448px)] w-full flex-col justify-center md:h-[420px] lg:h-[438px] xl:h-[448px]">
          {/* LAYER 1: Approved Complete Photographs — Full-bleed Unified Background Layer */}
          <div
            dir="ltr"
            onMouseEnter={() => carousel.pauseOnHover && setIsHovered(true)}
            onMouseLeave={() => carousel.pauseOnHover && setIsHovered(false)}
            className={`absolute inset-0 z-0 h-full w-full overflow-hidden bg-[#fbf5ea] dark:bg-[#16100b] ${
              isRtl ? '' : 'max-md:-scale-x-100'
            }`}
          >
            <div className="relative mx-auto h-full w-full max-w-[1660px] overflow-hidden">
              {slides.map((slide, index) => {
                const isActive = index === safeSlide;
                const shouldRender = loadedSlides.has(index) || isActive;
                const hasFailed = failedSlides.has(slide.id);
                const desktopRef = pickResponsiveRef(slide.images, 'desktop', isDark);
                const tabletRef = pickResponsiveRef(slide.images, 'tablet', isDark);
                const mobileRef = pickResponsiveRef(slide.images, 'mobile', isDark);
                const desktop = resolveImageRef(desktopRef, media);
                const tablet = tabletRef !== desktopRef ? resolveImageRef(tabletRef, media) : null;
                const mobile = mobileRef !== tabletRef && mobileRef !== desktopRef ? resolveImageRef(mobileRef, media) : null;
                const mobileForTablet = !tablet && mobileRef !== desktopRef ? resolveImageRef(mobileRef, media) : null;
                const fallbackSrc = desktop?.fallbackSrc || desktop?.src || '';
                const transitionStyle =
                  carousel.animation === 'none'
                    ? { transitionDuration: '0ms' }
                    : carousel.transitionMs !== 700
                    ? { transitionDuration: `${carousel.transitionMs}ms` }
                    : undefined;
                const zoomStyle: React.CSSProperties | undefined =
                  carousel.animation === 'gentle-zoom' && !reducedMotion
                    ? {
                        transform: isActive ? 'scale(1.045)' : 'scale(1)',
                        transition: `transform ${Math.max(4000, carousel.intervalMs)}ms ease-out`,
                      }
                    : undefined;

                return (
                  <div
                    key={slide.id}
                    aria-hidden={!isActive}
                    style={transitionStyle}
                    className={`absolute inset-0 transition-opacity duration-700 ease-in-out ${
                      isActive ? 'z-[1] opacity-100' : 'pointer-events-none z-0 opacity-0'
                    }`}
                  >
                    {hasFailed ? (
                      <img
                        src={fallbackSrc}
                        alt={slide.alt}
                        className="h-full w-full object-cover object-left"
                      />
                    ) : (
                      shouldRender &&
                      desktop && (
                        <div
                          className={
                            slide.balancedDesktopFrame
                              ? 'rifad-hero-balanced-frame relative h-full w-[min(100%,81%)] overflow-hidden md:w-[min(100%,1160px)]'
                              : 'relative h-full w-full'
                          }
                        >
                          <picture className="block h-full w-full">
                            {mobile && (
                              <source media="(max-width: 639px)" srcSet={mobile.srcSet || mobile.src} sizes="100vw" />
                            )}
                            {(tablet || mobileForTablet) && (
                              <source
                                media={tablet ? '(max-width: 1023px)' : '(max-width: 767px)'}
                                srcSet={(tablet || mobileForTablet)!.srcSet || (tablet || mobileForTablet)!.src}
                                sizes="100vw"
                              />
                            )}
                            {desktop.srcSet && (
                              <source
                                type={desktop.builtinKey ? 'image/webp' : undefined}
                                srcSet={desktop.srcSet}
                                sizes="100vw"
                              />
                            )}
                            <img
                              src={desktop.src}
                              alt={slide.alt}
                              width={desktop.width}
                              height={desktop.height}
                              loading={index === 0 ? 'eager' : 'lazy'}
                              decoding={index === 0 ? 'sync' : 'async'}
                              fetchPriority={index === 0 ? 'high' : 'low'}
                              onError={() =>
                                setFailedSlides((prev) => new Set(prev).add(slide.id))
                              }
                              style={
                                {
                                  '--hero-pos-mobile': slide.posMobile,
                                  '--hero-pos-tablet': slide.posTablet,
                                  '--hero-pos-desktop': slide.posDesktop,
                                  ...zoomStyle,
                                } as React.CSSProperties
                              }
                              className="rifad-hero-photo h-full w-full select-none object-cover"
                            />
                          </picture>
                          {slide.overlayOpacity > 0 && (
                            <div
                              aria-hidden="true"
                              className="pointer-events-none absolute inset-0"
                              style={{ backgroundColor: hexToRgba(slide.overlayColor, slide.overlayOpacity / 100) }}
                            />
                          )}
                          {slide.balancedDesktopFrame && (
                            <div
                              aria-hidden="true"
                              className={`pointer-events-none absolute inset-y-0 right-0 w-[34%] md:w-72 ${
                                isDark ? 'rifad-hero-uw-right-dark' : 'rifad-hero-uw-right-light'
                              }`}
                            />
                          )}
                        </div>
                      )
                    )}
                  </div>
                );
              })}

              {/* Seamless left/right ultrawide fade (>1660px) into matching hero background */}
              <div
                aria-hidden="true"
                className={`pointer-events-none absolute inset-y-0 left-0 z-[4] hidden w-16 2xl:block ${
                  isDark ? 'rifad-hero-uw-left-dark' : 'rifad-hero-uw-left-light'
                }`}
              />
              <div
                aria-hidden="true"
                className={`pointer-events-none absolute inset-y-0 right-0 z-[4] hidden w-24 2xl:block ${
                  isDark ? 'rifad-hero-uw-right-dark' : 'rifad-hero-uw-right-light'
                }`}
              />
            </div>

            {/* Mobile-only subtle bottom vignette inside the unified banner */}
            <div
              aria-hidden="true"
              className={`pointer-events-none absolute inset-x-0 bottom-0 z-[4] h-[30%] md:hidden ${
                isDark ? 'rifad-hero-mobile-fade-dark' : 'rifad-hero-mobile-fade-light'
              }`}
            />
          </div>

          {/* LAYER 2A: Mobile directional readability scrim (keeps animals crisp on opposite side) */}
          <div
            dir="ltr"
            aria-hidden="true"
            className={`pointer-events-none absolute inset-0 z-[1] md:hidden ${
              isDark
                ? isRtl
                  ? 'rifad-hero-mobile-scrim-dark-rtl'
                  : 'rifad-hero-mobile-scrim-dark-ltr'
                : isRtl
                  ? 'rifad-hero-mobile-scrim-light-rtl'
                  : 'rifad-hero-mobile-scrim-light-ltr'
            }`}
          />

          {/* LAYER 2B: Desktop Localized Right-Side Readability Scrim (never washes out animals on the left) */}
          <div
            dir="ltr"
            aria-hidden="true"
            className={`pointer-events-none hidden md:absolute md:inset-0 md:z-[1] md:block ${
              isDark ? 'rifad-hero-scrim-dark' : 'rifad-hero-scrim-light'
            }`}
          />

          {/* LAYER 3: HTML Content & Search/CTAs — Unified Inside Banner (right in AR, left in EN on mobile; desktop unchanged) */}
          <div
            dir="ltr"
            className={`relative z-[2] mx-auto flex w-full max-w-[1280px] flex-1 flex-col justify-center bg-transparent px-[clamp(12px,4.4cqi,56px)] pb-[clamp(16px,4.2cqi,34px)] pt-[clamp(6px,1.2cqi,14px)] md:flex-none md:flex-row md:justify-end md:px-14 md:pb-10 md:pt-3 lg:px-16 ${
              isRtl ? 'items-end' : 'items-start'
            }`}
          >
            <div
              key={`${currentSlide.id}-${lang}`}
              dir={dir}
              aria-live="polite"
              data-testid="home-hero-slide-copy"
              data-slide-id={currentSlide.id}
              className={`flex flex-col opacity-100 w-[56%] sm:w-[55%] md:min-h-[222px] md:w-[62%] md:justify-center lg:w-[60%] xl:w-[54%] ${
                currentSlide.textAlign === 'center'
                  ? 'items-center text-center'
                  : currentSlide.textAlign === 'end'
                  ? isRtl
                    ? 'items-end text-left'
                    : 'items-end text-right'
                  : isRtl
                  ? 'items-start text-right'
                  : 'items-start text-left'
              }`}
              style={currentSlide.textColor ? { color: currentSlide.textColor } : undefined}
            >
              <div className="w-full">
                <p
                  data-preserve-size
                  className="mb-[clamp(2px,0.6cqi,8px)] text-[clamp(6.8px,1.65cqi,12.5px)] font-bold leading-tight tracking-wide text-[#7c4e1c] dark:text-[#e7be6a] md:mb-2 md:text-[12.5px] md:font-semibold"
                  style={currentSlide.textColor ? { color: 'inherit', opacity: 0.85 } : undefined}
                >
                  {currentSlide.kicker}
                </p>

                {safeSlide === 0 ? (
                  <h1
                    data-preserve-size
                    className="font-display max-w-[18ch] text-[clamp(11.5px,3.15cqi,24px)] font-extrabold leading-[1.16] text-[#28180d] [text-wrap:balance] dark:text-[#fcf5e8] md:max-w-[19ch] md:text-[clamp(1.55rem,3.05vw,2.65rem)] md:leading-[1.18]"
                    style={currentSlide.textColor ? { color: 'inherit' } : undefined}
                  >
                    {currentSlide.title}
                  </h1>
                ) : (
                  <h2
                    data-preserve-size
                    className="font-display max-w-[18ch] text-[clamp(11.5px,3.15cqi,24px)] font-extrabold leading-[1.16] text-[#28180d] [text-wrap:balance] dark:text-[#fcf5e8] md:max-w-[19ch] md:text-[clamp(1.55rem,3.05vw,2.65rem)] md:leading-[1.18]"
                    style={currentSlide.textColor ? { color: 'inherit' } : undefined}
                  >
                    {currentSlide.title}
                  </h2>
                )}

                <p
                  data-preserve-size
                  className="mt-[clamp(2px,0.65cqi,10px)] max-w-[34ch] line-clamp-2 md:line-clamp-none text-[clamp(6.5px,1.65cqi,12px)] font-semibold leading-[1.32] text-[#3d2817] dark:text-[#f0dfc6] md:mt-2.5 md:max-w-[44ch] md:text-[15.5px] md:font-medium md:leading-[1.62]"
                  style={currentSlide.textColor ? { color: 'inherit', opacity: 0.9 } : undefined}
                >
                  {currentSlide.description}
                </p>
              </div>

              {/* Slide 1: Desktop-only search bar inside hero (mobile uses compact search bar right below hero) */}
              {currentSlide.showSearchBar ? (
                <>
                  {/* Slide 1: Compact mobile-only CTA buttons matching desktop proportions */}
                  <div className="relative z-10 mt-[clamp(4px,1.2cqi,10px)] flex flex-nowrap items-center gap-[clamp(4px,1cqi,8px)] md:hidden">
                    <button
                      type="button"
                      data-preserve-size
                      onClick={() =>
                        currentSlide.primaryCta
                          ? handleCtaTarget(currentSlide.primaryCta.target)
                          : onBrowseAll()
                      }
                      className="rifad-hero-focus group inline-flex h-[clamp(18px,4.8cqi,28px)] shrink-0 cursor-pointer items-center justify-center gap-1 whitespace-nowrap rounded-[clamp(4px,0.9cqi,8px)] bg-[#c08620] bg-gradient-to-b from-[#cb922e] to-[#ab7318] px-[clamp(6px,1.6cqi,12px)] text-[clamp(6.5px,1.65cqi,10.5px)] font-bold leading-none text-white shadow-[0_3px_8px_-3px_rgba(167,113,24,0.5)] transition-all duration-150 hover:brightness-105 active:scale-[0.98] dark:bg-[#d4a242] dark:from-[#dfb050] dark:to-[#bf8827] dark:text-[#19110a]"
                    >
                      <span>{currentSlide.primaryCta?.label || (isEn ? 'Browse Listings' : 'تصفح الإعلانات')}</span>
                      <DirArrow
                        className={`h-[clamp(8px,1.9cqi,12px)] w-[clamp(8px,1.9cqi,12px)] shrink-0 transition-transform duration-150 ${
                          isRtl
                            ? 'group-hover:-translate-x-0.5'
                            : 'group-hover:translate-x-0.5'
                        }`}
                        strokeWidth={2.2}
                      />
                    </button>

                    <button
                      type="button"
                      data-preserve-size
                      onClick={() =>
                        currentSlide.secondaryCta
                          ? handleCtaTarget(currentSlide.secondaryCta.target)
                          : onAddListing
                          ? onAddListing()
                          : onBrowseAll()
                      }
                      className="rifad-hero-focus inline-flex h-[clamp(18px,4.8cqi,28px)] shrink-0 cursor-pointer items-center justify-center whitespace-nowrap rounded-[clamp(4px,0.9cqi,8px)] border border-[#7c562f]/40 bg-[#fffdf9] px-[clamp(6px,1.6cqi,12px)] text-[clamp(6.5px,1.65cqi,10.5px)] font-bold leading-none text-[#2b1a0e] shadow-xs transition-colors duration-150 hover:border-[#c48b28]/60 hover:bg-[#fffdf9] active:scale-[0.98] dark:border-[#daa542]/45 dark:bg-[#231911] dark:text-[#f8eedb] dark:hover:border-[#daa542]/70 dark:hover:bg-[#2d2016]"
                    >
                      {currentSlide.secondaryCta?.label || (isEn ? 'Post Listing' : 'أضف إعلانك')}
                    </button>
                  </div>

                  <form
                    onSubmit={handleSearchSubmit}
                    role="search"
                    aria-label={isEn ? 'Search livestock listings' : 'البحث في إعلانات المواشي'}
                    onFocus={() => setIsSearchFocused(true)}
                    onBlur={(e) => {
                      if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
                        setIsSearchFocused(false);
                      }
                    }}
                    className="hidden md:block mt-4 w-full rounded-2xl border border-[#8a6238]/24 bg-[#fffdf9]/85 p-1.5 shadow-[0_8px_22px_-10px_rgba(43,27,16,0.28)] backdrop-blur-md transition-colors dark:border-[#daa542]/30 dark:bg-[#211810]/84 dark:shadow-[0_14px_38px_-14px_rgba(0,0,0,0.6)] lg:mt-4.5"
                  >
                  <div className="flex flex-col gap-1 lg:flex-row lg:items-center lg:gap-0">
                    {/* Row 1 on mobile & 768px tablet: Keyword Input + Inline Search Button */}
                    <div className="flex min-w-0 flex-1 items-center gap-1 lg:gap-0">
                      <div className="relative flex min-w-0 flex-1 items-center">
                        <Search
                          className={`pointer-events-none absolute top-1/2 h-[14px] w-[14px] -translate-y-1/2 text-[#8d6840] dark:text-[#d9a952] md:h-[17px] md:w-[17px] ${
                            isRtl ? 'right-2.5 md:right-3' : 'left-2.5 md:left-3'
                          }`}
                          strokeWidth={1.9}
                        />
                      <input
                        type="search"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder={
                          isEn
                            ? 'Search breed or listing...'
                            : 'ابحث عن سلالة أو إعلان...'
                        }
                        aria-label={isEn ? 'Search keyword' : 'كلمة البحث'}
                        className={`rifad-hero-focus h-7 w-full rounded-lg bg-transparent text-[12px] text-[#2b1b10] placeholder:text-[#866a50] dark:text-[#faf2e4] dark:placeholder:text-[#ad9679] max-md:!text-[13px] md:h-10 md:rounded-xl md:text-[13.5px] lg:h-11 ${
                          isRtl ? 'pl-1.5 pr-8 md:pl-2.5 md:pr-9' : 'pl-8 pr-1.5 md:pl-9 md:pr-2.5'
                        }`}
                      />
                      </div>
                      <button
                        type="submit"
                        className="rifad-hero-focus flex h-6 shrink-0 cursor-pointer items-center justify-center whitespace-nowrap rounded-md bg-gradient-to-b from-[#cb922e] to-[#ab7318] px-2.5 text-[10.5px] font-bold text-white shadow-[0_6px_16px_-8px_rgba(167,113,24,0.55)] transition-all duration-150 hover:brightness-105 active:scale-[0.98] dark:from-[#dfb050] dark:to-[#bf8827] dark:text-[#18110a] md:h-10 md:rounded-xl md:px-5 md:text-[13.5px] lg:hidden"
                      >
                        {isEn ? 'Search' : 'بحث'}
                      </button>
                    </div>

                    <div
                      aria-hidden="true"
                      className="hidden h-6 w-px shrink-0 bg-[#8a6238]/16 dark:bg-[#daa542]/18 lg:block"
                    />

                    {/* Real Categories & Regions Selectors */}
                    <div className="grid grid-cols-2 gap-1 border-t border-[#8a6238]/12 pt-1 dark:border-[#daa542]/16 lg:flex lg:items-center lg:gap-0 lg:border-t-0 lg:pt-0">
                      <div className="relative flex min-w-0 items-center lg:w-[116px] xl:w-[136px]">
                        <Tag
                          className={`pointer-events-none absolute top-1/2 h-2.5 w-2.5 -translate-y-1/2 text-[#8d6840] dark:text-[#d9a952] md:h-3.5 md:w-3.5 ${
                            isRtl ? 'right-1.5 md:right-2.5' : 'left-1.5 md:left-2.5'
                          }`}
                          strokeWidth={1.8}
                        />
                        <StyledSelect
                          value={selectedCategoryId}
                          data-preserve-size
                          onChange={(e) => setSelectedCategoryId(e.target.value)}
                          aria-label={isEn ? 'Animal category' : 'فئة الحلال'}
                          className={`rifad-hero-focus h-[26px] w-full appearance-none rounded-lg border-0 bg-[#f8f1e6]/70 text-[10px] min-[390px]:text-[11px] font-semibold text-[#2b1b10] transition-colors hover:bg-[#f4e9d8] dark:bg-[#2c2016]/80 dark:text-[#faf2e4] dark:hover:bg-[#35261a] md:h-9 md:text-[13px] md:font-medium lg:h-11 lg:bg-transparent lg:hover:bg-[#f4e9d8]/60 lg:dark:bg-transparent lg:dark:hover:bg-[#2f2217]/70 ${
                            isRtl ? 'pl-4.5 pr-5 md:pl-5 md:pr-8' : 'pl-5 pr-4.5 md:pl-8 md:pr-5'
                          }`}
                        >
                          <option
                            value=""
                            className="bg-[#fffdf9] text-[#2b1b10] dark:bg-[#221911] dark:text-[#faf2e4]"
                          >
                            {isEn ? 'All categories' : 'جميع الفئات'}
                          </option>
                          {topCategories.map((cat) => (
                            <option
                              key={cat.id}
                              value={cat.id}
                              className="bg-[#fffdf9] text-[#2b1b10] dark:bg-[#221911] dark:text-[#faf2e4]"
                            >
                              {cat.name}
                            </option>
                          ))}
                        </StyledSelect>
                        <ChevronDown
                          className={`pointer-events-none absolute top-1/2 h-2.5 w-2.5 -translate-y-1/2 text-[#7c6047] dark:text-[#b89f80] md:h-3.5 md:w-3.5 ${
                            isRtl ? 'left-1.5 md:left-2' : 'right-1.5 md:right-2'
                          }`}
                          strokeWidth={2}
                        />
                      </div>

                      <div
                        aria-hidden="true"
                        className="hidden h-6 w-px shrink-0 bg-[#8a6238]/16 dark:bg-[#daa542]/18 lg:block"
                      />

                      <div className="relative flex min-w-0 items-center lg:w-[120px] xl:w-[140px]">
                        <MapPin
                          className={`pointer-events-none absolute top-1/2 h-2.5 w-2.5 -translate-y-1/2 text-[#8d6840] dark:text-[#d9a952] md:h-3.5 md:w-3.5 ${
                            isRtl ? 'right-1.5 md:right-2.5' : 'left-1.5 md:left-2.5'
                          }`}
                          strokeWidth={1.8}
                        />
                        <StyledSelect
                          value={selectedRegionId}
                          data-preserve-size
                          onChange={(e) => setSelectedRegionId(e.target.value)}
                          aria-label={isEn ? 'Saudi region' : 'المنطقة'}
                          className={`rifad-hero-focus h-[26px] w-full appearance-none rounded-lg border-0 bg-[#f8f1e6]/70 text-[10px] min-[390px]:text-[11px] font-semibold text-[#2b1b10] transition-colors hover:bg-[#f4e9d8] dark:bg-[#2c2016]/80 dark:text-[#faf2e4] dark:hover:bg-[#35261a] md:h-9 md:text-[13px] md:font-medium lg:h-11 lg:bg-transparent lg:hover:bg-[#f4e9d8]/60 lg:dark:bg-transparent lg:dark:hover:bg-[#2f2217]/70 ${
                            isRtl ? 'pl-4.5 pr-5 md:pl-6 md:pr-8' : 'pl-5 pr-4.5 md:pl-8 md:pr-6'
                          }`}
                        >
                          <option
                            value=""
                            className="bg-[#fffdf9] text-[#2b1b10] dark:bg-[#221911] dark:text-[#faf2e4]"
                          >
                            {isEn ? 'All regions' : 'جميع المناطق'}
                          </option>
                          {topRegions.map((reg) => (
                            <option
                              key={reg.id}
                              value={reg.id}
                              className="bg-[#fffdf9] text-[#2b1b10] dark:bg-[#221911] dark:text-[#faf2e4]"
                            >
                              {reg.name}
                            </option>
                          ))}
                        </StyledSelect>
                        <ChevronDown
                          className={`pointer-events-none absolute top-1/2 h-2.5 w-2.5 -translate-y-1/2 text-[#7c6047] dark:text-[#b89f80] md:h-3.5 md:w-3.5 ${
                            isRtl ? 'left-1.5 md:left-2' : 'right-1.5 md:right-2'
                          }`}
                          strokeWidth={2}
                        />
                      </div>
                    </div>

                    <button
                      type="submit"
                      className={`rifad-hero-focus hidden h-11 shrink-0 cursor-pointer items-center justify-center whitespace-nowrap rounded-xl bg-gradient-to-b from-[#cb922e] to-[#ab7318] px-5 xl:px-6 text-[14px] font-bold text-white shadow-[0_8px_20px_-8px_rgba(167,113,24,0.55)] transition-all duration-150 hover:brightness-105 active:scale-[0.98] dark:from-[#dfb050] dark:to-[#bf8827] dark:text-[#18110a] lg:flex ${
                        isRtl ? 'lg:mr-1.5' : 'lg:ml-1.5'
                      }`}
                    >
                      {isEn ? 'Search' : 'بحث'}
                    </button>
                  </div>
                  </form>
                </>
              ) : (
                /* Slides 2–4: Miniature desktop-matched side-by-side CTAs on mobile so they stay clear of the photo */
                <div className="relative z-10 mt-[clamp(4px,1.2cqi,10px)] flex flex-nowrap items-center gap-[clamp(4px,1cqi,8px)] md:mt-5 md:gap-3">
                  {currentSlide.primaryCta && (
                    <button
                      type="button"
                      data-preserve-size
                      onClick={() => handleCtaTarget(currentSlide.primaryCta!.target)}
                      className="rifad-hero-focus group inline-flex h-[clamp(18px,4.8cqi,28px)] shrink-0 cursor-pointer items-center justify-center gap-1 whitespace-nowrap rounded-[clamp(4px,0.9cqi,8px)] bg-[#c08620] bg-gradient-to-b from-[#cb922e] to-[#ab7318] px-[clamp(6px,1.6cqi,12px)] text-[clamp(6.5px,1.65cqi,10.5px)] font-bold leading-none text-white shadow-[0_3px_8px_-3px_rgba(167,113,24,0.5)] transition-all duration-150 hover:brightness-105 active:scale-[0.98] dark:bg-[#d4a242] dark:from-[#dfb050] dark:to-[#bf8827] dark:text-[#19110a] md:h-11 md:gap-2 md:rounded-xl md:px-6 md:text-[14.5px]"
                    >
                      <span>{currentSlide.primaryCta.label}</span>
                      <DirArrow
                        className={`h-[clamp(8px,1.9cqi,12px)] w-[clamp(8px,1.9cqi,12px)] shrink-0 transition-transform duration-150 md:h-4 md:w-4 ${
                          isRtl
                            ? 'group-hover:-translate-x-0.5'
                            : 'group-hover:translate-x-0.5'
                        }`}
                        strokeWidth={2.2}
                      />
                    </button>
                  )}

                  {currentSlide.secondaryCta && (
                    <button
                      type="button"
                      data-preserve-size
                      onClick={() => handleCtaTarget(currentSlide.secondaryCta!.target)}
                      className="rifad-hero-focus inline-flex h-[clamp(18px,4.8cqi,28px)] shrink-0 cursor-pointer items-center justify-center whitespace-nowrap rounded-[clamp(4px,0.9cqi,8px)] border border-[#7c562f]/40 bg-[#fffdf9] px-[clamp(6px,1.6cqi,12px)] text-[clamp(6.5px,1.65cqi,10.5px)] font-bold leading-none text-[#2b1a0e] shadow-xs transition-colors duration-150 hover:border-[#c48b28]/60 hover:bg-[#fffdf9] active:scale-[0.98] dark:border-[#daa542]/45 dark:bg-[#231911] dark:text-[#f8eedb] dark:hover:border-[#daa542]/70 dark:hover:bg-[#2d2016] md:h-11 md:rounded-xl md:px-6 md:text-[14.5px]"
                    >
                      {currentSlide.secondaryCta.label}
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* LAYER 4: Refined Translucent Navigation Arrows (inside banner bounds) */}
          <div className={`pointer-events-none absolute inset-0 z-[3] hidden items-center justify-between px-3 xl:px-5 ${carousel.arrows ? 'lg:flex' : ''}`}>
            <button
              type="button"
              onClick={() => handleStep('prev')}
              aria-label={isEn ? 'Previous slide' : 'الشريحة السابقة'}
              className="rifad-hero-focus pointer-events-auto flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-[#7c562f]/18 bg-[#fffdf9]/76 text-[#3a2515] shadow-[0_6px_18px_-8px_rgba(43,27,16,0.28)] backdrop-blur-md transition-all duration-200 hover:border-[#c48b28]/55 hover:bg-[#fffdf9] hover:text-[#82541f] dark:border-[#daa542]/24 dark:bg-[#231911]/72 dark:text-[#f6ead5] dark:hover:border-[#daa542]/60 dark:hover:bg-[#2c1f15] xl:h-10 xl:w-10"
            >
              <PrevIcon className="h-[17px] w-[17px]" strokeWidth={1.85} />
            </button>

            <button
              type="button"
              onClick={() => handleStep('next')}
              aria-label={isEn ? 'Next slide' : 'الشريحة التالية'}
              className="rifad-hero-focus pointer-events-auto flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-[#7c562f]/18 bg-[#fffdf9]/76 text-[#3a2515] shadow-[0_6px_18px_-8px_rgba(43,27,16,0.28)] backdrop-blur-md transition-all duration-200 hover:border-[#c48b28]/55 hover:bg-[#fffdf9] hover:text-[#82541f] dark:border-[#daa542]/24 dark:bg-[#231911]/72 dark:text-[#f6ead5] dark:hover:border-[#daa542]/60 dark:hover:bg-[#2c1f15] xl:h-10 xl:w-10"
            >
              <NextIcon className="h-[17px] w-[17px]" strokeWidth={1.85} />
            </button>
          </div>

          {/*
            LAYER 5: Compact Bottom Controls Dock — pinned inside the bottom corner just like desktop
          */}
          <div
            dir="ltr"
            className="absolute inset-x-0 bottom-0 z-[3] mx-auto flex w-full max-w-[1280px] items-center justify-end gap-1 bg-transparent px-[clamp(12px,4.4cqi,56px)] pb-[clamp(5px,1.3cqi,12px)] md:px-14 md:pb-3 lg:px-16"
          >
            <div dir={dir} className="flex items-center gap-[clamp(4px,1.1cqi,10px)] md:gap-2.5">
              <div
                role="tablist"
                aria-label={isEn ? 'Hero banner slides' : 'شرائح البانر الرئيسي'}
                className={`items-center gap-[clamp(3px,0.75cqi,8px)] md:gap-2 ${carousel.dots ? 'flex' : 'hidden'}`}
              >
                {slides.map((slide, idx) => {
                  const isActive = idx === safeSlide;
                  const isPassed = idx < safeSlide;
                  return (
                    <button
                      key={slide.id}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      aria-label={
                        isEn ? `Go to slide ${idx + 1}` : `الانتقال إلى الشريحة ${idx + 1}`
                      }
                      onClick={() => goToSlide(idx)}
                      className="rifad-hero-focus group flex h-[clamp(12px,2.8cqi,24px)] md:h-7 cursor-pointer items-center py-0.5 md:py-2"
                    >
                      <span
                        className={`relative block h-[clamp(1.8px,0.35cqi,2.5px)] md:h-[2.5px] overflow-hidden rounded-full transition-all duration-300 ${
                          isActive
                            ? 'w-[clamp(14px,3.8cqi,42px)] bg-[#3a2515]/24 dark:bg-[#faf2e4]/24 md:w-14'
                            : 'w-[clamp(7px,1.9cqi,21px)] bg-[#3a2515]/22 group-hover:bg-[#b87f1e]/55 dark:bg-[#faf2e4]/22 md:w-7'
                        }`}
                      >
                        {(isPassed || isActive) && (
                          <span
                            className={`absolute inset-0 transition-opacity duration-300 ${
                              isActive
                                ? 'bg-gradient-to-r from-[#b67b16] to-[#dfa944] dark:from-[#c78f28] dark:to-[#ecc16c]'
                                : 'bg-[#b87f1e]/60 dark:bg-[#daa542]/60'
                            }`}
                          />
                        )}
                      </span>
                    </button>
                  );
                })}

                <span
                  dir="ltr"
                  data-preserve-size
                  className="inline-flex rounded-full bg-[#fffdf9]/82 px-[clamp(4px,0.85cqi,8px)] py-[clamp(1px,0.22cqi,2px)] tabular-nums text-[clamp(6px,1.1cqi,10.5px)] leading-tight font-semibold text-[#4b321d] backdrop-blur-xs dark:bg-[#1e150e]/78 dark:text-[#e7d6be] md:ms-1 md:px-2 md:py-0.5 md:text-[12px]"
                >
                  {String(safeSlide + 1).padStart(2, '0')} / {String(totalSlides).padStart(2, '0')}
                </span>
              </div>

              <div className="flex items-center gap-[clamp(3px,0.65cqi,6px)] md:gap-1">
                <button
                  type="button"
                  onClick={() => handleStep('prev')}
                  aria-label={isEn ? 'Previous slide' : 'الشريحة السابقة'}
                  className={`rifad-hero-focus h-[clamp(14px,3.1cqi,24px)] w-[clamp(14px,3.1cqi,24px)] md:h-7 md:w-7 cursor-pointer items-center justify-center rounded-full border border-[#7c562f]/20 bg-[#fffdf9]/88 text-[#3a2515] backdrop-blur-sm transition-colors hover:border-[#c48b28]/50 hover:bg-[#fffdf9] dark:border-[#daa542]/26 dark:bg-[#231911]/78 dark:text-[#f6ead5] lg:hidden ${carousel.arrows ? 'flex' : 'hidden'}`}
                >
                  <PrevIcon className="h-[clamp(7px,1.5cqi,12px)] w-[clamp(7px,1.5cqi,12px)] md:h-3.5 md:w-3.5" strokeWidth={2} />
                </button>

                <button
                  type="button"
                  onClick={() => handleStep('next')}
                  aria-label={isEn ? 'Next slide' : 'الشريحة التالية'}
                  className={`rifad-hero-focus h-[clamp(14px,3.1cqi,24px)] w-[clamp(14px,3.1cqi,24px)] md:h-7 md:w-7 cursor-pointer items-center justify-center rounded-full border border-[#7c562f]/20 bg-[#fffdf9]/88 text-[#3a2515] backdrop-blur-sm transition-colors hover:border-[#c48b28]/50 hover:bg-[#fffdf9] dark:border-[#daa542]/26 dark:bg-[#231911]/78 dark:text-[#f6ead5] lg:hidden ${carousel.arrows ? 'flex' : 'hidden'}`}
                >
                  <NextIcon className="h-[clamp(7px,1.5cqi,12px)] w-[clamp(7px,1.5cqi,12px)] md:h-3.5 md:w-3.5" strokeWidth={2} />
                </button>

                {carousel.autoplay && <button
                  type="button"
                  onClick={() => setUserPaused((p) => !p)}
                  aria-pressed={userPaused}
                  aria-label={
                    userPaused
                      ? isEn
                        ? 'Resume autoplay'
                        : 'تشغيل التبديل التلقائي'
                      : isEn
                        ? 'Pause autoplay'
                        : 'إيقاف التشغيل التلقائي'
                  }
                  className="rifad-hero-focus flex h-[clamp(14px,3.1cqi,24px)] w-[clamp(14px,3.1cqi,24px)] cursor-pointer items-center justify-center rounded-full border border-[#7c562f]/20 bg-[#fffdf9]/88 text-[#3a2515] backdrop-blur-sm transition-colors hover:border-[#c48b28]/50 hover:bg-[#fffdf9] dark:border-[#daa542]/26 dark:bg-[#231911]/78 dark:text-[#f6ead5] md:ms-1 md:h-8 md:w-8"
                >
                  {userPaused ? (
                    <Play className="h-[clamp(6px,1.3cqi,10px)] w-[clamp(6px,1.3cqi,10px)] md:h-3 md:w-3 fill-current" />
                  ) : (
                    <Pause className="h-[clamp(6px,1.3cqi,10px)] w-[clamp(6px,1.3cqi,10px)] md:h-3 md:w-3 fill-current" />
                  )}
                </button>}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Mobile-only Compact Rounded Search Bar + Filter Bottom Sheet Trigger (nasl.ma proportions) */}
      <div
        dir={dir}
        className="md:hidden px-4 pt-3 pb-1 bg-[var(--color-canvas)]"
      >
        <form
          onSubmit={handleSearchSubmit}
          role="search"
          aria-label={isEn ? 'Search livestock listings' : 'البحث في إعلانات المواشي'}
          className="flex h-[44px] items-center gap-1.5 rounded-full border border-stone-200/90 bg-white p-1 shadow-[0_1px_4px_rgba(0,0,0,0.04)] transition-colors focus-within:border-[#C79A54]/65 dark:border-[#c79a54]/28 dark:bg-[#221a12]"
        >
          <div className="relative flex min-w-0 flex-1 items-center h-full">
            <Search
              className={`pointer-events-none absolute top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400 dark:text-[#d9a952] ${
                isRtl ? 'right-2.5' : 'left-2.5'
              }`}
              strokeWidth={1.9}
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={isEn ? 'Search breed, city or listing...' : 'ابحث عن سلالة أو مدينة أو إعلان...'}
              aria-label={isEn ? 'Search keyword' : 'كلمة البحث'}
              className={`h-full w-full rounded-full bg-transparent text-[12px] font-medium text-[#2b1b10] placeholder:text-[11px] placeholder:text-stone-400 focus:outline-none dark:text-[#faf2e4] dark:placeholder:text-[#ad9679] ${
                isRtl ? 'pl-1 pr-8' : 'pl-8 pr-1'
              }`}
            />
          </div>
          <button
            ref={mobileFilterBtnRef}
            type="button"
            onClick={() => setMobileFilterOpen(true)}
            aria-label={isEn ? 'Open search filters' : 'تصفية حسب الفئة والمنطقة'}
            aria-expanded={mobileFilterOpen}
            className={`relative flex h-[36px] w-[36px] shrink-0 cursor-pointer items-center justify-center rounded-full transition-colors ${
              selectedCategoryId || selectedRegionId
                ? 'bg-[#4e3b29] text-[#f8e7c5] dark:bg-[#c79a54] dark:text-[#1a140d]'
                : 'bg-[#F5F2EC] text-[#4e3b29] dark:bg-[#2c2117] dark:text-[#e7be6a]'
            }`}
          >
            <SlidersHorizontal className="h-4 w-4" strokeWidth={1.9} aria-hidden="true" />
            {(selectedCategoryId || selectedRegionId) && (
              <span className="absolute -top-0.5 -end-0.5 h-4 min-w-4 rounded-full bg-[#c48b28] px-1 text-[9.5px] font-bold leading-4 text-white dark:bg-[#2a1f15] dark:text-[#f8e7c5]">
                {(selectedCategoryId ? 1 : 0) + (selectedRegionId ? 1 : 0)}
              </span>
            )}
          </button>
          <button
            type="submit"
            aria-label={isEn ? 'Search' : 'بحث'}
            className="flex h-[36px] shrink-0 cursor-pointer items-center justify-center rounded-full bg-[#4e3b29] px-4 text-[12.5px] font-bold text-white transition-colors active:scale-[0.98] dark:bg-[#c79a54] dark:text-[#1a140d]"
          >
            {isEn ? 'Go' : 'بحث'}
          </button>
        </form>
      </div>

      {/* Mobile Search Filter Dialog (Category & Region) */}
      {mobileFilterOpen && typeof document !== 'undefined' && createPortal(
        <div
          dir={dir}
          role="dialog"
          aria-modal="true"
          aria-label={isEn ? 'Search filters' : 'خيارات البحث السريع'}
          className="md:hidden fixed inset-0 z-[70] flex h-[100dvh] max-h-[100dvh] items-center justify-center bg-black/50 p-3.5 backdrop-blur-[2px]"
          onClick={() => setMobileFilterOpen(false)}
        >
          <div
            className="w-full max-w-[340px] max-h-[calc(100dvh-28px)] overflow-y-auto overscroll-contain rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-3.5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-3 flex items-center justify-between gap-2 border-b border-[var(--color-border)] pb-2.5">
              <div className="flex items-center gap-1.5">
                <SlidersHorizontal size={15} className="text-[var(--color-gold-ink)]" aria-hidden="true" />
                <h2
                  data-preserve-size
                  className="font-display text-[13.5px] font-extrabold leading-tight text-[var(--color-ink)]"
                >
                  {isEn ? 'Filter Marketplace' : 'تصفية البحث'}
                </h2>
              </div>
              <button
                type="button"
                data-preserve-size
                onClick={() => setMobileFilterOpen(false)}
                aria-label={isEn ? 'Close filters' : 'إغلاق'}
                className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-full bg-[var(--color-cream)] text-[var(--color-ink)] transition-colors hover:bg-[var(--color-border)]/50"
              >
                <X size={14} aria-hidden="true" />
              </button>
            </div>

            <div className="space-y-2.5">
              <div>
                <label
                  htmlFor="hero-mob-cat"
                  data-preserve-size
                  className="mb-1 block text-[11px] font-bold text-[var(--color-muted)]"
                >
                  {isEn ? 'Category' : 'فئة الحلال'}
                </label>
                <StyledSelect
                  id="hero-mob-cat"
                  data-preserve-size
                  value={selectedCategoryId}
                  onChange={(e) => setSelectedCategoryId(e.target.value)}
                  className="h-9 w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-canvas)] px-2.5 text-[12px] font-medium text-[var(--color-ink)] focus:border-[#c48b28] focus:outline-none"
                >
                  <option value="">{isEn ? 'All categories' : 'جميع الفئات'}</option>
                  {topCategories.map((cat) => (
                    <option key={cat.id} value={cat.id}>{cat.name}</option>
                  ))}
                </StyledSelect>
              </div>

              <div>
                <label
                  htmlFor="hero-mob-reg"
                  data-preserve-size
                  className="mb-1 block text-[11px] font-bold text-[var(--color-muted)]"
                >
                  {isEn ? 'Region' : 'المنطقة'}
                </label>
                <StyledSelect
                  id="hero-mob-reg"
                  data-preserve-size
                  value={selectedRegionId}
                  onChange={(e) => setSelectedRegionId(e.target.value)}
                  className="h-9 w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-canvas)] px-2.5 text-[12px] font-medium text-[var(--color-ink)] focus:border-[#c48b28] focus:outline-none"
                >
                  <option value="">{isEn ? 'All regions' : 'جميع المناطق'}</option>
                  {topRegions.map((reg) => (
                    <option key={reg.id} value={reg.id}>{reg.name}</option>
                  ))}
                </StyledSelect>
              </div>

              <div className="flex items-center gap-2 pt-1.5">
                <button
                  type="button"
                  data-preserve-size
                  onClick={() => {
                    setSelectedCategoryId('');
                    setSelectedRegionId('');
                  }}
                  className="h-9 flex-1 cursor-pointer rounded-xl border border-[var(--color-border)] bg-[var(--color-canvas)] text-[11.5px] font-bold text-[var(--color-ink)] transition-colors hover:bg-[var(--color-cream)]"
                >
                  {isEn ? 'Reset' : 'إعادة ضبط'}
                </button>
                <button
                  type="button"
                  data-preserve-size
                  onClick={() => {
                    setMobileFilterOpen(false);
                    onSearch({
                      q: searchQuery.trim(),
                      categoryId: selectedCategoryId,
                      breedId: '',
                      regionId: selectedRegionId,
                      maxPrice: '',
                    });
                  }}
                  className="h-9 flex-[1.6] cursor-pointer rounded-xl bg-[#4e3b29] text-[11.5px] font-bold text-white transition-opacity hover:opacity-95 dark:bg-[#c79a54] dark:text-[#1a140d]"
                >
                  {isEn ? 'Show Results' : 'عرض النتائج'}
                </button>
              </div>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* Accessible Commission Offer Details Modal (Preserving Actual Rules) */}
      {offerModalOpen && (
        <div
          dir={dir}
          role="dialog"
          aria-modal="true"
          aria-label={isEn ? 'Sales commission exemption details' : 'تفاصيل إعفاء عمولة البيع'}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#140d07]/60 p-4 backdrop-blur-xs"
          onClick={(e) => {
            if (e.target === e.currentTarget) setOfferModalOpen(false);
          }}
        >
          <div className="relative max-h-[88dvh] w-full max-w-lg overflow-y-auto rounded-2xl border border-[#8a6238]/24 bg-[#fffdf9] p-4 sm:p-6 shadow-2xl dark:border-[#daa542]/28 dark:bg-[#1e1610]">
            <div className="mb-4 flex items-start justify-between gap-4">
              <div>
                <h2 className="font-display text-[20px] font-bold text-[#2b1b10] dark:text-[#faf2e4]">
                  {text(promo.title)}
                </h2>
                <p className="mt-1 text-[13.5px] text-[#7c6047] dark:text-[#b0997c]">
                  {text(promo.subtitle)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOfferModalOpen(false)}
                aria-label={isEn ? 'Close' : 'إغلاق'}
                className="rifad-hero-focus flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full border border-[#8a6238]/20 text-[#5a402a] transition-colors hover:bg-[#f4ece0] dark:border-[#daa542]/24 dark:text-[#dfcbb0] dark:hover:bg-[#2a1f16]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="text-[14.5px] leading-[1.75] text-[#4e3522] dark:text-[#dfcbb0]">
              {text(promo.description)}
            </p>

            <ul className="mt-4 space-y-2.5 border-y border-[#8a6238]/14 py-4 text-[14px] leading-relaxed text-[#2b1b10] dark:border-[#daa542]/18 dark:text-[#faf2e4]">
              {pickList(promo.bullets, lang).map((bullet) => (
                <li key={bullet} className="flex items-start gap-2.5">
                  <Check className="mt-1 h-4 w-4 shrink-0 text-[#c28824] dark:text-[#daa542]" />
                  <span>{text({ ar: bullet, en: bullet })}</span>
                </li>
              ))}
            </ul>

            <div className="mt-5 flex flex-wrap items-center justify-end gap-2.5">
              {onHowItWorks && (
                <button
                  type="button"
                  onClick={() => {
                    setOfferModalOpen(false);
                    onHowItWorks();
                  }}
                  className="rifad-hero-focus cursor-pointer rounded-xl border border-[#8a6238]/24 px-4 py-2.5 text-[14px] font-semibold text-[#3a2515] hover:bg-[#f4ece0] dark:border-[#daa542]/28 dark:text-[#faf2e4] dark:hover:bg-[#2b2017]"
                >
                  {isEn ? 'How RIFAD works' : 'كيف يعمل رِفاد'}
                </button>
              )}
              <button
                type="button"
                onClick={() => setOfferModalOpen(false)}
                className="rifad-hero-focus cursor-pointer rounded-xl bg-gradient-to-b from-[#cb922e] to-[#ab7318] px-6 py-2.5 text-[14px] font-bold text-white hover:brightness-105 dark:from-[#dfb050] dark:to-[#bf8827] dark:text-[#18110a]"
              >
                {text(promo.closeLabel)}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
