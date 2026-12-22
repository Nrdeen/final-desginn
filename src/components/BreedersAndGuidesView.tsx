import { StyledSelect } from './StyledSelect';
import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  FileText,
  MapPin,
  Search,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react';
import type { FAQ, IndicativePrice, SellerProfile } from '../types/marketplace';
import type { PageView } from '../lib/router';
import { partitionSellersByVerification } from '../lib/marketplace-helpers';
import { trCityName, trSellerSpecialty } from '../lib/bilingual';
import { useI18n } from '../lib/i18n';
import { showcaseForSlot } from '../lib/cms/showcases';
import { PLATFORM_SHOWCASE_SELLER_ID } from '../lib/cms/types';
import { useCms } from '../lib/cms/context';
import { BreedersHeroBanner } from './BreedersHeroBanner';
import { BreedersIllustrativeProfileCard } from './BreedersIllustrativeProfileCard';
import { VerifiedSellerBadge } from './VerifiedSellerBadge';
import { BreedersVerifiedDealsSections } from './BreedersVerifiedDealsSections';
import { sellerRatingSortKey } from '../lib/seller-rating-display';
import { SellerRatingLine } from './SellerRatingLine';

interface BreedersAndGuidesViewProps {
  sellers: SellerProfile[];
  faqs?: FAQ[];
  indicativePrices?: IndicativePrice[];
  onOpenSeller: (sellerId: string) => void;
  onOpenPricing?: () => void;
  onGoHome?: () => void;
  onNavigate?: (page: PageView) => void;
  onFilterCategory?: (categoryId: string) => void;
  onOpenListing?: (listingId: string) => void;
}

type BreederVerificationFilter = 'all' | 'verified' | 'other';
type BreederSortMode = 'sales' | 'rating' | 'experience';

function sellerDisplayMetrics(seller: SellerProfile) {
  return {
    totalSales: Number.isFinite(Number(seller.totalSales)) ? Number(seller.totalSales) : 0,
    yearsExperience: Number.isFinite(Number(seller.yearsExperience)) ? Number(seller.yearsExperience) : 0,
    displayName: (seller.displayName || '').trim() || (seller.city ? String(seller.city) : '—'),
    city: (seller.city || '').trim(),
    specialty: (seller.specialty || '').trim(),
    bio: (seller.bio || '').trim(),
  };
}

