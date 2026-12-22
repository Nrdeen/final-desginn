import { StyledSelect } from './StyledSelect';
import { useState } from 'react';
import {
  ArrowLeft,
  BadgeCheck,
  BadgePercent,
  BookOpen,
  Calculator,
  CalendarClock,
  CheckCircle2,
  Headphones,
  Layers,
  MapPin,
  MessageSquare,
  PlusCircle,
  Scale,
  Send,
  ShieldCheck,
  Star,
  Truck,
  Wheat,
} from 'lucide-react';
import { api } from '../lib/api';
import {
  isValidSaudiMobile,
  normalizeSaudiPhoneDigits,
  SAUDI_REGIONS_13,
  SERVICE_PARTNER_TYPES,
} from '../lib/marketplace-tools';
import type { PageView } from '../lib/router';
import { useI18n } from '../lib/i18n';
import { useCms, useCmsNavigate } from '../lib/cms/context';
import { pickList } from '../lib/cms/runtime';
import type { ServiceIconKey } from '../lib/cms/types';
import { DynamicHeroBanner } from './DynamicHeroBanner';
import { usePageCopy } from './cms/CmsPublic';

interface ServicesViewProps {
  onNavigate: (page: PageView) => void;
  onContactSupport: () => void;
  onNotify: (msg: string) => void;
}

type AudienceFilter = 'all' | 'buy' | 'sell' | 'breed';

interface ServiceItem {
  id: string;
  kicker?: string;
  title: string;
  subtitle: string;
  points: string[];
  audiences: Array<'buy' | 'sell' | 'breed'>;
  ctaLabel: string;
  target: string;
  icon: typeof PlusCircle;
}

const SERVICE_ICONS: Record<ServiceIconKey, typeof PlusCircle> = {
  scale: Scale,
  calendar: CalendarClock,
  calculator: Calculator,
  wheat: Wheat,
  truck: Truck,
  book: BookOpen,
  badge: BadgeCheck,
  plus: PlusCircle,
};

const JOURNEY_STEPS = [
  {
    num: '01',
    title: 'ابحث وقارن',
    body: 'حدّد السلالة والمنطقة والغرض وقارن بين الإعلانات والمواصفات ومؤشر الأسعار.',
  },
  {
    num: '02',
    title: 'عاين وتأكد',
    body: 'راجع الصور والفيديو، اطّلع على حالة التحصين، وتواصل مباشرة مع المربي للاستفسار.',
  },
  {
    num: '03',
    title: 'اتفق وأتمّ',
    body: 'قدّم عرض السعر أو اطلب خدمة النقل والفحص البيطري المرافقة لإتمام صفقتك باطمئنان.',
  },
];

