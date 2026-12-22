import { StyledSelect } from './StyledSelect';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Eye,
  Filter,
  Heart,
  LayoutGrid,
  List,
  Loader2,
  MapPin,
  RotateCcw,
  Search,
  SearchX,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import type { Breed, Category, Listing, Region, SellerProfile } from '../types/marketplace';
import { api } from '../lib/api';
import { formatPriceSar } from '../lib/format';
import {
  buildActiveFilterChips,
  countActiveDirectoryFilters,
  DEFAULT_DIRECTORY_FILTERS,
  DEFAULT_LISTINGS_PAGE_LIMIT,
  hasActiveDirectoryFilters,
  type DirectoryFilters,
  type ListingAvailabilityOption,
  type ListingSortOption,
} from '../lib/listing-search';
import { ListingCard } from './ListingCard';
import { SafeImage } from './SafeImage';
import { ListingsHeroBanner } from './ListingsHeroBanner';
import { ListingsShowcaseBanner } from './ListingsShowcaseBanner';
import { useI18n } from '../lib/i18n';

export type { DirectoryFilters } from '../lib/listing-search';

interface ListingsDirectoryProps {
  listings: Listing[];
  categories: Category[];
  breeds: Breed[];
  regions: Region[];
  sellers: SellerProfile[];
  favoriteIds: string[];
  likedListingIds: string[];
  filters: DirectoryFilters;
  isSignedIn?: boolean;
  isAdmin?: boolean;
  refreshSignal?: number;
  onChangeFilters: (next: DirectoryFilters) => void;
  onResetFilters: () => void;
  onSelectListing: (listing: Listing) => void;
  onSelectSeller?: (sellerId: string) => void;
  onToggleFavorite: (listingId: string) => void;
  onToggleLike: (listingId: string) => void;
  onGoHome?: () => void;
  onAddListing?: () => void;
}

const COMMON_SAUDI_CITIES = [
  'الرياض',
  'جدة',
  'مكة المكرمة',
  'المدينة المنورة',
  'الدمام',
  'الخبر',
  'الأحساء',
  'بريدة',
  'عنيزة',
  'حفر الباطن',
  'الطائف',
  'حائل',
  'أبها',
  'تبوك',
  'الخرج',
  'المجمعة',
];

