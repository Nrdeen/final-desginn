import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  CheckCircle2,
  ClipboardCheck,
  Headphones,
  MessageSquare,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import type { PageView } from '../lib/router';
import { useI18n } from '../lib/i18n';
import { useCms, useCmsNavigate } from '../lib/cms/context';
import { createDefaultDoc } from '../lib/cms/defaults';
import { pickList } from '../lib/cms/runtime';
import type { Bilingual, HowStepCms } from '../lib/cms/types';

const defaultHow = createDefaultDoc('pages').how;

function fillBiField(published: Bilingual, fallback: Bilingual): Bilingual {
  return {
    ar: published.ar || fallback.ar,
    en: published.en || fallback.en,
  };
}

/** Shipped EN (and AR gaps) when owner published steps predate bilingual defaults — does not write CMS. */
function mergeHowStepsWithDefaults(live: HowStepCms[], defaults: HowStepCms[]): HowStepCms[] {
  return live.map((step, index) => {
    const def = defaults.find((d) => d.id === step.id) ?? defaults[index];
    if (!def) return step;
    return {
      ...step,
      title: fillBiField(step.title, def.title),
      body: fillBiField(step.body, def.body),
      actionLabel: fillBiField(step.actionLabel, def.actionLabel),
      target: step.target || def.target,
    };
  });
}
import { CmsRichText, usePageCopy } from './cms/CmsPublic';
import { DynamicHeroBanner } from './DynamicHeroBanner';

interface HowItWorksViewProps {
  onNavigate: (page: PageView) => void;
  onContactSupport: () => void;
}

