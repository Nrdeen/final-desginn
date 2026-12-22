import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  MapPin,
  Minus,
  Plus,
  RotateCcw,
  ShieldCheck,
  Truck,
} from 'lucide-react';
import {
  calculateTransportEstimate,
  TRANSPORT_VEHICLE_SPECS,
  type TransportVehicleType,
} from '../lib/marketplace-tools';
import { formatPriceSar } from '../lib/format';
import { useI18n } from '../lib/i18n';
import type { PageView } from '../lib/router';
import { DynamicHeroBanner } from './DynamicHeroBanner';

interface TransportCalculatorViewProps {
  onNavigate: (page: PageView) => void;
}

const SAUDI_ROUTE_PRESETS: Array<{
  id: string;
  labelAr: string;
  labelEn: string;
  km: number;
}> = [
  { id: 'riyadh-qassim', labelAr: 'الرياض ↔ القصيم (بريدة)', labelEn: 'Riyadh ↔ Al-Qassim (Buraidah)', km: 360 },
  { id: 'riyadh-hafr', labelAr: 'الرياض ↔ حفر الباطن', labelEn: 'Riyadh ↔ Hafar Al-Batin', km: 490 },
  { id: 'jeddah-taif', labelAr: 'جدة ↔ الطائف', labelEn: 'Jeddah ↔ Taif', km: 170 },
  { id: 'riyadh-dammam', labelAr: 'الرياض ↔ الدمام (الشرقية)', labelEn: 'Riyadh ↔ Dammam (Eastern)', km: 410 },
  { id: 'makkah-madinah', labelAr: 'مكة المكرمة ↔ المدينة المنورة', labelEn: 'Makkah ↔ Madinah', km: 440 },
  { id: 'hail-riyadh', labelAr: 'حائل ↔ الرياض', labelEn: 'Hail ↔ Riyadh', km: 640 },
];

