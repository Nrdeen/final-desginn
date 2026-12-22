import React, { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, ChevronDown } from 'lucide-react';

interface ParsedOption {
  kind: 'option';
  value: string;
  label: React.ReactNode;
  textLabel: string;
  disabled: boolean;
}

interface ParsedGroup {
  kind: 'group';
  label: string;
  options: ParsedOption[];
}

type ParsedEntry = ParsedOption | ParsedGroup;

function extractText(node: React.ReactNode): string {
  if (node == null || typeof node === 'boolean') return '';
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (Array.isArray(node)) return node.map(extractText).join('');
  if (React.isValidElement<{ children?: React.ReactNode }>(node)) {
    return extractText(node.props.children);
  }
  return '';
}

function parseSelectChildren(children: React.ReactNode): {
  entries: ParsedEntry[];
  flatOptions: ParsedOption[];
} {
  const entries: ParsedEntry[] = [];
  const flatOptions: ParsedOption[] = [];

  const visit = (nodes: React.ReactNode, groupBucket?: ParsedOption[]) => {
    React.Children.forEach(nodes, (child) => {
      if (child == null || typeof child === 'boolean') return;
      if (Array.isArray(child)) {
        visit(child, groupBucket);
        return;
      }
      if (!React.isValidElement<Record<string, unknown>>(child)) return;

      if (child.type === React.Fragment) {
        visit(child.props.children as React.ReactNode, groupBucket);
        return;
      }

      if (child.type === 'optgroup') {
        const groupLabel = String(child.props.label ?? '');
        const groupDisabled = Boolean(child.props.disabled);
        const groupOpts: ParsedOption[] = [];
        visit(child.props.children as React.ReactNode, groupOpts);
        if (groupDisabled) {
          for (const opt of groupOpts) opt.disabled = true;
        }
        entries.push({ kind: 'group', label: groupLabel, options: groupOpts });
        return;
      }

      if (child.type === 'option') {
        const labelNode = child.props.children as React.ReactNode;
        const textLabel = extractText(labelNode).trim();
        const rawVal = child.props.value;
        const value = rawVal !== undefined && rawVal !== null ? String(rawVal) : textLabel;
        const opt: ParsedOption = {
          kind: 'option',
          value,
          label: labelNode ?? textLabel,
          textLabel,
          disabled: Boolean(child.props.disabled),
        };
        flatOptions.push(opt);
        if (groupBucket) {
          groupBucket.push(opt);
        } else {
          entries.push(opt);
        }
      }
    });
  };

  visit(children);
  return { entries, flatOptions };
}

export interface StyledSelectProps
  extends Omit<React.SelectHTMLAttributes<HTMLSelectElement>, 'children'> {
  children?: React.ReactNode;
  hideChevron?: boolean;
  menuClassName?: string;
  placeholder?: string;
}

interface MenuCoords {
  top: number;
  left: number;
  width: number;
  maxHeight: number;
  dir: 'rtl' | 'ltr';
  isCompact: boolean;
  fontSize: number;
  menuPad: number;
  menuRadius: number;
  optPadX: number;
  optPadY: number;
  optRadius: number;
  optGap: number;
  checkSize: number;
}