export function ListingsDirectory({
  listings: liveLikesPool,
  categories,
  breeds,
  regions,
  sellers,
  favoriteIds,
  likedListingIds,
  filters,
  isSignedIn = false,
  isAdmin = false,
  refreshSignal = 0,
  onChangeFilters,
  onResetFilters,
  onSelectListing,
  onSelectSeller,
  onToggleFavorite,
  onToggleLike,
  onGoHome,
  onAddListing,
}: ListingsDirectoryProps) {
  const { isEn } = useI18n();
  const [draftInputs, setDraftInputs] = useState({
    q: filters.q,
    city: filters.city,
    minPrice: filters.minPrice,
    maxPrice: filters.maxPrice,
    minQty: filters.minQty,
    maxQty: filters.maxQty,
  });

  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [sortMenuOpen, setSortMenuOpen] = useState(false);
  const sortMenuRef = useRef<HTMLDivElement | null>(null);
  const [items, setItems] = useState<Listing[]>([]);
  const [totalCount, setTotalCount] = useState<number>(0);
  const [hasMore, setHasMore] = useState<boolean>(false);
  const [nextOffset, setNextOffset] = useState<number | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [loadingMore, setLoadingMore] = useState<boolean>(false);
  const [fetchError, setFetchError] = useState<string>('');
  const [reloadNonce, setReloadNonce] = useState<number>(0);

  const requestSeqRef = useRef(0);
  const debounceTimerRef = useRef<number | null>(null);
  const filtersRef = useRef(filters);
  filtersRef.current = filters;

  useEffect(() => {
    if (!sortMenuOpen) return;
    const handlePointerDown = (e: MouseEvent | TouchEvent) => {
      if (sortMenuRef.current && !sortMenuRef.current.contains(e.target as Node)) {
        setSortMenuOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSortMenuOpen(false);
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('touchstart', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('touchstart', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [sortMenuOpen]);

  // Keep draft inputs synchronized when filters change externally (Back/Forward, chips, reset, hero)
  useEffect(() => {
    setDraftInputs({
      q: filters.q,
      city: filters.city,
      minPrice: filters.minPrice,
      maxPrice: filters.maxPrice,
      minQty: filters.minQty,
      maxQty: filters.maxQty,
    });
  }, [
    filters.q,
    filters.city,
    filters.minPrice,
    filters.maxPrice,
    filters.minQty,
    filters.maxQty,
  ]);

  const priceRangeInvalid = useMemo(() => {
    if (!draftInputs.minPrice.trim() || !draftInputs.maxPrice.trim()) return false;
    const min = Number(draftInputs.minPrice);
    const max = Number(draftInputs.maxPrice);
    return Number.isFinite(min) && Number.isFinite(max) && min > max;
  }, [draftInputs.minPrice, draftInputs.maxPrice]);

  const qtyRangeInvalid = useMemo(() => {
    if (!draftInputs.minQty.trim() || !draftInputs.maxQty.trim()) return false;
    const min = Number(draftInputs.minQty);
    const max = Number(draftInputs.maxQty);
    return Number.isFinite(min) && Number.isFinite(max) && min > max;
  }, [draftInputs.minQty, draftInputs.maxQty]);

  const commitDraftInputs = useCallback(
    (nextDraft: typeof draftInputs) => {
      if (debounceTimerRef.current !== null) {
        window.clearTimeout(debounceTimerRef.current);
        debounceTimerRef.current = null;
      }

      const cleanMinP = nextDraft.minPrice.trim();
      const cleanMaxP = nextDraft.maxPrice.trim();
      const cleanMinQ = nextDraft.minQty.trim();
      const cleanMaxQ = nextDraft.maxQty.trim();

      const minPInvalid =
        cleanMinP !== '' && cleanMaxP !== '' && Number(cleanMinP) > Number(cleanMaxP);
      const minQInvalid =
        cleanMinQ !== '' && cleanMaxQ !== '' && Number(cleanMinQ) > Number(cleanMaxQ);

      if (minPInvalid || minQInvalid) {
        return;
      }

      const current = filtersRef.current;
      const merged: DirectoryFilters = {
        ...current,
        q: nextDraft.q.trim(),
        city: nextDraft.city.trim(),
        minPrice: cleanMinP,
        maxPrice: cleanMaxP,
        minQty: cleanMinQ,
        maxQty: cleanMaxQ,
      };

      if (
        merged.q === current.q &&
        merged.city === current.city &&
        merged.minPrice === current.minPrice &&
        merged.maxPrice === current.maxPrice &&
        merged.minQty === current.minQty &&
        merged.maxQty === current.maxQty
      ) {
        return;
      }

      onChangeFilters(merged);
    },
    [onChangeFilters]
  );

  const scheduleDraftChange = useCallback(
    (patch: Partial<typeof draftInputs>) => {
      setDraftInputs((prev) => {
        const nextDraft = { ...prev, ...patch };
        if (debounceTimerRef.current !== null) {
          window.clearTimeout(debounceTimerRef.current);
        }
        debounceTimerRef.current = window.setTimeout(() => {
          commitDraftInputs(nextDraft);
        }, 280);
        return nextDraft;
      });
    },
    [commitDraftInputs]
  );

  useEffect(() => {
    return () => {
      if (debounceTimerRef.current !== null) {
        window.clearTimeout(debounceTimerRef.current);
      }
    };
  }, []);

  // Lock background scroll and allow Escape key to dismiss mobile bottom-sheet filters (< 1024px)
  useEffect(() => {
    if (!mobileFiltersOpen || typeof window === 'undefined') return;
    const isSmallScreen = window.innerWidth < 1024;
    const prevOverflow = document.body.style.overflow;
    if (isSmallScreen) {
      document.body.style.overflow = 'hidden';
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMobileFiltersOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      if (isSmallScreen) {
        document.body.style.overflow = prevOverflow;
      }
    };
  }, [mobileFiltersOpen]);

  const buildApiParams = useCallback((activeFilters: DirectoryFilters, offset: number) => {
    return {
      q: activeFilters.q.trim() || undefined,
      categoryId: activeFilters.categoryId !== 'all' ? activeFilters.categoryId : undefined,
      subCategoryId:
        activeFilters.subCategoryId !== 'all' ? activeFilters.subCategoryId : undefined,
      breedId: activeFilters.breedId !== 'all' ? activeFilters.breedId : undefined,
      regionId: activeFilters.regionId !== 'all' ? activeFilters.regionId : undefined,
      city: activeFilters.city.trim() || undefined,
      minPrice: activeFilters.minPrice.trim() || undefined,
      maxPrice: activeFilters.maxPrice.trim() || undefined,
      minQty: activeFilters.minQty.trim() || undefined,
      maxQty: activeFilters.maxQty.trim() || undefined,
      sex: activeFilters.sex !== 'all' ? activeFilters.sex : undefined,
      verifiedOnly: activeFilters.verifiedOnly ? 'true' : undefined,
      vaccinatedOnly: activeFilters.vaccinatedOnly ? 'true' : undefined,
      availability:
        activeFilters.availability !== 'all' ? activeFilters.availability : undefined,
      sort: activeFilters.sort,
      limit: DEFAULT_LISTINGS_PAGE_LIMIT,
      offset,
    };
  }, []);

  // Fetch initial page whenever filters or refresh triggers change
  useEffect(() => {
    const seq = ++requestSeqRef.current;
    const controller = new AbortController();
    setLoading(true);
    setFetchError('');

    api
      .getListings(buildApiParams(filters, 0), { signal: controller.signal })
      .then((res) => {
        if (seq !== requestSeqRef.current) return;
        setItems(res.listings);
        setTotalCount(typeof res.totalCount === 'number' ? res.totalCount : res.listings.length);
        setHasMore(Boolean(res.hasMore));
        setNextOffset(res.nextOffset ?? null);
      })
      .catch((err: unknown) => {
        if (seq !== requestSeqRef.current) return;
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setFetchError(
          err instanceof Error && err.message
            ? err.message
            : 'تعذر تحميل نتائج الإعلانات، حاول مرة أخرى'
        );
      })
      .finally(() => {
        if (seq === requestSeqRef.current) {
          setLoading(false);
        }
      });

    return () => {
      controller.abort();
    };
  }, [buildApiParams, filters, refreshSignal, reloadNonce]);

  const handleLoadMore = async () => {
    if (loadingMore || !hasMore || nextOffset === null) return;
    const seq = requestSeqRef.current;
    setLoadingMore(true);
    setFetchError('');
    try {
      const res = await api.getListings(buildApiParams(filters, nextOffset));
      if (seq !== requestSeqRef.current) return;
      setItems((prev) => {
        const seen = new Set(prev.map((item) => item.id));
        const additions = res.listings.filter((item) => !seen.has(item.id));
        return [...prev, ...additions];
      });
      setTotalCount(typeof res.totalCount === 'number' ? res.totalCount : totalCount);
      setHasMore(Boolean(res.hasMore));
      setNextOffset(res.nextOffset ?? null);
    } catch (err: unknown) {
      if (seq !== requestSeqRef.current) return;
      setFetchError(
        err instanceof Error && err.message
          ? err.message
          : 'تعذر تحميل المزيد من الإعلانات'
      );
    } finally {
      if (seq === requestSeqRef.current) {
        setLoadingMore(false);
      }
    }
  };

  // Overlay live likes & views count updates from App state (WebSocket / user click) without re-fetching
  const displayedItems = useMemo(() => {
    if (!liveLikesPool.length) return items;
    const liveById = new Map(liveLikesPool.map((l) => [l.id, l]));
    return items.map((item) => {
      const live = liveById.get(item.id);
      if (!live) return item;
      const likesChanged = live.likesCount !== item.likesCount;
      const viewsChanged = live.viewsCount !== undefined && live.viewsCount !== item.viewsCount;
      if (likesChanged || viewsChanged) {
        return {
          ...item,
          likesCount: live.likesCount,
          ...(live.viewsCount !== undefined ? { viewsCount: live.viewsCount } : {}),
        };
      }
      return item;
    });
  }, [items, liveLikesPool]);

  const mainCategories = useMemo(
    () => categories.filter((c) => c.parentId === null),
    [categories]
  );

  const availableSubCategories = useMemo(() => {
    const subs = categories.filter((c) => c.parentId !== null);
    if (filters.categoryId === 'all') return subs;
    return subs.filter((c) => c.parentId === filters.categoryId);
  }, [categories, filters.categoryId]);

  const availableBreeds = useMemo(() => {
    if (filters.categoryId === 'all') return breeds;
    return breeds.filter((b) => b.categoryId === filters.categoryId);
  }, [breeds, filters.categoryId]);

  const citySuggestions = useMemo(() => {
    const set = new Set<string>(COMMON_SAUDI_CITIES);
    liveLikesPool.forEach((l) => {
      if (l.city?.trim()) set.add(l.city.trim());
    });
    return Array.from(set);
  }, [liveLikesPool]);

  const activeChips = useMemo(
    () => buildActiveFilterChips(filters, { breeds, categories, regions }),
    [filters, breeds, categories, regions]
  );

  const activeFilterCount = useMemo(
    () => countActiveDirectoryFilters(filters),
    [filters]
  );

  const anyFilterOrSortActive = useMemo(
    () => hasActiveDirectoryFilters(filters),
    [filters]
  );

  const handleCategoryChange = (nextCategoryId: string) => {
    const subStillValid =
      filters.subCategoryId === 'all' ||
      nextCategoryId === 'all' ||
      categories.some(
        (c) => c.id === filters.subCategoryId && c.parentId === nextCategoryId
      );

    const breedStillValid =
      filters.breedId === 'all' ||
      nextCategoryId === 'all' ||
      breeds.some((b) => b.id === filters.breedId && b.categoryId === nextCategoryId);

    onChangeFilters({
      ...filters,
      categoryId: nextCategoryId,
      subCategoryId: subStillValid ? filters.subCategoryId : 'all',
      breedId: breedStillValid ? filters.breedId : 'all',
    });
  };

  const handleSubCategorySelect = (nextSubId: string) => {
    if (nextSubId === 'all') {
      onChangeFilters({ ...filters, subCategoryId: 'all' });
      return;
    }
    const sub = categories.find((c) => c.id === nextSubId);
    const parentCatId = sub?.parentId || filters.categoryId;
    const breedStillValid =
      filters.breedId === 'all' ||
      parentCatId === 'all' ||
      breeds.some((b) => b.id === filters.breedId && b.categoryId === parentCatId);

    onChangeFilters({
      ...filters,
      categoryId: parentCatId,
      subCategoryId: nextSubId,
      breedId: breedStillValid ? filters.breedId : 'all',
    });
  };

  const handleRemoveChip = (patch: Partial<DirectoryFilters>) => {
    const next = { ...filters, ...patch };
    setDraftInputs({
      q: next.q,
      city: next.city,
      minPrice: next.minPrice,
      maxPrice: next.maxPrice,
      minQty: next.minQty,
      maxQty: next.maxQty,
    });
    onChangeFilters(next);
  };

  const handleClearAll = () => {
    if (debounceTimerRef.current !== null) {
      window.clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = null;
    }
    setDraftInputs({
      q: DEFAULT_DIRECTORY_FILTERS.q,
      city: DEFAULT_DIRECTORY_FILTERS.city,
      minPrice: DEFAULT_DIRECTORY_FILTERS.minPrice,
      maxPrice: DEFAULT_DIRECTORY_FILTERS.maxPrice,
      minQty: DEFAULT_DIRECTORY_FILTERS.minQty,
      maxQty: DEFAULT_DIRECTORY_FILTERS.maxQty,
    });
    onResetFilters();
  };

  const remainingCount = Math.max(0, totalCount - displayedItems.length);
  const progressPercent =
    totalCount > 0 ? Math.min(100, Math.round((displayedItems.length / totalCount) * 100)) : 0;

  const selectedCategory = useMemo(
    () =>
      filters.categoryId !== 'all'
        ? categories.find((c) => c.id === filters.categoryId) || null
        : null,
    [categories, filters.categoryId]
  );

  const selectedBreed = useMemo(
    () =>
      filters.breedId !== 'all'
        ? breeds.find((b) => b.id === filters.breedId) || null
        : null,
    [breeds, filters.breedId]
  );

  const selectedRegion = useMemo(
    () =>
      filters.regionId !== 'all'
        ? regions.find((r) => r.id === filters.regionId) || null
        : null,
    [regions, filters.regionId]
  );

  const directoryHeading = useMemo(() => {
    const place = selectedRegion?.name || (isEn ? 'Saudi Arabia' : 'السعودية');
    if (selectedBreed) {
      return isEn
        ? `${selectedBreed.name} for Sale in ${place}`
        : `${selectedBreed.name} للبيع في ${place}`;
    }
    if (selectedCategory) {
      return isEn
        ? `${selectedCategory.name} for Sale in ${place}`
        : `${selectedCategory.name} للبيع في ${place}`;
    }
    if (selectedRegion) {
      return isEn ? `Livestock in ${place}` : `المواشي للبيع في ${place}`;
    }
    return isEn
      ? 'Livestock for Sale in Saudi Arabia'
      : 'الإعلانات المتاحة للبيع في السعودية';
  }, [selectedBreed, selectedCategory, selectedRegion, isEn]);

  const handleBrowseListingsScroll = () => {
    if (typeof document === 'undefined') return;
    document.getElementById('directory-results-toolbar')?.scrollIntoView({
      behavior: 'smooth',
      block: 'start',
    });
  };

  return (
    <section
      aria-labelledby="directory-page-heading"
      className="listings-page bg-[var(--color-canvas)] transition-colors overflow-x-clip"
    >
      <ListingsHeroBanner
        headingId="directory-page-heading"
        searchQuery={filters.q}
        onGoHome={onGoHome}
        onBrowseListings={handleBrowseListingsScroll}
        onAddListing={onAddListing}
        isEn={isEn}
      />

      <div className="max-w-7xl mx-auto px-2 sm:px-6 lg:px-8 py-2.5 sm:py-8 space-y-2.5 sm:space-y-6">
        {/* Unified Clean Search, Sort & Category Pill Toolbar */}
        <div
          id="directory-results-toolbar"
          className="scroll-mt-24 space-y-1.5 sm:space-y-3 md:space-y-4"
        >
          {/* Row 1: Breadcrumb + Title + Count (Right) | Unified Sort Select + View Toggle (Left) */}
          <div className="flex flex-row items-end justify-between gap-2 sm:gap-4">
            <div className="min-w-0 flex-1">
              <nav
                aria-label={isEn ? 'Breadcrumb' : 'مسار التصفح'}
                className="flex flex-wrap items-center gap-1 sm:gap-1.5 text-[7.5px] sm:text-[10.5px] md:text-xs text-[var(--color-muted)] mb-0.5 sm:mb-1 leading-tight"
              >
                {onGoHome ? (
                  <button
                    type="button"
                    data-preserve-size
                    onClick={onGoHome}
                    className="rifad-hero-focus hover:text-[var(--color-ink)] hover:underline cursor-pointer"
                  >
                    {isEn ? 'Home' : 'الرئيسية'}
                  </button>
                ) : (
                  <span data-preserve-size>{isEn ? 'Home' : 'الرئيسية'}</span>
                )}
                <span aria-hidden="true">‹</span>
                {selectedCategory || selectedBreed ? (
                  <button
                    type="button"
                    data-preserve-size
                    onClick={() =>
                      onChangeFilters({
                        ...filters,
                        categoryId: 'all',
                        subCategoryId: 'all',
                        breedId: 'all',
                      })
                    }
                    className="rifad-hero-focus hover:text-[var(--color-ink)] hover:underline cursor-pointer"
                  >
                    {isEn ? 'Listings' : 'الإعلانات'}
                  </button>
                ) : (
                  <span data-preserve-size>{isEn ? 'Listings' : 'الإعلانات'}</span>
                )}
                {selectedCategory && (
                  <>
                    <span aria-hidden="true">‹</span>
                    {selectedBreed ? (
                      <button
                        type="button"
                        data-preserve-size
                        onClick={() => onChangeFilters({ ...filters, breedId: 'all' })}
                        className="rifad-hero-focus hover:text-[var(--color-ink)] hover:underline cursor-pointer"
                      >
                        {selectedCategory.name}
                      </button>
                    ) : (
                      <span data-preserve-size className="text-[var(--color-ink)] font-medium">
                        {selectedCategory.name}
                      </span>
                    )}
                  </>
                )}
                {selectedBreed && (
                  <>
                    <span aria-hidden="true">‹</span>
                    <span data-preserve-size className="text-[var(--color-ink)] font-medium">
                      {selectedBreed.name}
                    </span>
                  </>
                )}
              </nav>

              <h2
                data-preserve-size
                className="font-display text-[11px] min-[390px]:text-[12px] sm:text-[20px] lg:text-[28px] font-bold text-[#2A1B10] dark:text-[#F4EBDD] leading-tight truncate"
              >
                {directoryHeading}
              </h2>

              <p
                data-preserve-size
                className="mt-0.5 sm:mt-1 text-[7.5px] min-[390px]:text-[8px] sm:text-xs md:text-sm text-[var(--color-muted)] leading-tight truncate"
                role="status"
                aria-live="polite"
              >
                {loading ? (
                  isEn ? 'Searching and updating listings...' : 'جاري البحث وتحديث النتائج...'
                ) : filters.q.trim() ? (
                  <>
                    نتائج البحث عن{' '}
                    <span className="font-semibold text-[var(--color-ink)]">
                      «{filters.q.trim()}»
                    </span>
                    :{' '}
                    <span className="font-bold text-[var(--color-ink)] tabular-nums">
                      {totalCount}
                    </span>{' '}
                    إعلانات مطابقة للمواصفات المحددة
                  </>
                ) : (
                  <>
                    عرض{' '}
                    <span className="font-bold text-[var(--color-ink)] tabular-nums">
                      {totalCount}
                    </span>{' '}
                    {totalCount === 1
                      ? 'إعلان مطابق للمواصفات المحددة'
                      : 'إعلانات مطابقة للمواصفات المحددة'}
                    {displayedItems.length > 0 && totalCount > displayedItems.length
                      ? ` · ظاهر حالياً ${displayedItems.length}`
                      : ''}
                  </>
                )}
              </p>
            </div>

            {/* Single Unified Sort Select + Grid/List View Switch (mirrors desktop layout proportionally) */}
            <div className="flex items-center gap-1 sm:gap-1.5 md:gap-2 shrink-0">
              <div className="relative shrink-0" ref={sortMenuRef}>
                <button
                  id="dir-sort"
                  type="button"
                  data-preserve-size
                  aria-haspopup="listbox"
                  aria-expanded={sortMenuOpen}
                  aria-label={isEn ? 'Sort listings' : 'ترتيب الإعلانات'}
                  onClick={() => setSortMenuOpen((prev) => !prev)}
                  className="rifad-hero-focus h-[24px] min-[390px]:h-[26px] md:h-10 min-w-[82px] min-[390px]:min-w-[90px] md:min-w-[156px] flex items-center justify-between gap-1 md:gap-2 rounded-full border border-[#4A2A15]/60 md:border-[1.5px] md:border-[#4A2A15] dark:border-[#C79A54]/80 bg-[var(--color-canvas)] ps-2.5 pe-2 md:ps-4 md:pe-3.5 text-[8.5px] min-[390px]:text-[9px] md:text-sm font-semibold text-[#2A1B10] dark:text-[#F4EBDD] focus:outline-none hover:bg-[#EEE8DC]/60 dark:hover:bg-white/10 transition-colors cursor-pointer"
                >
                  <span data-preserve-size className="truncate leading-none">
                    {filters.sort === 'price_asc'
                      ? isEn ? 'Lowest price' : 'الأقل سعراً'
                      : filters.sort === 'price_desc'
                      ? isEn ? 'Highest price' : 'الأعلى سعراً'
                      : filters.sort === 'most_viewed'
                      ? isEn ? 'Most viewed' : 'الأكثر مشاهدة'
                      : filters.sort === 'most_liked'
                      ? isEn ? 'Most liked' : 'الأكثر طلباً وإعجاباً'
                      : filters.sort === 'oldest'
                      ? isEn ? 'Oldest' : 'الأقدم نشراً'
                      : isEn ? 'Newest' : 'الأحدث نشراً'}
                  </span>
                  <ChevronDown
                    className={`h-[10px] w-[10px] md:h-[14px] md:w-[14px] shrink-0 opacity-85 transition-transform duration-150 ${
                      sortMenuOpen ? 'rotate-180' : ''
                    }`}
                    aria-hidden="true"
                  />
                </button>

                {sortMenuOpen && (
                  <ul
                    role="listbox"
                    aria-labelledby="dir-sort"
                    className="absolute top-full end-0 mt-1 md:mt-1.5 z-50 min-w-[106px] md:min-w-[168px] p-1 md:p-1.5 rounded-[9px] md:rounded-xl border border-[#D8CDBB] dark:border-white/20 bg-[var(--color-canvas)] shadow-[0_8px_24px_rgba(42,27,16,0.14)] dark:shadow-[0_10px_28px_rgba(0,0,0,0.45)] space-y-0.5"
                  >
                    {(
                      [
                        { value: 'newest', label: isEn ? 'Newest' : 'الأحدث نشراً' },
                        { value: 'price_asc', label: isEn ? 'Lowest price' : 'الأقل سعراً' },
                        { value: 'price_desc', label: isEn ? 'Highest price' : 'الأعلى سعراً' },
                        { value: 'most_viewed', label: isEn ? 'Most viewed' : 'الأكثر مشاهدة' },
                        ...(filters.sort === 'most_liked'
                          ? [{ value: 'most_liked', label: isEn ? 'Most liked' : 'الأكثر طلباً وإعجاباً' }]
                          : []),
                        ...(filters.sort === 'oldest'
                          ? [{ value: 'oldest', label: isEn ? 'Oldest' : 'الأقدم نشراً' }]
                          : []),
                      ] as { value: ListingSortOption; label: string }[]
                    ).map((opt) => {
                      const active = filters.sort === opt.value;
                      return (
                        <li key={opt.value} role="option" aria-selected={active}>
                          <button
                            type="button"
                            data-preserve-size
                            onClick={() => {
                              onChangeFilters({
                                ...filters,
                                sort: opt.value,
                              });
                              setSortMenuOpen(false);
                            }}
                            className={`rifad-hero-focus w-full text-start px-2 py-1.5 md:px-3 md:py-2 rounded-[6px] md:rounded-lg text-[8.5px] min-[390px]:text-[9px] md:text-[13px] leading-tight whitespace-nowrap transition-colors cursor-pointer block ${
                              active
                                ? 'bg-[#4E3B29] text-white dark:bg-[#C79A54] dark:text-[#1A140D] font-bold'
                                : 'text-[#2A1B10] dark:text-[#F4EBDD] font-medium hover:bg-[#EEE8DC] dark:hover:bg-white/10'
                            }`}
                          >
                            {opt.label}
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>

              <div
                role="group"
                aria-label="طريقة عرض الإعلانات"
                className="inline-flex shrink-0 items-center rounded-[7px] md:rounded-xl border border-[var(--color-border)] bg-[var(--color-canvas)] p-[1.5px] md:p-0.5"
              >
                <button
                  type="button"
                  data-preserve-size
                  aria-label="عرض شبكي"
                  aria-pressed={viewMode === 'grid'}
                  onClick={() => setViewMode('grid')}
                  className={`rifad-hero-focus w-[21px] h-[21px] md:w-9 md:h-9 rounded-[5px] md:rounded-[9px] flex items-center justify-center transition-colors cursor-pointer ${
                    viewMode === 'grid'
                      ? 'bg-[#3D2310] text-white dark:bg-[#C79A54] dark:text-[#1A140D]'
                      : 'text-[var(--color-muted)] hover:text-[var(--color-ink)]'
                  }`}
                >
                  <LayoutGrid className="h-[11px] w-[11px] md:h-[14px] md:w-[14px]" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  data-preserve-size
                  aria-label="عرض قائمة"
                  aria-pressed={viewMode === 'list'}
                  onClick={() => setViewMode('list')}
                  className={`rifad-hero-focus w-[21px] h-[21px] md:w-9 md:h-9 rounded-[5px] md:rounded-[9px] flex items-center justify-center transition-colors cursor-pointer ${
                    viewMode === 'list'
                      ? 'bg-[#3D2310] text-white dark:bg-[#C79A54] dark:text-[#1A140D]'
                      : 'text-[var(--color-muted)] hover:text-[var(--color-ink)]'
                  }`}
                >
                  <List className="h-[11px] w-[11px] md:h-[14px] md:w-[14px]" aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>

          {/* Row 2: Full-Width Pill Search Bar */}
          <div className="relative w-full">
            <label htmlFor="flt-q" className="sr-only">
              البحث بالسلالة أو الوصف أو المدينة أو اسم المربي
            </label>
            <Search
              className="absolute start-2.5 md:start-4 top-1/2 -translate-y-1/2 text-[var(--color-muted)] pointer-events-none h-[12px] w-[12px] md:h-[18px] md:w-[18px]"
              aria-hidden="true"
            />
            <input
              id="flt-q"
              type="text"
              maxLength={120}
              value={draftInputs.q}
              onChange={(e) => scheduleDraftChange({ q: e.target.value })}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  commitDraftInputs(draftInputs);
                }
              }}
              placeholder={isEn ? 'Search breed, city or breeder...' : 'ابحث بالسلالة أو المدينة أو المربي...'}
              className="w-full h-[28px] min-[390px]:h-[30px] md:h-12 ps-7 md:ps-11 pe-7 md:pe-11 rounded-full border border-[var(--color-border)] bg-[var(--color-canvas)] text-[10px] min-[390px]:text-[10.5px] md:text-sm text-[var(--color-ink)] placeholder:text-[9.5px] md:placeholder:text-sm placeholder:text-[var(--color-muted)]/75 focus:outline-none focus:border-[#4A2A15] dark:focus:border-[#C79A54] shadow-[0_1px_4px_rgba(60,36,16,0.04)] transition-colors"
            />
            {draftInputs.q && (
              <button
                type="button"
                data-preserve-size
                onClick={() => {
                  const nextDraft = { ...draftInputs, q: '' };
                  setDraftInputs(nextDraft);
                  commitDraftInputs(nextDraft);
                }}
                aria-label="مسح نص البحث"
                className="rifad-hero-focus absolute end-1.5 md:end-2 top-1/2 -translate-y-1/2 w-5 h-5 md:w-8 md:h-8 rounded-full flex items-center justify-center text-[var(--color-muted)] hover:text-[var(--color-ink)] cursor-pointer"
              >
                <X className="h-[11px] w-[11px] md:h-[15px] md:w-[15px]" aria-hidden="true" />
              </button>
            )}
          </div>

          {/* Row 3: Compact Rounded Pill Sub-Category Filters */}
          <div className="flex flex-row items-center justify-between gap-1.5 sm:gap-2">
            {availableSubCategories.length > 0 && (
              <div
                className="flex flex-nowrap lg:flex-wrap items-center gap-1 sm:gap-2 overflow-x-auto no-scrollbar pb-0.5 min-w-0"
                role="group"
                aria-label="التصنيفات الفرعية"
              >
                <button
                  type="button"
                  data-preserve-size
                  onClick={() => handleSubCategorySelect('all')}
                  aria-pressed={filters.subCategoryId === 'all'}
                  className={`rifad-hero-focus h-[22px] min-[390px]:h-[24px] sm:h-[34px] lg:h-[40px] px-2 sm:px-4 lg:px-5 rounded-full text-[8.5px] min-[390px]:text-[9px] sm:text-xs lg:text-sm font-semibold leading-none transition-colors whitespace-nowrap shrink-0 cursor-pointer border inline-flex items-center justify-center ${
                    filters.subCategoryId === 'all'
                      ? 'bg-[#3D2310] text-white border-[#3D2310] dark:bg-[#C79A54] dark:text-[#1A140D] dark:border-[#C79A54]'
                      : 'bg-[var(--color-canvas)] text-[#2A1B10] dark:text-[#F4EBDD] border-[var(--color-border)] hover:border-[#4A2A15]/45'
                  }`}
                >
                  {isEn ? 'All' : 'الكل'}
                </button>
                {availableSubCategories.map((sub) => {
                  const active = filters.subCategoryId === sub.id;
                  return (
                    <button
                      key={sub.id}
                      type="button"
                      data-preserve-size
                      onClick={() => handleSubCategorySelect(sub.id)}
                      aria-pressed={active}
                      className={`rifad-hero-focus h-[22px] min-[390px]:h-[24px] sm:h-[34px] lg:h-[40px] px-2 sm:px-4 lg:px-5 rounded-full text-[8.5px] min-[390px]:text-[9px] sm:text-xs lg:text-sm font-semibold leading-none transition-colors whitespace-nowrap shrink-0 cursor-pointer border inline-flex items-center justify-center ${
                        active
                          ? 'bg-[#3D2310] text-white border-[#3D2310] dark:bg-[#C79A54] dark:text-[#1A140D] dark:border-[#C79A54]'
                          : 'bg-[var(--color-canvas)] text-[#2A1B10] dark:text-[#F4EBDD] border-[var(--color-border)] hover:border-[#4A2A15]/45'
                      }`}
                    >
                      {sub.name}
                    </button>
                  );
                })}
              </div>
            )}

            {anyFilterOrSortActive && (
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  data-preserve-size
                  onClick={handleClearAll}
                  className="rifad-hero-focus h-[22px] min-[390px]:h-[24px] sm:h-[34px] lg:h-[40px] px-2 sm:px-3 rounded-full border border-[var(--color-border)] bg-[var(--color-canvas)] hover:bg-[var(--color-surface)] inline-flex items-center gap-1 sm:gap-1.5 text-[8.5px] sm:text-xs font-semibold leading-none text-[var(--color-green-ink)] cursor-pointer whitespace-nowrap"
                >
                  <RotateCcw className="h-[9.5px] w-[9.5px] sm:h-3 sm:w-3" aria-hidden="true" />
                  <span>{isEn ? 'Clear filters' : 'مسح الفلاتر'}</span>
                </button>
              </div>
            )}
          </div>
        </div>

      {/* Main Two-Column Directory Layout: Desktop Sticky Sidebar + Paginated Results (25% / 75% across viewports) */}
      <div className="rifad-dt-scale mt-2 sm:mt-6 grid grid-cols-12 gap-[6px] sm:gap-4 lg:gap-7 items-start">
        {/* Desktop Sticky Sidebar / Inline proportional sidebar on mobile */}
        <aside
          aria-label="خيارات تصفية الإعلانات"
          className="dir-filter-sidebar col-span-3 lg:sticky lg:top-20 min-w-0"
        >
          <div
            id="directory-advanced-filters"
            className="block rounded-[8px] sm:rounded-lg lg:rounded-xl shadow-xs bg-[var(--color-surface)] border border-[var(--color-border)] overflow-hidden"
          >
            {/* Sidebar Header */}
            <div className="px-[6px] sm:px-3 lg:px-4 py-[6px] sm:py-2.5 lg:py-3 bg-[var(--color-cream)]/75 border-b border-[var(--color-border)] flex flex-wrap lg:flex-nowrap items-center justify-between gap-1 shrink-0">
              <div className="flex items-center gap-[3px] sm:gap-1.5 lg:gap-2 min-w-0">
                <Filter className="h-[10px] w-[10px] sm:h-[13px] sm:w-[13px] lg:h-[15px] lg:w-[15px] text-[var(--color-green-ink)] shrink-0" aria-hidden="true" />
                <h2
                  data-preserve-size
                  className="font-display text-[8px] min-[390px]:text-[8.5px] sm:text-xs lg:text-sm font-bold leading-tight text-[var(--color-ink)] truncate"
                >
                  تصفية النتائج
                </h2>
                {activeFilterCount > 0 && (
                  <span
                    data-preserve-size
                    className="px-1 py-[1px] rounded bg-[var(--color-green)] text-white text-[7px] sm:text-[10px] lg:text-[11px] font-bold leading-none tabular-nums shrink-0"
                  >
                    {activeFilterCount}
                  </span>
                )}
              </div>

              <div className="flex items-center gap-1 shrink-0">
                {anyFilterOrSortActive && (
                  <button
                    type="button"
                    data-preserve-size
                    onClick={handleClearAll}
                    className="rifad-hero-focus h-[18px] sm:h-[26px] lg:min-h-[36px] px-1 lg:px-2 text-[6.8px] sm:text-[10.5px] lg:text-xs font-semibold text-[var(--color-green-ink)] hover:underline inline-flex items-center gap-0.5 sm:gap-1 cursor-pointer shrink-0 whitespace-nowrap"
                  >
                    <RotateCcw className="h-[8px] w-[8px] sm:h-[11px] sm:w-[11px] lg:h-[12px] lg:w-[12px]" aria-hidden="true" />
                    <span>إعادة ضبط</span>
                  </button>
                )}
              </div>
            </div>

            <div className="divide-y divide-[var(--color-border)] overflow-y-auto overscroll-contain flex-1 lg:overflow-visible">
              {/* Group 1: Category & Breed */}
              <div className="p-[5px] sm:p-3 lg:p-4 space-y-[5px] sm:space-y-2 lg:space-y-3">
                <h3
                  data-preserve-size
                  className="text-[7.5px] min-[390px]:text-[8px] sm:text-[11px] lg:text-xs font-bold leading-tight text-[var(--color-ink)]"
                >
                  التصنيف والسلالة
                </h3>

                <div>
                  <label
                    htmlFor="flt-cat"
                    data-preserve-size
                    className="block text-[6.8px] min-[390px]:text-[7.2px] sm:text-[10.5px] lg:text-xs leading-tight text-[var(--color-muted)] mb-[2px] sm:mb-1"
                  >
                    التصنيف الرئيسي
                  </label>
                  <StyledSelect
                    id="flt-cat"
                    data-preserve-size
                    value={filters.categoryId}
                    onChange={(e) => handleCategoryChange(e.target.value)}
                    className="w-full h-[22px] sm:h-[34px] lg:h-11 px-1 sm:px-2 lg:px-3 rounded-[5px] sm:rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] text-[7.5px] sm:text-xs lg:text-sm text-[var(--color-ink)] focus:outline-none focus:border-[var(--color-green-ink)]"
                  >
                    <option value="all">جميع التصنيفات</option>
                    {mainCategories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </StyledSelect>
                </div>

                <div>
                  <label
                    htmlFor="flt-subcat"
                    data-preserve-size
                    className="block text-[6.8px] min-[390px]:text-[7.2px] sm:text-[10.5px] lg:text-xs leading-tight text-[var(--color-muted)] mb-[2px] sm:mb-1"
                  >
                    الفئة الفرعية
                  </label>
                  <StyledSelect
                    id="flt-subcat"
                    data-preserve-size
                    value={filters.subCategoryId}
                    onChange={(e) => handleSubCategorySelect(e.target.value)}
                    className="w-full h-[22px] sm:h-[34px] lg:h-11 px-1 sm:px-2 lg:px-3 rounded-[5px] sm:rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] text-[7.5px] sm:text-xs lg:text-sm text-[var(--color-ink)] focus:outline-none focus:border-[var(--color-green-ink)]"
                  >
                    <option value="all">جميع الفئات الفرعية</option>
                    {availableSubCategories.map((sub) => (
                      <option key={sub.id} value={sub.id}>
                        {sub.name}
                      </option>
                    ))}
                  </StyledSelect>
                </div>

                <div>
                  <label
                    htmlFor="flt-breed"
                    data-preserve-size
                    className="block text-[6.8px] min-[390px]:text-[7.2px] sm:text-[10.5px] lg:text-xs leading-tight text-[var(--color-muted)] mb-[2px] sm:mb-1"
                  >
                    السلالة
                  </label>
                  <StyledSelect
                    id="flt-breed"
                    data-preserve-size
                    value={filters.breedId}
                    onChange={(e) => onChangeFilters({ ...filters, breedId: e.target.value })}
                    className="w-full h-[22px] sm:h-[34px] lg:h-11 px-1 sm:px-2 lg:px-3 rounded-[5px] sm:rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] text-[7.5px] sm:text-xs lg:text-sm text-[var(--color-ink)] focus:outline-none focus:border-[var(--color-green-ink)]"
                  >
                    <option value="all">جميع السلالات</option>
                    {availableBreeds.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.name}
                      </option>
                    ))}
                  </StyledSelect>
                </div>
              </div>

              {/* Group 2: Location */}
              <div className="p-[5px] sm:p-3 lg:p-4 space-y-[5px] sm:space-y-2 lg:space-y-3">
                <h3
                  data-preserve-size
                  className="text-[7.5px] min-[390px]:text-[8px] sm:text-[11px] lg:text-xs font-bold leading-tight text-[var(--color-ink)]"
                >
                  الموقع الجغرافي
                </h3>

                <div>
                  <label
                    htmlFor="flt-region"
                    data-preserve-size
                    className="block text-[6.8px] min-[390px]:text-[7.2px] sm:text-[10.5px] lg:text-xs leading-tight text-[var(--color-muted)] mb-[2px] sm:mb-1"
                  >
                    المنطقة السعودية
                  </label>
                  <StyledSelect
                    id="flt-region"
                    data-preserve-size
                    value={filters.regionId}
                    onChange={(e) => onChangeFilters({ ...filters, regionId: e.target.value })}
                    className="w-full h-[22px] sm:h-[34px] lg:h-11 px-1 sm:px-2 lg:px-3 rounded-[5px] sm:rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] text-[7.5px] sm:text-xs lg:text-sm text-[var(--color-ink)] focus:outline-none focus:border-[var(--color-green-ink)]"
                  >
                    <option value="all">جميع المناطق</option>
                    {regions.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.name}
                      </option>
                    ))}
                  </StyledSelect>
                </div>

                <div>
                  <label
                    htmlFor="flt-city"
                    data-preserve-size
                    className="block text-[6.8px] min-[390px]:text-[7.2px] sm:text-[10.5px] lg:text-xs leading-tight text-[var(--color-muted)] mb-[2px] sm:mb-1"
                  >
                    المدينة / المحافظة
                  </label>
                  <input
                    id="flt-city"
                    type="text"
                    data-preserve-size
                    list="saudi-cities-suggestions"
                    maxLength={60}
                    value={draftInputs.city}
                    onChange={(e) => scheduleDraftChange({ city: e.target.value })}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        commitDraftInputs(draftInputs);
                      }
                    }}
                    placeholder="مثال: بريدة، الرياض"
                    className="w-full h-[22px] sm:h-[34px] lg:h-11 px-1.5 sm:px-2 lg:px-3 rounded-[5px] sm:rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] text-[7.5px] sm:text-xs lg:text-sm text-[var(--color-ink)] placeholder:text-[var(--color-muted)]/75 focus:outline-none focus:border-[var(--color-green-ink)]"
                  />
                  <datalist id="saudi-cities-suggestions">
                    {citySuggestions.map((city) => (
                      <option key={city} value={city} />
                    ))}
                  </datalist>
                </div>
              </div>

              {/* Group 3: Price & Quantity Ranges */}
              <div className="p-[5px] sm:p-3 lg:p-4 space-y-[5px] sm:space-y-2.5 lg:space-y-3.5">
                <h3
                  data-preserve-size
                  className="text-[7.5px] min-[390px]:text-[8px] sm:text-[11px] lg:text-xs font-bold leading-tight text-[var(--color-ink)]"
                >
                  السعر والكمية
                </h3>

                <div>
                  <span
                    data-preserve-size
                    className="block text-[6.8px] min-[390px]:text-[7.2px] sm:text-[10.5px] lg:text-xs leading-tight text-[var(--color-muted)] mb-[2px] sm:mb-1"
                  >
                    السعر للرأس (ر.س)
                  </span>
                  <div className="grid grid-cols-2 gap-[3px] sm:gap-2">
                    <div>
                      <label htmlFor="flt-minp" className="sr-only">
                        الحد الأدنى للسعر
                      </label>
                      <input
                        id="flt-minp"
                        type="number"
                        data-preserve-size
                        min="0"
                        inputMode="numeric"
                        value={draftInputs.minPrice}
                        onChange={(e) => scheduleDraftChange({ minPrice: e.target.value })}
                        placeholder="من"
                        aria-invalid={priceRangeInvalid}
                        className="w-full h-[22px] sm:h-[34px] lg:h-11 px-1 sm:px-2 lg:px-2.5 rounded-[5px] sm:rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] text-[7.5px] sm:text-xs lg:text-sm text-[var(--color-ink)] tabular-nums focus:outline-none focus:border-[var(--color-green-ink)]"
                      />
                    </div>
                    <div>
                      <label htmlFor="flt-maxp" className="sr-only">
                        الحد الأقصى للسعر
                      </label>
                      <input
                        id="flt-maxp"
                        type="number"
                        data-preserve-size
                        min="0"
                        inputMode="numeric"
                        value={draftInputs.maxPrice}
                        onChange={(e) => scheduleDraftChange({ maxPrice: e.target.value })}
                        placeholder="إلى"
                        aria-invalid={priceRangeInvalid}
                        className="w-full h-[22px] sm:h-[34px] lg:h-11 px-1 sm:px-2 lg:px-2.5 rounded-[5px] sm:rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] text-[7.5px] sm:text-xs lg:text-sm text-[var(--color-ink)] tabular-nums focus:outline-none focus:border-[var(--color-green-ink)]"
                      />
                    </div>
                  </div>
                  {priceRangeInvalid && (
                    <p
                      data-preserve-size
                      className="mt-0.5 text-[6.5px] sm:text-[10px] lg:text-[11px] leading-tight text-amber-700 dark:text-amber-400"
                    >
                      الحد الأدنى أكبر من الأقصى
                    </p>
                  )}
                </div>

                <div>
                  <span
                    data-preserve-size
                    className="block text-[6.8px] min-[390px]:text-[7.2px] sm:text-[10.5px] lg:text-xs leading-tight text-[var(--color-muted)] mb-[2px] sm:mb-1"
                  >
                    عدد الرؤوس
                  </span>
                  <div className="grid grid-cols-2 gap-[3px] sm:gap-2">
                    <div>
                      <label htmlFor="flt-minq" className="sr-only">
                        الحد الأدنى للكمية
                      </label>
                      <input
                        id="flt-minq"
                        type="number"
                        data-preserve-size
                        min="1"
                        step="1"
                        inputMode="numeric"
                        value={draftInputs.minQty}
                        onChange={(e) => scheduleDraftChange({ minQty: e.target.value })}
                        placeholder="من"
                        aria-invalid={qtyRangeInvalid}
                        className="w-full h-[22px] sm:h-[34px] lg:h-11 px-1 sm:px-2 lg:px-2.5 rounded-[5px] sm:rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] text-[7.5px] sm:text-xs lg:text-sm text-[var(--color-ink)] tabular-nums focus:outline-none focus:border-[var(--color-green-ink)]"
                      />
                    </div>
                    <div>
                      <label htmlFor="flt-maxq" className="sr-only">
                        الحد الأقصى للكمية
                      </label>
                      <input
                        id="flt-maxq"
                        type="number"
                        data-preserve-size
                        min="1"
                        step="1"
                        inputMode="numeric"
                        value={draftInputs.maxQty}
                        onChange={(e) => scheduleDraftChange({ maxQty: e.target.value })}
                        placeholder="إلى"
                        aria-invalid={qtyRangeInvalid}
                        className="w-full h-[22px] sm:h-[34px] lg:h-11 px-1 sm:px-2 lg:px-2.5 rounded-[5px] sm:rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] text-[7.5px] sm:text-xs lg:text-sm text-[var(--color-ink)] tabular-nums focus:outline-none focus:border-[var(--color-green-ink)]"
                      />
                    </div>
                  </div>
                  {qtyRangeInvalid && (
                    <p
                      data-preserve-size
                      className="mt-0.5 text-[6.5px] sm:text-[10px] lg:text-[11px] leading-tight text-amber-700 dark:text-amber-400"
                    >
                      الحد الأدنى أكبر من الأقصى
                    </p>
                  )}
                </div>
              </div>

              {/* Group 4: Livestock Attributes & Availability */}
              <div className="p-[5px] sm:p-3 lg:p-4 space-y-[5px] sm:space-y-2 lg:space-y-3">
                <h3
                  data-preserve-size
                  className="text-[7.5px] min-[390px]:text-[8px] sm:text-[11px] lg:text-xs font-bold leading-tight text-[var(--color-ink)]"
                >
                  المواصفات والتوفر
                </h3>

                <div>
                  <label
                    htmlFor="flt-sex"
                    data-preserve-size
                    className="block text-[6.8px] min-[390px]:text-[7.2px] sm:text-[10.5px] lg:text-xs leading-tight text-[var(--color-muted)] mb-[2px] sm:mb-1"
                  >
                    الجنس / نوع الإعلان
                  </label>
                  <StyledSelect
                    id="flt-sex"
                    data-preserve-size
                    value={filters.sex}
                    onChange={(e) => onChangeFilters({ ...filters, sex: e.target.value })}
                    className="w-full h-[22px] sm:h-[34px] lg:h-11 px-1 sm:px-2 lg:px-3 rounded-[5px] sm:rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] text-[7.5px] sm:text-xs lg:text-sm text-[var(--color-ink)] focus:outline-none focus:border-[var(--color-green-ink)]"
                  >
                    <option value="all">الكل</option>
                    <option value="ذكر">ذكر</option>
                    <option value="أنثى">أنثى</option>
                    <option value="قطيع مختلط">قطيع مختلط</option>
                  </StyledSelect>
                </div>

                <div>
                  <label
                    htmlFor="flt-availability"
                    data-preserve-size
                    className="block text-[6.8px] min-[390px]:text-[7.2px] sm:text-[10.5px] lg:text-xs leading-tight text-[var(--color-muted)] mb-[2px] sm:mb-1"
                  >
                    حالة توفر الإعلان
                  </label>
                  <StyledSelect
                    id="flt-availability"
                    data-preserve-size
                    value={filters.availability}
                    onChange={(e) =>
                      onChangeFilters({
                        ...filters,
                        availability: e.target.value as ListingAvailabilityOption,
                      })
                    }
                    className="w-full h-[22px] sm:h-[34px] lg:h-11 px-1 sm:px-2 lg:px-3 rounded-[5px] sm:rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] text-[7.5px] sm:text-xs lg:text-sm text-[var(--color-ink)] focus:outline-none focus:border-[var(--color-green-ink)]"
                  >
                    <option value="all">الإعلانات المنشورة المتاحة</option>
                    <option value="available">متوفر بالكمية (رأس فأكثر)</option>
                    {isSignedIn && (
                      <option value="sold">
                        {isAdmin ? 'الإعلانات المباعة (الإدارة)' : 'إعلاناتي المباعة'}
                      </option>
                    )}
                  </StyledSelect>
                </div>
              </div>

              {/* Group 5: Specialized Checkboxes */}
              <div className="p-[5px] sm:p-3 lg:p-4 space-y-[3px] sm:space-y-1">
                <h3
                  data-preserve-size
                  className="text-[7.5px] min-[390px]:text-[8px] sm:text-[11px] lg:text-xs font-bold leading-tight text-[var(--color-ink)] mb-[3px] sm:mb-1.5"
                >
                  مزايا وتوثيق الإعلان
                </h3>

                <label
                  data-preserve-size
                  className="min-h-[20px] sm:min-h-[34px] lg:min-h-[44px] px-0.5 sm:px-2 -mx-0.5 sm:-mx-2 rounded-[5px] sm:rounded-lg hover:bg-[var(--color-cream)]/60 flex items-center gap-[4px] sm:gap-2.5 text-[7px] min-[390px]:text-[7.4px] sm:text-xs lg:text-sm leading-tight text-[var(--color-ink)] cursor-pointer select-none transition-colors"
                >
                  <input
                    type="checkbox"
                    checked={filters.verifiedOnly}
                    onChange={(e) =>
                      onChangeFilters({ ...filters, verifiedOnly: e.target.checked })
                    }
                    className="w-[10px] h-[10px] sm:w-3.5 sm:h-3.5 lg:w-4 lg:h-4 accent-[#1A140D] shrink-0"
                  />
                  <span className="min-w-0 break-words">{isEn ? 'Verified breeders only' : 'مربون موثقون فقط'}</span>
                </label>

                <label
                  data-preserve-size
                  className="min-h-[20px] sm:min-h-[34px] lg:min-h-[44px] px-0.5 sm:px-2 -mx-0.5 sm:-mx-2 rounded-[5px] sm:rounded-lg hover:bg-[var(--color-cream)]/60 flex items-center gap-[4px] sm:gap-2.5 text-[7px] min-[390px]:text-[7.4px] sm:text-xs lg:text-sm leading-tight text-[var(--color-ink)] cursor-pointer select-none transition-colors"
                >
                  <input
                    type="checkbox"
                    checked={filters.vaccinatedOnly}
                    onChange={(e) =>
                      onChangeFilters({ ...filters, vaccinatedOnly: e.target.checked })
                    }
                    className="w-[10px] h-[10px] sm:w-3.5 sm:h-3.5 lg:w-4 lg:h-4 accent-[#1A140D] shrink-0"
                  />
                  <span className="min-w-0 break-words">{isEn ? 'Vaccinated only' : 'محصّن بيطرياً فقط'}</span>
                </label>
              </div>
            </div>

            {/* Compact Mobile Footer Summary */}
            <div className="lg:hidden px-[6px] sm:px-3 py-[6px] sm:py-2.5 bg-[var(--color-cream)]/90 border-t border-[var(--color-border)] flex flex-col sm:flex-row items-stretch sm:items-center gap-1 sm:gap-2 shrink-0">
              <button
                type="button"
                data-preserve-size
                onClick={() => setMobileFiltersOpen(false)}
                className="rifad-hero-focus flex-1 h-[24px] sm:h-[34px] px-1.5 sm:px-3 rounded-[6px] sm:rounded-lg bg-[var(--color-green)] hover:bg-[var(--color-green-hover)] text-white text-[7.2px] min-[390px]:text-[7.6px] sm:text-xs font-bold cursor-pointer tabular-nums whitespace-nowrap truncate"
              >
                عرض ({totalCount})
              </button>
              {anyFilterOrSortActive && (
                <button
                  type="button"
                  data-preserve-size
                  onClick={handleClearAll}
                  className="rifad-hero-focus h-[22px] sm:h-[34px] px-1.5 sm:px-3 rounded-[6px] sm:rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] text-[7px] sm:text-xs font-semibold text-[var(--color-ink)] cursor-pointer whitespace-nowrap"
                >
                  مسح
                </button>
              )}
            </div>
          </div>
        </aside>

        {/* Main Results Column */}
        <div className="col-span-9 min-w-0 space-y-2 sm:space-y-5">
          {/* Removable Active Filter Chips */}
          {activeChips.length > 0 && (
            <div
              className="p-2 sm:p-3.5 rounded-xl bg-[var(--color-cream)]/60 border border-[var(--color-border)] flex flex-wrap items-center gap-1.5 sm:gap-2"
              aria-label="الفلاتر النشطة"
            >
              <span className="text-[10.5px] sm:text-xs font-semibold text-[var(--color-muted)] ml-1">
                الفلاتر النشطة:
              </span>
              {activeChips.map((chip) => (
                <button
                  key={chip.key}
                  type="button"
                  onClick={() => handleRemoveChip(chip.clearPatch)}
                  aria-label={`إزالة فلتر ${chip.label}`}
                  className="min-h-[28px] sm:min-h-[36px] px-2 sm:px-3 py-0.5 sm:py-1 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] hover:border-[var(--color-green-ink)] text-[10.5px] sm:text-xs font-semibold text-[var(--color-ink)] inline-flex items-center gap-1 sm:gap-1.5 transition-colors cursor-pointer"
                >
                  <span>{chip.label}</span>
                  <X size={12} className="text-[var(--color-muted)] sm:w-[13px] sm:h-[13px]" aria-hidden="true" />
                </button>
              ))}
              <button
                type="button"
                onClick={handleClearAll}
                className="min-h-[28px] sm:min-h-[36px] px-2 sm:px-2.5 text-[10.5px] sm:text-xs font-semibold text-[var(--color-green-ink)] hover:underline cursor-pointer"
              >
                مسح الكل
              </button>
            </div>
          )}

          {/* Error State */}
          {fetchError && (
            <div
              role="alert"
              className="bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <p className="text-sm font-medium text-red-800 dark:text-red-300">{fetchError}</p>
              <button
                type="button"
                onClick={() => setReloadNonce((n) => n + 1)}
                className="min-h-[44px] px-4 rounded-lg bg-[var(--color-green)] text-white text-xs font-semibold hover:bg-[var(--color-green-hover)] shrink-0 cursor-pointer"
              >
                إعادة المحاولة
              </button>
            </div>
          )}

          {/* Loading Skeleton (Initial Page Load) */}
          {loading && (
            <div
              className="[container-type:inline-size] grid grid-cols-2 lg:grid-cols-3 gap-[6px] sm:gap-3 lg:gap-4"
              aria-busy="true"
              aria-label="جاري تحميل الإعلانات"
            >
              {Array.from({ length: 8 }).map((_, idx) => (
                <div
                  key={idx}
                  className="bg-[var(--color-surface)] rounded-xl border border-[var(--color-border)] overflow-hidden animate-pulse"
                >
                  <div className="aspect-[16/10] bg-[var(--color-cream)]" />
                  <div className="p-3 space-y-2.5">
                    <div className="h-3 w-2/3 bg-[var(--color-cream)] rounded" />
                    <div className="h-5 w-5/6 bg-[var(--color-cream)] rounded" />
                    <div className="h-3.5 w-1/2 bg-[var(--color-cream)] rounded" />
                    <div className="pt-2 border-t border-[var(--color-border)]/60 flex items-center justify-between">
                      <div className="h-5 w-24 bg-[var(--color-cream)] rounded" />
                      <div className="h-4 w-16 bg-[var(--color-cream)] rounded" />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Empty Results State */}
          {!loading && !fetchError && displayedItems.length === 0 && (
            <div className="text-center py-9 px-4 sm:py-14 sm:px-6 bg-[var(--color-cream)]/60 border border-[var(--color-border)] rounded-2xl">
              <div className="w-12 h-12 rounded-xl bg-[var(--color-surface)] border border-[var(--color-border)] text-[var(--color-green-ink)] flex items-center justify-center mx-auto mb-4">
                <SearchX size={22} aria-hidden="true" />
              </div>
              <h2 className="font-display text-lg font-bold text-[var(--color-ink)]">
                لا توجد إعلانات مطابقة للخيارات المحددة
              </h2>
              <p className="mt-2 text-sm text-[var(--color-muted)] leading-relaxed max-w-lg mx-auto">
                {filters.q.trim()
                  ? `لم يتم العثور على نتائج تطابق «${filters.q.trim()}» مع الفلاتر الحالية. جرّب تقصير عبارة البحث أو إزالة بعض الشروط.`
                  : 'جرّب توسيع النطاق السعري أو الكمية، أو تغيير المنطقة والسلالة لعرض المزيد من الإعلانات المتاحة.'}
              </p>
              {anyFilterOrSortActive && (
                <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={handleClearAll}
                    className="min-h-[44px] px-5 py-2.5 rounded-lg bg-[var(--color-green)] text-white text-sm font-semibold hover:bg-[var(--color-green-hover)] inline-flex items-center gap-2 cursor-pointer"
                  >
                    <RotateCcw size={15} aria-hidden="true" />
                    <span>مسح جميع الفلاتر وعرض الإعلانات</span>
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Paginated Results Grid or List */}
          {!loading && displayedItems.length > 0 && (
            <>
              {viewMode === 'list' ? (
                <div className="space-y-3">
                  {displayedItems.map((listing) => {
                    const itemBreed = breeds.find((b) => b.id === listing.breedId);
                    const itemRegion = regions.find((r) => r.id === listing.regionId);
                    const itemSeller = sellers.find((s) => s.userId === listing.sellerId);
                    const isFav = favoriteIds.includes(listing.id);
                    const thumb = listing.images[0]?.url || itemBreed?.imageUrl;
                    const displayPrice =
                      listing.highestBid && listing.highestBid > 0
                        ? listing.highestBid
                        : listing.priceAmount;

                    return (
                      <article
                        key={listing.id}
                        onClick={() => onSelectListing(listing)}
                        className="group flex flex-row gap-2.5 sm:gap-4 rounded-xl sm:rounded-2xl border border-[var(--color-border)] bg-white dark:bg-[var(--color-surface)] p-2 sm:p-3.5 hover:border-[#C79A54] hover:shadow-md transition-all cursor-pointer"
                      >
                        <div className="relative w-24 shrink-0 aspect-[4/3] sm:aspect-[16/10] sm:w-56 rounded-lg sm:rounded-xl overflow-hidden bg-[var(--color-cream)] self-start sm:self-stretch">
                          <SafeImage
                            src={thumb}
                            alt={listing.title}
                            width={480}
                            height={300}
                            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                          />
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onToggleFavorite(listing.id);
                            }}
                            aria-pressed={isFav}
                            aria-label={isFav ? 'إزالة من المفضلة' : 'إضافة إلى المفضلة'}
                            className="absolute top-1 start-1 sm:top-2 sm:start-2 w-6 h-6 sm:w-8 sm:h-8 rounded-full bg-white/90 dark:bg-[#241A11]/90 flex items-center justify-center shadow-xs cursor-pointer"
                          >
                            <Heart
                              size={12}
                              className={`sm:w-[15px] sm:h-[15px] ${isFav ? 'fill-red-500 text-red-500' : 'text-[#6B6B6B] dark:text-[#C79A54]'}`}
                              aria-hidden="true"
                            />
                          </button>
                        </div>

                        <div className="flex-1 min-w-0 flex flex-col justify-between gap-1 sm:gap-2 py-0.5">
                          <div>
                            <div className="flex flex-wrap items-center justify-between gap-1 sm:gap-2">
                              <h3 className="font-display text-[12px] sm:text-base font-bold text-[var(--color-ink)] group-hover:text-[var(--color-green-ink)] transition-colors line-clamp-1">
                                {listing.title}
                              </h3>
                              <strong className="font-display text-[12.5px] sm:text-lg font-extrabold text-[#4A2A15] dark:text-[#E6C891] tabular-nums shrink-0">
                                {formatPriceSar(displayPrice)}
                              </strong>
                            </div>
                            <p className="mt-0.5 sm:mt-1 text-[10px] sm:text-xs text-[var(--color-muted)] line-clamp-2 leading-snug">
                              {listing.description}
                            </p>
                          </div>

                          <div className="flex flex-wrap items-center justify-between gap-1.5 sm:gap-2 pt-1.5 sm:pt-2 border-t border-[var(--color-border)]/70 text-[9.5px] sm:text-xs text-[var(--color-muted)]">
                            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 sm:gap-3 min-w-0">
                              <span className="inline-flex items-center gap-0.5 sm:gap-1 truncate">
                                <MapPin size={10} className="sm:w-[13px] sm:h-[13px] text-[#C79A54] shrink-0" aria-hidden="true" />
                                <span className="truncate">
                                  {itemRegion?.name ? `${listing.city}، ${itemRegion.name}` : listing.city}
                                </span>
                              </span>
                              {itemBreed && <span className="truncate">{itemBreed.name}</span>}
                              {itemSeller && <span className="hidden sm:inline">{itemSeller.displayName}</span>}
                            </div>
                            <span className="inline-flex items-center gap-0.5 sm:gap-1 tabular-nums shrink-0">
                              <Eye size={10} className="sm:w-[13px] sm:h-[13px]" aria-hidden="true" />
                              <span>{(listing.viewsCount ?? 0).toLocaleString('en-US')}</span>
                            </span>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              ) : (
                <div className="[container-type:inline-size] grid grid-cols-2 lg:grid-cols-3 gap-[6px] sm:gap-3 lg:gap-4">
                  {displayedItems.map((listing) => (
                    <ListingCard
                      key={listing.id}
                      listing={listing}
                      category={categories.find((c) => c.id === listing.categoryId)}
                      breed={breeds.find((b) => b.id === listing.breedId)}
                      subCategory={categories.find((c) => c.id === listing.subCategoryId)}
                      region={regions.find((r) => r.id === listing.regionId)}
                      seller={sellers.find((s) => s.userId === listing.sellerId)}
                      isFavorite={favoriteIds.includes(listing.id)}
                      isLiked={likedListingIds.includes(listing.id)}
                      onSelect={onSelectListing}
                      onSelectSeller={onSelectSeller}
                      onToggleFavorite={onToggleFavorite}
                      onToggleLike={onToggleLike}
                    />
                  ))}
                </div>
              )}

              {/* Server-Side Pagination Footer ("عرض المزيد") */}
              <div className="mt-4 pt-4 sm:mt-6 sm:pt-6 border-t border-[var(--color-border)] flex flex-col items-center gap-2 sm:gap-3 text-center">
                <p className="text-[11px] sm:text-xs text-[var(--color-muted)] tabular-nums">
                  تم عرض {displayedItems.length} من أصل {totalCount} إعلان
                </p>
                {totalCount > 0 && (
                  <div
                    className="w-40 sm:w-48 h-1 sm:h-1.5 rounded-full bg-[var(--color-cream)] overflow-hidden border border-[var(--color-border)]/70"
                    aria-hidden="true"
                  >
                    <div
                      className="h-full bg-[var(--color-green)] transition-all duration-300"
                      style={{ width: `${progressPercent}%` }}
                    />
                  </div>
                )}
                {hasMore && (
                  <button
                    type="button"
                    onClick={handleLoadMore}
                    disabled={loadingMore}
                    className="min-h-[34px] sm:min-h-[44px] px-5 sm:px-7 py-1.5 sm:py-2.5 rounded-lg bg-[var(--color-green)] hover:bg-[var(--color-green-hover)] disabled:opacity-60 text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer"
                  >
                    {loadingMore ? (
                      <>
                        <Loader2 size={14} className="animate-spin sm:w-4 sm:h-4" aria-hidden="true" />
                        <span>جاري تحميل المزيد...</span>
                      </>
                    ) : (
                      <span>عرض المزيد ({remainingCount} إعلان متبقٍ)</span>
                    )}
                  </button>
                )}
              </div>
            </>
          )}
        </div>
        </div>

        {/* Trusted RIFAD Platform Showcase Banner below the listings */}
        <div className="pt-4 sm:pt-6">
          <ListingsShowcaseBanner onAddListing={onAddListing} isEn={isEn} />
        </div>
      </div>
    </section>
  );
}
