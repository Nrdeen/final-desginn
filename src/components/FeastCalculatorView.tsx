import { StyledSelect } from './StyledSelect';
import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Calculator,
  CheckCircle2,
  Minus,
  Plus,
  RotateCcw,
  Users,
} from 'lucide-react';
import {
  calculateFeastEstimate,
  FEAST_ANIMAL_SPECS,
  FEAST_OCCASION_PORTIONS,
  FEAST_PORTION_OPTIONS,
  type FeastAnimal,
  type FeastOccasion,
} from '../lib/marketplace-tools';
import { formatPriceSar } from '../lib/format';
import type { DirectoryFilters } from '../lib/listing-search';
import type { PageView } from '../lib/router';
import { DynamicHeroBanner } from './DynamicHeroBanner';

interface FeastCalculatorViewProps {
  onNavigate: (page: PageView, opts?: { listingFilters?: Partial<DirectoryFilters> }) => void;
}

export function FeastCalculatorView({ onNavigate }: FeastCalculatorViewProps) {
  const [guests, setGuests] = useState<number>(40);
  const [occasion, setOccasion] = useState<FeastOccasion>('wedding');
  const [portionGrams, setPortionGrams] = useState<number>(550);
  const [animalType, setAnimalType] = useState<FeastAnimal>('sheep');
  const [weightKg, setWeightKg] = useState<number>(FEAST_ANIMAL_SPECS.sheep.defaultWeightKg);
  const [headPriceSar, setHeadPriceSar] = useState<number>(
    FEAST_ANIMAL_SPECS.sheep.defaultPriceSar
  );
  const [includeSpare, setIncludeSpare] = useState<boolean>(true);

  const animalSpec = FEAST_ANIMAL_SPECS[animalType];

  const handleOccasionChange = (nextOccasion: FeastOccasion) => {
    setOccasion(nextOccasion);
    const preset = FEAST_OCCASION_PORTIONS.find((o) => o.id === nextOccasion);
    if (preset) setPortionGrams(preset.defaultPortionGrams);
  };

  const handleAnimalChange = (nextAnimal: FeastAnimal) => {
    setAnimalType(nextAnimal);
    const spec = FEAST_ANIMAL_SPECS[nextAnimal];
    setWeightKg(spec.defaultWeightKg);
    setHeadPriceSar(spec.defaultPriceSar);
  };

  const handleReset = () => {
    setGuests(40);
    setOccasion('wedding');
    setPortionGrams(550);
    setAnimalType('sheep');
    setWeightKg(FEAST_ANIMAL_SPECS.sheep.defaultWeightKg);
    setHeadPriceSar(FEAST_ANIMAL_SPECS.sheep.defaultPriceSar);
    setIncludeSpare(true);
  };

  const result = useMemo(
    () =>
      calculateFeastEstimate({
        guests,
        occasion,
        portionGrams,
        animalType,
        weightKg,
        headPriceSar,
        includeSpare,
      }),
    [guests, occasion, portionGrams, animalType, weightKg, headPriceSar, includeSpare]
  );

  return (
    <section className="bg-[var(--color-canvas)] transition-colors">
      <DynamicHeroBanner
        pageKey="feast"
        breadcrumbs={[
          { label: 'الرئيسية', onClick: () => onNavigate('home') },
          { label: 'أدواتنا', onClick: () => onNavigate('services') },
          { label: 'حاسبة الولائم والمناسبات' },
        ]}
        contextLabel={`${guests.toLocaleString('en-US')} ضيف · ${animalSpec.label}`}
        stats={[
          {
            label: 'العدد المقترح',
            value: `${result.totalHeads} ${result.totalHeads === 1 ? 'رأس' : 'رؤوس'}`,
            accent: true,
          },
          {
            label: 'اللحم الصافي',
            value: `${result.meatKg.toFixed(1)} كجم`,
          },
          {
            label: 'كمية الأرز التقديرية',
            value: `${result.riceKg} كجم`,
          },
          {
            label: 'الميزانية التقديرية',
            value: formatPriceSar(result.totalCostSar),
            accent: true,
          },
        ]}
        actions={
          <>
            <button
              type="button"
              data-preserve-size
              onClick={() => onNavigate('listings', { listingFilters: { subCategoryId: 'sub_slaughter' } })}
              className="min-h-[28px] sm:min-h-[38px] px-2.5 sm:px-4 py-1 sm:py-2 rounded-lg sm:rounded-xl bg-[var(--color-green)] hover:bg-[var(--color-green-hover)] text-white text-[9.5px] sm:text-[13px] font-extrabold inline-flex items-center gap-1 sm:gap-2 cursor-pointer whitespace-nowrap shadow-xs transition-colors"
            >
              <span>تصفح إعلانات الذبائح</span>
              <ArrowLeft size={12} className="sm:w-[14px] sm:h-[14px] shrink-0" aria-hidden="true" />
            </button>
            <button
              type="button"
              data-preserve-size
              onClick={handleReset}
              className="min-h-[28px] sm:min-h-[38px] px-2.5 sm:px-3.5 py-1 sm:py-2 rounded-lg sm:rounded-xl bg-[var(--color-surface)] hover:bg-[var(--color-surface-warm)] border border-[var(--color-border)]/55 text-[9.5px] sm:text-[13px] font-bold text-[var(--color-ink)] hover:text-[var(--color-green-ink)] inline-flex items-center gap-1 sm:gap-1.5 cursor-pointer whitespace-nowrap shadow-xs transition-colors"
            >
              <RotateCcw size={11} className="text-[var(--color-gold-hover)] dark:text-[var(--color-gold)] sm:w-[13px] sm:h-[13px] shrink-0" aria-hidden="true" />
              <span>إعادة التعيين</span>
            </button>
          </>
        }
        interactiveDock={
          <div className="flex items-center justify-between gap-1.5 sm:gap-3 text-[9px] sm:text-xs">
            <div className="flex items-center gap-1 sm:gap-2">
              <button
                type="button"
                data-preserve-size
                onClick={() => handleAnimalChange('sheep')}
                className={`min-h-[26px] sm:min-h-[32px] px-2 sm:px-3 py-1 rounded-md sm:rounded-lg border text-[9px] sm:text-xs font-bold cursor-pointer transition-colors whitespace-nowrap ${
                  animalType === 'sheep'
                    ? 'bg-[var(--color-green)] text-white border-[var(--color-green)]'
                    : 'bg-[var(--color-surface)] border-[var(--color-border)] text-[var(--color-ink)] hover:border-[var(--color-green)]/40'
                }`}
              >
                أغنام (خروف)
              </button>
              <button
                type="button"
                data-preserve-size
                onClick={() => handleAnimalChange('goat')}
                className={`min-h-[26px] sm:min-h-[32px] px-2 sm:px-3 py-1 rounded-md sm:rounded-lg border text-[9px] sm:text-xs font-bold cursor-pointer transition-colors whitespace-nowrap ${
                  animalType === 'goat'
                    ? 'bg-[var(--color-green)] text-white border-[var(--color-green)]'
                    : 'bg-[var(--color-surface)] border-[var(--color-border)] text-[var(--color-ink)] hover:border-[var(--color-green)]/40'
                }`}
              >
                ماعز (تيس)
              </button>
            </div>
            <button
              type="button"
              data-preserve-size
              onClick={() => setIncludeSpare((v) => !v)}
              className={`min-h-[26px] sm:min-h-[32px] px-2 sm:px-3 py-1 rounded-md sm:rounded-lg border text-[9px] sm:text-xs font-bold cursor-pointer transition-colors whitespace-nowrap ${
                includeSpare
                  ? 'bg-[var(--color-green)]/12 border-[var(--color-green)]/45 text-[var(--color-green-ink)] dark:text-[#C79A54]'
                  : 'bg-[var(--color-surface)] border-[var(--color-border)] text-[var(--color-muted)] hover:border-[var(--color-green)]/40'
              }`}
            >
              {includeSpare ? '✓ رأس احتياط' : '+ رأس احتياط'}
            </button>
          </div>
        }
      />

      <div className="max-w-7xl mx-auto px-2 sm:px-6 lg:px-8 py-3 sm:py-8 lg:py-10">
        <div className="grid grid-cols-12 gap-2 sm:gap-5 lg:gap-6 items-start">
          {/* Controls Card */}
          <div className="col-span-7 min-w-0 bg-[var(--color-surface)] rounded-xl sm:rounded-2xl border border-[var(--color-border)] p-2.5 sm:p-5 lg:p-6 space-y-2.5 sm:space-y-4 lg:space-y-5 shadow-xs">
            {/* Guests Count + Stepper */}
            <div>
              <div className="flex items-center justify-between gap-1 mb-1 sm:mb-2">
                <label
                  htmlFor="feast-guests"
                  className="text-[9px] sm:text-[13px] font-bold text-[var(--color-ink)] inline-flex items-center gap-1 sm:gap-1.5 min-w-0"
                >
                  <Users size={12} className="text-[var(--color-green-ink)] sm:w-4 sm:h-4 shrink-0" aria-hidden="true" />
                  <span className="truncate">عدد الضيوف المتوقع</span>
                </label>
                <span className="text-[7.5px] sm:text-xs text-[var(--color-muted)] tabular-nums whitespace-nowrap shrink-0">
                  1 – 2,000 ضيف
                </span>
              </div>

              <div className="flex items-center gap-1.5 sm:gap-2">
                <button
                  type="button"
                  data-preserve-size
                  aria-label="إنقاص 5 ضيوف"
                  onClick={() => setGuests((g) => Math.max(1, g - 5))}
                  className="w-7 h-7 sm:w-10 sm:h-10 rounded-lg sm:rounded-xl border border-[var(--color-border)] bg-[var(--color-cream)] hover:bg-[var(--color-cream-hover)] text-[var(--color-ink)] flex items-center justify-center shrink-0 cursor-pointer transition-colors"
                >
                  <Minus size={12} className="sm:w-4 sm:h-4" aria-hidden="true" />
                </button>
                <input
                  id="feast-guests"
                  type="number"
                  min={1}
                  max={2000}
                  value={guests}
                  onChange={(e) => setGuests(Math.min(2000, Math.max(1, Number(e.target.value) || 1)))}
                  className="flex-1 min-w-0 h-7 sm:h-10 rounded-lg sm:rounded-xl border border-[var(--color-border)] bg-[var(--color-canvas)] px-2 sm:px-3.5 text-center font-display text-[12px] sm:text-base font-extrabold text-[var(--color-ink)] tabular-nums focus:outline-none focus:border-[var(--color-green-ink)]"
                />
                <button
                  type="button"
                  data-preserve-size
                  aria-label="زيادة 5 ضيوف"
                  onClick={() => setGuests((g) => Math.min(2000, g + 5))}
                  className="w-7 h-7 sm:w-10 sm:h-10 rounded-lg sm:rounded-xl border border-[var(--color-border)] bg-[var(--color-cream)] hover:bg-[var(--color-cream-hover)] text-[var(--color-ink)] flex items-center justify-center shrink-0 cursor-pointer transition-colors"
                >
                  <Plus size={12} className="sm:w-4 sm:h-4" aria-hidden="true" />
                </button>
              </div>
            </div>

            {/* Occasion & Portion */}
            <div className="grid grid-cols-2 gap-1.5 sm:gap-3.5">
              <div className="min-w-0">
                <label
                  htmlFor="feast-occasion"
                  className="block text-[8.5px] sm:text-xs font-bold text-[var(--color-ink)] mb-1 sm:mb-1.5 truncate"
                >
                  نوع المناسبة
                </label>
                <StyledSelect
                  id="feast-occasion"
                  data-preserve-size
                  value={occasion}
                  onChange={(e) => handleOccasionChange(e.target.value as FeastOccasion)}
                  className="w-full min-w-0 h-7 sm:h-10 rounded-lg sm:rounded-xl border border-[var(--color-border)] bg-[var(--color-canvas)] px-1 sm:px-3 text-[8px] sm:text-[13px] font-medium text-[var(--color-ink)] focus:outline-none focus:border-[var(--color-green-ink)]"
                >
                  {FEAST_OCCASION_PORTIONS.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.label}
                    </option>
                  ))}
                </StyledSelect>
              </div>

              <div className="min-w-0">
                <label
                  htmlFor="feast-portion"
                  className="block text-[8.5px] sm:text-xs font-bold text-[var(--color-ink)] mb-1 sm:mb-1.5 truncate"
                >
                  متوسط حصة الضيف
                </label>
                <StyledSelect
                  id="feast-portion"
                  data-preserve-size
                  value={portionGrams}
                  onChange={(e) => setPortionGrams(Number(e.target.value))}
                  className="w-full min-w-0 h-7 sm:h-10 rounded-lg sm:rounded-xl border border-[var(--color-border)] bg-[var(--color-canvas)] px-1 sm:px-3 text-[8px] sm:text-[13px] font-medium text-[var(--color-ink)] focus:outline-none focus:border-[var(--color-green-ink)]"
                >
                  {FEAST_PORTION_OPTIONS.map((opt) => (
                    <option key={opt.grams} value={opt.grams}>
                      {opt.label}
                    </option>
                  ))}
                </StyledSelect>
              </div>
            </div>

            {/* Animal Type */}
            <div>
              <p className="text-[8.5px] sm:text-xs font-bold text-[var(--color-ink)] mb-1 sm:mb-1.5">
                نوع الذبيحة
              </p>
              <div className="grid grid-cols-2 gap-1.5 sm:gap-3">
                {(['sheep', 'goat'] as const).map((key) => {
                  const active = animalType === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      data-preserve-size
                      onClick={() => handleAnimalChange(key)}
                      className={`min-h-[34px] sm:min-h-[48px] px-2 sm:px-3.5 py-1.5 sm:py-2 rounded-lg sm:rounded-xl border text-right transition-colors cursor-pointer min-w-0 ${
                        active
                          ? 'bg-[var(--color-green)] text-white border-[var(--color-green)]'
                          : 'bg-[var(--color-canvas)] text-[var(--color-ink)] border-[var(--color-border)] hover:border-[var(--color-green)]/40'
                      }`}
                    >
                      <span className="block text-[8.5px] sm:text-[13px] font-bold leading-snug truncate">
                        {key === 'sheep' ? 'أغنام (خروف)' : 'ماعز (تيس)'}
                      </span>
                      <span
                        className={`block text-[7.5px] sm:text-[11px] mt-0.5 leading-tight truncate ${
                          active ? 'text-white/80' : 'text-[var(--color-muted)]'
                        }`}
                      >
                        {key === 'sheep' ? 'نعيمي / حري / نجدي' : 'عارضي / بلدي'}
                      </span>
                    </button>
                  );
                })}
              </div>
              <p className="mt-1 sm:mt-1.5 text-[7.5px] sm:text-[11.5px] text-[var(--color-muted)] leading-snug">
                {animalSpec.recommendedBreedNote}
              </p>
            </div>

            {/* Weight & Head Price */}
            <div className="grid grid-cols-[minmax(0,1.25fr)_minmax(0,0.75fr)] sm:grid-cols-[minmax(0,1.35fr)_minmax(0,0.65fr)] gap-1.5 sm:gap-3.5 items-start">
              <div className="min-w-0">
                <p className="text-[8.5px] sm:text-xs font-bold text-[var(--color-ink)] mb-1 sm:mb-1.5 leading-tight">
                  الوزن الحي التقريبي (كجم)
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-1 sm:gap-1.5">
                  {animalSpec.weightsKg.map((w) => (
                    <button
                      key={w}
                      type="button"
                      data-preserve-size
                      onClick={() => setWeightKg(w)}
                      className={`h-7 sm:h-10 px-1 rounded-md sm:rounded-xl border text-[8.5px] sm:text-xs font-bold tabular-nums whitespace-nowrap transition-colors cursor-pointer flex items-center justify-center ${
                        weightKg === w
                          ? 'bg-[var(--color-green)] text-white border-[var(--color-green)]'
                          : 'bg-[var(--color-canvas)] text-[var(--color-ink)] border-[var(--color-border)] hover:border-[var(--color-green)]/40'
                      }`}
                    >
                      {w} كجم
                    </button>
                  ))}
                </div>
              </div>

              <div className="min-w-0">
                <label
                  htmlFor="feast-price"
                  className="block text-[8.5px] sm:text-xs font-bold text-[var(--color-ink)] mb-1 sm:mb-1.5 leading-tight"
                >
                  متوسط سعر الرأس (ريال)
                </label>
                <input
                  id="feast-price"
                  type="number"
                  min={100}
                  max={50000}
                  step={50}
                  value={headPriceSar}
                  onChange={(e) => setHeadPriceSar(Math.max(100, Number(e.target.value) || 100))}
                  className="w-full min-w-0 h-7 sm:h-10 rounded-md sm:rounded-xl border border-[var(--color-border)] bg-[var(--color-canvas)] px-2 sm:px-3 text-[10px] sm:text-sm font-bold text-[var(--color-ink)] tabular-nums text-center sm:text-start focus:outline-none focus:border-[var(--color-green-ink)]"
                />
              </div>
            </div>

            {/* Spare Head Option */}
            <label className="flex items-start gap-2 sm:gap-2.5 p-2 sm:p-3 rounded-lg sm:rounded-xl bg-[var(--color-cream)]/60 border border-[var(--color-border)] cursor-pointer">
              <input
                type="checkbox"
                checked={includeSpare}
                onChange={(e) => setIncludeSpare(e.target.checked)}
                className="mt-0.5 w-3 h-3 sm:w-4 sm:h-4 accent-[var(--color-green)] rounded cursor-pointer shrink-0"
              />
              <span className="text-[8px] sm:text-[13px] text-[var(--color-ink)] leading-snug sm:leading-relaxed">
                إضافة رأس احتياط لضيافة الطوارئ والزيادة غير المتوقعة (يُضاف تلقائياً عند 10 ضيوف فأكثر)
              </span>
            </label>
          </div>

          {/* Live Result Summary Card */}
          <aside className="col-span-5 min-w-0 bg-[var(--color-surface)] rounded-xl sm:rounded-2xl border border-[var(--color-border)]/75 p-2 sm:p-5 lg:p-6 space-y-2 sm:space-y-4 shadow-sm">
            <div className="flex items-center gap-1.5 sm:gap-2.5 pb-2 sm:pb-3.5 border-b border-[var(--color-border)]">
              <span className="w-6 h-6 sm:w-9 sm:h-9 rounded-md sm:rounded-xl bg-[var(--color-cream)] border border-[var(--color-border)] text-[var(--color-green-ink)] flex items-center justify-center shrink-0">
                <Calculator size={12} className="sm:w-[18px] sm:h-[18px]" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <h2
                  data-preserve-size
                  className="font-display text-[9.5px] sm:text-[16px] font-extrabold text-[var(--color-ink)] leading-tight"
                >
                  النتيجة التقديرية لوليمتك
                </h2>
                <p className="text-[7.5px] sm:text-xs text-[var(--color-muted)] tabular-nums leading-snug mt-0.5 truncate">
                  لـ {result.guests.toLocaleString('en-US')} ضيف · {animalSpec.label}
                </p>
              </div>
            </div>

            <div className="rounded-lg sm:rounded-xl bg-[var(--color-cream)]/75 border border-[var(--color-border)] p-2 sm:p-4 text-center space-y-0.5 sm:space-y-1">
              <p className="text-[8px] sm:text-xs font-bold text-[var(--color-muted)]">
                العدد المقترح للذبائح
              </p>
              <p
                data-testid="feast-total-heads"
                className="font-display text-[15px] sm:text-[30px] font-extrabold text-[var(--color-green-ink)] tabular-nums leading-tight"
              >
                {result.totalHeads} {result.totalHeads === 1 ? 'رأس' : 'رؤوس'}
              </p>
              <p className="text-[7.5px] sm:text-xs text-[var(--color-muted)] tabular-nums">
                الأساسي: {result.baseHeads} · الاحتياط: {result.spareHeads}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-1 sm:gap-2.5">
              <div className="min-w-0 rounded-lg sm:rounded-xl border border-[var(--color-border)] p-1.5 sm:p-3 text-center sm:text-start">
                <p className="text-[7px] sm:text-[11px] text-[var(--color-muted)] leading-tight">
                  اللحم الصافي المطلوب
                </p>
                <p className="mt-0.5 sm:mt-1 font-display text-[9px] sm:text-[15px] font-extrabold text-[var(--color-ink)] tabular-nums leading-tight">
                  {result.meatKg.toFixed(1)} كجم
                </p>
              </div>
              <div className="min-w-0 rounded-lg sm:rounded-xl border border-[var(--color-border)] p-1.5 sm:p-3 text-center sm:text-start">
                <p className="text-[7px] sm:text-[11px] text-[var(--color-muted)] leading-tight">
                  الأرز المقترح
                </p>
                <p className="mt-0.5 sm:mt-1 font-display text-[9px] sm:text-[15px] font-extrabold text-[var(--color-ink)] tabular-nums leading-tight">
                  {result.riceKg} كجم
                </p>
              </div>
              <div className="min-w-0 rounded-lg sm:rounded-xl border border-[var(--color-border)] p-1.5 sm:p-3 text-center sm:text-start">
                <p className="text-[7px] sm:text-[11px] text-[var(--color-muted)] leading-tight">
                  التكلفة التقديرية
                </p>
                <p
                  data-testid="feast-total-cost"
                  className="mt-0.5 sm:mt-1 font-display text-[9px] sm:text-[15px] font-extrabold text-[var(--color-green-ink)] tabular-nums leading-tight"
                >
                  {formatPriceSar(result.totalCostSar)}
                </p>
              </div>
              <div className="min-w-0 rounded-lg sm:rounded-xl border border-[var(--color-border)] p-1.5 sm:p-3 text-center sm:text-start">
                <p className="text-[7px] sm:text-[11px] text-[var(--color-muted)] leading-tight">
                  تكلفة الضيف تقريباً
                </p>
                <p className="mt-0.5 sm:mt-1 font-display text-[9px] sm:text-[15px] font-extrabold text-[var(--color-ink)] tabular-nums leading-tight">
                  {formatPriceSar(result.costPerGuestSar)}
                </p>
              </div>
            </div>

            {result.isLargeFeast && (
              <p className="rounded-lg sm:rounded-xl bg-[var(--color-gold-soft)]/50 border border-[var(--color-border)]/45 p-1.5 sm:p-3 text-[7.5px] sm:text-xs font-semibold text-[var(--color-ink)] leading-snug sm:leading-relaxed">
                تنبيه للمناسبات الكبرى (أكثر من 1,500 ضيف): يُنصح بالتنسيق المسبق مع مراح موثق لتأمين القطيع على دفعات متزامنة.
              </p>
            )}

            <div className="space-y-1.5 sm:space-y-2 pt-0.5 sm:pt-1">
              <button
                type="button"
                data-preserve-size
                onClick={() =>
                  onNavigate('listings', {
                    listingFilters: {
                      categoryId: animalSpec.categoryId,
                      ...(animalType === 'sheep' ? { subCategoryId: 'sub_slaughter' } : {}),
                    },
                  })
                }
                className="w-full h-auto min-h-[28px] sm:min-h-[42px] px-2 sm:px-4 py-1.5 sm:py-2.5 rounded-lg sm:rounded-xl bg-[var(--color-green)] hover:bg-[var(--color-green-hover)] text-white text-[8px] sm:text-[13px] font-bold leading-snug text-center inline-flex items-center justify-center gap-1 sm:gap-2 transition-colors cursor-pointer"
              >
                <span>تصفح الذبائح المناسبة في السوق</span>
                <ArrowLeft size={11} className="sm:w-4 sm:h-4 shrink-0" aria-hidden="true" />
              </button>

              <div className="grid grid-cols-2 gap-1 sm:gap-2">
                <button
                  type="button"
                  data-preserve-size
                  onClick={() => onNavigate('occasions')}
                  className="h-auto min-h-[26px] sm:min-h-[38px] px-1.5 sm:px-2.5 py-1 sm:py-2 rounded-md sm:rounded-xl border border-[var(--color-border)] bg-[var(--color-cream)]/60 hover:bg-[var(--color-cream)] text-[7.5px] sm:text-xs font-bold leading-tight text-center text-[var(--color-ink)] cursor-pointer transition-colors"
                >
                  إعلانات المناسبات
                </button>
                <button
                  type="button"
                  data-preserve-size
                  onClick={() => onNavigate('services')}
                  className="h-auto min-h-[26px] sm:min-h-[38px] px-1.5 sm:px-2.5 py-1 sm:py-2 rounded-md sm:rounded-xl border border-[var(--color-border)] bg-[var(--color-cream)]/60 hover:bg-[var(--color-cream)] text-[7.5px] sm:text-xs font-bold leading-tight text-center text-[var(--color-ink)] cursor-pointer transition-colors"
                >
                  طلب خدمة تجهيز/نقل
                </button>
              </div>
            </div>

            <p className="text-[7px] sm:text-[11px] text-[var(--color-muted)] flex items-start gap-1 sm:gap-1.5 leading-snug sm:leading-relaxed">
              <CheckCircle2 size={10} className="text-[var(--color-green-ink)] shrink-0 mt-0.5 sm:w-3.5 sm:h-3.5" aria-hidden="true" />
              <span>الحساب مبني على نسبة تصافي لحم عظم متوسطها 38% من الوزن الحي، وقد يختلف الصافي قليلاً حسب السلالة والعمر.</span>
            </p>
          </aside>
        </div>
      </div>
    </section>
  );
}
