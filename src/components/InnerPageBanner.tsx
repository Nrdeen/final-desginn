import { useI18n } from '../lib/i18n';
import { useCms } from '../lib/cms/context';
import { hexToRgba } from '../lib/cms/color';
import { focalToPosition, pickResponsiveRef, resolveImageRef, type ResolvedImage } from '../lib/cms/runtime';
import type { InnerBannerPageKey, ResponsiveImageSet } from '../lib/cms/types';
import { CmsPageNotices } from './cms/CmsPublic';

export interface InnerPageBannerBreadcrumb {
  label: string;
  onClick?: () => void;
}

export interface InnerPageBannerProps {
  eyebrow?: string;
  title: string;
  description?: string;
  /** Optional legacy breadcrumb data kept for route callers that pass it; omitted from visual layout to keep banner minimal */
  breadcrumbs?: InnerPageBannerBreadcrumb[];
  headingId?: string;
  headingAs?: 'h1' | 'h2';
  className?: string;
  /** CMS page key: enables owner text/image overrides and page notices for this route. */
  pageKey?: InnerBannerPageKey;
}

/** Shared panoramic background image (2172×724, 3:1) used across all page banners. */
export const UNIFIED_BANNER_IMAGE_SRC = '/assets/aistudio/image_f892dc45.png';

/**
 * Single unified width/height geometry applied to EVERY page banner
 * (InnerPageBanner, BreedersHeroBanner, ListingsHeroBanner) so all banners
 * share identical dimensions on mobile, tablet, laptop, and desktop.
 */
export const UNIFIED_BANNER_HEIGHT_CLASS =
  'h-[clamp(112px,26vw,320px)] sm:h-[220px] lg:h-[300px] xl:h-[320px]';

/** Seamless background fill matched directly to the top/mid/bottom pixels of image_f892dc45.png. */
export const UNIFIED_BANNER_LIGHT_BG =
  'linear-gradient(180deg, #f9eadf 0%, #fdede0 52%, #f4dcbe 100%)';

/** Shared refined Arabic typography tokens applied consistently across all internal page banners. */
export const BANNER_EYEBROW_CLASS =
  'm-0 text-[clamp(6.75px,1.26cqi,17px)] font-semibold leading-[1.28] tracking-normal text-[#B9904D] dark:text-[#D9B06A]';

export const BANNER_TITLE_CLASS =
  'm-0 font-extrabold text-balance text-[clamp(14.5px,3.05cqi,42px)] leading-[1.24] sm:leading-[1.3] tracking-normal text-[#4E3B29] dark:text-[#F6EFE4]';

export const BANNER_DESCRIPTION_CLASS =
  'm-0 max-w-[530px] text-[clamp(7px,1.35cqi,19px)] font-medium leading-[1.45] sm:leading-[1.62] lg:leading-[1.68] tracking-normal';

const NOTICE_PAGE: Partial<Record<InnerBannerPageKey, string>> = { 'how-it-works': 'how' };

