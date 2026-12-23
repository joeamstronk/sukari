import { useMemo, useState } from 'react';
import {
  ArrowRight,
  Database,
  Globe,
  LogIn,
  LogOut,
  MapPin,
  Minus,
  Plus,
  Search,
  ShoppingBasket,
  UserCheck,
} from 'lucide-react';
import { IMAGE_ASSETS } from '../data/seedCatalog';
import { useLanguage } from '../i18n/LanguageContext';
import {
  AppView,
  CartItem,
  DELIVERY_ZONES,
  Farm,
  Product,
  ProductCategory,
} from '../types/market';

interface StorefrontViewProps {
  products: Product[];
  farms: Farm[];
  cart: CartItem[];
  onAddToCart: (product: Product) => void;
  onUpdateCartQty: (productId: string, delta: number) => void;
  selectedZone: string;
  onZoneChange: (zone: string) => void;
  onNavigate: (view: AppView) => void;
  isAuthenticated: boolean;
  userDisplayName: string | null;
  onSignIn: () => void;
  onSignOut: () => void;
  isUsingSeedPreview: boolean;
  onSeedCatalog: () => void;
  seeding: boolean;
  loading: boolean;
}

const CATEGORIES: ('all' | ProductCategory)[] = [
  'all',
  'produce',
  'fruits',
  'dairy',
  'bakery',
  'protein',
];