export function TransportCalculatorView({ onNavigate }: TransportCalculatorViewProps) {
  const { dir, isEn } = useI18n();
  const DirArrow = isEn ? ArrowRight : ArrowLeft;

  const [distanceKm, setDistanceKm] = useState<number>(360);
  const [headCount, setHeadCount] = useState<number>(15);
  const [vehicleType, setVehicleType] = useState<TransportVehicleType>('medium_truck');
  const [includeVetCare, setIncludeVetCare] = useState<boolean>(false);
  const [includeFeedWaterStop, setIncludeFeedWaterStop] = useState<boolean>(true);

  const result = useMemo(
    () =>
      calculateTransportEstimate({
        distanceKm,
        headCount,
        vehicleType,
        includeVetCare,
        includeFeedWaterStop,
      }),
    [distanceKm, headCount, vehicleType, includeVetCare, includeFeedWaterStop]
  );

  const vehicleSpec = TRANSPORT_VEHICLE_SPECS[vehicleType];
  const recommendedSpec = TRANSPORT_VEHICLE_SPECS[result.recommendedVehicle];

  const handleReset = () => {
    setDistanceKm(360);
    setHeadCount(15);
    setVehicleType('medium_truck');
    setIncludeVetCare(false);
    setIncludeFeedWaterStop(true);
  };

  return (
    <section dir={dir} className="bg-[var(--color-canvas)] transition-colors">
      <DynamicHeroBanner
        pageKey="transport"
        breadcrumbs={[
          { label: isEn ? 'Home' : 'الرئيسية', onClick: () => onNavigate('home') },
          { label: isEn ? 'Our Tools' : 'أدواتنا', onClick: () => onNavigate('services') },
          { label: isEn ? 'Transport Estimator' : 'حاسبة تكلفة النقل' },
        ]}
        contextLabel={
          isEn
            ? `${result.distanceKm} km · ${result.headCount} heads`
            : `${result.distanceKm} كم · ${result.headCount} رأس`
        }
        stats={[
          {
            label: isEn ? 'Estimated Total' : 'التكلفة التقديرية',
            value: formatPriceSar(result.totalEstimatedSar),
            accent: true,
          },
          {
            label: isEn ? 'Per Head' : 'التكلفة على الرأس',
            value: formatPriceSar(result.perHeadSar),
          },
          {
            label: isEn ? 'Carrier' : 'الناقلة المختارة',
            value: isEn ? vehicleSpec.labelEn : vehicleSpec.labelAr,
          },
        ]}
        actions={
          <>
            <button
              type="button"
              data-preserve-size
              onClick={() => onNavigate('services')}
              className="min-h-[28px] sm:min-h-[38px] px-2.5 sm:px-4 py-1 sm:py-2 rounded-lg sm:rounded-xl bg-[var(--color-green)] hover:bg-[var(--color-green-hover)] text-white text-[9.5px] sm:text-[13px] font-extrabold inline-flex items-center gap-1 sm:gap-2 cursor-pointer whitespace-nowrap shadow-xs transition-colors"
            >
              <Truck size={12} className="sm:w-[14px] sm:h-[14px] shrink-0" aria-hidden="true" />
              <span>{isEn ? 'Book Transport Service' : 'طلب خدمة نقل مجهزة'}</span>
              <DirArrow size={11} className="sm:w-[13px] sm:h-[13px] shrink-0" aria-hidden="true" />
            </button>
            <button
              type="button"
              data-preserve-size
              onClick={handleReset}
              className="min-h-[28px] sm:min-h-[38px] px-2.5 sm:px-3.5 py-1 sm:py-2 rounded-lg sm:rounded-xl bg-[var(--color-surface)] hover:bg-[var(--color-surface-warm)] border border-[var(--color-border)]/55 text-[9.5px] sm:text-[13px] font-bold text-[var(--color-ink)] hover:text-[var(--color-green-ink)] inline-flex items-center gap-1 sm:gap-1.5 cursor-pointer whitespace-nowrap shadow-xs transition-colors"
            >
              <RotateCcw size={11} className="text-[var(--color-gold-hover)] dark:text-[var(--color-gold)] sm:w-[13px] sm:h-[13px] shrink-0" aria-hidden="true" />
              <span>{isEn ? 'Reset' : 'إعادة التعيين'}</span>
            </button>
          </>
        }
      />

      <div className="max-w-7xl mx-auto px-2 sm:px-6 lg:px-8 py-3 sm:py-8 lg:py-10">
        <div className="grid grid-cols-12 gap-2 sm:gap-5 lg:gap-6 items-start">
          {/* Controls Column */}
          <div className="col-span-7 min-w-0 bg-[var(--color-surface)] rounded-xl sm:rounded-2xl border border-[var(--color-border)] p-2.5 sm:p-5 lg:p-6 space-y-2.5 sm:space-y-4 lg:space-y-5 shadow-xs">
            <div>
              <h2
                data-preserve-size
                className="font-display text-[11px] sm:text-[18px] font-extrabold text-[var(--color-ink)] leading-snug"
              >
                {isEn ? 'Route & Herd Details' : 'تفاصيل المسار والقطيع'}
              </h2>
              <p className="mt-0.5 sm:mt-1 text-[8px] sm:text-[13px] text-[var(--color-muted)] leading-snug">
                {isEn
                  ? 'Select a common Saudi route or enter exact distance and head count.'
                  : 'اختر خط سير شائع بين مدن المملكة أو حدد المسافة وعدد الرؤوس يدوياً.'}
              </p>
            </div>

            {/* Saudi City Presets */}
            <div className="space-y-1 sm:space-y-2">
              <span className="block text-[8.5px] sm:text-xs font-bold text-[var(--color-ink)]">
                {isEn ? 'Common Saudi Livestock Routes' : 'مسارات نقل شائعة في المملكة'}
              </span>
              <div className="grid grid-cols-2 gap-1 sm:gap-2">
                {SAUDI_ROUTE_PRESETS.map((preset) => {
                  const active = distanceKm === preset.km;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      data-preserve-size
                      onClick={() => setDistanceKm(preset.km)}
                      className={`min-h-[30px] sm:min-h-[40px] px-1.5 sm:px-3 py-1 sm:py-2 rounded-lg sm:rounded-xl border text-start text-[7.5px] sm:text-xs font-bold flex flex-col sm:flex-row sm:items-center sm:justify-between items-start gap-0.5 sm:gap-2 transition-colors cursor-pointer min-w-0 leading-tight ${
                        active
                          ? 'bg-[var(--color-green)] text-white border-[var(--color-green)]'
                          : 'bg-[var(--color-canvas)] text-[var(--color-ink)] border-[var(--color-border)] hover:border-[var(--color-green)]/40'
                      }`}
                    >
                      <span className="inline-flex items-start sm:items-center gap-1 min-w-0">
                        <MapPin size={9} className="sm:w-3.5 sm:h-3.5 shrink-0 mt-0.5 sm:mt-0" aria-hidden="true" />
                        <span className="leading-tight">{isEn ? preset.labelEn : preset.labelAr}</span>
                      </span>
                      <span className="tabular-nums text-[7px] sm:text-[11px] shrink-0 opacity-85 whitespace-nowrap ps-3 sm:ps-0">
                        {preset.km} {isEn ? 'km' : 'كم'}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Distance Slider */}
            <div className="space-y-1 sm:space-y-2 pt-2 sm:pt-3 border-t border-[var(--color-border)]">
              <div className="flex flex-wrap items-center justify-between gap-1">
                <label htmlFor="transport-distance" className="text-[8.5px] sm:text-xs font-bold text-[var(--color-ink)]">
                  {isEn ? 'Route Distance (km)' : 'مسافة النقل التقديرية (كم)'}
                </label>
                <span className="font-display text-[10px] sm:text-sm font-extrabold text-[var(--color-green-ink)] tabular-nums whitespace-nowrap">
                  {distanceKm.toLocaleString('en-US')} {isEn ? 'km' : 'كم'}
                </span>
              </div>
              <input
                id="transport-distance"
                type="range"
                min={20}
                max={1600}
                step={10}
                value={distanceKm}
                onChange={(e) => setDistanceKm(Number(e.target.value))}
                className="w-full accent-[var(--color-green)] cursor-pointer"
              />
            </div>

            {/* Head Count Stepper + Slider */}
            <div className="space-y-1 sm:space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-1">
                <label htmlFor="transport-heads" className="text-[8.5px] sm:text-xs font-bold text-[var(--color-ink)]">
                  {isEn ? 'Number of Livestock Heads' : 'عدد الرؤوس المنقولة'}
                </label>
                <div className="inline-flex items-center gap-0.5 sm:gap-1.5">
                  <button
                    type="button"
                    data-preserve-size
                    aria-label={isEn ? 'Decrease heads' : 'إنقاص العدد'}
                    onClick={() => setHeadCount((h) => Math.max(1, h - 1))}
                    className="w-5 h-5 sm:w-7 sm:h-7 rounded-md sm:rounded-lg border border-[var(--color-border)] bg-[var(--color-canvas)] hover:bg-[var(--color-cream)] flex items-center justify-center cursor-pointer"
                  >
                    <Minus size={10} className="sm:w-3.5 sm:h-3.5" aria-hidden="true" />
                  </button>
                  <span className="min-w-[22px] sm:min-w-[38px] text-center font-display text-[10px] sm:text-sm font-extrabold text-[var(--color-green-ink)] tabular-nums">
                    {headCount}
                  </span>
                  <button
                    type="button"
                    data-preserve-size
                    aria-label={isEn ? 'Increase heads' : 'زيادة العدد'}
                    onClick={() => setHeadCount((h) => Math.min(250, h + 1))}
                    className="w-5 h-5 sm:w-7 sm:h-7 rounded-md sm:rounded-lg border border-[var(--color-border)] bg-[var(--color-canvas)] hover:bg-[var(--color-cream)] flex items-center justify-center cursor-pointer"
                  >
                    <Plus size={10} className="sm:w-3.5 sm:h-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
              <input
                id="transport-heads"
                type="range"
                min={1}
                max={200}
                step={1}
                value={headCount}
                onChange={(e) => setHeadCount(Number(e.target.value))}
                className="w-full accent-[var(--color-green)] cursor-pointer"
              />
            </div>

            {/* Carrier Type */}
            <div className="space-y-1 sm:space-y-2">
              <span className="block text-[8.5px] sm:text-xs font-bold text-[var(--color-ink)]">
                {isEn ? 'Livestock Carrier Class' : 'فئة الناقلة المجهزة'}
              </span>
              <div className="grid grid-cols-3 gap-1 sm:gap-2">
                {(Object.keys(TRANSPORT_VEHICLE_SPECS) as TransportVehicleType[]).map((key) => {
                  const spec = TRANSPORT_VEHICLE_SPECS[key];
                  const active = vehicleType === key;
                  const isSuggested = result.recommendedVehicle === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      data-preserve-size
                      onClick={() => setVehicleType(key)}
                      className={`p-1.5 sm:p-3 rounded-lg sm:rounded-xl border text-start transition-colors cursor-pointer space-y-0.5 sm:space-y-1 min-w-0 ${
                        active
                          ? 'bg-[var(--color-green)] text-white border-[var(--color-green)]'
                          : 'bg-[var(--color-canvas)] text-[var(--color-ink)] border-[var(--color-border)] hover:border-[var(--color-green)]/40'
                      }`}
                    >
                      <span className="block text-[7.5px] sm:text-xs font-extrabold leading-tight">
                        {isEn ? spec.labelEn : spec.labelAr}
                      </span>
                      <span
                        className={`block text-[6.5px] sm:text-[10.5px] tabular-nums leading-tight ${
                          active ? 'text-[#E4D1AB]' : 'text-[var(--color-muted)]'
                        }`}
                      >
                        {isSuggested
                          ? isEn
                            ? 'Recommended'
                            : 'موصى بها'
                          : isEn
                          ? `Base ${formatPriceSar(spec.baseDispatchSar)}`
                          : `انطلاق ${formatPriceSar(spec.baseDispatchSar)}`}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Care Options */}
            <div className="pt-2 sm:pt-3 border-t border-[var(--color-border)] space-y-1.5 sm:space-y-2">
              <label className="flex items-start gap-1.5 sm:gap-2.5 p-2 sm:p-3 rounded-lg sm:rounded-xl bg-[var(--color-canvas)] border border-[var(--color-border)] cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeFeedWaterStop}
                  onChange={(e) => setIncludeFeedWaterStop(e.target.checked)}
                  className="mt-0.5 w-3 h-3 sm:w-4 sm:h-4 accent-[var(--color-green)] shrink-0"
                />
                <span className="min-w-0">
                  <span className="block text-[8px] sm:text-xs font-bold text-[var(--color-ink)] leading-snug">
                    {isEn
                      ? 'Scheduled Feed & Water Rest Stop (routes 180+ km)'
                      : 'توقف علف وسقاية أثناء الرحلة (للمسافات 180 كم فأكثر)'}
                  </span>
                  <span className="block text-[7px] sm:text-[11px] text-[var(--color-muted)] leading-snug mt-0.5">
                    {isEn
                      ? 'Helps maintain livestock comfort on long inter-region trips'
                      : 'يحافظ على راحة المواشي وسلامتها في التنقلات الطويلة بين المناطق'}
                  </span>
                </span>
              </label>

              <label className="flex items-start gap-1.5 sm:gap-2.5 p-2 sm:p-3 rounded-lg sm:rounded-xl bg-[var(--color-canvas)] border border-[var(--color-border)] cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeVetCare}
                  onChange={(e) => setIncludeVetCare(e.target.checked)}
                  className="mt-0.5 w-3 h-3 sm:w-4 sm:h-4 accent-[var(--color-green)] shrink-0"
                />
                <span className="min-w-0">
                  <span className="block text-[8px] sm:text-xs font-bold text-[var(--color-ink)] leading-snug">
                    {isEn
                      ? 'Pre-Loading Veterinary Visual Inspection'
                      : 'فحص بيطري ظاهري قبل التحميل'}
                  </span>
                  <span className="block text-[7px] sm:text-[11px] text-[var(--color-muted)] leading-snug mt-0.5">
                    {isEn
                      ? 'Includes basic health check before transport dispatch'
                      : 'تحقق من الحالة الظاهرية قبل تحميل القطيع وانطلاق الناقلة'}
                  </span>
                </span>
              </label>
            </div>
          </div>

          {/* Results Summary Column */}
          <aside className="col-span-5 min-w-0 space-y-2 sm:space-y-4">
            <div className="rounded-xl sm:rounded-2xl bg-[#3D2E20] text-white p-2.5 sm:p-5 lg:p-6 space-y-2 sm:space-y-4 shadow-md">
              <div className="flex items-start justify-between gap-1.5 sm:gap-3 pb-2 sm:pb-3.5 border-b border-white/15">
                <div className="min-w-0">
                  <p className="text-[8px] sm:text-xs font-bold text-[#E4D1AB] leading-tight">
                    {isEn ? 'Estimated Transport Summary' : 'ملخص التكلفة التقديرية'}
                  </p>
                  <p className="mt-0.5 sm:mt-1 font-display text-[14px] sm:text-[26px] font-extrabold tabular-nums leading-tight">
                    {formatPriceSar(result.totalEstimatedSar)}
                  </p>
                </div>
                <span className="w-6 h-6 sm:w-10 sm:h-10 rounded-md sm:rounded-xl bg-white/10 text-[#E4D1AB] flex items-center justify-center shrink-0">
                  <Truck size={12} className="sm:w-5 sm:h-5" aria-hidden="true" />
                </span>
              </div>

              <ul className="space-y-1.5 sm:space-y-2.5 text-[8px] sm:text-[13px] tabular-nums list-none p-0 m-0">
                <li className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-0.5 sm:gap-2">
                  <span className="text-[#E4D1AB]/80 leading-tight">
                    {isEn ? 'Carrier dispatch base' : 'رسوم انطلاق وتجهيز الناقلة'}
                  </span>
                  <span className="font-bold leading-tight sm:text-end whitespace-nowrap">
                    {formatPriceSar(result.baseDispatchSar)}
                  </span>
                </li>
                <li className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-0.5 sm:gap-2">
                  <span className="text-[#E4D1AB]/80 leading-tight">
                    {isEn ? `Distance charge (${result.distanceKm} km)` : `تكلفة المسافة (${result.distanceKm} كم)`}
                  </span>
                  <span className="font-bold leading-tight sm:text-end whitespace-nowrap">
                    {formatPriceSar(result.distanceChargeSar)}
                  </span>
                </li>
                <li className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-0.5 sm:gap-2">
                  <span className="text-[#E4D1AB]/80 leading-tight">
                    {isEn ? 'Vet & rest-stop care add-ons' : 'خدمات الفحص البيطري والرعاية'}
                  </span>
                  <span className="font-bold leading-tight sm:text-end whitespace-nowrap">
                    {formatPriceSar(result.careAddonsSar)}
                  </span>
                </li>
                <li className="pt-1.5 sm:pt-2.5 border-t border-white/15 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-0.5 sm:gap-2">
                  <span className="font-bold text-[#E4D1AB] leading-tight">
                    {isEn ? 'Average Cost Per Head' : 'متوسط التكلفة للرأس الواحد'}
                  </span>
                  <span className="font-display text-[11px] sm:text-base font-extrabold text-[#E4D1AB] leading-tight whitespace-nowrap">
                    {formatPriceSar(result.perHeadSar)}
                  </span>
                </li>
              </ul>

              <div className="rounded-lg sm:rounded-xl bg-white/[0.08] border border-white/15 p-2 sm:p-3 text-[7.5px] sm:text-xs text-[#E4D1AB]/90 space-y-0.5 sm:space-y-1">
                <p className="font-bold text-white inline-flex items-center gap-1 sm:gap-1.5 leading-tight">
                  <ShieldCheck size={10} className="sm:w-[14px] sm:h-[14px] text-[#E4D1AB] shrink-0" aria-hidden="true" />
                  <span>{isEn ? 'Suggested Carrier Size' : 'الناقلة الأنسب لعدد الرؤوس'}</span>
                </p>
                <p className="leading-snug">{isEn ? recommendedSpec.labelEn : recommendedSpec.labelAr}</p>
              </div>

              <button
                type="button"
                data-preserve-size
                onClick={() => onNavigate('services')}
                className="w-full h-auto min-h-[28px] sm:min-h-[42px] px-2 sm:px-4 py-1.5 sm:py-2.5 rounded-lg sm:rounded-xl bg-[#C79A54] hover:bg-[#D4AA68] text-[#1A140D] font-extrabold text-[8px] sm:text-[13px] leading-snug text-center inline-flex items-center justify-center gap-1 sm:gap-2 transition-colors cursor-pointer"
              >
                <span>{isEn ? 'Submit Official Transport Request' : 'أرسل طلب النقل الآن عبر الخدمات'}</span>
                <DirArrow size={11} className="sm:w-[14px] sm:h-[14px] shrink-0" aria-hidden="true" />
              </button>
            </div>

            <div className="rounded-xl sm:rounded-2xl bg-[var(--color-surface)] border border-[var(--color-border)] p-2 sm:p-4 lg:p-5 space-y-1.5 sm:space-y-2 text-[7.5px] sm:text-xs text-[var(--color-muted)]">
              <p className="font-display text-[9px] sm:text-[13px] font-extrabold text-[var(--color-ink)]">
                {isEn ? 'Safe Transport Checklist' : 'نصائح مهمة قبل شحن المواشي'}
              </p>
              {[
                isEn
                  ? 'Confirm truck ventilation and non-slip flooring before loading.'
                  : 'تأكد من توفر التهوية الجيدة وأرضية مانعة للانزلاق داخل الناقلة.',
                isEn
                  ? 'Avoid transporting during midday summer peaks across open highways.'
                  : 'يُفضل النقل في ساعات الصباح الباكر أو المساء خلال أشهر الصيف.',
                isEn
                  ? 'Final pricing may vary slightly by road accessibility and exact loading time.'
                  : 'الأرقام تقديرية؛ يتم تأكيد السعر النهائي مع مزود النقل حسب موقع المراح الفعلي.',
              ].map((tip) => (
                <p key={tip} className="flex items-start gap-1 sm:gap-2 leading-snug sm:leading-relaxed">
                  <CheckCircle2
                    size={10}
                    className="sm:w-[14px] sm:h-[14px] text-[var(--color-green-ink)] shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <span>{tip}</span>
                </p>
              ))}
            </div>
          </aside>
        </div>
      </div>
    </section>
  );
}
