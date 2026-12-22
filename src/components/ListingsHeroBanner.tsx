import { UNIFIED_BANNER_HEIGHT_CLASS } from './InnerPageBanner';

interface ListingsHeroBannerProps {
  headingId?: string;
  searchQuery?: string;
  onGoHome?: () => void;
  onBrowseListings?: () => void;
  onAddListing?: () => void;
  isEn?: boolean;
}

const LISTINGS_HERO_IMAGE = '/assets/aistudio/image_bc166baf.png';

export function ListingsHeroBanner({
  headingId = 'directory-page-heading',
  onBrowseListings,
  onAddListing,
  isEn = false,
}: ListingsHeroBannerProps) {
  const dir = isEn ? 'ltr' : 'rtl';

  const eyebrow = isEn
    ? 'RIFAD Livestock & Halal Platform'
    : 'منصة رِفاد للمواشي والحلال';

  const headlineLine1 = isEn
    ? 'Livestock & Halal Marketplace'
    : 'سوق المواشي والحلال';

  const headlineLine2 = isEn
    ? 'Diverse choices from every region of the Kingdom'
    : 'خيارات متنوعة من جميع مناطق المملكة';

  const description = isEn
    ? 'Discover diverse livestock breeds, browse listings, and connect directly with sellers and breeders across Saudi Arabia.'
    : 'اكتشف مختلف سلالات المواشي، وتصفح الإعلانات، وتواصل مباشرة مع البائعين والمربين في المملكة العربية السعودية.';

  const primaryCtaLabel = isEn ? 'Browse Listings' : 'تصفح الإعلانات';
  const secondaryCtaLabel = isEn ? 'Add Your Listing' : 'أضف إعلانك';

  const handleBrowse = () => {
    if (onBrowseListings) {
      onBrowseListings();
      return;
    }
    if (typeof document !== 'undefined') {
      document.getElementById('directory-results-toolbar')?.scrollIntoView({
        behavior: 'smooth',
        block: 'start',
      });
    }
  };

  return (
    <div className="w-full px-3 pt-2.5 sm:px-6 sm:pt-5 lg:px-8 lg:pt-6">
      <section
        dir={dir}
        aria-labelledby={headingId}
        data-testid="listings-hero-banner"
        className="relative mx-auto w-full max-w-[1440px] overflow-hidden rounded-[16px] sm:rounded-[24px] lg:rounded-[28px] border border-[#4E3B29]/12 bg-[#FAF7F0] dark:border-[#C79A54]/28 dark:bg-[#211912] [container-type:inline-size]"
      >
      {/*
        Restored Listings special panoramic banner (image_bc166baf.png) matched to
        the exact height and edge-to-edge width of InnerPageBanner across all viewports.
        dir="ltr" locks the horned ram on the left and camel on the right in both AR & EN.
      */}
      <div className={`relative flex w-full flex-col items-center justify-center ${UNIFIED_BANNER_HEIGHT_CLASS}`}>
        {/* Background photograph */}
        <div
          dir="ltr"
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[#FAF7F0] dark:bg-[#211912]"
        >
          <div className="relative mx-auto h-full w-full max-w-[1560px]">
            <img
              src={LISTINGS_HERO_IMAGE}
              alt=""
              width={2172}
              height={724}
              loading="eager"
              decoding="sync"
              fetchPriority="high"
              referrerPolicy="no-referrer"
              className="h-full w-full select-none object-cover object-[50%_20%] dark:brightness-[0.82] dark:contrast-[1.04]"
            />
            {/* Ultrawide subtle side blend only (>1560px) */}
            <div className="pointer-events-none hidden 2xl:block">
              <div className="absolute inset-y-0 left-0 w-16 bg-gradient-to-r from-[#FAF7F0] to-transparent dark:from-[#211912]" />
              <div className="absolute inset-y-0 right-0 w-16 bg-gradient-to-l from-[#FAF7F0] to-transparent dark:from-[#211912]" />
            </div>
          </div>

          {/* Light mode: gentle center cream veil strictly inside the gap so ram & camel remain vivid */}
          <div
            className="absolute inset-0 dark:hidden"
            style={{
              background:
                'linear-gradient(to right, rgba(250,247,240,0) 24%, rgba(250,247,240,0.62) 33%, rgba(250,247,240,0.82) 50%, rgba(250,247,240,0.62) 67%, rgba(250,247,240,0) 76%)',
            }}
          />

          {/* Dark mode: centered espresso readability veil keeping both animals clear */}
          <div
            className="absolute inset-0 hidden dark:block"
            style={{
              background:
                'linear-gradient(to right, rgba(33,25,18,0.12) 0%, rgba(33,25,18,0.10) 23%, rgba(33,25,18,0.74) 33%, rgba(33,25,18,0.88) 50%, rgba(33,25,18,0.74) 67%, rgba(33,25,18,0.10) 77%, rgba(33,25,18,0.12) 100%)',
            }}
          />
        </div>

        {/* Centered HTML Content kept strictly inside the center gap across ALL viewports */}
        <div className="relative z-10 mx-auto flex w-[45%] max-w-[440px] flex-col items-center px-[clamp(4px,1cqi,12px)] py-[clamp(4px,1.6cqi,20px)] text-center xl:max-w-[500px] 2xl:max-w-[560px]">
          {/* Introductory label */}
          <span
            data-preserve-size
            className="mb-[clamp(2.5px,0.62cqi,8.5px)] whitespace-nowrap text-[clamp(5.4px,1.12cqi,14.5px)] font-semibold leading-[1.28] tracking-normal text-[#B9904D] dark:text-[#D9B06A]"
          >
            {eyebrow}
          </span>

          {/* Main Headline */}
          <h1
            id={headingId}
            data-preserve-size
            className="font-display text-balance font-extrabold leading-[1.25] lg:leading-[1.3] tracking-normal text-[#4E3B29] dark:text-[#F6EFE4]"
          >
            <span
              data-preserve-size
              className="block text-[clamp(10px,2.7cqi,36px)]"
            >
              {headlineLine1}
            </span>
            <span
              data-preserve-size
              className="mt-[clamp(1px,0.3cqi,4px)] block text-[clamp(6.8px,1.55cqi,19px)] font-semibold text-[#B9904D] dark:text-[#D9B06A]"
            >
              {headlineLine2}
            </span>
          </h1>

          {/* Description */}
          <p
            data-preserve-size
            className="mt-[clamp(2px,0.62cqi,8.5px)] max-w-[500px] text-[clamp(5.6px,1.18cqi,15.5px)] font-medium leading-[1.4] line-clamp-2 sm:line-clamp-none lg:leading-[1.62] text-[#625347] dark:text-[#D5C9BA]"
          >
            {description}
          </p>

          {/* Primary & Secondary Action Buttons */}
          <div className="mt-[clamp(4px,1.2cqi,15px)] flex flex-nowrap items-center justify-center gap-[clamp(4px,0.9cqi,10px)]">
            <button
              type="button"
              data-preserve-size
              onClick={handleBrowse}
              className="rifad-hero-focus inline-flex h-[clamp(17px,4.2cqi,38px)] shrink-0 cursor-pointer items-center justify-center whitespace-nowrap rounded-[clamp(4px,0.85cqi,12px)] bg-[#4E3B29] px-[clamp(6px,1.6cqi,20px)] text-[clamp(6px,1.4cqi,13px)] font-bold leading-none text-[#FFFFFF] transition-colors duration-150 hover:bg-[#3B2C1E] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C79A54] dark:bg-[#C79A54] dark:text-[#211912] dark:hover:bg-[#D4AA68]"
            >
              {primaryCtaLabel}
            </button>

            {onAddListing && (
              <button
                type="button"
                data-preserve-size
                onClick={onAddListing}
                className="rifad-hero-focus inline-flex h-[clamp(17px,4.2cqi,38px)] shrink-0 cursor-pointer items-center justify-center whitespace-nowrap rounded-[clamp(4px,0.85cqi,12px)] border border-[#4E3B29]/25 bg-[#FFFFFF]/92 px-[clamp(6px,1.6cqi,20px)] text-[clamp(6px,1.4cqi,13px)] font-bold leading-none text-[#4E3B29] backdrop-blur-xs transition-colors duration-150 hover:border-[#C79A54] hover:bg-[#FAF7F0] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C79A54] dark:border-[#C79A54]/50 dark:bg-[#2E2319]/90 dark:text-[#FFFFFF] dark:hover:border-[#C79A54] dark:hover:bg-[#3A2C20]"
              >
                {secondaryCtaLabel}
              </button>
            )}
          </div>
        </div>
      </div>
      </section>
    </div>
  );
}
