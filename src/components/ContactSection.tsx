import { StyledSelect } from './StyledSelect';
import { useState } from 'react';
import { InnerPageBanner } from './InnerPageBanner';
import {
  ArrowUpLeft,
  ArrowUpRight,
  CheckCircle2,
  HelpCircle,
  LifeBuoy,
  Loader2,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  Send,
  ShieldCheck,
} from 'lucide-react';
import { api } from '../lib/api';
import {
  INQUIRY_CATEGORY_KEYS,
  type InquiryCategoryKey,
  useI18n,
} from '../lib/i18n';
import { useSiteCustomization } from '../lib/site-customization-context';
import { useCms } from '../lib/cms/context';
import { pickStrict } from '../lib/cms/runtime';
import { SAUDI_REGIONS_13 } from '../lib/marketplace-tools';
import type { PageView } from '../lib/router';
import { HomeQuickContactSection } from './HomeSections';
import { SOCIAL_LABELS, SocialGlyph } from './cms/CmsSocial';

interface ContactSectionProps {
  onNavigate?: (page: PageView, options?: { hash?: string }) => void;
  onNotify: (msg: string) => void;
  embedded?: boolean;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function ContactSection({
  onNavigate,
  onNotify,
  embedded = false,
}: ContactSectionProps) {
  const { dir, isEn, lang, t } = useI18n();
  const { config: siteConfig } = useSiteCustomization();
  const { docs, text } = useCms();
  const contact = docs.contact;
  const DirArrow = dir === 'rtl' ? ArrowUpLeft : ArrowUpRight;
  const phoneDisplay = contact.phoneDisplay || contact.phone;
  const phoneDigits = contact.phone.replace(/[^+\d]/g, '');
  const phoneHref = phoneDigits ? `tel:${phoneDigits}` : '';
  const waDigits = contact.whatsapp.replace(/[^\d]/g, '');
  const waHref = waDigits ? `https://wa.me/${waDigits}` : '';
  const emailDisplay = contact.email;
  const emailHref = emailDisplay ? `mailto:${emailDisplay}` : '';
  const supportHours = pickStrict(contact.supportHours, lang);
  const address = text(contact.address);
  const socialLinks = contact.social.filter((entry) => entry.visible && entry.url);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [categoryKey, setCategoryKey] = useState<InquiryCategoryKey>('general');
  const [region, setRegion] = useState<string>('');
  const [message, setMessage] = useState('');
  const [websiteHoneypot, setWebsiteHoneypot] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [submittedSummary, setSubmittedSummary] = useState<{
    referenceId: string;
    categoryLabel: string;
    email: string;
  } | null>(null);

  const selectedCategoryLabel = t.contactCategories[categoryKey];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const trimmedName = name.trim();
    const trimmedEmail = email.trim();
    const trimmedMessage = message.trim();

    if (trimmedName.length < 2) {
      setError(t.contactErrName);
      return;
    }
    if (!EMAIL_PATTERN.test(trimmedEmail)) {
      setError(t.contactErrEmail);
      return;
    }
    if (trimmedMessage.length < 8) {
      setError(t.contactErrMessage);
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.submitContactMessage({
        name: trimmedName,
        email: trimmedEmail,
        contact: trimmedEmail,
        category: selectedCategoryLabel,
        topic: selectedCategoryLabel,
        region: region || undefined,
        preferredReply: 'email',
        message: trimmedMessage,
        website: websiteHoneypot,
      });
      setSubmittedSummary({
        referenceId: res.referenceId,
        categoryLabel: selectedCategoryLabel,
        email: trimmedEmail,
      });
      setName('');
      setEmail('');
      setRegion('');
      setMessage('');
      setWebsiteHoneypot('');
      onNotify(`${t.contactSuccessTitle} (${res.referenceId})`);
    } catch (err: any) {
      setError(err?.message || t.contactErrGeneric);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      id="contact-section"
      dir={dir}
      className={`${
        embedded
          ? 'bg-[var(--color-canvas)] border-t border-[var(--color-border)]'
          : 'bg-[var(--color-canvas)]'
      } transition-colors`}
    >
      {/* Unified Inner Page Banner (standalone Contact page) */}
      {!embedded && (
        <InnerPageBanner
          pageKey="contact"
          eyebrow={
            isEn
              ? 'Direct Marketplace Support Desk'
              : siteConfig.pageBanners.contact.eyebrowAr || 'مركز خدمة العملاء والدعم المباشر'
          }
          title={
            isEn
              ? 'We are here for your questions.'
              : `${siteConfig.pageBanners.contact.titleAr} ${siteConfig.pageBanners.contact.titleAccentAr}`.trim()
          }
          description={
            isEn
              ? 'Reach out regarding membership, livestock listings, verification, or partnerships. Choose a direct channel or send your message via the form below.'
              : siteConfig.pageBanners.contact.subHeadlineAr
          }
          breadcrumbs={[
            {
              label: isEn ? 'Home' : 'الرئيسية',
              onClick: onNavigate ? () => onNavigate('home') : undefined,
            },
            { label: isEn ? 'Contact Us' : 'تواصل معنا' },
          ]}
        />
      )}

      {/* Main 2-Column Section */}
      <section
        aria-labelledby="contact-section-heading"
        className={`mx-auto max-w-7xl px-2.5 sm:px-6 lg:px-8 ${
          embedded ? 'py-5 sm:py-10 lg:py-12' : 'py-3.5 sm:py-8 lg:py-10'
        }`}
      >
        <div className="grid grid-cols-[minmax(0,0.92fr)_minmax(0,1.08fr)] gap-2.5 sm:gap-8 lg:gap-12 items-start">
          {/* Column 1: Direct Contact Channels + Quick Channels + Support Callout */}
          <div className="min-w-0">
            <h2
              id="contact-section-heading"
              data-preserve-size
              className="font-display text-[11.5px] sm:text-[22px] lg:text-[26px] font-black tracking-tight text-[var(--color-ink)] leading-snug"
            >
              {isEn ? 'Reach us directly' : 'تواصل مباشر'}
            </h2>
            <p
              data-preserve-size
              className="mt-1 sm:mt-2 max-w-md text-[7.5px] sm:text-[12.5px] lg:text-[13.5px] leading-[1.45] sm:leading-[1.65] text-[var(--color-muted)]"
            >
              {isEn
                ? 'Contact our team through the official channels below, or submit a tracked inquiry to receive a reference number.'
                : 'يمكنكم التواصل معنا عبر قنوات الاتصال التالية، أو إرسال رسالة موثقة للحصول على رقم متابعة مرجعي فوري.'}
            </p>

            {/* Hairline-Divided Contact Channel List */}
            <div className="mt-2 sm:mt-5 border-t border-[var(--color-border)]">
              {/* Row 1: Phone */}
              {phoneHref && (
              <div className="grid grid-cols-[1.35rem_minmax(0,1fr)] sm:grid-cols-[2.25rem_minmax(0,1fr)] gap-1.5 sm:gap-3 border-b border-[var(--color-border)] py-1.5 sm:py-3.5 items-start">
                <span
                  aria-hidden="true"
                  className="flex h-[22px] w-[22px] sm:h-9 sm:w-9 items-center justify-center rounded-md sm:rounded-xl bg-[var(--color-cream)] text-[var(--color-green-ink)]"
                >
                  <Phone className="h-3 w-3 sm:h-4 sm:w-4" />
                </span>
                <div className="min-w-0">
                  <h3 data-preserve-size className="text-[7px] sm:text-[11px] font-bold tracking-wide text-[var(--color-muted)]">
                    {isEn ? 'Phone' : 'الهاتف'}
                  </h3>
                  <a
                    href={phoneHref}
                    dir="ltr"
                    data-preserve-size
                    className="mt-0.5 inline-block text-[8px] sm:text-[13.5px] lg:text-[14.5px] font-bold text-[var(--color-ink)] tabular-nums leading-snug transition-colors hover:text-[var(--color-green-ink)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--color-gold)]"
                  >
                    {phoneDisplay}
                  </a>
                </div>
              </div>
              )}

              {/* Row 2: Email */}
              {emailHref && (
              <div className="grid grid-cols-[1.35rem_minmax(0,1fr)] sm:grid-cols-[2.25rem_minmax(0,1fr)] gap-1.5 sm:gap-3 border-b border-[var(--color-border)] py-1.5 sm:py-3.5 items-start">
                <span
                  aria-hidden="true"
                  className="flex h-[22px] w-[22px] sm:h-9 sm:w-9 items-center justify-center rounded-md sm:rounded-xl bg-[var(--color-cream)] text-[var(--color-green-ink)]"
                >
                  <Mail className="h-3 w-3 sm:h-4 sm:w-4" />
                </span>
                <div className="min-w-0">
                  <h3 data-preserve-size className="text-[7px] sm:text-[11px] font-bold tracking-wide text-[var(--color-muted)]">
                    {isEn ? 'Email' : 'البريد الإلكتروني'}
                  </h3>
                  <a
                    href={emailHref}
                    dir="ltr"
                    data-preserve-size
                    className="mt-0.5 inline-block break-all text-[8px] sm:text-[13.5px] lg:text-[14.5px] font-bold text-[var(--color-ink)] leading-snug transition-colors hover:text-[var(--color-green-ink)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--color-gold)]"
                  >
                    {emailDisplay}
                  </a>
                  {contact.secondaryEmail && (
                    <a
                      href={`mailto:${contact.secondaryEmail}`}
                      dir="ltr"
                      data-preserve-size
                      className="mt-0.5 block break-all text-[7px] sm:text-[11.5px] font-semibold text-[var(--color-muted)] leading-snug transition-colors hover:text-[var(--color-green-ink)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--color-gold)]"
                    >
                      {contact.secondaryEmail}
                    </a>
                  )}
                </div>
              </div>
              )}

              {/* Row 3: Service Coverage & WhatsApp */}
              <div className="grid grid-cols-[1.35rem_minmax(0,1fr)] sm:grid-cols-[2.25rem_minmax(0,1fr)] gap-1.5 sm:gap-3 border-b border-[var(--color-border)] py-1.5 sm:py-3.5 items-start">
                <span
                  aria-hidden="true"
                  className="flex h-[22px] w-[22px] sm:h-9 sm:w-9 items-center justify-center rounded-md sm:rounded-xl bg-[var(--color-cream)] text-[var(--color-green-ink)]"
                >
                  <MapPin className="h-3 w-3 sm:h-4 sm:w-4" />
                </span>
                <div className="min-w-0">
                  <h3 data-preserve-size className="text-[7px] sm:text-[11px] font-bold tracking-wide text-[var(--color-muted)]">
                    {isEn ? 'Coverage & Location' : 'النطاق والمقر'}
                  </h3>
                  <p data-preserve-size className="mt-0.5 max-w-sm text-[7.5px] sm:text-[12.5px] lg:text-[13px] font-semibold leading-[1.45] sm:leading-6 text-[var(--color-ink)]">
                    {isEn
                      ? 'Kingdom of Saudi Arabia — Covering all 13 regions'
                      : 'المملكة العربية السعودية — تغطية جميع المناطق الـ ١٣'}
                  </p>
                  {address && (
                    <p data-preserve-size className="mt-0.5 max-w-sm text-[7px] sm:text-[12px] font-medium leading-[1.4] sm:leading-5 text-[var(--color-ink)]">
                      {address}
                    </p>
                  )}
                  {supportHours && (
                    <p data-preserve-size className="mt-0.5 text-[6.5px] sm:text-[11px] font-medium text-[var(--color-muted)] leading-snug">
                      {supportHours}
                    </p>
                  )}
                  {waHref && (
                  <div className="mt-1 sm:mt-1.5 flex flex-wrap items-center gap-2 sm:gap-3">
                    <a
                      href={waHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      data-preserve-size
                      className="inline-flex min-h-[18px] sm:min-h-[28px] items-center gap-0.5 sm:gap-1 text-[7.5px] sm:text-[12.5px] font-bold text-[var(--color-green-ink)] underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--color-gold)]"
                    >
                      <span>{isEn ? 'Chat on WhatsApp' : 'مراسلة عبر واتساب'}</span>
                      <DirArrow className="h-2.5 w-2.5 sm:h-3.5 sm:w-3.5" aria-hidden="true" />
                    </a>
                  </div>
                  )}
                </div>
              </div>
            </div>

            {/* Quick Channel Circular Buttons */}
            <div className="mt-2 sm:mt-5">
              <h3 data-preserve-size className="text-[7.5px] sm:text-[11.5px] font-bold tracking-wide text-[var(--color-muted)]">
                {isEn ? 'Quick access channels' : 'قنوات الوصول السريع'}
              </h3>
              <div className="mt-1.5 sm:mt-2 flex flex-wrap gap-1 sm:gap-2">
                {phoneHref && (
                <a
                  href={phoneHref}
                  data-preserve-size
                  aria-label={isEn ? 'Call support directly' : 'اتصال هاتفي مباشر'}
                  title={phoneDisplay}
                  className="flex h-[22px] w-[22px] sm:h-9 sm:w-9 shrink-0 items-center justify-center rounded-full border border-[var(--color-border)] text-[var(--color-ink)] transition-colors hover:border-[var(--color-green-ink)] hover:text-[var(--color-green-ink)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-gold)]"
                >
                  <Phone className="h-2.5 w-2.5 sm:h-4 sm:w-4" aria-hidden="true" />
                </a>
                )}
                {waHref && (
                <a
                  href={waHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  data-preserve-size
                  aria-label={isEn ? 'Message on WhatsApp' : 'التواصل عبر واتساب'}
                  title="WhatsApp"
                  className="flex h-[22px] w-[22px] sm:h-9 sm:w-9 shrink-0 items-center justify-center rounded-full border border-[var(--color-border)] text-[var(--color-ink)] transition-colors hover:border-[var(--color-green-ink)] hover:text-[var(--color-green-ink)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-gold)]"
                >
                  <MessageCircle className="h-2.5 w-2.5 sm:h-4 sm:w-4" aria-hidden="true" />
                </a>
                )}
                {emailHref && (
                <a
                  href={emailHref}
                  data-preserve-size
                  aria-label={isEn ? 'Send email directly' : 'إرسال بريد إلكتروني'}
                  title={emailDisplay}
                  className="flex h-[22px] w-[22px] sm:h-9 sm:w-9 shrink-0 items-center justify-center rounded-full border border-[var(--color-border)] text-[var(--color-ink)] transition-colors hover:border-[var(--color-green-ink)] hover:text-[var(--color-green-ink)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-gold)]"
                >
                  <Mail className="h-2.5 w-2.5 sm:h-4 sm:w-4" aria-hidden="true" />
                </a>
                )}
                {socialLinks.map((entry) => {
                  const label = isEn ? SOCIAL_LABELS[entry.platform].en : SOCIAL_LABELS[entry.platform].ar;
                  return (
                    <a
                      key={entry.id}
                      href={entry.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      data-preserve-size
                      aria-label={label}
                      title={label}
                      className="flex h-[22px] w-[22px] sm:h-9 sm:w-9 shrink-0 items-center justify-center rounded-full border border-[var(--color-border)] text-[var(--color-ink)] transition-colors hover:border-[var(--color-green-ink)] hover:text-[var(--color-green-ink)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-gold)]"
                    >
                      <SocialGlyph platform={entry.platform} />
                    </a>
                  );
                })}
                {onNavigate && (
                  <>
                    <button
                      type="button"
                      data-preserve-size
                      onClick={() => onNavigate('help')}
                      aria-label={t.helpFaq}
                      title={t.helpFaq}
                      className="flex h-[22px] w-[22px] sm:h-9 sm:w-9 shrink-0 items-center justify-center rounded-full border border-[var(--color-border)] text-[var(--color-ink)] transition-colors hover:border-[var(--color-green-ink)] hover:text-[var(--color-green-ink)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-gold)] cursor-pointer"
                    >
                      <HelpCircle className="h-2.5 w-2.5 sm:h-4 sm:w-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      data-preserve-size
                      onClick={() => onNavigate('rules')}
                      aria-label={t.helpRules}
                      title={t.helpRules}
                      className="flex h-[22px] w-[22px] sm:h-9 sm:w-9 shrink-0 items-center justify-center rounded-full border border-[var(--color-border)] text-[var(--color-ink)] transition-colors hover:border-[var(--color-green-ink)] hover:text-[var(--color-green-ink)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-gold)] cursor-pointer"
                    >
                      <ShieldCheck className="h-2.5 w-2.5 sm:h-4 sm:w-4" aria-hidden="true" />
                    </button>
                  </>
                )}
              </div>
            </div>

            {/* Warm Tinted Support Box */}
            <div className="mt-2.5 sm:mt-6 overflow-hidden rounded-lg sm:rounded-2xl border border-[var(--color-border)]/40 bg-[var(--color-cream)] p-2 sm:p-4 lg:p-5">
              <div className="flex items-start gap-1.5 sm:gap-2.5">
                <LifeBuoy
                  className="mt-0.5 h-3 w-3 sm:h-4 sm:w-4 shrink-0 text-[var(--color-gold-hover)] dark:text-[var(--color-gold)]"
                  aria-hidden="true"
                />
                <h3 data-preserve-size className="text-[8px] sm:text-[13px] lg:text-[14px] font-bold text-[var(--color-ink)] leading-snug">
                  {isEn
                    ? 'Need help with an active listing or your account?'
                    : 'هل تحتاج دعماً بخصوص إعلان حالي أو حسابك؟'}
                </h3>
              </div>
              <p data-preserve-size className="mt-1 sm:mt-1.5 text-[7px] sm:text-[11.5px] lg:text-[12px] leading-[1.45] sm:leading-[1.6] text-[var(--color-muted)]">
                {isEn
                  ? 'Visit our Help Center to browse common answers and marketplace rules, or submit your request directly using the message form.'
                  : 'يمكنك مراجعة الأسئلة الشائعة وضوابط السوق في مركز المساعدة، أو إرسال استفسارك عبر النموذج مع رقم متابعة مرجعي.'}
              </p>
              {onNavigate && (
                <div className="mt-1.5 sm:mt-2.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 sm:gap-x-4">
                  <button
                    type="button"
                    data-preserve-size
                    onClick={() => onNavigate('help')}
                    className="inline-flex min-h-[18px] sm:min-h-[28px] items-center gap-0.5 sm:gap-1 text-[7.5px] sm:text-[12px] lg:text-[12.5px] font-bold text-[var(--color-ink)] underline-offset-4 hover:text-[var(--color-green-ink)] hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--color-gold)] cursor-pointer text-start leading-snug"
                  >
                    <span>{isEn ? 'Go to Help Center' : 'الانتقال إلى مركز المساعدة'}</span>
                    <DirArrow className="h-2.5 w-2.5 sm:h-3.5 sm:w-3.5 shrink-0" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    data-preserve-size
                    onClick={() => onNavigate('how')}
                    className="inline-flex min-h-[18px] sm:min-h-[28px] items-center gap-0.5 sm:gap-1 text-[7.5px] sm:text-[12px] lg:text-[12.5px] font-bold text-[var(--color-muted)] underline-offset-4 hover:text-[var(--color-green-ink)] hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--color-gold)] cursor-pointer text-start leading-snug"
                  >
                    <span>{t.helpHow}</span>
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Column 2: Clean Bordered Contact Form Card */}
          <div
            id="contact-form-card"
            className="rounded-lg sm:rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-2 sm:p-5 lg:p-6 lg:self-start scroll-mt-24 min-w-0 shadow-xs"
          >
            {submittedSummary ? (
              <div
                role="status"
                className="rounded-lg sm:rounded-xl border border-[var(--color-green-ink)]/25 bg-[var(--color-cream)]/60 p-3 sm:p-6 text-center space-y-2 sm:space-y-3"
              >
                <CheckCircle2
                  size={24}
                  className="mx-auto text-[var(--color-green-ink)] sm:w-9 sm:h-9"
                  aria-hidden="true"
                />
                <div className="space-y-1">
                  <h3 data-preserve-size className="font-display text-[11.5px] sm:text-lg font-extrabold text-[var(--color-ink)]">
                    {t.contactSuccessTitle}
                  </h3>
                  <p data-preserve-size className="text-[8px] sm:text-[13px] text-[var(--color-muted)] leading-relaxed">
                    {t.contactSuccessBody}
                  </p>
                </div>

                <div className="rounded-md sm:rounded-xl bg-[var(--color-surface)] border border-[var(--color-border)] p-2 sm:p-3.5 text-[7.5px] sm:text-xs space-y-0.5 sm:space-y-1 max-w-md mx-auto">
                  <p className="font-bold text-[var(--color-green-ink)] tabular-nums">
                    {t.contactRefLabel}: {submittedSummary.referenceId}
                  </p>
                  <p className="text-[var(--color-muted)]">
                    {submittedSummary.categoryLabel}
                  </p>
                  <p className="text-[var(--color-muted)] break-all" dir="ltr">
                    {submittedSummary.email}
                  </p>
                </div>

                <div className="pt-1 flex flex-wrap items-center justify-center gap-2">
                  <button
                    type="button"
                    data-preserve-size
                    onClick={() => setSubmittedSummary(null)}
                    className="h-7 sm:h-10 px-3 sm:px-5 rounded-md sm:rounded-xl bg-[var(--color-green)] hover:bg-[var(--color-green-hover)] text-white text-[8px] sm:text-xs font-bold transition-colors cursor-pointer whitespace-nowrap"
                  >
                    {t.contactSendAnother}
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} noValidate className="space-y-2 sm:space-y-3.5">
                <div className="pb-1.5 sm:pb-3 border-b border-[var(--color-border)]">
                  <h3 data-preserve-size className="font-display text-[10px] sm:text-[17px] lg:text-[19px] font-black text-[var(--color-ink)] leading-snug">
                    {t.contactFormTitle}
                  </h3>
                  <p data-preserve-size className="mt-0.5 text-[7px] sm:text-[12px] lg:text-[12.5px] text-[var(--color-muted)] leading-snug sm:leading-relaxed">
                    {t.contactFormSubtitle}
                  </p>
                </div>

                {/* Hidden Honeypot Spam Guard */}
                <div className="sr-only" aria-hidden="true">
                  <label htmlFor="contact-website-hp">Website</label>
                  <input
                    id="contact-website-hp"
                    name="website"
                    type="text"
                    tabIndex={-1}
                    autoComplete="off"
                    value={websiteHoneypot}
                    onChange={(e) => setWebsiteHoneypot(e.target.value)}
                  />
                </div>

                {/* Inquiry Category Buttons */}
                <div className="space-y-1 sm:space-y-1.5">
                  <span data-preserve-size className="block text-[7.5px] sm:text-[11.5px] font-bold text-[var(--color-ink)]">
                    {t.contactCategoryLabel}
                  </span>
                  <div
                    role="group"
                    aria-label={t.contactCategoryLabel}
                    className="grid grid-cols-2 sm:flex sm:flex-wrap gap-1 sm:gap-1.5"
                  >
                    {INQUIRY_CATEGORY_KEYS.map((key) => {
                      const active = categoryKey === key;
                      return (
                        <button
                          key={key}
                          type="button"
                          data-preserve-size
                          onClick={() => setCategoryKey(key)}
                          className={`last:odd:col-span-2 sm:last:odd:col-span-1 min-h-[20px] sm:min-h-[32px] px-1.5 sm:px-3 py-0.5 sm:py-1 rounded-md sm:rounded-lg border text-[7px] sm:text-[11.5px] font-bold transition-colors cursor-pointer truncate ${
                            active
                              ? 'bg-[var(--color-green)] text-white border-[var(--color-green)]'
                              : 'bg-[var(--color-canvas)] text-[var(--color-ink)] border-[var(--color-border)] hover:border-[var(--color-green-ink)]/50'
                          }`}
                        >
                          {t.contactCategories[key]}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-1.5 sm:gap-3">
                  <div className="min-w-0">
                    <label
                      htmlFor="contact-name"
                      data-preserve-size
                      className="block text-[7.5px] sm:text-[11.5px] font-bold text-[var(--color-ink)] mb-0.5 sm:mb-1"
                    >
                      {t.contactNameLabel}
                    </label>
                    <input
                      id="contact-name"
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder={t.contactNamePlaceholder}
                      className="w-full h-7 sm:h-10 rounded-md sm:rounded-xl border border-[var(--color-border)] bg-[var(--color-canvas)] px-1.5 sm:px-3 text-[8px] sm:text-[13px] text-[var(--color-ink)] placeholder:text-[var(--color-muted)]/60 focus:outline-none focus:border-[var(--color-green-ink)]"
                    />
                  </div>

                  <div className="min-w-0">
                    <label
                      htmlFor="contact-email"
                      data-preserve-size
                      className="block text-[7.5px] sm:text-[11.5px] font-bold text-[var(--color-ink)] mb-0.5 sm:mb-1"
                    >
                      {t.contactEmailLabel}
                    </label>
                    <input
                      id="contact-email"
                      type="email"
                      dir="ltr"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder={t.contactEmailPlaceholder}
                      autoComplete="email"
                      className="w-full h-7 sm:h-10 rounded-md sm:rounded-xl border border-[var(--color-border)] bg-[var(--color-canvas)] px-1.5 sm:px-3 text-[8px] sm:text-[13px] text-[var(--color-ink)] placeholder:text-[var(--color-muted)]/60 focus:outline-none focus:border-[var(--color-green-ink)]"
                    />
                  </div>

                  <div className="col-span-2 min-w-0">
                    <label
                      htmlFor="contact-region"
                      data-preserve-size
                      className="block text-[7.5px] sm:text-[11.5px] font-bold text-[var(--color-ink)] mb-0.5 sm:mb-1"
                    >
                      {t.contactRegionLabel}
                    </label>
                    <StyledSelect
                      id="contact-region"
                      value={region}
                      onChange={(e) => setRegion(e.target.value)}
                      className="w-full h-7 sm:h-10 rounded-md sm:rounded-xl border border-[var(--color-border)] bg-[var(--color-canvas)] px-1.5 sm:px-3 text-[8px] sm:text-[13px] text-[var(--color-ink)] focus:outline-none focus:border-[var(--color-green-ink)]"
                    >
                      <option value="">{t.contactAllRegions}</option>
                      {SAUDI_REGIONS_13.map((reg) => (
                        <option key={reg} value={reg}>
                          {reg}
                        </option>
                      ))}
                    </StyledSelect>
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between gap-1.5 mb-0.5 sm:mb-1">
                    <label
                      htmlFor="contact-message"
                      data-preserve-size
                      className="block text-[7.5px] sm:text-[11.5px] font-bold text-[var(--color-ink)]"
                    >
                      {t.contactMessageLabel}
                    </label>
                    <span data-preserve-size className="text-[6.5px] sm:text-[10.5px] text-[var(--color-muted)] tabular-nums">
                      {message.length} / 2000
                    </span>
                  </div>
                  <textarea
                    id="contact-message"
                    rows={3}
                    maxLength={2000}
                    required
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder={t.contactMessagePlaceholder}
                    className="w-full min-h-[52px] sm:min-h-[96px] rounded-md sm:rounded-xl border border-[var(--color-border)] bg-[var(--color-canvas)] px-1.5 sm:px-3 py-1.5 sm:py-2 text-[8px] sm:text-[13px] text-[var(--color-ink)] placeholder:text-[var(--color-muted)]/60 focus:outline-none focus:border-[var(--color-green-ink)]"
                  />
                </div>

                {error && (
                  <p role="alert" data-preserve-size className="text-[7.5px] sm:text-xs font-semibold text-red-700 dark:text-red-400">
                    {error}
                  </p>
                )}

                <div className="pt-0.5 flex justify-end">
                  <button
                    type="submit"
                    data-preserve-size
                    disabled={submitting}
                    className="w-full sm:w-auto h-7 sm:h-10 px-3 sm:px-5 rounded-md sm:rounded-xl bg-[var(--color-green)] hover:bg-[var(--color-green-hover)] disabled:opacity-60 text-white text-[8px] sm:text-[13px] font-bold inline-flex items-center justify-center gap-1 sm:gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    {submitting ? (
                      <Loader2 size={11} className="animate-spin sm:w-4 sm:h-4" aria-hidden="true" />
                    ) : (
                      <Send size={11} className="sm:w-4 sm:h-4" aria-hidden="true" />
                    )}
                    <span>{submitting ? t.contactSubmitting : t.contactSubmit}</span>
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </section>

      {!embedded && onNavigate && docs.pages.contactQuick.visible && (
        <HomeQuickContactSection
          onNavigate={(nextPage) => onNavigate(nextPage)}
          onPrimaryAction={() =>
            document.getElementById('contact-form-card')?.scrollIntoView({
              behavior: 'smooth',
              block: 'start',
            })
          }
        />
      )}
    </div>
  );
}