export function HowItWorksView({ onNavigate, onContactSupport }: HowItWorksViewProps) {
  const [roleTab, setRoleTab] = useState<'buyer' | 'seller' | 'breeder'>('buyer');
  const [activeStepIdx, setActiveStepIdx] = useState<number>(0);
  const { lang, isEn, dir } = useI18n();
  const { docs, text } = useCms();
  const cmsNavigate = useCmsNavigate();
  const pageCopy = usePageCopy();
  const how = docs.pages.how;
  const DirArrow = isEn ? ArrowRight : ArrowLeft;

  const roleSteps = useMemo((): HowStepCms[] => {
    if (roleTab === 'buyer') return mergeHowStepsWithDefaults(how.buyerSteps, defaultHow.buyerSteps);
    if (roleTab === 'breeder') return mergeHowStepsWithDefaults(how.breederSteps, defaultHow.breederSteps);
    return mergeHowStepsWithDefaults(how.sellerSteps, defaultHow.sellerSteps);
  }, [how.buyerSteps, how.breederSteps, how.sellerSteps, roleTab]);

  const toSteps = (items: HowStepCms[]) =>
    items.map((step, index) => ({
      num: String(index + 1).padStart(2, '0'),
      title: text(step.title),
      body: text(step.body),
      actionLabel: text(step.actionLabel),
      target: step.target,
    }));

  const steps = useMemo(() => toSteps(roleSteps), [roleSteps, text]);
  const activeStep = steps[Math.min(activeStepIdx, Math.max(steps.length - 1, 0))] || steps[0];
  const stepTotal = String(steps.length).padStart(2, '0');

  useEffect(() => {
    setActiveStepIdx(0);
  }, [roleTab]);

  useEffect(() => {
    if (activeStepIdx >= steps.length) setActiveStepIdx(0);
  }, [activeStepIdx, steps.length]);

  const safeBuyingRules = pickList(how.safetyRules, lang);
  const howBody = lang === 'en' && how.body.en.length ? how.body.en : how.body.ar;
  const safetyHeading = text(how.safetyTitle) || pageCopy.text('how.safety.title');

  const setRole = (tab: 'buyer' | 'seller' | 'breeder') => {
    setRoleTab(tab);
    setActiveStepIdx(0);
  };

  const stepCounterLabel = isEn
    ? `Step ${activeStep?.num ?? '01'} / ${stepTotal}`
  : `خطوة ${activeStep?.num ?? '01'} / ${stepTotal}`;

  return (
    <section dir={dir} className="bg-[var(--color-canvas)] transition-colors">
      <DynamicHeroBanner
        pageKey="how-it-works"
        variant="oasis-horizon"
        breadcrumbs={[
          { label: isEn ? 'Home' : 'الرئيسية', onClick: () => onNavigate('home') },
          { label: isEn ? 'How it works' : 'كيف يعمل السوق' },
        ]}
        contextLabel={
          roleTab === 'buyer'
            ? `${isEn ? 'Buyer journey' : 'مسار المشتري'} · ${steps.length} ${isEn ? 'steps' : 'خطوات'}`
            : roleTab === 'breeder'
              ? `${isEn ? 'Breeder journey' : 'مسار المربي'} · ${steps.length} ${isEn ? 'steps' : 'خطوات'}`
              : `${isEn ? 'Seller journey' : 'مسار البائع'} · ${steps.length} ${isEn ? 'steps' : 'خطوات'}`
        }
        actions={
          <div
            role="tablist"
            aria-label={isEn ? 'Choose your marketplace role' : 'اختر دورك في السوق'}
            className="inline-flex flex-nowrap items-center gap-[2px] sm:gap-1 p-[2px] sm:p-1 rounded-[8px] sm:rounded-[10px] bg-[#EEE8DC]/75 dark:bg-white/[0.06] border border-[#D8CDBB] dark:border-white/15 shrink-0 max-w-full"
          >
            <button
              type="button"
              role="tab"
              data-preserve-size
              aria-selected={roleTab === 'buyer'}
              onClick={() => setRole('buyer')}
              className={`rifad-hero-focus h-[26px] min-[390px]:h-[28px] sm:h-[32px] lg:h-[34px] px-2.5 sm:px-3.5 lg:px-4 rounded-[6px] sm:rounded-[7px] lg:rounded-[8px] text-[9px] min-[390px]:text-[9.5px] sm:text-[12px] lg:text-[13px] font-bold leading-none whitespace-nowrap transition-colors cursor-pointer inline-flex items-center justify-center ${
                roleTab === 'buyer'
                  ? 'bg-[#4E3B29] text-white dark:bg-[#C79A54] dark:text-[#1A140D] shadow-2xs'
                  : 'text-[#4F4336] dark:text-[#E4D1AB]/80 hover:text-[#1A140D] dark:hover:text-white'
              }`}
            >
              {isEn ? 'Buyer' : 'أنا مشترٍ'}
            </button>
            <button
              type="button"
              role="tab"
              data-preserve-size
              aria-selected={roleTab === 'seller'}
              onClick={() => setRole('seller')}
              className={`rifad-hero-focus h-[26px] min-[390px]:h-[28px] sm:h-[32px] lg:h-[34px] px-2.5 sm:px-3.5 lg:px-4 rounded-[6px] sm:rounded-[7px] lg:rounded-[8px] text-[9px] min-[390px]:text-[9.5px] sm:text-[12px] lg:text-[13px] font-bold leading-none whitespace-nowrap transition-colors cursor-pointer inline-flex items-center justify-center ${
                roleTab === 'seller'
                  ? 'bg-[#4E3B29] text-white dark:bg-[#C79A54] dark:text-[#1A140D] shadow-2xs'
                  : 'text-[#4F4336] dark:text-[#E4D1AB]/80 hover:text-[#1A140D] dark:hover:text-white'
              }`}
            >
              {isEn ? 'Seller' : 'أنا بائع'}
            </button>
            <button
              type="button"
              role="tab"
              data-preserve-size
              aria-selected={roleTab === 'breeder'}
              onClick={() => setRole('breeder')}
              className={`rifad-hero-focus h-[26px] min-[390px]:h-[28px] sm:h-[32px] lg:h-[34px] px-2.5 sm:px-3.5 lg:px-4 rounded-[6px] sm:rounded-[7px] lg:rounded-[8px] text-[9px] min-[390px]:text-[9.5px] sm:text-[12px] lg:text-[13px] font-bold leading-none whitespace-nowrap transition-colors cursor-pointer inline-flex items-center justify-center ${
                roleTab === 'breeder'
                  ? 'bg-[#4E3B29] text-white dark:bg-[#C79A54] dark:text-[#1A140D] shadow-2xs'
                  : 'text-[#4F4336] dark:text-[#E4D1AB]/80 hover:text-[#1A140D] dark:hover:text-white'
              }`}
            >
              {isEn ? 'Breeder' : 'أنا مربٍ'}
            </button>
          </div>
        }
        visual={
          activeStep && (
          <div className="flex flex-col justify-between h-full gap-2.5">
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-white/15">
              <span className="text-xs font-extrabold text-white">
                {roleTab === 'buyer'
                  ? isEn
                    ? 'Buyer stages'
                    : 'مراحل الشراء'
                  : roleTab === 'breeder'
                    ? isEn
                      ? 'Breeder profile & listings'
                      : 'ملف المربي والإعلانات'
                    : isEn
                      ? 'Publish & sell'
                      : 'مراحل النشر والبيع'}
              </span>
              <span className="text-[11px] font-bold text-[#E4D1AB] tabular-nums">{stepCounterLabel}</span>
            </div>

            <div className="grid grid-cols-2 gap-1.5">
              {steps.map((s, idx) => {
                const selected = idx === activeStepIdx;
                return (
                  <button
                    key={`${roleTab}-${s.num}`}
                    type="button"
                    onClick={() => setActiveStepIdx(idx)}
                    className={`p-2 rounded-xl border text-start transition-colors cursor-pointer space-y-0.5 ${
                      selected
                        ? 'bg-white/15 border-[#E4D1AB] text-white'
                        : 'bg-white/[0.06] border-white/15 text-[#E4D1AB]/85 hover:border-[#E4D1AB]/60'
                    }`}
                  >
                    <span className="font-display text-[11px] font-extrabold text-[#E4D1AB] tabular-nums block">
                      {s.num}
                    </span>
                    <span className="block text-[11px] font-bold text-white line-clamp-1">
                      {s.title}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="p-2.5 rounded-xl bg-white/[0.06] border border-white/15 space-y-2">
              <p className="text-[11px] text-[#E4D1AB]/85 leading-relaxed line-clamp-2">
                {activeStep.body}
              </p>
              <button
                type="button"
                onClick={() => cmsNavigate(activeStep.target)}
                className="w-full min-h-[34px] px-3 py-1 rounded-lg bg-[#C79A54] hover:bg-[#D4AA68] text-[#1A140D] text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
              >
                <span>{activeStep.actionLabel}</span>
                <DirArrow size={13} aria-hidden="true" />
              </button>
            </div>
          </div>
          )
        }
        interactiveDock={
          <div className="w-full flex flex-row items-center justify-between gap-2 sm:gap-4 rounded-[8px] sm:rounded-[10px] border border-[#D8CDBB] dark:border-white/15 bg-[#FAF6EE]/90 dark:bg-white/[0.04] px-2 py-1.5 sm:px-3.5 sm:py-2">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 sm:gap-x-3.5 sm:gap-y-1 min-w-0 flex-1">
              <span
                data-preserve-size
                className="inline-flex items-center gap-1 text-[7.5px] min-[390px]:text-[8px] sm:text-[11px] lg:text-[11.5px] font-bold text-[#4E3B29] dark:text-[#C79A54] leading-snug shrink-0"
              >
                <ShieldCheck className="w-[10px] h-[10px] sm:w-[13px] sm:h-[13px] shrink-0" aria-hidden="true" />
                <span>{pageCopy.text('how.dock.label')}</span>
              </span>
              <span
                data-preserve-size
                className="text-[7.2px] min-[390px]:text-[7.6px] sm:text-[10.5px] lg:text-[11.5px] font-medium text-[#4F4336] dark:text-[#E4D1AB]/85 leading-snug"
              >
                {pageCopy.text('how.dock.item1')}
              </span>
              <span
                data-preserve-size
                className="text-[7.2px] min-[390px]:text-[7.6px] sm:text-[10.5px] lg:text-[11.5px] font-medium text-[#4F4336] dark:text-[#E4D1AB]/85 leading-snug"
              >
                {pageCopy.text('how.dock.item2')}
              </span>
              <span
                data-preserve-size
                className="text-[7.2px] min-[390px]:text-[7.6px] sm:text-[10.5px] lg:text-[11.5px] font-medium text-[#4F4336] dark:text-[#E4D1AB]/85 leading-snug"
              >
                {pageCopy.text('how.dock.item3')}
              </span>
            </div>
            <button
              type="button"
              data-preserve-size
              onClick={onContactSupport}
              className="rifad-hero-focus shrink-0 whitespace-nowrap h-[22px] min-[390px]:h-[24px] sm:h-[28px] lg:h-[30px] px-2 sm:px-3.5 rounded-[6px] sm:rounded-[8px] border-[1.25px] border-[#4E3B29]/75 dark:border-[#C79A54]/75 bg-[var(--color-canvas)] hover:bg-[#EEE8DC] dark:hover:bg-white/10 text-[7.5px] min-[390px]:text-[8px] sm:text-[11px] lg:text-[11.5px] font-semibold leading-none text-[#4E3B29] dark:text-[#F4EBDD] cursor-pointer transition-colors inline-flex items-center justify-center"
            >
              {pageCopy.text('how.dock.cta')}
            </button>
          </div>
        }
      />

      <div className="max-w-7xl mx-auto px-2 sm:px-6 lg:px-8 py-3 sm:py-6 lg:py-7 space-y-3 sm:space-y-5 lg:space-y-6">
        <div className="grid grid-cols-4 gap-[5px] sm:gap-3 lg:gap-4 items-stretch">
          {steps.map((step) => (
            <article
              key={`${roleTab}-${step.num}`}
              className="bg-[var(--color-surface)] rounded-[8px] sm:rounded-[12px] border border-[#D8CDBB] dark:border-white/15 p-[7px] min-[390px]:p-[8px] sm:p-4 lg:p-5 flex flex-col justify-between gap-2 sm:gap-3.5 lg:gap-4 shadow-[0_1px_2px_rgba(42,27,16,0.03)] min-w-0"
            >
              <div className="space-y-1 sm:space-y-1.5 lg:space-y-2 min-w-0 text-start">
                <span
                  data-preserve-size
                  className="font-display text-[10px] min-[390px]:text-[11px] sm:text-[18px] lg:text-[20px] font-extrabold text-[#B8893E] dark:text-[#C79A54] tabular-nums block leading-none"
                >
                  {step.num}
                </span>
                <h2
                  data-preserve-size
                  className="font-display text-[8px] min-[390px]:text-[8.5px] sm:text-[13px] lg:text-[15px] font-extrabold text-[#1A140D] dark:text-[#F4EBDD] leading-[1.3]"
                >
                  {step.title}
                </h2>
                <p
                  data-preserve-size
                  className="text-[6.8px] min-[390px]:text-[7.2px] sm:text-[11.5px] lg:text-[12.5px] text-[#4F4336] dark:text-[#E4D1AB]/80 leading-[1.4] sm:leading-[1.55]"
                >
                  {step.body}
                </p>
              </div>
              <button
                type="button"
                data-preserve-size
                onClick={() => cmsNavigate(step.target)}
                className="rifad-hero-focus w-full h-[22px] min-[390px]:h-[24px] sm:h-[34px] lg:h-[36px] px-1.5 sm:px-3 rounded-[5px] sm:rounded-[8px] border border-[#D8CDBB] dark:border-white/20 bg-[#EEE8DC] dark:bg-white/[0.08] hover:bg-[#4E3B29] hover:text-white hover:border-[#4E3B29] dark:hover:bg-[#C79A54] dark:hover:text-[#1A140D] text-[6.8px] min-[390px]:text-[7.2px] sm:text-[11.5px] lg:text-[12px] font-bold leading-none text-[#4E3B29] dark:text-[#F4EBDD] inline-flex items-center justify-between gap-1 transition-colors cursor-pointer min-w-0"
              >
                <span className="truncate">{step.actionLabel}</span>
                <DirArrow className="shrink-0 w-[8px] h-[8px] sm:w-[13px] sm:h-[13px]" aria-hidden="true" />
              </button>
            </article>
          ))}
        </div>

        <div className="grid grid-cols-12 gap-[6px] sm:gap-4 lg:gap-5 items-stretch">
          <div className="col-span-7 bg-[#FAF6EE]/80 dark:bg-white/[0.04] rounded-[8px] sm:rounded-[12px] border border-[#D8CDBB] dark:border-white/15 p-[7px] min-[390px]:p-[8px] sm:p-4 lg:p-5 flex flex-col gap-[6px] sm:gap-3 lg:gap-3.5 min-w-0">
            <h2
              data-preserve-size
              className="font-display text-[9px] min-[390px]:text-[10px] sm:text-[15px] lg:text-[18px] font-extrabold text-[#1A140D] dark:text-[#F4EBDD] leading-snug"
            >
              {pageCopy.text('how.pillars.title')}
            </h2>
            <div className="grid grid-cols-2 gap-[5px] sm:gap-2.5 lg:gap-3 flex-1">
              {[
                { icon: BadgeCheck, title: pageCopy.text('how.pillar1.title'), desc: pageCopy.text('how.pillar1.desc') },
                { icon: ClipboardCheck, title: pageCopy.text('how.pillar2.title'), desc: pageCopy.text('how.pillar2.desc') },
                { icon: MessageSquare, title: pageCopy.text('how.pillar3.title'), desc: pageCopy.text('how.pillar3.desc') },
                { icon: Headphones, title: pageCopy.text('how.pillar4.title'), desc: pageCopy.text('how.pillar4.desc') },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.title}
                    className="bg-[var(--color-surface)] rounded-[6px] sm:rounded-[10px] border border-[#D8CDBB] dark:border-white/15 p-[5px] min-[390px]:p-[6px] sm:p-3 lg:p-3.5 flex flex-row items-start gap-[4px] sm:gap-2.5 min-w-0"
                  >
                    <span className="w-[16px] h-[16px] min-[390px]:w-[18px] min-[390px]:h-[18px] sm:w-[30px] sm:h-[30px] lg:w-[34px] lg:h-[34px] rounded-[4px] sm:rounded-[8px] bg-[#EEE8DC] dark:bg-white/10 border border-[#D8CDBB] dark:border-white/15 text-[#4E3B29] dark:text-[#C79A54] flex items-center justify-center shrink-0">
                      <Icon className="w-[9px] h-[9px] sm:w-[15px] sm:h-[15px] lg:w-[16px] lg:h-[16px]" aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <h3
                        data-preserve-size
                        className="font-display text-[7px] min-[390px]:text-[7.5px] sm:text-[12px] lg:text-[13px] font-bold text-[#1A140D] dark:text-[#F4EBDD] leading-[1.3]"
                      >
                        {item.title}
                      </h3>
                      <p
                        data-preserve-size
                        className="mt-[1px] sm:mt-1 text-[6.2px] min-[390px]:text-[6.6px] sm:text-[10.5px] lg:text-[11.5px] text-[#4F4336] dark:text-[#E4D1AB]/80 leading-[1.35] sm:leading-[1.5]"
                      >
                        {item.desc}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="col-span-5 bg-[var(--color-surface)] rounded-[8px] sm:rounded-[12px] border border-[#D8CDBB] dark:border-white/15 p-[7px] min-[390px]:p-[8px] sm:p-4 lg:p-5 flex flex-col justify-between gap-[6px] sm:gap-3.5 lg:gap-4 min-w-0">
            <div className="space-y-[5px] sm:space-y-3">
              <div className="flex items-center gap-[3px] sm:gap-2 text-[#4E3B29] dark:text-[#C79A54]">
                <ShieldCheck className="shrink-0 w-[10px] h-[10px] sm:w-[16px] sm:h-[16px] lg:w-[18px] lg:h-[18px]" aria-hidden="true" />
                <h2
                  data-preserve-size
                  className="font-display text-[9px] min-[390px]:text-[10px] sm:text-[15px] lg:text-[18px] font-extrabold text-[#1A140D] dark:text-[#F4EBDD] leading-snug"
                >
                  {safetyHeading}
                </h2>
              </div>

              <ul className="space-y-[4px] sm:space-y-2.5">
                {safeBuyingRules.map((rule) => (
                  <li
                    key={rule}
                    data-preserve-size
                    className="flex items-start gap-[3px] sm:gap-2 text-[6.6px] min-[390px]:text-[7px] sm:text-[11.5px] lg:text-[12.5px] text-[#2B2118] dark:text-[#F4EBDD]/90 leading-[1.38] sm:leading-[1.55]"
                  >
                    <CheckCircle2
                      className="text-[#4E3B29] dark:text-[#C79A54] shrink-0 mt-[1.5px] sm:mt-[3px] w-[8.5px] h-[8.5px] sm:w-[14px] sm:h-[14px] lg:w-[15px] lg:h-[15px]"
                      aria-hidden="true"
                    />
                    <span>{rule}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="pt-[5px] sm:pt-3 border-t border-[#D8CDBB] dark:border-white/15 flex flex-row items-center justify-between gap-[4px] sm:gap-2.5">
              <span
                data-preserve-size
                className="text-[6.2px] min-[390px]:text-[6.6px] sm:text-[10.5px] lg:text-[11.5px] text-[#4F4336] dark:text-[#E4D1AB]/80 inline-flex items-center gap-[2px] sm:gap-1.5 leading-tight min-w-0"
              >
                <ShieldAlert className="text-[#B8893E] dark:text-[#C79A54] shrink-0 w-[8px] h-[8px] sm:w-[13px] sm:h-[13px]" aria-hidden="true" />
                <span>{pageCopy.text('how.safety.question')}</span>
              </span>
              <button
                type="button"
                data-preserve-size
                onClick={onContactSupport}
                className="rifad-hero-focus shrink-0 h-[20px] min-[390px]:h-[22px] sm:h-[32px] lg:h-[36px] px-2 sm:px-4 rounded-[5px] sm:rounded-[8px] bg-[#4E3B29] hover:bg-[#3A2B1D] dark:bg-[#C79A54] dark:hover:bg-[#D4AA68] text-white dark:text-[#1A140D] text-[6.8px] min-[390px]:text-[7.2px] sm:text-[11.5px] lg:text-[12px] font-bold leading-none cursor-pointer whitespace-nowrap inline-flex items-center justify-center transition-colors"
              >
                {pageCopy.text('how.safety.cta')}
              </button>
            </div>
          </div>
        </div>

        {howBody.length > 0 && (
          <article className="bg-[var(--color-surface)] rounded-[8px] sm:rounded-[12px] border border-[#D8CDBB] dark:border-white/15 p-3 sm:p-5 lg:p-6">
            <CmsRichText blocks={howBody} />
          </article>
        )}
      </div>
    </section>
  );
}