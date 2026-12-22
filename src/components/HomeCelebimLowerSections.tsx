import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Check,
  MapPin,
  Plus,
  Search,
  Zap,
} from 'lucide-react';
import type { CommissionSettings } from '../lib/commission';
import { formatPriceSar } from '../lib/format';
import { trRegionName } from '../lib/bilingual';
import { useI18n } from '../lib/i18n';
import { useSiteCustomization } from '../lib/site-customization-context';
import type { PageView } from '../lib/router';
import type { Listing, Region } from '../types/marketplace';
import { SafeImage } from './SafeImage';
import { useCmsOverride, useHomeSection } from './cms/CmsPublic';

interface HomeCelebimLowerSectionsProps {
  publishedListings: Listing[];
  regions: Region[];
  commissionSettings?: CommissionSettings | null;
  onOpenListing: (listingId: string) => void;
  onNavigate: (page: PageView) => void;
}

export type HomeCelebimSectionKey =
  | 'activityTicker'
  | 'howItWorks'
  | 'priceIndex'
  | 'boostSpotlight'
  | 'dualAction'
  | 'packages'
  | 'faq';

/** One approved lower homepage section; order and visibility come from the published CMS. */
export function HomeCelebimSection({
  section,
  publishedListings,
  regions,
  commissionSettings,
  onOpenListing,
  onNavigate,
}: HomeCelebimLowerSectionsProps & { section: HomeCelebimSectionKey }) {
  switch (section) {
    case 'activityTicker':
      return (
        <HomeCelebimActivityTicker
          publishedListings={publishedListings}
          regions={regions}
          onOpenListing={onOpenListing}
        />
      );
    case 'howItWorks':
      return <HomeCelebimHowItWorks />;
    case 'priceIndex':
      return <HomeMarketPriceIndex onNavigate={onNavigate} />;
    case 'boostSpotlight':
      return (
        <HomeCelebimBoostSpotlight
          publishedListings={publishedListings}
          regions={regions}
          commissionSettings={commissionSettings}
          onNavigate={onNavigate}
        />
      );
    case 'dualAction':
      return <HomeCelebimDualAction onNavigate={onNavigate} listingCount={publishedListings.length} />;
    case 'packages':
      return <HomeCommissionTransparency commissionSettings={commissionSettings} onNavigate={onNavigate} />;
    case 'faq':
      return <HomeCelebimFaq onNavigate={onNavigate} />;
    default:
      return null;
  }
}

/* =========================================================================
   SECTION 1 (Celebim Section 0): Live Activity Ticker (Son İşlemler)
   ========================================================================= */
