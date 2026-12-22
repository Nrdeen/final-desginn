import type { ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { useI18n } from '../lib/i18n';
import { useCms } from '../lib/cms/context';
import type { BottomNavKey } from '../lib/cms/types';
import type { AuthMode, DashboardTab, PageView } from '../lib/router';
import type { User } from '../types/marketplace';

interface MobileBottomNavProps {
  currentPage: PageView;
  activeDashboardTab?: DashboardTab | null;
  currentUser: User | null;
  unreadMessagesCount?: number;
  unreadNotificationsCount?: number;
  hidden?: boolean;
  onNavigate: (
    page: PageView,
    options?: {
      authMode?: AuthMode;
      dashboardTab?: DashboardTab;
    }
  ) => void;
}

const TOOL_PAGES: ReadonlySet<PageView> = new Set([
  'services',
  'weights',
  'gestation',
  'feast',
  'transport',
  'feed',
  'commission',
  'breeds',
  'occasions',
]);

/* Rounded house with arched doorway cutout — solid when active, outline when inactive */
function HomeNavIcon({ active }: { active: boolean }) {
  if (active) {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="currentColor"
        aria-hidden="true"
        className="h-[21px] w-[21px] shrink-0"
      >
        <path
          fillRule="evenodd"
          clipRule="evenodd"
          d="M10.58 2.98a2.1 2.1 0 0 1 2.84 0l6.45 5.83c.72.65 1.13 1.58 1.13 2.55V18.6A2.9 2.9 0 0 1 18.1 21.5h-2.9a.9.9 0 0 1-.9-.9v-4.2a2.3 2.3 0 0 0-4.6 0v4.2a.9.9 0 0 1-.9.9H5.9A2.9 2.9 0 0 1 3 18.6v-7.24c0-.97.41-1.9 1.13-2.55l6.45-5.83Z"
        />
      </svg>
    );
  }
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.1"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className="h-[21px] w-[21px] shrink-0"
    >
      <path d="M4.2 10.7 10.8 4.4a1.7 1.7 0 0 1 2.4 0l6.6 6.3A2 2 0 0 1 20.4 12.1V18.5a2 2 0 0 1-2 2H14.6v-4.1a2.6 2.6 0 0 0-5.2 0v4.1H5.6a2 2 0 0 1-2-2v-6.4a2 2 0 0 1 .6-1.4Z" />
    </svg>
  );
}

/* Storefront / scalloped awning icon matching the attached mockup */
function MarketStoreIcon({ active }: { active: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.05"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className="h-[21px] w-[21px] shrink-0"
    >
      <path
        d="M4.5 9.8V17.4a2.4 2.4 0 0 0 2.4 2.4h10.2a2.4 2.4 0 0 0 2.4-2.4V9.8"
        fill={active ? 'currentColor' : 'none'}
        fillOpacity={active ? 0.14 : 0}
      />
      <path
        d="M5.1 4.2h13.8a1.9 1.9 0 0 1 1.75 1.15l1.05 2.45a2.7 2.7 0 0 1-2.5 3.75 2.68 2.68 0 0 1-2.3-1.3 2.68 2.68 0 0 1-2.45 1.3 2.68 2.68 0 0 1-2.45-1.3 2.68 2.68 0 0 1-2.45 1.3 2.68 2.68 0 0 1-2.45-1.3 2.68 2.68 0 0 1-2.3 1.3A2.7 2.7 0 0 1 2.3 7.8l1.05-2.45A1.9 1.9 0 0 1 5.1 4.2Z"
        fill={active ? 'currentColor' : 'none'}
        fillOpacity={active ? 0.2 : 0}
      />
    </svg>
  );
}

/* Rounded 2×2 squares grid icon for خدماتنا */
function ServicesGridIcon({ active }: { active: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill={active ? 'currentColor' : 'none'}
      stroke="currentColor"
      strokeWidth="2.05"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className="h-[21px] w-[21px] shrink-0"
    >
      <rect x="3.5" y="3.5" width="7" height="7" rx="2" />
      <rect x="13.5" y="3.5" width="7" height="7" rx="2" />
      <rect x="3.5" y="13.5" width="7" height="7" rx="2" />
      <rect x="13.5" y="13.5" width="7" height="7" rx="2" />
    </svg>
  );
}

/* Clean outline person icon (circle head + open curved shoulders) */
function AccountOutlineIcon({ active }: { active: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.05"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className="h-[21px] w-[21px] shrink-0"
    >
      <circle
        cx="12"
        cy="7.8"
        r="3.8"
        fill={active ? 'currentColor' : 'none'}
        fillOpacity={active ? 0.2 : 0}
      />
      <path d="M4.8 19.8c0-3.7 3.22-6.4 7.2-6.4s7.2 2.7 7.2 6.4" />
    </svg>
  );
}

