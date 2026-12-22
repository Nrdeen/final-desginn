import {
  BANNER_DESCRIPTION_CLASS,
  BANNER_EYEBROW_CLASS,
  BANNER_TITLE_CLASS,
  UNIFIED_BANNER_HEIGHT_CLASS,
} from './InnerPageBanner';

interface BreedersHeroBannerProps {
  headingId?: string;
  onExploreBreeders?: () => void;
  onOpenPricing?: () => void;
  isEn?: boolean;
}

const BREEDERS_HERO_IMAGE = '/assets/aistudio/image_9ae53425.png';

export function BreedersHeroBanner({
  headingId = 'breeders-directory-heading',
  onExploreBreeders,
  onOpenPricing,
  isEn = false,
}: BreedersHeroBannerProps) {
  const dir = isEn ? 'ltr' : 'rtl';

  const eyebrow = isEn
    ? 'Breeders & Ranches Directory'
    : 'دليل المربين والمراحات';

  const heading = isEn
    ? 'Meet Distinguished Breeders'
    : 'تعرّف على نخبة المربين';

  const description = isEn
    ? 'Discover breeders and ranches across every region of Saudi Arabia, and connect with them directly through RIFAD.'
    : 'اكتشف المربين والمراحات في مختلف مناطق المملكة، وتواصل معهم مباشرة عبر منصة رِفاد.';

  const primaryCtaLabel = isEn ? 'Explore Breeders' : 'استكشف المربين';
  const secondaryCtaLabel = isEn
    ? 'Breeder Plans & Pricing'
    : 'باقات المربين والأسعار';

  const handleExplore = () => {
    if (onExploreBreeders) {
      onExploreBreeders();
      return;
    }
    if (typeof document !== 'undefined') {
      document.getElementById('breeders-directory-controls')?.scrollIntoView({
        behavior: 'smooth',
        block: 'start',
      });
    }
  };

  return (
    <section
      dir={dir}
      aria-labelledby={headingId}
      data-testid="breeders-hero-banner"
      className="relative w-full overflow-hidden rounded-none border-b border-[#4E3B29]/12 bg-[#FAF7F0] dark:border-[#C79A54]/28 dark:bg-[#211912] [container-type:inline-size]"
    >
      {/*
        Restored Breeders special banner (image_9ae53425.png) matched to the exact
        height and edge-to-edge width of InnerPageBanner across all viewports.
      */}
      <div className={`relative flex w-full flex-col justify-center ${UNIFIED_BANNER_HEIGHT_CLASS}`}>
        {/* Natural-ratio left-anchored photograph */}
        <div
          dir="ltr"
          aria-hidden="true"
          className={`pointer-events-none absolute inset-0 overflow-hidden ${
            isEn ? 'max-lg:-scale-x-100' : ''
          }`}
        >
          <div className="absolute inset-y-0 left-0 h-full aspect-[3/1]">
            <img
              src={BREEDERS_HERO_IMAGE}
              alt=""
              width={2172}
              height={724}
              loading="eager"
              decoding="sync"
              fetchPriority="high"
              referrerPolicy="no-referrer"
              className="h-full w-full select-none object-cover object-left dark:brightness-[0.88] dark:contrast-[1.03]"
            />

            {/* Subtle edge seam blend only (leaves breeder, goat, and ram sharp) */}
            <div
              className="absolute inset-0 dark:hidden"
              style={{
                background:
                  'linear-gradient(to right, rgba(250,247,240,0) 40%, rgba(250,247,240,0.48) 52%, rgba(250,247,240,0.92) 68%, rgba(250,247,240,1) 82%)',
              }}
            />
            <div
              className="absolute inset-0 hidden dark:block"
              style={{
                background:
                  'linear-gradient(to right, rgba(33,25,18,0) 40%, rgba(33,25,18,0.52) 52%, rgba(33,25,18,0.92) 68%, rgba(33,25,18,1) 82%)',
              }}
            />
          </div>
        </div>

        {/* Right-side clean cream backing tint to guarantee crisp text contrast away from the photo */}
        <div
          dir="ltr"
          aria-hidden="true"
          className={`pointer-events-none absolute inset-y-0 block w-[58%] lg:right-0 lg:left-auto lg:w-[48%] ${
            isEn
              ? 'left-0 bg-gradient-to-r from-[#FAF7F0] via-[#FAF7F0]/94 to-transparent dark:from-[#211912] dark:via-[#211912]/94 lg:bg-gradient-to-l'
              : 'right-0 bg-gradient-to-l from-[#FAF7F0] via-[#FAF7F0]/94 to-transparent dark:from-[#211912] dark:via-[#211912]/94'
          }`}
        />

        {/* Foreground HTML Content — strictly confined to the open cream side */}
        <div
          dir="ltr"
          className={`relative z-10 flex w-full px-[clamp(10px,3.6cqi,56px)] lg:justify-end lg:px-10 xl:px-14 ${
            isEn ? 'justify-start' : 'justify-end'
          }`}
        >
          <div
            dir={dir}
            className="flex w-[55%] sm:w-[54%] flex-col items-start lg:w-[47%] xl:w-[44%] text-start"
          >
            {/* Introductory label */}
            <span
              data-preserve-size
              className={`${BANNER_EYEBROW_CLASS} mb-[clamp(2.5px,0.7cqi,10px)]`}
            >
              {eyebrow}
            </span>

            {/* Main heading */}
            <h1
              id={headingId}
              data-preserve-size
              className={`font-display ${BANNER_TITLE_CLASS}`}
            >
              {heading}
            </h1>

            {/* Description */}
            <p
              data-preserve-size
              className={`${BANNER_DESCRIPTION_CLASS} mt-[clamp(2px,0.72cqi,10px)] line-clamp-2 sm:line-clamp-none text-[#625347] dark:text-[#D5C9BA]`}
            >
              {description}
            </p>

            {/* Primary & Secondary Action Buttons */}
            <div className="mt-[clamp(5px,1.5cqi,18px)] flex flex-nowrap items-center gap-[clamp(4px,1.05cqi,12px)] lg:flex-wrap lg:gap-3">
              <button
                type="button"
                data-preserve-size
                onClick={handleExplore}
                className="rifad-hero-focus inline-flex h-[clamp(19px,4.8cqi,42px)] shrink-0 cursor-pointer items-center justify-center whitespace-nowrap rounded-[clamp(4px,0.9cqi,12px)] bg-[#4E3B29] px-[clamp(6px,1.7cqi,20px)] text-[clamp(6.5px,1.7cqi,14px)] font-bold leading-none text-[#FFFFFF] transition-colors duration-150 hover:bg-[#3B2C1E] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C79A54] dark:bg-[#C79A54] dark:text-[#211912] dark:hover:bg-[#D4AA68]"
              >
                {primaryCtaLabel}
              </button>

              {onOpenPricing && (
                <button
                  type="button"
                  data-preserve-size
                  onClick={onOpenPricing}
                  className="rifad-hero-focus inline-flex h-[clamp(19px,4.8cqi,42px)] shrink-0 cursor-pointer items-center justify-center whitespace-nowrap rounded-[clamp(4px,0.9cqi,12px)] border border-[#4E3B29]/25 bg-[#FFFFFF]/92 px-[clamp(6px,1.7cqi,20px)] text-[clamp(6.5px,1.7cqi,14px)] font-bold leading-none text-[#4E3B29] backdrop-blur-xs transition-colors duration-150 hover:border-[#C79A54] hover:bg-[#FAF7F0] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C79A54] dark:border-[#C79A54]/50 dark:bg-[#2E2319]/90 dark:text-[#FFFFFF] dark:hover:border-[#C79A54] dark:hover:bg-[#3A2C20]"
                >
                  {secondaryCtaLabel}
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