function HomeCelebimActivityTicker({
  publishedListings,
  regions,
  onOpenListing,
}: {
  publishedListings: Listing[];
  regions: Region[];
  onOpenListing: (listingId: string) => void;
}) {
  const { dir, lang, isEn } = useI18n();
  const override = useCmsOverride();
  const cmsSection = useHomeSection('activityTicker');
  const tickerLimit = cmsSection?.limit || 12;
  const regionMap = useMemo(() => new Map(regions.map((r) => [r.id, r.name])), [regions]);

  const tickerItems = useMemo(() => {
    const base = publishedListings.slice(0, tickerLimit).map((listing, idx) => ({
      id: listing.id,
      num: String(idx + 1).padStart(2, '0'),
      region: trRegionName(regionMap.get(listing.regionId) || 'السعودية', lang),
      title: listing.title,
    }));
    if (base.length === 0) return [];
    const filled = [...base];
    while (filled.length < 8) {
      filled.push(...base);
    }
    return filled;
  }, [publishedListings, regionMap, lang, tickerLimit]);

  if (tickerItems.length === 0) return null;

  return (
    <section
      className="w-full border-y border-[#E8DEC9] bg-[#FAF5EA] bg-gradient-to-l from-[#FAF5EA] via-[#F4EBDA] to-[#FAF5EA] dark:border-[#3A2B1D] dark:bg-gradient-to-l dark:from-[#241B13] dark:via-[#2B2118] dark:to-[#241B13] transition-colors"
      aria-label={isEn ? 'Latest activity: newly published listings' : 'أحدث العمليات: الإعلانات المضافة حديثاً'}
    >
      <div className="mx-auto flex w-full max-w-[1280px] items-center overflow-hidden px-3 py-2 sm:px-6 sm:py-3.5 lg:px-8">
        <div className="relative z-10 flex shrink-0 flex-col justify-center border-e border-[#E4D5B7] dark:border-[#3A2B1D] bg-transparent py-0.5 pe-3 sm:pe-6">
          <p className="text-[9px] sm:text-[10px] font-bold tracking-[0.12em] text-[var(--color-green-ink)]">
            {override(cmsSection?.eyebrow, isEn ? 'NEW LISTINGS' : 'إعلانات حديثة')}
          </p>
          <p className="mt-0.5 whitespace-nowrap text-[13px] font-black tracking-tight text-[var(--color-ink)] sm:text-[17px]">
            {override(cmsSection?.title, isEn ? 'Latest Activity' : 'أحدث العمليات')}
          </p>
        </div>

        <div
          className={`min-w-0 flex-1 overflow-hidden ${
            dir === 'rtl'
              ? '[mask-image:linear-gradient(to_left,black_95%,transparent)]'
              : '[mask-image:linear-gradient(to_right,black_95%,transparent)]'
          }`}
        >
          <div className="souq-activity-track flex w-max items-center">
            <div className="flex shrink-0 items-center">
              {tickerItems.map((item, idx) => (
                <button
                  key={`${item.id}-${idx}`}
                  type="button"
                  onClick={() => onOpenListing(item.id)}
                  className="group/item inline-flex max-w-[260px] sm:max-w-[360px] shrink-0 items-center gap-2 sm:gap-3 border-e border-[#E4D5B7]/85 dark:border-[#3A2B1D] px-3 py-1 sm:px-5 sm:py-2 text-[11.5px] sm:text-[13px] text-[var(--color-ink)] hover:bg-white/60 dark:hover:bg-[#3A2B1D]/45 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--color-green)] cursor-pointer transition-colors"
                >
                  <span
                    className="shrink-0 font-mono text-[10px] sm:text-[11px] font-bold text-[var(--color-gold-hover)] dark:text-[var(--color-gold)]"
                    aria-hidden="true"
                  >
                    {item.num}
                  </span>
                  <span className="shrink-0 text-[10px] sm:text-[11px] font-bold tracking-wide text-[var(--color-muted)]">
                    {item.region}
                  </span>
                  <span className="max-w-[140px] sm:max-w-[190px] truncate font-semibold group-hover/item:underline group-hover/item:decoration-[var(--color-green)] group-hover/item:underline-offset-4">
                    {item.title}
                  </span>
                </button>
              ))}
            </div>

            <div className="souq-activity-copy flex shrink-0 items-center" aria-hidden="true">
              {tickerItems.map((item, idx) => (
                <button
                  key={`copy-${item.id}-${idx}`}
                  type="button"
                  tabIndex={-1}
                  onClick={() => onOpenListing(item.id)}
                  className="group/item inline-flex max-w-[260px] sm:max-w-[360px] shrink-0 items-center gap-2 sm:gap-3 border-e border-[#E4D5B7]/85 dark:border-[#3A2B1D] px-3 py-1 sm:px-5 sm:py-2 text-[11.5px] sm:text-[13px] text-[var(--color-ink)] hover:bg-white/60 dark:hover:bg-[#3A2B1D]/45 cursor-pointer transition-colors"
                >
                  <span className="shrink-0 font-mono text-[10px] sm:text-[11px] font-bold text-[var(--color-gold-hover)] dark:text-[var(--color-gold)]">
                    {item.num}
                  </span>
                  <span className="shrink-0 text-[10px] sm:text-[11px] font-bold tracking-wide text-[var(--color-muted)]">
                    {item.region}
                  </span>
                  <span className="max-w-[140px] sm:max-w-[190px] truncate font-semibold group-hover/item:underline group-hover/item:decoration-[var(--color-green)] group-hover/item:underline-offset-4">
                    {item.title}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* =========================================================================
   SECTION 2 (Celebim Section 1): How It Works (Nasıl Çalışır)
   ========================================================================= */
function HomeCelebimHowItWorks() {
  const { dir, isEn } = useI18n();
  const override = useCmsOverride();
  const cmsSection = useHomeSection('howItWorks');
  const sectionRef = useRef<HTMLElement | null>(null);
  const [visible, setVisible] = useState(true);
  const [selectedStep, setSelectedStep] = useState<number | null>(null);

  useEffect(() => {
    if (
      typeof window === 'undefined' ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
      !('IntersectionObserver' in window)
    ) {
      setVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.08 }
    );

    if (sectionRef.current) observer.observe(sectionRef.current);
    return () => observer.disconnect();
  }, []);

  const steps = useMemo(
    () =>
      isEn
        ? [
            {
              title: 'Create Account',
              description: 'Create your free personal or ranch breeder account in under a minute.',
              tag: 'FREE',
            },
            {
              title: 'Browse or List',
              description: 'Filter listings by breed, category, and region or publish your own.',
              tag: 'EASY',
            },
            {
              title: 'Direct Contact',
              description: 'Reach the seller directly using phone, WhatsApp, or platform messages.',
              tag: 'FAST',
            },
            {
              title: 'Close the Deal',
              description: 'Inspect the livestock and finalize agreement, payment, and transport directly.',
              tag: 'TRUSTED',
            },
          ]
        : [
            {
              title: 'سجّل حسابك',
              description: 'أنشئ حسابك الشخصي أو حساب المراح مجاناً خلال دقيقة واحدة.',
              tag: 'مجاناً',
            },
            {
              title: 'تصفح أو أضف إعلانك',
              description: 'استعرض الإعلانات حسب السلالة والمنطقة أو اعرض حلالك للبيع بوضوح.',
              tag: 'بسهولة',
            },
            {
              title: 'تواصل مباشرة',
              description: 'تواصل مع البائع عبر الواتساب أو الاتصال أو رسائل المنصة مباشرة.',
              tag: 'بسرعة',
            },
            {
              title: 'أتمم الاتفاق',
              description: 'عاين الحلال وتحقق من المواصفات؛ الاتفاق والدفع والتسليم يتم بين الطرفين.',
              tag: 'بموثوقية',
            },
          ],
    [isEn]
  );

  return (
    <section
      ref={sectionRef}
      className="bg-[var(--color-canvas)] py-4 sm:py-12 transition-colors"
      aria-labelledby="celebim-how-it-works-heading"
    >
      <div className="mx-auto max-w-[1280px] px-3 sm:px-6 lg:px-8">
        <div className="mx-auto mb-3.5 max-w-[900px] text-center sm:mb-10 sm:ms-0 sm:text-start">
          <span className="text-[9.5px] sm:text-[11px] font-extrabold tracking-[0.14em] text-[var(--color-gold-hover)] dark:text-[var(--color-gold)]">
            {override(cmsSection?.eyebrow, isEn ? 'HOW IT WORKS' : 'كيف يعمل السوق')}
          </span>
          <h2
            id="celebim-how-it-works-heading"
            className="mt-1 font-display text-[15px] font-black leading-[1.28] tracking-tight text-[var(--color-ink)] sm:mt-3 sm:text-[40px] sm:leading-[1.2]"
          >
            {override(
              cmsSection?.title,
              isEn
                ? 'RIFAD connects buyers and sellers directly; sales and payment decisions stay between you.'
                : 'رِفاد يجمع البائع والمشتري مباشرة؛ وقرارات البيع والدفع بين الطرفين.'
            )}
          </h2>
        </div>

        <div className="relative">
          <span
            className="absolute left-[12.5%] right-[12.5%] top-4 sm:top-8 h-px bg-[var(--color-border)]"
            aria-hidden="true"
          />
          <span
            className={`absolute left-[12.5%] right-[12.5%] top-4 sm:top-8 h-px ${
              dir === 'rtl' ? 'origin-right' : 'origin-left'
            } bg-[var(--color-green)] motion-safe:transition-transform motion-safe:duration-1000 ${
              visible ? 'scale-x-100' : 'scale-x-0'
            }`}
            aria-hidden="true"
          />

          <ol className="grid grid-cols-4 gap-x-1 sm:gap-x-3 md:gap-x-4 gap-y-0">
            {steps.map((step, idx) => {
              const isSelected = selectedStep === idx;
              return (
                <li
                  key={step.title}
                  className={`relative z-10 px-0.5 text-center motion-safe:transition-all motion-safe:duration-500 sm:px-2 md:px-4 ${
                    visible ? 'translate-y-0 opacity-100' : 'translate-y-3 opacity-0'
                  }`}
                  style={{ transitionDelay: visible ? `${idx * 160}ms` : '0ms' }}
                >
                  <button
                    type="button"
                    aria-label={`${isEn ? `Step ${idx + 1}` : `الخطوة ${idx + 1}`}: ${step.title}`}
                    aria-pressed={isSelected}
                    onClick={() => setSelectedStep(isSelected ? null : idx)}
                    className={`group/step relative mx-auto mb-1.5 flex h-8 w-8 items-center justify-center rounded-full bg-[var(--color-green)] text-[12px] font-black text-white ring-[3px] sm:ring-8 ring-[var(--color-canvas)] shadow-[0_4px_12px_rgba(61,46,32,0.18)] motion-safe:transition-all motion-safe:duration-200 motion-safe:hover:-translate-y-1 motion-safe:hover:scale-110 active:scale-95 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[var(--color-gold)]/50 sm:mb-5 sm:h-16 sm:w-16 sm:text-[22px] cursor-pointer ${
                      isSelected
                        ? '-translate-y-1 scale-110 ring-[var(--color-gold)]/55 shadow-[0_12px_26px_rgba(199,154,84,0.38)]'
                        : 'scale-100'
                    }`}
                  >
                    <span
                      className={`pointer-events-none absolute inset-[2px] sm:inset-[5px] rounded-full border transition-colors ${
                        isSelected ? 'border-[var(--color-gold)]' : 'border-[#E7E2DB]/45'
                      }`}
                      aria-hidden="true"
                    />
                    <span className="relative tabular-nums">{idx + 1}</span>
                  </button>

                  <h3
                    className={`font-display text-[10px] font-extrabold leading-tight transition-colors sm:text-[16px] ${
                      isSelected ? 'text-[var(--color-green-ink)]' : 'text-[var(--color-ink)]'
                    }`}
                  >
                    {step.title}
                  </h3>
                  <p className="mx-auto mt-0.5 sm:mt-2 max-w-[230px] line-clamp-3 sm:line-clamp-none text-[8.5px] leading-[1.3] text-[var(--color-muted)] sm:text-[13px] sm:leading-6">
                    {step.description}
                  </p>
                </li>
              );
            })}
          </ol>
        </div>
      </div>
    </section>
  );
}

/* =========================================================================
   SECTION 2B: Market Price Index (مؤشر الأسعار — تحت قسم كيف يعمل السوق)
   ========================================================================= */
function SaudiRiyalMark() {
  return (
    <svg
      width="15"
      height="15"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.1"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-label="ريال"
      className="inline-block shrink-0 opacity-90"
    >
      <path d="M14 3v14l5-1.5" />
      <path d="M9 5v12.5l-4.5 1.3" />
      <path d="M4.5 13.5 19.5 9" />
      <path d="M4.5 17 19.5 12.5" />
    </svg>
  );
}

interface MarketPriceCohort {
  cohort: string;
  breedAr: string;
  breedEn: string;
  categoryAr: string;
  categoryEn: string;
  ageAr: string;
  ageEn: string;
  price: string;
  trend: 'up' | 'down';
  delta: string;
  sampleAr: string;
  sampleEn: string;
}

const MARKET_PRICE_COHORTS: MarketPriceCohort[] = [
  {
    cohort: 'naimiJadha',
    breedAr: 'نعيمي',
    breedEn: 'Naimi',
    categoryAr: 'خرفان (جذع)',
    categoryEn: 'Lambs (Jadha)',
    ageAr: 'العمر 8–10 أشهر',
    ageEn: 'Age 8–10 mo',
    price: '1,820',
    trend: 'up',
    delta: '+4.0%',
    sampleAr: '75 رأسًا',
    sampleEn: '75 heads',
  },
  {
    cohort: 'najdiRam',
    breedAr: 'نجدي',
    breedEn: 'Najdi',
    categoryAr: 'فحول (ثني)',
    categoryEn: 'Rams (Thani)',
    ageAr: 'العمر 18–24 شهرًا',
    ageEn: 'Age 18–24 mo',
    price: '2,164',
    trend: 'down',
    delta: '−1.6%',
    sampleAr: '42 رأسًا',
    sampleEn: '42 heads',
  },
  {
    cohort: 'harriJadha',
    breedAr: 'حري',
    breedEn: 'Harri',
    categoryAr: 'خرفان (جذع)',
    categoryEn: 'Lambs (Jadha)',
    ageAr: 'العمر 6–8 أشهر',
    ageEn: 'Age 6–8 mo',
    price: '1,601',
    trend: 'up',
    delta: '+1.3%',
    sampleAr: '93 رأسًا',
    sampleEn: '93 heads',
  },
  {
    cohort: 'ardiDoe',
    breedAr: 'عوارض',
    breedEn: 'Ardi Goats',
    categoryAr: 'معزى (ثنايا)',
    categoryEn: 'Goats (Thanaya)',
    ageAr: 'العمر 18–24 شهرًا',
    ageEn: 'Age 18–24 mo',
    price: '1,166',
    trend: 'down',
    delta: '−2.9%',
    sampleAr: '58 رأسًا',
    sampleEn: '58 heads',
  },
  {
    cohort: 'naimiRam',
    breedAr: 'نعيمي',
    breedEn: 'Naimi',
    categoryAr: 'فحول (ثني)',
    categoryEn: 'Rams (Thani)',
    ageAr: 'العمر 18–24 شهرًا',
    ageEn: 'Age 18–24 mo',
    price: '2,506',
    trend: 'up',
    delta: '+2.3%',
    sampleAr: '85 رأسًا',
    sampleEn: '85 heads',
  },
  {
    cohort: 'sawakinJadha',
    breedAr: 'سواكني',
    breedEn: 'Sawakni',
    categoryAr: 'خرفان (جذع)',
    categoryEn: 'Lambs (Jadha)',
    ageAr: 'العمر 6–8 أشهر',
    ageEn: 'Age 6–8 mo',
    price: '1,509',
    trend: 'down',
    delta: '<0.1%',
    sampleAr: '73 رأسًا',
    sampleEn: '73 heads',
  },
];

function HomeMarketPriceIndex({ onNavigate }: { onNavigate: (page: PageView) => void }) {
  const { dir, isEn } = useI18n();
  const override = useCmsOverride();
  const cmsSection = useHomeSection('priceIndex');
  const customTitle = override(cmsSection?.title, '');
  const sectionRef = useRef<HTMLElement | null>(null);
  const [visible, setVisible] = useState(true);
  const DirArrow = dir === 'rtl' ? ArrowLeft : ArrowRight;

  useEffect(() => {
    if (
      typeof window === 'undefined' ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
      !('IntersectionObserver' in window)
    ) {
      setVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.08 }
    );

    if (sectionRef.current) observer.observe(sectionRef.current);
    return () => observer.disconnect();
  }, []);

  return (
    <section
      ref={sectionRef}
      dir={dir}
      aria-labelledby="home-price-index-heading"
      data-testid="deal-price-index"
      className="border-y border-[#E8DEC9] bg-[#FAF5EA] bg-gradient-to-b from-[#FAF5EA] via-[#F4EBDA] to-[#FAF5EA] dark:border-[#3A2B1D] dark:bg-gradient-to-b dark:from-[#241B13] dark:via-[#2B2118] dark:to-[#241B13] py-3 sm:py-12 transition-colors"
    >
      <div className="mx-auto max-w-[1280px] px-3 sm:px-6 lg:px-8">
        {/* Editorial Header Row */}
        <div className="mb-2.5 sm:mb-9 flex flex-col gap-1 sm:gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-[9.5px] sm:text-[11px] font-extrabold tracking-[0.12em] sm:tracking-[0.14em] text-[var(--color-gold-hover)] dark:text-[var(--color-gold)]">
              {override(cmsSection?.eyebrow, isEn ? 'MARKET PRICE INDEX' : 'مؤشر السوق الاسترشادي')}
            </p>
            <div className="mt-0.5 sm:mt-1 flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
              <h2
                id="home-price-index-heading"
                className="font-display text-[15px] sm:text-[34px] font-black leading-[1.2] tracking-tight text-[var(--color-ink)]"
              >
                {customTitle ? (
                  customTitle
                ) : isEn ? (
                  <>
                    Seasonal <span className="text-[var(--color-green-ink)]">Price Index</span>
                  </>
                ) : (
                  <>
                    مؤشر <span className="text-[var(--color-green-ink)]">الأسعار الموسمية</span>
                  </>
                )}
              </h2>
              <span className="text-[10px] sm:text-xs font-semibold text-[var(--color-muted)]">
                · {override(cmsSection?.subtitle, isEn ? 'Indicative SAR averages' : 'متوسطات استرشادية بالريال')}
              </span>
            </div>
            <p className="mt-0.5 sm:mt-1 text-[10.5px] sm:text-[14px] leading-snug sm:leading-relaxed text-[var(--color-muted)]">
              {isEn
                ? 'Average head price by Saudi breed, category, and age across active listings.'
                : 'متوسط سعر الرأس حسب السلالة والتصنيف والعمر وفق حركة الإعلانات النشطة.'}
            </p>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('breeds')}
            className="group/link inline-flex shrink-0 items-center gap-1 sm:gap-1.5 text-[10.5px] sm:text-[13px] font-extrabold text-[var(--color-green-ink)] hover:underline cursor-pointer self-start sm:self-auto whitespace-nowrap"
          >
            <span>{isEn ? 'Explore Full Price Guide' : 'استعراض الدليل والأسعار كاملة'}</span>
            <DirArrow
              className="h-3 w-3 sm:h-4 sm:w-4 transition-transform duration-200 group-hover/link:translate-x-[-3px] ltr:group-hover/link:translate-x-[3px]"
              aria-hidden="true"
            />
          </button>
        </div>

        {/* Auto-scrolling Seamless Price Index Track (matching Latest Activity) */}
        <div
          className="w-full overflow-hidden py-2 [mask-image:linear-gradient(to_right,transparent,black_3%,black_97%,transparent)]"
          aria-label={isEn ? 'Price Index' : 'مؤشر الأسعار'}
        >
          <div className="souq-price-index-track flex w-max items-stretch">
            {[false, true].map((isCopy) => (
              <ul
                key={isCopy ? 'copy' : 'main'}
                aria-hidden={isCopy || undefined}
                className={`flex shrink-0 items-stretch ${isCopy ? 'souq-activity-copy' : ''}`}
              >
                {MARKET_PRICE_COHORTS.map((item, idx) => {
                  const isUp = item.trend === 'up';
                  return (
                    <li
                      key={`${isCopy ? 'copy-' : ''}${item.cohort}`}
                      data-cohort={isCopy ? undefined : item.cohort}
                      style={{ transitionDelay: !isCopy && visible ? `${idx * 65}ms` : '0ms' }}
                      className={`w-[138px] sm:w-[196px] lg:w-[214px] shrink-0 me-2.5 sm:me-3.5 motion-safe:transition-opacity motion-safe:duration-500 ${
                        visible ? 'opacity-100' : 'opacity-0'
                      }`}
                    >
                      <button
                        type="button"
                        tabIndex={isCopy ? -1 : undefined}
                        onClick={() => onNavigate('breeds')}
                        className="group relative flex h-full min-h-[96px] sm:min-h-[146px] w-full flex-col justify-between rounded-xl sm:rounded-2xl border border-[#E8DEC9] dark:border-[#463525] bg-white dark:bg-[#31251B] p-2.5 sm:p-4 text-start transition-all duration-200 hover:-translate-y-1 hover:border-[var(--color-gold)]/70 hover:shadow-[0_14px_28px_-14px_rgba(61,46,32,0.18)] active:scale-[0.98] dark:hover:shadow-[0_14px_28px_-14px_rgba(0,0,0,0.45)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-gold)] cursor-pointer min-w-0"
                      >
                        <div className="min-w-0">
                          <div className="flex items-baseline justify-between gap-1.5 min-w-0">
                            <span
                              data-preserve-size
                              className="font-display text-[12.5px] sm:text-[17px] font-extrabold text-[var(--color-ink)] group-hover:text-[var(--color-green-ink)] transition-colors truncate"
                            >
                              {isEn ? item.breedEn : item.breedAr}
                            </span>
                            <span
                              data-preserve-size
                              className="text-[9px] sm:text-[11px] font-semibold text-[var(--color-muted)] truncate"
                            >
                              {isEn ? item.categoryEn : item.categoryAr}
                            </span>
                          </div>

                          <p
                            data-preserve-size
                            className="mt-0.5 sm:mt-1 text-[9.5px] sm:text-[11.5px] font-medium text-[var(--color-muted)] truncate"
                          >
                            {isEn ? item.ageEn : item.ageAr}
                          </p>

                          <div className="mt-2 sm:mt-3 flex items-baseline gap-1 min-w-0">
                            <strong
                              data-preserve-size
                              className="inline-flex items-center gap-0.5 sm:gap-1 font-display text-[16px] sm:text-[22px] font-black text-[var(--color-green-ink)] tabular-nums leading-none"
                            >
                              <span dir="ltr">{item.price}</span>
                              <span className="text-[var(--color-gold-hover)] dark:text-[var(--color-gold)] scale-75 sm:scale-100 origin-center inline-flex">
                                <SaudiRiyalMark />
                              </span>
                            </strong>
                            <span
                              data-preserve-size
                              className="text-[9px] sm:text-[11px] font-semibold text-[var(--color-muted)] whitespace-nowrap"
                            >
                              {isEn ? '/ head' : 'للرأس'}
                            </span>
                          </div>
                        </div>

                        <div className="mt-2 sm:mt-3 pt-1.5 sm:pt-2.5 border-t border-[var(--color-border)]/75 flex items-center justify-between gap-1 min-w-0">
                          <span
                            data-preserve-size
                            className="text-[9px] sm:text-[11px] font-semibold text-[var(--color-muted)] tabular-nums truncate"
                          >
                            {isEn ? item.sampleEn : item.sampleAr}
                          </span>
                          <span
                            data-trend={isCopy ? undefined : item.trend}
                            data-preserve-size
                            dir="ltr"
                            title={isEn ? 'Compared to previous period' : 'مقارنة بالفترة السابقة'}
                            className={`inline-flex items-center rounded px-1.5 py-0.5 sm:rounded-md sm:px-2 font-mono text-[8.5px] sm:text-[11px] font-extrabold tabular-nums shrink-0 ${
                              isUp
                                ? 'bg-[var(--color-green)]/10 text-[var(--color-green-ink)] dark:bg-[#15803D]/25 dark:text-[#4ADE80]'
                                : 'bg-[var(--color-gold-soft)] text-[var(--color-gold-hover)] dark:bg-amber-950/50 dark:text-[#C79A54]'
                            }`}
                          >
                            {isUp ? '↑' : '↓'} {item.delta}
                          </span>
                        </div>
                      </button>
                    </li>
                  );
                })}
              </ul>
            ))}
          </div>
        </div>

      </div>
    </section>
  );
}

/* =========================================================================
   SECTION 3 (Celebim Section 2): Interactive Boost Spotlight
   ========================================================================= */
function HomeCelebimBoostSpotlight({
  publishedListings,
  regions,
  commissionSettings,
  onNavigate,
}: {
  publishedListings: Listing[];
  regions: Region[];
  commissionSettings?: CommissionSettings | null;
  onNavigate: (page: PageView) => void;
}) {
  const { dir, lang, isEn } = useI18n();
  const { config: siteConfig } = useSiteCustomization();
  const override = useCmsOverride();
  const cmsSection = useHomeSection('boostSpotlight');
  const [step, setStep] = useState(0);
  const [selectedBoostPlan, setSelectedBoostPlan] = useState<'weekly' | 'monthly'>('weekly');
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const weeklyFeaturedPrice = commissionSettings?.featuredWeeklyPriceSar ?? 35;

  useEffect(() => {
    if (
      hovered ||
      focused ||
      (typeof window !== 'undefined' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches)
    ) {
      return;
    }
    const timer = window.setTimeout(() => {
      setStep((prev) => (prev + 1) % 3);
    }, 3400);
    return () => window.clearTimeout(timer);
  }, [step, hovered, focused]);

  const sampleListing = useMemo(() => {
    const featured = publishedListings.find((l) => l.isFeatured && l.images?.[0]?.url);
    const withPhoto = publishedListings.find((l) => l.images?.[0]?.url);
    return featured || withPhoto || publishedListings[0] || null;
  }, [publishedListings]);

  const regionMap = useMemo(() => new Map(regions.map((r) => [r.id, r.name])), [regions]);
  const sampleRegion = sampleListing
    ? trRegionName(regionMap.get(sampleListing.regionId) || 'الرياض', lang)
    : isEn
      ? 'Riyadh'
      : 'الرياض';

  const boostSteps = useMemo(
    () =>
      isEn
        ? [
            { title: 'Choose boost option' },
            { title: 'Apply to your active listing' },
            { title: 'Appear in featured top slots' },
          ]
        : [
            { title: 'اختر باقة التمييز' },
            { title: 'طبّقه على إعلانك النشط' },
            { title: 'تصدّر الإعلانات المميزة' },
          ],
    [isEn]
  );

  const DirArrow = dir === 'rtl' ? ArrowLeft : ArrowRight;

  return (
    <section
      aria-labelledby="celebim-boost-spotlight-heading"
      className="border-b border-[var(--color-border)]/75 bg-[var(--color-canvas)] py-3 sm:py-12 transition-colors"
    >
      <div className="mx-auto grid max-w-[1280px] grid-cols-[0.94fr_1.06fr] items-center gap-2 px-2.5 sm:gap-10 sm:px-6 lg:grid-cols-[0.9fr_1.1fr] lg:gap-16 lg:px-8">
        {/* Copy Column (Right in RTL) */}
        <div className="min-w-0 text-start">
          <div className="mb-0.5 sm:mb-3 text-[8.5px] sm:text-[11px] font-extrabold tracking-[0.08em] sm:tracking-[0.14em] text-[var(--color-gold-hover)] dark:text-[var(--color-gold)]">
            {override(cmsSection?.eyebrow, isEn ? 'LISTING BOOST' : siteConfig.sections.boostSpotlight.eyebrowAr)}
          </div>

          <h2
            id="celebim-boost-spotlight-heading"
            className="max-w-[530px] font-display text-[12.5px] font-black leading-[1.22] tracking-tight text-[var(--color-ink)] sm:text-[42px] sm:leading-[1.18]"
          >
            {isEn && !override(cmsSection?.title, '') ? (
              <>
                Boost your listing, stand{' '}
                <span className="text-[var(--color-green-ink)]">out in front.</span>
              </>
            ) : (
              override(cmsSection?.title, siteConfig.sections.boostSpotlight.titleAr)
            )}
          </h2>

          <p className="mt-1 sm:mt-5 max-w-[530px] text-[9px] leading-[1.38] sm:leading-7 text-[var(--color-muted)] line-clamp-3 sm:line-clamp-none sm:text-[15px]">
            {override(
              cmsSection?.subtitle,
              isEn
                ? 'When you activate featuring on an active listing, it moves to the top of search results and displays a priority badge for faster buyer reach.'
                : siteConfig.sections.boostSpotlight.descriptionAr
            )}
          </p>

          <div className="mt-1.5 flex flex-col gap-0.5 text-[8.5px] font-semibold text-[var(--color-ink)] sm:mt-7 sm:flex-row sm:flex-wrap sm:items-center sm:gap-6 sm:text-[13px]">
            <span className="flex items-center gap-1 sm:gap-1.5">
              <Check
                className="h-2.5 w-2.5 sm:h-4 sm:w-4 shrink-0 text-[var(--color-green-ink)]"
                aria-hidden="true"
              />
              <span className="truncate">{isEn ? 'Applied directly to active listings' : 'يُطبّق على الإعلان النشط'}</span>
            </span>
            <span className="flex items-center gap-1 sm:gap-1.5">
              <Check
                className="h-2.5 w-2.5 sm:h-4 sm:w-4 shrink-0 text-[var(--color-green-ink)]"
                aria-hidden="true"
              />
              <span className="truncate">
                {isEn
                  ? 'Flexible weekly boost or package tiers'
                  : 'تمييز أسبوعي مرن أو ضمن الباقات'}
              </span>
            </span>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('pricing')}
            className="mt-2 inline-flex h-[24px] sm:h-12 items-center justify-center gap-0.5 sm:gap-1.5 rounded-[5px] sm:rounded-[10px] bg-[var(--color-green)] hover:bg-[var(--color-green-hover)] px-2.5 sm:px-6 text-[9px] sm:text-[14px] font-extrabold text-white whitespace-nowrap transition-all hover:-translate-y-0.5 hover:shadow-lg active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-gold)] focus-visible:ring-offset-2 sm:mt-9 cursor-pointer"
          >
            <span>
              {override(cmsSection?.texts.ctaLabel, isEn ? 'Explore Boost Options' : siteConfig.sections.boostSpotlight.ctaLabelAr)}
            </span>
            <ArrowUpRight className="h-2.5 w-2.5 sm:h-4 sm:w-4 shrink-0" aria-hidden="true" />
          </button>
        </div>

        {/* Interactive Auto-Cycling Boost Showcase Card (Left in RTL, scaled compact on mobile) */}
        <div
          className={`min-w-0 overflow-hidden rounded-lg sm:rounded-[24px] border border-[var(--color-green)]/45 dark:border-[var(--color-border)]/55 bg-[var(--color-surface)] p-1.5 shadow-[0_10px_28px_rgba(61,46,32,0.08)] sm:p-6 sm:shadow-[0_18px_45px_rgba(61,46,32,0.08)] transition-shadow duration-300 ${
            hovered || focused ? 'mirbah-boost-paused shadow-[0_22px_52px_rgba(61,46,32,0.13)]' : ''
          }`}
          onMouseEnter={() => setHovered(true)}
          onMouseLeave={() => setHovered(false)}
          onFocusCapture={() => setFocused(true)}
          onBlurCapture={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
              setFocused(false);
            }
          }}
        >
          <div className="flex items-center justify-between gap-1 text-[8px] sm:text-[11px] font-bold tracking-[0.03em] sm:tracking-[0.12em] text-[var(--color-ink)]">
            <span className="flex min-w-0 items-center gap-0.5 sm:gap-2">
              <Zap className="h-2.5 w-2.5 sm:h-4 sm:w-4 shrink-0 text-[var(--color-gold)]" aria-hidden="true" />
              <span className="truncate">{isEn ? 'HOW BOOST WORKS' : 'كيف يُستخدم التمييز؟'}</span>
            </span>
            <span className="shrink-0 font-mono text-[8px] sm:text-[11px] font-bold tabular-nums text-[var(--color-muted)]">
              {step + 1} / 3
            </span>
          </div>

          <div key={step} className="mirbah-boost-stage-enter mt-1 sm:mt-4 h-[118px] sm:h-[268px]">
            {step === 0 ? (
              <div className="flex h-full flex-col justify-center">
                <div className="mb-1 sm:mb-3 text-center">
                  <p className="text-[7px] sm:text-[10px] font-extrabold tracking-[0.06em] sm:tracking-[0.13em] text-[var(--color-gold-hover)] dark:text-[var(--color-gold)]">
                    {isEn ? 'LISTING BOOST' : 'تمييز الإعلان'}
                  </p>
                  <p className="mt-0.5 sm:mt-1 truncate font-display text-[8.5px] font-black text-[var(--color-ink)] sm:text-[17px]">
                    {isEn ? 'Make your listing stand out' : 'اجعل إعلانك أكثر ظهوراً أمام المشترين'}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-1 sm:gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedBoostPlan('weekly');
                      setStep(1);
                    }}
                    className={`flex min-h-[84px] sm:min-h-[155px] min-w-0 flex-col rounded-md sm:rounded-xl border p-1 text-start transition-all duration-200 hover:-translate-y-1 active:scale-[0.98] sm:p-3.5 cursor-pointer ${
                      selectedBoostPlan === 'weekly'
                        ? 'border-[var(--color-gold)] bg-[var(--color-surface-warm)] shadow-[0_8px_16px_-10px_rgba(199,154,84,0.45)]'
                        : 'border-[var(--color-border)] bg-[var(--color-surface-warm)]/85 hover:border-[var(--color-gold)]/70'
                    }`}
                  >
                    <div className="flex w-full items-start justify-between gap-0.5">
                      <p className="text-[7.5px] font-extrabold leading-[1.2] sm:leading-4 text-[var(--color-ink)] sm:text-[13px]">
                        {isEn ? 'Weekly · 7d' : 'تمييز أسبوعي ٧ أيام'}
                      </p>
                      <Zap
                        className="h-2.5 w-2.5 sm:h-4 sm:w-4 shrink-0 text-[var(--color-gold)]"
                        aria-hidden="true"
                      />
                    </div>
                    <p className="mt-0.5 sm:mt-2 font-display text-[10px] font-black text-[var(--color-green-ink)] tabular-nums sm:text-[24px]">
                      {formatPriceSar(weeklyFeaturedPrice)}
                    </p>
                    <p className="mt-0.5 sm:mt-1 line-clamp-1 text-[6.8px] leading-tight text-[var(--color-muted)] sm:line-clamp-none sm:text-[11px]">
                      {isEn ? '7 days priority placement' : '٧ أيام في مقدمة الإعلانات'}
                    </p>
                    <span className="mt-auto flex h-[17px] sm:h-8 w-full items-center justify-center rounded-[3px] sm:rounded-md bg-[var(--color-green)] text-[7px] sm:text-[10px] font-extrabold text-white">
                      {isEn ? 'Select' : 'طلب التمييز'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setSelectedBoostPlan('monthly');
                      setStep(1);
                    }}
                    className={`flex min-h-[84px] sm:min-h-[155px] min-w-0 flex-col rounded-md sm:rounded-xl border p-1 text-start transition-all duration-200 hover:-translate-y-1 active:scale-[0.98] sm:p-3.5 cursor-pointer ${
                      selectedBoostPlan === 'monthly'
                        ? 'border-[var(--color-gold)] bg-[var(--color-surface-warm)] shadow-[0_8px_16px_-10px_rgba(199,154,84,0.45)]'
                        : 'border-[var(--color-border)]/70 bg-[var(--color-surface-warm)]/85 hover:border-[var(--color-gold)]/70'
                    }`}
                  >
                    <div className="flex w-full items-start justify-between gap-0.5">
                      <p className="text-[7.5px] font-extrabold leading-[1.2] sm:leading-4 text-[var(--color-ink)] sm:text-[13px]">
                        {isEn ? 'Featured · 30d' : 'باقة المميز ٣٠ يوماً'}
                      </p>
                      <Zap
                        className="h-2.5 w-2.5 sm:h-4 sm:w-4 shrink-0 text-[var(--color-gold)]"
                        aria-hidden="true"
                      />
                    </div>
                    <p className="mt-0.5 sm:mt-2 font-display text-[10px] font-black text-[var(--color-green-ink)] tabular-nums sm:text-[24px]">
                      {formatPriceSar(99)}
                    </p>
                    <p className="mt-0.5 sm:mt-1 line-clamp-1 text-[6.8px] leading-tight text-[var(--color-muted)] sm:line-clamp-none sm:text-[11px]">
                      {isEn ? '30 days top visibility' : '٣٠ يوماً أولوية قصوى بالبحث'}
                    </p>
                    <span className="mt-auto flex h-[17px] sm:h-8 w-full items-center justify-center rounded-[3px] sm:rounded-md bg-[var(--color-gold)] text-[7px] sm:text-[10px] font-extrabold text-[#1A140D]">
                      {isEn ? 'Plan' : 'اختيار الباقة'}
                    </span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex h-full flex-col">
                <div className="mb-1 sm:mb-3 flex items-center justify-between gap-1 border-b border-[var(--color-border)] pb-1 sm:pb-2.5">
                  <p className="flex min-w-0 items-center gap-0.5 sm:gap-1.5 font-display text-[8.5px] font-black text-[var(--color-ink)] sm:text-[15px]">
                    {step === 2 && (
                      <Zap className="h-2.5 w-2.5 sm:h-4 sm:w-4 shrink-0 text-[var(--color-gold)]" aria-hidden="true" />
                    )}
                    <span className="truncate">
                      {step === 2
                        ? isEn
                          ? 'Featured Listings'
                          : 'الإعلانات المميزة'
                        : isEn
                          ? 'My Listings'
                          : 'إعلاناتي'}
                    </span>
                  </p>
                  <span className="shrink-0 truncate text-[7px] sm:text-[11px] font-bold text-[var(--color-muted)]">
                    {step === 2
                      ? isEn
                        ? 'Priority View'
                        : 'عرض مميز'
                      : selectedBoostPlan === 'monthly'
                        ? isEn
                          ? '30-Day'
                          : '٣٠ يوماً'
                        : isEn
                          ? '7-Day'
                          : '٧ أيام'}
                  </span>
                </div>

                {sampleListing ? (
                  <div
                    className={`relative flex min-h-0 flex-1 overflow-hidden rounded-md sm:rounded-xl border transition-all duration-300 ${
                      step === 2
                        ? 'border-[var(--color-gold)] bg-[var(--color-surface-warm)]/65 shadow-[0_8px_18px_-10px_rgba(199,154,84,0.45)]'
                        : 'border-[var(--color-border)] bg-[var(--color-surface-warm)]/40'
                    }`}
                  >
                    {step === 2 && (
                      <span
                        aria-hidden="true"
                        className="mirbah-featured-sheen pointer-events-none absolute inset-y-0 left-0 z-20 w-1/3 bg-gradient-to-r from-transparent via-[#F3E8D3]/30 to-transparent"
                      />
                    )}
                    <div className="relative w-[38%] sm:w-[42%] shrink-0 bg-[var(--color-cream)]">
                      {sampleListing.images?.[0]?.url ? (
                        <img
                          src={sampleListing.images[0].url}
                          alt={sampleListing.title}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-[var(--color-green-ink)]">
                          <Zap className="h-4 w-4 sm:h-8 sm:w-8 opacity-40" aria-hidden="true" />
                        </div>
                      )}
                      {step === 2 && (
                        <span className="absolute bottom-1 start-1 sm:bottom-2 sm:start-2 inline-flex items-center gap-0.5 sm:gap-1 rounded-[3px] sm:rounded-md bg-[var(--color-green)] px-1 py-0.5 sm:px-2 sm:py-1 text-[6.8px] font-extrabold text-[#F3E8D3] shadow-xs sm:text-[10px]">
                          <Zap className="h-2 w-2 sm:h-3 sm:w-3 fill-current" aria-hidden="true" />
                          <span>{isEn ? 'Featured' : 'مميز'}</span>
                        </span>
                      )}
                    </div>

                    <div className="flex min-w-0 flex-1 flex-col p-1.5 sm:p-4">
                      <p className="flex items-center gap-0.5 sm:gap-1 text-[7px] sm:text-[10.5px] font-semibold text-[var(--color-muted)]">
                        {step === 2 ? (
                          <>
                            <MapPin className="h-2 w-2 sm:h-3 sm:w-3 shrink-0" aria-hidden="true" />
                            <span className="truncate">{sampleRegion}</span>
                          </>
                        ) : (
                          <span className="font-bold text-[var(--color-green-ink)]">
                            {isEn ? 'Published' : 'منشور'}
                          </span>
                        )}
                      </p>

                      <p className="mt-0.5 sm:mt-2 line-clamp-2 font-display text-[8px] font-extrabold leading-[1.2] text-[var(--color-ink)] sm:text-[15px] sm:leading-5">
                        {sampleListing.title}
                      </p>

                      <p className="mt-0.5 sm:mt-1 font-display text-[8.5px] font-black text-[var(--color-green-ink)] tabular-nums sm:text-[15px]">
                        {formatPriceSar(sampleListing.priceAmount)}
                      </p>

                      {step === 2 ? (
                        <button
                          type="button"
                          onClick={() => onNavigate('pricing')}
                          className="mt-auto inline-flex items-center gap-0.5 sm:gap-1 border-t border-[var(--color-border)] pt-0.5 sm:pt-2 text-[7px] sm:text-[11px] font-bold text-[var(--color-ink)] hover:text-[var(--color-green-ink)] cursor-pointer"
                        >
                          <span className="truncate">{isEn ? 'View Listing' : 'معاينة الإعلان'}</span>
                          <DirArrow className="h-2 w-2 sm:h-3 sm:w-3 shrink-0" aria-hidden="true" />
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setStep(2)}
                          className="mt-auto inline-flex items-center gap-0.5 sm:gap-1.5 border-t border-[var(--color-border)] pt-0.5 sm:pt-2 text-[7px] sm:text-[11px] font-bold text-[var(--color-green-ink)] hover:underline cursor-pointer"
                        >
                          <Zap className="h-2 w-2 sm:h-3 sm:w-3 shrink-0 text-[var(--color-gold)]" aria-hidden="true" />
                          <span className="truncate">{isEn ? 'Activate' : 'تفعيل التمييز'}</span>
                        </button>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-1 items-center justify-center rounded-md sm:rounded-xl border border-dashed border-[var(--color-border)] px-2 text-center text-[8px] sm:text-[13px] text-[var(--color-muted)]">
                    {isEn
                      ? 'Your active listing appears here.'
                      : 'يظهر إعلانك النشط هنا جاهزاً للتمييز.'}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* 3-Step Selector Buttons with Animated Progress Bar — compact horizontal 3-col on mobile */}
          <ol
            className="mt-1.5 sm:mt-4 grid grid-cols-3 gap-0.5 sm:gap-2"
            aria-label={isEn ? 'Steps to boost your listing' : 'خطوات استخدام التمييز'}
          >
            {boostSteps.map((s, idx) => {
              const active = step === idx;
              return (
                <li key={s.title} className="min-w-0">
                  <button
                    type="button"
                    aria-current={active ? 'step' : undefined}
                    onClick={() => setStep(idx)}
                    className={`relative flex h-full w-full flex-col sm:flex-row items-center gap-0.5 sm:gap-2 overflow-hidden rounded-[4px] sm:rounded-[10px] border px-0.5 py-1 sm:px-3 sm:py-3 text-center sm:text-start text-[6.8px] sm:text-[12px] font-semibold leading-[1.15] sm:leading-tight transition-all duration-200 hover:-translate-y-0.5 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-green)] cursor-pointer ${
                      active
                        ? '-translate-y-0.5 border-[var(--color-green)] dark:border-[var(--color-gold)] bg-[var(--color-surface)] text-[var(--color-ink)] shadow-[0_6px_14px_-8px_rgba(61,46,32,0.28)]'
                        : 'border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-muted)] hover:border-[var(--color-green)] dark:hover:border-[var(--color-border)]'
                    }`}
                  >
                    <span
                      className={`flex h-3.5 w-3.5 sm:h-6 sm:w-6 shrink-0 items-center justify-center rounded-full border text-[7px] sm:text-[11px] font-extrabold tabular-nums transition-colors duration-200 ${
                        active
                          ? 'border-[var(--color-green)] bg-[var(--color-green)] text-white'
                          : 'border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-ink)]'
                      }`}
                    >
                      {idx + 1}
                    </span>
                    <span className="line-clamp-2 sm:line-clamp-none sm:truncate">{s.title}</span>
                    {active && (
                      <span
                        key={`progress-${step}`}
                        aria-hidden="true"
                        className="mirbah-boost-progress pointer-events-none absolute inset-x-0 bottom-0 h-[1.5px] sm:h-[2.5px] rtl:origin-right origin-left bg-[var(--color-gold)]"
                      />
                    )}
                  </button>
                </li>
              );
            })}
          </ol>
        </div>
      </div>
    </section>
  );
}