/* Crisp white plus icon for the raised center circle */
function CenterPlusIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
      aria-hidden="true"
      className="h-[21px] w-[21px] shrink-0"
    >
      <path d="M12 5v14M5 12h14" />
    </svg>
  );
}

export function MobileBottomNav({
  currentPage,
  activeDashboardTab,
  currentUser,
  unreadNotificationsCount = 0,
  hidden = false,
  onNavigate,
}: MobileBottomNavProps) {
  const { dir, isEn, t } = useI18n();
  const { docs } = useCms();

  if (hidden) return null;

  const hideLabels = docs.responsive.bottomNavLabels === 'hide';
  const cmsLabel = (key: BottomNavKey, fallback: string) => {
    const item = docs.navigation.bottomNav.find((entry) => entry.key === key);
    const val = item ? (isEn ? item.label.en : item.label.ar) : '';
    return val || fallback;
  };

  const isHomeActive = currentPage === 'home';
  const isMarketActive =
    currentPage === 'listings' ||
    currentPage === 'detail' ||
    currentPage === 'breeders' ||
    currentPage === 'seller' ||
    currentPage === 'pricing' ||
    currentPage === 'how' ||
    currentPage === 'help' ||
    currentPage === 'about' ||
    currentPage === 'rules' ||
    currentPage === 'privacy' ||
    currentPage === 'terms';
  const isAddActive = currentPage === 'add';
  const isServicesActive = TOOL_PAGES.has(currentPage);
  const isAccountActive =
    currentPage === 'login' || currentPage === 'dashboard';

  const itemClass = (active: boolean) =>
    `rifad-hero-focus group relative flex h-[62px] min-w-0 flex-1 touch-manipulation cursor-pointer flex-col items-center justify-start pt-[9px] pb-[6px] text-center transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-[-4px] focus-visible:outline-[#C98E32] ${
      active
        ? 'text-[#D4973A] dark:text-[#E5B35D]'
        : 'text-[#4A2C11] hover:text-[#7A4B20] dark:text-[#F1E6D6] dark:hover:text-[#E5B35D]'
    }`;

  const iconBoxClass =
    'relative flex h-[22px] w-[22px] shrink-0 items-center justify-center mx-auto';

  const labelClass = (active: boolean) =>
    hideLabels
      ? 'sr-only'
      : `mt-[4px] block w-full truncate text-center text-[11px] font-bold leading-none whitespace-nowrap ${
          active
            ? 'text-[#D4973A] dark:text-[#E5B35D]'
            : 'text-[#4A2C11] dark:text-[#F1E6D6]'
        }`;

  const activeBottomBar = (
    <span
      aria-hidden="true"
      className="pointer-events-none absolute bottom-[4px] left-1/2 h-[2.5px] w-[26px] -translate-x-1/2 rounded-full bg-[#D4973A] dark:bg-[#E5B35D]"
    />
  );

  const homeLabel = cmsLabel('home', t.bottomNavHome);
  const listingsLabel = cmsLabel('listings', t.bottomNavListings);
  const addLabel = cmsLabel('add', t.bottomNavAdd);
  const rawFourthLabel = cmsLabel('messages', isEn ? 'Services' : 'خدماتنا');
  const servicesLabel =
    rawFourthLabel === 'الرسائل' ||
    rawFourthLabel === 'Messages' ||
    rawFourthLabel === 'أدواتنا' ||
    rawFourthLabel === 'Tools'
      ? isEn
        ? 'Services'
        : 'خدماتنا'
      : rawFourthLabel;
  const accountLabel = cmsLabel('account', t.bottomNavAccount);

  const renderers: Record<BottomNavKey, () => ReactNode> = {
    home: () => (
      <button
        key="home"
        type="button"
        onClick={() => onNavigate('home')}
        aria-label={homeLabel}
        aria-current={isHomeActive ? 'page' : undefined}
        className={itemClass(isHomeActive)}
      >
        <div className={iconBoxClass}>
          <HomeNavIcon active={isHomeActive} />
        </div>
        <span data-preserve-size className={labelClass(isHomeActive)}>
          {homeLabel}
        </span>
        {isHomeActive && activeBottomBar}
      </button>
    ),
    listings: () => (
      <button
        key="listings"
        type="button"
        onClick={() => onNavigate('listings')}
        aria-label={listingsLabel}
        aria-current={isMarketActive ? 'page' : undefined}
        className={itemClass(isMarketActive)}
      >
        <div className={iconBoxClass}>
          <MarketStoreIcon active={isMarketActive} />
        </div>
        <span data-preserve-size className={labelClass(isMarketActive)}>
          {listingsLabel}
        </span>
        {isMarketActive && activeBottomBar}
      </button>
    ),
    add: () => (
      <button
        key="add"
        type="button"
        onClick={() => onNavigate('add')}
        aria-label={addLabel}
        aria-current={isAddActive ? 'page' : undefined}
        className="rifad-hero-focus group relative flex h-[62px] min-w-0 flex-1 touch-manipulation cursor-pointer flex-col items-center justify-start pt-[9px] pb-[6px] text-center focus-visible:outline-2 focus-visible:outline-offset-[-4px] focus-visible:outline-[#C98E32]"
      >
        {/* Raised dark-brown circular button centered inside the smooth white dome */}
        <span
          className={`absolute -top-[16px] left-1/2 z-20 flex h-[46px] w-[46px] -translate-x-1/2 shrink-0 items-center justify-center rounded-full shadow-[0_5px_14px_-4px_rgba(74,44,17,0.36)] transition-transform duration-150 group-active:scale-95 ${
            isAddActive
              ? 'bg-[#D4973A] text-white'
              : 'bg-[#47270C] text-white dark:bg-[#D4973A] dark:text-[#1A140D]'
          }`}
        >
          <CenterPlusIcon />
        </span>
        <div className={iconBoxClass} aria-hidden="true" />
        <span
          data-preserve-size
          className={
            hideLabels
              ? 'sr-only'
              : `mt-[4px] block w-full truncate text-center text-[11px] font-bold leading-none whitespace-nowrap ${
                  isAddActive
                    ? 'text-[#D4973A] dark:text-[#E5B35D]'
                    : 'text-[#4A2C11] dark:text-[#F1E6D6]'
                }`
          }
        >
          {addLabel}
        </span>
        {isAddActive && activeBottomBar}
      </button>
    ),
    messages: () => (
      <button
        key="messages"
        type="button"
        onClick={() => onNavigate('services')}
        aria-label={servicesLabel}
        aria-current={isServicesActive ? 'page' : undefined}
        className={itemClass(isServicesActive)}
      >
        <div className={iconBoxClass}>
          <ServicesGridIcon active={isServicesActive} />
        </div>
        <span data-preserve-size className={labelClass(isServicesActive)}>
          {servicesLabel}
        </span>
        {isServicesActive && activeBottomBar}
      </button>
    ),
    account: () => (
      <button
        key="account"
        type="button"
        onClick={() =>
          currentUser
            ? onNavigate('dashboard', { dashboardTab: activeDashboardTab || 'profile' })
            : onNavigate('login', { authMode: 'login' })
        }
        aria-label={accountLabel}
        aria-current={isAccountActive ? 'page' : undefined}
        className={itemClass(isAccountActive)}
      >
        <div className={iconBoxClass}>
          <AccountOutlineIcon active={isAccountActive} />
          {currentUser && unreadNotificationsCount > 0 && (
            <span
              aria-hidden="true"
              className="absolute -end-0.5 -top-0.5 h-[7px] w-[7px] rounded-full bg-[#D4973A] ring-2 ring-white dark:ring-[#1B140E]"
            />
          )}
        </div>
        <span data-preserve-size className={labelClass(isAccountActive)}>
          {accountLabel}
        </span>
        {isAccountActive && activeBottomBar}
      </button>
    ),
  };

  const visibleItems = docs.navigation.bottomNav.filter((item) => item.visible);

  const navElement = (
    <nav
      aria-label={isEn ? 'Mobile Quick Navigation' : 'التنقل السفلي للهاتف'}
      data-testid="mobile-bottom-nav"
      dir={dir}
      className="fixed inset-x-0 bottom-0 z-50 w-full overflow-visible rounded-t-[24px] bg-white pb-[max(2px,env(safe-area-inset-bottom))] shadow-[0_-6px_22px_-6px_rgba(74,44,17,0.11),0_-1px_3px_rgba(74,44,17,0.04)] dark:bg-[#1B140E] dark:shadow-[0_-8px_24px_-6px_rgba(0,0,0,0.55)] md:hidden"
    >
      {/* Smooth white raised arch/dome directly behind the circular center + button */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -top-[21px] left-1/2 z-0 flex h-[23px] w-[92px] -translate-x-1/2 items-end justify-center overflow-hidden"
      >
        <svg
          viewBox="0 0 92 23"
          preserveAspectRatio="none"
          className="h-full w-full fill-white dark:fill-[#1B140E] drop-shadow-[0_-3px_5px_rgba(74,44,17,0.06)]"
        >
          <path d="M0 23C13 23 19 1.5 46 1.5C73 1.5 79 23 92 23Z" />
        </svg>
      </span>

      <div className="relative z-10 mx-auto flex h-[62px] w-full max-w-lg items-stretch justify-around px-[6px]">
        {visibleItems.map((item) => renderers[item.key]())}
      </div>
    </nav>
  );

  return typeof document !== 'undefined' ? createPortal(navElement, document.body) : navElement;
}
