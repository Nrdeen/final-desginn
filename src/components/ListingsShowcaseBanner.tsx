import { Award, BadgeCheck, FileCheck2, PhoneCall, Plus, ShieldCheck } from 'lucide-react';

interface ListingsShowcaseBannerProps {
  onAddListing?: () => void;
  isEn?: boolean;
}

export function ListingsShowcaseBanner({
  onAddListing,
  isEn = false,
}: ListingsShowcaseBannerProps) {
  const trustItems = [
    {
      key: 'wafy',
      label: isEn ? 'Secure Payment with Wafy' : 'دفع آمن مع وفي',
      Icon: ShieldCheck,
    },
    {
      key: 'direct',
      label: isEn ? 'Direct Seller Contact' : 'تواصل مباشر مع البائع',
      Icon: PhoneCall,
    },
    {
      key: 'contracts',
      label: isEn ? 'Verified Contracts' : 'عقود موثقة',
      Icon: FileCheck2,
    },
    {
      key: 'tabby',
      label: isEn ? 'Installments with Tabby' : 'قسط مع تابي',
      Icon: BadgeCheck,
    },
  ];

  return (
    <section
      aria-label={isEn ? 'RIFAD Showcase' : 'بوابة رِفاد للأنعام ومستلزماتها'}
      className="w-full"
    >
      <div className="relative rounded-2xl md:rounded-[28px] [--showcase-surface:#3D2E20] dark:[--showcase-surface:#2A1F15] bg-gradient-to-br from-[#4E3B29] via-[#3D2E20] to-[#2B1F15] dark:from-[#3A2B1D] dark:via-[#2A1F15] dark:to-[#1E160E] border border-[#C79A54]/45 shadow-[0_12px_28px_-14px_rgba(61,46,32,0.34)] md:shadow-[0_22px_52px_-16px_rgba(61,46,32,0.38)] dark:shadow-[0_22px_52px_-16px_rgba(0,0,0,0.62)] overflow-hidden [container-type:inline-size]">
        {/* Top Gold Precision Hairline */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-[2px] z-30 bg-gradient-to-r from-transparent via-[#C79A54]/75 to-transparent"
        />

        {/* Unified Split Showcase — identical 50/50 composition across mobile & desktop */}
        <div className="grid grid-cols-12 items-stretch">
          {/* Visual / Livestock Photo Side */}
          <div className="col-span-6 relative min-h-[clamp(112px,24cqi,272px)] overflow-hidden bg-[#3D2E20]">
            <img
              src="/assets/aistudio/banner_ff14681c.webp"
              alt={isEn ? 'Livestock and pastures in Saudi Arabia' : 'أنعام ومواشي في رِفاد'}
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-cover object-[52%_35%] scale-110"
              loading="eager"
            />
            {/* Warm Heritage Contrast Tint */}
            <div
              aria-hidden="true"
              className="absolute inset-0 z-[5] pointer-events-none bg-[#3D2E20]/15"
            />
            {/* Horizontal Edge Blend into Content Panel */}
            <div
              aria-hidden="true"
              className="absolute inset-0 z-10 pointer-events-none"
              style={{
                background: isEn
                  ? 'linear-gradient(to left, var(--showcase-surface) 0%, color-mix(in srgb, var(--showcase-surface) 36%, transparent) 42%, transparent 74%)'
                  : 'linear-gradient(to right, var(--showcase-surface) 0%, color-mix(in srgb, var(--showcase-surface) 36%, transparent) 42%, transparent 74%)',
              }}
            />
          </div>

          {/* Content & CTA Side */}
          <div className="col-span-6 relative z-20 flex flex-col items-center justify-center text-center px-[clamp(8px,2.2cqi,24px)] py-[clamp(10px,3cqi,36px)]">
            {/* Subtle Radial Golden Warmth */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(199,154,84,0.16),transparent_68%)]"
            />

            <div className="relative z-10 flex flex-col items-center">
              <div className="mb-[clamp(4px,1cqi,12px)] inline-flex items-center gap-[clamp(4px,0.7cqi,8px)] px-[clamp(6px,1.2cqi,14px)] py-[clamp(2px,0.4cqi,4px)] rounded-[clamp(6px,1cqi,12px)] bg-[#C79A54]/15 border border-[#C79A54]/40">
                <Award
                  className="h-[clamp(9px,1.4cqi,15px)] w-[clamp(9px,1.4cqi,15px)] text-[#E4D1AB] shrink-0"
                  aria-hidden="true"
                />
                <span
                  data-preserve-size
                  className="text-[clamp(6.8px,1.1cqi,11px)] font-extrabold tracking-wide text-[#F3E8D3] whitespace-nowrap"
                >
                  {isEn ? 'Trusted Livestock Platform' : 'منصة رِفاد الموثوقة'}
                </span>
              </div>

              <h2
                data-preserve-size
                className="font-display text-[clamp(14px,3.2cqi,36px)] font-black text-white tracking-tight leading-tight mb-[clamp(2px,0.8cqi,10px)] drop-shadow-[0_2px_10px_rgba(0,0,0,0.28)]"
              >
                {isEn ? 'RIFAD' : 'رِفاد'}
              </h2>

              <p
                data-preserve-size
                className="text-[clamp(6.5px,1.3cqi,14px)] font-medium text-[#EFE6D8]/90 max-w-md leading-[1.35] md:leading-relaxed mb-[clamp(6px,1.9cqi,24px)]"
              >
                {isEn
                  ? 'An intermediary platform connecting buyers and sellers for livestock and supplies trading'
                  : 'منصة وسيطة تجمع البائع والمشتري لبيع وشراء الأنعام ومستلزماتها'}
              </p>

              {onAddListing && (
                <button
                  type="button"
                  data-preserve-size
                  onClick={onAddListing}
                  className="rifad-hero-focus inline-flex h-[clamp(22px,4.2cqi,44px)] items-center gap-[clamp(4px,0.9cqi,10px)] px-[clamp(8px,2cqi,24px)] rounded-[clamp(6px,1cqi,12px)] bg-[#C79A54] hover:bg-[#D4AA68] text-[#1A140D] font-extrabold text-[clamp(7px,1.3cqi,14px)] border border-[#F3E8D3]/30 shadow-[0_10px_24px_-8px_rgba(199,154,84,0.65)] hover:shadow-[0_12px_28px_-6px_rgba(199,154,84,0.75)] transition-all cursor-pointer whitespace-nowrap shrink-0"
                >
                  <span className="w-[clamp(14px,2.2cqi,24px)] h-[clamp(14px,2.2cqi,24px)] rounded-full bg-[#2F2418] text-[#F3E8D3] flex items-center justify-center shrink-0">
                    <Plus className="h-[clamp(9px,1.4cqi,15px)] w-[clamp(9px,1.4cqi,15px)]" strokeWidth={2.75} aria-hidden="true" />
                  </span>
                  <span>{isEn ? 'Post Your Listing' : 'أضف إعلانك'}</span>
                </button>
              )}
            </div>
          </div>
        </div>

        {/* 4-Column Trust Footer Bar — identical across ALL viewports */}
        <div className="border-t border-[#C79A54]/25 bg-[#2A1F15]/90 dark:bg-[#1B130C]/90 px-[clamp(6px,1.8cqi,20px)] py-[clamp(6px,1.2cqi,14px)]">
          <div className="grid grid-cols-4 text-center items-center">
            {trustItems.map(({ key, label, Icon }) => (
              <div
                key={key}
                className="flex flex-col items-center justify-center gap-[clamp(2px,0.5cqi,6px)] px-[clamp(2px,0.7cqi,8px)] py-0.5 border-e last:border-e-0 border-[#C79A54]/20"
              >
                <Icon className="h-[clamp(12px,1.9cqi,20px)] w-[clamp(12px,1.9cqi,20px)] text-[#E4D1AB]" aria-hidden="true" />
                <span
                  data-preserve-size
                  className="text-[clamp(6.5px,1.15cqi,12px)] font-bold text-[#F5EFE4] leading-tight"
                >
                  {label}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
