import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpLeft,
  ArrowUpRight,
  CheckCircle2,
  ChevronDown,
  FileText,
  Heart,
  HelpCircle,
  Info,
  LayoutDashboard,
  Lock,
  Search,
  ShieldCheck,
  type LucideIcon,
} from 'lucide-react';
import type { FAQ } from '../types/marketplace';
import { useI18n } from '../lib/i18n';
import type { PageView } from '../lib/router';
import { useSiteCustomization } from '../lib/site-customization-context';
import { useCms } from '../lib/cms/context';
import type { BilingualBlocks, BilingualList, PageIconKey, PolicySection } from '../lib/cms/types';
import { BrandLogo } from './BrandLogo';
import { CmsRichText } from './cms/CmsPublic';
import { DynamicHeroBanner } from './DynamicHeroBanner';
import { InnerPageBanner } from './InnerPageBanner';

const PAGE_ICONS: Record<PageIconKey, LucideIcon> = {
  shield: ShieldCheck,
  check: CheckCircle2,
  file: FileText,
  lock: Lock,
  search: Search,
  heart: Heart,
  dashboard: LayoutDashboard,
  info: Info,
};

const numberLabel = (index: number) => String(index + 1).padStart(2, '0');

/** English falls back to Arabic when the owner has not written an English version yet. */
function useLocalizedContent() {
  const { isEn } = useI18n();
  const { text } = useCms();
  const list = (value: BilingualList) =>
    (isEn && value.en.length ? value.en : value.ar).map((entry) => text({ ar: entry, en: entry }));
  const blocks = (value: BilingualBlocks) => (isEn && value.en.length ? value.en : value.ar);
  return { text, list, blocks };
}

export { HelpCenterView } from './help/HelpCenterViews';
export type { HelpCenterViewProps } from './help/HelpCenterViews';

interface PolicyViewProps {
  mode: 'about' | 'rules' | 'privacy' | 'terms';
  onNavigate: (page: PageView) => void;
}

function PolicySectionCard({ section }: { section: PolicySection }) {
  const { text, list } = useLocalizedContent();
  const Icon = PAGE_ICONS[section.icon] || FileText;
  const title = text(section.title);
  return (
    <article className="rounded-2xl bg-[var(--color-surface)] border border-[var(--color-border)] p-4 sm:p-7 space-y-3 sm:space-y-4">
      <div className="flex items-center gap-2.5 sm:gap-3">
        <span className="w-8 h-8 sm:w-10 sm:h-10 rounded-lg sm:rounded-xl bg-[var(--color-cream)] border border-[var(--color-border)] text-[var(--color-green-ink)] flex items-center justify-center shrink-0">
          <Icon size={16} className="sm:w-5 sm:h-5" aria-hidden="true" />
        </span>
        <h2 className="font-display text-[16px] sm:text-xl font-extrabold text-[var(--color-ink)]">
          {title}
        </h2>
      </div>
      <ul className="space-y-2 sm:space-y-2.5 text-[13px] sm:text-sm text-[var(--color-muted)]">
        {list(section.points).map((pt) => (
          <li key={pt} className="flex items-start gap-2 sm:gap-2.5 leading-relaxed">
            <CheckCircle2
              size={14}
              className="text-[var(--color-green-ink)] shrink-0 mt-1 sm:w-[15px] sm:h-[15px]"
              aria-hidden="true"
            />
            <span>{pt}</span>
          </li>
        ))}
      </ul>
    </article>
  );
}

