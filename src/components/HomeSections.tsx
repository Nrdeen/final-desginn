import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpen,
  Calculator,
  CalendarClock,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Crown,
  FileText,
  Flag,
  HelpCircle,
  Loader2,
  Mail,
  MapPin,
  Phone,
  Scale,
  ShieldCheck,
  Sparkles,
  Star,
  TrendingUp,
  Truck,
  User as UserIcon,
  Users,
  Wheat,
} from 'lucide-react';
import type { Breed, Listing, Region, SellerProfile } from '../types/marketplace';
import { api } from '../lib/api';
import { NEWSLETTER_POLICY_VERSION } from '../lib/newsletter-policy';
import { useI18n } from '../lib/i18n';
import { useCms } from '../lib/cms/context';
import { CONTACT_QUICK_BUILTIN_COPY } from '../lib/cms/defaults';
import { useCmsOverride, useHomeSection } from './cms/CmsPublic';
import {
  trBreedName,
  trBreedOrigin,
  trCityName,
  trRegionName,
  trSellerSpecialty,
  trUnitString,
} from '../lib/bilingual';
import { getPricingPlans } from '../lib/marketplace-tools';
import type { PageView } from '../lib/router';
import {
  HomeCategoriesSection as HomeCategoriesSectionImpl,
  type HomeCategoriesSectionProps,
} from './HomeCategoriesSection';
import { SafeImage } from './SafeImage';
import { VerifiedSellerBadge } from './VerifiedSellerBadge';
import {
  sellerAverageRating,
  sellerHasReviews,
  sellerNoReviewsLabel,
} from '../lib/seller-rating-display';
import { SellerRatingLine } from './SellerRatingLine';

export type { HomeCategoriesSectionProps };

export function HomeCategoriesSection(props: HomeCategoriesSectionProps) {
  return <HomeCategoriesSectionImpl {...props} />;
}

interface HomeStatsStripProps {
  publishedCount: number;
  verifiedBreedersCount: number;
  breedsCount: number;
  activeRegionsCount: number;
  onNavigate: (page: PageView) => void;
}

