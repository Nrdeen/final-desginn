import { useEffect, useRef, useState } from 'react';
import { InnerPageBanner } from './InnerPageBanner';
import {
  ArrowLeft,
  BadgePercent,
  Bell,
  Camera,
  Check,
  ChevronDown,
  FileText,
  SlidersHorizontal,
  Zap,
} from 'lucide-react';
import type { CommissionSettings } from '../lib/commission';
import { formatPriceSar } from '../lib/format';
import { useI18n } from '../lib/i18n';
import type { PageView } from '../lib/router';
import { useCms } from '../lib/cms/context';
import { PLAN_KEYS, type BilingualList, type PlanKey } from '../lib/cms/types';
import { Modal } from './Modal';
import { usePageCopy } from './cms/CmsPublic';

interface PricingViewProps {
  isSignedIn: boolean;
  commissionSettings?: CommissionSettings | null;
  onNavigate: (page: PageView) => void;
  onNotify: (msg: string) => void;
}

type BillingCycle = 'monthly' | 'annual';

interface SelectedPlanInfo {
  id: 'pro' | 'max' | 'boost-3' | 'boost-7';
  title: string;
  priceSar: number;
  billingNote: string;
}

export function PricingView({
  isSignedIn,
  commissionSettings,
  onNavigate,
  onNotify,
}: PricingViewProps) {
  const { dir, isEn } = useI18n();
  const { docs, text } = useCms();
  const pageCopy = usePageCopy();
  const [billing, setBilling] = useState<BillingCycle>('monthly');
  const [activePlanId, setActivePlanId] = useState<'start' | 'pro' | 'max'>('pro');
  const [expandedCards, setExpandedCards] = useState<Record<string, boolean>>({});
  const [selectedPlan, setSelectedPlan] = useState<SelectedPlanInfo | null>(null);
  const [requestNote, setRequestNote] = useState('');

  const plansSectionRef = useRef<HTMLElement | null>(null);
  const boostSectionRef = useRef<HTMLElement | null>(null);
  const bentoSectionRef = useRef<HTMLElement | null>(null);
  const [plansVisible, setPlansVisible] = useState(true);
  const [boostVisible, setBoostVisible] = useState(true);
  const [bentoVisible, setBentoVisible] = useState(true);

  useEffect(() => {
    if (
      typeof window === 'undefined' ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
      !('IntersectionObserver' in window)
    ) {
      setPlansVisible(true);
      setBoostVisible(true);
      setBentoVisible(true);
      return;
    }

    const observeOnce = (
      el: HTMLElement | null,
      onEnter: () => void,
      threshold = 0.08
    ): IntersectionObserver | null => {
      if (!el) return null;
      const obs = new IntersectionObserver(
        ([entry]) => {
          if (entry?.isIntersecting) {
            onEnter();
            obs.disconnect();
          }
        },
        { threshold }
      );
      obs.observe(el);
      return obs;
    };

    const obs1 = observeOnce(plansSectionRef.current, () => setPlansVisible(true));
    const obs2 = observeOnce(boostSectionRef.current, () => setBoostVisible(true));
    const obs3 = observeOnce(bentoSectionRef.current, () => setBentoVisible(true));

    return () => {
      obs1?.disconnect();
      obs2?.disconnect();
      obs3?.disconnect();
    };
  }, []);

  const proPrice = billing === 'monthly' ? 99 : 79;
  const maxPrice = billing === 'monthly' ? 299 : 239;
  const boost7Price = commissionSettings?.featuredWeeklyPriceSar ?? 35;
  const boost3Price = Math.max(15, Math.round(boost7Price * 0.6));
  const periodShort = isEn
    ? billing === 'monthly'
      ? '/mo'
      : '/mo · billed annually'
    : billing === 'monthly'
      ? '/ شهرياً'
      : '/ شهرياً · يدفع سنوياً';

  const toggleExpand = (id: string) => {
    setExpandedCards((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleConfirmPlanRequest = (e: React.FormEvent) => {
    e.preventDefault();
    const chosenTitle = selectedPlan?.title || (isEn ? 'Selected Plan' : 'الباقة المختارة');
    setSelectedPlan(null);
    setRequestNote('');
    onNotify(
      isEn
        ? `Your request for ${chosenTitle} has been recorded. Continue from your account.`
        : `تم تسجيل طلبك لـ ${chosenTitle}. يمكنك المتابعة وتفعيل الطلب من حسابك.`
    );
    onNavigate(isSignedIn ? 'dashboard' : 'login');
  };

  // Prices and entitlements stay code/subscription-owned; the CMS only controls presentation.
  const planPrices: Record<PlanKey, number> = { start: 0, pro: proPrice, max: maxPrice };
  const localizedList = (value: BilingualList) =>
    (isEn && value.en.length ? value.en : value.ar).map((entry) => text({ ar: entry, en: entry }));
  const plans = PLAN_KEYS.map((id) => ({ id, cms: docs.offerings.plans[id] }))
    .filter(({ cms }) => cms.visible)
    .sort((a, b) => a.cms.order - b.cms.order)
    .map(({ id, cms }) => ({
      id,
      name: text(cms.name),
      description: text(cms.description),
      popular: cms.recommended,
      highlightLabel: text(cms.highlightLabel),
      priceDisplay: id === 'start' ? (isEn ? 'Free' : 'مجاناً') : `${planPrices[id]}`,
      priceNumber: planPrices[id],
      coreFeatures: localizedList(cms.coreFeatures),
      extraFeatures: localizedList(cms.extraFeatures),
      ctaLabel: isSignedIn ? text(cms.ctaLabel) : text(cms.ctaLabelGuest),
    }));

  const boostPackages = [
    {
      id: 'boost-3' as const,
      title: isEn ? 'Listing Boost · 3 Days' : 'تمييز الإعلان 3 أيام',
      priceSar: boost3Price,
      desc: isEn ? '3 days of continuous spotlight' : 'تمييز وظهور متواصل لمدة 3 أيام',
    },
    {
      id: 'boost-7' as const,
      title: isEn ? 'Listing Boost · 7 Days' : 'تمييز الإعلان 7 أيام',
      priceSar: boost7Price,
      desc: isEn ? '7 days of continuous spotlight' : 'تمييز وظهور متواصل لمدة 7 أيام',
    },
  ];

  const platformFeatures = [
    { icon: Camera, title: pageCopy.text('pricing.feature1.title'), desc: pageCopy.text('pricing.feature1.desc') },
    { icon: Bell, title: pageCopy.text('pricing.feature2.title'), desc: pageCopy.text('pricing.feature2.desc') },
    { icon: SlidersHorizontal, title: pageCopy.text('pricing.feature3.title'), desc: pageCopy.text('pricing.feature3.desc') },
    { icon: FileText, title: pageCopy.text('pricing.feature4.title'), desc: pageCopy.text('pricing.feature4.desc') },
  ];

  return (
    <div dir={dir} className="flex flex-col bg-[var(--color-canvas)] transition-colors">
      {/* 1. Unified Inner Page Banner */}
      <InnerPageBanner
        pageKey="pricing"
        eyebrow={isEn ? 'Flexible Plans for Breeders & Merchants' : 'خطط مرنة للأفراد والمربين المحترفين'}
        title={isEn ? 'Our Packages' : 'باقاتنا'}
        description={
          isEn
            ? 'Choose the package that best fits your herd or farm, and accelerate your digital livestock sales right away.'
            : 'اختر الباقة الأنسب لاحتياجاتك، وضاعف مبيعات مراحك أو مزرعتك الرقمية فوراً بأدوات احترافية.'
        }
        breadcrumbs={[
          { label: isEn ? 'Home' : 'الرئيسية', onClick: () => onNavigate('home') },
          { label: isEn ? 'Pricing & Plans' : 'الباقات والأسعار' },
        ]}
      />

      <div className="mx-auto w-full max-w-[994px] px-[12px] min-[400px]:px-[14px] sm:px-[24px] md:px-[32px] py-[18px] sm:py-[28px] md:py-[36px] space-y-[28px] sm:space-y-[44px] md:space-y-[52px]">
        {/* 2. Billing Toggle + 3 Interactive Plan Cards */}
        <section
          ref={plansSectionRef}
          aria-label={isEn ? 'Membership Plans' : 'باقات العضوية'}
          className="w-full flex flex-col items-center"
        >
          {/* Monthly / Annual Segmented Toggle */}
          <div
            role="tablist"
            aria-label={isEn ? 'Billing cycle' : 'دورة الفوترة'}
            className="relative inline-flex items-center p-[3px] bg-[#EEE8DC] dark:bg-[#3A2E22] border border-[#D8CDBB] dark:border-[var(--color-border)] rounded-[10px] mb-[16px] sm:mb-[22px] md:mb-[26px]"
          >
            <button
              type="button"
              data-preserve-size
              role="tab"
              aria-selected={billing === 'monthly'}
              onClick={() => setBilling('monthly')}
              className={`rifad-hero-focus relative min-w-[68px] sm:min-w-[84px] md:min-w-[96px] h-[28px] sm:h-[32px] md:h-[36px] px-3 sm:px-4 text-[11px] sm:text-[12.5px] md:text-[13px] font-bold rounded-[7px] transition-all duration-200 active:scale-[0.97] cursor-pointer whitespace-nowrap ${
                billing === 'monthly'
                  ? 'bg-[var(--color-surface)] text-[#1A140D] dark:text-[var(--color-ink)] shadow-xs'
                  : 'text-[#52463A] dark:text-[var(--color-muted)] hover:text-[#1A140D] dark:hover:text-[var(--color-ink)]'
              }`}
            >
              {isEn ? 'Monthly' : 'شهري'}
            </button>
            <button
              type="button"
              data-preserve-size
              role="tab"
              aria-selected={billing === 'annual'}
              onClick={() => setBilling('annual')}
              className={`rifad-hero-focus relative min-w-[96px] sm:min-w-[116px] md:min-w-[132px] h-[28px] sm:h-[32px] md:h-[36px] px-3 sm:px-4 text-[11px] sm:text-[12.5px] md:text-[13px] font-bold rounded-[7px] transition-all duration-200 active:scale-[0.97] flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap ${
                billing === 'annual'
                  ? 'bg-[var(--color-surface)] text-[#1A140D] dark:text-[var(--color-ink)] shadow-xs'
                  : 'text-[#52463A] dark:text-[var(--color-muted)] hover:text-[#1A140D] dark:hover:text-[var(--color-ink)]'
              }`}
            >
              <span>{isEn ? 'Annual' : 'سنوي'}</span>
              <span
                data-preserve-size
                className="text-[8.5px] sm:text-[9.5px] md:text-[10px] bg-[#4E3B29] dark:bg-[var(--color-green)] text-white px-1.5 py-[1px] rounded-[4px] font-extrabold leading-tight"
              >
                {isEn ? 'Save 20%' : 'أوفر'}
              </span>
            </button>
          </div>

          {/* 3-Column Pricing Cards Grid — compact ~298px centered on desktop, proportional 3-col on mobile */}
          <div className="mx-auto grid w-full max-w-[930px] grid-cols-3 items-stretch gap-[6px] min-[400px]:gap-[7px] sm:gap-[14px] md:gap-[18px] pt-0.5">
            {plans.map((plan, idx) => {
              const isExpanded = Boolean(expandedCards[plan.id]);
              const isSelected = activePlanId === plan.id;
              return (
                <article
                  key={plan.id}
                  onClick={() => setActivePlanId(plan.id)}
                  style={{ transitionDelay: plansVisible ? `${idx * 75}ms` : '0ms' }}
                  className={`mirbah-pkg-card rifad-card-hover group relative flex min-w-0 flex-col overflow-hidden rounded-[10px] sm:rounded-[12px] md:rounded-[14px] bg-[var(--color-surface)] p-[9px] min-[400px]:p-[10px] min-[420px]:p-[11px] sm:p-[15px] md:p-[18px] lg:p-[20px] xl:p-[22px] cursor-pointer ${
                    plansVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'
                  } ${
                    isSelected
                      ? 'border border-[#C79A54] ring-1 ring-[#C79A54] shadow-[0_10px_24px_-14px_rgba(78,59,41,0.18)]'
                      : plan.popular
                        ? 'border border-[#C79A54]/85 dark:border-[#C79A54]/75 shadow-[0_8px_20px_-14px_rgba(78,59,41,0.16)]'
                        : 'border border-[#D8CDBB] dark:border-[var(--color-border)] shadow-xs'
                  }`}
                >
                  {plan.popular && (
                    <span
                      aria-hidden="true"
                      className="mirbah-featured-sheen pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-[var(--color-gold)]/8 to-transparent"
                    />
                  )}

                  {/* Top Badge Row */}
                  <div className="mb-1 sm:mb-1.5 md:mb-2 flex min-h-[14px] sm:min-h-[18px] md:min-h-[20px] items-center justify-between gap-1">
                    {plan.popular ? (
                      <span
                        data-preserve-size
                        className="inline-flex w-fit shrink-0 items-center rounded-[4px] bg-[#4E3B29] dark:bg-[var(--color-green)] px-[4px] min-[390px]:px-[5px] sm:px-2 py-[1px] sm:py-[2px] text-[6.8px] min-[390px]:text-[7.2px] sm:text-[9px] md:text-[10px] font-extrabold leading-tight tracking-wide text-white whitespace-nowrap"
                      >
                        {plan.highlightLabel || (isEn ? 'Popular' : 'الأكثر طلباً')}
                      </span>
                    ) : (
                      <span
                        data-preserve-size
                        className="truncate text-[6.5px] min-[390px]:text-[7px] sm:text-[9px] md:text-[10px] font-bold leading-tight text-[#665646] dark:text-[var(--color-muted)]"
                      >
                        {plan.highlightLabel || (isEn ? 'RIFAD Tier' : 'عضوية رِفاد')}
                      </span>
                    )}

                    {isSelected && (
                      <span className="inline-flex h-[13px] w-[13px] sm:h-[18px] sm:w-[18px] md:h-[20px] md:w-[20px] shrink-0 items-center justify-center rounded-full bg-[var(--color-gold)] text-[#1A140D] shadow-xs">
                        <Check
                          strokeWidth={3}
                          className="h-[7px] w-[7px] sm:h-[10px] sm:w-[10px] md:h-[11px] md:w-[11px]"
                          aria-hidden="true"
                        />
                      </span>
                    )}
                  </div>

                  {/* Card Main Content (natural height, no empty flex gap before expand button) */}
                  <div className="flex min-w-0 flex-col">
                    <div className="flex min-w-0 flex-col items-start">
                      <div className="w-full min-w-0">
                        <h2
                          data-preserve-size
                          className="font-display text-[9.5px] min-[390px]:text-[10px] min-[420px]:text-[10.5px] sm:text-[14px] md:text-[16px] lg:text-[17px] font-extrabold leading-tight text-[#1A140D] dark:text-[var(--color-ink)]"
                        >
                          <button
                            type="button"
                            data-preserve-size
                            aria-pressed={isSelected}
                            onClick={(e) => {
                              e.stopPropagation();
                              setActivePlanId(plan.id);
                            }}
                            className="cursor-pointer text-start focus-visible:outline-none focus-visible:underline"
                          >
                            {plan.name}
                          </button>
                        </h2>
                        {plan.description && (
                          <p
                            data-preserve-size
                            className="mt-0.5 sm:mt-1 text-[7px] sm:text-[10.5px] md:text-[12px] leading-snug text-[#4F4336] dark:text-[var(--color-muted)] line-clamp-2"
                          >
                            {plan.description}
                          </p>
                        )}
                      </div>

                      <div
                        key={`${plan.id}-${billing}`}
                        className="mirbah-price-swap mt-1.5 sm:mt-2.5 flex shrink-0 flex-col items-start min-w-0 max-w-full"
                      >
                        <div
                          data-preserve-size
                          className="flex items-baseline gap-[2px] sm:gap-1 text-[15px] min-[390px]:text-[16px] min-[420px]:text-[17px] sm:text-[23px] md:text-[26px] lg:text-[28px] font-extrabold leading-none tracking-tight text-[#1A140D] dark:text-[var(--color-ink)] tabular-nums"
                        >
                          {plan.priceNumber === 0 ? (
                            <span>{plan.priceDisplay}</span>
                          ) : (
                            <>
                              <span>{plan.priceDisplay}</span>
                              <span
                                data-preserve-size
                                className="text-[7.5px] min-[390px]:text-[8.5px] sm:text-[12px] md:text-[13.5px] font-extrabold text-[#9A6F2E] dark:text-[var(--color-gold)]"
                              >
                                {isEn ? 'SAR' : 'ر.س'}
                              </span>
                            </>
                          )}
                        </div>
                        {plan.priceNumber > 0 && (
                          <span
                            data-preserve-size
                            className="mt-0.5 max-w-full text-[6.8px] min-[390px]:text-[7.2px] sm:text-[10px] md:text-[11.5px] font-medium leading-tight text-[#52463A] dark:text-[var(--color-muted)] break-words"
                          >
                            {periodShort}
                          </span>
                        )}
                        {plan.priceNumber > 0 && billing === 'annual' && (
                          <p
                            data-preserve-size
                            className="mt-0.5 text-[6.5px] min-[390px]:text-[7px] sm:text-[9.5px] md:text-[10.5px] font-semibold leading-tight text-[#4E3B29] dark:text-[var(--color-gold)]"
                          >
                            {isEn ? '20% off' : 'خصم 20%'}
                          </p>
                        )}
                      </div>
                    </div>

                    <ul
                      role="list"
                      className="mt-2 sm:mt-3 md:mt-3.5 min-w-0 space-y-[4px] sm:space-y-[6px] md:space-y-[7px]"
                    >
                      {plan.coreFeatures.map((feat) => (
                        <li
                          key={feat}
                          data-preserve-size
                          className="flex items-start gap-[3px] sm:gap-[6px] md:gap-[7px] text-[7.2px] min-[390px]:text-[7.6px] min-[420px]:text-[8px] sm:text-[11px] md:text-[12px] lg:text-[12.5px]"
                        >
                          <Check
                            strokeWidth={2.5}
                            className="mt-[1.5px] sm:mt-[2px] h-[8.5px] w-[8.5px] sm:h-[12px] sm:w-[12px] md:h-[13.5px] md:w-[13.5px] shrink-0 text-[#4E3B29] dark:text-[var(--color-gold)]"
                            aria-hidden="true"
                          />
                          <span className="min-w-0 font-medium leading-[1.3] sm:leading-snug text-[#2B2118] dark:text-[var(--color-ink)]/92 break-words">
                            {feat}
                          </span>
                        </li>
                      ))}

                      {isExpanded &&
                        plan.extraFeatures.map((feat) => (
                          <li
                            key={feat}
                            data-preserve-size
                            className="mirbah-reveal-item flex items-start gap-[3px] sm:gap-[6px] md:gap-[7px] text-[7.2px] min-[390px]:text-[7.6px] min-[420px]:text-[8px] sm:text-[11px] md:text-[12px] lg:text-[12.5px]"
                          >
                            <Check
                              strokeWidth={2.5}
                              className="mt-[1.5px] sm:mt-[2px] h-[8.5px] w-[8.5px] sm:h-[12px] sm:w-[12px] md:h-[13.5px] md:w-[13.5px] shrink-0 text-[#9A6F2E] dark:text-[var(--color-gold)]"
                              aria-hidden="true"
                            />
                            <span className="min-w-0 font-medium leading-[1.3] sm:leading-snug text-[#4F4336] dark:text-[var(--color-muted)] break-words">
                              {feat}
                            </span>
                          </li>
                        ))}
                    </ul>

                    <button
                      type="button"
                      data-preserve-size
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleExpand(plan.id);
                      }}
                      aria-expanded={isExpanded}
                      className="rifad-hero-focus mt-2 sm:mt-2.5 md:mt-3 flex h-[22px] sm:h-[28px] md:h-[32px] w-full cursor-pointer items-center justify-center gap-[2px] sm:gap-1 rounded-[5px] sm:rounded-[7px] md:rounded-[8px] bg-[#EEE8DC] hover:bg-[#E4DCCB] dark:bg-[#3A2E22] dark:hover:bg-[#463829] px-1 sm:px-2 md:px-2.5 text-[6.8px] min-[390px]:text-[7.2px] sm:text-[10.5px] md:text-[11.5px] font-bold text-[#4E3B29] dark:text-[#F5EFE6] transition-colors whitespace-nowrap"
                    >
                      <span className="truncate">
                        {isExpanded
                          ? isEn
                            ? 'Hide extras'
                            : 'إخفاء المزايا'
                          : isEn
                            ? `More (${plan.extraFeatures.length})`
                            : `كل المزايا (${plan.extraFeatures.length})`}
                      </span>
                      <ChevronDown
                        className={`h-[8px] w-[8px] sm:h-[11px] sm:w-[11px] md:h-[12.5px] md:w-[12.5px] shrink-0 text-[#4E3B29] dark:text-[#F5EFE6] transition-transform duration-200 ${isExpanded ? 'rotate-180' : ''}`}
                        aria-hidden="true"
                      />
                    </button>
                  </div>

                  {/* Action button aligned horizontally across row with tight natural spacing */}
                  <div className="mt-auto pt-1.5 sm:pt-2.5 md:pt-3">
                    <button
                      type="button"
                      data-preserve-size
                      onClick={(e) => {
                        e.stopPropagation();
                        setActivePlanId(plan.id);
                        if (plan.id === 'start') {
                          onNavigate(isSignedIn ? 'add' : 'login');
                          return;
                        }
                        setSelectedPlan({
                          id: plan.id,
                          title: plan.name,
                          priceSar: plan.priceNumber,
                          billingNote:
                            billing === 'monthly'
                              ? isEn
                                ? 'Monthly plan'
                                : 'اشتراك شهري'
                              : isEn
                                ? 'Annual plan'
                                : 'اشتراك سنوي',
                        });
                      }}
                      className={`rifad-hero-focus flex h-[25px] min-[390px]:h-[27px] sm:h-[33px] md:h-[38px] w-full cursor-pointer items-center justify-center rounded-[6px] sm:rounded-[9px] md:rounded-[10px] px-1 sm:px-2 md:px-4 text-center text-[7.5px] min-[390px]:text-[8px] sm:text-[12px] md:text-[13.5px] leading-none transition-all duration-200 hover:-translate-y-0.5 active:scale-[0.98] whitespace-nowrap ${
                        plan.popular
                          ? 'bg-[#4E3B29] text-white font-semibold hover:bg-[#3D2E20] dark:bg-[var(--color-green)] dark:hover:bg-[#7D5A33] shadow-xs'
                          : 'bg-transparent border-[1.5px] border-[#4E3B29] text-[#4E3B29] font-semibold hover:bg-[#EEE8DC] dark:border-[#C79A54] dark:text-[#F5EFE6] dark:hover:bg-[#4E3B29]/30'
                      }`}
                    >
                      <span className="truncate">{plan.ctaLabel}</span>
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        {/* 3. Boost Packages Section */}
        <section
          ref={boostSectionRef}
          id="boost-paketleri"
          aria-labelledby="boost-heading"
          className="scroll-mt-24 w-full"
        >
          <div className="mx-auto mb-4 sm:mb-6 md:mb-7 max-w-[540px] text-center">
            <p
              data-preserve-size
              className="mb-1 sm:mb-1.5 text-[10.5px] sm:text-[12px] md:text-[13px] font-extrabold tracking-[0.08em] text-[#9A6F2E] dark:text-[var(--color-gold)]"
            >
              {pageCopy.text('pricing.boost.eyebrow')}
            </p>
            <h2
              id="boost-heading"
              data-preserve-size
              className="font-display text-[20px] sm:text-[26px] md:text-[30px] font-extrabold tracking-tight leading-tight text-[#1A140D] dark:text-[var(--color-ink)] text-balance"
            >
              {pageCopy.text('pricing.boost.title')}
            </h2>
            <p
              data-preserve-size
              className="mx-auto mt-1.5 sm:mt-2.5 max-w-[520px] text-[11.5px] sm:text-[13.5px] md:text-[15px] leading-snug sm:leading-relaxed text-[#4F4336] dark:text-[var(--color-muted)]"
            >
              {pageCopy.text('pricing.boost.description')}
            </p>
          </div>

          <div className="mx-auto grid w-full max-w-[614px] grid-cols-2 items-stretch gap-[8px] sm:gap-[14px] md:gap-[18px]">
            {boostPackages.map((boost, idx) => (
              <div
                key={boost.id}
                onClick={() =>
                  setSelectedPlan({
                    id: boost.id,
                    title: boost.title,
                    priceSar: boost.priceSar,
                    billingNote: isEn ? 'One-time boost credit' : 'رصيد تمييز لمرة واحدة',
                  })
                }
                style={{ transitionDelay: boostVisible ? `${idx * 80}ms` : '0ms' }}
                className={`group relative flex min-w-0 flex-col overflow-hidden rounded-[10px] sm:rounded-[12px] md:rounded-[14px] border bg-[var(--color-surface)] p-[12px] sm:p-[16px] md:p-[20px] xl:p-[22px] shadow-xs cursor-pointer motion-safe:transition-all motion-safe:duration-250 hover:-translate-y-0.5 hover:border-[#C79A54] hover:shadow-[0_10px_24px_-14px_rgba(78,59,41,0.18)] active:scale-[0.985] ${
                  boost.id === 'boost-7'
                    ? 'border-[#C79A54]/85 dark:border-[#C79A54]/75'
                    : 'border-[#D8CDBB] dark:border-[var(--color-border)]'
                } ${boostVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-3'}`}
              >
                {boost.id === 'boost-7' && (
                  <span
                    aria-hidden="true"
                    className="mirbah-featured-sheen pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-[var(--color-gold)]/8 to-transparent"
                  />
                )}
                <div className="relative flex h-full min-w-0 flex-col">
                  <div className="flex items-start justify-between gap-1.5 sm:gap-2">
                    <h3
                      data-preserve-size
                      className="font-display text-[12.5px] sm:text-[15.5px] md:text-[18px] font-extrabold leading-snug text-[#1A140D] dark:text-[var(--color-ink)] group-hover:text-[#4E3B29] dark:group-hover:text-[var(--color-gold)] transition-colors"
                    >
                      {boost.title}
                    </h3>
                    <span className="flex h-6 w-6 sm:h-7 sm:w-7 md:h-[30px] md:w-[30px] shrink-0 items-center justify-center rounded-[6px] sm:rounded-[7px] md:rounded-[8px] bg-[#EEE8DC] dark:bg-[#3A2E22] transition-transform duration-200 group-hover:scale-105">
                      <Zap
                        className="h-[12px] w-[12px] sm:h-[14px] sm:w-[14px] md:h-[15px] md:w-[15px] text-[#9A6F2E] dark:text-[var(--color-gold)]"
                        aria-hidden="true"
                      />
                    </span>
                  </div>

                  <div
                    data-preserve-size
                    className="mt-2 sm:mt-2.5 md:mt-3 text-[18px] sm:text-[23px] md:text-[27px] font-extrabold leading-none tracking-tight text-[#1A140D] dark:text-[var(--color-ink)] tabular-nums"
                  >
                    {formatPriceSar(boost.priceSar)}
                  </div>

                  <div
                    data-preserve-size
                    className="mt-1.5 sm:mt-2 md:mt-2.5 flex items-start gap-[5px] sm:gap-[6px] md:gap-[7px] text-[10.5px] sm:text-[12px] md:text-[13px] font-medium leading-snug text-[#4F4336] dark:text-[var(--color-muted)]"
                  >
                    <Check
                      strokeWidth={2.5}
                      className="mt-[1.5px] sm:mt-[2px] h-[11px] w-[11px] sm:h-[13px] sm:w-[13px] md:h-[13.5px] md:w-[13.5px] shrink-0 text-[#4E3B29] dark:text-[var(--color-gold)]"
                      aria-hidden="true"
                    />
                    <span className="min-w-0 break-words">{boost.desc}</span>
                  </div>

                  <div className="mt-auto pt-3 sm:pt-3.5 md:pt-4">
                    <button
                      type="button"
                      data-preserve-size
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedPlan({
                          id: boost.id,
                          title: boost.title,
                          priceSar: boost.priceSar,
                          billingNote: isEn ? 'One-time boost credit' : 'رصيد تمييز لمرة واحدة',
                        });
                      }}
                      className="rifad-hero-focus flex h-[32px] sm:h-[36px] md:h-[40px] w-full cursor-pointer items-center justify-center rounded-[7px] sm:rounded-[9px] md:rounded-[10px] bg-[#4E3B29] hover:bg-[#3D2E20] dark:bg-[var(--color-green)] dark:hover:bg-[#7D5A33] px-2.5 sm:px-3 md:px-4 text-[11px] sm:text-[12.5px] md:text-[13.5px] font-semibold leading-none text-white shadow-xs transition-all duration-200 hover:-translate-y-0.5 active:scale-[0.98] whitespace-nowrap"
                    >
                      <span className="truncate">{pageCopy.text('pricing.boost.cta')}</span>
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-3 sm:mt-4 md:mt-5 flex flex-col items-center gap-1.5 text-center">
            <p
              data-preserve-size
              className="text-[11px] sm:text-[12px] md:text-[13px] text-[#52463A] dark:text-[var(--color-muted)]"
            >
              {pageCopy.text('pricing.boost.footnote')}
            </p>
            <button
              type="button"
              data-preserve-size
              onClick={() => onNavigate('commission')}
              className="group inline-flex items-center gap-1.5 text-[10.5px] sm:text-[11.5px] md:text-[12.5px] font-bold text-[#4E3B29] dark:text-[var(--color-gold)] hover:underline cursor-pointer"
            >
              <BadgePercent className="h-[13px] w-[13px] md:h-[14px] md:w-[14px] shrink-0" aria-hidden="true" />
              <span>
                {isEn
                  ? `Platform sale fee: ${commissionSettings?.commissionRatePercent ?? 1}% after completed sale only — Platform Fee Calculator & Payment`
                  : `عمولة المنصة بعد البيع الفعلي فقط: ${commissionSettings?.commissionRatePercent ?? 1}% — حساب وسداد رسوم المنصة`}
              </span>
              <ArrowLeft
                className="h-[12px] w-[12px] md:h-[13px] md:w-[13px] shrink-0 ltr:rotate-180 transition-transform duration-200 group-hover:translate-x-[-3px] ltr:group-hover:translate-x-[3px]"
                aria-hidden="true"
              />
            </button>
          </div>
        </section>

        {/* 4. Bento Feature Showcase — preserves desktop 3-col layout (intro + 2x2 features) proportionally on mobile */}
        <section
          ref={bentoSectionRef}
          aria-labelledby="privileges-bento-heading"
          className="grid grid-cols-3 gap-x-[8px] min-[390px]:gap-x-[10px] sm:gap-x-[18px] md:gap-x-[24px] rounded-[10px] sm:rounded-[12px] md:rounded-[14px] border border-[#D8CDBB] dark:border-[var(--color-border)] bg-[#F5F0E6] dark:bg-[#2B2118] p-[10px] min-[390px]:p-[12px] sm:p-[20px] md:p-[24px] lg:p-[28px]"
        >
          <div className="min-w-0">
            <p
              data-preserve-size
              className="text-[7px] min-[390px]:text-[7.5px] sm:text-[11px] md:text-[12.5px] font-extrabold tracking-[0.04em] sm:tracking-[0.06em] text-[#9A6F2E] dark:text-[var(--color-gold)] leading-tight"
            >
              {pageCopy.text('pricing.features.eyebrow')}
            </p>
            <h2
              id="privileges-bento-heading"
              data-preserve-size
              className="mt-0.5 sm:mt-1.5 font-display text-[10.5px] min-[390px]:text-[11.5px] min-[420px]:text-[12px] sm:text-[20px] md:text-[24px] font-extrabold tracking-tight text-[#1A140D] dark:text-[var(--color-ink)] leading-[1.18] sm:leading-tight text-balance"
            >
              {pageCopy.override('pricing.features.title') ||
                (isEn ? (
                  <>
                    All Your Needs <br />
                    In One Place
                  </>
                ) : (
                  <>
                    كل احتياجاتك <br />
                    في مكان واحد
                  </>
                ))}
            </h2>
            <p
              data-preserve-size
              className="mt-1 sm:mt-2 text-[6.8px] min-[390px]:text-[7.3px] min-[420px]:text-[7.8px] sm:text-[12px] md:text-[13.5px] leading-[1.35] sm:leading-relaxed text-[#4F4336] dark:text-[var(--color-muted)] break-words"
            >
              {pageCopy.text('pricing.features.description')}
            </p>
          </div>

          <ul className="col-span-2 grid grid-cols-2 gap-x-[7px] min-[390px]:gap-x-[9px] sm:gap-x-[16px] md:gap-x-[20px] gap-y-[7px] min-[390px]:gap-y-[9px] sm:gap-y-[12px] md:gap-y-[14px] list-none p-0 m-0 min-w-0">
            {platformFeatures.map((item, idx) => {
              const Icon = item.icon;
              return (
                <li
                  key={item.title}
                  style={{ transitionDelay: bentoVisible ? `${idx * 60}ms` : '0ms' }}
                  className={`group relative flex flex-row items-start gap-[4px] min-[390px]:gap-[5px] sm:gap-[10px] rounded-[6px] sm:rounded-[10px] p-[2px] min-[390px]:p-[3px] sm:p-[8px] transition-all duration-200 hover:bg-[var(--color-surface)]/85 min-w-0 ${
                    bentoVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-2'
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className="flex h-[18px] w-[18px] min-[390px]:h-[20px] min-[390px]:w-[20px] sm:h-[32px] sm:w-[32px] md:h-[34px] md:w-[34px] shrink-0 items-center justify-center rounded-[5px] sm:rounded-[8px] bg-[var(--color-surface)] border border-[#D8CDBB] dark:border-[var(--color-border)] text-[#4E3B29] dark:text-[var(--color-gold)] transition-all duration-200 group-hover:border-[#C79A54]"
                  >
                    <Icon className="h-[9.5px] w-[9.5px] min-[390px]:h-[10.5px] min-[390px]:w-[10.5px] sm:h-[15px] sm:w-[15px] md:h-[16px] md:w-[16px]" />
                  </span>
                  <div className="min-w-0">
                    <p
                      data-preserve-size
                      className="font-display font-bold text-[#1A140D] dark:text-[var(--color-ink)] text-[7.3px] min-[390px]:text-[7.8px] min-[420px]:text-[8.2px] sm:text-[12.5px] md:text-[13.5px] leading-[1.25] sm:leading-snug group-hover:text-[#4E3B29] dark:group-hover:text-[var(--color-gold)] transition-colors break-words"
                    >
                      {item.title}
                    </p>
                    <p
                      data-preserve-size
                      className="mt-[2px] sm:mt-0.5 text-[6.4px] min-[390px]:text-[6.8px] min-[420px]:text-[7.2px] sm:text-[11px] md:text-[12px] text-[#4F4336] dark:text-[var(--color-muted)] leading-[1.32] sm:leading-snug break-words"
                    >
                      {item.desc}
                    </p>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      </div>

      {/* Plan / Boost Inquiry Modal */}
      <Modal
        open={Boolean(selectedPlan)}
        onClose={() => setSelectedPlan(null)}
        title={selectedPlan ? (isEn ? `Request ${selectedPlan.title}` : `طلب تفعيل ${selectedPlan.title}`) : ''}
        subtitle={
          selectedPlan
            ? `${formatPriceSar(selectedPlan.priceSar)} · ${selectedPlan.billingNote}`
            : undefined
        }
      >
        {selectedPlan && (
          <form onSubmit={handleConfirmPlanRequest} className="space-y-4">
            <p className="text-sm text-[var(--color-muted)] leading-relaxed">
              {isEn
                ? 'Paid packages and boosts are activated after confirming your account from your dashboard to ensure marketplace trust.'
                : 'تُفعّل الباقات ورصيد التمييز عبر حسابك بعد تأكيد بيانات المراح لضمان موثوقية الإعلانات في السوق.'}
            </p>
            <div>
              <label
                htmlFor="plan-request-note"
                className="block text-xs font-bold text-[var(--color-ink)] mb-1.5"
              >
                {isEn ? 'Additional Notes (Optional)' : 'ملاحظات إضافية (اختياري)'}
              </label>
              <textarea
                id="plan-request-note"
                rows={3}
                value={requestNote}
                onChange={(e) => setRequestNote(e.target.value)}
                placeholder={
                  isEn
                    ? 'E.g. farm name, expected monthly listings...'
                    : 'مثال: اسم المراح، عدد الرؤوس أو الإعلانات المتوقعة...'
                }
                className="w-full rounded-[10px] border border-[#D8CDBB] dark:border-[var(--color-border)] bg-[var(--color-canvas)] px-3.5 py-2.5 text-sm text-[#1A140D] dark:text-[var(--color-ink)] focus:outline-none focus:border-[#4E3B29]"
              />
            </div>
            <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setSelectedPlan(null)}
                className="min-h-[38px] px-4 rounded-[10px] border-[1.5px] border-[#4E3B29] dark:border-[#C79A54] text-sm font-semibold text-[#4E3B29] dark:text-[#F5EFE6] hover:bg-[#EEE8DC] dark:hover:bg-[#4E3B29]/30 cursor-pointer"
              >
                {isEn ? 'Cancel' : 'إلغاء'}
              </button>
              <button
                type="submit"
                className="min-h-[38px] px-5 rounded-[10px] bg-[#4E3B29] hover:bg-[#3D2E20] dark:bg-[var(--color-green)] dark:hover:bg-[#7D5A33] text-white text-sm font-semibold cursor-pointer"
              >
                {isSignedIn
                  ? isEn
                    ? 'Continue to Dashboard'
                    : 'متابعة إلى لوحة حسابي'
                  : isEn
                    ? 'Sign In to Continue'
                    : 'تسجيل الدخول للمتابعة'}
              </button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