export function PolicyInfoView({ mode, onNavigate }: PolicyViewProps) {
  const { dir, isEn } = useI18n();
  const { config: siteConfig } = useSiteCustomization();
  const { docs } = useCms();
  const { text, blocks } = useLocalizedContent();
  const DirArrow = isEn ? ArrowRight : ArrowLeft;

  if (mode === 'about') {
    const about = docs.pages.about;
    const DiagonalArrow = dir === 'rtl' ? ArrowUpLeft : ArrowUpRight;
    const aboutBody = blocks(about.body);

    return (
      <div dir={dir} className="bg-[var(--color-canvas)] transition-colors">
        {/* 1. Unified Inner Page Banner */}
        <InnerPageBanner
          pageKey="about"
          eyebrow={isEn ? 'Digital Livestock Marketplace' : 'سوق المواشي والحلال في المملكة'}
          title={isEn ? 'About RIFAD' : siteConfig.brand.aboutHeaderTitleAr || 'عن منصة رفاد'}
          description={
            isEn
              ? 'We bring livestock buyers and breeders together in one organized Saudi marketplace, making it easy to compare options and connect directly.'
              : siteConfig.brand.aboutHeaderSubtitleAr ||
                'بوابة رقمية سعودية تجمع المربين والمستثمرين في بيئة شفافة وموثوقة.'
          }
        />

        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">

          {/* 2. Asymmetric Intro + Numbered 01 / 02 / 03 List */}
          <section aria-labelledby="about-meet-heading" className="bg-[var(--color-canvas)] py-3.5 sm:py-10 lg:py-12">
            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] sm:gap-8 lg:gap-14 items-start">
              <div className="lg:pe-4">
                <span
                  className="mb-1.5 sm:mb-3 block h-[3px] sm:h-1 w-6 sm:w-10 rounded-full bg-[var(--color-gold)]"
                  aria-hidden="true"
                />
                <h2
                  id="about-meet-heading"
                  data-preserve-size
                  className="max-w-md font-display text-[14px] sm:text-[22px] lg:text-[26px] font-black leading-[1.25] tracking-tight text-[var(--color-ink)] text-balance"
                >
                  {text(about.meetTitle)}
                </h2>
                <p
                  data-preserve-size
                  className="mt-1.5 sm:mt-3 max-w-xl text-[10px] sm:text-[13px] lg:text-[14px] leading-[1.55] sm:leading-[1.7] text-[var(--color-muted)]"
                >
                  {text(about.meetLead)}
                </p>
                <p
                  data-preserve-size
                  className="mt-1 sm:mt-2.5 max-w-xl text-[9.5px] sm:text-[12.5px] lg:text-[13px] leading-[1.55] sm:leading-[1.65] text-[var(--color-muted)]"
                >
                  {text(about.meetBody)}
                </p>
                <button
                  type="button"
                  data-preserve-size
                  onClick={() => onNavigate('listings')}
                  className="mt-2.5 sm:mt-5 inline-flex min-h-[26px] sm:min-h-[34px] items-center gap-1.5 border-b-2 border-[var(--color-border)] pb-0.5 text-[10px] sm:text-[12.5px] font-bold text-[var(--color-ink)] transition-colors hover:text-[var(--color-green-ink)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--color-gold)] cursor-pointer"
                >
                  <span>{text(about.meetCta)}</span>
                  <DirArrow className="h-3 w-3 sm:h-3.5 sm:w-3.5" aria-hidden="true" />
                </button>
              </div>

              <div className="border-t border-[var(--color-border)]">
                {about.steps.map((step, index) => (
                  <div
                    key={step.id}
                    className="grid grid-cols-[1.4rem_1fr] gap-2 sm:grid-cols-[2.1rem_1fr] sm:gap-3.5 border-b border-[var(--color-border)] py-2.5 sm:py-4"
                  >
                    <span
                      aria-hidden="true"
                      data-preserve-size
                      className="text-[9.5px] sm:text-[11px] font-extrabold tabular-nums text-[var(--color-gold-hover)] dark:text-[var(--color-gold)] pt-0.5"
                    >
                      {numberLabel(index)}
                    </span>
                    <div>
                      <h3
                        data-preserve-size
                        className="font-display text-[11px] sm:text-[14.5px] lg:text-[15.5px] font-bold text-[var(--color-ink)] leading-snug"
                      >
                        {text(step.title)}
                      </h3>
                      <p
                        data-preserve-size
                        className="mt-0.5 sm:mt-1 max-w-lg text-[9.5px] sm:text-[12px] lg:text-[12.5px] leading-[1.5] sm:leading-[1.6] text-[var(--color-muted)]"
                      >
                        {text(step.body)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* 3. Mobile / Platform Showcase Banner */}
          <section
            aria-labelledby="about-platform-showcase"
            className="mb-4 overflow-hidden rounded-xl sm:rounded-2xl border border-[var(--color-border)]/50 bg-[var(--color-cream)]/60 sm:mb-10 lg:mb-12"
          >
            <div className="grid grid-cols-[0.82fr_1.18fr] sm:grid-cols-[0.72fr_1.28fr]">
              {/* Phone Frame Visual */}
              <div className="relative flex min-h-[195px] sm:min-h-[300px] lg:min-h-[340px] items-center justify-center overflow-hidden bg-[var(--color-cream)] p-3 sm:p-6 lg:p-8">
                <div
                  className="absolute -start-10 -top-10 sm:-start-16 sm:-top-16 h-24 w-24 sm:h-40 sm:w-40 rounded-full bg-[var(--color-green)]/10"
                  aria-hidden="true"
                />
                <div
                  className="absolute -bottom-10 -end-8 sm:-bottom-16 sm:-end-12 h-28 w-28 sm:h-48 sm:w-48 rounded-full bg-[var(--color-surface)]/75"
                  aria-hidden="true"
                />

                <div className="relative flex w-[112px] sm:w-[172px] lg:w-[205px] min-h-[176px] sm:min-h-[268px] lg:min-h-[312px] flex-col items-center justify-center rounded-[1.35rem] sm:rounded-[2rem] lg:rounded-[2.25rem] border-[4px] sm:border-[6px] border-[#C79A54] bg-[var(--color-surface)] px-2.5 pb-4 pt-5 sm:px-4 sm:pb-6 sm:pt-7 lg:px-5 lg:pb-7 lg:pt-8 shadow-[0_12px_28px_rgba(61,46,32,0.16)] sm:shadow-[0_22px_48px_rgba(61,46,32,0.2)]">
                  <span
                    className="absolute top-1.5 sm:top-2.5 h-[3px] sm:h-[4px] lg:h-[5px] w-8 sm:w-12 lg:w-14 rounded-full bg-[#3D2E20]"
                    aria-hidden="true"
                  />
                  <div className="rifad-auth-brand-mark flex w-full max-w-[78px] sm:max-w-[126px] lg:max-w-[148px] items-center justify-center">
                    <BrandLogo variant="auth" decorative={false} className="h-auto w-full object-contain" />
                  </div>
                  <p
                    data-preserve-size
                    className="mt-2 sm:mt-3.5 text-center text-[7.5px] sm:text-[11px] lg:text-[12px] leading-[1.4] sm:leading-[1.55] text-[var(--color-muted)]"
                  >
                    {text(about.showcasePhoneCaption)}
                  </p>
                  <button
                    type="button"
                    data-preserve-size
                    onClick={() => onNavigate('listings')}
                    className="mt-2.5 sm:mt-5 lg:mt-6 min-h-[22px] sm:min-h-[30px] lg:min-h-[34px] rounded-full bg-[var(--color-green)] hover:bg-[var(--color-green-hover)] px-2.5 sm:px-4 lg:px-5 py-0.5 sm:py-1 text-[7.5px] sm:text-[11px] lg:text-[12px] font-bold text-white transition-colors cursor-pointer whitespace-nowrap"
                  >
                    {text(about.showcasePhoneCta)}
                  </button>
                  <span
                    className="absolute bottom-1.5 sm:bottom-2.5 h-[2.5px] sm:h-[3px] w-9 sm:w-12 rounded-full bg-[#3D2E20]/20 dark:bg-white/25"
                    aria-hidden="true"
                  />
                </div>
              </div>

              {/* Platform Highlights Content */}
              <div className="flex flex-col justify-center p-3 sm:p-6 lg:p-8">
                <p
                  data-preserve-size
                  className="text-[8px] sm:text-[10.5px] font-extrabold tracking-wide text-[var(--color-gold-hover)] dark:text-[var(--color-gold)]"
                >
                  {text(about.showcaseEyebrow)}
                </p>
                <h2
                  id="about-platform-showcase"
                  data-preserve-size
                  className="mt-0.5 sm:mt-1.5 font-display text-[12.5px] sm:text-[22px] lg:text-[26px] font-black leading-snug tracking-tight text-[var(--color-ink)] text-balance"
                >
                  {text(about.showcaseTitle)}
                </h2>
                <p
                  data-preserve-size
                  className="mt-1 sm:mt-2 max-w-xl text-[8.5px] sm:text-[12.5px] lg:text-[13px] leading-[1.45] sm:leading-[1.6] text-[var(--color-muted)]"
                >
                  {text(about.showcaseText)}
                </p>

                <div className="mt-2.5 sm:mt-4 lg:mt-5 space-y-2 sm:space-y-3">
                  {about.highlights.map((item) => {
                    const Icon = PAGE_ICONS[item.icon] || Info;
                    return (
                      <div key={item.id} className="flex gap-2 sm:gap-3 items-start">
                        <div className="flex h-6 w-6 sm:h-8 sm:w-8 shrink-0 items-center justify-center rounded-md sm:rounded-lg bg-[var(--color-surface)] border border-[var(--color-border)] text-[var(--color-green-ink)] shadow-xs mt-0.5">
                          <Icon size={12} className="sm:w-[14px] sm:h-[14px]" aria-hidden="true" />
                        </div>
                        <div className="min-w-0">
                          <h3
                            data-preserve-size
                            className="text-[9.5px] sm:text-[13px] font-bold text-[var(--color-ink)] leading-snug"
                          >
                            {text(item.title)}
                          </h3>
                          <p
                            data-preserve-size
                            className="mt-0.5 text-[8px] sm:text-[11.5px] leading-[1.4] sm:leading-[1.5] text-[var(--color-muted)]"
                          >
                            {text(item.body)}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="mt-3 sm:mt-5 flex flex-wrap gap-1.5 sm:gap-2.5">
                  <button
                    type="button"
                    data-preserve-size
                    onClick={() => onNavigate('add')}
                    className="flex-1 sm:flex-none inline-flex h-7 sm:h-9 items-center justify-center gap-1 rounded-md sm:rounded-lg bg-[var(--color-green)] hover:bg-[var(--color-green-hover)] px-2.5 sm:px-4 text-[9px] sm:text-[12px] font-bold text-white transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <span>{text(about.showcasePrimaryCta)}</span>
                  </button>
                  <button
                    type="button"
                    data-preserve-size
                    onClick={() => onNavigate('services')}
                    className="flex-1 sm:flex-none inline-flex h-7 sm:h-9 items-center justify-center gap-1 rounded-md sm:rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] hover:border-[var(--color-green-ink)] px-2.5 sm:px-4 text-[9px] sm:text-[12px] font-bold text-[var(--color-ink)] hover:text-[var(--color-green-ink)] transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <span>{text(about.showcaseSecondaryCta)}</span>
                  </button>
                </div>
              </div>
            </div>
          </section>

          {aboutBody.length > 0 && (
            <section className="mb-8 sm:mb-12 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4 sm:p-8">
              <CmsRichText blocks={aboutBody} />
            </section>
          )}

          {/* 4. Editorial Numbered FAQ Section */}
          <section
            id="about-faq"
            aria-labelledby="about-faq-heading"
            className="py-4 sm:py-14"
          >
            <div className="grid grid-cols-1 gap-4 sm:gap-10 lg:grid-cols-[minmax(0,0.75fr)_minmax(0,1.25fr)] lg:gap-16 xl:gap-24 items-start">
              <div className="lg:pt-1">
                <div className="mb-2 sm:mb-6 flex items-center gap-2 sm:gap-3">
                  <span className="h-px w-6 sm:w-8 bg-[var(--color-gold)]" aria-hidden="true" />
                  <span className="text-[10.5px] sm:text-[11px] font-extrabold tracking-wide text-[var(--color-gold-hover)] dark:text-[var(--color-gold)]">
                    {text(about.faqEyebrow)}
                  </span>
                </div>
                <h2
                  id="about-faq-heading"
                  className="max-w-md font-display text-[18px] font-black leading-[1.25] tracking-tight text-[var(--color-ink)] sm:text-[36px] text-balance"
                >
                  {text(about.faqTitle)}
                </h2>
                <p className="mt-1.5 sm:mt-5 max-w-md text-[12px] sm:text-[15px] leading-5 sm:leading-7 text-[var(--color-muted)]">
                  {text(about.faqIntro)}
                </p>

                <div className="mt-3 sm:mt-8 pt-2.5 sm:pt-5 border-t border-[var(--color-border)]">
                  <p className="text-[11.5px] sm:text-[13px] leading-5 sm:leading-6 text-[var(--color-muted)]">
                    {text(about.faqNotFound)}
                  </p>
                  <button
                    type="button"
                    onClick={() => onNavigate('contact')}
                    className="mt-0.5 sm:mt-1 inline-flex min-h-[28px] sm:min-h-[34px] items-center gap-1.5 text-[12px] sm:text-[14px] font-bold text-[var(--color-green-ink)] underline-offset-4 hover:underline cursor-pointer"
                  >
                    <span>{text(about.faqContactCta)}</span>
                    <DiagonalArrow className="h-3.5 w-3.5 sm:h-4 sm:w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>

              <div className="border-t border-[var(--color-border)]">
                {about.faqs.map((faq, index) => (
                  <details
                    key={faq.id}
                    className="group border-b border-[var(--color-border)]"
                  >
                    <summary className="flex min-h-[38px] sm:min-h-[48px] cursor-pointer list-none items-start gap-2.5 py-2.5 text-start marker:hidden focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-gold)] sm:gap-5 sm:py-6 [&::-webkit-details-marker]:hidden">
                      <span
                        aria-hidden="true"
                        className="mt-0.5 sm:mt-1 shrink-0 text-[10.5px] sm:text-[12px] font-bold tabular-nums tracking-wide text-[var(--color-gold-hover)] dark:text-[var(--color-gold)]"
                      >
                        {numberLabel(index)}
                      </span>
                      <span className="flex-1 text-[12.5px] font-bold leading-5 text-[var(--color-ink)] transition-colors group-hover:text-[var(--color-green-ink)] sm:text-[17px] sm:leading-6">
                        {text(faq.q)}
                      </span>
                      <span
                        aria-hidden="true"
                        className="flex h-5 w-5 sm:h-7 sm:w-7 shrink-0 items-center justify-center rounded-full border border-[var(--color-border)] text-[var(--color-green-ink)] transition-colors group-open:border-[var(--color-green)] group-open:bg-[var(--color-green)] group-open:text-white mt-0.5"
                      >
                        <span className="relative block h-2.5 w-2.5 sm:h-3 sm:w-3 transition-transform duration-200 group-open:rotate-45">
                          <span className="absolute inset-x-0 top-1/2 h-[1.5px] -translate-y-1/2 bg-current" />
                          <span className="absolute inset-y-0 left-1/2 w-[1.5px] -translate-x-1/2 bg-current" />
                        </span>
                      </span>
                    </summary>
                    <p className="pb-3 ps-6 pe-1 text-[11.5px] sm:text-[14px] leading-5 sm:leading-7 text-[var(--color-muted)] sm:pb-6 sm:ps-10 sm:pe-12">
                      {text(faq.a)}
                    </p>
                  </details>
                ))}
              </div>
            </div>
          </section>
        </div>

        {/* 5. Bottom CTA Banner */}
        <section className="bg-[var(--color-canvas)] py-4 sm:py-8 lg:py-10">
          <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
            <div className="relative overflow-hidden rounded-2xl sm:rounded-3xl border border-[#DFD1BC] dark:border-[#C79A54]/30 bg-gradient-to-l from-[#F3E8D8] via-[#EEE0CC] to-[#F6EFE4] dark:from-[#2C2117] dark:via-[#261C13] dark:to-[#31251A] px-3.5 py-3 sm:px-8 sm:py-6 lg:px-10 lg:py-7 shadow-[0_10px_26px_-18px_rgba(78,59,41,0.35)]">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-10 -end-10 h-28 w-28 sm:h-40 sm:w-40 rounded-full bg-[#E2CFAF]/50 dark:bg-[#C79A54]/12"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-12 -start-8 h-24 w-24 sm:h-36 sm:w-36 rounded-full bg-white/45 dark:bg-[#C79A54]/8"
              />

              <div className="relative z-10 flex flex-row items-center justify-between sm:justify-center gap-2.5 sm:gap-10 lg:gap-14">
                <div className="min-w-0">
                  <p
                    data-preserve-size
                    className="inline-flex items-center gap-1 sm:gap-1.5 text-[8.5px] sm:text-[11px] font-extrabold tracking-wide text-[#9A7130] dark:text-[#DFB672]"
                  >
                    <span className="h-[2px] w-3 sm:w-4 rounded-full bg-[#B8893E]" aria-hidden="true" />
                    <span>{text(about.ctaEyebrow)}</span>
                  </p>
                  <h2
                    data-preserve-size
                    className="mt-0.5 sm:mt-1 font-display text-[11.5px] sm:text-[21px] lg:text-[24px] font-black text-[#3D2E20] dark:text-[#F6EFE4] leading-snug"
                  >
                    {text(about.ctaTitle)}
                  </h2>
                </div>
                <div className="flex flex-nowrap items-center gap-1.5 sm:gap-3 shrink-0">
                  <button
                    type="button"
                    data-preserve-size
                    onClick={() => onNavigate('add')}
                    className="inline-flex h-7 sm:h-10.5 items-center justify-center rounded-lg sm:rounded-xl bg-[#4E3B29] hover:bg-[#3B2C1E] dark:bg-[#C79A54] dark:hover:bg-[#D5A964] dark:text-[#1A140D] px-2.5 sm:px-5.5 text-[9px] sm:text-[13.5px] font-bold text-white shadow-[0_6px_16px_-6px_rgba(78,59,41,0.45)] transition-colors cursor-pointer whitespace-nowrap"
                  >
                    {text(about.ctaPrimary)}
                  </button>
                  <button
                    type="button"
                    data-preserve-size
                    onClick={() => onNavigate('contact')}
                    className="inline-flex h-7 sm:h-10.5 items-center justify-center rounded-lg sm:rounded-xl border border-[#CBBBA3] dark:border-[#C79A54]/45 bg-white/85 dark:bg-[#1E1711]/85 hover:bg-white dark:hover:bg-[#2A2017] hover:border-[#4E3B29]/50 px-2.5 sm:px-5 text-[9px] sm:text-[13.5px] font-bold text-[#4E3B29] dark:text-[#F6EFE4] transition-colors cursor-pointer whitespace-nowrap"
                  >
                    {text(about.ctaSecondary)}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>
    );
  }

  const policyPage = docs.pages[mode];
  const policyBody = blocks(policyPage.body);
  const policySummary = text(policyPage.summary);
  const legalMeta = policyPage.legal;

  return (
    <section dir={dir} className="bg-[var(--color-canvas)] transition-colors">
      <DynamicHeroBanner
        pageKey={mode}
        breadcrumbs={[
          { label: isEn ? 'Home' : 'الرئيسية', onClick: () => onNavigate('home') },
          { label: text(policyPage.eyebrow) },
        ]}
        actions={
          <button
            type="button"
            onClick={() => onNavigate('listings')}
            className="min-h-[40px] px-4 py-2 rounded-xl bg-[var(--color-green)] hover:bg-[var(--color-green-hover)] text-white text-xs sm:text-sm font-extrabold inline-flex items-center gap-2 cursor-pointer shadow-xs transition-colors"
          >
            <span>{isEn ? 'Browse Active Listings' : 'تصفح الإعلانات الآن'}</span>
            <DirArrow size={14} aria-hidden="true" />
          </button>
        }
      />

      <div className="max-w-4xl mx-auto px-2.5 sm:px-6 lg:px-8 py-3 sm:py-9 space-y-2.5 sm:space-y-6">
        {legalMeta.showVersion && (
          <p className="text-[10px] sm:text-xs font-semibold text-[var(--color-muted)]" data-testid="legal-version">
            {isEn ? 'Version' : 'الإصدار'} {legalMeta.version}
            {legalMeta.effectiveDate
              ? ` · ${isEn ? 'Effective' : 'ساري اعتباراً من'} ${legalMeta.effectiveDate}`
              : ''}
          </p>
        )}

        {policySummary && (
          <p className="text-[11px] sm:text-[15px] leading-relaxed sm:leading-7 text-[var(--color-ink)]">{policySummary}</p>
        )}

        {policyPage.sections.map((section) => (
          <PolicySectionCard key={section.id} section={section} />
        ))}

        {policyBody.length > 0 && (
          <article className="rounded-xl sm:rounded-2xl bg-[var(--color-surface)] border border-[var(--color-border)] p-3 sm:p-7">
            <CmsRichText blocks={policyBody} />
          </article>
        )}

        {legalMeta.showVersion && legalMeta.archive.length > 0 && (
          <details className="rounded-xl sm:rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-2.5 sm:p-5">
            <summary className="cursor-pointer text-[11.5px] sm:text-sm font-bold text-[var(--color-ink)]">
              {isEn ? 'Previous versions' : 'الإصدارات السابقة'} ({legalMeta.archive.length})
            </summary>
            <div className="mt-3 sm:mt-4 space-y-3 sm:space-y-4">
              {legalMeta.archive.map((entry) => (
                <div key={`${entry.version}-${entry.archivedAt}`} className="border-t border-[var(--color-border)] pt-3 sm:pt-4 space-y-2.5 sm:space-y-3">
                  <p className="text-[10px] sm:text-xs font-semibold text-[var(--color-muted)]">
                    {isEn ? 'Version' : 'الإصدار'} {entry.version}
                    {entry.effectiveDate ? ` · ${entry.effectiveDate}` : ''}
                  </p>
                  {entry.sections.map((section) => (
                    <PolicySectionCard key={section.id} section={section} />
                  ))}
                  {blocks(entry.body).length > 0 && <CmsRichText blocks={blocks(entry.body)} />}
                </div>
              ))}
            </div>
          </details>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 sm:gap-3 rounded-xl sm:rounded-2xl bg-[var(--color-cream)]/70 border border-[var(--color-border)] p-2.5 sm:p-5">
          <div className="flex flex-wrap gap-1.5 sm:gap-2">
            {(
              [
                { page: 'about' as const, label: isEn ? 'About Us' : 'من نحن' },
                { page: 'rules' as const, label: isEn ? 'Listing Rules' : 'شروط النشر' },
                { page: 'privacy' as const, label: isEn ? 'Privacy Policy' : 'سياسة الخصوصية' },
                { page: 'terms' as const, label: isEn ? 'Terms & Agreement' : 'الشروط والأحكام' },
                { page: 'help' as const, label: isEn ? 'Help Center' : 'مركز المساعدة' },
              ]
            ).map((navItem) => (
              <button
                key={navItem.page}
                type="button"
                onClick={() => onNavigate(navItem.page)}
                className={`min-h-[28px] sm:min-h-[36px] px-2.5 sm:px-3 py-1 rounded-md sm:rounded-lg text-[10.5px] sm:text-xs font-bold cursor-pointer transition-colors whitespace-nowrap ${
                  mode === navItem.page
                    ? 'bg-[var(--color-green)] text-white'
                    : 'bg-[var(--color-surface)] text-[var(--color-green-ink)] border border-[var(--color-border)] hover:border-[var(--color-border)]'
                }`}
              >
                {navItem.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => onNavigate('contact')}
            className="text-[12.5px] sm:text-xs font-bold text-[var(--color-green-ink)] hover:underline cursor-pointer whitespace-nowrap min-h-[32px]"
          >
            {isEn ? 'Questions? Contact Support' : 'لديك استفسار؟ تواصل معنا'}
          </button>
        </div>
      </div>
    </section>
  );
}
