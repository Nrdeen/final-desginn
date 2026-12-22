import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  Eye,
  FileCheck2,
  Handshake,
  MapPin,
  MessageCircle,
  PhoneCall,
  Plus,
  Quote,
  Scale,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import type { SellerProfile } from '../types/marketplace';
import type { PageView } from '../lib/router';
import { useI18n } from '../lib/i18n';
import { useCms } from '../lib/cms/context';
import { showcaseForSlot } from '../lib/cms/showcases';
import type { Bilingual, ImageRef, ShowcaseItem } from '../lib/cms/types';
import type { ResolvedImage } from '../lib/cms/runtime';
import { SafeImage } from './SafeImage';
import { Modal } from './Modal';

interface BreedersVerifiedDealsSectionsProps {
  sellers: SellerProfile[];
  onOpenSeller: (sellerId: string) => void;
  onOpenListing?: (listingId: string) => void;
  onNavigate?: (page: PageView) => void;
  onFilterCategory?: (categoryId: string) => void;
}

export function BreedersVerifiedDealsSections({
  sellers,
  onOpenSeller,
  onOpenListing,
  onNavigate,
  onFilterCategory,
}: BreedersVerifiedDealsSectionsProps) {
  const { isEn } = useI18n();
  const { docs, text, image } = useCms();
  const [selectedDeal, setSelectedDeal] = useState<ShowcaseItem | null>(null);

  const DirArrow = isEn ? ArrowRight : ArrowLeft;

  const dealShowcase = useMemo(
    () => showcaseForSlot(docs.showcases, 'breeders.illustrativeDeal'),
    [docs.showcases]
  );
  const camelShowcase = useMemo(
    () => showcaseForSlot(docs.showcases, 'camel.illustrativeSample'),
    [docs.showcases]
  );
  const livestockShowcase = useMemo(
    () => showcaseForSlot(docs.showcases, 'livestock.illustrativeSample'),
    [docs.showcases]
  );

  const categorySamples = useMemo(
    () => [camelShowcase, livestockShowcase].filter((s): s is ShowcaseItem => Boolean(s)),
    [camelShowcase, livestockShowcase]
  );

  const storyShowcase = useMemo(
    () => showcaseForSlot(docs.showcases, 'breeders.illustrativeStory'),
    [docs.showcases]
  );

  const sellerMap = useMemo(() => new Map(sellers.map((s) => [s.userId, s])), [sellers]);

  const verifiedBreederCount = useMemo(
    () => sellers.filter((s) => s.verificationStatus === 'Verified').length,
    [sellers]
  );

  const formatSar = (val: number) => val.toLocaleString('en-US');

  const resolveImageSrc = (item: ShowcaseItem) => image(item.image)?.src || item.image;

  const specLines = (item: ShowcaseItem) => (isEn ? item.specs.en : item.specs.ar).filter(Boolean);

  const sellerLabel = (item: ShowcaseItem) => {
    const uid = item.sellerUserId?.trim();
    if (uid && sellerMap.get(uid)?.displayName) return sellerMap.get(uid)!.displayName!;
    return isEn ? 'Illustrative seller label' : 'بائع توضيحي (نموذج)';
  };

  return (
    <div className="space-y-[clamp(18px,3.2cqi,42px)] pt-[clamp(4px,1cqi,14px)] w-full min-w-0">
      {dealShowcase && (
        <section
          id="verified-deals"
          aria-labelledby="breeders-verified-deals-heading"
          className="[container-type:inline-size] pt-[clamp(14px,2.4cqi,32px)] border-t border-[#D8CDBB]/80 dark:border-white/10 scroll-mt-24 w-full min-w-0"
        >
          <div className="pb-[clamp(8px,1.4cqi,18px)] border-b border-[#D8CDBB]/70 dark:border-white/10 w-full min-w-0">
            <div
              data-preserve-size
              className="inline-flex items-center gap-[clamp(3px,0.5cqi,7px)] text-[clamp(7.5px,1cqi,12px)] font-bold text-[#4E3B29] dark:text-[#C79A54] mb-[clamp(2px,0.4cqi,6px)]"
            >
              <Sparkles
                className="w-[clamp(9px,1.1cqi,14px)] h-[clamp(9px,1.1cqi,14px)] text-[#B8893E] dark:text-[#C79A54] shrink-0"
                aria-hidden="true"
              />
              <span>{isEn ? 'ILLUSTRATIVE LAYOUT SAMPLE' : 'نموذج توضيحي لعرض الصفقة'}</span>
            </div>
            <h2
              id="breeders-verified-deals-heading"
              data-preserve-size
              className="font-display text-[clamp(11.5px,1.9cqi,23px)] font-extrabold text-[#1A140D] dark:text-[#F4EBDD] leading-snug"
            >
              {isEn ? 'How a Breeder Deal Card Appears' : 'شكل بطاقة الصفقة على صفحة المربين'}
            </h2>
            <p
              data-preserve-size
              className="mt-[clamp(2px,0.4cqi,6px)] text-[clamp(7.5px,1.1cqi,13.5px)] text-[#4F4336] dark:text-[#E4D1AB]/80 leading-snug"
            >
              {isEn
                ? 'Layout preview with an indicative price — not a completed sale or revenue record.'
                : 'معاينة للتصميم بسعر استرشادي — وليست صفقة مكتملة أو إيراداً للمنصة.'}
            </p>
          </div>

          <article
            key={dealShowcase.id}
            className="mt-[clamp(10px,1.8cqi,22px)] group bg-white dark:bg-[var(--color-surface)] text-[var(--color-ink)] rounded-[clamp(10px,1.6cqi,20px)] border border-[#D8CDBB] dark:border-white/15 hover:border-[var(--color-gold)]/70 shadow-[0_6px_24px_-16px_rgba(61,46,32,0.16)] dark:shadow-[0_8px_24px_-16px_rgba(0,0,0,0.45)] transition-all duration-200 overflow-hidden grid grid-cols-12 items-stretch w-full min-w-0"
          >
            {/* Visual Column (Right side in RTL) */}
            <div className="col-span-5 relative overflow-hidden bg-[var(--color-cream)] min-h-[clamp(118px,21cqi,270px)]">
              <SafeImage
                src={resolveImageSrc(dealShowcase)}
                alt={text(dealShowcase.title)}
                className="w-full h-full object-cover object-[50%_18%] group-hover:scale-[1.03] transition-transform duration-500"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-t from-[#1A140D]/75 via-[#1A140D]/12 to-transparent"
              />
              <span
                data-preserve-size
                className="absolute top-[clamp(6px,1.1cqi,14px)] start-[clamp(6px,1.1cqi,14px)] inline-flex items-center rounded-[clamp(4px,0.6cqi,8px)] bg-[#1A140D]/68 backdrop-blur-[2px] border border-white/15 px-[clamp(5px,0.9cqi,11px)] py-[clamp(2px,0.4cqi,5px)] text-[clamp(6px,0.88cqi,11px)] font-bold text-[#F5E6C8] leading-tight max-w-[90%] truncate"
              >
                {text(dealShowcase.disclosure)}
              </span>
              <div className="absolute inset-x-[clamp(6px,1.2cqi,16px)] bottom-[clamp(6px,1.1cqi,14px)] flex items-center justify-between gap-2 text-white min-w-0">
                <span
                  data-preserve-size
                  className="inline-flex items-center gap-[clamp(2px,0.45cqi,6px)] text-[clamp(6.8px,0.98cqi,12px)] font-bold min-w-0 truncate drop-shadow-xs"
                >
                  <MapPin
                    className="w-[clamp(8px,1.1cqi,14px)] h-[clamp(8px,1.1cqi,14px)] text-[#E6C891] shrink-0"
                    aria-hidden="true"
                  />
                  <span className="truncate">{text(dealShowcase.city)}</span>
                </span>
              </div>
            </div>

            {/* Content Column (Left side in RTL) */}
            <div className="col-span-7 flex flex-col justify-between min-w-0">
              <div className="p-[clamp(8px,2.2cqi,28px)] flex-1 flex flex-col justify-center gap-[clamp(5px,1cqi,14px)] min-w-0">
                <div className="flex flex-wrap items-center gap-[clamp(4px,0.8cqi,10px)] min-w-0">
                  <span
                    data-preserve-size
                    className="inline-flex items-center gap-[clamp(2px,0.45cqi,6px)] rounded-[clamp(4px,0.6cqi,8px)] bg-[#F6EFE2] dark:bg-[#C79A54]/14 border border-[#DFCEB2] dark:border-[#C79A54]/30 px-[clamp(5px,0.9cqi,11px)] py-[clamp(2px,0.35cqi,4px)] text-[clamp(6px,0.88cqi,11px)] font-extrabold text-[#4E3B29] dark:text-[#E6C891] whitespace-nowrap"
                  >
                    <ShieldCheck
                      className="w-[clamp(7.5px,1.05cqi,13px)] h-[clamp(7.5px,1.05cqi,13px)] shrink-0"
                      aria-hidden="true"
                    />
                    <span>{text(dealShowcase.saleMode)}</span>
                  </span>
                  <span
                    data-preserve-size
                    className="text-[clamp(6.3px,0.95cqi,12px)] font-semibold text-[#6E5E4E] dark:text-[#E4D1AB]/75 truncate"
                  >
                    {text(dealShowcase.breedLabel)}
                    {text(dealShowcase.headCount) ? (
                      <>
                        <span aria-hidden="true"> · </span>
                        <span className="tabular-nums">{text(dealShowcase.headCount)}</span>
                      </>
                    ) : null}
                  </span>
                </div>

                <div className="min-w-0">
                  <h3
                    data-preserve-size
                    className="font-display text-[clamp(9.2px,1.75cqi,22px)] font-extrabold text-[#1A140D] dark:text-[#F4EBDD] leading-snug line-clamp-2"
                  >
                    {text(dealShowcase.title)}
                  </h3>
                  <p
                    data-preserve-size
                    className="mt-[clamp(2px,0.5cqi,7px)] text-[clamp(6.8px,1.08cqi,13.5px)] text-[#4F4336] dark:text-[#E4D1AB]/80 leading-[1.45] sm:leading-relaxed line-clamp-2 sm:line-clamp-3"
                  >
                    {text(dealShowcase.summary)}
                  </p>
                </div>

                <div className="pt-[clamp(5px,1cqi,14px)] mt-[clamp(1px,0.3cqi,4px)] border-t border-[#D8CDBB]/70 dark:border-white/10 grid grid-cols-2 gap-[clamp(6px,1.4cqi,20px)] items-end min-w-0">
                  <div className="min-w-0">
                    <span
                      data-preserve-size
                      className="block text-[clamp(6.2px,0.9cqi,11.5px)] font-semibold text-[#6E5E4E] dark:text-[#E4D1AB]/70"
                    >
                      {isEn ? 'Indicative price' : 'سعر استرشادي'}
                    </span>
                    <div
                      data-preserve-size
                      className="font-display text-[clamp(10.5px,1.95cqi,24px)] font-black text-[var(--color-gold-hover)] dark:text-[var(--color-gold)] tabular-nums leading-tight mt-[1px]"
                    >
                      {dealShowcase.illustrativePriceSar != null ? (
                        <>
                          {formatSar(dealShowcase.illustrativePriceSar)}{' '}
                          <span className="text-[clamp(6.5px,0.95cqi,12px)] font-bold text-[#6E5E4E] dark:text-[#E4D1AB]/75">
                            {isEn ? 'SAR' : 'ر.س'}
                          </span>
                        </>
                      ) : (
                        <span className="text-[clamp(8px,1.2cqi,14px)] font-bold text-[var(--color-muted)]">—</span>
                      )}
                    </div>
                  </div>
                  <div className="min-w-0">
                    <span
                      data-preserve-size
                      className="block text-[clamp(6.2px,0.9cqi,11.5px)] font-semibold text-[#6E5E4E] dark:text-[#E4D1AB]/70"
                    >
                      {isEn ? 'Seller profile' : 'ملف البائع'}
                    </span>
                    {dealShowcase.sellerUserId ? (
                      <button
                        type="button"
                        data-preserve-size
                        onClick={() => onOpenSeller(dealShowcase.sellerUserId)}
                        className="mt-[2px] block text-[clamp(7px,1.08cqi,13.5px)] font-extrabold text-[#1A140D] dark:text-[#F4EBDD] hover:text-[var(--color-gold-hover)] dark:hover:text-[var(--color-gold)] hover:underline truncate max-w-full cursor-pointer text-start"
                      >
                        {sellerLabel(dealShowcase)}
                      </button>
                    ) : (
                      <p
                        data-preserve-size
                        className="mt-[2px] text-[clamp(7px,1.08cqi,13.5px)] font-extrabold text-[#1A140D] dark:text-[#F4EBDD] truncate"
                      >
                        {sellerLabel(dealShowcase)}
                      </p>
                    )}
                  </div>
                </div>
              </div>

              <div className="px-[clamp(8px,2.2cqi,28px)] py-[clamp(6px,1.1cqi,14px)] bg-[#FAF8F4]/85 dark:bg-[var(--color-canvas)]/55 border-t border-[#D8CDBB]/70 dark:border-white/10 flex flex-nowrap items-center justify-end gap-[clamp(4px,0.9cqi,10px)]">
                {dealShowcase.listingId && onOpenListing && (
                  <button
                    type="button"
                    data-preserve-size
                    onClick={() => onOpenListing(dealShowcase.listingId)}
                    className="rifad-hero-focus h-[clamp(21px,3cqi,38px)] px-[clamp(7px,1.4cqi,18px)] rounded-[clamp(5px,0.85cqi,10px)] border border-[#D8CDBB] dark:border-white/20 bg-white dark:bg-[var(--color-surface)] hover:border-[var(--color-gold)] text-[#4E3B29] dark:text-[#F4EBDD] text-[clamp(6.4px,1cqi,12.5px)] font-bold inline-flex items-center justify-center transition-colors cursor-pointer whitespace-nowrap"
                  >
                    {isEn ? 'Sample listing' : 'الإعلان التوضيحي'}
                  </button>
                )}
                <button
                  type="button"
                  data-preserve-size
                  onClick={() => setSelectedDeal(dealShowcase)}
                  className="rifad-hero-focus h-[clamp(21px,3cqi,38px)] px-[clamp(8px,1.6cqi,20px)] rounded-[clamp(5px,0.85cqi,10px)] bg-[#4E3B29] hover:bg-[#3D2E20] dark:bg-[#C79A54] dark:hover:bg-[#D4AA68] text-white dark:text-[#1A140D] text-[clamp(6.4px,1cqi,12.5px)] font-extrabold inline-flex items-center justify-center gap-[clamp(2px,0.5cqi,7px)] transition-colors cursor-pointer whitespace-nowrap shadow-xs"
                >
                  <span>{isEn ? 'Details' : 'التفاصيل'}</span>
                  <DirArrow
                    className="w-[clamp(7.5px,1.1cqi,14px)] h-[clamp(7.5px,1.1cqi,14px)] shrink-0"
                    aria-hidden="true"
                  />
                </button>
              </div>
            </div>
          </article>
        </section>
      )}

      <section
        aria-labelledby="breeders-deal-steps-heading"
        className="[container-type:inline-size] pt-[clamp(14px,2.4cqi,32px)] border-t border-[#D8CDBB]/80 dark:border-white/10 w-full min-w-0"
      >
        <div className="w-full min-w-0 max-w-3xl">
          <span
            data-preserve-size
            className="block text-[clamp(7.2px,0.95cqi,11.5px)] font-extrabold tracking-[0.08em] sm:tracking-[0.12em] text-[var(--color-gold-hover)] dark:text-[var(--color-gold)]"
          >
            {isEn ? 'LISTING WORKFLOW' : 'آلية نشر الإعلان والمعاينة'}
          </span>
          <h2
            id="breeders-deal-steps-heading"
            data-preserve-size
            className="mt-[clamp(2px,0.4cqi,6px)] font-display text-[clamp(11.5px,1.9cqi,23px)] font-extrabold text-[#1A140D] dark:text-[#F4EBDD] leading-snug"
          >
            {isEn
              ? 'From Ranch Profile to Field Inspection in 3 Steps'
              : 'من ملف المراح إلى المعاينة الميدانية في ٣ خطوات'}
          </h2>
          <p
            data-preserve-size
            className="mt-[clamp(2px,0.4cqi,6px)] text-[clamp(7.5px,1.1cqi,13.5px)] text-[#4F4336] dark:text-[#E4D1AB]/80 leading-snug sm:leading-relaxed"
          >
            {isEn
              ? 'A clear flow for publishing herd details, setting limit or soum pricing, and arranging Shouf & Houf inspection before agreement.'
              : 'مسار واضح لنشر تفاصيل الحلال، وتحديد السعر أو السوم، وترتيب المعاينة الميدانية قبل الاتفاق.'}
          </p>
        </div>

        <div className="mt-[clamp(14px,2.2cqi,28px)] grid grid-cols-3 gap-[clamp(6px,1.6cqi,22px)] items-stretch">
          {[
            {
              num: '١',
              stepCode: '01',
              icon: FileCheck2,
              title: isEn ? 'Verify Ranch & List Your Herd' : 'وثّق مراحك وسجّل حلالك',
              body: isEn
                ? 'Verify your Saudi mobile and ranch region, then publish each animal or lot with lineage, age, vaccinations, and clear photos.'
                : 'أكمل توثيق الجوال والمنطقة، ثم أضف تفاصيل كل فردية أو قطيع من النسب والعمر والتحصين والصور.',
            },
            {
              num: '٢',
              stepCode: '02',
              icon: Scale,
              title: isEn ? 'Offer by Fixed Price or Open Bid' : 'اعرض بالحد أو على السوم',
              body: isEn
                ? 'Set a clear asking price or open transparent bidding so buyers across Saudi Arabia can reach your listing.'
                : 'حدد السعر المطلوب أو افتح باب السوم الشفاف ليصل عرضك إلى المشترين في مختلف المناطق.',
            },
            {
              num: '٣',
              stepCode: '03',
              icon: Handshake,
              title: isEn ? 'Direct Contact & Field Inspection' : 'تواصل مباشر وشوف وحوف',
              body: isEn
                ? 'Connect by phone, WhatsApp, or chat, inspect livestock on site, and agree terms directly between buyer and seller.'
                : 'تواصل عبر الجوال أو الواتساب أو المحادثة، وأتمّ المعاينة على الطبيعة قبل الاتفاق بين الطرفين.',
            },
          ].map((step) => {
            const StepIcon = step.icon;
            return (
              <div
                key={step.stepCode}
                className="relative bg-white dark:bg-[var(--color-surface)] rounded-[clamp(8px,1.3cqi,16px)] border border-[#D8CDBB] dark:border-white/15 p-[clamp(7px,1.7cqi,22px)] pt-[clamp(14px,2.5cqi,32px)] shadow-[0_6px_22px_-16px_rgba(61,46,32,0.12)] flex flex-col gap-[clamp(4px,0.85cqi,11px)] min-w-0 h-full"
              >
                <div
                  data-preserve-size
                  aria-hidden="true"
                  className="absolute -top-[clamp(9px,1.3cqi,16px)] start-[clamp(7px,1.6cqi,22px)] w-[clamp(18px,2.6cqi,32px)] h-[clamp(18px,2.6cqi,32px)] rounded-full bg-gradient-to-br from-[#D9B16A] to-[#9A7440] text-[#1A140D] font-display text-[clamp(8.5px,1.15cqi,14px)] font-black flex items-center justify-center shadow-xs ring-[clamp(2px,0.35cqi,4px)] ring-[var(--color-canvas)]"
                >
                  {isEn ? step.stepCode : step.num}
                </div>
                <div className="w-[clamp(22px,3.2cqi,42px)] h-[clamp(22px,3.2cqi,42px)] rounded-[clamp(6px,0.95cqi,12px)] bg-[var(--color-cream)] dark:bg-[var(--color-surface-warm)] border border-[#D8CDBB]/80 dark:border-white/12 flex items-center justify-center text-[var(--color-gold-hover)] dark:text-[var(--color-gold)] shrink-0">
                  <StepIcon className="w-[clamp(11px,1.6cqi,20px)] h-[clamp(11px,1.6cqi,20px)]" aria-hidden="true" />
                </div>
                <h3
                  data-preserve-size
                  className="font-display text-[clamp(7.5px,1.3cqi,16.5px)] font-extrabold text-[#1A140D] dark:text-[#F4EBDD] leading-snug"
                >
                  {step.title}
                </h3>
                <p
                  data-preserve-size
                  className="text-[clamp(6.4px,1.02cqi,13px)] text-[#4F4336] dark:text-[#E4D1AB]/80 leading-[1.45] sm:leading-relaxed"
                >
                  {step.body}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      <section
        aria-labelledby="breeders-tools-heading"
        className="[container-type:inline-size] rounded-[clamp(10px,2cqi,24px)] overflow-hidden bg-gradient-to-br from-[#4E3B29] via-[#3D2E20] to-[#2B1F15] text-white border border-[#C79A54]/30 shadow-[0_24px_48px_-24px_rgba(43,31,21,0.55)]"
      >
        <div className="p-[clamp(10px,3.2cqi,40px)] grid grid-cols-12 gap-[clamp(8px,2.6cqi,32px)] items-start">
          <div className="col-span-5 space-y-[clamp(5px,1.6cqi,20px)] min-w-0">
            <div
              data-preserve-size
              className="inline-flex items-center gap-[clamp(3px,0.7cqi,8px)] text-[clamp(6.4px,1cqi,12px)] font-extrabold text-[#E6C891]"
            >
              <Sparkles className="w-[clamp(8px,1.2cqi,15px)] h-[clamp(8px,1.2cqi,15px)] shrink-0" aria-hidden="true" />
              <span className="truncate">{isEn ? 'FOR BREEDERS & CAMEL OWNERS' : 'لملاك الإبل والمربين'}</span>
            </div>
            <h2
              id="breeders-tools-heading"
              data-preserve-size
              className="font-display text-[clamp(9.5px,2.3cqi,28px)] font-black text-white leading-snug"
            >
              {isEn ? 'Trust Tools for Listings & Inspection' : 'أدوات ثقة للإعلان والمعاينة'}
            </h2>
            <p
              data-preserve-size
              className="text-[clamp(6.4px,1.15cqi,14px)] text-[#EFE3CE]/85 leading-snug sm:leading-relaxed"
            >
              {isEn
                ? 'Document herd details, negotiate clearly, and arrange inspection — without implying completed sales until they happen on the ground.'
                : 'وثّق تفاصيل الحلال وناقش الشروط ورتّب المعاينة — دون ادعاء مبيعات مكتملة قبل حدوثها ميدانياً.'}
            </p>
            <div className="grid grid-cols-2 gap-[clamp(4px,1cqi,12px)] pt-0.5 sm:pt-1">
              <div className="rounded-[clamp(6px,1cqi,12px)] bg-white/8 border border-white/12 p-[clamp(5px,1.2cqi,14px)]">
                <span
                  data-preserve-size
                  className="block font-display text-[clamp(9px,1.6cqi,20px)] font-black text-[#E6C891] tabular-nums leading-tight"
                >
                  {verifiedBreederCount}
                </span>
                <span
                  data-preserve-size
                  className="mt-0.5 block text-[clamp(5.6px,1cqi,12px)] text-[#EFE3CE]/80 font-semibold leading-tight"
                >
                  {isEn ? 'Verified ranch profiles' : 'ملفات مراح موثقة'}
                </span>
              </div>
              <div className="rounded-[clamp(6px,1cqi,12px)] bg-white/8 border border-white/12 p-[clamp(5px,1.2cqi,14px)]">
                <span
                  data-preserve-size
                  className="block font-display text-[clamp(9px,1.6cqi,20px)] font-black text-[#E6C891] leading-tight"
                >
                  Shouf
                </span>
                <span
                  data-preserve-size
                  className="mt-0.5 block text-[clamp(5.6px,1cqi,12px)] text-[#EFE3CE]/80 font-semibold leading-tight"
                >
                  {isEn ? 'Field inspection first' : 'معاينة ميدانية أولاً'}
                </span>
              </div>
            </div>
            <div className="pt-0.5 sm:pt-2 flex flex-nowrap items-center gap-[clamp(4px,1cqi,12px)]">
              {onNavigate && (
                <button
                  type="button"
                  data-preserve-size
                  onClick={() => onNavigate('add')}
                  className="rifad-hero-focus h-[clamp(19px,3.6cqi,44px)] inline-flex items-center justify-center gap-[clamp(2px,0.7cqi,8px)] px-[clamp(6px,1.6cqi,20px)] rounded-[clamp(5px,1cqi,12px)] bg-[#C79A54] hover:bg-[#D4AA68] text-[#1A140D] text-[clamp(6.2px,1.15cqi,14px)] font-black transition-colors cursor-pointer whitespace-nowrap shadow-sm"
                >
                  <Plus className="w-[clamp(8px,1.3cqi,16px)] h-[clamp(8px,1.3cqi,16px)] shrink-0" aria-hidden="true" />
                  <span>{isEn ? 'Post a listing' : 'أضف إعلانك'}</span>
                </button>
              )}
              {onFilterCategory ? (
                <button
                  type="button"
                  data-preserve-size
                  onClick={() => onFilterCategory('cat_camels')}
                  className="rifad-hero-focus h-[clamp(19px,3.6cqi,44px)] inline-flex items-center justify-center gap-[clamp(2px,0.7cqi,8px)] px-[clamp(6px,1.4cqi,16px)] rounded-[clamp(5px,1cqi,12px)] bg-white/10 hover:bg-white/16 border border-white/20 text-white text-[clamp(6.2px,1.15cqi,14px)] font-bold transition-colors cursor-pointer whitespace-nowrap"
                >
                  <span>{isEn ? 'Browse camels' : 'تصفح الإبل'}</span>
                  <DirArrow className="w-[clamp(7px,1.2cqi,15px)] h-[clamp(7px,1.2cqi,15px)] shrink-0" aria-hidden="true" />
                </button>
              ) : null}
            </div>
          </div>

          <div className="col-span-7 grid grid-cols-2 gap-[clamp(4px,1.2cqi,14px)] min-w-0">
            {[
              {
                icon: ShieldCheck,
                title: isEn ? 'Ranch & herd profile' : 'ملف المراح والسجل',
                body: isEn
                  ? 'Show region, vaccination notes, and lineage where available on your public seller profile.'
                  : 'اعرض المنطقة وملاحظات التحصين والنسب في ملف البائع العام عند توفرها.',
              },
              {
                icon: Scale,
                title: isEn ? 'Limit or open soum' : 'بالحد أو على السوم',
                body: isEn
                  ? 'Choose fixed price or transparent bidding with a clear offer history when enabled on a listing.'
                  : 'اختر السعر المحدد أو السوم الشفاف مع سجل عروض واضح عند تفعيله في الإعلان.',
              },
              {
                icon: PhoneCall,
                title: isEn ? 'Direct contact channels' : 'قنوات تواصل مباشرة',
                body: isEn
                  ? 'Phone, WhatsApp, and in-app chat to coordinate inspection appointments.'
                  : 'جوال وواتساب ومحادثة داخل التطبيق لتنسيق مواعيد المعاينة.',
              },
              {
                icon: Eye,
                title: isEn ? 'Shouf & Houf inspection' : 'معاينة الشوف والحوف',
                body: isEn
                  ? 'Agreements happen after on-site inspection — the platform documents the listing, not the handshake.'
                  : 'الاتفاق يتم بعد المعاينة على الطبيعة — المنصة توثّق الإعلان لا الإتمام الميداني.',
              },
              {
                icon: Award,
                title: isEn ? 'Ratings when earned' : 'تقييمات عند تحققها',
                body: isEn
                  ? 'Buyer ratings appear on profiles when real interactions produce them — never fabricated counts.'
                  : 'تظهر تقييمات المشترين على الملفات عند تحققها فعلياً — دون أرقام مبتكرة.',
              },
              {
                icon: MessageCircle,
                title: isEn ? 'Clear commission pledge' : 'إقرار عمولة شفاف',
                body: isEn
                  ? 'Published commission rules apply to real listings; illustrative samples are labeled separately.'
                  : 'قواعد العمولة المنشورة تخص الإعلانات الحقيقية؛ النماذج التوضيحية مُوسَّمة بشكل منفصل.',
              },
            ].map((tool) => {
              const ToolIcon = tool.icon;
              return (
                <div
                  key={tool.title}
                  className="rounded-[clamp(6px,1.3cqi,16px)] bg-white/[0.06] hover:bg-white/[0.1] border border-white/12 p-[clamp(5px,1.3cqi,16px)] transition-colors flex flex-row items-start gap-[clamp(4px,1.1cqi,14px)] min-w-0"
                >
                  <div
                    aria-hidden="true"
                    className="w-[clamp(16px,3.2cqi,40px)] h-[clamp(16px,3.2cqi,40px)] rounded-[clamp(4px,1cqi,12px)] bg-[#C79A54]/18 border border-[#C79A54]/35 text-[#E6C891] flex items-center justify-center shrink-0"
                  >
                    <ToolIcon className="w-[clamp(8px,1.6cqi,19px)] h-[clamp(8px,1.6cqi,19px)]" />
                  </div>
                  <div className="min-w-0">
                    <h3
                      data-preserve-size
                      className="font-display text-[clamp(6.2px,1.15cqi,14px)] font-extrabold text-white leading-tight sm:leading-snug"
                    >
                      {tool.title}
                    </h3>
                    <p
                      data-preserve-size
                      className="mt-[clamp(1px,0.35cqi,4px)] text-[clamp(5.2px,0.95cqi,12px)] text-[#EFE3CE]/78 leading-tight sm:leading-relaxed"
                    >
                      {tool.body}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {categorySamples.length > 0 && (
        <section
          aria-labelledby="breeders-category-samples-heading"
          className="[container-type:inline-size] pt-[clamp(14px,2.4cqi,32px)] border-t border-[#D8CDBB]/80 dark:border-white/10 w-full min-w-0"
        >
          <div className="max-w-3xl min-w-0">
            <h2
              id="breeders-category-samples-heading"
              data-preserve-size
              className="font-display text-[clamp(11.5px,1.9cqi,23px)] font-extrabold text-[#1A140D] dark:text-[#F4EBDD] leading-snug"
            >
              {isEn ? 'Category layout samples' : 'نماذج عرض الإبل والحلال'}
            </h2>
            <p
              data-preserve-size
              className="mt-[clamp(2px,0.4cqi,6px)] text-[clamp(7.5px,1.1cqi,13.5px)] text-[#4F4336] dark:text-[#E4D1AB]/80 leading-snug"
            >
              {isEn
                ? 'Illustrative cards for camels and livestock listing layouts.'
                : 'بطاقات توضيحية لتخطيط عروض الإبل والأغنام — دون بيعات مسجّلة.'}
            </p>
          </div>
          <div className="mt-[clamp(10px,1.8cqi,22px)] grid grid-cols-2 gap-[clamp(8px,1.8cqi,22px)] w-full min-w-0 items-stretch">
            {categorySamples.map((sample) => (
              <CompactShowcaseCard
                key={sample.id}
                item={sample}
                isEn={isEn}
                text={text}
                image={image}
                formatSar={formatSar}
              />
            ))}
          </div>
        </section>
      )}

      {storyShowcase && (
        <section
          aria-labelledby="breeders-stories-heading"
          className="[container-type:inline-size] pt-[clamp(10px,1.8cqi,24px)] pb-[clamp(6px,1.2cqi,16px)] w-full min-w-0"
        >
          <div className="flex items-end justify-between gap-[clamp(6px,1.2cqi,16px)] pb-[clamp(8px,1.4cqi,18px)] border-b border-[#D8CDBB]/80 dark:border-white/10">
            <div className="min-w-0 max-w-3xl">
              <span
                data-preserve-size
                className="block text-[clamp(7.2px,0.95cqi,11.5px)] font-extrabold tracking-[0.08em] sm:tracking-[0.12em] text-[var(--color-gold-hover)] dark:text-[var(--color-gold)]"
              >
                {isEn ? 'ILLUSTRATIVE QUOTE' : 'اقتباس توضيحي'}
              </span>
              <h2
                id="breeders-stories-heading"
                data-preserve-size
                className="mt-[clamp(2px,0.35cqi,5px)] font-display text-[clamp(11.5px,1.9cqi,23px)] font-extrabold text-[#1A140D] dark:text-[#F4EBDD] leading-snug"
              >
                {text(storyShowcase.title)}
              </h2>
            </div>
            {onNavigate && (
              <button
                type="button"
                data-preserve-size
                onClick={() => onNavigate('how')}
                className="rifad-hero-focus inline-flex items-center gap-[clamp(3px,0.5cqi,6px)] text-[clamp(7.5px,1.08cqi,13px)] font-extrabold text-[#4E3B29] dark:text-[var(--color-gold)] hover:underline cursor-pointer shrink-0 whitespace-nowrap"
              >
                <span>{isEn ? 'How verification works' : 'آلية التوثيق'}</span>
                <DirArrow
                  className="w-[clamp(9px,1.2cqi,15px)] h-[clamp(9px,1.2cqi,15px)] shrink-0"
                  aria-hidden="true"
                />
              </button>
            )}
          </div>
          <blockquote className="mt-[clamp(10px,1.8cqi,22px)] w-full bg-white dark:bg-[var(--color-surface)] rounded-[clamp(10px,1.5cqi,18px)] border border-[#D8CDBB] dark:border-white/15 border-s-[clamp(3px,0.4cqi,5px)] border-s-[var(--color-gold)] p-[clamp(10px,2.2cqi,28px)] shadow-[0_6px_22px_-16px_rgba(61,46,32,0.12)] flex flex-col gap-[clamp(6px,1.1cqi,14px)]">
            <div className="flex items-center justify-between gap-2">
              <span
                data-preserve-size
                className="text-[clamp(6.8px,0.95cqi,11.5px)] font-bold text-[var(--color-gold-hover)] dark:text-[var(--color-gold)]"
              >
                {text(storyShowcase.disclosure)}
              </span>
              <Quote
                aria-hidden="true"
                className="w-[clamp(13px,1.9cqi,24px)] h-[clamp(13px,1.9cqi,24px)] text-[var(--color-gold)]/55 shrink-0"
              />
            </div>
            <p
              data-preserve-size
              className="text-[clamp(8px,1.22cqi,15px)] text-[#1A140D] dark:text-[#F4EBDD] leading-relaxed"
            >
              {text(storyShowcase.body)}
            </p>
            <footer className="pt-[clamp(6px,1.1cqi,14px)] border-t border-[#D8CDBB]/70 dark:border-white/10 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
              <cite
                data-preserve-size
                className="not-italic font-display text-[clamp(8px,1.18cqi,14.5px)] font-extrabold text-[#1A140D] dark:text-[#F4EBDD]"
              >
                {text(storyShowcase.storyAttribution)}
              </cite>
              <span
                data-preserve-size
                className="text-[clamp(6.8px,1cqi,12px)] text-[#4F4336] dark:text-[#E4D1AB]/75"
              >
                {text(storyShowcase.storyRole)}
              </span>
            </footer>
          </blockquote>
        </section>
      )}

      <Modal
        open={Boolean(selectedDeal)}
        onClose={() => setSelectedDeal(null)}
        title={selectedDeal ? text(selectedDeal.title) : ''}
        subtitle={
          selectedDeal
            ? `${text(selectedDeal.breedLabel)} · ${text(selectedDeal.city)}`
            : undefined
        }
        size="lg"
      >
        {selectedDeal && (
          <div className="space-y-4 sm:space-y-5">
            <p
              data-preserve-size
              className="text-xs font-bold text-[var(--color-gold-hover)] dark:text-[var(--color-gold)]"
            >
              {text(selectedDeal.disclosure)}
            </p>
            <div className="relative aspect-[16/10] w-full rounded-xl overflow-hidden border border-[var(--color-border)] bg-[var(--color-cream)]">
              <SafeImage
                src={resolveImageSrc(selectedDeal)}
                alt={text(selectedDeal.title)}
                className="w-full h-full object-cover object-[50%_18%]"
              />
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 sm:gap-3">
              <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-canvas)] p-3">
                <span data-preserve-size className="block text-[11px] font-semibold text-[var(--color-muted)]">
                  {isEn ? 'Indicative price' : 'سعر استرشادي'}
                </span>
                <span
                  data-preserve-size
                  className="mt-0.5 block font-display text-base sm:text-lg font-black text-[var(--color-gold-hover)] dark:text-[var(--color-gold)] tabular-nums"
                >
                  {selectedDeal.illustrativePriceSar != null
                    ? `${formatSar(selectedDeal.illustrativePriceSar)} ${isEn ? 'SAR' : 'ر.س'}`
                    : '—'}
                </span>
              </div>
              <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-canvas)] p-3">
                <span data-preserve-size className="block text-[11px] font-semibold text-[var(--color-muted)]">
                  {isEn ? 'Quantity' : 'العدد'}
                </span>
                <span data-preserve-size className="mt-0.5 block font-display text-sm font-extrabold text-[var(--color-ink)]">
                  {text(selectedDeal.headCount) || '—'}
                </span>
              </div>
              <div className="col-span-2 sm:col-span-1 rounded-xl border border-[var(--color-border)] bg-[var(--color-canvas)] p-3">
                <span data-preserve-size className="block text-[11px] font-semibold text-[var(--color-muted)]">
                  {isEn ? 'Offer mode' : 'طريقة العرض'}
                </span>
                <span data-preserve-size className="mt-0.5 block font-display text-sm font-extrabold text-[var(--color-ink)]">
                  {text(selectedDeal.saleMode)}
                </span>
              </div>
            </div>
            <p data-preserve-size className="text-xs sm:text-[13px] text-[var(--color-muted)] leading-relaxed">
              {text(selectedDeal.body)}
            </p>
            {specLines(selectedDeal).length > 0 && (
              <div className="grid grid-cols-2 gap-1.5 sm:gap-2">
                {specLines(selectedDeal).map((spec) => (
                  <SpecBullet key={spec} label={spec} />
                ))}
              </div>
            )}
            <div className="pt-3 border-t border-[var(--color-border)] flex flex-wrap items-center justify-end gap-2">
              {selectedDeal.sellerUserId && (
                <button
                  type="button"
                  data-preserve-size
                  onClick={() => {
                    setSelectedDeal(null);
                    onOpenSeller(selectedDeal.sellerUserId);
                  }}
                  className="h-9 sm:h-10 px-3.5 sm:px-4 rounded-xl bg-[#4E3B29] hover:bg-[#3D2E20] dark:bg-[#C79A54] dark:text-[#1A140D] text-white text-xs sm:text-sm font-extrabold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                >
                  <span>{isEn ? 'Seller profile' : 'ملف البائع'}</span>
                  <DirArrow size={14} aria-hidden="true" />
                </button>
              )}
              {selectedDeal.listingId && onOpenListing && (
                <button
                  type="button"
                  data-preserve-size
                  onClick={() => {
                    setSelectedDeal(null);
                    onOpenListing(selectedDeal.listingId);
                  }}
                  className="h-9 sm:h-10 px-3.5 sm:px-4 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] hover:border-[var(--color-gold)] text-xs sm:text-sm font-bold cursor-pointer transition-colors"
                >
                  {isEn ? 'Open sample listing' : 'فتح الإعلان التوضيحي'}
                </button>
              )}
              {onFilterCategory && (
                <button
                  type="button"
                  data-preserve-size
                  onClick={() => {
                    const cat = (selectedDeal.kind === 'camels' ? 'cat_camels' : 'cat_sheep') as string;
                    setSelectedDeal(null);
                    onFilterCategory(cat);
                  }}
                  className="h-9 sm:h-10 px-3.5 sm:px-4 rounded-xl border border-[var(--color-border)] hover:border-[var(--color-gold)] text-xs sm:text-sm font-bold cursor-pointer transition-colors"
                >
                  {isEn ? 'Browse market' : 'تصفح السوق'}
                </button>
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

function CompactShowcaseCard({
  item,
  isEn,
  text,
  image,
  formatSar,
}: {
  item: ShowcaseItem;
  isEn: boolean;
  text: (value: Bilingual | undefined | null, fallback?: string) => string;
  image: (ref: ImageRef | undefined | null) => ResolvedImage | null;
  formatSar: (n: number) => string;
}) {
  const src = image(item.image)?.src || item.image;
  return (
    <article className="group rounded-[clamp(9px,1.4cqi,18px)] border border-[#D8CDBB] dark:border-white/15 bg-white dark:bg-[var(--color-surface)] overflow-hidden flex flex-col min-w-0 h-full shadow-[0_6px_20px_-16px_rgba(61,46,32,0.14)] hover:border-[var(--color-gold)]/70 transition-colors">
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-[var(--color-cream)]">
        <SafeImage
          src={src}
          alt={text(item.title)}
          className="h-full w-full object-cover object-[50%_20%] group-hover:scale-[1.03] transition-transform duration-500"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#1A140D]/60 via-transparent to-transparent"
        />
        <span
          data-preserve-size
          className="absolute bottom-[clamp(5px,1cqi,12px)] start-[clamp(5px,1cqi,12px)] text-[clamp(5.8px,0.88cqi,11px)] font-bold bg-[#1A140D]/68 backdrop-blur-[2px] border border-white/15 text-[#F5E6C8] px-[clamp(5px,0.8cqi,10px)] py-[clamp(2px,0.35cqi,4px)] rounded-[clamp(4px,0.6cqi,7px)] leading-tight max-w-[90%] truncate"
        >
          {text(item.disclosure)}
        </span>
      </div>
      <div className="p-[clamp(8px,1.6cqi,20px)] flex flex-col justify-between flex-1 gap-[clamp(4px,0.8cqi,10px)] min-w-0">
        <div className="space-y-[clamp(2px,0.45cqi,6px)] min-w-0">
          <h3
            data-preserve-size
            className="font-display text-[clamp(8px,1.32cqi,16px)] font-extrabold text-[#1A140D] dark:text-[#F4EBDD] line-clamp-2 leading-snug"
          >
            {text(item.title)}
          </h3>
          <p
            data-preserve-size
            className="text-[clamp(6.4px,1.02cqi,13px)] text-[#4F4336] dark:text-[#E4D1AB]/80 line-clamp-2 leading-[1.42] sm:leading-relaxed"
          >
            {text(item.summary)}
          </p>
        </div>
        <div className="pt-[clamp(4px,0.8cqi,10px)] border-t border-[#D8CDBB]/65 dark:border-white/10 flex items-baseline justify-between gap-2">
          <span
            data-preserve-size
            className="text-[clamp(6px,0.88cqi,11px)] font-semibold text-[#6E5E4E] dark:text-[#E4D1AB]/70 whitespace-nowrap"
          >
            {isEn ? 'Indicative' : 'سعر استرشادي'}
          </span>
          <p
            data-preserve-size
            className="font-display text-[clamp(8px,1.3cqi,15.5px)] font-black text-[var(--color-gold-hover)] dark:text-[var(--color-gold)] tabular-nums whitespace-nowrap"
          >
            {item.illustrativePriceSar != null
              ? `${formatSar(item.illustrativePriceSar)} ${isEn ? 'SAR' : 'ر.س'}`
              : '—'}
          </p>
        </div>
      </div>
    </article>
  );
}

function SpecBullet({ label }: { label: string }) {
  return (
    <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--color-ink)]">
      <ShieldCheck size={14} className="text-emerald-600 dark:text-emerald-400 shrink-0" aria-hidden="true" />
      <span data-preserve-size>{label}</span>
    </div>
  );
}