import { useEffect, useState, type ReactNode } from 'react';
import { Mail, MapPin, Phone, X } from 'lucide-react';
import type { Breed, User } from '../types/marketplace';
import { trBreedName } from '../lib/bilingual';
import { BrandLogo } from './BrandLogo';
import { CmsRichText } from './cms/CmsPublic';
import { SOCIAL_LABELS, SocialGlyph } from './cms/CmsSocial';
import { useI18n } from '../lib/i18n';
import { useCms, useCmsNavigate } from '../lib/cms/context';
import { resolveLink } from '../lib/cms/links';
import type { FooterGroup, FooterLink } from '../lib/cms/types';
import { getRoleAwareFooterAccountLinks } from '../lib/marketplace-helpers';
import type { AuthMode, DashboardTab, PageView } from '../lib/router';

interface FooterProps {
  currentUser: User | null;
  breeds?: Breed[];
  compactTop?: boolean;
  onNavigate: (
    page: PageView,
    options?: {
      authMode?: AuthMode;
      dashboardTab?: DashboardTab;
      hash?: string;
      listingFilters?: { breedId?: string };
    }
  ) => void;
}

/** Literal class names so Tailwind keeps every column variant. */
const DESKTOP_COLUMNS: Record<number, string> = {
  0: 'grid-cols-1',
  1: 'grid-cols-[1.5fr_repeat(1,minmax(0,1fr))]',
  2: 'grid-cols-[1.5fr_repeat(2,minmax(0,1fr))]',
  3: 'grid-cols-[1.5fr_repeat(3,minmax(0,1fr))]',
  4: 'grid-cols-[1.5fr_repeat(4,minmax(0,1fr))]',
  5: 'grid-cols-[1.5fr_repeat(5,minmax(0,1fr))]',
  6: 'grid-cols-[1.5fr_repeat(6,minmax(0,1fr))]',
};

const LINK_CLASS =
  'min-h-[clamp(14px,2.2cqi,28px)] inline-flex items-center py-[1px] text-[clamp(6.8px,1.1cqi,14px)] text-start leading-snug font-medium text-[#FBFAF8]/82 hover:text-[#E4D1AB] underline decoration-transparent underline-offset-4 hover:decoration-[#C79A54]/80 rtl:hover:-translate-x-1 ltr:hover:translate-x-1 transition-all duration-200 cursor-pointer rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C79A54]';
const LEGAL_LINK_CLASS =
  'font-medium hover:text-[#E4D1AB] underline decoration-transparent underline-offset-4 hover:decoration-[#C79A54]/80 transition-all duration-200 cursor-pointer';
const ICON_LINK_CLASS =
  'w-[clamp(16px,2.8cqi,36px)] h-[clamp(16px,2.8cqi,36px)] rounded-full border border-white/25 bg-white/5 hover:bg-[#C79A54]/25 hover:border-[#E4D1AB] hover:text-[#F5D69B] hover:-translate-y-0.5 grid place-items-center text-white/90 transition-all duration-200';