export function HomeStatsStrip({
  publishedCount,
  verifiedBreedersCount,
  breedsCount,
  activeRegionsCount,
  onNavigate,
}: HomeStatsStripProps) {
  const { isEn } = useI18n();
  const items: Array<{
    label: string;
    value: string;
    note: string;
    page: PageView;
    icon: typeof TrendingUp;
  }> = [
    {
      label: isEn ? 'Active Listings' : 'إعلانات حية متاحة',
      value: publishedCount.toLocaleString('en-US'),
      note: isEn ? 'Reviewed daily' : 'مراجعة مستمرة للصور والمواصفات',
      page: 'listings',
      icon: TrendingUp,
    },
    {
      label: isEn ? 'Verified Breeders' : 'مربون موثقون',
      value: verifiedBreedersCount.toLocaleString('en-US'),
      note: isEn ? 'Screened ranches' : 'تحقق من المراح ورقم الجوال',
      page: 'breeders',
      icon: ShieldCheck,
    },
    {
      label: isEn ? 'Pure Breeds' : 'سلالات سعودية موثقة',
      value: breedsCount.toLocaleString('en-US'),
      note: isEn ? 'Indicative SAR prices' : 'بمتوسط أسعار ومواصفات واضحة',
      page: 'breeds',
      icon: Award,
    },
    {
      label: isEn ? 'Active Regions' : 'مناطق المملكة المغطاة',
      value: activeRegionsCount.toLocaleString('en-US'),
      note: isEn ? 'Direct regional filter' : 'تواصل مباشر بدون وسطاء',
      page: 'listings',
      icon: MapPin,
    },
  ];

  return (
    <section
      aria-label={isEn ? 'Live marketplace indicators' : 'مؤشرات السوق المباشرة'}
      className="bg-[var(--color-canvas)] pb-4 sm:pb-5 border-b border-[var(--color-border)]/70"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          {items.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.label}
                type="button"
                onClick={() => onNavigate(item.page)}
                className="group text-start rounded-2xl bg-[var(--color-surface)] border border-[var(--color-border)] hover:border-[var(--color-border)]/70 p-3.5 sm:p-4 flex items-center gap-3 transition-all duration-150 hover:-translate-y-0.5 hover:shadow-sm cursor-pointer"
              >
                <span className="w-10 h-10 rounded-xl bg-[var(--color-cream)] border border-[var(--color-border)] text-[var(--color-green-ink)] group-hover:bg-[var(--color-green)] group-hover:text-[#FFFFFF] flex items-center justify-center shrink-0 transition-colors">
                  <Icon size={18} aria-hidden="true" />
                </span>
                <span className="min-w-0">
                  <span className="block font-display text-lg sm:text-xl font-extrabold text-[var(--color-ink)] tabular-nums leading-none">
                    {item.value}
                  </span>
                  <span className="mt-1 block text-xs font-bold text-[var(--color-green-ink)] truncate">
                    {item.label}
                  </span>
                  <span className="hidden sm:block mt-0.5 text-[11px] text-[var(--color-muted)] truncate">
                    {item.note}
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}

interface HomeBreedsSectionProps {
  breeds: Breed[];
  onFilterByBreed: (breedId: string) => void;
  onOpenBreedsDirectory: () => void;
}

export function HomeBreedsSection({
  breeds,
  onFilterByBreed,
  onOpenBreedsDirectory,
}: HomeBreedsSectionProps) {
  const { lang, isEn } = useI18n();
  const { docs, text, image } = useCms();
  const override = useCmsOverride();
  const section = useHomeSection('featuredBreeds');
  const DirArrow = isEn ? ArrowRight : ArrowLeft;
  const shownBreeds = breeds
    .filter((breed) => {
      const presentation = docs.catalog.breeds[breed.id];
      return presentation?.visible !== false && !presentation?.archived;
    })
    .map((breed) => {
      const presentation = docs.catalog.breeds[breed.id];
      return {
        breed,
        name: text(presentation?.name) || trBreedName(breed.name, lang),
        imageUrl: image(presentation?.image)?.src || breed.imageUrl,
      };
    });

  return (
    <section
      aria-labelledby="home-breeds-heading"
      className="bg-[var(--color-canvas)] border-y border-[var(--color-border)] py-5 sm:py-10 lg:py-14 transition-colors"
    >
      <div className="[container-type:inline-size] max-w-7xl mx-auto px-[clamp(10px,2.5cqi,32px)]">
        <div className="flex flex-row items-end justify-between gap-[clamp(6px,1.4cqi,16px)] mb-[clamp(10px,2.2cqi,28px)]">
          <div className="min-w-0">
            <h2
              id="home-breeds-heading"
              data-preserve-size
              className="souq-type-section text-[clamp(11px,2.3cqi,28px)] text-[var(--color-ink)] leading-tight"
            >
              {override(
                section?.title,
                isEn ? 'Breeds Guide & Indicative Market Prices' : 'دليل السلالات والأسعار الاسترشادية'
              )}
            </h2>
            <p
              data-preserve-size
              className="mt-[clamp(2px,0.5cqi,6px)] text-[clamp(7.5px,1.1cqi,14px)] text-[var(--color-muted)] leading-snug"
            >
              {override(
                section?.subtitle,
                isEn
                  ? 'Explore the characteristics of top Saudi livestock breeds and their indicative SAR price ranges'
                  : 'تعرّف على خصائص أشهر السلالات السعودية ومتوسطات أسعارها الاسترشادية في السوق'
              )}
            </p>
          </div>
          <button
            type="button"
            data-preserve-size
            onClick={onOpenBreedsDirectory}
            className="text-[clamp(7.5px,1.1cqi,14px)] font-semibold text-[var(--color-green-ink)] hover:underline whitespace-nowrap shrink-0 inline-flex items-center gap-[clamp(2px,0.5cqi,6px)] cursor-pointer"
          >
            <span>
              {isEn ? 'Full Guide' : 'استعراض الدليل'}
            </span>
            <DirArrow className="w-[clamp(9px,1.2cqi,15px)] h-[clamp(9px,1.2cqi,15px)]" aria-hidden="true" />
          </button>
        </div>

        <div className="grid grid-cols-5 gap-[clamp(4px,1.3cqi,16px)]">
          {shownBreeds.map(({ breed, name: bName, imageUrl }) => {
            return (
              <article
                key={breed.id}
                className="[container-type:inline-size] group bg-[var(--color-surface)] rounded-[clamp(6px,5cqi,12px)] border border-[var(--color-border)] overflow-hidden flex flex-col transition-all duration-200 hover:-translate-y-0.5 hover:border-[var(--color-border)]/70 hover:shadow-md min-w-0"
              >
                <div className="aspect-[4/3] bg-[var(--color-cream)] overflow-hidden">
                  <SafeImage
                    src={imageUrl}
                    alt={bName}
                    width={800}
                    height={597}
                    loading="lazy"
                    className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                  />
                </div>
                <div className="p-[clamp(4px,6.8cqi,16px)] flex-1 flex flex-col justify-between gap-[clamp(4px,5cqi,12px)] min-w-0">
                  <div className="min-w-0">
                    <p
                      data-preserve-size
                      className="text-[clamp(5.2px,4.8cqi,11px)] text-[var(--color-muted)] truncate leading-tight"
                    >
                      {trBreedOrigin(breed.origin, lang)}
                    </p>
                    <h3
                      data-preserve-size
                      className="font-display text-[clamp(7px,7cqi,16px)] font-extrabold text-[var(--color-ink)] mt-[clamp(1px,1cqi,2px)] truncate leading-tight"
                    >
                      {bName}
                    </h3>
                    <p
                      data-preserve-size
                      className="mt-[clamp(2px,2.5cqi,6px)] font-display text-[clamp(5.8px,6cqi,14px)] font-extrabold text-[var(--color-green-ink)] tabular-nums truncate leading-tight"
                    >
                      {trUnitString(breed.priceRangeSar, lang)}
                    </p>
                  </div>
                  <button
                    type="button"
                    data-preserve-size
                    onClick={() => onFilterByBreed(breed.id)}
                    className="rifad-hero-focus h-[clamp(16px,14cqi,36px)] pt-[clamp(3px,4cqi,10px)] border-t border-[var(--color-border)]/70 text-[clamp(5.5px,5.2cqi,12px)] font-semibold text-[var(--color-green-ink)] hover:underline text-start inline-flex items-center justify-between gap-1 cursor-pointer min-w-0"
                  >
                    <span className="truncate">
                      {isEn ? `${bName}` : `${bName}`}
                    </span>
                    <DirArrow className="w-[clamp(7px,5.5cqi,13px)] h-[clamp(7px,5.5cqi,13px)] shrink-0" aria-hidden="true" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}

interface HomeBreedersSectionProps {
  verifiedSellers: SellerProfile[];
  otherSellers: SellerProfile[];
  onSelectSeller: (sellerId: string) => void;
  onOpenBreedersDirectory: () => void;
  onOpenPricing?: () => void;
  onOpenBreedsGuide?: () => void;
  showOtherSellers?: boolean;
}

export function HomeBreedersSection({
  verifiedSellers,
  otherSellers,
  onSelectSeller,
  onOpenBreedersDirectory,
  onOpenPricing,
  onOpenBreedsGuide,
  showOtherSellers = true,
}: HomeBreedersSectionProps) {
  const { lang, isEn } = useI18n();
  const override = useCmsOverride();
  const breedersSection = useHomeSection('featuredBreeders');
  const DirArrow = isEn ? ArrowRight : ArrowLeft;
  const totalBreedersCount = showOtherSellers
    ? verifiedSellers.length + otherSellers.length
    : verifiedSellers.length;

  return (
    <section
      aria-labelledby="home-breeders-heading"
      className="bg-[var(--color-canvas)] border-y border-[var(--color-border)] py-5 sm:py-11 lg:py-16 transition-colors"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        {/* Modern Editorial Header */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5 pb-6 border-b border-[var(--color-border)]">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 text-xs font-bold text-[var(--color-green-ink)] mb-2">
              <Award size={15} className="text-[var(--color-gold)]" aria-hidden="true" />
              <span>{isEn ? 'Verified Ranches & Breeders' : 'مراحات ومربّون معتمدون'}</span>
            </div>
            <h2
              id="home-breeders-heading"
              className="souq-type-section text-[var(--color-ink)] tracking-tight"
            >
              {override(
                breedersSection?.title,
                isEn ? 'Trusted Breeders Across Saudi Arabia' : 'نخبة المربين الموثقين في المملكة'
              )}
            </h2>
            <p className="mt-1.5 text-sm text-[var(--color-muted)] leading-relaxed">
              {override(
                breedersSection?.subtitle,
                isEn
                  ? 'Explore verified ranches, authentic buyer ratings, and livestock specializations directly.'
                  : 'مراحات وحسابات موثقة بتقييمات حقيقية وخبرة ميدانية في تربية السلالات السعودية الأصيلة.'
              )}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onOpenBreedersDirectory}
              className="min-h-[28px] sm:min-h-[42px] inline-flex items-center gap-1 sm:gap-2 px-2.5 sm:px-4 py-1 sm:py-2 rounded-md sm:rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] hover:border-[var(--color-border)] hover:bg-[var(--color-surface-warm)] text-[var(--color-ink)] text-[10px] sm:text-sm font-bold whitespace-nowrap transition-colors cursor-pointer shadow-2xs"
            >
              <span>
                {isEn
                  ? `All Breeders (${totalBreedersCount})`
                  : `دليل المربين (${totalBreedersCount})`}
              </span>
              <DirArrow className="w-3 h-3 sm:w-[15px] sm:h-[15px] shrink-0" aria-hidden="true" />
            </button>

            {onOpenBreedsGuide ? (
              <button
                type="button"
                onClick={onOpenBreedsGuide}
                className="min-h-[28px] sm:min-h-[42px] inline-flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-4 py-1 sm:py-2 rounded-md sm:rounded-xl bg-[var(--color-green)] hover:bg-[var(--color-green-hover)] text-white text-[10px] sm:text-sm font-bold whitespace-nowrap transition-colors cursor-pointer shadow-xs"
              >
                <TrendingUp className="w-3 h-3 sm:w-[15px] sm:h-[15px] text-[var(--color-gold)] shrink-0" aria-hidden="true" />
                <span>{isEn ? 'Seasonal Price Index' : 'مؤشر الأسعار الموسمي'}</span>
              </button>
            ) : (
              onOpenPricing && (
                <button
                  type="button"
                  onClick={onOpenPricing}
                  className="min-h-[28px] sm:min-h-[42px] inline-flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-4 py-1 sm:py-2 rounded-md sm:rounded-xl bg-[var(--color-green)] hover:bg-[var(--color-green-hover)] text-white text-[10px] sm:text-sm font-bold whitespace-nowrap transition-colors cursor-pointer shadow-xs"
                >
                  <span>{isEn ? 'Breeder Plans & Pricing' : 'باقات المربين والأسعار'}</span>
                </button>
              )
            )}
          </div>
        </div>

        {/* Verified Breeder Cards */}
        {verifiedSellers.length === 0 ? (
          <div className="bg-[var(--color-surface)] border border-[var(--color-border)] rounded-2xl p-5 sm:p-8 text-center">
            <p className="text-sm font-semibold text-[var(--color-ink)]">
              {isEn
                ? 'No verified breeders are currently displayed.'
                : 'لا يوجد مربون موثقون معروضون حالياً.'}
            </p>
            <button
              type="button"
              onClick={onOpenBreedersDirectory}
              className="mt-3 text-xs font-bold text-[var(--color-green-ink)] hover:underline cursor-pointer"
            >
              {isEn ? 'Browse Breeders Directory' : 'استعراض دليل المربين'}
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-3 gap-[clamp(5px,1.8cqi,24px)]">
            {verifiedSellers.slice(0, 6).map((seller) => {
              const monogram = seller.displayName.trim().charAt(0) || 'م';
              return (
                <article
                  key={seller.userId}
                  className="[container-type:inline-size] group bg-[var(--color-surface)] text-[var(--color-ink)] rounded-[clamp(7px,4.5cqi,16px)] p-[clamp(6px,6cqi,24px)] shadow-[0_6px_22px_-16px_rgba(61,46,32,0.18)] dark:shadow-[0_6px_22px_-16px_rgba(0,0,0,0.5)] border border-[var(--color-border)] hover:border-[var(--color-gold)]/55 flex flex-col justify-between gap-[clamp(6px,5cqi,20px)] transition-all duration-200 hover:-translate-y-1 hover:shadow-[0_18px_36px_-18px_rgba(61,46,32,0.22)] dark:hover:shadow-[0_18px_36px_-18px_rgba(0,0,0,0.65)] min-w-0"
                >
                  <div className="min-w-0">
                    <div className="flex items-start gap-[clamp(4px,3.2cqi,12px)] min-w-0">
                      <div
                        data-preserve-size
                        aria-hidden="true"
                        className="w-[clamp(18px,11.5cqi,44px)] h-[clamp(18px,11.5cqi,44px)] rounded-[clamp(4px,3cqi,12px)] bg-gradient-to-br from-[#3D2E20] to-[#5F4527] text-[#F3E8D3] font-display text-[clamp(8px,4.8cqi,18px)] font-extrabold flex items-center justify-center shrink-0 ring-1 ring-[var(--color-gold)]/45"
                      >
                        {monogram}
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-[clamp(2px,1.5cqi,6px)]">
                          <h3
                            data-preserve-size
                            className="font-display text-[clamp(7.5px,4.6cqi,18px)] font-extrabold text-[var(--color-ink)] leading-snug truncate"
                          >
                            {seller.displayName}
                          </h3>
                          <span className="hidden sm:inline-flex">
                            <VerifiedSellerBadge variant="badge" />
                          </span>
                        </div>

                        <div
                          data-preserve-size
                          className="mt-[clamp(1px,1cqi,4px)] flex flex-wrap items-center gap-[clamp(2px,1.5cqi,6px)] text-[clamp(6px,3.2cqi,12px)]"
                        >
                          <span className="hidden sm:inline-flex">
                            <SellerRatingLine seller={seller} isEn={isEn} />
                          </span>
                          <span className="text-[var(--color-muted)] font-semibold truncate">
                            {trCityName(seller.city, lang)}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="mt-[clamp(5px,4cqi,16px)] pt-[clamp(4px,3.5cqi,14px)] border-t border-[var(--color-border)]/70 space-y-[clamp(2px,1.5cqi,6px)]">
                      <p
                        data-preserve-size
                        className="text-[clamp(6.2px,3.3cqi,12px)] font-bold text-[var(--color-green-ink)] truncate"
                      >
                        {isEn ? 'Specialty: ' : 'التخصص: '}
                        <span className="text-[var(--color-ink)] font-semibold">
                          {trSellerSpecialty(seller.specialty, lang)}
                        </span>
                      </p>
                      <p
                        data-preserve-size
                        className="text-[clamp(6.2px,3.4cqi,13px)] text-[var(--color-muted)] leading-snug sm:leading-relaxed line-clamp-2"
                      >
                        {seller.bio}
                      </p>
                    </div>
                  </div>

                  <div className="pt-[clamp(4px,3.5cqi,14px)] border-t border-[var(--color-border)]/80 flex items-center justify-between gap-[clamp(3px,2.4cqi,12px)] text-[clamp(6px,3.2cqi,12px)] font-semibold min-w-0">
                    <div
                      data-preserve-size
                      className="flex items-center gap-[clamp(3px,2.2cqi,10px)] flex-nowrap min-w-0 overflow-hidden"
                    >
                      <span className="inline-flex items-center gap-[clamp(1px,1cqi,4px)] text-[var(--color-ink)] tabular-nums whitespace-nowrap">
                        <FileText className="text-[var(--color-green-ink)] w-[clamp(7px,3.6cqi,14px)] h-[clamp(7px,3.6cqi,14px)] shrink-0" aria-hidden="true" />
                        <span>
                          {isEn ? `${seller.totalSales}` : `${seller.totalSales} بيعة`}
                        </span>
                      </span>

                      <span className="w-px h-[clamp(7px,3.2cqi,14px)] bg-[var(--color-border)] shrink-0" aria-hidden="true" />

                      <span className="inline-flex items-center gap-[clamp(1px,1cqi,4px)] text-[var(--color-ink)] tabular-nums truncate">
                        <Users className="text-[var(--color-green-ink)] w-[clamp(7px,3.6cqi,14px)] h-[clamp(7px,3.6cqi,14px)] shrink-0" aria-hidden="true" />
                        <span className="truncate">
                          {isEn ? `${seller.yearsExperience}y` : `${seller.yearsExperience} س`}
                        </span>
                      </span>
                    </div>

                    <button
                      type="button"
                      data-preserve-size
                      onClick={() => onSelectSeller(seller.userId)}
                      className="rifad-hero-focus inline-flex items-center gap-[clamp(2px,1.4cqi,6px)] h-[clamp(17px,9.6cqi,36px)] px-[clamp(5px,3cqi,12px)] rounded-[clamp(4px,2.2cqi,8px)] bg-[var(--color-cream)] group-hover:bg-[var(--color-green)] group-hover:text-white text-[var(--color-green-ink)] text-[clamp(6px,3.2cqi,12px)] font-bold transition-colors shrink-0 cursor-pointer whitespace-nowrap"
                    >
                      <span>{isEn ? 'Profile' : 'المراح'}</span>
                      <DirArrow className="w-[clamp(7px,3.5cqi,14px)] h-[clamp(7px,3.5cqi,14px)] shrink-0" aria-hidden="true" />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {/* Other (Unverified / Pending) Sellers — hidden on streamlined homepage when showOtherSellers is false */}
        {showOtherSellers && otherSellers.length > 0 && (
          <div className="pt-7 border-t border-[var(--color-border)]">
            <div className="mb-4">
              <h3 className="font-display text-lg font-bold text-[var(--color-ink)]">
                {isEn ? 'Other Breeders & Sellers in the Market' : 'مربون وبائعون آخرون في السوق'}
              </h3>
              <p className="mt-0.5 text-xs sm:text-sm text-[var(--color-muted)]">
                {isEn
                  ? 'Registered seller accounts you can browse while their official verification is not yet completed'
                  : 'حسابات مسجلة يمكنك تصفح مراحاتها وإعلاناتها، ولم تُستكمل إجراءات توثيقها المعتمدة بعد'}
              </p>
            </div>

            <div className="grid grid-cols-3 gap-[clamp(5px,1.6cqi,20px)]">
              {otherSellers.map((seller) => (
                <article
                  key={seller.userId}
                  className="[container-type:inline-size] bg-[var(--color-surface-warm)] text-[var(--color-ink)] rounded-[clamp(7px,3.2cqi,12px)] border border-[var(--color-border)] p-[clamp(6px,5.2cqi,20px)] flex flex-col justify-between gap-[clamp(5px,4cqi,16px)] min-w-0"
                >
                  <div className="min-w-0">
                    <div
                      data-preserve-size
                      className="flex items-center justify-between gap-1 text-[clamp(5.8px,3.2cqi,12px)] text-[var(--color-muted)]"
                    >
                      <span className="truncate">{trCityName(seller.city, lang)}</span>
                      <span className="hidden sm:inline text-[clamp(5.5px,2.9cqi,11px)] font-medium text-[var(--color-muted)] truncate">
                        {seller.verificationStatus === 'Pending'
                          ? isEn
                            ? 'Pending'
                            : 'قيد المراجعة'
                          : isEn
                          ? 'Unverified'
                          : 'غير موثق بعد'}
                      </span>
                    </div>
                    <h4
                      data-preserve-size
                      className="mt-[clamp(2px,2cqi,8px)] font-display text-[clamp(7.5px,4.6cqi,18px)] font-bold text-[var(--color-ink)] truncate leading-snug"
                    >
                      {seller.displayName}
                    </h4>
                    <p
                      data-preserve-size
                      className="mt-[clamp(2px,1.5cqi,6px)] text-[clamp(6.2px,3.4cqi,14px)] text-[var(--color-muted)] line-clamp-2 leading-snug"
                    >
                      {seller.bio}
                    </p>
                  </div>

                  <div className="pt-[clamp(4px,3cqi,12px)] border-t border-[var(--color-border)] flex items-center justify-between text-[clamp(6px,3.1cqi,12px)] gap-1 min-w-0">
                    <span
                      data-preserve-size
                      className="text-[var(--color-muted)] tabular-nums inline-flex items-center gap-1 truncate"
                    >
                      <Star
                        className="text-[var(--color-gold)] fill-[var(--color-gold)] w-[clamp(7px,3.4cqi,13px)] h-[clamp(7px,3.4cqi,13px)] shrink-0"
                        aria-hidden="true"
                      />
                      {sellerHasReviews(seller) && sellerAverageRating(seller) !== null ? (
                        <span className="font-bold text-[var(--color-ink)]">{sellerAverageRating(seller)!.toFixed(1)}</span>
                      ) : (
                        <span className="font-semibold text-[var(--color-muted)] truncate">
                          {isEn ? `${seller.totalSales} sales` : `${seller.totalSales} بيعة`}
                        </span>
                      )}
                    </span>
                    <button
                      type="button"
                      data-preserve-size
                      onClick={() => onSelectSeller(seller.userId)}
                      className="rifad-hero-focus h-[clamp(16px,8.5cqi,34px)] px-[clamp(3px,2cqi,8px)] font-semibold text-[var(--color-green-ink)] hover:underline shrink-0 cursor-pointer whitespace-nowrap"
                    >
                      {isEn ? 'View' : 'ملف المربي'}
                    </button>
                  </div>
                </article>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

interface HomeTrustSectionProps {
  onOpenBreedersDirectory: () => void;
  onAddListing: () => void;
}

export function HomeTrustSection({
  onOpenBreedersDirectory,
  onAddListing,
}: HomeTrustSectionProps) {
  const { isEn } = useI18n();
  const [roleTrack, setRoleTrack] = useState<'buyer' | 'seller'>('buyer');

  const steps =
    roleTrack === 'buyer'
      ? [
          {
            num: '01',
            title: isEn ? 'Filter by Breed, Region & Budget' : 'اختر السلالة والمنطقة والميزانية',
            body: isEn
              ? 'Compare listings by age in months, weight, vaccination status, and seasonal SAR index.'
              : 'قارن الإعلانات حسب العمر بالأشهر، الوزن التقريبي، حالة التحصين، ومؤشر الأسعار الموسمي.',
          },
          {
            num: '02',
            title: isEn ? 'Inspect Photos & Ask Directly' : 'تواصل مباشر مع المربي والمعاينة',
            body: isEn
              ? 'Message verified breeders in-app, inspect herd videos, or ask public spec questions.'
              : 'راسل المربي مباشرة عبر الرسائل الفورية أو التعليقات وشاهد الصور والفيديو قبل الاتفاق.',
          },
          {
            num: '03',
            title: isEn ? 'Coordinate Direct Purchase & Transport' : 'اتفق مباشرة واطلب النقل',
            body: isEn
              ? 'Communicate directly with the breeder to finalize details and arrange safe delivery across 13 Saudi regions.'
              : 'تواصل مباشرة مع المربي لإتمام التفاصيل، ونسّق الاستلام أو اطلب ناقلة مواشي مجهزة إلى مدينتك.',
          },
        ]
      : [
          {
            num: '01',
            title: isEn ? 'Add Structured Livestock Specs' : 'أضف إعلانك بمواصفات واضحة',
            body: isEn
              ? 'Enter breed, head count, age, weight, vaccination, and clear real photos in minutes.'
              : 'سجّل السلالة والعدد والعمر والوزن وحالة التحصين مع صور حقيقية واضحة خلال دقائق.',
          },
          {
            num: '02',
            title: isEn ? 'Moderation & Verification Badge' : 'المراجعة الإدارية وتوثيق المراح',
            body: isEn
              ? 'Listings undergo quality review; verified ranches earn the trusted green badge.'
              : 'يمر الإعلان بمراجعة لضمان المصداقية، وتمنح شارة «مربي موثق» للمراحات المعتمدة.',
          },
          {
            num: '03',
            title: isEn ? 'Communicate Directly & Settle 1% Upon Sale' : 'تواصل مباشر وسدّد 1% بعد البيع',
            body: isEn
              ? 'Reply to serious buyer messages in your dashboard with zero upfront posting fees.'
              : 'أدر محادثاتك واستفسارات المشترين من لوحتك؛ النشر مجاني والعمولة 1% تُستحق بعد إتمام البيع فقط.',
          },
        ];

  const pillars = [
    {
      icon: ClipboardCheck,
      title: isEn
        ? 'Listing Moderation & Complete Specs'
        : 'مراجعة الإعلانات واكتمال المواصفات',
      body: isEn
        ? 'Every new listing undergoes moderation to verify photo clarity and accurate core details: breed, age in months, approximate weight, vaccination status, and SAR price.'
        : 'يمر كل إعلان جديد بمراجعة إدارية للتأكد من وضوح الصور ومطابقة البيانات الأساسية: السلالة، العمر بالأشهر، الوزن التقريبي، حالة التحصين، والسعر بالريال السعودي.',
    },
    {
      icon: ShieldCheck,
      title: isEn
        ? 'Verified Breeder Account Screening'
        : 'توثيق حسابات المربين المعتمدين',
      body: isEn
        ? 'The "Verified Breeder" badge is granted only after platform administrators verify ranch details and mobile number, separating verified ranches from unverified accounts.'
        : 'يُمنح شعار «مربي موثق» فقط بعد تحقق إدارة المنصة من طلب التوثيق وبيانات المراح ورقم الجوال، مع فصل واضح بين الحسابات الموثقة والحسابات قيد المراجعة.',
    },
    {
      icon: Flag,
      title: isEn
        ? 'Direct Communication & Reporting System'
        : 'تواصل مباشر ونظام إبلاغ فعّال',
      body: isEn
        ? 'Chat directly via in-app messages, WhatsApp, or phone, and ask public questions with the breeder—backed by instant moderation reporting on any suspicious or non-compliant listing.'
        : 'أجرِ محادثاتك المباشرة أو استفسر في التعليقات مع المربي عبر الدردشة أو واتساب أو الاتصال، مع إمكانية الإبلاغ الفوري عن أي إعلان أو تعليق مخالف لمراجعته.',
    },
  ];

  return (
    <section
      aria-labelledby="home-trust-heading"
      className="bg-[var(--color-canvas)] border-y border-[var(--color-border)] py-8 sm:py-10 lg:py-14 transition-colors"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="max-w-2xl">
            <p className="text-xs font-bold text-[var(--color-green-ink)] mb-1">
              {isEn ? 'How It Works & Safety Standards' : 'كيف يعمل السوق ومعايير الموثوقية'}
            </p>
            <h2
              id="home-trust-heading"
              className="souq-type-section text-[var(--color-ink)]"
            >
              {isEn
                ? 'Clear Steps & Trust Standards on RIFAD'
                : 'رحلة واضحة ومعايير أمان موثوقة في رِفاد'}
            </h2>
            <p className="mt-1.5 text-sm text-[var(--color-muted)] leading-relaxed">
              {isEn
                ? 'Structured procedures connecting Saudi livestock breeders and buyers directly with full spec transparency'
                : 'إجراءات منظمة تربط المربين والمشترين داخل المملكة مباشرة مع شفافية كاملة في المواصفات والأسعار'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <div
              role="tablist"
              aria-label={isEn ? 'Marketplace journey mode' : 'اختيار رحلة المشتري أو البائع'}
              className="inline-flex items-center p-1 rounded-xl bg-[var(--color-canvas)] border border-[var(--color-border)]"
            >
              <button
                type="button"
                role="tab"
                aria-selected={roleTrack === 'buyer'}
                onClick={() => setRoleTrack('buyer')}
                className={`min-h-[36px] px-3.5 py-1 rounded-lg text-xs font-bold whitespace-nowrap cursor-pointer transition-colors ${
                  roleTrack === 'buyer'
                    ? 'bg-[var(--color-green)] text-white'
                    : 'text-[var(--color-muted)] hover:text-[var(--color-ink)]'
                }`}
              >
                {isEn ? 'For Buyers' : 'رحلة المشتري'}
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={roleTrack === 'seller'}
                onClick={() => setRoleTrack('seller')}
                className={`min-h-[36px] px-3.5 py-1 rounded-lg text-xs font-bold whitespace-nowrap cursor-pointer transition-colors ${
                  roleTrack === 'seller'
                    ? 'bg-[var(--color-green)] text-white'
                    : 'text-[var(--color-muted)] hover:text-[var(--color-ink)]'
                }`}
              >
                {isEn ? 'For Breeders' : 'رحلة المربي والبائع'}
              </button>
            </div>
            <button
              type="button"
              onClick={onAddListing}
              className="min-h-[28px] sm:min-h-[42px] px-2.5 sm:px-4 py-1 sm:py-2 rounded-md sm:rounded-xl bg-[var(--color-green)] hover:bg-[var(--color-green-hover)] text-white text-[10px] sm:text-xs font-bold transition-colors cursor-pointer whitespace-nowrap"
            >
              {isEn ? 'Post Your Listing' : 'انشر إعلانك الآن'}
            </button>
          </div>
        </div>

        {/* 3 Interactive Buyer/Seller Steps */}
        <div className="[container-type:inline-size] grid grid-cols-3 gap-[clamp(5px,1.3cqi,16px)]">
          {steps.map((step) => (
            <div
              key={step.num}
              className="[container-type:inline-size] rounded-[clamp(7px,4cqi,16px)] border border-[var(--color-border)] bg-[var(--color-cream)]/45 p-[clamp(6px,5.2cqi,20px)] flex flex-col items-start gap-[clamp(2px,2cqi,8px)] min-w-0"
            >
              <span
                data-preserve-size
                className="font-display text-[clamp(9px,5.4cqi,20px)] font-extrabold text-[var(--color-gold)] tabular-nums block shrink-0 leading-none"
              >
                {step.num}
              </span>
              <div className="min-w-0 space-y-[clamp(2px,1.8cqi,8px)]">
                <h3
                  data-preserve-size
                  className="font-display text-[clamp(7.2px,4.2cqi,16px)] font-extrabold text-[var(--color-ink)] leading-snug"
                >
                  {step.title}
                </h3>
                <p
                  data-preserve-size
                  className="text-[clamp(6.2px,3.6cqi,14px)] text-[var(--color-muted)] leading-snug sm:leading-relaxed"
                >
                  {step.body}
                </p>
              </div>
            </div>
          ))}
        </div>

        {/* 3 Core Trust Pillars */}
        <div className="[container-type:inline-size] grid grid-cols-3 gap-[clamp(5px,1.6cqi,20px)] pt-1 md:pt-2">
          {pillars.map((pillar) => {
            const Icon = pillar.icon;
            return (
              <div
                key={pillar.title}
                className="[container-type:inline-size] bg-[var(--color-canvas)] rounded-[clamp(7px,3.2cqi,12px)] border border-[var(--color-border)] p-[clamp(6px,5.2cqi,20px)] flex flex-col gap-[clamp(3px,2.5cqi,10px)] min-w-0"
              >
                <div className="flex flex-row items-center gap-[clamp(4px,2.6cqi,10px)] min-w-0">
                  <div className="flex w-[clamp(18px,9.5cqi,36px)] h-[clamp(18px,9.5cqi,36px)] rounded-[clamp(4px,2.6cqi,12px)] bg-[var(--color-surface)] border border-[var(--color-border)] items-center justify-center text-[var(--color-green-ink)] shrink-0">
                    <Icon className="w-[clamp(9px,4.8cqi,18px)] h-[clamp(9px,4.8cqi,18px)]" aria-hidden="true" />
                  </div>
                  <h3
                    data-preserve-size
                    className="font-display text-[clamp(7.2px,4.2cqi,16px)] font-bold text-[var(--color-ink)] leading-snug min-w-0"
                  >
                    {pillar.title}
                  </h3>
                </div>
                <p
                  data-preserve-size
                  className="text-[clamp(6.2px,3.6cqi,14px)] text-[var(--color-muted)] leading-snug sm:leading-relaxed"
                >
                  {pillar.body}
                </p>
              </div>
            );
          })}
        </div>

        <div className="flex justify-center pt-1">
          <button
            type="button"
            onClick={onOpenBreedersDirectory}
            className="w-auto sm:w-auto min-h-[28px] sm:min-h-[40px] md:min-h-[42px] px-3 sm:px-5 py-1 sm:py-2 rounded-md sm:rounded-xl border border-[var(--color-border)] bg-[var(--color-canvas)] hover:border-[var(--color-border)] text-[10px] sm:text-[12.5px] md:text-xs font-bold text-[var(--color-green-ink)] transition-colors cursor-pointer"
          >
            {isEn ? 'Explore Verified Breeders & FAQ' : 'استعراض المربين الموثقين والأسئلة الشائعة'}
          </button>
        </div>
      </div>
    </section>
  );
}

interface HomeRegionsSectionProps {
  regions: Region[];
  publishedListings: Listing[];
  onFilterByRegion: (regionId: string) => void;
  onBrowseAll: () => void;
}

export function HomeRegionsSection({
  regions,
  publishedListings,
  onFilterByRegion,
  onBrowseAll,
}: HomeRegionsSectionProps) {
  const { lang, isEn } = useI18n();
  const DirArrow = isEn ? ArrowRight : ArrowLeft;

  const regionCards = useMemo(() => {
    return regions
      .map((reg) => {
        const matching = publishedListings.filter((l) => l.regionId === reg.id);
        const cities = Array.from(
          new Set(matching.map((l) => l.city.trim()).filter(Boolean))
        ).slice(0, 3);
        return {
          reg,
          count: matching.length,
          cities,
        };
      })
      .sort((a, b) => b.count - a.count || a.reg.name.localeCompare(b.reg.name, 'ar'))
      .slice(0, 8);
  }, [regions, publishedListings]);

  if (regionCards.length === 0) return null;

  return (
    <section
      aria-labelledby="home-regions-heading"
      className="bg-[var(--color-canvas)] border-b border-[var(--color-border)] py-5 sm:py-10 lg:py-14 transition-colors"
    >
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 space-y-3 sm:space-y-6">
        <div className="flex flex-row items-end justify-between gap-2 sm:gap-4">
          <div className="max-w-2xl min-w-0">
            <p className="inline-flex items-center gap-1 sm:gap-1.5 text-[10px] sm:text-xs font-bold text-[var(--color-green-ink)] mb-0.5 sm:mb-1">
              <MapPin size={11} className="sm:w-[14px] sm:h-[14px] text-[var(--color-gold)] shrink-0" aria-hidden="true" />
              <span className="truncate">{isEn ? 'Regional Coverage Across the Kingdom' : 'التوزيع الجغرافي في مناطق المملكة'}</span>
            </p>
            <h2
              id="home-regions-heading"
              className="souq-type-section text-[15px] sm:text-inherit text-[var(--color-ink)]"
            >
              {isEn ? 'Browse Livestock by Saudi Region' : 'استكشف المواشي حسب المنطقة'}
            </h2>
            <p className="mt-0.5 sm:mt-1.5 text-[10px] sm:text-sm text-[var(--color-muted)] leading-snug line-clamp-2">
              {isEn
                ? 'Jump straight to active livestock listings nearest to your city or ranch route'
                : 'انتقل مباشرة إلى الإعلانات النشطة في منطقتك وتعرّف على المدن والمراحات المتوفرة'}
            </p>
          </div>
          <button
            type="button"
            onClick={onBrowseAll}
            className="text-[10px] sm:text-sm font-bold text-[var(--color-green-ink)] hover:underline inline-flex items-center gap-1 sm:gap-1.5 cursor-pointer shrink-0 whitespace-nowrap"
          >
            <span className="sm:hidden">{isEn ? 'All' : 'الكل'}</span>
            <span className="hidden sm:inline">{isEn ? 'Browse All Regions' : 'عرض كافة المناطق والإعلانات'}</span>
            <DirArrow size={12} className="sm:w-[15px] sm:h-[15px]" aria-hidden="true" />
          </button>
        </div>

        <div className="[container-type:inline-size] grid grid-cols-4 gap-[clamp(4px,1.3cqi,16px)]">
          {regionCards.map(({ reg, count, cities }) => (
            <button
              key={reg.id}
              type="button"
              onClick={() => onFilterByRegion(reg.id)}
              className="[container-type:inline-size] group text-start rounded-[clamp(6px,5cqi,16px)] border border-[var(--color-border)] bg-[var(--color-canvas)] hover:bg-[var(--color-cream)]/70 hover:border-[var(--color-border)] p-[clamp(5px,5.6cqi,16px)] flex flex-col justify-between gap-[clamp(4px,4cqi,12px)] transition-all duration-150 hover:-translate-y-0.5 cursor-pointer min-w-0"
            >
              <div className="flex items-start justify-between gap-[clamp(3px,2.5cqi,8px)] min-w-0">
                <div className="min-w-0">
                  <h3
                    data-preserve-size
                    className="font-display text-[clamp(6.8px,5.6cqi,16px)] font-extrabold text-[var(--color-ink)] group-hover:text-[var(--color-green-ink)] truncate leading-tight"
                  >
                    {trRegionName(reg.name, lang)}
                  </h3>
                  <p
                    data-preserve-size
                    className="mt-[clamp(1px,1cqi,2px)] text-[clamp(5.2px,4cqi,11px)] text-[var(--color-muted)] truncate leading-tight"
                  >
                    {cities.length > 0
                      ? cities.map((c) => trCityName(c, lang)).join(' · ')
                      : isEn
                      ? 'All cities'
                      : 'كافة المدن'}
                  </p>
                </div>
                <span className="w-[clamp(14px,11cqi,32px)] h-[clamp(14px,11cqi,32px)] rounded-[clamp(4px,3cqi,8px)] bg-[var(--color-surface)] border border-[var(--color-border)] text-[var(--color-green-ink)] group-hover:bg-[var(--color-green)] group-hover:text-[#FFFFFF] flex items-center justify-center shrink-0 transition-colors">
                  <MapPin className="w-[clamp(7px,5.2cqi,15px)] h-[clamp(7px,5.2cqi,15px)]" aria-hidden="true" />
                </span>
              </div>

              <div
                data-preserve-size
                className="pt-[clamp(3px,3.2cqi,10px)] border-t border-[var(--color-border)]/70 flex items-center justify-between gap-1 text-[clamp(5.6px,4.2cqi,12px)] min-w-0"
              >
                <span className="font-bold text-[var(--color-green-ink)] tabular-nums truncate">
                  {count > 0
                    ? isEn
                      ? `${count} active`
                      : `${count} نشط`
                    : isEn
                    ? 'Browse'
                    : 'تصفح'}
                </span>
                <DirArrow
                  className="w-[clamp(7px,4.5cqi,13px)] h-[clamp(7px,4.5cqi,13px)] text-[var(--color-muted)] group-hover:text-[var(--color-green-ink)] transition-colors shrink-0"
                  aria-hidden="true"
                />
              </div>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}

interface HomeServicesSectionProps {
  onNavigate: (page: PageView) => void;
}

export function HomeServicesSection({ onNavigate }: HomeServicesSectionProps) {
  const { isEn } = useI18n();
  const override = useCmsOverride();
  const servicesSection = useHomeSection('servicesTools');
  const DirArrow = isEn ? ArrowRight : ArrowLeft;
  const services = [
    {
      icon: Truck,
      kicker: isEn ? 'Logistics & Estimate' : 'لوجستيات وتقدير التكلفة',
      title: isEn ? 'Transport Cost Calculator' : 'حاسبة تكلفة نقل المواشي',
      desc: isEn
        ? 'Estimate carrier fees between Saudi regions by distance, head count, truck class, and vet care.'
        : 'احسب التكلفة التقديرية لشحن المواشي بين مدن المملكة حسب المسافة وعدد الرؤوس ونوع الناقلة.',
      cta: isEn ? 'Calculate Transport' : 'احسب تكلفة النقل',
      target: 'transport' as PageView,
    },
    {
      icon: Wheat,
      kicker: isEn ? 'Herd Nutrition' : 'اقتصاديات القطيع',
      title: isEn ? 'Feed & Fattening Planner' : 'مخطط الأعلاف والتسمين',
      desc: isEn
        ? 'Calculate daily & monthly barley sacks, alfalfa bales, and per-head monthly feed budget in SAR.'
        : 'قدّر استهلاك القطيع الشهري من أكياس الشعير وبالات البرسيم والتكلفة الشهرية لكل رأس.',
      cta: isEn ? 'Plan Feed Budget' : 'احسب تكلفة الأعلاف',
      target: 'feed' as PageView,
    },
    {
      icon: Calculator,
      kicker: isEn ? 'Instant Calculator' : 'أداة حساب فورية',
      title: isEn ? 'Smart Feast Calculator' : 'حاسبة الولائم الذكية',
      desc: isEn
        ? 'Estimate ideal head count, clean meat weight, rice kg, and SAR budget based on guest count.'
        : 'قدّر عدد الرؤوس المناسب وكمية اللحم والأرز والتكلفة التقديرية حسب عدد ضيوفك.',
      cta: isEn ? 'Open Calculator' : 'افتح الحاسبة',
      target: 'feast' as PageView,
    },
    {
      icon: Scale,
      kicker: isEn ? 'Carcass Yield' : 'التصافي والأوزان',
      title: isEn ? 'Weights & Yield Tool' : 'حاسبة الأوزان والتصافي',
      desc: isEn
        ? 'Compare dressed carcass yield and boneless clean meat percentages across Saudi breeds.'
        : 'احسب نسبة التصافي وصافي اللحم المتوقع مقارنة بالوزن الحي وسعر الكيلو في السوق.',
      cta: isEn ? 'Calculate Yield' : 'احسب الأوزان',
      target: 'weights' as PageView,
    },
    {
      icon: CalendarClock,
      kicker: isEn ? 'Herd Breeding' : 'رعاية القطيع',
      title: isEn ? 'Gestation & Due Date Calculator' : 'حاسبة الحمل وموعد الولادة',
      desc: isEn
        ? 'Calculate expected delivery dates, veterinary safety windows, and vaccination timelines.'
        : 'احسب موعد الولادة المتوقع وجدول التحصينات البيطرية وفترة الأمان للأمهات.',
      cta: isEn ? 'Open Gestation Tool' : 'احسب موعد الولادة',
      target: 'gestation' as PageView,
    },
    {
      icon: ShieldCheck,
      kicker: isEn ? 'Field Services' : 'الخدمات الميدانية',
      title: isEn ? 'Request Transport & Vet Care' : 'طلب نقل أو فحص بيطري',
      desc: isEn
        ? 'Submit direct requests for equipped livestock trucks, veterinary checks, and event preparation.'
        : 'أرسل طلباً مباشراً لمزودي خدمات النقل المجهز أو الفحص البيطري أو تجهيز الولائم.',
      cta: isEn ? 'Request Service' : 'عرض وطلب الخدمات',
      target: 'services' as PageView,
    },
  ];

  return (
    <section
      aria-labelledby="home-services-heading"
      className="bg-[var(--color-canvas)] border-b border-[var(--color-border)] py-4 sm:py-10 lg:py-14 transition-colors"
    >
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 space-y-3 sm:space-y-7">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 sm:gap-4">
          <div className="max-w-2xl">
            <p className="inline-flex items-center gap-1 sm:gap-1.5 text-[10px] sm:text-xs font-bold text-[var(--color-green-ink)] mb-0.5 sm:mb-1">
              <Sparkles size={12} className="text-[var(--color-gold)] sm:w-3.5 sm:h-3.5" aria-hidden="true" />
              <span>{isEn ? 'Smart Calculators & Field Services' : 'حاسبات ذكية وخدمات مساندة'}</span>
            </p>
            <h2
              id="home-services-heading"
              className="souq-type-section text-[var(--color-ink)]"
            >
              {override(servicesSection?.title, isEn ? 'RIFAD Services & Tools' : 'أدوات وخدمات رِفاد')}
            </h2>
            <p className="mt-0.5 sm:mt-1.5 text-[11px] sm:text-sm text-[var(--color-muted)] leading-snug">
              {override(
                servicesSection?.subtitle,
                isEn
                  ? 'Practical calculators and logistics tools simplifying pricing, feed planning, selection, and delivery'
                  : 'حاسبات عملية وخدمات ميدانية تسهّل عليك التسعير والأعلاف والنقل في كافة مناطق المملكة'
              )}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('services')}
            className="min-h-[28px] sm:min-h-[38px] text-[11px] sm:text-sm font-bold text-[var(--color-green-ink)] hover:underline whitespace-nowrap shrink-0 inline-flex items-center gap-1 sm:gap-1.5 cursor-pointer self-start sm:self-auto"
          >
            <span>{isEn ? 'View All Services & Request One' : 'عرض كافة الخدمات وطلب خدمة'}</span>
            <DirArrow size={13} className="sm:w-[15px] sm:h-[15px]" aria-hidden="true" />
          </button>
        </div>

        <div className="[container-type:inline-size] grid grid-cols-3 gap-[clamp(5px,1.6cqi,20px)]">
          {services.map((srv) => {
            const Icon = srv.icon;
            return (
              <article
                key={srv.title}
                className="[container-type:inline-size] bg-[var(--color-surface)] rounded-[clamp(7px,3.2cqi,12px)] border border-[var(--color-border)] hover:border-[var(--color-gold)]/55 p-[clamp(6px,5cqi,20px)] flex flex-col justify-between gap-[clamp(5px,4cqi,16px)] shadow-[0_2px_10px_-6px_rgba(61,46,32,0.1)] dark:shadow-[0_4px_14px_-6px_rgba(0,0,0,0.4)] transition-all duration-150 hover:-translate-y-0.5 min-w-0"
              >
                <div className="space-y-[clamp(3px,2.5cqi,10px)] min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className="w-[clamp(18px,10.5cqi,40px)] h-[clamp(18px,10.5cqi,40px)] rounded-[clamp(4px,3cqi,12px)] bg-[var(--color-cream)] border border-[var(--color-border)] text-[var(--color-green-ink)] flex items-center justify-center shrink-0">
                      <Icon className="w-[clamp(9px,5cqi,19px)] h-[clamp(9px,5cqi,19px)]" aria-hidden="true" />
                    </span>
                    <span
                      data-preserve-size
                      className="hidden sm:inline text-[clamp(6px,2.9cqi,11px)] font-semibold text-[var(--color-muted)] truncate"
                    >
                      {srv.kicker}
                    </span>
                  </div>
                  <h3
                    data-preserve-size
                    className="font-display text-[clamp(7.2px,4.6cqi,18px)] font-extrabold leading-snug text-[var(--color-ink)]"
                  >
                    {srv.title}
                  </h3>
                  <p
                    data-preserve-size
                    className="text-[clamp(6px,3.5cqi,14px)] text-[var(--color-muted)] line-clamp-2 sm:line-clamp-none leading-snug sm:leading-relaxed"
                  >
                    {srv.desc}
                  </p>
                </div>
                <button
                  type="button"
                  data-preserve-size
                  onClick={() => onNavigate(srv.target)}
                  className="rifad-hero-focus h-[clamp(18px,9.5cqi,40px)] pt-[clamp(3px,2.8cqi,12px)] border-t border-[var(--color-border)]/75 text-[clamp(6px,3.1cqi,12px)] font-bold text-[var(--color-green-ink)] hover:underline flex items-center justify-between gap-1 cursor-pointer min-w-0"
                >
                  <span className="truncate">{srv.cta}</span>
                  <DirArrow className="shrink-0 w-[clamp(7px,3.6cqi,14px)] h-[clamp(7px,3.6cqi,14px)]" aria-hidden="true" />
                </button>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}

interface HomePricingSectionProps {
  onNavigate: (page: PageView) => void;
  onContactSupport: () => void;
}

export function HomePricingSection({ onNavigate, onContactSupport }: HomePricingSectionProps) {
  const { lang, isEn } = useI18n();
  const DirArrow = isEn ? ArrowRight : ArrowLeft;
  const [billing, setBilling] = useState<'monthly' | 'annual'>('monthly');
  const plans = getPricingPlans(lang);

  return (
    <section
      id="home-pricing-section"
      aria-labelledby="home-pricing-heading"
      className="bg-[var(--color-canvas)] border-b border-[var(--color-border)] py-8 sm:py-10 lg:py-14 transition-colors"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="max-w-2xl">
            <p className="text-xs font-bold text-[var(--color-green-ink)] mb-1">
              {isEn
                ? 'Transparent Plans for Individuals & Professional Breeders'
                : 'باقات واضحة للأفراد والمربين المحترفين'}
            </p>
            <h2
              id="home-pricing-heading"
              className="souq-type-section text-[var(--color-ink)]"
            >
              {isEn ? 'Plans & Pricing on RIFAD' : 'الباقات والأسعار في رِفاد'}
            </h2>
            <p className="mt-1.5 text-sm text-[var(--color-muted)]">
              {isEn
                ? 'Start free or activate featured promotion to boost your listings across every Saudi region'
                : 'ابدأ مجاناً أو فعّل باقة التمييز والانتشار لزيادة ظهور إعلاناتك أمام المشترين في جميع مناطق المملكة'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <div
              role="tablist"
              aria-label={isEn ? 'Select billing cycle' : 'اختيار دورة الدفع'}
              className="inline-flex items-center p-1 rounded-xl bg-[var(--color-surface)] border border-[var(--color-border)]"
            >
              <button
                type="button"
                role="tab"
                aria-selected={billing === 'monthly'}
                onClick={() => setBilling('monthly')}
                className={`min-h-[36px] px-4 py-1 rounded-lg text-xs font-bold whitespace-nowrap cursor-pointer transition-colors ${
                  billing === 'monthly'
                    ? 'bg-[var(--color-green)] text-white'
                    : 'text-[var(--color-muted)] hover:text-[var(--color-ink)]'
                }`}
              >
                {isEn ? 'Monthly' : 'شهري'}
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={billing === 'annual'}
                onClick={() => setBilling('annual')}
                className={`min-h-[36px] px-4 py-1 rounded-lg text-xs font-bold whitespace-nowrap cursor-pointer transition-colors ${
                  billing === 'annual'
                    ? 'bg-[var(--color-green)] text-white'
                    : 'text-[var(--color-muted)] hover:text-[var(--color-ink)]'
                }`}
              >
                {isEn ? 'Annual (Save up to 20%)' : 'سنوي (وفر حتى 20%)'}
              </button>
            </div>

            <button
              type="button"
              onClick={() => onNavigate('pricing')}
              className="min-h-[28px] sm:min-h-[40px] px-2.5 sm:px-4 py-1 sm:py-2 rounded-md sm:rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] hover:bg-[var(--color-cream-hover)] text-[10px] sm:text-xs font-bold text-[var(--color-green-ink)] inline-flex items-center gap-1 sm:gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <span>{isEn ? 'Detailed Plan Comparison' : 'المقارنة التفصيلية للباقات'}</span>
              <DirArrow className="w-3 h-3 sm:w-[14px] sm:h-[14px] shrink-0" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="[container-type:inline-size] grid grid-cols-3 gap-[clamp(5px,1.9cqi,24px)] items-stretch">
          {plans.map((plan) => {
            const price = billing === 'monthly' ? plan.monthlyPrice : plan.annualPrice;
            const periodText =
              price === 0
                ? isEn
                  ? 'Free · Always'
                  : 'مجاناً · دائماً'
                : billing === 'monthly'
                ? isEn
                  ? 'SAR / month'
                  : 'ريال / شهرياً'
                : isEn
                ? 'SAR / month (billed annually)'
                : 'ريال / شهرياً (تُدفع سنوياً)';

            const Icon =
              plan.id === 'featured' ? Star : plan.id === 'merchant' ? Crown : UserIcon;

            return (
              <article
                key={plan.id}
                className={`[container-type:inline-size] rounded-[clamp(8px,4.2cqi,16px)] p-[clamp(6px,6.2cqi,24px)] flex flex-col justify-between gap-[clamp(6px,6cqi,24px)] min-w-0 ${
                  plan.highlighted
                    ? 'bg-gradient-to-b from-[#3D2E20] to-[#2B1F14] text-white border border-[#C79A54] shadow-lg'
                    : 'bg-[var(--color-surface)] text-[var(--color-ink)] border border-[var(--color-border)] shadow-xs'
                }`}
              >
                <div className="min-w-0">
                  <div className="flex items-start justify-between gap-[clamp(3px,2.5cqi,12px)]">
                    <div className="flex items-center gap-[clamp(3px,2.8cqi,12px)] min-w-0">
                      <span
                        className={`w-[clamp(16px,10.5cqi,40px)] h-[clamp(16px,10.5cqi,40px)] rounded-[clamp(4px,3cqi,12px)] flex items-center justify-center shrink-0 ${
                          plan.highlighted
                            ? 'bg-white/10 border border-[#C79A54]/35 text-[#E4D1AB]'
                            : 'bg-[var(--color-cream)] border border-[var(--color-border)] text-[var(--color-green-ink)]'
                        }`}
                      >
                        <Icon className="w-[clamp(8px,5cqi,19px)] h-[clamp(8px,5cqi,19px)]" aria-hidden="true" />
                      </span>
                      <div className="min-w-0">
                        <h3
                          data-preserve-size
                          className={`font-display text-[clamp(7.5px,4.8cqi,18px)] font-extrabold leading-tight truncate ${
                            plan.highlighted ? 'text-white' : 'text-[var(--color-ink)]'
                          }`}
                        >
                          {plan.title}
                        </h3>
                        {plan.badge && (
                          <p
                            data-preserve-size
                            className={`text-[clamp(5.6px,2.9cqi,11px)] font-bold mt-0.5 truncate ${
                              plan.highlighted ? 'text-[#E4D1AB]' : 'text-[var(--color-green-ink)]'
                            }`}
                          >
                            {plan.badge}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>

                  <p
                    data-preserve-size
                    className={`mt-[clamp(3px,2.5cqi,10px)] text-[clamp(6px,3.2cqi,12px)] leading-snug sm:leading-relaxed line-clamp-2 ${
                      plan.highlighted ? 'text-white/80' : 'text-[var(--color-muted)]'
                    }`}
                  >
                    {plan.subtitle}
                  </p>

                  <div
                    className={`mt-[clamp(5px,4.8cqi,20px)] pb-[clamp(4px,3.8cqi,16px)] border-b flex flex-wrap items-baseline gap-[clamp(2px,1.8cqi,8px)] ${
                      plan.highlighted ? 'border-white/15' : 'border-[var(--color-border)]'
                    }`}
                  >
                    <strong
                      data-preserve-size
                      className={`font-display text-[clamp(11px,8cqi,30px)] font-extrabold tabular-nums leading-none ${
                        plan.highlighted ? 'text-white' : 'text-[var(--color-green-ink)]'
                      }`}
                    >
                      {price === 0 ? (isEn ? 'Free' : 'مجاناً') : price}
                    </strong>
                    <span
                      data-preserve-size
                      className={`text-[clamp(5.5px,3cqi,12px)] font-semibold leading-tight ${
                        plan.highlighted ? 'text-[#E4D1AB]/85' : 'text-[var(--color-muted)]'
                      }`}
                    >
                      {periodText}
                    </span>
                  </div>

                  <ul className="mt-[clamp(5px,4.8cqi,20px)] space-y-[clamp(2.5px,2.5cqi,10px)] text-[clamp(6px,3.5cqi,14px)]">
                    {plan.features.map((feat) => (
                      <li key={feat} data-preserve-size className="flex items-start gap-[clamp(2.5px,2cqi,8px)]">
                        <Check
                          strokeWidth={2.5}
                          className={`shrink-0 mt-[1px] w-[clamp(7px,4cqi,15px)] h-[clamp(7px,4cqi,15px)] ${
                            plan.highlighted ? 'text-[#E4D1AB]' : 'text-[var(--color-green-ink)]'
                          }`}
                          aria-hidden="true"
                        />
                        <span className="leading-snug">{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="space-y-2">
                  <button
                    type="button"
                    data-preserve-size
                    onClick={() => onNavigate(plan.id === 'free' ? 'add' : 'pricing')}
                    className={`rifad-hero-focus w-full h-[clamp(20px,11cqi,44px)] px-[clamp(4px,3cqi,14px)] rounded-[clamp(5px,3cqi,12px)] font-bold text-[clamp(6.2px,3.6cqi,14px)] transition-colors cursor-pointer whitespace-nowrap truncate ${
                      plan.highlighted
                        ? 'bg-[#C79A54] hover:bg-[#D4AA68] text-[#1A140D]'
                        : 'border border-[var(--color-green-ink)] sm:border-2 text-[var(--color-green-ink)] hover:bg-[var(--color-green)] hover:text-white hover:border-[var(--color-green)]'
                    }`}
                  >
                    {plan.ctaLabel}
                  </button>
                </div>
              </article>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 text-xs sm:text-sm text-[var(--color-muted)]">
          <span>
            {isEn
              ? 'Need a tailored plan for a large ranch or multiple branches?'
              : 'تحتاج باقة مخصصة لمراح كبير أو عدة فروع؟'}
          </span>
          <button
            type="button"
            onClick={onContactSupport}
            className="font-bold text-[var(--color-green-ink)] hover:underline inline-flex items-center gap-1.5 cursor-pointer"
          >
            <span>
              {isEn ? 'Contact Us to Customize Your Ranch Plan' : 'تواصل معنا لتخصيص باقة مراحك'}
            </span>
            <DirArrow size={14} aria-hidden="true" />
          </button>
        </div>
      </div>
    </section>
  );
}

interface HomeNewsletterSectionProps {
  onNotify?: (msg: string) => void;
}

const NEWSLETTER_EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function HomeNewsletterSection({ onNotify }: HomeNewsletterSectionProps) {
  const { dir, isEn } = useI18n();
  const override = useCmsOverride();
  const newsletterSection = useHomeSection('newsletter');
  const [email, setEmail] = useState('');
  const [websiteHp, setWebsiteHp] = useState('');
  const [consent, setConsent] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    const trimmed = email.trim();
    if (!NEWSLETTER_EMAIL_RE.test(trimmed)) {
      setErrorMsg(
        isEn ? 'Please enter a valid email address.' : 'يرجى إدخال بريد إلكتروني صحيح.'
      );
      return;
    }
    if (!consent) {
      setErrorMsg(
        isEn
          ? 'Please accept the newsletter and privacy consent to subscribe.'
          : 'يرجى الموافقة على اشتراك النشرة وسياسة الخصوصية للمتابعة.'
      );
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.subscribeNewsletter({
        email: trimmed,
        source: 'home',
        website: websiteHp,
        consent: true,
        policyVersion: NEWSLETTER_POLICY_VERSION,
      });
      const okText = res.alreadySubscribed
        ? isEn
          ? 'This email is already subscribed to our updates.'
          : 'هذا البريد مشترك بالفعل في النشرة البريدية.'
        : res.pendingConfirmation
        ? isEn
          ? 'Check your inbox to confirm your subscription.'
          : 'تحقق من بريدك الإلكتروني لتأكيد الاشتراك.'
        : isEn
        ? 'Subscribed successfully! You will receive the latest offers and auctions directly.'
        : 'تم اشتراكك بنجاح — ستصلك أحدث العروض والمزادات مباشرة.';
      setSuccessMsg(okText);
      if (!res.alreadySubscribed) {
        setEmail('');
      }
      onNotify?.(okText);
    } catch (err: any) {
      setErrorMsg(
        err?.message ||
          (isEn
            ? 'Could not complete subscription. Please try again.'
            : 'تعذر إتمام الاشتراك حالياً، يرجى المحاولة مرة أخرى.')
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section
      dir={dir}
      aria-label={isEn ? 'Newsletter' : 'النشرة البريدية'}
      aria-labelledby="home-newsletter-heading"
      className="max-w-[1280px] mx-auto px-[clamp(10px,2.5vw,32px)] py-[clamp(10px,3vw,56px)]"
    >
      <div className="relative isolate overflow-hidden [container-type:inline-size] rounded-[clamp(12px,2vw,24px)] border border-[#C79A54]/30 bg-[radial-gradient(120%_140%_at_100%_50%,#5C442E_0%,#3D2E20_52%,#2A1F15_100%)] text-white shadow-[0_20px_48px_-24px_rgba(42,31,21,0.55)]">
        {/* Decorative organic corner shapes scaled proportionally */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -z-10 -bottom-[clamp(28px,6.5cqi,80px)] -start-[clamp(18px,3.5cqi,44px)] w-[clamp(56px,13cqi,160px)] h-[clamp(56px,13cqi,160px)] rounded-tl-none rounded-tr-[100%] rounded-br-none rounded-bl-[100%] bg-gradient-to-br from-[#C79A54]/40 to-[#9A7440]/15 -rotate-[20deg] blur-[1px]"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -z-10 -top-[clamp(28px,6.5cqi,80px)] -end-[clamp(18px,4cqi,50px)] w-[clamp(56px,13cqi,160px)] h-[clamp(56px,13cqi,160px)] rounded-tl-none rounded-tr-[100%] rounded-br-none rounded-bl-[100%] bg-gradient-to-br from-[#C79A54]/30 to-[#9A7440]/10 rotate-[60deg] blur-[1px]"
        />

        <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,44%)] lg:grid-cols-[minmax(0,1fr)_auto_minmax(0,39%)] gap-[clamp(6px,2.2cqi,28px)] items-center px-[clamp(10px,3.2cqi,40px)] py-[clamp(10px,2.2cqi,28px)]">
          {/* Headline & Subtitle */}
          <div className="min-w-0">
            <h2
              id="home-newsletter-heading"
              data-preserve-size
              className="font-display text-[clamp(11px,2.4cqi,28px)] font-bold text-white leading-[1.25] m-0"
            >
              {override(newsletterSection?.title, isEn ? 'Be the First to Know' : 'كن أول من يعرف')}
            </h2>
            <p
              data-preserve-size
              className="mt-[clamp(2px,0.5cqi,6px)] text-[clamp(7.5px,1.25cqi,15px)] font-normal text-[#F5EFE4]/90 leading-[1.45]"
            >
              {override(
                newsletterSection?.subtitle,
                isEn
                  ? 'Subscribe now to receive the latest listings, offers, and auctions directly'
                  : 'اشترك الآن لتصلك أحدث الإعلانات والعروض والمزادات مباشرة'
              )}
            </p>
          </div>

          {/* Bell Icon (always visible between text and form, scaled proportionally) */}
          <span
            aria-hidden="true"
            className="flex items-center justify-center text-white/95 shrink-0"
          >
            <svg
              viewBox="0 0 24 24"
              className="w-[clamp(15px,3cqi,36px)] h-[clamp(15px,3cqi,36px)]"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
              focusable="false"
            >
              <path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15Z" />
              <path d="M10 20.5a2 2 0 0 0 4 0" />
            </svg>
          </span>

          {/* Subscription Form Bar */}
          <div className="w-full min-w-0">
            <form
              onSubmit={handleSubmit}
              noValidate
              className="flex items-center gap-[clamp(3px,0.6cqi,8px)] w-full bg-white rounded-[clamp(6px,1cqi,12px)] p-[clamp(2px,0.45cqi,6px)] ps-[clamp(6px,1.3cqi,16px)] shadow-sm focus-within:ring-[2px] sm:focus-within:ring-[3px] focus-within:ring-[#C79A54]/40 transition-shadow"
            >
              {/* Hidden honeypot spam field */}
              <input
                type="text"
                name="website"
                tabIndex={-1}
                autoComplete="off"
                aria-hidden="true"
                value={websiteHp}
                onChange={(e) => setWebsiteHp(e.target.value)}
                className="sr-only"
              />

              <label htmlFor="home-newsletter-email" className="sr-only">
                {isEn ? 'Email address' : 'البريد الإلكتروني'}
              </label>

              <input
                id="home-newsletter-email"
                type="email"
                name="email"
                required
                maxLength={190}
                dir={email ? 'ltr' : isEn ? 'ltr' : 'rtl'}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                data-preserve-size
                placeholder={isEn ? 'Enter your email address' : 'أدخل بريدك الإلكتروني'}
                className={`flex-1 min-w-0 h-[clamp(24px,3.4cqi,44px)] border-0 bg-transparent p-0 text-[clamp(8.5px,1.2cqi,15px)] placeholder:text-[clamp(8px,1.15cqi,14.5px)] font-medium text-[#1A140D] placeholder:text-[#8A7A63] focus:outline-none ${
                  isEn ? 'text-left' : 'text-right placeholder:text-right'
                }`}
              />

              <button
                type="submit"
                disabled={submitting}
                data-preserve-size
                className="rifad-hero-focus shrink-0 h-[clamp(24px,3.4cqi,44px)] px-[clamp(8px,2.1cqi,28px)] rounded-[clamp(4px,0.75cqi,9px)] bg-[#4E3B29] hover:bg-[#3D2E20] disabled:opacity-60 text-white text-[clamp(8.5px,1.2cqi,15px)] font-bold transition-all active:scale-[0.98] cursor-pointer whitespace-nowrap inline-flex items-center justify-center gap-[clamp(3px,0.6cqi,8px)]"
              >
                {submitting && (
                  <Loader2
                    className="w-[clamp(9px,1.2cqi,16px)] h-[clamp(9px,1.2cqi,16px)] animate-spin"
                    aria-hidden="true"
                  />
                )}
                <span>{isEn ? 'Subscribe' : 'اشترك'}</span>
              </button>
            </form>

            <label
              data-preserve-size
              className="mt-[clamp(3px,0.8cqi,10px)] flex items-start gap-[clamp(3px,0.7cqi,8px)] text-[clamp(6.8px,1cqi,13px)] leading-[1.35] text-[#F5EFE4]/90 cursor-pointer select-none"
            >
              <input
                type="checkbox"
                checked={consent}
                onChange={(e) => setConsent(e.target.checked)}
                className="mt-[1.5px] h-[clamp(9px,1.25cqi,15px)] w-[clamp(9px,1.25cqi,15px)] rounded border-white/40 accent-[#C79A54] shrink-0 cursor-pointer"
              />
              <span data-preserve-size>
                {isEn
                  ? 'I agree to receive marketing emails per the privacy policy.'
                  : 'أوافق على تلقي رسائل النشرة التسويقية وفق سياسة الخصوصية.'}
              </span>
            </label>

            {errorMsg && (
              <p
                role="alert"
                data-preserve-size
                className="mt-[clamp(3px,0.6cqi,8px)] text-[clamp(7.5px,1cqi,13px)] font-semibold text-[#FECACA]"
              >
                {errorMsg}
              </p>
            )}
            {successMsg && (
              <p
                role="status"
                data-preserve-size
                className="mt-[clamp(3px,0.6cqi,8px)] text-[clamp(7.5px,1cqi,13px)] font-semibold text-[#E4D1AB] inline-flex items-center gap-[clamp(3px,0.5cqi,6px)]"
              >
                <CheckCircle2
                  aria-hidden="true"
                  className="w-[clamp(9px,1.2cqi,15px)] h-[clamp(9px,1.2cqi,15px)] shrink-0"
                />
                <span>{successMsg}</span>
              </p>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

interface HomeQuickContactSectionProps {
  onNavigate: (page: PageView) => void;
  onPrimaryAction?: () => void;
}

export function HomeQuickContactSection({
  onNavigate,
  onPrimaryAction,
}: HomeQuickContactSectionProps) {
  const { isEn } = useI18n();
  const { docs } = useCms();
  const override = useCmsOverride();
  const quick = docs.pages.contactQuick;
  const builtin = CONTACT_QUICK_BUILTIN_COPY;
  const copy = (key: keyof typeof CONTACT_QUICK_BUILTIN_COPY) =>
    override(quick[key], isEn ? builtin[key].en : builtin[key].ar);
  const DirArrow = isEn ? ArrowRight : ArrowLeft;
  const contactPhone = docs.contact.phoneDisplay || docs.contact.phone;
  const phoneClean = docs.contact.phone.replace(/[^+\d]/g, '');
  const contactEmail = docs.contact.email;

  return (
    <section
      aria-labelledby="home-quick-contact-heading"
      className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-4 sm:py-12 lg:py-16"
    >
      <div className="relative overflow-hidden rounded-xl sm:rounded-3xl bg-[#3D2E20] bg-gradient-to-br from-[#473626] via-[#3D2E20] to-[#2F2418] dark:from-[#3B2D1F] dark:via-[#32261A] dark:to-[#291F15] text-white border border-[#C79A54]/35 p-3 sm:p-10 lg:p-12 shadow-[0_20px_50px_-24px_rgba(61,46,32,0.48)] dark:shadow-[0_24px_60px_-28px_rgba(0,0,0,0.65)]">
        {/* Subtle Architectural Glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-28 -end-20 w-72 h-72 rounded-full bg-[radial-gradient(circle,rgba(199,154,84,0.18)_0%,transparent_70%)]"
        />

        <div className="[container-type:inline-size] relative grid grid-cols-12 gap-[clamp(8px,3.2cqi,40px)] items-center">
          {/* Concise Headline & Primary Actions */}
          <div className="col-span-6 space-y-[clamp(4px,1.4cqi,16px)] min-w-0">
            <div
              data-preserve-size
              className="inline-flex items-center gap-[clamp(3px,0.7cqi,8px)] text-[clamp(6.8px,1.05cqi,12px)] font-bold tracking-wide text-[#E4D1AB]"
            >
              <ShieldCheck className="w-[clamp(9px,1.2cqi,14px)] h-[clamp(9px,1.2cqi,14px)] shrink-0" aria-hidden="true" />
              <span className="truncate">{copy('eyebrow')}</span>
            </div>

            <h2
              id="home-quick-contact-heading"
              data-preserve-size
              className="font-display text-[clamp(10px,2.5cqi,30px)] font-extrabold text-white leading-tight"
            >
              {copy('title')}
            </h2>

            <p
              data-preserve-size
              className="text-[clamp(6.8px,1.25cqi,15px)] text-white/80 leading-snug sm:leading-relaxed max-w-xl"
            >
              {copy('description')}
            </p>

            <div className="pt-[clamp(2px,0.7cqi,8px)] flex flex-nowrap items-center gap-[clamp(4px,1cqi,12px)]">
              <button
                type="button"
                data-preserve-size
                onClick={() => (onPrimaryAction ? onPrimaryAction() : onNavigate('contact'))}
                className="rifad-hero-focus h-[clamp(20px,3.8cqi,44px)] inline-flex items-center justify-center gap-[clamp(2px,0.7cqi,8px)] px-[clamp(6px,1.7cqi,20px)] rounded-[clamp(5px,1cqi,12px)] bg-[#C79A54] hover:bg-[#D4AA68] text-[#1A140D] text-[clamp(6.5px,1.2cqi,14px)] font-extrabold transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-sm"
              >
                <span>{copy('primaryCta')}</span>
                <DirArrow className="w-[clamp(8px,1.3cqi,15px)] h-[clamp(8px,1.3cqi,15px)] shrink-0" aria-hidden="true" />
              </button>

              <button
                type="button"
                data-preserve-size
                onClick={() => onNavigate('add')}
                className="rifad-hero-focus h-[clamp(20px,3.8cqi,44px)] inline-flex items-center justify-center gap-[clamp(2px,0.7cqi,8px)] px-[clamp(6px,1.7cqi,20px)] rounded-[clamp(5px,1cqi,12px)] border border-white/25 bg-white/8 hover:bg-white/15 text-white text-[clamp(6.5px,1.2cqi,14px)] font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>{copy('secondaryCta')}</span>
              </button>
            </div>
          </div>

          {/* Clean 2x2 Direct Contact & Quick Tools Grid */}
          <div className="col-span-6 grid grid-cols-2 gap-[clamp(4px,1.2cqi,14px)] min-w-0">
            {phoneClean && (
            <a
              href={`tel:${phoneClean}`}
              className="group rounded-[clamp(6px,1.4cqi,16px)] bg-white/[0.06] hover:bg-white/[0.11] border border-white/12 hover:border-[#E4D1AB]/45 p-[clamp(4px,1.4cqi,16px)] flex items-center gap-[clamp(3px,1.2cqi,14px)] transition-[transform,background-color,border-color] duration-200 hover:-translate-y-0.5 active:scale-[0.985] min-w-0"
            >
              <span className="w-[clamp(16px,3.2cqi,40px)] h-[clamp(16px,3.2cqi,40px)] rounded-[clamp(4px,1cqi,12px)] bg-white/10 text-[#E4D1AB] flex items-center justify-center shrink-0">
                <Phone className="w-[clamp(8px,1.5cqi,18px)] h-[clamp(8px,1.5cqi,18px)]" aria-hidden="true" />
              </span>
              <span className="min-w-0">
                <span data-preserve-size className="block text-[clamp(5.6px,0.95cqi,11px)] font-semibold text-white/65 truncate leading-tight">
                  {isEn ? 'Direct Call' : 'اتصال مباشر'}
                </span>
                <span
                  dir="ltr"
                  data-preserve-size
                  className="block mt-0.5 font-display text-[clamp(6.2px,1.2cqi,14px)] font-bold text-white tabular-nums truncate group-hover:text-[#E4D1AB] transition-colors leading-tight"
                >
                  {contactPhone}
                </span>
              </span>
            </a>
            )}

            {contactEmail && (
            <a
              href={`mailto:${contactEmail}`}
              className="group rounded-[clamp(6px,1.4cqi,16px)] bg-white/[0.06] hover:bg-white/[0.11] border border-white/12 hover:border-[#E4D1AB]/45 p-[clamp(4px,1.4cqi,16px)] flex items-center gap-[clamp(3px,1.2cqi,14px)] transition-[transform,background-color,border-color] duration-200 hover:-translate-y-0.5 active:scale-[0.985] min-w-0"
            >
              <span className="w-[clamp(16px,3.2cqi,40px)] h-[clamp(16px,3.2cqi,40px)] rounded-[clamp(4px,1cqi,12px)] bg-white/10 text-[#E4D1AB] flex items-center justify-center shrink-0">
                <Mail className="w-[clamp(8px,1.5cqi,18px)] h-[clamp(8px,1.5cqi,18px)]" aria-hidden="true" />
              </span>
              <span className="min-w-0">
                <span data-preserve-size className="block text-[clamp(5.6px,0.95cqi,11px)] font-semibold text-white/65 truncate leading-tight">
                  {isEn ? 'Email Support' : 'البريد الإلكتروني'}
                </span>
                <span
                  dir="ltr"
                  data-preserve-size
                  className="block mt-0.5 text-[clamp(6.2px,1.2cqi,14px)] font-bold text-white truncate group-hover:text-[#E4D1AB] transition-colors leading-tight"
                >
                  {contactEmail}
                </span>
              </span>
            </a>
            )}

            <button
              type="button"
              onClick={() => onNavigate('breeds')}
              className="group text-start rounded-[clamp(6px,1.4cqi,16px)] bg-white/[0.06] hover:bg-white/[0.11] border border-white/12 hover:border-[#E4D1AB]/45 p-[clamp(4px,1.4cqi,16px)] flex items-center gap-[clamp(3px,1.2cqi,14px)] transition-[transform,background-color,border-color] duration-200 hover:-translate-y-0.5 active:scale-[0.985] cursor-pointer min-w-0"
            >
              <span className="w-[clamp(16px,3.2cqi,40px)] h-[clamp(16px,3.2cqi,40px)] rounded-[clamp(4px,1cqi,12px)] bg-white/10 text-[#E4D1AB] flex items-center justify-center shrink-0">
                <TrendingUp className="w-[clamp(8px,1.5cqi,18px)] h-[clamp(8px,1.5cqi,18px)]" aria-hidden="true" />
              </span>
              <span className="min-w-0">
                <span data-preserve-size className="block font-display text-[clamp(6.2px,1.2cqi,14px)] font-bold text-white leading-tight truncate group-hover:text-[#E4D1AB] transition-colors">
                  {isEn ? 'Seasonal Price Index' : 'مؤشر الأسعار'}
                </span>
                <span data-preserve-size className="block mt-0.5 text-[clamp(5.6px,0.95cqi,11px)] text-white/65 leading-tight truncate">
                  {isEn ? 'Daily & seasonal' : 'يومي وموسمي'}
                </span>
              </span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('services')}
              className="group text-start rounded-[clamp(6px,1.4cqi,16px)] bg-white/[0.06] hover:bg-white/[0.11] border border-white/12 hover:border-[#E4D1AB]/45 p-[clamp(4px,1.4cqi,16px)] flex items-center gap-[clamp(3px,1.2cqi,14px)] transition-[transform,background-color,border-color] duration-200 hover:-translate-y-0.5 active:scale-[0.985] cursor-pointer min-w-0"
            >
              <span className="w-[clamp(16px,3.2cqi,40px)] h-[clamp(16px,3.2cqi,40px)] rounded-[clamp(4px,1cqi,12px)] bg-white/10 text-[#E4D1AB] flex items-center justify-center shrink-0">
                <Calculator className="w-[clamp(8px,1.5cqi,18px)] h-[clamp(8px,1.5cqi,18px)]" aria-hidden="true" />
              </span>
              <span className="min-w-0">
                <span data-preserve-size className="block font-display text-[clamp(6.2px,1.2cqi,14px)] font-bold text-white leading-tight truncate group-hover:text-[#E4D1AB] transition-colors">
                  {isEn ? 'Services & Tools' : 'الخدمات والحاسبات'}
                </span>
                <span data-preserve-size className="block mt-0.5 text-[clamp(5.6px,0.95cqi,11px)] text-white/65 leading-tight truncate">
                  {isEn ? 'Transport & calc' : 'نقل، بيطرة، ولائم'}
                </span>
              </span>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