/** Reusable edge-to-edge desert/livestock silhouette layer anchored cleanly clear of text. */
export function UnifiedBannerArtwork({
  mirror = false,
  isEn = false,
}: {
  mirror?: boolean;
  isEn?: boolean;
}) {
  return (
    <div
      dir="ltr"
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 select-none overflow-hidden ${mirror ? '-scale-x-100' : ''}`}
    >
      {/* Seamless sky-to-dune gradient fill matching image_f892dc45.png edge pixels on ultrawide screens */}
      <div
        className="absolute inset-0 dark:hidden"
        style={{ background: UNIFIED_BANNER_LIGHT_BG }}
      />
      <div className="absolute inset-0 hidden bg-[#17110C] dark:block" />

      {/* Natural 3:1 silhouette artwork anchored bottom-left so camel/sheep/goat are never clipped */}
      <img
        src={UNIFIED_BANNER_IMAGE_SRC}
        alt=""
        aria-hidden="true"
        width={2172}
        height={724}
        loading="eager"
        decoding="sync"
        fetchPriority="high"
        referrerPolicy="no-referrer"
        className="absolute bottom-0 left-0 h-full w-auto max-w-none select-none object-contain object-left-bottom [mask-image:linear-gradient(to_right,black_0%,black_78%,transparent_100%)] dark:brightness-[0.34] dark:contrast-[1.18] dark:sepia-[0.28] dark:opacity-90"
      />

      {/* Gentle bottom dune continuity veil across full width (handles >3:1 ultrawide seamlessly) */}
      <div
        className="pointer-events-none absolute inset-x-0 bottom-0 h-[14%] dark:hidden"
        style={{
          background:
            'linear-gradient(to top, rgba(244,220,190,0.45) 0%, rgba(244,220,190,0) 100%)',
        }}
      />

      {/* Subtle text-side contrast tint in dark mode only */}
      <div
        className={`pointer-events-none absolute inset-0 hidden dark:block ${
          isEn && !mirror
            ? 'bg-gradient-to-r from-[#17110C]/85 via-[#17110C]/45 to-transparent'
            : 'bg-gradient-to-l from-[#17110C]/85 via-[#17110C]/45 to-transparent'
        }`}
      />
    </div>
  );
}

function CustomArtwork({ set, dark, position }: { set: ResponsiveImageSet; dark: boolean; position: string }) {
  const { media } = useCms();
  const desktopRef = pickResponsiveRef(set, 'desktop', dark);
  const tabletRef = pickResponsiveRef(set, 'tablet', dark);
  const mobileRef = pickResponsiveRef(set, 'mobile', dark);
  const desktop = resolveImageRef(desktopRef, media);
  if (!desktop) return null;
  const tablet: ResolvedImage | null = tabletRef !== desktopRef ? resolveImageRef(tabletRef, media) : null;
  const mobile: ResolvedImage | null = mobileRef !== tabletRef ? resolveImageRef(mobileRef, media) : null;
  return (
    <picture className="block h-full w-full">
      {mobile && <source media="(max-width: 639px)" srcSet={mobile.srcSet || mobile.src} sizes="100vw" />}
      {tablet && <source media="(max-width: 1023px)" srcSet={tablet.srcSet || tablet.src} sizes="100vw" />}
      {desktop.srcSet && <source srcSet={desktop.srcSet} sizes="100vw" />}
      <img
        src={desktop.src}
        alt=""
        aria-hidden="true"
        width={desktop.width}
        height={desktop.height}
        loading="eager"
        decoding="async"
        className="absolute inset-0 h-full w-full max-w-none select-none object-cover"
        style={{ objectPosition: position }}
      />
    </picture>
  );
}

export function InnerPageBanner({
  eyebrow,
  title,
  description,
  headingId,
  headingAs = 'h1',
  className = '',
  pageKey,
}: InnerPageBannerProps) {
  const { isEn, dir } = useI18n();
  const { docs, text } = useCms();
  const HeadingTag = headingAs;
  const shared = docs.innerBanners.shared;
  const page = pageKey ? docs.innerBanners.pages[pageKey] : undefined;

  const custom = page?.textMode === 'custom';
  const resolvedEyebrow = (custom && text(page.eyebrow)) || eyebrow;
  const resolvedTitle = (custom && text(page.title)) || title;
  const resolvedDescription = (custom && text(page.description)) || description;

  const usePageImages = page?.imageMode === 'custom';
  const images = usePageImages ? page!.images : shared.images;
  const focal = usePageImages ? page!.focal : shared.focal;
  const defaultFocal = focal.x === 0 && focal.y === 100;
  const lightIsDefault = images.desktop === 'asset:inner-light' && !images.tablet && !images.mobile && defaultFocal;
  const darkIsDefault = images.desktopDark === 'asset:inner-dark' && !images.tabletDark && !images.mobileDark && defaultFocal;
  const position = focalToPosition(focal);

  const centered = (page?.textAlignOverride || shared.textAlign) === 'center';
  const mirror = isEn && shared.mirrorInEnglish;
  const titleFont = shared.titleStyle === 'classic' ? 'font-sans' : 'font-display';
  const subtitleColor =
    shared.subtitleStyle === 'ink'
      ? 'text-[#4E3B29] dark:text-[#E9E0D3]'
      : 'text-[#625347] dark:text-[#D5C9BA]';

  return (
    <>
      <section
        dir={dir}
        aria-label={resolvedTitle}
        data-testid="inner-page-banner"
        className={`relative flex w-full items-center overflow-hidden rounded-none border-b border-[#4E3B29]/12 bg-[#fdede0] dark:border-[#C79A54]/22 dark:bg-[#17110C] [container-type:inline-size] ${UNIFIED_BANNER_HEIGHT_CLASS} ${className}`}
      >
        {lightIsDefault && darkIsDefault ? (
          <UnifiedBannerArtwork mirror={mirror} isEn={isEn} />
        ) : (
          <>
            <div
              dir="ltr"
              aria-hidden="true"
              className={`pointer-events-none absolute inset-0 select-none overflow-hidden dark:hidden ${mirror ? '-scale-x-100' : ''}`}
            >
              {lightIsDefault ? (
                <UnifiedBannerArtwork isEn={isEn} />
              ) : (
                <CustomArtwork set={images} dark={false} position={position} />
              )}
            </div>
            <div
              dir="ltr"
              aria-hidden="true"
              className={`pointer-events-none absolute inset-0 hidden select-none overflow-hidden dark:block ${mirror ? '-scale-x-100' : ''}`}
            >
              {darkIsDefault ? (
                <UnifiedBannerArtwork isEn={isEn} />
              ) : (
                <CustomArtwork set={images} dark position={position} />
              )}
            </div>
          </>
        )}

        {shared.overlayOpacity > 0 && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{ backgroundColor: hexToRgba(shared.overlayColor, shared.overlayOpacity / 100) }}
          />
        )}

        {/* Foreground text block: cohesive typography group positioned comfortably above the dunes */}
        <div
          className={`relative z-10 flex w-full items-center px-[clamp(16px,5.6cqi,84px)] py-[clamp(8px,2cqi,24px)]${centered ? ' justify-center' : ''}`}
        >
          <div
            className={`flex flex-col -translate-y-[clamp(13px,3.1vw,20px)] sm:-translate-y-[26px] lg:-translate-y-[36px] xl:-translate-y-[38px] ${
              centered
                ? 'w-[70%] max-w-[550px] items-center text-center'
                : 'w-[60%] sm:w-[56%] lg:w-[52%] xl:max-w-[550px] items-start text-start'
            }`}
          >
            {resolvedEyebrow && (
              <span
                data-preserve-size
                className={`${BANNER_EYEBROW_CLASS} mb-[clamp(2.5px,0.7cqi,10px)]`}
              >
                {resolvedEyebrow}
              </span>
            )}

            <HeadingTag
              id={headingId}
              data-preserve-size
              className={`${titleFont} ${BANNER_TITLE_CLASS}`}
            >
              {resolvedTitle}
            </HeadingTag>

            {resolvedDescription && (
              <p
                data-preserve-size
                className={`${BANNER_DESCRIPTION_CLASS} mt-[clamp(3px,0.9cqi,13px)] line-clamp-3 sm:line-clamp-none ${subtitleColor}`}
              >
                {resolvedDescription}
              </p>
            )}
          </div>
        </div>
      </section>
      {pageKey && <CmsPageNotices page={NOTICE_PAGE[pageKey] || pageKey} />}
    </>
  );
}
