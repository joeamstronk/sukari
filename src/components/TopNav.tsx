import { ShoppingBag } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import { AppView } from '../types/market';

interface TopNavProps {
  activeView: AppView;
  onNavigate: (view: AppView) => void;
  cartCount: number;
  onOpenCart: () => void;
}

export function TopNav({ activeView, onNavigate, cartCount, onOpenCart }: TopNavProps) {
  const { t } = useLanguage();

  const navItems: { id: AppView; label: string }[] = [
    { id: 'market', label: t.navMarket },
    { id: 'vendor', label: t.navVendor },
    { id: 'routes', label: t.navRoutes },
    { id: 'orders', label: t.navOrders },
    { id: 'journal', label: t.navJournal },
  ];

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-[#E2E7EF]">
      <div className="max-w-[1320px] mx-auto px-5 md:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-line wordmark */}
        <button
          onClick={() => onNavigate('market')}
          className="font-display text-2xl font-bold tracking-tight text-[#0D1117] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1348B8]"
        >
          Sukari
        </button>

        {/* Zone 2: 5 single-line navigation links */}
        <nav className="hidden md:flex items-center gap-7" aria-label="Primary navigation">
          {navItems.map((item) => {
            const active = activeView === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onNavigate(item.id)}
                className={`relative py-1 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1348B8] ${
                  active ? 'text-[#1348B8]' : 'text-slate-600 hover:text-[#0D1117]'
                }`}
              >
                {item.label}
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute left-0 right-0 -bottom-[21px] h-[2px] bg-[#1348B8]"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: 1 primary action button */}
        <button
          onClick={onOpenCart}
          className="inline-flex items-center gap-2 bg-[#0D1117] hover:bg-[#1348B8] text-white text-sm font-medium px-4 py-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1348B8]"
        >
          <ShoppingBag className="w-4 h-4 shrink-0" />
          <span className="tabular-nums">
            {t.bag} ({cartCount})
          </span>
        </button>
      </div>

      {/* Compact mobile view switcher */}
      <nav
        className="md:hidden border-t border-[#E2E7EF] px-4 py-2 flex items-center justify-between gap-2 overflow-x-auto"
        aria-label="Mobile navigation"
      >
        {navItems.map((item) => {
          const active = activeView === item.id;
          return (
            <button
              key={item.id}
              onClick={() => onNavigate(item.id)}
              className={`px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                active ? 'text-[#1348B8] bg-[#EEF3FC]' : 'text-slate-600 hover:text-[#0D1117]'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </nav>
    </header>
  );
}
