import { MapPin, Sparkles } from 'lucide-react';
import type { ShowcaseItem } from '../lib/cms/types';
import { useCms } from '../lib/cms/context';
import { useI18n } from '../lib/i18n';
import { SafeImage } from './SafeImage';

interface BreedersIllustrativeProfileCardProps {
  item: ShowcaseItem;
}

export function BreedersIllustrativeProfileCard({ item }: BreedersIllustrativeProfileCardProps) {
  const { isEn } = useI18n();
  const { text, image } = useCms();
  const monogram = (text(item.title).trim().charAt(0) || 'م').toUpperCase();
  const img = image(item.image)?.src;

  return (
    <article className="rifad-card-hover group relative bg-white dark:bg-[var(--color-surface)] text-[var(--color-ink)] rounded-[8px] sm:rounded-[12px] border border-[#D8CDBB] dark:border-white/15 shadow-[0_4px_16px_-10px_rgba(61,46,32,0.12)] dark:shadow-[0_6px_20px_-12px_rgba(0,0,0,0.42)] overflow-hidden flex flex-col w-full min-w-0">
      <span
        data-preserve-size
        className="absolute top-1.5 end-1.5 sm:top-2.5 sm:end-2.5 z-10 inline-flex items-center gap-1 rounded-[5px] sm:rounded-[7px] bg-[var(--color-cream)]/95 dark:bg-[var(--color-canvas)]/95 border border-[#D8CDBB] dark:border-white/15 px-1.5 py-[2px] sm:px-2 sm:py-1 text-[6.5px] min-[390px]:text-[7px] sm:text-[10px] font-bold leading-none text-[#7A5A1C] dark:text-[#E6C891] whitespace-nowrap"
      >
        <Sparkles className="w-[8px] h-[8px] sm:w-[11px] sm:h-[11px] shrink-0" aria-hidden="true" />
        <span>{text(item.disclosure)}</span>
      </span>

      {img ? (
        <div className="relative h-[58px] min-[390px]:h-[64px] sm:h-[120px] lg:h-[136px] w-full bg-[var(--color-cream)]">
          <SafeImage src={img} alt="" className="h-full w-full object-cover object-[50%_20%]" />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-transparent"
          />
        </div>
      ) : null}

      <div className="p-[8px] min-[390px]:p-[9px] sm:p-4 flex flex-col gap-[6px] sm:gap-3 flex-1 min-w-0">
        <div className="flex items-start gap-[5px] sm:gap-3 min-w-0">
          <div
            data-preserve-size
            aria-hidden="true"
            className="w-[22px] h-[22px] min-[390px]:w-[24px] min-[390px]:h-[24px] sm:w-[40px] sm:h-[40px] rounded-[6px] sm:rounded-[10px] font-display text-[9px] sm:text-[15px] font-extrabold flex items-center justify-center shrink-0 bg-[#EEE8DC] dark:bg-[var(--color-surface-warm)] text-[#2A1B10] dark:text-[#F4EBDD] border border-[#D8CDBB] dark:border-white/15"
          >
            {monogram}
          </div>
          <div className="min-w-0 flex-1">
            <h3
              data-preserve-size
              className="font-display text-[8px] min-[390px]:text-[8.5px] sm:text-[14px] lg:text-[15px] font-extrabold text-[#1A140D] dark:text-[#F4EBDD] leading-[1.3] line-clamp-2 sm:line-clamp-1"
            >
              {text(item.title)}
            </h3>
            <div
              data-preserve-size
              className="mt-[2px] sm:mt-1 flex flex-wrap items-center gap-[3px] sm:gap-1.5 text-[6.8px] min-[390px]:text-[7.2px] sm:text-[11.5px] text-[#4F4336] dark:text-[#E4D1AB]/80 font-medium leading-tight"
            >
              <MapPin className="w-[8px] h-[8px] sm:w-[12px] sm:h-[12px] text-[#B8893E] dark:text-[#C79A54] shrink-0" aria-hidden="true" />
              <span className="truncate">{text(item.city)}</span>
            </div>
          </div>
        </div>

        <div className="pt-[5px] sm:pt-2.5 border-t border-[#D8CDBB]/70 dark:border-white/10 space-y-[2px] sm:space-y-1.5 min-w-0">
          <p
            data-preserve-size
            className="text-[6.8px] min-[390px]:text-[7.2px] sm:text-[11.5px] lg:text-[12px] font-bold text-[#4E3B29] dark:text-[#C79A54] leading-[1.35] line-clamp-1"
          >
            {isEn ? 'Specialty: ' : 'التخصص: '}
            <span className="text-[#1A140D] dark:text-[#F4EBDD] font-semibold">{text(item.breedLabel)}</span>
          </p>
          <p
            data-preserve-size
            className="text-[6.4px] min-[390px]:text-[6.8px] sm:text-[11.5px] lg:text-[12.5px] text-[#4F4336] dark:text-[#E4D1AB]/80 leading-[1.38] sm:leading-[1.55] line-clamp-2 sm:line-clamp-3"
          >
            {text(item.summary)}
          </p>
        </div>
      </div>
    </article>
  );
}