/* =========================================================================
   SECTION 4 (Celebim Section 3): Dual Buy / Sell Action Cards
   ========================================================================= */
function HomeCelebimDualAction({
  onNavigate,
  listingCount = 0,
}: {
  onNavigate: (page: PageView) => void;
  listingCount?: number;
}) {
  const { dir, isEn } = useI18n();
  const { config: siteConfig } = useSiteCustomization();
  const override = useCmsOverride();
  const cmsSection = useHomeSection('dualAction');
  const slot = (key: string, builtin: string) => override(cmsSection?.texts[key], builtin);
  const DirArrow = dir === 'rtl' ? ArrowLeft : ArrowRight;

  return (
    <section
      aria-labelledby="mirbah-dual-action-heading"
      className="bg-[var(--color-canvas)] dark:bg-gradient-to-b dark:from-[#241B13] dark:via-[#2B2118] dark:to-[#241B13] py-4 sm:py-12 transition-colors"
    >
      <div className="mx-auto max-w-[1280px] px-2.5 sm:px-6 lg:px-8">
        <div className="mb-3 flex flex-col items-center text-center sm:mb-9">
          <p className="text-[9.5px] sm:text-[11px] font-extrabold tracking-[0.12em] sm:tracking-[0.16em] text-[var(--color-gold-hover)] dark:text-[var(--color-gold)]">
            {override(cmsSection?.eyebrow, isEn ? 'BUY OR SELL ON RIFAD' : 'اختر مسارك في رِفاد')}
          </p>
          <h2
            id="mirbah-dual-action-heading"
            className="mt-0.5 sm:mt-1 max-w-2xl font-display text-[15px] font-black leading-[1.26] sm:leading-[1.24] tracking-tight text-[var(--color-ink)] text-balance sm:text-[34px]"
          >
            {override(
              cmsSection?.title,
              isEn ? 'Ready to browse Saudi livestock or list your own herd?' : 'هل تبحث عن حلال مناسب أم ترغب في عرض إنتاجك؟'
            )}
          </h2>
        </div>

        <div className="grid grid-cols-2 items-stretch gap-2 sm:gap-5 lg:gap-6">
          {/* Buyer Card — Soft Warm Mocha-Bronze Editorial Surface (Right in RTL) */}
          <a
            href="#ilan-vitrini"
            className="group relative flex min-h-[138px] sm:min-h-[280px] min-w-0 flex-col justify-between overflow-hidden rounded-xl sm:rounded-3xl border border-[#C79A54]/35 bg-[#3D2E20] p-2.5 sm:p-8 lg:p-9 text-white shadow-[0_8px_22px_rgba(42,28,20,0.2)] sm:shadow-[0_18px_40px_-20px_rgba(61,46,32,0.38)] transition-[transform,border-color,box-shadow] duration-200 hover:-translate-y-1 hover:border-[#C79A54]/65 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-gold)] focus-visible:ring-offset-2 dark:bg-[#3B2D1F]"
          >
            <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
              <SafeImage
                src="/src/assets/images/hero_saudi_livestock_1794608168927.jpg"
                alt=""
                className="h-full w-full object-cover object-center opacity-28 transition-transform duration-300 group-hover:scale-[1.03]"
              />
              <div
                className={`absolute inset-0 ${
                  dir === 'rtl'
                    ? 'bg-gradient-to-l from-[#3D2E20] via-[#3D2E20]/88 to-[#4D3B29]/64 dark:from-[#3B2D1F] dark:via-[#3B2D1F]/90 dark:to-[#4C3A28]/68'
                    : 'bg-gradient-to-r from-[#3D2E20] via-[#3D2E20]/88 to-[#4D3B29]/64 dark:from-[#3B2D1F] dark:via-[#3B2D1F]/90 dark:to-[#4C3A28]/68'
                }`}
              />
            </div>

            <div className="relative z-10 flex items-center justify-between gap-1">
              <div className="flex items-center gap-1 sm:gap-3.5 min-w-0">
                <span className="flex h-5 w-5 sm:h-12 sm:w-12 shrink-0 items-center justify-center rounded-md sm:rounded-2xl border border-[var(--color-border)]/45 bg-white/10 text-[var(--color-gold)] transition-transform duration-200 group-hover:scale-105">
                  <Search className="h-2.5 w-2.5 sm:h-5 sm:w-5" aria-hidden="true" />
                </span>
                <span className="text-[8.5px] sm:text-[12px] font-bold tracking-wide text-[#E4D1AB] leading-tight truncate">
                  {isEn ? '01 · Buyers' : '٠١ · للمشترين'}
                </span>
              </div>
              {listingCount > 0 && (
                <span className="text-[7.5px] sm:text-[12px] font-bold tabular-nums text-white/80 leading-tight shrink-0">
                  {isEn ? `${listingCount} live` : `${listingCount.toLocaleString('en-US')} متاح`}
                </span>
              )}
            </div>

            <div className="relative z-10 my-1.5 sm:my-6">
              <h3 className="font-display text-[11px] font-black leading-[1.24] text-white sm:text-[27px]">
                {slot('buyerTitle', isEn ? 'I want to buy livestock' : siteConfig.sections.dualAction.buyerTitleAr)}
              </h3>
              <p className="mt-0.5 sm:mt-2.5 max-w-[44ch] text-[8.5px] leading-[1.35] sm:leading-7 text-white/85 line-clamp-3 sm:line-clamp-none sm:text-[15px]">
                {slot(
                  'buyerDesc',
                  isEn
                    ? 'Browse live listings and find the right livestock for your needs.'
                    : siteConfig.sections.dualAction.buyerDescAr
                )}
              </p>
            </div>

            <div className="relative z-10 flex flex-col items-start gap-1 border-t border-white/15 pt-1.5 sm:flex-row sm:flex-nowrap sm:items-center sm:justify-between sm:gap-2 sm:pt-4">
              <span className="text-[7.5px] sm:text-[12px] font-semibold text-white/75 leading-tight truncate max-w-full">
                {isEn ? 'Verified specs · Direct contact' : 'معاينة المواصفات · تواصل مباشر'}
              </span>
              <span className="inline-flex h-[22px] sm:h-auto sm:min-h-[42px] shrink-0 items-center gap-0.5 sm:gap-1.5 whitespace-nowrap rounded-[5px] sm:rounded-xl bg-[var(--color-gold)] px-2 sm:px-5 sm:py-2.5 text-[8.5px] sm:text-[13px] font-extrabold text-[#1A140D] transition-colors duration-200 group-hover:bg-[#D4AA68]">
                <span>{slot('buyerCta', isEn ? 'Browse Listings' : siteConfig.sections.dualAction.buyerCtaAr)}</span>
                <DirArrow
                  className="h-2.5 w-2.5 sm:h-4 sm:w-4 transition-transform duration-200 group-hover:translate-x-[-2px] ltr:group-hover:translate-x-[2px]"
                  aria-hidden="true"
                />
              </span>
            </div>
          </a>

          {/* Seller Card — Warm Saudi Sand-Gold Editorial Surface (Left in RTL) */}
          <button
            type="button"
            onClick={() => onNavigate('add')}
            className="group relative flex min-h-[138px] sm:min-h-[280px] w-full min-w-0 cursor-pointer flex-col justify-between overflow-hidden rounded-xl sm:rounded-3xl border border-[#E5D4B3] p-2.5 sm:p-8 lg:p-9 text-start text-[var(--color-ink)] shadow-[0_8px_22px_rgba(93,67,37,0.14)] sm:shadow-[0_18px_40px_-22px_rgba(93,67,37,0.22)] transition-[transform,border-color,box-shadow] duration-200 hover:-translate-y-1 hover:border-[#C79A54] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-green)] focus-visible:ring-offset-2 bg-[#FAF4E8] dark:border-[#4D3B2A] dark:bg-[#35281C] dark:shadow-[0_20px_44px_-22px_rgba(0,0,0,0.55)]"
          >
            <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
              <SafeImage
                src="/src/assets/images/hero_seller_ranch_1795031279075.jpg"
                alt=""
                className="h-full w-full object-cover object-center opacity-22 transition-transform duration-300 group-hover:scale-[1.03] dark:opacity-25"
              />
              <div
                className={`absolute inset-0 ${
                  dir === 'rtl'
                    ? 'bg-gradient-to-l from-[#FFFDF9] via-[#FAF4E8]/94 to-[#EAD7B3]/55 dark:from-[#2C2117] dark:via-[#35281C]/92 dark:to-[#463626]/70'
                    : 'bg-gradient-to-r from-[#FFFDF9] via-[#FAF4E8]/94 to-[#EAD7B3]/55 dark:from-[#2C2117] dark:via-[#35281C]/92 dark:to-[#463626]/70'
                }`}
              />
            </div>

            <div className="relative z-10 flex items-center justify-between gap-1">
              <div className="flex items-center gap-1 sm:gap-3.5 min-w-0">
                <span className="flex h-5 w-5 sm:h-12 sm:w-12 shrink-0 items-center justify-center rounded-md sm:rounded-2xl border border-[var(--color-green)]/20 bg-[var(--color-green)] text-white transition-transform duration-200 group-hover:scale-105 dark:border-[var(--color-border)]/45 dark:bg-[var(--color-gold)]/20 dark:text-[var(--color-gold)]">
                  <Plus className="h-2.5 w-2.5 sm:h-5 sm:w-5" aria-hidden="true" />
                </span>
                <span className="text-[8.5px] sm:text-[12px] font-extrabold tracking-wide text-[var(--color-green-ink)] dark:text-[var(--color-gold)] leading-tight truncate">
                  {isEn ? '02 · Sellers' : '٠٢ · للمربين'}
                </span>
              </div>
              <span className="text-[7.5px] sm:text-[12px] font-bold text-[var(--color-muted)] leading-tight shrink-0">
                {isEn ? 'Ready fast' : 'نشر سريع'}
              </span>
            </div>

            <div className="relative z-10 my-1.5 sm:my-6">
              <h3 className="font-display text-[11px] font-black leading-[1.24] text-[var(--color-ink)] sm:text-[27px]">
                {slot('sellerTitle', isEn ? 'I want to sell livestock' : siteConfig.sections.dualAction.sellerTitleAr)}
              </h3>
              <p className="mt-0.5 sm:mt-2.5 max-w-[44ch] text-[8.5px] leading-[1.35] sm:leading-7 text-[var(--color-ink)]/80 line-clamp-3 sm:line-clamp-none sm:text-[15px] dark:text-[var(--color-muted)]">
                {slot(
                  'sellerDesc',
                  isEn
                    ? 'Publish your listing in minutes and connect directly with buyers.'
                    : siteConfig.sections.dualAction.sellerDescAr
                )}
              </p>
            </div>

            <div className="relative z-10 flex flex-col items-start gap-1 border-t border-[var(--color-ink)]/10 pt-1.5 sm:flex-row sm:flex-nowrap sm:items-center sm:justify-between sm:gap-2 sm:pt-4 dark:border-white/12">
              <span className="text-[7.5px] sm:text-[12px] font-semibold text-[var(--color-muted)] leading-tight truncate max-w-full">
                {isEn ? 'Photos · Direct WhatsApp & chat' : 'صور وتفاصيل · وصول مباشر'}
              </span>
              <span className="inline-flex h-[22px] sm:h-auto sm:min-h-[42px] shrink-0 items-center gap-0.5 sm:gap-1.5 whitespace-nowrap rounded-[5px] sm:rounded-xl bg-[var(--color-green)] px-2 sm:px-5 sm:py-2.5 text-[8.5px] sm:text-[13px] font-extrabold text-white transition-colors duration-200 group-hover:bg-[var(--color-green-hover)]">
                <span>{slot('sellerCta', isEn ? 'Post Listing' : siteConfig.sections.dualAction.sellerCtaAr)}</span>
                <DirArrow
                  className="h-2.5 w-2.5 sm:h-4 sm:w-4 transition-transform duration-200 group-hover:translate-x-[-2px] ltr:group-hover:translate-x-[2px]"
                  aria-hidden="true"
                />
              </span>
            </div>
          </button>
        </div>
      </div>
    </section>
  );
}

