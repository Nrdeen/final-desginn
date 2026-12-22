import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Check, ChevronDown, Phone, Search, X } from 'lucide-react';
import { useI18n } from '../lib/i18n';
import {
  DEFAULT_PHONE_COUNTRY,
  filterPhoneCountries,
  listPhoneCountries,
  normalizePhoneToE164,
  type CountryCode,
} from '../lib/phone-e164';
import { sortPhoneCountriesWithGulfPin } from '../lib/phone-country-order';
import { PhoneCountryFlagSvg } from './PhoneCountryFlagSvg';

interface IntlPhoneFieldProps {
  id?: string;
  value: string;
  onChange: (nationalInput: string) => void;
  country: CountryCode;
  onCountryChange: (code: CountryCode) => void;
  onE164Change?: (e164: string | null) => void;
  required?: boolean;
  disabled?: boolean;
  autoComplete?: string;
  inputClassName?: string;
  describedBy?: string;
  ariaLabel?: string;
}

function CountryPickerList({
  listId,
  search,
  setSearch,
  filtered,
  country,
  activeIndex,
  setActiveIndex,
  autoFocusSearch,
  isEn,
  onPick,
}: {
  listId: string;
  search: string;
  setSearch: (v: string) => void;
  filtered: ReturnType<typeof listPhoneCountries>;
  country: CountryCode;
  activeIndex: number;
  setActiveIndex: (idx: number) => void;
  autoFocusSearch: boolean;
  isEn: boolean;
  onPick: (code: CountryCode) => void;
}) {
  const searchInputRef = useRef<HTMLInputElement>(null);
  const optionRefs = useRef<Array<HTMLButtonElement | null>>([]);

  useEffect(() => {
    if (!autoFocusSearch) return;
    const raf = requestAnimationFrame(() => {
      searchInputRef.current?.focus();
    });
    return () => cancelAnimationFrame(raf);
  }, [autoFocusSearch]);

  useEffect(() => {
    if (activeIndex < 0 || activeIndex >= filtered.length) return;
    optionRefs.current[activeIndex]?.scrollIntoView({ block: 'nearest' });
  }, [activeIndex, filtered.length]);

  const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!filtered.length) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex(activeIndex < filtered.length - 1 ? activeIndex + 1 : 0);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex(activeIndex > 0 ? activeIndex - 1 : filtered.length - 1);
    } else if (e.key === 'Enter' && activeIndex >= 0 && filtered[activeIndex]) {
      e.preventDefault();
      onPick(filtered[activeIndex].code);
    }
  };

  return (
    <>
      <div className="p-2 border-b border-[#EDE4D6] dark:border-[#3A2D20] shrink-0">
        <div className="relative">
          <Search
            size={14}
            className="absolute start-2.5 sm:start-3 top-1/2 -translate-y-1/2 text-[var(--color-muted)] pointer-events-none"
            aria-hidden="true"
          />
          <input
            ref={searchInputRef}
            type="search"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setActiveIndex(0);
            }}
            onKeyDown={handleSearchKeyDown}
            placeholder={
              isEn ? 'Search country or code' : 'ابحث باسم الدولة أو الرمز'
            }
            aria-label={isEn ? 'Search countries' : 'بحث في قائمة الدول'}
            aria-controls={listId}
            aria-activedescendant={
              activeIndex >= 0 && filtered[activeIndex]
                ? `${listId}-opt-${filtered[activeIndex].code}`
                : undefined
            }
            className="w-full h-8 sm:h-9 ps-8 sm:ps-9 pe-7 sm:pe-8 text-[11.5px] sm:text-[13px] rounded-lg border border-[#E5DDD0] dark:border-[#423222] bg-[#FAF8F4] dark:bg-[#1E1711] text-[var(--color-ink)] placeholder:text-[var(--color-muted)]/75 focus:outline-none focus:border-[#C79A54] focus:bg-white dark:focus:bg-[#231B14] transition-colors"
            autoComplete="off"
          />
          {search && (
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setActiveIndex(0);
                searchInputRef.current?.focus();
              }}
              aria-label={isEn ? 'Clear search' : 'مسح البحث'}
              className="absolute end-1 top-1/2 -translate-y-1/2 h-6 w-6 sm:h-7 sm:w-7 rounded-md flex items-center justify-center text-[var(--color-muted)] hover:text-[var(--color-ink)] hover:bg-[var(--color-surface-warm)] cursor-pointer transition-colors"
            >
              <X size={12} aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      <ul
        id={listId}
        role="listbox"
        className="rifad-phone-country-list overflow-y-auto overscroll-contain flex-1 p-1 sm:p-1.5 min-h-0 space-y-0.5"
      >
        {filtered.length === 0 ? (
          <li className="px-3 py-5 text-center text-[11px] sm:text-xs font-medium text-[var(--color-muted)]">
            {isEn ? 'No matching countries found' : 'لا توجد دولة مطابقة للبحث'}
          </li>
        ) : (
          filtered.map((c, idx) => {
            const isSelected = c.code === country;
            const isHighlighted = idx === activeIndex;
            return (
              <li key={c.code}>
                <button
                  ref={(el) => {
                    optionRefs.current[idx] = el;
                  }}
                  id={`${listId}-opt-${c.code}`}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  onMouseEnter={() => setActiveIndex(idx)}
                  className={`w-full flex items-center gap-2 sm:gap-2.5 px-2.5 sm:px-3 py-1.5 sm:py-2 min-h-[34px] sm:min-h-[38px] rounded-lg text-start text-[11.5px] sm:text-[13px] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#C79A54] ${
                    isSelected
                      ? 'bg-[#F6EEDC] dark:bg-[#382B1E] text-[#4E3B29] dark:text-[#F6EFE4] font-bold'
                      : isHighlighted
                        ? 'bg-[#FAF6EE] dark:bg-[#2F2418] text-[var(--color-ink)]'
                        : 'text-[var(--color-ink)] hover:bg-[#FAF6EE] dark:hover:bg-[#2F2418]'
                  }`}
                  onClick={() => onPick(c.code)}
                >
                  <PhoneCountryFlagSvg code={c.code} />
                  <span className="flex-1 truncate">{c.name}</span>
                  <span
                    dir="ltr"
                    className={`tabular-nums text-[10.5px] sm:text-xs shrink-0 ${
                      isSelected
                        ? 'text-[#7A582B] dark:text-[#E6C891] font-bold'
                        : 'text-[var(--color-muted)] font-semibold'
                    }`}
                  >
                    {c.dial}
                  </span>
                  {isSelected ? (
                    <Check
                      size={13}
                      strokeWidth={2.5}
                      className="text-[#C79A54] shrink-0"
                      aria-hidden="true"
                    />
                  ) : (
                    <span className="w-[13px] shrink-0" aria-hidden="true" />
                  )}
                </button>
              </li>
            );
          })
        )}
      </ul>
    </>
  );
}