export function ServicesView({ onNavigate, onContactSupport, onNotify }: ServicesViewProps) {
  const [audience, setAudience] = useState<AudienceFilter>('all');
  const { lang } = useI18n();
  const { docs, text } = useCms();
  const cmsNavigate = useCmsNavigate();
  const pageCopy = usePageCopy();
  const journeySteps = JOURNEY_STEPS.map((step, index) => ({
    ...step,
    title: pageCopy.text(`services.journey.step${index + 1}.title`),
    body: pageCopy.text(`services.journey.step${index + 1}.body`),
  }));
  const SERVICES_CATALOG: ServiceItem[] = docs.offerings.services
    .filter((service) => service.visible)
    .map((service) => ({
      id: service.id,
      kicker: text(service.kicker) || undefined,
      title: text(service.title),
      subtitle: text(service.description),
      points: pickList(service.points, lang).map((point) => text({ ar: point, en: point })),
      audiences: service.audiences,
      ctaLabel: text(service.ctaLabel),
      target: service.target,
      icon: SERVICE_ICONS[service.icon] || PlusCircle,
    }));

  const [serviceType, setServiceType] = useState<string>(SERVICE_PARTNER_TYPES[0]);
  const [region, setRegion] = useState<string>(SAUDI_REGIONS_13[0]);
  const [phone, setPhone] = useState('');
  const [name, setName] = useState('');
  const [details, setDetails] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [submittedRef, setSubmittedRef] = useState<{
    referenceId: string;
    serviceType: string;
    region: string;
  } | null>(null);

  const visibleServices =
    audience === 'all'
      ? SERVICES_CATALOG
      : SERVICES_CATALOG.filter((s) => s.audiences.includes(audience));

  const filterTabs: Array<{ id: AudienceFilter; label: string; count: number }> = [
    { id: 'all', label: 'الكل', count: SERVICES_CATALOG.length },
    {
      id: 'buy',
      label: 'للمشتري',
      count: SERVICES_CATALOG.filter((s) => s.audiences.includes('buy')).length,
    },
    {
      id: 'sell',
      label: 'للبائع',
      count: SERVICES_CATALOG.filter((s) => s.audiences.includes('sell')).length,
    },
    {
      id: 'breed',
      label: 'للمربي',
      count: SERVICES_CATALOG.filter((s) => s.audiences.includes('breed')).length,
    },
  ];

  const handleSubmitRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    const cleanPhone = normalizeSaudiPhoneDigits(phone);
    if (!isValidSaudiMobile(cleanPhone)) {
      setFormError('أدخل رقم جوال سعودي صحيح يبدأ بـ 05 ويتكون من 10 أرقام');
      return;
    }
    if (details.trim().length < 6) {
      setFormError('يرجى كتابة تفاصيل الطلب (6 أحرف على الأقل)');
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.submitServiceRequest({
        serviceType,
        region,
        phone: cleanPhone,
        name: name.trim() || undefined,
        details: details.trim(),
      });
      setSubmittedRef({
        referenceId: res.referenceId,
        serviceType: res.serviceType,
        region: res.region,
      });
      setPhone('');
      setName('');
      setDetails('');
      onNotify(`تم تسجيل طلب الخدمة برقم مرجعي ${res.referenceId}`);
    } catch (err: any) {
      setFormError(err?.message || 'تعذر إرسال الطلب، حاول مرة أخرى');
    } finally {
      setSubmitting(false);
    }
  };

  const selectServiceAndScroll = (targetType: string) => {
    setServiceType(targetType);
    const el = document.getElementById('service-request');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="bg-[var(--color-canvas)] transition-colors">
      <DynamicHeroBanner
        pageKey="services"
        variant="emerald-royal"
          breadcrumbs={[
            { label: 'الرئيسية', onClick: () => onNavigate('home') },
            { label: 'الخدمات والأدوات' },
          ]}
          contextLabel="تغطية 13 منطقة إدارية"
          stats={[
            {
              label: 'أدوات وخدمات',
              value: SERVICES_CATALOG.length.toLocaleString('en-US'),
              accent: true,
            },
            {
              label: 'مناطق التغطية',
              value: SAUDI_REGIONS_13.length.toLocaleString('en-US'),
            },
            {
              label: 'مسارات الطلب',
              value: SERVICE_PARTNER_TYPES.length.toLocaleString('en-US'),
            },
          ]}
          actions={
            <>
              <a
                href="#service-request"
                className="min-h-[34px] sm:min-h-[40px] px-2.5 sm:px-4 py-1.5 sm:py-2 rounded-lg sm:rounded-xl bg-[var(--color-green)] hover:bg-[var(--color-green-hover)] text-white text-[11px] sm:text-sm font-extrabold inline-flex items-center gap-1.5 sm:gap-2 whitespace-nowrap transition-colors shadow-xs"
              >
                <span>اطلب خدمة نقل أو فحص</span>
                <ArrowLeft size={13} className="sm:w-[15px] sm:h-[15px] shrink-0" aria-hidden="true" />
              </a>
              <button
                type="button"
                onClick={() => onNavigate('weights')}
                className="min-h-[34px] sm:min-h-[40px] px-2.5 sm:px-3.5 py-1.5 sm:py-2 rounded-lg sm:rounded-xl bg-[var(--color-surface)] hover:bg-[var(--color-surface-warm)] border border-[var(--color-border)]/45 text-[var(--color-ink)] hover:text-[var(--color-green-ink)] text-[11px] sm:text-sm font-bold inline-flex items-center gap-1.5 sm:gap-2 whitespace-nowrap transition-colors shadow-xs cursor-pointer"
              >
                <Scale size={13} className="text-[var(--color-gold-hover)] dark:text-[var(--color-gold)] sm:w-[15px] sm:h-[15px] shrink-0" aria-hidden="true" />
                <span>حاسبة الوزن الذكية</span>
              </button>
            </>
          }
          visual={
            <div className="flex flex-col justify-between h-full gap-3">
              <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-white/15">
                <span className="text-xs font-extrabold text-white">
                  مجهّز مسار الخدمة الميدانية
                </span>
                <StyledSelect
                  aria-label="اختيار منطقة الخدمة"
                  value={region}
                  onChange={(e) => setRegion(e.target.value)}
                  className="px-2 py-1 rounded-lg bg-white/[0.08] border border-white/20 text-[11px] font-bold text-[#F3E8D3] focus:outline-none focus:border-[#C79A54] cursor-pointer"
                >
                  {SAUDI_REGIONS_13.map((r) => (
                    <option key={r} value={r} className="bg-[#3D2E20] text-white">
                      {r}
                    </option>
                  ))}
                </StyledSelect>
              </div>

              <div className="space-y-2">
                {SERVICE_PARTNER_TYPES.slice(0, 3).map((srvType, idx) => {
                  const selected = serviceType === srvType;
                  const NodeIcon = idx === 0 ? Truck : idx === 1 ? ShieldCheck : Layers;
                  return (
                    <button
                      key={srvType}
                      type="button"
                      onClick={() => selectServiceAndScroll(srvType)}
                      className={`w-full p-2.5 rounded-xl border text-start flex items-center justify-between gap-2.5 transition-colors cursor-pointer ${
                        selected
                          ? 'bg-[#F3E8D3] text-[#1A140D] border-[#C79A54]'
                          : 'bg-white/[0.06] border-white/15 text-white hover:border-[#E4D1AB]/65'
                      }`}
                    >
                      <span className="inline-flex items-center gap-2.5 min-w-0">
                        <span
                          className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                            selected
                              ? 'bg-[#3D2E20] text-[#E4D1AB]'
                              : 'bg-white/[0.08] border border-white/15 text-[#E4D1AB]'
                          }`}
                        >
                          <NodeIcon size={16} aria-hidden="true" />
                        </span>
                        <span className="text-xs font-bold truncate">{srvType}</span>
                      </span>
                      <ArrowLeft
                        size={14}
                        className={selected ? 'text-[#3D2E20] shrink-0' : 'text-[#E4D1AB] shrink-0'}
                        aria-hidden="true"
                      />
                    </button>
                  );
                })}
              </div>
            </div>
          }
          interactiveDock={
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="text-[var(--color-muted)] font-semibold">
                المسار المحدد حالياً:{' '}
                <strong className="text-[var(--color-green-ink)] dark:text-[#C79A54]">
                  {serviceType}
                </strong>{' '}
                · {region}
              </span>
              <a
                href="#service-request"
                className="text-xs font-bold text-[var(--color-green-ink)] hover:underline inline-flex items-center gap-1"
              >
                <span>إرسال طلب الخدمة</span>
                <ArrowLeft size={13} aria-hidden="true" />
              </a>
            </div>
          }
        />

      {/* Catalog Section — Centered Luxury 4-Column Services Showcase */}
      <section className="[container-type:inline-size] max-w-7xl mx-auto px-2 sm:px-6 lg:px-8 py-[clamp(18px,3.2cqi,46px)] space-y-[clamp(12px,2.2cqi,30px)]">
        {/* Centered Ornamented Heading */}
        <div className="flex flex-col items-center text-center gap-[clamp(4px,0.7cqi,10px)]">
          <div className="flex items-center justify-center gap-[clamp(6px,1cqi,14px)] mb-[clamp(1px,0.3cqi,4px)]" aria-hidden="true">
            <span className="h-[1px] sm:h-[1.5px] w-[clamp(28px,6cqi,86px)] bg-gradient-to-l from-[#C79A54] to-transparent" />
            <span className="inline-block w-[clamp(3px,0.45cqi,5px)] h-[clamp(3px,0.45cqi,5px)] rotate-45 bg-[#C79A54]" />
            <Layers className="w-[clamp(14px,2cqi,26px)] h-[clamp(14px,2cqi,26px)] text-[#A8792D] dark:text-[#D9B16A]" strokeWidth={1.9} />
            <span className="inline-block w-[clamp(3px,0.45cqi,5px)] h-[clamp(3px,0.45cqi,5px)] rotate-45 bg-[#C79A54]" />
            <span className="h-[1px] sm:h-[1.5px] w-[clamp(28px,6cqi,86px)] bg-gradient-to-r from-[#C79A54] to-transparent" />
          </div>

          <h2
            data-preserve-size
            className="font-display text-[clamp(14px,2.7cqi,34px)] font-black text-[#2B1F15] dark:text-[#F6ECDC] leading-tight tracking-tight"
          >
            {pageCopy.text('services.catalog.title')}
          </h2>
          <p
            data-preserve-size
            className="max-w-2xl text-[clamp(7.5px,1.25cqi,15.5px)] font-medium text-[#5A4B3D] dark:text-[#E4D1AB]/80 leading-snug"
          >
            {pageCopy.text('services.catalog.subtitle')}
          </p>

          {/* Compact Centered Filter Tabs */}
          <div
            role="tablist"
            aria-label="تصفية الخدمات حسب الفئة"
            className="mt-[clamp(4px,0.8cqi,12px)] inline-flex flex-nowrap items-center gap-[clamp(2px,0.35cqi,4px)] p-[clamp(2px,0.35cqi,4px)] rounded-full bg-[#F3ECE0] dark:bg-white/[0.06] border border-[#E2D4BC] dark:border-white/15 max-w-full overflow-x-auto no-scrollbar"
          >
            {filterTabs.map((tab) => {
              const active = audience === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  data-preserve-size
                  aria-selected={active}
                  onClick={() => setAudience(tab.id)}
                  className={`rifad-hero-focus h-[clamp(19px,2.6cqi,33px)] px-[clamp(7px,1.25cqi,16px)] rounded-full text-[clamp(6.8px,0.96cqi,12px)] font-bold leading-none whitespace-nowrap shrink-0 transition-all cursor-pointer tabular-nums inline-flex items-center justify-center ${
                    active
                      ? 'bg-gradient-to-b from-[#B98532] to-[#8C601D] text-white shadow-xs'
                      : 'text-[#5A4B3D] dark:text-[#E4D1AB]/80 hover:text-[#2B1F15] dark:hover:text-white'
                  }`}
                >
                  {tab.label} ({tab.count})
                </button>
              );
            })}
          </div>
        </div>

        {/* 4-Column Centered Service Cards Grid (mirrors desktop on mobile) */}
        <div className="grid grid-cols-4 gap-[clamp(5px,1.35cqi,18px)] items-stretch">
          {visibleServices.map((item, idx) => {
            const Icon = item.icon;
            const isFeatured =
              Boolean(item.kicker?.includes('الأكثر استخداماً')) ||
              (audience === 'all' && idx === 0);

            return (
              <article
                key={item.id}
                onClick={() => cmsNavigate(item.target)}
                className={`group relative overflow-hidden rounded-[clamp(9px,1.5cqi,20px)] border transition-all duration-200 hover:-translate-y-1 cursor-pointer flex flex-col items-center text-center justify-between gap-[clamp(6px,1.15cqi,16px)] px-[clamp(6px,1.6cqi,22px)] pt-[clamp(12px,2cqi,26px)] pb-[clamp(9px,1.7cqi,22px)] min-w-0 ${
                  isFeatured
                    ? 'bg-gradient-to-b from-[#FAF1E1] via-[#FDF9F1] to-[#F5EBDC] dark:from-[#382A1C] dark:via-[#2C2117] dark:to-[#241B12] border-[#D8BA87] dark:border-[#C79A54]/55 shadow-[0_10px_26px_-12px_rgba(140,96,29,0.28)] dark:shadow-[0_12px_28px_-14px_rgba(0,0,0,0.55)]'
                    : 'bg-gradient-to-b from-[#FFFDF9] to-[#FCF9F3] dark:from-[#261E17] dark:to-[#201913] border-[#EAE0CF] dark:border-white/12 hover:border-[#D4B684] dark:hover:border-[#C79A54]/45 shadow-[0_8px_22px_-14px_rgba(61,46,32,0.14)] dark:shadow-[0_10px_24px_-16px_rgba(0,0,0,0.5)]'
                }`}
              >
                {/* Decorative sweeping corner sheen on the featured card */}
                {isFeatured && (
                  <>
                    <svg
                      aria-hidden="true"
                      viewBox="0 0 120 120"
                      className="pointer-events-none absolute top-0 end-0 w-[clamp(36px,7.5cqi,96px)] h-[clamp(36px,7.5cqi,96px)] opacity-75 dark:opacity-20"
                      fill="none"
                    >
                      <path
                        d="M120 0H24C58 14 96 42 120 88V0Z"
                        fill="url(#rifadSrvSheen)"
                      />
                      <defs>
                        <linearGradient id="rifadSrvSheen" x1="120" y1="0" x2="36" y2="72" gradientUnits="userSpaceOnUse">
                          <stop stopColor="#DFC394" stopOpacity="0.65" />
                          <stop offset="1" stopColor="#F5EBDC" stopOpacity="0.08" />
                        </linearGradient>
                      </defs>
                    </svg>

                    <span
                      data-preserve-size
                      className="absolute top-[clamp(3px,0.55cqi,7px)] start-0 z-10 inline-flex items-center gap-[clamp(1.5px,0.3cqi,4px)] rounded-e-[clamp(4px,0.65cqi,8px)] bg-gradient-to-l from-[#A8782B] to-[#C28F3A] text-white px-[clamp(4px,0.8cqi,11px)] py-[clamp(2px,0.32cqi,4px)] text-[clamp(4.8px,0.78cqi,10.5px)] font-bold leading-none shadow-xs whitespace-nowrap"
                    >
                      <Star className="w-[clamp(5.5px,0.82cqi,11px)] h-[clamp(5.5px,0.82cqi,11px)] fill-current shrink-0" aria-hidden="true" />
                      <span>الأكثر استخداماً</span>
                    </span>
                  </>
                )}

                <div className="relative z-10 flex flex-col items-center gap-[clamp(4px,0.85cqi,11px)] w-full min-w-0">
                  {/* Soft Squircle Icon Badge */}
                  <div
                    className={`w-[clamp(25px,4.5cqi,56px)] h-[clamp(25px,4.5cqi,56px)] rounded-[clamp(8px,1.4cqi,18px)] flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-105 ${
                      isFeatured
                        ? 'bg-[#F3E5CE] dark:bg-[#C79A54]/22 text-[#8F631F] dark:text-[#E8C47E]'
                        : 'bg-[#F6EFE2] dark:bg-[#C79A54]/14 text-[#9B6E24] dark:text-[#DFB360]'
                    }`}
                  >
                    <Icon className="w-[clamp(13px,2.25cqi,28px)] h-[clamp(13px,2.25cqi,28px)]" strokeWidth={1.85} aria-hidden="true" />
                  </div>

                  {/* Title & Concise 2-Line Description */}
                  <div className="w-full min-w-0 space-y-[clamp(2px,0.45cqi,6px)]">
                    <h3
                      data-preserve-size
                      className="font-display text-[clamp(6.8px,1.25cqi,16px)] font-extrabold text-[#261A10] dark:text-[#F6ECDC] leading-[1.28] line-clamp-2"
                    >
                      {item.title}
                    </h3>
                    <p
                      data-preserve-size
                      className="text-[clamp(5.5px,0.94cqi,12.5px)] font-medium text-[#665649] dark:text-[#E4D1AB]/78 leading-[1.38] sm:leading-[1.52] line-clamp-2"
                    >
                      {item.subtitle}
                    </p>
                  </div>
                </div>

                {/* Centered Pill CTA Button */}
                <button
                  type="button"
                  data-preserve-size
                  onClick={(e) => {
                    e.stopPropagation();
                    cmsNavigate(item.target);
                  }}
                  className={`relative z-10 rifad-hero-focus h-[clamp(17px,2.8cqi,36px)] px-[clamp(7px,1.5cqi,20px)] rounded-full text-[clamp(5.6px,0.94cqi,12.5px)] font-bold leading-none inline-flex items-center justify-center gap-[clamp(2px,0.45cqi,6px)] transition-all cursor-pointer whitespace-nowrap border ${
                    isFeatured
                      ? 'bg-gradient-to-b from-[#B98532] to-[#8C601D] hover:brightness-105 text-white border-[#9B6D23] shadow-[0_6px_14px_-6px_rgba(140,96,29,0.55)]'
                      : 'bg-gradient-to-b from-[#FAF3E7] to-[#F1E3CB] hover:from-[#F3E5CE] hover:to-[#E8D2AF] dark:from-white/[0.08] dark:to-white/[0.04] dark:hover:from-[#C79A54]/25 dark:hover:to-[#C79A54]/15 text-[#3D2E20] dark:text-[#F4EBDD] border-[#DEC69C] dark:border-[#C79A54]/35'
                  }`}
                >
                  <span>فتح الخدمة</span>
                  <ArrowLeft
                    className="w-[clamp(6.5px,1cqi,13px)] h-[clamp(6.5px,1cqi,13px)] shrink-0 transition-transform duration-200 group-hover:-translate-x-0.5"
                    aria-hidden="true"
                  />
                </button>
              </article>
            );
          })}
        </div>
      </section>

      {/* 3-Step Journey + 4 Service Highlights — Dark Espresso Anchor Band */}
      <section className="relative overflow-hidden bg-gradient-to-br from-[#3D2E20] via-[#2E2217] to-[#221810] border-y border-[#C79A54]/30 py-4 sm:py-9 lg:py-12">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 start-1/4 w-[360px] h-[220px] rounded-full bg-[#C79A54]/10 blur-3xl"
        />
        <div className="relative z-10 max-w-7xl mx-auto px-2 sm:px-6 lg:px-8 space-y-2.5 sm:space-y-5 lg:space-y-6">
          <div className="flex flex-row items-end justify-between gap-2 sm:gap-3">
            <div className="min-w-0">
              <h2
                data-preserve-size
                className="font-display text-[11px] min-[390px]:text-[12px] sm:text-[20px] lg:text-[24px] font-extrabold text-[#FBF5EA] leading-snug"
              >
                {pageCopy.text('services.journey.title')}
              </h2>
              <p
                data-preserve-size
                className="mt-0.5 text-[7.5px] min-[390px]:text-[8px] sm:text-[12.5px] lg:text-[13.5px] text-[#E6D6BA]/85 leading-snug"
              >
                {pageCopy.text('services.journey.subtitle')}
              </p>
            </div>
            <button
              type="button"
              data-preserve-size
              onClick={() => onNavigate('how')}
              className="rifad-hero-focus text-[7.5px] min-[390px]:text-[8px] sm:text-[12px] lg:text-[13px] font-bold text-[#E6C891] hover:text-[#F5DCAA] hover:underline inline-flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0 transition-colors"
            >
              <span>{pageCopy.text('services.journey.link')}</span>
              <ArrowLeft className="w-[9px] h-[9px] sm:w-[13px] sm:h-[13px] shrink-0" aria-hidden="true" />
            </button>
          </div>

          <div className="grid grid-cols-3 gap-[5px] sm:gap-3.5 lg:gap-4 items-stretch">
            {journeySteps.map((step) => (
              <div
                key={step.num}
                className="rifad-card-hover bg-white/[0.06] hover:bg-white/[0.09] rounded-[8px] sm:rounded-[12px] border border-[#E6C891]/20 hover:border-[#C79A54]/55 p-[7px] min-[390px]:p-[8px] sm:p-4 lg:p-5 flex flex-col gap-[4px] sm:gap-2 min-w-0 transition-colors"
              >
                <span
                  data-preserve-size
                  className="font-display text-[10px] min-[390px]:text-[11px] sm:text-[19px] lg:text-[22px] font-extrabold text-[#E6C891] tabular-nums shrink-0 leading-none block"
                >
                  {step.num}
                </span>
                <div className="min-w-0">
                  <h3
                    data-preserve-size
                    className="font-display text-[7.8px] min-[390px]:text-[8.4px] sm:text-[14.5px] lg:text-[16px] font-bold text-[#FBF5EA] leading-[1.3]"
                  >
                    {step.title}
                  </h3>
                  <p
                    data-preserve-size
                    className="mt-[2px] sm:mt-1 text-[6.4px] min-[390px]:text-[6.8px] sm:text-[11.5px] lg:text-[12.5px] text-[#E8DAC2]/80 leading-[1.38] sm:leading-[1.55]"
                  >
                    {step.body}
                  </p>
                </div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-4 gap-[4px] sm:gap-3 lg:gap-4 items-stretch">
            {[
              { icon: ShieldCheck, title: pageCopy.text('services.highlight1.title'), desc: pageCopy.text('services.highlight1.desc') },
              { icon: MessageSquare, title: pageCopy.text('services.highlight2.title'), desc: pageCopy.text('services.highlight2.desc') },
              { icon: MapPin, title: pageCopy.text('services.highlight3.title'), desc: pageCopy.text('services.highlight3.desc') },
              { icon: Headphones, title: pageCopy.text('services.highlight4.title'), desc: pageCopy.text('services.highlight4.desc') },
            ].map((pill) => {
              const PillIcon = pill.icon;
              return (
                <div
                  key={pill.title}
                  className="bg-black/20 rounded-[7px] sm:rounded-[10px] border border-white/10 p-[5px] min-[390px]:p-[6px] sm:p-3 lg:p-3.5 flex flex-row items-start gap-[3px] sm:gap-2.5 min-w-0"
                >
                  <PillIcon
                    className="mt-[1px] sm:mt-0.5 text-[#E6C891] shrink-0 w-[9.5px] h-[9.5px] sm:w-[16px] sm:h-[16px]"
                    aria-hidden="true"
                  />
                  <div className="min-w-0">
                    <h3
                      data-preserve-size
                      className="font-display text-[6.8px] min-[390px]:text-[7.3px] sm:text-[12px] lg:text-[13.5px] font-bold text-[#FBF5EA] leading-[1.28]"
                    >
                      {pill.title}
                    </h3>
                    <p
                      data-preserve-size
                      className="mt-[1.5px] sm:mt-1 text-[5.9px] min-[390px]:text-[6.3px] sm:text-[10.5px] lg:text-[11.5px] text-[#E6D6BA]/75 leading-[1.35] sm:leading-[1.5]"
                    >
                      {pill.desc}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Partner Service Request Form */}
      <section
        id="service-request"
        aria-labelledby="service-request-heading"
        className="max-w-4xl mx-auto px-3 sm:px-6 lg:px-8 py-5 sm:py-14"
      >
        <div className="bg-[var(--color-surface)] rounded-xl sm:rounded-2xl border border-[var(--color-border)] p-3 sm:p-8 shadow-sm">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-3 pb-2.5 sm:pb-5 border-b border-[var(--color-border)]">
            <div>
              <h2
                id="service-request-heading"
                className="font-display text-[15.5px] sm:text-2xl font-extrabold text-[var(--color-ink)] leading-snug"
              >
                {pageCopy.text('services.request.title')}
              </h2>
              <p className="mt-0.5 sm:mt-1 text-[11.5px] sm:text-sm text-[var(--color-muted)] leading-snug">
                {pageCopy.text('services.request.subtitle')}
              </p>
            </div>
            <Layers size={22} className="hidden sm:block text-[var(--color-gold)] shrink-0 w-6 h-6" aria-hidden="true" />
          </div>

          {submittedRef ? (
            <div className="mt-3.5 sm:mt-6 rounded-xl bg-[var(--color-cream)] border border-[var(--color-green-ink)]/25 p-4 sm:p-6 text-center space-y-2 sm:space-y-3">
              <CheckCircle2
                size={28}
                className="mx-auto text-[var(--color-green-ink)] sm:w-[34px] sm:h-[34px]"
                aria-hidden="true"
              />
              <h3 className="font-display text-[15px] sm:text-lg font-extrabold text-[var(--color-ink)]">
                {pageCopy.text('services.request.success')}
              </h3>
              <p className="text-[12px] sm:text-sm text-[var(--color-muted)]">
                الخدمة: <strong className="text-[var(--color-ink)]">{submittedRef.serviceType}</strong> ·
                المنطقة: <strong className="text-[var(--color-ink)]">{submittedRef.region}</strong>
              </p>
              <p className="text-[11px] sm:text-xs font-bold text-[var(--color-green-ink)] tabular-nums">
                الرقم المرجعي للطلب: {submittedRef.referenceId}
              </p>
              <button
                type="button"
                onClick={() => setSubmittedRef(null)}
                className="mt-1 sm:mt-2 min-h-[34px] sm:min-h-[42px] px-4 sm:px-5 py-1.5 sm:py-2 rounded-lg sm:rounded-xl border border-[var(--color-green-ink)] text-[var(--color-green-ink)] hover:bg-[var(--color-green)] hover:text-white text-[11.5px] sm:text-xs font-bold transition-colors cursor-pointer"
              >
                إرسال طلب خدمة آخر
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmitRequest} noValidate className="mt-3 sm:mt-6 space-y-2.5 sm:space-y-4">
              <div className="grid grid-cols-2 gap-2.5 sm:gap-4">
                <div>
                  <label
                    htmlFor="srv-type"
                    className="block text-[11px] sm:text-xs font-bold text-[var(--color-ink)] mb-1 sm:mb-1.5"
                  >
                    نوع الخدمة المطلوبة *
                  </label>
                  <StyledSelect
                    id="srv-type"
                    data-preserve-size
                    value={serviceType}
                    onChange={(e) => setServiceType(e.target.value)}
                    className="w-full h-8 sm:h-auto sm:min-h-[44px] rounded-lg sm:rounded-xl border border-[var(--color-border)] bg-[var(--color-canvas)] px-1.5 sm:px-3.5 text-[9.5px] min-[390px]:text-[10.5px] sm:text-sm text-[var(--color-ink)] focus:outline-none focus:border-[var(--color-green-ink)]"
                  >
                    {SERVICE_PARTNER_TYPES.map((type) => (
                      <option key={type} value={type}>
                        {type}
                      </option>
                    ))}
                  </StyledSelect>
                </div>

                <div>
                  <label
                    htmlFor="srv-region"
                    className="block text-[11px] sm:text-xs font-bold text-[var(--color-ink)] mb-1 sm:mb-1.5"
                  >
                    المنطقة *
                  </label>
                  <StyledSelect
                    id="srv-region"
                    data-preserve-size
                    value={region}
                    onChange={(e) => setRegion(e.target.value)}
                    className="w-full h-8 sm:h-auto sm:min-h-[44px] rounded-lg sm:rounded-xl border border-[var(--color-border)] bg-[var(--color-canvas)] px-1.5 sm:px-3.5 text-[9.5px] min-[390px]:text-[10.5px] sm:text-sm text-[var(--color-ink)] focus:outline-none focus:border-[var(--color-green-ink)]"
                  >
                    {SAUDI_REGIONS_13.map((reg) => (
                      <option key={reg} value={reg}>
                        {reg}
                      </option>
                    ))}
                  </StyledSelect>
                </div>

                <div>
                  <label
                    htmlFor="srv-phone"
                    className="block text-[11px] sm:text-xs font-bold text-[var(--color-ink)] mb-1 sm:mb-1.5"
                  >
                    رقم الجوال للتواصل *
                  </label>
                  <input
                    id="srv-phone"
                    type="tel"
                    inputMode="numeric"
                    dir="ltr"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="05XXXXXXXX"
                    className="w-full h-9 sm:h-auto sm:min-h-[44px] rounded-lg sm:rounded-xl border border-[var(--color-border)] bg-[var(--color-canvas)] px-2.5 sm:px-3.5 text-[12px] sm:text-sm text-[var(--color-ink)] text-right placeholder:text-[var(--color-muted)]/60 focus:outline-none focus:border-[var(--color-green-ink)]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="srv-name"
                    className="block text-[11px] sm:text-xs font-bold text-[var(--color-ink)] mb-1 sm:mb-1.5"
                  >
                    الاسم أو اسم المراح (اختياري)
                  </label>
                  <input
                    id="srv-name"
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="مثال: مراح النخبة — الرياض"
                    className="w-full h-9 sm:h-auto sm:min-h-[44px] rounded-lg sm:rounded-xl border border-[var(--color-border)] bg-[var(--color-canvas)] px-2.5 sm:px-3.5 text-[12px] sm:text-sm text-[var(--color-ink)] placeholder:text-[var(--color-muted)]/60 focus:outline-none focus:border-[var(--color-green-ink)]"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="srv-details"
                  className="block text-[11px] sm:text-xs font-bold text-[var(--color-ink)] mb-1 sm:mb-1.5"
                >
                  تفاصيل الطلب (عدد الرؤوس، مسار النقل أو موعد المناسبة) *
                </label>
                <textarea
                  id="srv-details"
                  rows={3}
                  value={details}
                  onChange={(e) => setDetails(e.target.value)}
                  placeholder="اذكر خط السير أو نوع العلف أو عدد الذبائح المطلوبة..."
                  className="w-full min-h-[76px] sm:min-h-[104px] rounded-lg sm:rounded-xl border border-[var(--color-border)] bg-[var(--color-canvas)] px-2.5 sm:px-3.5 py-2 sm:py-2.5 text-[12px] sm:text-sm text-[var(--color-ink)] placeholder:text-[var(--color-muted)]/60 focus:outline-none focus:border-[var(--color-green-ink)]"
                />
              </div>

              {formError && (
                <p role="alert" className="text-[11px] sm:text-xs font-semibold text-red-700 dark:text-red-400">
                  {formError}
                </p>
              )}

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-3 pt-0.5 sm:pt-1">
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full sm:w-auto h-9 sm:h-auto sm:min-h-[44px] px-4 sm:px-6 py-1.5 sm:py-2.5 rounded-lg sm:rounded-xl bg-[var(--color-green)] hover:bg-[var(--color-green-hover)] disabled:opacity-60 text-white text-[12.5px] sm:text-sm font-bold inline-flex items-center justify-center gap-1.5 sm:gap-2 transition-colors cursor-pointer"
                >
                  <Send size={14} className="sm:w-[15px] sm:h-[15px]" aria-hidden="true" />
                  <span>{submitting ? 'جاري الإرسال...' : 'إرسال طلب الخدمة'}</span>
                </button>

                <button
                  type="button"
                  onClick={onContactSupport}
                  className="text-center sm:text-start text-[11.5px] sm:text-xs font-bold text-[var(--color-green-ink)] hover:underline cursor-pointer min-h-[30px] sm:min-h-[36px]"
                >
                  أو تواصل مباشرة مع فريق الدعم
                </button>
              </div>
            </form>
          )}
        </div>
      </section>
    </div>
  );
}