export function Footer({ currentUser, breeds = [], compactTop = false, onNavigate }: FooterProps) {
  const { dir, lang, t } = useI18n();
  const { docs, text } = useCms();
  const cmsNavigate = useCmsNavigate();
  const isEn = lang === 'en';
  const footer = docs.footer;
  const contact = docs.contact;
  const accountLinks = getRoleAwareFooterAccountLinks(currentUser?.role ?? null, lang);
  const footerBrand = text(docs.branding.name, t.brandName) || t.brandName;
  const footerDesc = text(footer.description, t.footerDescription);
  const footerCopy = text(footer.copyright, t.footerCopyright);
  const phoneClean = contact.phone.replace(/[^+\d]/g, '');
  const phoneLabel = contact.phoneDisplay || contact.phone;
  const waClean = contact.whatsapp.replace(/[^\d]/g, '');
  const contactEmail = contact.email;
  const address = footer.showAddress ? text(contact.address) : '';
  const socialLinks = footer.showSocialLinks ? contact.social.filter((entry) => entry.visible && entry.url) : [];

  const [agreementOpen, setAgreementOpen] = useState(false);

  useEffect(() => {
    if (!agreementOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setAgreementOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [agreementOpen]);

  const breedLinks = (
    breeds.length > 0
      ? breeds
      : [
          { id: 'brd_naimi', name: 'نعيمي' },
          { id: 'brd_najdi', name: 'نجدي' },
          { id: 'brd_harri', name: 'حري' },
          { id: 'brd_ardhi', name: 'عارضي' },
          { id: 'brd_sawakni', name: 'سواكني' },
        ]
  )
    .filter((breed) => {
      const presentation = docs.catalog.breeds[breed.id];
      return presentation?.visible !== false && !presentation?.archived;
    })
    .slice(0, 5)
    .map((breed) => ({
      id: breed.id,
      label: text(docs.catalog.breeds[breed.id]?.name) || trBreedName(breed.name, lang),
    }));

  const agreement = docs.pages.agreement;
  const agreementPoints = agreement.sections.flatMap((section) =>
    (isEn && section.points.en.length ? section.points.en : section.points.ar).map((point) =>
      text({ ar: point, en: point })
    )
  );
  const agreementBody = isEn && agreement.body.en.length ? agreement.body.en : agreement.body.ar;

  const renderLink = (link: FooterLink, className: string): ReactNode => {
    const label = text(link.label);
    if (link.id === 'agreement' && !link.target) {
      return (
        <button type="button" onClick={() => setAgreementOpen(true)} className={className}>
          {label}
        </button>
      );
    }
    const resolved = resolveLink(link.target);
    if (resolved.kind === 'external') {
      return (
        <a href={resolved.href} target="_blank" rel="noopener noreferrer" className={className}>
          {label}
        </a>
      );
    }
    return (
      <button type="button" onClick={() => cmsNavigate(link.target)} className={className}>
        {label}
      </button>
    );
  };

  const groupTitle = (group: FooterGroup) => {
    if (group.kind === 'account') {
      return currentUser
        ? text(group.altTitle, t.footerAccountTitleUser)
        : text(group.title, t.footerAccountTitleVisitor);
    }
    return text(group.title);
  };

  const visibleGroups = footer.groups.filter((group) => group.visible);
  const legalLinks = footer.legalLinks.filter((link) => link.visible);

  return (
    <div className={compactTop ? 'mt-0' : 'mt-6 sm:mt-12'} dir={dir}>
      <footer className="relative bg-[var(--color-footer)] text-[#FBFAF8] transition-colors overflow-hidden">
        {footer.showPatternBackground && (
        <>
          <svg
            aria-hidden="true"
            width="100%"
            height="20"
            className="sm:hidden pointer-events-none absolute inset-x-0 top-0 block text-white/[0.045]"
          >
            <defs>
              <pattern id="saudi-sadu-band-mobile" width="40" height="20" patternUnits="userSpaceOnUse">
                <path
                  d="M0 10L10 0.5L20 10L30 0.5L40 10L30 19.5L20 10L10 19.5Z"
                  fill="none"
                  stroke="#E4D1AB"
                  strokeOpacity="0.16"
                  strokeWidth="0.9"
                />
                <path d="M10 6L14 10L10 14L6 10Z" fill="#E4D1AB" fillOpacity="0.09" />
                <path d="M30 6L34 10L30 14L26 10Z" fill="currentColor" />
              </pattern>
            </defs>
            <rect x="0" y="0" width="100%" height="20" fill="url(#saudi-sadu-band-mobile)" />
          </svg>
          <svg
            aria-hidden="true"
            width="100%"
            height="24"
            className="hidden sm:block pointer-events-none absolute inset-x-0 top-0 text-white/[0.045]"
          >
            <defs>
              <pattern id="saudi-sadu-band" width="48" height="24" patternUnits="userSpaceOnUse">
                <path
                  d="M0 12L12 0.5L24 12L36 0.5L48 12L36 23.5L24 12L12 23.5Z"
                  fill="none"
                  stroke="#E4D1AB"
                  strokeOpacity="0.16"
                  strokeWidth="1"
                />
                <path d="M12 7L17 12L12 17L7 12Z" fill="#E4D1AB" fillOpacity="0.09" />
                <path d="M36 7L41 12L36 17L31 12Z" fill="currentColor" />
              </pattern>
            </defs>
            <rect x="0" y="0" width="100%" height="24" fill="url(#saudi-sadu-band)" />
          </svg>
          <svg
            aria-hidden="true"
            viewBox="0 0 1200 320"
            preserveAspectRatio="xMinYMax slice"
            className="hidden sm:block pointer-events-none absolute inset-0 w-full h-full text-white/[0.045]"
          >
            <g transform="translate(36 84)" fill="none" stroke="currentColor" strokeWidth="1.6">
              <path
                d="M16 210V92C16 48 52 22 86 22C120 22 156 48 156 92V210"
                stroke="#E4D1AB"
                strokeOpacity="0.16"
              />
              <path d="M34 210V100C34 66 58 44 86 44C114 44 138 66 138 100V210" />
              <path
                d="M24 22L36 8L48 22L60 8L72 22L86 6L100 22L112 8L124 22L136 8L148 22"
                stroke="#E4D1AB"
                strokeOpacity="0.16"
              />
              <path d="M86 210V108" strokeWidth="2.4" />
              <path d="M86 112C64 98 44 102 32 116" />
              <path d="M86 108C66 84 46 82 32 92" />
              <path d="M86 106C76 80 64 70 50 70" />
              <path d="M86 106C96 80 108 70 122 70" />
              <path d="M86 108C106 84 126 82 140 92" />
              <path d="M86 112C108 98 128 102 140 116" />
            </g>
          </svg>
        </>
        )}

        <div className="[container-type:inline-size] relative max-w-7xl mx-auto px-[clamp(10px,2.5cqi,32px)] pt-[clamp(14px,3.4cqi,44px)] pb-[calc(clamp(3.2rem,8cqi,5rem)+env(safe-area-inset-bottom))] md:pb-8">
          <div className={`grid ${DESKTOP_COLUMNS[Math.min(visibleGroups.length, 6)]} gap-[clamp(6px,1.9cqi,24px)] pb-[clamp(10px,2.5cqi,32px)] border-b border-white/[0.08]`}>
            {/* Brand Column */}
            <div className="space-y-[clamp(5px,1.2cqi,16px)] min-w-0">
              <button
                type="button"
                onClick={() => onNavigate('home')}
                aria-label={isEn ? `${footerBrand} — Home` : `${footerBrand} — الرئيسية`}
                className="group rifad-footer-brand-btn inline-flex cursor-pointer rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#C79A54]"
              >
                <span className="rifad-footer-brand-mark inline-flex w-[min(100%,clamp(64px,16.5cqi,212px))] max-w-[clamp(64px,16.5cqi,212px)] shrink-0 items-center justify-start transition-opacity duration-200 group-hover:opacity-90">
                  <BrandLogo
                    variant={footer.logoVariant === 'darkBackground' ? 'header' : 'footer'}
                    surface="dark"
                    loading="lazy"
                    decorative={false}
                    className="h-auto w-full max-h-[clamp(18px,3.6cqi,46px)] object-contain rtl:object-right ltr:object-left"
                  />
                </span>
              </button>

              <p
                data-preserve-size
                className="text-[clamp(6.4px,1.1cqi,14px)] text-[#FBFAF8]/82 max-w-md leading-snug sm:leading-relaxed"
              >
                {footerDesc}
              </p>

              {address && (
                <p
                  data-preserve-size
                  className="flex items-start gap-[clamp(2px,0.5cqi,6px)] text-[clamp(6px,0.95cqi,12px)] text-[#FBFAF8]/70 max-w-md leading-snug sm:leading-relaxed"
                >
                  <MapPin className="mt-0.5 shrink-0 text-[#C79A54] w-[clamp(7px,1cqi,12px)] h-[clamp(7px,1cqi,12px)]" aria-hidden="true" />
                  <span>{address}</span>
                </p>
              )}

              {(footer.showContactIcons || socialLinks.length > 0) && (
              <div
                className="flex flex-wrap items-center gap-[clamp(3px,0.6cqi,8px)] pt-0.5 sm:pt-1"
                aria-label={isEn ? 'Direct Contact' : 'التواصل المباشر'}
              >
                {footer.showContactIcons && phoneClean && (
                <a
                  href={`tel:${phoneClean}`}
                  title={phoneLabel}
                  aria-label={isEn ? `Call ${phoneLabel}` : `اتصال على ${phoneLabel}`}
                  className={ICON_LINK_CLASS}
                >
                  <Phone className="w-[clamp(7.5px,1.1cqi,14px)] h-[clamp(7.5px,1.1cqi,14px)]" aria-hidden="true" />
                </a>
                )}
                {footer.showContactIcons && waClean && (
                <a
                  href={`https://wa.me/${waClean}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  title={isEn ? `WhatsApp ${contact.whatsapp}` : `واتساب ${contact.whatsapp}`}
                  aria-label={isEn ? `WhatsApp ${contact.whatsapp}` : `تواصل عبر واتساب ${contact.whatsapp}`}
                  className="w-[clamp(16px,2.8cqi,36px)] h-[clamp(16px,2.8cqi,36px)] rounded-full border border-white/25 bg-white/5 hover:bg-[#15803D]/35 hover:border-[#86EFAC]/75 hover:text-[#86EFAC] hover:-translate-y-0.5 grid place-items-center text-white/90 transition-all duration-200"
                >
                  <svg
                    width="12"
                    height="12"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.85"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M3 21l1.65-3.8a9 9 0 1 1 3.4 2.9L3 21" />
                    <path d="M9 10a.5.5 0 0 0 1 0V9a.5.5 0 0 0-1 0v1a5 5 0 0 0 5 5h1a.5.5 0 0 0 0-1h-1a.5.5 0 0 0 0 1" />
                  </svg>
                </a>
                )}
                {footer.showContactIcons && contactEmail && (
                <a
                  href={`mailto:${contactEmail}`}
                  title={contactEmail}
                  aria-label={
                    isEn
                      ? `Email ${contactEmail}`
                      : `البريد الإلكتروني ${contactEmail}`
                  }
                  className={ICON_LINK_CLASS}
                >
                  <Mail size={12} className="sm:w-4 sm:h-4" aria-hidden="true" />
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
                      title={label}
                      aria-label={label}
                      className={ICON_LINK_CLASS}
                    >
                      <SocialGlyph platform={entry.platform} />
                    </a>
                  );
                })}
              </div>
              )}
            </div>

            {visibleGroups.map((group) => {
              const title = groupTitle(group);
              return (
                <div key={group.id} className="min-w-0">
                  <h2
                    data-preserve-size
                    className="text-[clamp(7.2px,1.1cqi,14px)] font-bold sm:font-medium text-[#C79A54] mb-[clamp(4px,1.1cqi,14px)] leading-tight"
                  >
                    {title}
                  </h2>
                  <ul className="block space-y-[clamp(1px,0.5cqi,6px)] text-[clamp(6.8px,1.1cqi,14px)] text-[#FBFAF8]/85">
                    {group.kind === 'breeds' &&
                      breedLinks.map((breed) => (
                        <li key={breed.id}>
                          <button
                            type="button"
                            data-preserve-size
                            onClick={() =>
                              onNavigate('listings', { listingFilters: { breedId: breed.id } })
                            }
                            className={LINK_CLASS}
                          >
                            {t.footerLinkBreedAdsPrefix} {breed.label}
                          </button>
                        </li>
                      ))}
                    {group.kind === 'account' &&
                      accountLinks.map((link) => (
                        <li key={link.key}>
                          <button
                            type="button"
                            data-preserve-size
                            onClick={() =>
                              onNavigate(link.page, {
                                authMode: link.authMode,
                                dashboardTab: link.dashboardTab,
                              })
                            }
                            className={LINK_CLASS}
                          >
                            {link.label}
                          </button>
                        </li>
                      ))}
                    {group.kind === 'links' &&
                      group.links
                        .filter((link) => link.visible)
                        .map((link) => <li key={link.id}>{renderLink(link, LINK_CLASS)}</li>)}
                  </ul>
                </div>
              );
            })}
          </div>

          {/* Bottom Copyright & Legal Links */}
          <div
            data-preserve-size
            className="pt-[clamp(8px,1.9cqi,24px)] md:pr-20 flex flex-row items-center justify-between gap-[clamp(6px,1cqi,12px)] text-[clamp(6.5px,0.95cqi,12px)] text-[#FBFAF8]/70 text-start"
          >
            <p className="leading-snug truncate">{footerCopy}</p>
            <nav
              aria-label={isEn ? 'Legal & support links' : 'روابط قانونية'}
              className="flex flex-wrap items-center justify-end gap-x-[clamp(5px,1.2cqi,16px)] gap-y-0.5 leading-snug shrink-0"
            >
              {legalLinks.map((link, index) => (
                <span key={link.id} className="contents">
                  {index > 0 && (
                    <span aria-hidden="true" className="text-white/25">
                      ·
                    </span>
                  )}
                  {renderLink(link, LEGAL_LINK_CLASS)}
                </span>
              ))}
            </nav>
          </div>
        </div>
      </footer>

      {/* Service agreement modal */}
      {agreementOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-xs p-4"
          onClick={() => setAgreementOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="souq-legal-modal-title"
            className="w-full max-w-lg max-h-[88dvh] overflow-y-auto rounded-2xl bg-[var(--color-surface)] text-[var(--color-ink)] border border-[var(--color-border)] shadow-2xl p-4 sm:p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 border-b border-[var(--color-border)] pb-3">
              <div>
                <h2
                  id="souq-legal-modal-title"
                  className="font-display text-[15px] sm:text-lg font-extrabold text-[var(--color-green-ink)]"
                >
                  {text(agreement.eyebrow)}
                </h2>
                <p className="mt-1 text-[9.5px] sm:text-xs text-[var(--color-muted)]">
                  {footerBrand}
                  {agreement.legal.showVersion && agreement.legal.version
                    ? ` · ${isEn ? 'Version' : 'الإصدار'} ${agreement.legal.version}`
                    : ''}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAgreementOpen(false)}
                aria-label={isEn ? 'Close' : 'إغلاق'}
                className="p-1.5 rounded-lg text-[var(--color-muted)] hover:text-[var(--color-ink)] hover:bg-[var(--color-cream)] transition-colors cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <p className="text-[10.5px] sm:text-sm leading-relaxed text-[var(--color-ink)]">
              {text(agreement.summary)}
            </p>

            {agreementPoints.length > 0 && (
              <ul className="space-y-2 text-[10.5px] sm:text-sm text-[var(--color-muted)] list-disc ps-5">
                {agreementPoints.map((point) => (
                  <li key={point} className="leading-relaxed">
                    {point}
                  </li>
                ))}
              </ul>
            )}

            {agreementBody.length > 0 && <CmsRichText blocks={agreementBody} className="text-[10.5px] sm:text-sm" />}

            <div className="pt-2 flex flex-wrap items-center justify-end gap-2 sm:gap-2.5 border-t border-[var(--color-border)]">
              <button
                type="button"
                onClick={() => {
                  setAgreementOpen(false);
                  onNavigate('contact');
                }}
                className="px-3 py-1.5 sm:px-4 sm:py-2 rounded-lg sm:rounded-xl border border-[var(--color-border)] text-[10.5px] sm:text-sm font-semibold hover:bg-[var(--color-cream)] transition-colors cursor-pointer"
              >
                {t.helpContact}
              </button>
              <button
                type="button"
                onClick={() => setAgreementOpen(false)}
                className="px-4 py-1.5 sm:px-5 sm:py-2 rounded-lg sm:rounded-xl bg-[var(--color-green)] hover:bg-[var(--color-green-hover)] text-white text-[10.5px] sm:text-sm font-bold transition-colors cursor-pointer"
              >
                {isEn ? 'Close' : 'فهمت'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