export function StorefrontView({
  products,
  farms,
  cart,
  onAddToCart,
  onUpdateCartQty,
  selectedZone,
  onZoneChange,
  onNavigate,
  isAuthenticated,
  userDisplayName,
  onSignIn,
  onSignOut,
  isUsingSeedPreview,
  onSeedCatalog,
  seeding,
  loading,
}: StorefrontViewProps) {
  const { lang, setLang, t } = useLanguage();
  const [category, setCategory] = useState<'all' | ProductCategory>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedFarmId, setSelectedFarmId] = useState<string>('all');
  const [imgErrors, setImgErrors] = useState<Record<string, boolean>>({});

  const cartQtyMap = useMemo(() => {
    const map: Record<string, number> = {};
    for (const item of cart) {
      map[item.product.id] = item.qty;
    }
    return map;
  }, [cart]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return products.filter((p) => {
      if (!p.isActive) return false;
      if (category !== 'all' && p.category !== category) return false;
      if (selectedFarmId !== 'all' && p.farmId !== selectedFarmId) return false;
      if (q) {
        const hay = `${p.name} ${p.farmName} ${p.description} ${p.category}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [products, category, selectedFarmId, searchQuery]);

  const totalUnitsAvailable = useMemo(
    () => products.reduce((sum, p) => sum + (p.isActive ? p.stock : 0), 0),
    [products],
  );
  const lowStockCount = useMemo(
    () => products.filter((p) => p.isActive && p.stock > 0 && p.stock <= p.lowStockThreshold).length,
    [products],
  );

  const scrollToCatalog = () => {
    document.getElementById('harvest-catalog')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="bg-white">
      {/* Slim account, zone & language utility strip */}
      <div className="bg-[#0D1117] text-white">
        <div className="max-w-[1320px] mx-auto px-5 md:px-8 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex flex-wrap items-center gap-4">
            <label className="inline-flex items-center gap-1.5 text-slate-300">
              <MapPin className="w-3.5 h-3.5 text-[#D4A017]" />
              <span>{t.deliverTo}</span>
              <select
                value={selectedZone}
                onChange={(e) => onZoneChange(e.target.value)}
                aria-label={t.deliverTo}
                className="bg-transparent text-white font-medium border-b border-slate-600 focus:border-[#D4A017] focus:outline-none py-0.5 cursor-pointer"
              >
                {DELIVERY_ZONES.map((z) => (
                  <option key={z.name} value={z.name} className="text-[#0D1117] bg-white">
                    {z.name}
                  </option>
                ))}
              </select>
            </label>
            <span aria-hidden="true" className="text-slate-600">·</span>
            <span className="text-slate-300">{t.fastDispatch}</span>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <div className="inline-flex items-center gap-1.5 text-slate-300" role="group" aria-label="Language">
              <Globe className="w-3.5 h-3.5 text-[#D4A017]" />
              <button
                onClick={() => setLang('id')}
                className={`px-1.5 py-0.5 font-mono text-[11px] cursor-pointer transition-colors ${
                  lang === 'id' ? 'text-[#0D1117] bg-[#F0C44B] font-semibold' : 'text-slate-300 hover:text-white'
                }`}
              >
                ID
              </button>
              <button
                onClick={() => setLang('en')}
                className={`px-1.5 py-0.5 font-mono text-[11px] cursor-pointer transition-colors ${
                  lang === 'en' ? 'text-[#0D1117] bg-[#F0C44B] font-semibold' : 'text-slate-300 hover:text-white'
                }`}
              >
                EN
              </button>
            </div>

            {isUsingSeedPreview && isAuthenticated && (
              <button
                onClick={onSeedCatalog}
                disabled={seeding}
                className="inline-flex items-center gap-1.5 text-[#F0C44B] hover:text-white font-medium transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap"
              >
                <Database className="w-3.5 h-3.5" />
                {seeding ? t.syncingCatalog : t.syncStarterCatalog}
              </button>
            )}
            {isAuthenticated ? (
              <div className="flex items-center gap-3">
                <span className="inline-flex items-center gap-1.5 text-slate-200 whitespace-nowrap">
                  <UserCheck className="w-3.5 h-3.5 text-[#D4A017]" />
                  {userDisplayName || t.signedInFallback}
                </span>
                <button
                  onClick={onSignOut}
                  className="inline-flex items-center gap-1 text-slate-400 hover:text-white transition-colors cursor-pointer whitespace-nowrap"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  {t.signOut}
                </button>
              </div>
            ) : (
              <button
                onClick={onSignIn}
                className="inline-flex items-center gap-1.5 text-[#F0C44B] hover:text-white font-medium transition-colors cursor-pointer whitespace-nowrap"
              >
                <LogIn className="w-3.5 h-3.5" />
                {t.signInGoogle}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Hero Split */}
      <section className="max-w-[1320px] mx-auto px-5 md:px-8 pt-10 pb-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
          <div className="lg:col-span-5 flex flex-col justify-between py-2">
            <div>
              <p className="text-xs font-medium text-[#1348B8] mb-3">{t.heroKicker}</p>
              <h1
                className="font-display text-[clamp(2.35rem,4vw,3.6rem)] font-bold leading-[1.06] tracking-tight text-[#0D1117] mb-5"
                style={{ textWrap: 'balance' }}
              >
                {t.heroTitle}
              </h1>
              <p className="text-[15px] leading-relaxed text-slate-600 max-w-md mb-7">
                {t.heroSubtitle}
              </p>
              <div className="flex flex-wrap items-center gap-3">
                <button
                  onClick={scrollToCatalog}
                  className="inline-flex items-center gap-2 bg-[#1348B8] hover:bg-[#0E3790] text-white text-sm font-medium px-6 py-3 transition-colors cursor-pointer whitespace-nowrap"
                >
                  {t.shopHarvest}
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  onClick={() => onNavigate('vendor')}
                  className="inline-flex items-center gap-2 border border-[#0D1117] text-[#0D1117] hover:bg-[#0D1117] hover:text-white text-sm font-medium px-5 py-3 transition-colors cursor-pointer whitespace-nowrap"
                >
                  {t.openVendorHub}
                </button>
              </div>
            </div>

            <div className="pt-8 mt-8 border-t border-[#E2E7EF] flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-600">
              <span className="font-medium text-[#0D1117]">{t.trustFarms}</span>
              <span aria-hidden="true" className="text-slate-300">·</span>
              <span>{t.trustStock}</span>
              <span aria-hidden="true" className="text-slate-300">·</span>
              <span className="text-[#B8860B] font-medium">{t.trustPayouts}</span>
            </div>
          </div>

          <div className="lg:col-span-7">
            <div className="relative h-full min-h-[280px] lg:min-h-[420px] bg-[#F6F8FB] overflow-hidden border border-[#E2E7EF]">
              {!imgErrors.hero ? (
                <img
                  src={IMAGE_ASSETS.hero}
                  alt={t.heroTitle}
                  referrerPolicy="no-referrer"
                  onError={() => setImgErrors((prev) => ({ ...prev, hero: true }))}
                  className="w-full h-full object-cover object-center"
                />
              ) : (
                <div className="w-full h-full bg-gradient-to-br from-[#EEF3FC] via-white to-[#FCF7E8] flex flex-col items-center justify-center p-8 text-center">
                  <ShoppingBasket className="w-12 h-12 text-[#1348B8] mb-3" />
                  <p className="font-display text-xl font-semibold text-[#0D1117]">Sukari</p>
                </div>
              )}
              <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-[#0D1117]/75 via-[#0D1117]/30 to-transparent flex items-end p-5">
                <div className="flex flex-wrap items-center justify-between w-full gap-2 text-white text-xs">
                  <span className="font-medium">{t.heroCaption}</span>
                  <span className="font-mono tabular-nums text-[#F0C44B]">AVG 14 MIN</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* KPI Strip */}
      <section className="border-y border-[#E2E7EF] bg-[#F6F8FB]">
        <div className="max-w-[1320px] mx-auto px-5 md:px-8 grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-[#E2E7EF]">
          <div className="py-5 pr-4">
            <p className="text-xs text-slate-500 mb-1">{t.kpiUnits}</p>
            <p className="font-mono text-2xl font-semibold tabular-nums text-[#0D1117]">
              {totalUnitsAvailable.toLocaleString()}
            </p>
          </div>
          <div className="py-5 lg:px-6">
            <p className="text-xs text-slate-500 mb-1">{t.kpiFarms}</p>
            <p className="font-mono text-2xl font-semibold tabular-nums text-[#1348B8]">
              {farms.length}
            </p>
          </div>
          <div className="py-5 lg:px-6 pr-4">
            <p className="text-xs text-slate-500 mb-1">{t.kpiLowStock}</p>
            <p className={`font-mono text-2xl font-semibold tabular-nums ${lowStockCount > 0 ? 'text-[#C81E2B]' : 'text-[#0D1117]'}`}>
              {lowStockCount}
            </p>
          </div>
          <div className="py-5 lg:pl-6">
            <p className="text-xs text-slate-500 mb-1">{t.kpiPayoutCycle}</p>
            <p className="font-mono text-2xl font-semibold tabular-nums text-[#B8860B]">
              {t.dailyCycle}
            </p>
          </div>
        </div>
      </section>

      {/* Featured Harvest Catalog */}
      <section id="harvest-catalog" className="max-w-[1320px] mx-auto px-5 md:px-8 py-12">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-8">
          <div>
            <h2 className="font-display text-3xl font-bold tracking-tight text-[#0D1117] mb-2">
              {t.catalogTitle}
            </h2>
            <p className="text-sm text-slate-600">
              {t.itemsReady(filteredProducts.length, selectedZone)} ·{' '}
              {isUsingSeedPreview ? t.previewMode : t.syncedLive}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t.searchPlaceholder}
                aria-label={t.searchPlaceholder}
                className="w-full sm:w-64 pl-9 pr-3 py-2 text-sm border border-[#E2E7EF] bg-white text-[#0D1117] placeholder:text-slate-400 focus:outline-none focus:border-[#1348B8]"
              />
            </div>

            <select
              value={selectedFarmId}
              onChange={(e) => setSelectedFarmId(e.target.value)}
              aria-label={t.allLocalFarms}
              className="py-2 px-3 text-sm border border-[#E2E7EF] bg-white text-[#0D1117] focus:outline-none focus:border-[#1348B8] cursor-pointer"
            >
              <option value="all">{t.allLocalFarms}</option>
              {farms.map((farm) => (
                <option key={farm.id} value={farm.id}>
                  {farm.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-2 mb-8 border-b border-[#E2E7EF]">
          {CATEGORIES.map((cat) => {
            const active = category === cat;
            return (
              <button
                key={cat}
                onClick={() => setCategory(cat)}
                className={`px-4 py-2 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer border-b-2 -mb-[9px] ${
                  active
                    ? 'border-[#1348B8] text-[#1348B8]'
                    : 'border-transparent text-slate-600 hover:text-[#0D1117]'
                }`}
              >
                {t.categories[cat]}
              </button>
            );
          })}
        </div>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <div key={n} className="border border-[#E2E7EF] bg-white animate-pulse">
                <div className="aspect-[4/3] bg-[#F6F8FB]" />
                <div className="p-5 space-y-3">
                  <div className="h-3 w-24 bg-[#F6F8FB]" />
                  <div className="h-5 w-44 bg-[#F6F8FB]" />
                  <div className="h-9 w-full bg-[#F6F8FB]" />
                </div>
              </div>
            ))}
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="border border-[#E2E7EF] bg-[#F6F8FB] py-16 px-6 text-center">
            <ShoppingBasket className="w-8 h-8 text-slate-400 mx-auto mb-3" />
            <p className="font-display text-lg font-semibold text-[#0D1117] mb-1">{t.noMatchingItems}</p>
            <p className="text-sm text-slate-600 mb-5">{t.noMatchingHint}</p>
            <button
              onClick={() => {
                setCategory('all');
                setSearchQuery('');
                setSelectedFarmId('all');
              }}
              className="px-4 py-2 bg-[#1348B8] text-white text-sm font-medium hover:bg-[#0E3790] transition-colors cursor-pointer"
            >
              {t.resetFilters}
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7">
            {filteredProducts.map((product) => {
              const inCartQty = cartQtyMap[product.id] || 0;
              const isOutOfStock = product.stock <= 0;
              const isLowStock = !isOutOfStock && product.stock <= product.lowStockThreshold;
              const imgFailed = imgErrors[product.id];

              return (
                <article
                  key={product.id}
                  className="group border border-[#E2E7EF] bg-white flex flex-col transition-transform duration-150 hover:-translate-y-0.5"
                >
                  <div className="aspect-[4/3] bg-[#F6F8FB] overflow-hidden border-b border-[#E2E7EF]">
                    {!imgFailed ? (
                      <img
                        src={product.imageUrl}
                        alt={product.name}
                        referrerPolicy="no-referrer"
                        onError={() => setImgErrors((prev) => ({ ...prev, [product.id]: true }))}
                        className="w-full h-full object-cover object-center transition-transform duration-300 group-hover:scale-[1.02]"
                      />
                    ) : (
                      <div className="w-full h-full flex flex-col items-center justify-center bg-[#EEF3FC] p-6 text-center">
                        <ShoppingBasket className="w-8 h-8 text-[#1348B8] mb-2" />
                        <span className="text-xs font-medium text-[#0D1117]">{product.name}</span>
                      </div>
                    )}
                  </div>

                  <div className="p-5 flex-1 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between gap-2 text-xs mb-1.5">
                        <span className="text-slate-500 truncate">{product.farmName}</span>
                        <span aria-hidden="true" className="text-slate-300 shrink-0">·</span>
                        <span
                          className={`font-medium shrink-0 tabular-nums ${
                            isOutOfStock || isLowStock ? 'text-[#C81E2B]' : 'text-[#0D1117]'
                          }`}
                        >
                          {isOutOfStock
                            ? t.outOfStock
                            : isLowStock
                              ? t.lowStockLeft(product.stock)
                              : t.stockLeft(product.stock)}
                        </span>
                      </div>

                      <h3 className="font-display text-lg font-semibold text-[#0D1117] leading-snug mb-1">
                        {product.name}
                      </h3>
                      <p className="text-xs text-slate-600 line-clamp-2 mb-4 leading-relaxed">
                        {product.originLabel} · {product.unit} · {product.description}
                      </p>
                    </div>

                    <div className="pt-3 border-t border-[#E2E7EF] flex items-center justify-between gap-4">
                      <div className="flex items-baseline gap-2">
                        <span className="font-mono text-lg font-semibold tabular-nums text-[#0D1117]">
                          ${product.price.toFixed(2)}
                        </span>
                        {product.compareAtPrice && product.compareAtPrice > product.price && (
                          <span className="font-mono text-xs tabular-nums text-slate-400 line-through">
                            ${product.compareAtPrice.toFixed(2)}
                          </span>
                        )}
                      </div>

                      {inCartQty > 0 ? (
                        <div className="inline-flex items-center border border-[#1348B8] bg-[#EEF3FC]">
                          <button
                            onClick={() => onUpdateCartQty(product.id, -1)}
                            aria-label={`-1 ${product.name}`}
                            className="w-8 h-8 flex items-center justify-center text-[#1348B8] hover:bg-[#1348B8] hover:text-white transition-colors cursor-pointer"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="w-8 text-center font-mono text-sm font-semibold tabular-nums text-[#0D1117]">
                            {inCartQty}
                          </span>
                          <button
                            onClick={() => onUpdateCartQty(product.id, 1)}
                            disabled={inCartQty >= product.stock}
                            aria-label={`+1 ${product.name}`}
                            className="w-8 h-8 flex items-center justify-center text-[#1348B8] hover:bg-[#1348B8] hover:text-white transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ) : (
                        <button
                          onClick={() => onAddToCart(product)}
                          disabled={isOutOfStock}
                          className="inline-flex items-center gap-1.5 bg-[#0D1117] hover:bg-[#1348B8] disabled:bg-slate-200 disabled:text-slate-500 text-white text-xs font-medium px-4 py-2 transition-colors cursor-pointer whitespace-nowrap"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          {isOutOfStock ? t.soldOutBtn : t.addBtn}
                        </button>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Local Partner Farms Strip */}
      <section className="border-t border-[#E2E7EF] bg-[#F6F8FB]">
        <div className="max-w-[1320px] mx-auto px-5 md:px-8 py-12">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-7">
            <div>
              <h2 className="font-display text-2xl font-bold text-[#0D1117] mb-1">
                {t.partnerFarmsTitle}
              </h2>
              <p className="text-sm text-slate-600">{t.partnerFarmsSubtitle}</p>
            </div>
            <button
              onClick={() => onNavigate('routes')}
              className="text-sm font-medium text-[#1348B8] hover:underline inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              {t.inspectRoutes}
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {farms.map((farm) => (
              <div key={farm.id} className="bg-white border border-[#E2E7EF] p-6 flex flex-col justify-between">
                <div>
                  <p className="text-xs text-[#B8860B] font-medium mb-1">
                    {farm.region} · {t.ratingLabel(farm.rating.toFixed(1))}
                  </p>
                  <h3 className="font-display text-xl font-semibold text-[#0D1117] mb-1.5">{farm.name}</h3>
                  <p className="text-sm text-slate-600 mb-5">{farm.specialty}</p>
                </div>
                <div className="pt-4 border-t border-[#E2E7EF] flex items-center justify-between text-xs">
                  <span className="font-mono tabular-nums text-slate-600">
                    {t.avgPrep(farm.leadTimeMinutes)}
                  </span>
                  <button
                    onClick={() => {
                      setSelectedFarmId(farm.id);
                      scrollToCatalog();
                    }}
                    className="font-medium text-[#1348B8] hover:underline cursor-pointer"
                  >
                    {t.filterItems}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