/* =========================================================================
   SECTION 5: Transparent Commission & Pricing Clarity ("لا عمولة إلا بعد أن تبيع")
   ========================================================================= */
function HomeCommissionTransparency({
  commissionSettings,
  onNavigate,
}: {
  commissionSettings?: CommissionSettings | null;
  onNavigate: (page: PageView) => void;
}) {
  const { dir, isEn } = useI18n();
  const override = useCmsOverride();
  const cmsSection = useHomeSection('packages');
  const commissionPct = commissionSettings?.commissionRatePercent ?? 1;
  const DirArrow = dir === 'rtl' ? ArrowLeft : ArrowRight;

  const cards = useMemo(
    () =>
      isEn
        ? [
            {
              id: 'publish-fee',
              figure: '0',
              highlighted: false,
              title: 'Listing publishing fees',
              desc: 'Publishing your livestock listing costs nothing at all.',
            },
            {
              id: 'buyer-fee',
              figure: '0%',
              highlighted: false,
              title: 'RIFAD commission on buyers',
              desc: 'Browse, bid, and contact breeders directly with zero buyer fees.',
            },
            {
              id: 'one-platform',
              figure: '1',
              highlighted: false,
              title: 'Platform for everything',
              desc: 'Buy, sell, chat directly, and use feed, weight, and feast calculators.',
            },
            {
              id: 'sale-fee',
              figure: `${commissionPct}%`,
              highlighted: true,
              title: 'Only upon completed sale',
              desc: 'A flat, transparent seller fee settled only after an actual sale — no hidden charges.',
            },
          ]
        : [
            {
              id: 'publish-fee',
              figure: '0',
              highlighted: false,
              title: 'رسوم على نشر الإعلانات',
              desc: 'نشر الإعلان لا يكلّفك شيئاً.',
            },
            {
              id: 'buyer-fee',
              figure: '0%',
              highlighted: false,
              title: 'عمولة من رِفاد على المشتري',
              desc: 'تصفّح وسُم وتواصل مباشرة مع المربين دون أي عمولة على المشتري.',
            },
            {
              id: 'one-platform',
              figure: '1',
              highlighted: false,
              title: 'منصة لكل شيء',
              desc: 'اشترِ، وبِع، وتواصل مباشرة، واستخدم حاسبات العلف والوزن والولائم.',
            },
            {
              id: 'sale-fee',
              figure: `${commissionPct}%`,
              highlighted: true,
              title: 'فقط عند إتمام البيع',
              desc: 'تُحتسب العمولة على البائع بعد إتمام البيع الفعلي فقط، دون أي رسوم خفية.',
            },
          ],
    [isEn, commissionPct]
  );

  return (
    <section
      dir={dir}
      className="border-y border-[#E8DEC9] bg-[#FAF5EA] bg-gradient-to-b from-[#FAF5EA] via-[#F4EBDA] to-[#FAF5EA] py-3 sm:py-12 dark:border-[#3A2B1D] dark:bg-gradient-to-b dark:from-[#241B13] dark:via-[#2B2118] dark:to-[#241B13] transition-colors"
      aria-labelledby="mirbah-pricing-clarity-heading"
    >
      <div className="mx-auto max-w-[1280px] px-2.5 sm:px-6 lg:px-8">
        <div className="mb-2.5 text-center sm:mb-9">
          <p className="text-[9.5px] sm:text-[11px] font-extrabold tracking-[0.12em] sm:tracking-[0.14em] text-[var(--color-gold-hover)] dark:text-[var(--color-gold)]">
            {override(cmsSection?.eyebrow, isEn ? 'TRANSPARENT PRICING' : 'تسعير شفّاف')}
          </p>
          <h2
            id="mirbah-pricing-clarity-heading"
            className="mt-0.5 sm:mt-1 font-display text-[15px] font-black leading-[1.2] tracking-tight text-[var(--color-ink)] sm:text-[36px]"
          >
            {override(cmsSection?.title, isEn ? 'Zero commission until you sell' : 'لا عمولة إلا بعد أن تبيع')}
          </h2>
          <p className="mx-auto mt-0.5 sm:mt-2.5 max-w-[580px] text-[10.5px] leading-snug sm:leading-relaxed text-[var(--color-muted)] sm:text-[15px]">
            {override(
              cmsSection?.subtitle,
              isEn ? 'No hidden fees or surprises; trust starts with clear pricing.' : 'لا رسوم خفية ولا مفاجآت؛ فالثقة تبدأ بسعر واضح.'
            )}
          </p>
        </div>

        <div className="grid grid-cols-4 gap-1 sm:gap-4">
          {cards.map((card) => (
            <article
              key={card.id}
              className={`flex min-w-0 flex-col justify-start sm:justify-between gap-0.5 sm:gap-2 rounded-lg sm:rounded-2xl border p-1.5 sm:p-6 text-start transition-all duration-200 hover:-translate-y-1 ${
                card.highlighted
                  ? 'border-[#3D2E20] bg-gradient-to-b from-[#453424] to-[#3D2E20] text-white shadow-[0_10px_22px_-12px_rgba(61,46,32,0.42)] sm:shadow-[0_18px_36px_-18px_rgba(61,46,32,0.42)] hover:border-[var(--color-gold)]/70 dark:border-[#C79A54]/45 dark:from-[#4C3927] dark:to-[#3A2B1D]'
                  : 'border-[#E8DEC9] bg-white text-[var(--color-ink)] shadow-[0_8px_18px_-14px_rgba(61,46,32,0.16)] sm:shadow-[0_12px_28px_-20px_rgba(61,46,32,0.16)] hover:border-[var(--color-gold)]/70 dark:border-[#463525] dark:bg-[#31251B]'
              }`}
            >
              <span
                dir="ltr"
                className={`block self-start text-start font-display text-[1.1rem] font-black leading-none tracking-[-0.02em] tabular-nums [unicode-bidi:isolate] mb-0.5 sm:mb-3.5 sm:text-[clamp(2.25rem,3.4vw,2.9rem)] rtl:text-right ${
                  card.highlighted
                    ? 'text-[var(--color-gold)] dark:text-[#E6C891]'
                    : 'text-[var(--color-green-ink)]'
                }`}
              >
                {card.figure}
              </span>
              <h3
                className={`mb-0.5 sm:mb-1.5 text-[8px] sm:text-[15px] font-extrabold leading-[1.2] sm:leading-[1.28] ${
                  card.highlighted ? 'text-white' : 'text-[var(--color-ink)]'
                }`}
              >
                {card.title}
              </h3>
              <p
                className={`line-clamp-3 sm:line-clamp-none text-[7px] sm:text-[13px] leading-[1.25] sm:leading-relaxed ${
                  card.highlighted
                    ? 'text-white/80'
                    : 'text-[var(--color-muted)]'
                }`}
              >
                {card.desc}
              </p>
            </article>
          ))}
        </div>

        <div className="mt-2.5 sm:mt-8 flex flex-nowrap items-center justify-center gap-1.5 sm:gap-4 text-[9.5px] sm:text-[13px] font-extrabold">
          <button
            type="button"
            onClick={() => onNavigate('commission')}
            className="inline-flex h-[26px] sm:h-11 items-center justify-center gap-1 sm:gap-2 rounded-[6px] sm:rounded-xl bg-[#3D2E20] px-3 sm:px-5 text-[9.5px] sm:text-[13px] text-white whitespace-nowrap shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#2F2418] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-gold)] dark:bg-[var(--color-gold)] dark:text-[#1A140D] dark:hover:bg-[#D4AA68] cursor-pointer"
          >
            <span>{isEn ? 'Calculate & settle commission' : 'حاسبة العمولة وسدادها'}</span>
            <DirArrow className="h-2.5 w-2.5 sm:h-4 sm:w-4 shrink-0" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => onNavigate('pricing')}
            className="inline-flex h-[26px] sm:h-11 items-center justify-center gap-1 sm:gap-1.5 rounded-[6px] sm:rounded-xl border border-[#DFD2B9] bg-white/80 px-3 sm:px-5 text-[9.5px] sm:text-[13px] text-[var(--color-ink)] whitespace-nowrap transition-colors hover:border-[var(--color-gold)] hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-gold)] dark:border-[#463525] dark:bg-[#31251B] dark:hover:border-[var(--color-gold)] cursor-pointer"
          >
            <span>{isEn ? 'Explore our packages' : 'استعرض باقاتنا'}</span>
          </button>
        </div>
      </div>
    </section>
  );
}