export function IntlPhoneField({
  id,
  value,
  onChange,
  country,
  onCountryChange,
  onE164Change,
  required,
  disabled,
  autoComplete = 'tel',
  inputClassName = '',
  describedBy,
  ariaLabel,
}: IntlPhoneFieldProps) {
  const { lang, isEn } = useI18n();
  const uiIsEn =
    isEn ||
    (typeof document !== 'undefined' && document.documentElement.lang?.toLowerCase().startsWith('en'));
  const listId = useId();
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const wrapRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  const countries = useMemo(
    () => sortPhoneCountriesWithGulfPin(listPhoneCountries(lang === 'en' ? 'en' : 'ar')),
    [lang],
  );
  const filtered = useMemo(() => filterPhoneCountries(countries, search), [countries, search]);
  const selected =
    countries.find((c) => c.code === country) ??
    countries.find((c) => c.code === DEFAULT_PHONE_COUNTRY)!;

  const e164 = useMemo(() => normalizePhoneToE164(value, country), [value, country]);

  useEffect(() => {
    onE164Change?.(e164);
  }, [e164, onE164Change]);

  useEffect(() => {
    if (!open) return;
    const idx = filtered.findIndex((c) => c.code === country);
    setActiveIndex(idx >= 0 ? idx : 0);
  }, [open, country, filtered]);

  useEffect(() => {
    if (!open) return;
    const onDoc = (e: PointerEvent) => {
      if (!wrapRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', onDoc);
    return () => document.removeEventListener('pointerdown', onDoc);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open]);

  const pickCountry = (code: CountryCode) => {
    onCountryChange(code);
    setOpen(false);
    setSearch('');
    triggerRef.current?.focus();
  };

  const dialLabel = selected.dial;

  const shouldAutoFocusSearch =
    typeof window !== 'undefined' && window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  const picker = open ? (
    <div
      dir={uiIsEn ? 'ltr' : 'rtl'}
      className="flex absolute z-[80] top-full mt-1.5 start-0 w-full sm:w-[min(20.5rem,100%)] max-h-[min(17.5rem,48dvh)] flex-col overflow-hidden bg-[#FFFEFC] dark:bg-[#241C14] border border-[#E2D6C5] dark:border-[#423222] rounded-xl sm:rounded-2xl shadow-[0_12px_32px_-8px_rgba(78,59,41,0.18),0_2px_8px_rgba(78,59,41,0.06)] dark:shadow-[0_16px_38px_-10px_rgba(0,0,0,0.55)]"
    >
      <CountryPickerList
        listId={listId}
        search={search}
        setSearch={setSearch}
        filtered={filtered}
        country={country}
        activeIndex={activeIndex}
        setActiveIndex={setActiveIndex}
        autoFocusSearch={shouldAutoFocusSearch}
        isEn={uiIsEn}
        onPick={pickCountry}
      />
    </div>
  ) : null;

  return (
    <div
      ref={wrapRef}
      dir={uiIsEn ? 'ltr' : 'rtl'}
      className="rifad-intl-phone relative flex h-9 sm:h-12 rounded-lg sm:rounded-xl border border-[var(--color-border)] bg-white dark:bg-[#1E1711] focus-within:border-[#C79A54] focus-within:ring-2 focus-within:ring-[#C79A54]/20 transition-colors"
      data-testid="intl-phone-field"
    >
      <button
        ref={triggerRef}
        type="button"
        disabled={disabled}
        aria-expanded={open}
        aria-haspopup="listbox"
        aria-controls={open ? listId : undefined}
        aria-label={
          uiIsEn
            ? `Country ${selected.name} ${dialLabel}`
            : `الدولة ${selected.name} ${dialLabel}`
        }
        onClick={() => setOpen((v) => !v)}
        className="flex items-center shrink-0 px-2 sm:px-3 border-e border-[var(--color-border)] h-full rounded-s-lg sm:rounded-s-xl text-[10px] sm:text-xs font-bold text-[var(--color-ink)] hover:bg-[#FAF8F4] dark:hover:bg-[#2B2118] cursor-pointer disabled:opacity-60 transition-colors focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#C79A54]"
      >
        <span dir="ltr" className="flex items-center gap-1 sm:gap-2">
          <PhoneCountryFlagSvg code={selected.code} />
          <span className="font-mono text-[9.5px] sm:text-xs text-[var(--color-ink)]" aria-hidden="true">
            {selected.code}
          </span>
          <span className="tabular-nums text-[var(--color-ink)] font-semibold text-[10.5px] sm:text-[13px]">
            {dialLabel}
          </span>
          <ChevronDown
            size={12}
            className={`text-[var(--color-muted)] transition-transform duration-150 sm:w-[14px] sm:h-[14px] ${open ? 'rotate-180' : ''}`}
            aria-hidden="true"
          />
        </span>
      </button>

      <div dir={uiIsEn ? 'ltr' : 'rtl'} className="flex flex-1 min-w-0 items-center gap-1.5 sm:gap-2.5 px-2 sm:px-3">
        <Phone
          size={12}
          className="shrink-0 text-[var(--color-muted)] pointer-events-none sm:w-[15px] sm:h-[15px]"
          aria-hidden="true"
        />
        <input
          id={id}
          type="tel"
          inputMode="tel"
          dir="ltr"
          autoComplete={autoComplete}
          required={required}
          disabled={disabled}
          aria-label={ariaLabel}
          aria-describedby={describedBy}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={country === 'SA' ? '5XXXXXXXX' : uiIsEn ? 'Mobile number' : 'رقم الجوال'}
          className={`flex-1 min-w-0 h-full bg-transparent text-[11.5px] sm:text-sm text-[var(--color-ink)] ${uiIsEn ? 'text-left' : 'text-right placeholder:text-right'} placeholder:text-[var(--color-muted)]/70 focus:outline-none tabular-nums ${inputClassName}`}
        />
      </div>

      {picker}
    </div>
  );
}