export function StyledSelect({
  children,
  className = '',
  style,
  value,
  defaultValue,
  onChange,
  onBlur,
  onFocus,
  disabled,
  required,
  name,
  id,
  title,
  hideChevron,
  menuClassName = '',
  placeholder,
  'aria-label': ariaLabel,
  'aria-labelledby': ariaLabelledBy,
  'aria-describedby': ariaDescribedBy,
  'aria-invalid': ariaInvalid,
  tabIndex,
  ...rest
}: StyledSelectProps) {
  const autoId = useId();
  const listboxId = `${id ?? autoId}-listbox`;

  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const optionRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const searchBufferRef = useRef<{ text: string; timer: number | null }>({
    text: '',
    timer: null,
  });

  const { entries, flatOptions } = useMemo(() => parseSelectChildren(children), [children]);

  const isControlled = value !== undefined;
  const [internalValue, setInternalValue] = useState<string>(() => {
    if (defaultValue !== undefined && defaultValue !== null) return String(defaultValue);
    return flatOptions[0]?.value ?? '';
  });

  const currentValue = isControlled
    ? value === null || value === undefined
      ? ''
      : String(value)
    : internalValue;

  const selectedIndex = useMemo(() => {
    const idx = flatOptions.findIndex((o) => o.value === currentValue);
    return idx;
  }, [flatOptions, currentValue]);

  const selectedOption = selectedIndex >= 0 ? flatOptions[selectedIndex] : flatOptions[0];
  const displayLabel = selectedOption
    ? selectedOption.label
    : placeholder ?? '';

  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState<number>(() => Math.max(0, selectedIndex));
  const [coords, setCoords] = useState<MenuCoords | null>(null);

  const shouldHideChevron =
    hideChevron !== undefined ? hideChevron : /\bappearance-none\b/.test(className);

  const updatePosition = useCallback(() => {
    const btn = triggerRef.current;
    if (!btn) return;
    const rect = btn.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const margin = 6;

    // Close softly if the trigger scrolled completely out of view
    if (rect.bottom < 0 || rect.top > vh) {
      setOpen(false);
      return;
    }

    const computed = getComputedStyle(btn);
    const computedDir = computed.direction === 'ltr' ? 'ltr' : 'rtl';
    const triggerFontSize = parseFloat(computed.fontSize) || 12;
    const triggerRadius = parseFloat(computed.borderTopLeftRadius) || 10;

    // Match the open menu width directly to the trigger button width
    const maxAllowedWidth = Math.max(64, vw - margin * 2);
    const width = Math.min(Math.round(rect.width), maxAllowedWidth);
    const isCompact = width < 150 || triggerFontSize < 11;

    const fontSize = isCompact
      ? Math.max(7.5, Math.min(11.5, Number(triggerFontSize.toFixed(1))))
      : Math.max(12.5, Math.min(13.5, Number(triggerFontSize.toFixed(1))));
    const menuPad = isCompact ? 3 : 6;
    const menuRadius = isCompact ? Math.max(6, Math.min(11, Math.round(triggerRadius + 2))) : 16;
    const optPadX = isCompact ? Math.max(5, Math.min(10, Math.round(width * 0.065))) : 12;
    const optPadY = isCompact ? Math.max(4, Math.min(7, Math.round(fontSize * 0.55))) : 8;
    const optRadius = Math.max(4, menuRadius - menuPad);
    const optGap = isCompact ? 4 : 10;
    const checkSize = isCompact ? Math.max(11, Math.min(15, Math.round(fontSize * 1.4))) : 17;
    const gap = isCompact ? 3 : 6;

    // Always open downward directly beneath the trigger
    const top = Math.round(rect.bottom + gap);
    const spaceBelow = vh - top - 12;
    const maxHeight = Math.min(isCompact ? 200 : 280, Math.max(96, spaceBelow));

    let left: number;
    if (computedDir === 'rtl') {
      left = rect.right - width;
      if (left < margin) left = margin;
      if (left + width > vw - margin) left = Math.max(margin, vw - width - margin);
    } else {
      left = rect.left;
      if (left + width > vw - margin) left = Math.max(margin, vw - width - margin);
      if (left < margin) left = margin;
    }

    setCoords({
      top,
      left: Math.round(left),
      width: Math.round(width),
      maxHeight: Math.round(maxHeight),
      dir: computedDir,
      isCompact,
      fontSize,
      menuPad,
      menuRadius,
      optPadX,
      optPadY,
      optRadius,
      optGap,
      checkSize,
    });
  }, []);

  useLayoutEffect(() => {
    if (!open) return;
    updatePosition();
  }, [open, updatePosition]);

  useEffect(() => {
    if (!open) return;
    setActiveIndex(selectedIndex >= 0 ? selectedIndex : 0);

    const onDocMouseDown = (e: MouseEvent) => {
      const target = e.target as Node | null;
      if (!target) return;
      if (triggerRef.current?.contains(target)) return;
      if (menuRef.current?.contains(target)) return;
      setOpen(false);
    };

    const onScrollOrResize = () => {
      updatePosition();
    };

    const onKeyDownGlobal = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setOpen(false);
        triggerRef.current?.focus();
      }
    };

    document.addEventListener('mousedown', onDocMouseDown, true);
    window.addEventListener('scroll', onScrollOrResize, true);
    window.addEventListener('resize', onScrollOrResize);
    window.addEventListener('keydown', onKeyDownGlobal);

    return () => {
      document.removeEventListener('mousedown', onDocMouseDown, true);
      window.removeEventListener('scroll', onScrollOrResize, true);
      window.removeEventListener('resize', onScrollOrResize);
      window.removeEventListener('keydown', onKeyDownGlobal);
    };
  }, [open, selectedIndex, updatePosition]);

  // Keep the highlighted option visible inside the dropdown scroll container
  useEffect(() => {
    if (!open) return;
    const raf = window.requestAnimationFrame(() => {
      const el = optionRefs.current[activeIndex];
      const container = menuRef.current;
      if (!el || !container) return;
      const elTop = el.offsetTop;
      const elBottom = elTop + el.offsetHeight;
      if (elTop < container.scrollTop) {
        container.scrollTop = Math.max(0, elTop - 6);
      } else if (elBottom > container.scrollTop + container.clientHeight) {
        container.scrollTop = elBottom - container.clientHeight + 6;
      }
    });
    return () => window.cancelAnimationFrame(raf);
  }, [open, activeIndex]);

  const commitValue = (nextVal: string) => {
    if (!isControlled) setInternalValue(nextVal);
    if (onChange) {
      const fakeTarget = {
        value: nextVal,
        name: name ?? '',
        id: id ?? '',
        type: 'select-one',
      };
      const synthetic = {
        target: fakeTarget,
        currentTarget: fakeTarget,
        preventDefault: () => {},
        stopPropagation: () => {},
        persist: () => {},
      } as unknown as React.ChangeEvent<HTMLSelectElement>;
      onChange(synthetic);
    }
    setOpen(false);
    triggerRef.current?.focus();
  };

  const moveActive = (delta: number) => {
    if (flatOptions.length === 0) return;
    let next = activeIndex;
    for (let i = 0; i < flatOptions.length; i++) {
      next = (next + delta + flatOptions.length) % flatOptions.length;
      if (!flatOptions[next].disabled) {
        setActiveIndex(next);
        return;
      }
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    if (disabled) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (!open) {
        setOpen(true);
      } else {
        moveActive(1);
      }
      return;
    }

    if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (!open) {
        setOpen(true);
      } else {
        moveActive(-1);
      }
      return;
    }

    if (e.key === 'Home' && open) {
      e.preventDefault();
      const first = flatOptions.findIndex((o) => !o.disabled);
      if (first >= 0) setActiveIndex(first);
      return;
    }

    if (e.key === 'End' && open) {
      e.preventDefault();
      for (let i = flatOptions.length - 1; i >= 0; i--) {
        if (!flatOptions[i].disabled) {
          setActiveIndex(i);
          break;
        }
      }
      return;
    }

    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      if (!open) {
        setOpen(true);
      } else {
        const opt = flatOptions[activeIndex];
        if (opt && !opt.disabled) {
          commitValue(opt.value);
        }
      }
      return;
    }

    if (e.key === 'Tab' && open) {
      setOpen(false);
      return;
    }

    // Type-ahead quick jump
    if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
      if (searchBufferRef.current.timer) {
        window.clearTimeout(searchBufferRef.current.timer);
      }
      searchBufferRef.current.text += e.key.toLowerCase();
      searchBufferRef.current.timer = window.setTimeout(() => {
        searchBufferRef.current.text = '';
      }, 650);
      const query = searchBufferRef.current.text;
      const hit = flatOptions.findIndex(
        (o) => !o.disabled && o.textLabel.toLowerCase().startsWith(query)
      );
      if (hit >= 0) {
        if (open) {
          setActiveIndex(hit);
        } else {
          commitValue(flatOptions[hit].value);
        }
      }
    }
  };

  let flatCursor = -1;

  const renderOption = (opt: ParsedOption) => {
    const idx = ++flatCursor;
    const isSelected = opt.value === currentValue;
    const isActive = idx === activeIndex;
    const mc = coords;

    return (
      <button
        key={`${idx}-${opt.value}`}
        ref={(el) => {
          optionRefs.current[idx] = el;
        }}
        type="button"
        data-preserve-size
        role="option"
        aria-selected={isSelected}
        disabled={opt.disabled}
        onMouseEnter={() => {
          if (!opt.disabled) setActiveIndex(idx);
        }}
        onMouseDown={(e) => {
          // Prevent focus loss before selection runs
          e.preventDefault();
        }}
        onClick={() => {
          if (!opt.disabled) commitValue(opt.value);
        }}
        style={
          mc
            ? {
                fontSize: `${mc.fontSize}px`,
                lineHeight: 1.25,
                paddingInline: `${mc.optPadX}px`,
                paddingBlock: `${mc.optPadY}px`,
                borderRadius: `${mc.optRadius}px`,
                gap: `${mc.optGap}px`,
              }
            : undefined
        }
        className={`w-full flex items-center justify-between text-start transition-colors select-none ${
          opt.disabled
            ? 'opacity-45 cursor-not-allowed text-[#8B7967]'
            : isSelected
            ? 'bg-[#F3E8D8] dark:bg-[#3A2B1D] text-[#3D2E20] dark:text-[#F5E6CA] font-bold cursor-pointer'
            : isActive
            ? 'bg-[#FAF3E8] dark:bg-[#2E2217] text-[#2B1B10] dark:text-[#FAF2E4] font-medium cursor-pointer'
            : 'text-[#3D2E20] dark:text-[#EDE2D0] hover:bg-[#FAF3E8] dark:hover:bg-[#2E2217] font-medium cursor-pointer'
        }`}
      >
        <span data-preserve-size className="truncate min-w-0 flex-1">{opt.label}</span>
        {isSelected && (
          <span
            aria-hidden="true"
            style={
              mc
                ? {
                    width: `${mc.checkSize}px`,
                    height: `${mc.checkSize}px`,
                  }
                : undefined
            }
            className="rounded-full bg-[#C79A54] text-white flex items-center justify-center shrink-0 shadow-2xs"
          >
            <Check
              size={mc ? Math.max(7, Math.round(mc.checkSize * 0.65)) : 11}
              strokeWidth={3}
            />
          </span>
        )}
      </button>
    );
  };

  // Build trigger attributes safely (omit native-select-only props when spreading onto button)
  const dataAndAriaProps = Object.fromEntries(
    Object.entries(rest).filter(
      ([k]) => k.startsWith('data-') || k.startsWith('aria-')
    )
  );

  const openRingCls = open
    ? 'ring-2 ring-[#C79A54]/35 !border-[#C79A54] dark:!border-[#D9A952]'
    : '';

  return (
    <>
      <button
        ref={triggerRef}
        id={id}
        type="button"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listboxId : undefined}
        aria-label={ariaLabel}
        aria-labelledby={ariaLabelledBy}
        aria-describedby={ariaDescribedBy}
        aria-invalid={ariaInvalid}
        title={title}
        disabled={disabled}
        tabIndex={tabIndex}
        style={style}
        onClick={() => {
          if (!disabled) setOpen((prev) => !prev);
        }}
        onKeyDown={handleKeyDown}
        onFocus={onFocus as unknown as React.FocusEventHandler<HTMLButtonElement>}
        onBlur={(e) => {
          const next = e.relatedTarget as Node | null;
          if (next && menuRef.current?.contains(next)) return;
          if (onBlur) {
            onBlur(e as unknown as React.FocusEvent<HTMLSelectElement>);
          }
        }}
        className={`rifad-select-trigger flex items-center justify-between gap-1 sm:gap-1.5 text-start cursor-pointer disabled:cursor-not-allowed disabled:opacity-60 ${className} ${openRingCls}`}
        {...dataAndAriaProps}
      >
        <span className="rifad-select-label truncate min-w-0 flex-1">{displayLabel}</span>
        {!shouldHideChevron && (
          <ChevronDown
            size={15}
            strokeWidth={2}
            aria-hidden="true"
            className={`rifad-select-chevron shrink-0 opacity-75 transition-transform duration-150 ${
              open ? 'rotate-180 opacity-100 text-[#B8893E] dark:text-[#D9A952]' : ''
            }`}
          />
        )}
      </button>

      {(name || required) && (
        <input
          type="text"
          name={name}
          value={currentValue}
          required={required}
          disabled={disabled}
          onChange={() => {}}
          tabIndex={-1}
          aria-hidden="true"
          className="sr-only pointer-events-none"
        />
      )}

      {open &&
        coords &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            ref={menuRef}
            id={listboxId}
            role="listbox"
            dir={coords.dir}
            data-preserve-size
            aria-label={ariaLabel}
            style={{
              position: 'fixed',
              top: coords.top,
              left: coords.left,
              width: coords.width,
              maxWidth: coords.width,
              maxHeight: coords.maxHeight,
              padding: `${coords.menuPad}px`,
              borderRadius: `${coords.menuRadius}px`,
              zIndex: 9999,
            }}
            className={`rifad-styled-select-menu overflow-y-auto overscroll-contain border border-[#D8C5A8] dark:border-[#4A3826] bg-[#FFFDF9] dark:bg-[#211810] shadow-[0_14px_32px_-10px_rgba(43,27,16,0.22),0_3px_10px_-3px_rgba(184,137,62,0.16)] dark:shadow-[0_18px_40px_-10px_rgba(0,0,0,0.75)] ${menuClassName}`}
          >
            {entries.length === 0 ? (
              <div
                data-preserve-size
                style={{ fontSize: `${coords.fontSize}px`, padding: `${coords.optPadY}px ${coords.optPadX}px` }}
                className="text-center text-[#8B7967]"
              >
                {coords.dir === 'rtl' ? 'لا توجد خيارات' : 'No options'}
              </div>
            ) : (
              entries.map((entry, idx) => {
                if (entry.kind === 'group') {
                  return (
                    <div
                      key={`g-${idx}`}
                      role="group"
                      aria-label={entry.label}
                      className={idx > 0 ? 'mt-1 pt-1 border-t border-[#EFE5D6] dark:border-[#342619]' : ''}
                    >
                      <div
                        data-preserve-size
                        style={{
                          fontSize: `${Math.max(6.5, coords.fontSize - 1.5)}px`,
                          paddingInline: `${coords.optPadX}px`,
                          paddingTop: `${Math.max(2, coords.optPadY - 1)}px`,
                          paddingBottom: `${Math.max(1, coords.optPadY - 3)}px`,
                        }}
                        className="font-extrabold text-[#8D6840] dark:text-[#D9A952] select-none truncate"
                      >
                        {entry.label}
                      </div>
                      <div className="space-y-0.5">{entry.options.map(renderOption)}</div>
                    </div>
                  );
                }
                return (
                  <div key={`o-${idx}`} className={idx > 0 ? 'mt-0.5' : ''}>
                    {renderOption(entry)}
                  </div>
                );
              })
            )}
          </div>,
          document.body
        )}
    </>
  );
}