export function BreedersAndGuidesView({
  sellers,
  faqs: _faqs,
  indicativePrices: _indicativePrices,
  onOpenSeller,
  onOpenPricing,
  onGoHome,
  onNavigate,
  onFilterCategory,
  onOpenListing,
}: BreedersAndGuidesViewProps) {
  const { lang, isEn } = useI18n();
  const { docs } = useCms();
  const profileShowcase = useMemo(
    () => showcaseForSlot(docs.showcases, 'breeders.illustrativeProfile'),
    [docs.showcases]
  );
  const directorySellers = useMemo(
    () => sellers.filter((s) => s.userId !== PLATFORM_SHOWCASE_SELLER_ID),
    [sellers]
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [verificationFilter, setVerificationFilter] =
    useState<BreederVerificationFilter>('all');
  const [selectedCity, setSelectedCity] = useState<string>('all');
  const [sortBy, setSortBy] = useState<BreederSortMode>('sales');

  const { verifiedSellers, otherSellers } = useMemo(
    () => partitionSellersByVerification(directorySellers),
    [directorySellers]
  );

  const cityOptions = useMemo(() => {
    const unique = new Set<string>();
    for (const s of directorySellers) {
      if (s.city?.trim()) unique.add(s.city.trim());
    }
    return Array.from(unique).sort((a, b) => a.localeCompare(b, 'ar'));
  }, [directorySellers]);

  const filterAndSort = (list: SellerProfile[]) => {
    const q = searchQuery.trim().toLowerCase();
    const filtered = list.filter((seller) => {
      const m = sellerDisplayMetrics(seller);
      if (selectedCity !== 'all' && m.city !== selectedCity) {
        return false;
      }
      if (!q) return true;
      return (
        m.displayName.toLowerCase().includes(q) ||
        m.city.toLowerCase().includes(q) ||
        m.specialty.toLowerCase().includes(q) ||
        m.bio.toLowerCase().includes(q)
      );
    });

    return [...filtered].sort((a, b) => {
      const am = sellerDisplayMetrics(a);
      const bm = sellerDisplayMetrics(b);
      if (sortBy === 'rating') {
        return (
          sellerRatingSortKey(b) - sellerRatingSortKey(a) ||
          bm.totalSales - am.totalSales
        );
      }
      if (sortBy === 'experience') {
        return bm.yearsExperience - am.yearsExperience || bm.totalSales - am.totalSales;
      }
      return (
        bm.totalSales - am.totalSales ||
        sellerRatingSortKey(b) - sellerRatingSortKey(a)
      );
    });
  };

  const filteredVerified = useMemo(
    () =>
      verificationFilter === 'other' ? [] : filterAndSort(verifiedSellers),
    [verifiedSellers, verificationFilter, searchQuery, selectedCity, sortBy]
  );

  const filteredOther = useMemo(
    () =>
      verificationFilter === 'verified' ? [] : filterAndSort(otherSellers),
    [otherSellers, verificationFilter, searchQuery, selectedCity, sortBy]
  );

  const profileMatchesSearch = useMemo(() => {
    if (!profileShowcase) return false;
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    const hay = [
      profileShowcase.title.ar,
      profileShowcase.title.en,
      profileShowcase.city.ar,
      profileShowcase.city.en,
      profileShowcase.breedLabel.ar,
      profileShowcase.breedLabel.en,
      profileShowcase.summary.ar,
      profileShowcase.summary.en,
    ]
      .join(' ')
      .toLowerCase();
    return hay.includes(q);
  }, [profileShowcase, searchQuery]);

  const showIllustrativeProfile =
    profileShowcase &&
    profileMatchesSearch &&
    verificationFilter !== 'verified' &&
    (selectedCity === 'all' ||
      profileShowcase.city.ar === selectedCity ||
      profileShowcase.city.en === selectedCity);

  const directoryCardCount =
    filteredVerified.length + filteredOther.length + (showIllustrativeProfile ? 1 : 0);
  const totalMatchingCount = directoryCardCount;
  const directoryGridClass =
    directoryCardCount <= 1
      ? 'grid grid-cols-1 gap-3 sm:gap-5 w-full max-w-[190px] sm:max-w-[340px] lg:max-w-[360px] min-w-0'
      : 'grid grid-cols-3 gap-[6px] sm:gap-3.5 lg:gap-4 w-full min-w-0 items-stretch';
  const hasActiveFilters =
    searchQuery.trim() !== '' ||
    verificationFilter !== 'all' ||
    selectedCity !== 'all' ||
    sortBy !== 'sales';

  const DirArrow = isEn ? ArrowRight : ArrowLeft;

  const renderSellerCard = (seller: SellerProfile, verified: boolean) => {
    const m = sellerDisplayMetrics(seller);
    const monogram = m.displayName.charAt(0) || 'م';

    return (
      <article
        key={seller.userId}
        className="rifad-card-hover group bg-white dark:bg-[var(--color-surface)] text-[var(--color-ink)] rounded-[8px] sm:rounded-[12px] p-[7px] min-[390px]:p-[8px] sm:p-4 lg:p-5 border border-[#D8CDBB] dark:border-white/15 shadow-[0_4px_16px_-10px_rgba(61,46,32,0.12)] dark:shadow-[0_6px_20px_-12px_rgba(0,0,0,0.42)] flex flex-col justify-between gap-[6px] sm:gap-3.5 lg:gap-4 min-w-0"
      >
        <div className="min-w-0">
          <div className="flex items-start gap-[5px] sm:gap-3 min-w-0">
            <div
              data-preserve-size
              aria-hidden="true"
              className={`w-[21px] h-[21px] min-[390px]:w-[23px] min-[390px]:h-[23px] sm:w-[40px] sm:h-[40px] lg:w-[44px] lg:h-[44px] rounded-[5px] sm:rounded-[10px] font-display text-[8.5px] min-[390px]:text-[9.5px] sm:text-[15px] lg:text-[16px] font-extrabold flex items-center justify-center shrink-0 ${
                verified
                  ? 'bg-gradient-to-br from-[#3D2E20] to-[#5F4527] text-[#F3E8D3] ring-1 ring-[var(--color-gold)]/45'
                  : 'bg-[#EEE8DC] dark:bg-[var(--color-surface-warm)] text-[#2A1B10] dark:text-[#F4EBDD] border border-[#D8CDBB] dark:border-white/15'
              }`}
            >
              {monogram}
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-[3px] sm:gap-1.5 min-w-0">
                <h3
                  data-preserve-size
                  className="font-display text-[7.6px] min-[390px]:text-[8.2px] sm:text-[14px] lg:text-[15.5px] font-extrabold text-[#1A140D] dark:text-[#F4EBDD] leading-[1.28] line-clamp-2 sm:line-clamp-1"
                >
                  {m.displayName}
                </h3>
                {verified ? (
                  <span className="hidden sm:inline-flex">
                    <VerifiedSellerBadge variant="badge" />
                  </span>
                ) : (
                  <span
                    data-preserve-size
                    className="hidden sm:inline text-[10.5px] font-semibold text-[#4F4336] dark:text-[#E4D1AB]/75"
                  >
                    ·{' '}
                    {seller.verificationStatus === 'Pending'
                      ? isEn
                        ? 'Verification in review'
                        : 'قيد مراجعة التوثيق'
                      : isEn
                        ? 'Market seller'
                        : 'حساب بائع'}
                  </span>
                )}
              </div>

              <div
                data-preserve-size
                className="mt-[1.5px] sm:mt-1 flex flex-wrap items-center gap-x-[4px] sm:gap-x-1.5 gap-y-0.5 text-[6.5px] min-[390px]:text-[7px] sm:text-[11.5px] min-w-0"
              >
                <span className="hidden sm:inline-flex">
                  <SellerRatingLine seller={seller} isEn={isEn} />
                </span>
                <span className="text-[#4F4336] dark:text-[#E4D1AB]/80 font-medium inline-flex items-center gap-[2px] sm:gap-1 truncate">
                  <span className="hidden sm:inline" aria-hidden="true">·</span>
                  <MapPin className="w-[7.5px] h-[7.5px] sm:w-[12px] sm:h-[12px] text-[#B8893E] dark:text-[#C79A54] shrink-0" aria-hidden="true" />
                  <span className="truncate">{trCityName(m.city, lang)}</span>
                </span>
              </div>
            </div>
          </div>

          <div className="mt-[5px] sm:mt-3 pt-[4px] sm:pt-2.5 border-t border-[#D8CDBB]/70 dark:border-white/10 space-y-[2px] sm:space-y-1.5 min-w-0">
            <p
              data-preserve-size
              className="text-[6.5px] min-[390px]:text-[7px] sm:text-[11.5px] lg:text-[12px] font-bold text-[#4E3B29] dark:text-[#C79A54] leading-[1.3] line-clamp-1"
            >
              {isEn ? 'Specialty: ' : 'التخصص: '}
              <span className="text-[#1A140D] dark:text-[#F4EBDD] font-semibold">
                {trSellerSpecialty(m.specialty, lang)}
              </span>
            </p>
            <p
              data-preserve-size
              className="text-[6.2px] min-[390px]:text-[6.6px] sm:text-[11.5px] lg:text-[12.5px] text-[#4F4336] dark:text-[#E4D1AB]/80 leading-[1.35] sm:leading-[1.55] line-clamp-2"
            >
              {m.bio || (isEn ? 'No ranch bio yet.' : 'لم يُضف وصف للمراح بعد.')}
            </p>
          </div>
        </div>

        <div className="pt-[4px] sm:pt-2.5 border-t border-[#D8CDBB]/80 dark:border-white/10 flex flex-row items-center justify-between gap-[3px] sm:gap-2.5 font-semibold min-w-0">
          <div
            data-preserve-size
            className="flex items-center gap-[3px] sm:gap-2 flex-nowrap min-w-0 overflow-hidden text-[6.2px] min-[390px]:text-[6.6px] sm:text-[11.5px]"
          >
            <span className="inline-flex items-center gap-[1.5px] sm:gap-1 text-[#1A140D] dark:text-[#F4EBDD] tabular-nums whitespace-nowrap">
              <FileText className="w-[7.5px] h-[7.5px] sm:w-[13px] sm:h-[13px] text-[#4E3B29] dark:text-[#C79A54] shrink-0" aria-hidden="true" />
              <span className="sm:hidden">{m.totalSales}</span>
              <span className="hidden sm:inline">{isEn ? `${m.totalSales} sales` : `${m.totalSales} بيعة`}</span>
            </span>

            <span className="w-px h-[8px] sm:h-[12px] bg-[#D8CDBB] dark:bg-white/20 shrink-0" aria-hidden="true" />

            <span className="inline-flex items-center gap-[1.5px] sm:gap-1 text-[#1A140D] dark:text-[#F4EBDD] tabular-nums truncate">
              <Users className="w-[7.5px] h-[7.5px] sm:w-[13px] sm:h-[13px] text-[#4E3B29] dark:text-[#C79A54] shrink-0" aria-hidden="true" />
              <span className="truncate">
                {isEn
                  ? `${m.yearsExperience}y`
                  : `${m.yearsExperience} س`}
              </span>
            </span>
          </div>

          <button
            type="button"
            data-preserve-size
            onClick={() => onOpenSeller(seller.userId)}
            className="rifad-hero-focus inline-flex items-center justify-center gap-[2px] sm:gap-1.5 h-[19px] min-[390px]:h-[21px] sm:h-[32px] lg:h-[34px] px-[5px] sm:px-3 rounded-[5px] sm:rounded-[8px] border border-[#D8CDBB] dark:border-white/20 bg-[#EEE8DC] dark:bg-white/[0.08] group-hover:bg-[#4E3B29] group-hover:text-white group-hover:border-[#4E3B29] dark:group-hover:bg-[#C79A54] dark:group-hover:text-[#1A140D] text-[#4E3B29] dark:text-[#F4EBDD] text-[6.3px] min-[390px]:text-[6.8px] sm:text-[11.5px] lg:text-[12px] font-bold leading-none transition-colors shrink-0 cursor-pointer whitespace-nowrap"
          >
            <span>{isEn ? 'View' : 'عرض المراح'}</span>
            <DirArrow className="w-[7.5px] h-[7.5px] sm:w-[13px] sm:h-[13px] shrink-0" aria-hidden="true" />
          </button>
        </div>
      </article>
    );
  };

  const handleExploreBreedersScroll = () => {
    if (typeof document === 'undefined') return;
    document.getElementById('breeders-directory-controls')?.scrollIntoView({
      behavior: 'smooth',
      block: 'start',
    });
  };

  return (
    <section
      aria-labelledby="breeders-directory-heading"
      className="min-h-screen bg-[var(--color-canvas)] transition-colors"
    >
      <BreedersHeroBanner
        headingId="breeders-directory-heading"
        onExploreBreeders={handleExploreBreedersScroll}
        onOpenPricing={onOpenPricing}
        isEn={isEn}
      />

      <div className="[container-type:inline-size] max-w-7xl mx-auto px-2 sm:px-6 lg:px-8 py-3 sm:py-5 lg:py-6 space-y-4 sm:space-y-6 lg:space-y-8">
        {/* Clean Nasl-Style Search & Filter Bar — single horizontal row matching desktop */}
        <div
          id="breeders-directory-controls"
          className="scroll-mt-24 bg-white dark:bg-[var(--color-surface)] rounded-[clamp(8px,1.4cqi,16px)] border border-[var(--color-border)] p-[clamp(6px,1.6cqi,20px)] shadow-[0_2px_12px_rgba(26,20,13,0.03)] space-y-[clamp(5px,1cqi,12px)]"
        >
          <div className="flex flex-row items-center gap-[clamp(4px,1cqi,12px)]">
            {/* Search Input */}
            <div className="relative flex-1 min-w-0">
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute start-[clamp(6px,1.1cqi,14px)] top-1/2 -translate-y-1/2 text-[var(--color-muted)] w-[clamp(10px,1.3cqi,16px)] h-[clamp(10px,1.3cqi,16px)]"
              />
              <input
                type="search"
                data-preserve-size
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={
                  isEn
                    ? 'Search breeder, ranch name, city, or specialty...'
                    : 'ابحث باسم المربي، المراح، المدينة، أو التخصص...'
                }
                aria-label={isEn ? 'Search breeders' : 'البحث في دليل المربين'}
                className="w-full h-[clamp(24px,3.6cqi,44px)] ps-[clamp(20px,3.2cqi,40px)] pe-[clamp(18px,2.8cqi,36px)] rounded-[clamp(5px,1cqi,12px)] border border-[var(--color-border)] bg-[#F7F6F3] dark:bg-[var(--color-canvas)] text-[clamp(8.5px,1.15cqi,14px)] text-[var(--color-ink)] placeholder:text-[var(--color-muted)]/75 focus:outline-none focus:border-[var(--color-gold)] transition-colors"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label={isEn ? 'Clear search' : 'مسح البحث'}
                  className="absolute end-[clamp(4px,0.8cqi,10px)] top-1/2 -translate-y-1/2 w-[clamp(16px,2cqi,24px)] h-[clamp(16px,2cqi,24px)] rounded-md flex items-center justify-center text-[var(--color-muted)] hover:text-[var(--color-ink)] cursor-pointer"
                >
                  <X className="w-[clamp(9px,1.1cqi,13px)] h-[clamp(9px,1.1cqi,13px)]" aria-hidden="true" />
                </button>
              )}
            </div>

            {/* City & Sort Dropdowns */}
            <div className="flex flex-nowrap items-center gap-[clamp(4px,0.8cqi,10px)] shrink-0">
              <StyledSelect
                data-preserve-size
                value={selectedCity}
                onChange={(e) => setSelectedCity(e.target.value)}
                aria-label={isEn ? 'Filter by city' : 'تصفية حسب المدينة'}
                className="h-[clamp(24px,3.6cqi,44px)] min-w-0 max-w-[clamp(76px,17cqi,165px)] px-[clamp(4px,0.9cqi,14px)] rounded-[clamp(5px,1cqi,12px)] border border-[var(--color-border)] bg-[#F7F6F3] dark:bg-[var(--color-canvas)] text-[clamp(7.5px,1.1cqi,14px)] font-semibold text-[var(--color-ink)] focus:outline-none focus:border-[var(--color-gold)] cursor-pointer"
              >
                <option value="all">{isEn ? 'All Cities' : 'جميع المدن'}</option>
                {cityOptions.map((city) => (
                  <option key={city} value={city}>
                    {trCityName(city, lang)}
                  </option>
                ))}
              </StyledSelect>

              <StyledSelect
                data-preserve-size
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as BreederSortMode)}
                aria-label={isEn ? 'Sort breeders' : 'ترتيب المربين'}
                className="h-[clamp(24px,3.6cqi,44px)] min-w-0 max-w-[clamp(80px,17.5cqi,170px)] px-[clamp(4px,0.9cqi,14px)] rounded-[clamp(5px,1cqi,12px)] border border-[var(--color-border)] bg-[#F7F6F3] dark:bg-[var(--color-canvas)] text-[clamp(7.5px,1.1cqi,14px)] font-semibold text-[var(--color-ink)] focus:outline-none focus:border-[var(--color-gold)] cursor-pointer"
              >
                <option value="sales">{isEn ? 'Most Sales' : 'الأكثر مبيعاً'}</option>
                <option value="rating">{isEn ? 'Highest Rated' : 'الأعلى تقييماً'}</option>
                <option value="experience">{isEn ? 'Most Experienced' : 'الأكثر خبرة'}</option>
              </StyledSelect>
            </div>
          </div>

          {/* Segmented Verification Filter Tabs + Count */}
          <div className="flex items-center justify-between gap-2 pt-[clamp(4px,0.8cqi,10px)] border-t border-[var(--color-border)]/70">
            <div
              role="tablist"
              aria-label={isEn ? 'Filter breeders by verification' : 'تصنيف المربين'}
              className="flex flex-nowrap items-center gap-[clamp(2px,0.4cqi,4px)] p-[clamp(2px,0.4cqi,4px)] rounded-[clamp(5px,1cqi,12px)] bg-[#F7F6F3] dark:bg-[var(--color-canvas)] min-w-0 overflow-x-auto no-scrollbar"
            >
              {(
                [
                  {
                    id: 'all',
                    label: isEn
                      ? `All (${directorySellers.length + (profileShowcase ? 1 : 0)})`
                      : `الكل (${directorySellers.length + (profileShowcase ? 1 : 0)})`,
                  },
                  {
                    id: 'verified',
                    label: isEn
                      ? `Verified (${verifiedSellers.length})`
                      : `الموثقون (${verifiedSellers.length})`,
                  },
                  ...(otherSellers.length > 0
                    ? [
                        {
                          id: 'other' as const,
                          label: isEn
                            ? `Other Sellers (${otherSellers.length})`
                            : `بائعو السوق (${otherSellers.length})`,
                        },
                      ]
                    : []),
                ] as Array<{ id: BreederVerificationFilter; label: string }>
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  data-preserve-size
                  role="tab"
                  aria-selected={verificationFilter === tab.id}
                  onClick={() => setVerificationFilter(tab.id)}
                  className={`rifad-hero-focus h-[clamp(20px,2.8cqi,36px)] px-[clamp(6px,1.2cqi,14px)] rounded-[clamp(4px,0.7cqi,8px)] text-[clamp(7.5px,1cqi,12px)] font-bold whitespace-nowrap text-center transition-colors cursor-pointer tabular-nums ${
                    verificationFilter === tab.id
                      ? 'bg-white dark:bg-[var(--color-surface)] text-[var(--color-ink)] shadow-xs border border-[var(--color-border)]/60'
                      : 'text-[var(--color-muted)] hover:text-[var(--color-ink)]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div
              data-preserve-size
              className="flex items-center gap-x-[clamp(4px,0.8cqi,8px)] text-[clamp(7.5px,1cqi,12px)] text-[var(--color-muted)] shrink-0"
            >
              <span className="tabular-nums font-semibold whitespace-nowrap">
                {isEn
                  ? `${totalMatchingCount} breeders`
                  : `${totalMatchingCount.toLocaleString('en-US')} مربي`}
              </span>
              {hasActiveFilters && (
                <button
                  type="button"
                  data-preserve-size
                  onClick={() => {
                    setSearchQuery('');
                    setVerificationFilter('all');
                    setSelectedCity('all');
                    setSortBy('sales');
                  }}
                  className="font-bold text-[var(--color-green-ink)] hover:underline cursor-pointer whitespace-nowrap"
                >
                  {isEn ? 'Reset' : 'ضبط'}
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Empty State if nothing matches */}
        {totalMatchingCount === 0 && !showIllustrativeProfile ? (
          <div className="bg-white dark:bg-[var(--color-surface)] rounded-2xl border border-[var(--color-border)] p-10 text-center space-y-3 shadow-[0_2px_12px_rgba(26,20,13,0.03)]">
            <ShieldCheck
              size={28}
              className="mx-auto text-[var(--color-gold)]"
              aria-hidden="true"
            />
            <h2 data-preserve-size className="font-display text-base sm:text-lg font-extrabold text-[var(--color-ink)]">
              {isEn
                ? 'No breeders match your current filter'
                : 'لا توجد نتائج مطابقة للبحث الحالي'}
            </h2>
            <p data-preserve-size className="text-xs sm:text-sm text-[var(--color-muted)] max-w-md mx-auto">
              {isEn
                ? 'Try clearing the city or search filter to see all registered Saudi breeders.'
                : 'جرّب تغيير اسم المدينة أو مسح كلمات البحث لعرض جميع المربين المعتمدين.'}
            </p>
            <button
              type="button"
              data-preserve-size
              onClick={() => {
                setSearchQuery('');
                setVerificationFilter('all');
                setSelectedCity('all');
                setSortBy('sales');
              }}
              className="h-9 sm:h-10 px-5 rounded-xl bg-[var(--color-green)] hover:bg-[var(--color-green-hover)] text-white text-xs font-bold cursor-pointer transition-colors"
            >
              {isEn ? 'Show All Breeders' : 'عرض جميع المربين'}
            </button>
          </div>
        ) : (
          <div className="space-y-4 sm:space-y-7 lg:space-y-8 w-full min-w-0">
            {showIllustrativeProfile && (
              <div>
                <div className="pb-1.5 sm:pb-3 border-b border-[#D8CDBB]/80 dark:border-white/10">
                  <h2
                    data-preserve-size
                    className="font-display text-[11px] min-[390px]:text-[12px] sm:text-[18px] lg:text-[21px] font-extrabold text-[#1A140D] dark:text-[#F4EBDD] leading-snug"
                  >
                    {isEn ? 'Sample ranch profile' : 'نموذج لملف مراح'}
                  </h2>
                  <p
                    data-preserve-size
                    className="mt-0.5 text-[7.5px] min-[390px]:text-[8px] sm:text-[12.5px] lg:text-[13.5px] text-[#4F4336] dark:text-[#E4D1AB]/80 max-w-2xl leading-snug"
                  >
                    {isEn
                      ? 'Layout preview only — not a verified account or sales record.'
                      : 'معاينة للتصميم فقط — ليس حساباً موثقاً أو سجلاً مبيعات.'}
                  </p>
                </div>
                <div className="mt-2 sm:mt-4 w-full max-w-[180px] sm:max-w-[300px] lg:max-w-[320px]">
                  <BreedersIllustrativeProfileCard item={profileShowcase} />
                </div>
              </div>
            )}

            {/* Verified Breeders Grid */}
            {filteredVerified.length > 0 && (
              <div>
                <div className="pb-1.5 sm:pb-3 border-b border-[#D8CDBB]/80 dark:border-white/10 flex flex-row items-end justify-between gap-2">
                  <div>
                    <div
                      data-preserve-size
                      className="inline-flex items-center gap-1 sm:gap-1.5 text-[7.5px] min-[390px]:text-[8px] sm:text-[11.5px] font-bold text-[#4E3B29] dark:text-[#C79A54] mb-0.5"
                    >
                      <Award className="w-[9.5px] h-[9.5px] sm:w-[13px] sm:h-[13px] text-[#B8893E] dark:text-[#C79A54] shrink-0" aria-hidden="true" />
                      <span>{isEn ? 'Verified Ranches' : 'مراحات معتمدة'}</span>
                    </div>
                    <h2
                      data-preserve-size
                      className="font-display text-[11px] min-[390px]:text-[12px] sm:text-[18px] lg:text-[21px] font-extrabold text-[#1A140D] dark:text-[#F4EBDD] leading-snug"
                    >
                      {isEn
                        ? 'Verified Ranches & Breeders'
                        : 'المراحات والمربون الموثقون'}
                    </h2>
                    <p
                      data-preserve-size
                      className="mt-0.5 text-[7.5px] min-[390px]:text-[8px] sm:text-[12.5px] lg:text-[13.5px] text-[#4F4336] dark:text-[#E4D1AB]/80 leading-snug"
                    >
                      {isEn
                        ? 'Browse vetted breeder profiles, active herd listings, and buyer feedback.'
                        : 'تصفح ملفات المربين المعتمدين واطلع على إعلاناتهم النشطة وتقييمات العملاء.'}
                    </p>
                  </div>
                </div>

                <div className={`mt-2 sm:mt-4 ${directoryGridClass}`}>
                  {filteredVerified.map((seller) => renderSellerCard(seller, true))}
                </div>
              </div>
            )}

            {/* Other Registered Market Sellers */}
            {filteredOther.length > 0 && (
              <div
                className={
                  filteredVerified.length > 0
                    ? 'pt-3 sm:pt-6 border-t border-[#D8CDBB]/80 dark:border-white/10'
                    : ''
                }
              >
                <div className="mb-2 sm:mb-4">
                  <h2
                    data-preserve-size
                    className="font-display text-[11px] min-[390px]:text-[12px] sm:text-[18px] lg:text-[21px] font-bold text-[#1A140D] dark:text-[#F4EBDD] leading-snug"
                  >
                    {isEn
                      ? 'Other Registered Market Sellers'
                      : 'مربون وبائعون آخرون في السوق'}
                  </h2>
                  <p
                    data-preserve-size
                    className="mt-0.5 text-[7.5px] min-[390px]:text-[8px] sm:text-[12.5px] lg:text-[13.5px] text-[#4F4336] dark:text-[#E4D1AB]/80 leading-snug"
                  >
                    {isEn
                      ? 'Registered ranch accounts whose verification review has not been completed yet.'
                      : 'حسابات مراحات وبائعين مسجلة في المنصة لم تُستكمل إجراءات توثيقها المعتمدة بعد.'}
                  </p>
                </div>
                <div className={directoryGridClass}>
                  {filteredOther.map((seller) => renderSellerCard(seller, false))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Munaqiya-Inspired Verified Deals & Breeder Trust Sections */}
        <BreedersVerifiedDealsSections
          sellers={sellers}
          onOpenSeller={onOpenSeller}
          onOpenListing={onOpenListing}
          onNavigate={onNavigate}
          onFilterCategory={onFilterCategory}
        />
      </div>
    </section>
  );
}