/* =========================================================================
   SECTION 7 (Celebim Section 7): Editorial 2-Column Numbered FAQ
   ========================================================================= */
function HomeCelebimFaq({ onNavigate }: { onNavigate: (page: PageView) => void }) {
  const { isEn } = useI18n();
  const { config: siteConfig } = useSiteCustomization();
  const override = useCmsOverride();
  const cmsSection = useHomeSection('faq');

  const faqs = useMemo(
    () =>
      isEn
        ? [
            {
              num: '01',
              q: 'What is RIFAD?',
              a: 'RIFAD is a dedicated Saudi digital marketplace connecting livestock buyers with individual breeders and verified ranches. Users can filter listings by breed and region, publish listings, and communicate directly.',
            },
            {
              num: '02',
              q: 'What types of livestock can be listed?',
              a: 'You can list Naimi, Najdi, Harri, Ardhi, Sawakni, and other approved sheep and goat breeds. Adding accurate breed, age, weight, head count, and region details helps serious buyers find your livestock quickly.',
            },
            {
              num: '03',
              q: 'Do I need an account to browse listings?',
              a: 'Published listings can be browsed freely without registering. Creating a free account unlocks posting listings, saving favorites, messaging breeders directly, and managing inquiries.',
            },
            {
              num: '04',
              q: 'How can I contact a seller?',
              a: 'On any listing detail page, you can use the seller’s available contact options including direct phone, WhatsApp, or platform messaging. Always verify livestock records and details before finalizing.',
            },
            {
              num: '05',
              q: 'Does RIFAD handle payment or transport?',
              a: 'RIFAD is a direct marketplace platform; inspection, direct discussion, payment, and transport take place directly between buyer and seller, with a transparent 1% fee settled upon completed sale.',
            },
            {
              num: '06',
              q: 'How can I compare livestock prices?',
              a: 'You can compare listings by region, breed, age, and estimated weight, and review indicative seasonal price ranges in the Breeds & Prices guide.',
            },
          ]
        : [
            {
              num: '01',
              q: 'ما هو رِفاد؟',
              a: 'رِفاد هو منصة سعودية متخصصة تربط مشتري المواشي والأغنام بالمربين والأفراد والمنشآت مباشرة؛ حيث يمكنك تصفية الإعلانات حسب السلالة والمنطقة، نشر إعلانك، والتواصل مع البائعين بكل وضوح.',
            },
            {
              num: '02',
              q: 'ما أنواع الحلال التي يمكن عرضها في المنصة؟',
              a: 'يمكن عرض أغنام وماعز السلالات المعتمدة مثل النعيمي، النجدي، الحري، العارضي، والسواكني وغيرها. كلما كانت بيانات السلالة والعمر والوزن والمنطقة دقيقة، وصل إعلانك للمشترين الجادين أسرع.',
            },
            {
              num: '03',
              q: 'هل يلزم إنشاء حساب لتصفح الإعلانات؟',
              a: 'يمكنك تصفح جميع الإعلانات المنشورة ومشاهدة التفاصيل مجاناً دون تسجيل. أما إضافة الإعلانات وحفظ المفضلة وإرسال الرسائل والتواصل مع المربين فتتطلب تسجيل الدخول.',
            },
            {
              num: '04',
              q: 'كيف يمكنني التواصل مع البائع أو المربي؟',
              a: 'من خلال صفحة الإعلان ستجد خيارات التواصل المتاحة مثل الاتصال المباشر، واتساب، أو الرسائل الفورية داخل المنصة، ويُنصح بمعاينة الحلال والتحقق من بياناته قبل إتمام الشراء.',
            },
            {
              num: '05',
              q: 'هل يتدخل رِفاد في الدفع أو تسليم الحلال؟',
              a: 'رِفاد منصة وساطة وإعلانات رقمية؛ تتم المعاينة والاتفاق والدفع والنقل مباشرة بين المشتري والبائع، وتُحتسب عمولة المنصة البالغة ١% بعد إتمام البيع الفعلي فقط.',
            },
            {
              num: '06',
              q: 'كيف أقارن أسعار الحلال حسب السلالة والمنطقة؟',
              a: 'يمكنك فلترة الإعلانات حسب المنطقة والسلالة والعمر والوزن والاطلاع على الأسعار الاسترشادية للسلالات لمقارنة متوسط الأسعار واتخاذ قرار شراء مدروس.',
            },
          ],
    [isEn]
  );

  return (
    <section
      id="sikca-sorulan-sorular"
      aria-labelledby="celebim-faq-heading"
      className="border-b border-[var(--color-border)]/75 bg-[var(--color-canvas)] py-[clamp(14px,3.8cqi,48px)] transition-colors"
    >
      <div className="[container-type:inline-size] mx-auto max-w-[1280px] px-[clamp(10px,2.5cqi,32px)]">
        <div className="grid grid-cols-[minmax(0,0.75fr)_minmax(0,1.25fr)] gap-[clamp(10px,4.5cqi,64px)] xl:gap-24 items-start">
          {/* Left / Start Editorial Heading Column */}
          <div className="pt-0.5 lg:pt-1 min-w-0">
            <div className="mb-[clamp(4px,1cqi,12px)] flex items-center justify-start gap-2">
              <span
                data-preserve-size
                className="text-[clamp(6px,0.9cqi,11px)] font-extrabold tracking-[0.16em] text-[var(--color-gold-hover)] dark:text-[var(--color-gold)]"
              >
                {override(cmsSection?.eyebrow, isEn ? 'FREQUENTLY ASKED' : siteConfig.sections.faq.eyebrowAr)}
              </span>
            </div>

            <h2
              id="celebim-faq-heading"
              data-preserve-size
              className="max-w-md text-start font-display text-[clamp(11px,3.3cqi,42px)] font-black leading-[1.18] tracking-tight text-[var(--color-ink)]"
            >
              {override(cmsSection?.title, isEn ? 'Frequently Asked Questions' : siteConfig.sections.faq.titleAr)}
            </h2>

            <p
              data-preserve-size
              className="mt-[clamp(4px,1.6cqi,20px)] max-w-md text-start text-[clamp(6.8px,1.2cqi,15px)] leading-snug sm:leading-7 text-[var(--color-muted)]"
            >
              {override(
                cmsSection?.subtitle,
                isEn
                  ? 'Clear answers on browsing livestock listings, posting your herd, and contacting breeders directly.'
                  : siteConfig.sections.faq.subtitleAr
              )}
            </p>

            <div className="mt-[clamp(8px,2.2cqi,28px)] border-t border-[var(--color-border)] pt-[clamp(6px,1.6cqi,20px)] text-start">
              <p
                data-preserve-size
                className="text-[clamp(6.5px,1.05cqi,13px)] leading-snug sm:leading-6 text-[var(--color-muted)]"
              >
                {isEn ? 'Didn’t find your answer here?' : 'لم تجد الإجابة التي تبحث عنها؟'}
              </p>
              <button
                type="button"
                data-preserve-size
                onClick={() => onNavigate('contact')}
                className="mt-0.5 sm:mt-1 inline-flex items-center gap-1 text-[clamp(7px,1.15cqi,14px)] font-bold text-[var(--color-green-ink)] underline-offset-4 hover:underline focus-visible:rounded-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--color-green)] cursor-pointer"
              >
                <span>{isEn ? 'Contact us' : 'تواصل معنا'}</span>
                <ArrowUpRight className="w-[clamp(9px,1.3cqi,16px)] h-[clamp(9px,1.3cqi,16px)]" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Right / End Accordion Column — scaled proportionally with left column on mobile */}
          <div className="min-w-0 border-t border-[var(--color-border)]">
            {faqs.map((faq) => (
              <details key={faq.num} className="group border-b border-[var(--color-border)]">
                <summary className="flex cursor-pointer list-none items-start gap-[clamp(6px,1.5cqi,20px)] py-[clamp(6px,1.8cqi,24px)] text-start marker:hidden focus-visible:rounded-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-green)] [&::-webkit-details-marker]:hidden">
                  <span
                    aria-hidden="true"
                    data-preserve-size
                    className="mt-[1px] sm:mt-1 shrink-0 font-mono text-[clamp(6.5px,0.95cqi,12px)] font-bold tabular-nums tracking-wide text-[var(--color-gold-hover)] dark:text-[var(--color-gold)]"
                  >
                    {faq.num}
                  </span>
                  <span
                    data-preserve-size
                    className="flex-1 min-w-0 font-display text-[clamp(8px,1.35cqi,17px)] font-bold leading-[1.35] sm:leading-6 text-[var(--color-ink)] transition-colors group-hover:text-[var(--color-green-ink)]"
                  >
                    {faq.q}
                  </span>
                  <span
                    aria-hidden="true"
                    className="flex h-[clamp(14px,2.2cqi,28px)] w-[clamp(14px,2.2cqi,28px)] shrink-0 items-center justify-center rounded-full border border-[var(--color-border)] text-[var(--color-green-ink)] transition-all duration-200 group-hover:scale-105 group-hover:border-[var(--color-green)] group-open:border-[var(--color-green)] group-open:bg-[var(--color-green)] group-open:text-white"
                  >
                    <span className="relative block h-[clamp(6.5px,0.95cqi,12px)] w-[clamp(6.5px,0.95cqi,12px)] transition-transform duration-200 group-open:rotate-45">
                      <span className="absolute inset-x-0 top-1/2 h-[clamp(1px,0.12cqi,1.5px)] -translate-y-1/2 bg-current" />
                      <span className="absolute inset-y-0 left-1/2 w-[clamp(1px,0.12cqi,1.5px)] -translate-x-1/2 bg-current" />
                    </span>
                  </span>
                </summary>
                <p
                  data-preserve-size
                  className="mirbah-faq-answer pb-[clamp(6px,1.8cqi,24px)] ps-[clamp(14px,3.1cqi,40px)] pe-[clamp(4px,4cqi,56px)] text-[clamp(7.2px,1.1cqi,14px)] leading-[1.45] sm:leading-7 text-[var(--color-muted)]"
                >
                  {faq.a}
                </p>
              </details>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
