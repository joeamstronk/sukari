import { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Download,
  LogIn,
  Minus,
  Plus,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import { IMAGE_ASSETS } from '../data/seedCatalog';
import { useLanguage } from '../i18n/LanguageContext';
import {
  Farm,
  Order,
  PayoutRecord,
  PayoutSchedule,
  Product,
  ProductCategory,
  UserProfile,
} from '../types/market';

interface VendorHubViewProps {
  products: Product[];
  farms: Farm[];
  orders: Order[];
  payouts: PayoutRecord[];
  userProfile: UserProfile | null;
  currentUid: string | null;
  isAuthenticated: boolean;
  onSignIn: () => void;
  isUsingSeedPreview: boolean;
  onSeedCatalog: () => void;
  seeding: boolean;
  onAdjustStock: (product: Product, nextStock: number) => Promise<void>;
  onToggleActive: (product: Product) => Promise<void>;
  onCreateProduct: (payload: {
    name: string;
    description: string;
    category: ProductCategory;
    farmId: string;
    price: number;
    unit: string;
    stock: number;
    lowStockThreshold: number;
    originLabel: string;
  }) => Promise<void>;
  onDeleteProduct: (product: Product) => Promise<void>;
  onRunAutomatedPayout: (farmId: string) => Promise<void>;
  onUpdatePayoutSettings: (settings: {
    payoutSchedule: PayoutSchedule;
    autoPayoutEnabled: boolean;
    bankLast4: string;
  }) => Promise<void>;
}

type VendorTab = 'analytics' | 'inventory' | 'payouts';

const PLATFORM_FEE_RATE = 0.045;

export function VendorHubView({
  products,
  farms,
  orders,
  payouts,
  userProfile,
  currentUid,
  isAuthenticated,
  onSignIn,
  isUsingSeedPreview,
  onSeedCatalog,
  seeding,
  onAdjustStock,
  onToggleActive,
  onCreateProduct,
  onDeleteProduct,
  onRunAutomatedPayout,
  onUpdatePayoutSettings,
}: VendorHubViewProps) {
  const { lang, t } = useLanguage();
  const [activeTab, setActiveTab] = useState<VendorTab>('analytics');
  const [showAddForm, setShowAddForm] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const [newName, setNewName] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newCat, setNewCat] = useState<ProductCategory>('produce');
  const [newFarmId, setNewFarmId] = useState(farms[0]?.id || 'farm_green_valley');
  const [newPrice, setNewPrice] = useState('5.50');
  const [newUnit, setNewUnit] = useState('500 g');
  const [newStock, setNewStock] = useState('30');
  const [newLowThreshold, setNewLowThreshold] = useState('8');
  const [newOrigin, setNewOrigin] = useState('Panen hari ini');

  const [schedule, setSchedule] = useState<PayoutSchedule>(userProfile?.payoutSchedule || 'daily');
  const [autoEnabled, setAutoEnabled] = useState<boolean>(userProfile?.autoPayoutEnabled ?? true);
  const [bankLast4, setBankLast4] = useState<string>(userProfile?.bankLast4 || '4821');
  const [selectedPayoutFarm, setSelectedPayoutFarm] = useState<string>(farms[0]?.id || 'farm_green_valley');

  const vendorProducts = useMemo(() => {
    if (!currentUid || isUsingSeedPreview) return products;
    const owned = products.filter((p) => p.vendorId === currentUid);
    return owned.length > 0 ? owned : products;
  }, [products, currentUid, isUsingSeedPreview]);

  const vendorOrders = useMemo(() => {
    if (!currentUid) return [];
    return orders.filter((o) => o.vendorId === currentUid);
  }, [orders, currentUid]);

  const unsettledOrders = useMemo(
    () =>
      vendorOrders.filter(
        (o) => !o.payoutSettled && o.status !== 'cancelled' && o.farmId === selectedPayoutFarm,
      ),
    [vendorOrders, selectedPayoutFarm],
  );

  const unsettledGross = unsettledOrders.reduce((sum, o) => sum + o.subtotal, 0);
  const totalRevenue = vendorOrders
    .filter((o) => o.status !== 'cancelled')
    .reduce((sum, o) => sum + o.subtotal, 0);
  const totalPaidOut = payouts.reduce((sum, p) => sum + p.netAmount, 0);
  const lowStockItems = vendorProducts.filter(
    (p) => p.isActive && p.stock <= p.lowStockThreshold,
  );

  const revenueSeries = useMemo(() => {
    const days = lang === 'id'
      ? ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Hari ini']
      : ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Today'];
    const baselineRev = [420, 510, 480, 610, 740, 890, 0];
    const baselineOrders = [18, 22, 20, 26, 31, 38, 0];
    const liveRev = Math.round(totalRevenue);
    const liveOrd = vendorOrders.filter((o) => o.status !== 'cancelled').length;
    return days.map((day, idx) => ({
      day,
      revenue: idx === 6 ? (liveRev > 0 ? liveRev : 635) : baselineRev[idx],
      orders: idx === 6 ? (liveOrd > 0 ? liveOrd : 27) : baselineOrders[idx],
    }));
  }, [totalRevenue, vendorOrders, lang]);

  const categoryChartData = useMemo(() => {
    const cats: ProductCategory[] = ['produce', 'fruits', 'dairy', 'bakery', 'protein'];
    return cats.map((cat) => {
      const catProducts = vendorProducts.filter((p) => p.category === cat);
      const stockValue = catProducts.reduce((sum, p) => sum + p.stock * p.price, 0);
      return {
        category: t.categories[cat].split(' ')[0],
        stockUnits: catProducts.reduce((sum, p) => sum + p.stock, 0),
        inventoryValue: Number(stockValue.toFixed(0)),
      };
    });
  }, [vendorProducts, t]);

  const handleStockStep = async (product: Product, delta: number) => {
    const next = Math.max(0, product.stock + delta);
    setBusyId(product.id);
    setFeedback(null);
    try {
      await onAdjustStock(product, next);
      setFeedback({ type: 'ok', text: `${product.name}: ${next}` });
    } catch (err) {
      setFeedback({ type: 'err', text: err instanceof Error ? err.message : 'Stock update failed.' });
    } finally {
      setBusyId(null);
    }
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    const priceNum = Number(newPrice);
    const stockNum = Number(newStock);
    const lowNum = Number(newLowThreshold);
    if (!newName.trim() || Number.isNaN(priceNum) || priceNum <= 0) {
      setFeedback({ type: 'err', text: lang === 'id' ? 'Masukkan nama produk dan harga valid di atas 0.' : 'Enter a valid product name and price above $0.' });
      return;
    }
    setBusyId('create');
    try {
      await onCreateProduct({
        name: newName.trim(),
        description: newDesc.trim() || (lang === 'id' ? 'Panen segar langsung dari kebun lokal.' : 'Fresh local harvest sourced directly from our farm.'),
        category: newCat,
        farmId: newFarmId,
        price: priceNum,
        unit: newUnit.trim() || 'unit',
        stock: Math.max(0, Math.round(stockNum || 0)),
        lowStockThreshold: Math.max(0, Math.round(lowNum || 5)),
        originLabel: newOrigin.trim() || 'Local farm',
      });
      setNewName('');
      setNewDesc('');
      setShowAddForm(false);
      setFeedback({ type: 'ok', text: lang === 'id' ? 'Produk ditambahkan dan langsung tayang di Pasar.' : 'Product added and synced to the Sukari storefront.' });
    } catch (err) {
      setFeedback({ type: 'err', text: err instanceof Error ? err.message : 'Could not create product.' });
    } finally {
      setBusyId(null);
    }
  };

  const handleRunPayout = async () => {
    setBusyId('payout');
    setFeedback(null);
    try {
      await onRunAutomatedPayout(selectedPayoutFarm);
      setFeedback({ type: 'ok', text: lang === 'id' ? 'Pencairan otomatis selesai dan tercatat.' : 'Automated payout settled and recorded to ledger.' });
    } catch (err) {
      setFeedback({ type: 'err', text: err instanceof Error ? err.message : 'Unable to execute payout.' });
    } finally {
      setBusyId(null);
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = bankLast4.replace(/\D/g, '').slice(-4).padStart(4, '0');
    setBusyId('settings');
    setFeedback(null);
    try {
      await onUpdatePayoutSettings({
        payoutSchedule: schedule,
        autoPayoutEnabled: autoEnabled,
        bankLast4: cleaned,
      });
      setBankLast4(cleaned);
      setFeedback({ type: 'ok', text: lang === 'id' ? 'Jadwal pencairan otomatis diperbarui.' : 'Automated payout schedule updated.' });
    } catch (err) {
      setFeedback({ type: 'err', text: err instanceof Error ? err.message : 'Failed to save settings.' });
    } finally {
      setBusyId(null);
    }
  };

  const handleExportCsv = () => {
    const header = 'Reference,Farm,Orders,Gross,PlatformFee,NetAmount,Schedule,Status,Period\n';
    const rows = payouts
      .map(
        (p) =>
          `${p.referenceCode},"${p.farmName}",${p.orderCount},${p.amount.toFixed(2)},${p.platformFee.toFixed(2)},${p.netAmount.toFixed(2)},${p.schedule},${p.status},"${p.periodLabel}"`,
      )
      .join('\n');
    const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'sukari-farmer-payouts.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="bg-[#F6F8FB] min-h-[calc(100vh-64px)]">
      <div className="max-w-[1320px] mx-auto px-5 md:px-8 py-9">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-[#E2E7EF]">
          <div>
            <p className="text-xs font-medium text-[#B8860B] mb-1">{t.vendorKicker}</p>
            <h1 className="font-display text-3xl font-bold tracking-tight text-[#0D1117]">
              {t.vendorTitle}
            </h1>
            <p className="text-sm text-slate-600 mt-1">{t.vendorSubtitle}</p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {!isAuthenticated ? (
              <button
                onClick={onSignIn}
                className="inline-flex items-center gap-2 bg-[#0D1117] hover:bg-[#1348B8] text-white text-sm font-medium px-4 py-2.5 transition-colors cursor-pointer whitespace-nowrap"
              >
                <LogIn className="w-4 h-4" />
                {t.signInManageFarm}
              </button>
            ) : isUsingSeedPreview ? (
              <button
                onClick={onSeedCatalog}
                disabled={seeding}
                className="inline-flex items-center gap-2 bg-[#B8860B] hover:bg-[#9E7308] text-white text-sm font-medium px-4 py-2.5 transition-colors cursor-pointer whitespace-nowrap disabled:opacity-60"
              >
                <RefreshCw className={`w-4 h-4 ${seeding ? 'animate-spin' : ''}`} />
                {seeding ? t.syncingCatalog : t.syncStarterCatalog}
              </button>
            ) : null}

            <button
              onClick={() => {
                setActiveTab('inventory');
                setShowAddForm(true);
              }}
              className="inline-flex items-center gap-1.5 bg-[#1348B8] hover:bg-[#0E3790] text-white text-sm font-medium px-4 py-2.5 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              {t.addProduct}
            </button>
          </div>
        </div>

        <div className="flex items-center gap-6 border-b border-[#E2E7EF] mb-7 overflow-x-auto">
          {[
            { id: 'analytics' as VendorTab, label: t.tabAnalytics },
            { id: 'inventory' as VendorTab, label: t.tabInventory(vendorProducts.length) },
            { id: 'payouts' as VendorTab, label: t.tabPayouts(payouts.length) },
          ].map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`py-3.5 text-sm font-medium border-b-2 -mb-[1px] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'border-[#1348B8] text-[#1348B8]'
                    : 'border-transparent text-slate-600 hover:text-[#0D1117]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {feedback && (
          <div
            className={`mb-6 px-4 py-3 text-sm border ${
              feedback.type === 'ok'
                ? 'bg-[#EEF3FC] border-[#C7D7F5] text-[#0E3790]'
                : 'bg-[#FDF2F3] border-[#F5C6CB] text-[#C81E2B]'
            }`}
          >
            {feedback.text}
          </div>
        )}

        <div className="grid grid-cols-2 lg:grid-cols-4 bg-white border border-[#E2E7EF] divide-y lg:divide-y-0 lg:divide-x divide-[#E2E7EF] mb-7">
          <div className="p-5">
            <p className="text-xs text-slate-500 mb-1">{t.kpiGrossRev}</p>
            <p className="font-mono text-2xl font-semibold tabular-nums text-[#0D1117]">
              ${totalRevenue.toFixed(2)}
            </p>
            <p className="text-xs text-slate-500 mt-1">{t.ordersLogged(vendorOrders.length)}</p>
          </div>
          <div className="p-5">
            <p className="text-xs text-slate-500 mb-1">{t.kpiReadyPayout}</p>
            <p className="font-mono text-2xl font-semibold tabular-nums text-[#B8860B]">
              ${(unsettledGross * (1 - PLATFORM_FEE_RATE)).toFixed(2)}
            </p>
            <p className="text-xs text-slate-500 mt-1">{t.unsettledOrders(unsettledOrders.length)}</p>
          </div>
          <div className="p-5">
            <p className="text-xs text-slate-500 mb-1">{t.kpiTotalPaid}</p>
            <p className="font-mono text-2xl font-semibold tabular-nums text-[#1348B8]">
              ${totalPaidOut.toFixed(2)}
            </p>
            <p className="text-xs text-slate-500 mt-1">
              {t.schedulePrefix}: {t.cadenceLabels[schedule]}
            </p>
          </div>
          <div className="p-5">
            <p className="text-xs text-slate-500 mb-1">{t.kpiLowSkus}</p>
            <p
              className={`font-mono text-2xl font-semibold tabular-nums ${
                lowStockItems.length > 0 ? 'text-[#C81E2B]' : 'text-[#0D1117]'
              }`}
            >
              {lowStockItems.length}
            </p>
            <p className="text-xs text-slate-500 mt-1">{t.belowThreshold}</p>
          </div>
        </div>

        {activeTab === 'analytics' && (
          <div className="space-y-7">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-7 bg-white border border-[#E2E7EF] p-6">
                <div className="flex items-center justify-between mb-5">
                  <div>
                    <h2 className="font-display text-lg font-semibold text-[#0D1117]">
                      {t.revTrendTitle}
                    </h2>
                    <p className="text-xs text-slate-500">{t.revTrendSubtitle}</p>
                  </div>
                  <span className="font-mono text-xs text-[#1348B8] tabular-nums">USD</span>
                </div>
                <div className="h-72 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={revenueSeries} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                      <defs>
                        <linearGradient id="sukariBlueFill" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#1348B8" stopOpacity={0.22} />
                          <stop offset="95%" stopColor="#1348B8" stopOpacity={0.01} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid stroke="#E2E7EF" strokeDasharray="3 3" vertical={false} />
                      <XAxis dataKey="day" tick={{ fontSize: 12, fill: '#475569' }} axisLine={false} tickLine={false} />
                      <YAxis tick={{ fontSize: 12, fill: '#475569' }} axisLine={false} tickLine={false} tickFormatter={(v) => `$${v}`} />
                      <Tooltip
                        formatter={(val: unknown) => [`$${Number(val).toFixed(2)}`, 'Revenue']}
                        contentStyle={{ border: '1px solid #E2E7EF', borderRadius: 0, fontSize: 12 }}
                      />
                      <Area type="monotone" dataKey="revenue" stroke="#1348B8" strokeWidth={2.5} fill="url(#sukariBlueFill)" />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="lg:col-span-5 bg-white border border-[#E2E7EF] p-6">
                <div className="flex items-center justify-between mb-5">
                  <div>
                    <h2 className="font-display text-lg font-semibold text-[#0D1117]">
                      {t.invValueTitle}
                    </h2>
                    <p className="text-xs text-slate-500">{t.invValueSubtitle}</p>
                  </div>
                  <span className="font-mono text-xs text-[#B8860B] tabular-nums">{t.liveStockBadge}</span>
                </div>
                <div className="h-72 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={categoryChartData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                      <CartesianGrid stroke="#E2E7EF" strokeDasharray="3 3" vertical={false} />
                      <XAxis dataKey="category" tick={{ fontSize: 11, fill: '#475569' }} axisLine={false} tickLine={false} />
                      <YAxis tick={{ fontSize: 12, fill: '#475569' }} axisLine={false} tickLine={false} tickFormatter={(v) => `$${v}`} />
                      <Tooltip
                        formatter={(val: unknown) => [`$${Number(val).toFixed(2)}`, 'Value']}
                        contentStyle={{ border: '1px solid #E2E7EF', borderRadius: 0, fontSize: 12 }}
                      />
                      <Bar dataKey="inventoryValue" fill="#D4A017" radius={[0, 0, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>

            <div className="bg-white border border-[#E2E7EF]">
              <div className="px-6 py-4 border-b border-[#E2E7EF] flex items-center justify-between">
                <div>
                  <h2 className="font-display text-lg font-semibold text-[#0D1117]">{t.restockQueueTitle}</h2>
                  <p className="text-xs text-slate-500">{t.restockQueueSubtitle}</p>
                </div>
                <button
                  onClick={() => setActiveTab('inventory')}
                  className="text-xs font-medium text-[#1348B8] hover:underline cursor-pointer"
                >
                  {t.openFullInventory}
                </button>
              </div>
              {lowStockItems.length === 0 ? (
                <div className="p-8 text-sm text-slate-600">{t.allStockHealthy}</div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="bg-[#F6F8FB] text-left text-xs text-slate-500 border-b border-[#E2E7EF]">
                      <tr>
                        <th className="py-3 px-6 font-medium">{t.thProduct}</th>
                        <th className="py-3 px-4 font-medium">{t.thFarm}</th>
                        <th className="py-3 px-4 font-medium text-right">{t.thStock}</th>
                        <th className="py-3 px-4 font-medium text-right">{t.thThreshold}</th>
                        <th className="py-3 px-6 font-medium text-right">{t.thAction}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E2E7EF]">
                      {lowStockItems.map((item) => (
                        <tr key={item.id} className="hover:bg-[#F6F8FB]/70">
                          <td className="py-3 px-6 font-medium text-[#0D1117]">{item.name}</td>
                          <td className="py-3 px-4 text-slate-600">{item.farmName}</td>
                          <td className="py-3 px-4 text-right font-mono tabular-nums text-[#C81E2B] font-semibold">
                            {item.stock}
                          </td>
                          <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-500">
                            {item.lowStockThreshold}
                          </td>
                          <td className="py-3 px-6 text-right">
                            <button
                              onClick={() => handleStockStep(item, 25)}
                              disabled={busyId === item.id}
                              className="px-3 py-1.5 bg-[#0D1117] hover:bg-[#1348B8] text-white text-xs font-medium cursor-pointer disabled:opacity-50"
                            >
                              {t.restockPlus25}
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'inventory' && (
          <div className="space-y-6">
            {showAddForm && (
              <form onSubmit={handleCreateSubmit} className="bg-white border border-[#E2E7EF] p-6">
                <div className="flex items-center justify-between mb-5">
                  <h2 className="font-display text-lg font-semibold text-[#0D1117]">{t.addSkuTitle}</h2>
                  <button type="button" onClick={() => setShowAddForm(false)} className="text-xs text-slate-500 hover:text-[#0D1117] cursor-pointer">
                    {t.cancel}
                  </button>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">{t.productName}</label>
                    <input type="text" required value={newName} onChange={(e) => setNewName(e.target.value)} maxLength={120} placeholder={t.productNamePh} className="w-full px-3 py-2 text-sm border border-[#E2E7EF] focus:outline-none focus:border-[#1348B8]" />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">{t.thCategory}</label>
                    <select value={newCat} onChange={(e) => setNewCat(e.target.value as ProductCategory)} className="w-full px-3 py-2 text-sm border border-[#E2E7EF] bg-white focus:outline-none focus:border-[#1348B8]">
                      {(['produce', 'fruits', 'dairy', 'bakery', 'protein'] as ProductCategory[]).map((c) => (
                        <option key={c} value={c}>{t.categories[c]}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">{t.localFarm}</label>
                    <select value={newFarmId} onChange={(e) => setNewFarmId(e.target.value)} className="w-full px-3 py-2 text-sm border border-[#E2E7EF] bg-white focus:outline-none focus:border-[#1348B8]">
                      {farms.map((f) => (
                        <option key={f.id} value={f.id}>{f.name}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">{t.priceUsd}</label>
                    <input type="number" step="0.01" min="0.1" required value={newPrice} onChange={(e) => setNewPrice(e.target.value)} className="w-full px-3 py-2 text-sm border border-[#E2E7EF] font-mono focus:outline-none focus:border-[#1348B8]" />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">{t.unitSize}</label>
                    <input type="text" value={newUnit} onChange={(e) => setNewUnit(e.target.value)} maxLength={40} className="w-full px-3 py-2 text-sm border border-[#E2E7EF] focus:outline-none focus:border-[#1348B8]" />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">{t.initialStock}</label>
                      <input type="number" min="0" value={newStock} onChange={(e) => setNewStock(e.target.value)} className="w-full px-3 py-2 text-sm border border-[#E2E7EF] font-mono focus:outline-none focus:border-[#1348B8]" />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">{t.lowAlert}</label>
                      <input type="number" min="0" value={newLowThreshold} onChange={(e) => setNewLowThreshold(e.target.value)} className="w-full px-3 py-2 text-sm border border-[#E2E7EF] font-mono focus:outline-none focus:border-[#1348B8]" />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">{t.harvestNote}</label>
                    <input type="text" value={newOrigin} onChange={(e) => setNewOrigin(e.target.value)} maxLength={80} className="w-full px-3 py-2 text-sm border border-[#E2E7EF] focus:outline-none focus:border-[#1348B8]" />
                  </div>
                  <div className="md:col-span-2">
                    <label className="block text-xs font-medium text-slate-600 mb-1">{t.description}</label>
                    <input type="text" value={newDesc} onChange={(e) => setNewDesc(e.target.value)} maxLength={400} placeholder={t.descriptionPh} className="w-full px-3 py-2 text-sm border border-[#E2E7EF] focus:outline-none focus:border-[#1348B8]" />
                  </div>
                </div>
                <div className="flex justify-end gap-3">
                  <button type="submit" disabled={busyId === 'create'} className="px-5 py-2.5 bg-[#1348B8] hover:bg-[#0E3790] text-white text-sm font-medium cursor-pointer disabled:opacity-60">
                    {busyId === 'create' ? t.saving : t.publishStorefront}
                  </button>
                </div>
              </form>
            )}

            <div className="bg-white border border-[#E2E7EF] overflow-x-auto">
              <table className="w-full text-sm min-w-[760px]">
                <thead className="bg-[#F6F8FB] border-b border-[#E2E7EF] text-left text-xs text-slate-500">
                  <tr>
                    <th className="py-3 px-5 font-medium">{t.thSku}</th>
                    <th className="py-3 px-4 font-medium">{t.thCategory}</th>
                    <th className="py-3 px-4 font-medium text-right">{t.thPrice}</th>
                    <th className="py-3 px-4 font-medium text-center">{t.thLiveStock}</th>
                    <th className="py-3 px-4 font-medium">{t.thStatus}</th>
                    <th className="py-3 px-5 font-medium text-right">{t.thControls}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E7EF]">
                  {vendorProducts.map((product) => {
                    const low = product.stock <= product.lowStockThreshold;
                    return (
                      <tr key={product.id} className="hover:bg-[#F6F8FB]/70">
                        <td className="py-3.5 px-5">
                          <div className="flex items-center gap-3">
                            <img src={product.imageUrl || IMAGE_ASSETS.produce} alt={product.name} referrerPolicy="no-referrer" className="w-10 h-10 object-cover border border-[#E2E7EF] shrink-0" />
                            <div>
                              <p className="font-medium text-[#0D1117]">{product.name}</p>
                              <p className="text-xs text-slate-500">{product.farmName} · {product.unit}</p>
                            </div>
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-slate-600">{t.categories[product.category]}</td>
                        <td className="py-3.5 px-4 text-right font-mono tabular-nums text-[#0D1117]">${product.price.toFixed(2)}</td>
                        <td className="py-3.5 px-4">
                          <div className="flex items-center justify-center gap-1.5">
                            <button onClick={() => handleStockStep(product, -1)} disabled={busyId === product.id || product.stock <= 0} aria-label={`-1 ${product.name}`} className="w-7 h-7 border border-[#E2E7EF] flex items-center justify-center hover:bg-[#F6F8FB] cursor-pointer disabled:opacity-40">
                              <Minus className="w-3 h-3" />
                            </button>
                            <span className={`w-10 text-center font-mono text-sm font-semibold tabular-nums ${low ? 'text-[#C81E2B]' : 'text-[#0D1117]'}`}>
                              {product.stock}
                            </span>
                            <button onClick={() => handleStockStep(product, 1)} disabled={busyId === product.id} aria-label={`+1 ${product.name}`} className="w-7 h-7 border border-[#E2E7EF] flex items-center justify-center hover:bg-[#F6F8FB] cursor-pointer disabled:opacity-40">
                              <Plus className="w-3 h-3" />
                            </button>
                            <button onClick={() => handleStockStep(product, 10)} disabled={busyId === product.id} className="ml-1 px-2 py-1 text-[11px] font-mono border border-[#E2E7EF] hover:border-[#1348B8] hover:text-[#1348B8] cursor-pointer">
                              +10
                            </button>
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-xs">
                          <span className={product.isActive ? (low ? 'text-[#C81E2B] font-medium' : 'text-[#1348B8] font-medium') : 'text-slate-400'}>
                            {!product.isActive ? t.statusPaused : product.stock === 0 ? t.outOfStock : low ? t.statusLow : t.statusInStock}
                          </span>
                        </td>
                        <td className="py-3.5 px-5 text-right">
                          <div className="inline-flex items-center gap-3">
                            <button onClick={() => onToggleActive(product)} className="text-xs font-medium text-slate-600 hover:text-[#1348B8] cursor-pointer">
                              {product.isActive ? t.pauseBtn : t.activateBtn}
                            </button>
                            <button onClick={() => onDeleteProduct(product)} aria-label={`Delete ${product.name}`} className="text-slate-400 hover:text-[#C81E2B] cursor-pointer">
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {activeTab === 'payouts' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-5 space-y-6">
              <div className="bg-[#0D1117] text-white p-6">
                <p className="text-xs text-[#F0C44B] font-medium mb-1">{t.instantSettlement}</p>
                <h2 className="font-display text-xl font-bold mb-4">{t.runAutoPayout}</h2>
                <div className="space-y-4">
                  <div>
                    <label className="block text-xs text-slate-400 mb-1.5">{t.selectFarmAccount}</label>
                    <select value={selectedPayoutFarm} onChange={(e) => setSelectedPayoutFarm(e.target.value)} className="w-full px-3 py-2 text-sm bg-[#161B22] border border-slate-700 text-white focus:outline-none focus:border-[#D4A017]">
                      {farms.map((f) => (
                        <option key={f.id} value={f.id}>{f.name}</option>
                      ))}
                    </select>
                  </div>
                  <div className="border-y border-slate-800 py-4 space-y-2 text-xs">
                    <div className="flex justify-between text-slate-300">
                      <span>{t.eligibleOrders}</span>
                      <span className="font-mono tabular-nums">{unsettledOrders.length}</span>
                    </div>
                    <div className="flex justify-between text-slate-300">
                      <span>{t.grossSubtotal}</span>
                      <span className="font-mono tabular-nums">${unsettledGross.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between text-slate-400">
                      <span>{t.platformFee}</span>
                      <span className="font-mono tabular-nums">-${(unsettledGross * PLATFORM_FEE_RATE).toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between text-base font-semibold text-[#F0C44B] pt-2">
                      <span>{t.netTransfer}</span>
                      <span className="font-mono tabular-nums">${(unsettledGross * (1 - PLATFORM_FEE_RATE)).toFixed(2)}</span>
                    </div>
                  </div>
                  <button onClick={handleRunPayout} disabled={busyId === 'payout' || !isAuthenticated || unsettledOrders.length === 0} className="w-full py-3 bg-[#D4A017] hover:bg-[#B8860B] text-[#0D1117] text-sm font-semibold transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed">
                    {busyId === 'payout'
                      ? t.settlingPayout
                      : unsettledOrders.length === 0
                        ? t.noUnsettled
                        : t.settleNow((unsettledGross * (1 - PLATFORM_FEE_RATE)).toFixed(2))}
                  </button>
                  {!isAuthenticated && <p className="text-[11px] text-slate-400">{t.signInPayoutHint}</p>}
                </div>
              </div>

              <form onSubmit={handleSaveSettings} className="bg-white border border-[#E2E7EF] p-6 space-y-4">
                <h3 className="font-display text-lg font-semibold text-[#0D1117]">{t.autoScheduleTitle}</h3>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1.5">{t.payoutCadence}</label>
                  <div className="grid grid-cols-3 gap-2">
                    {(['daily', 'weekly', 'biweekly'] as PayoutSchedule[]).map((cadence) => (
                      <button key={cadence} type="button" onClick={() => setSchedule(cadence)} className={`py-2 text-xs font-medium border cursor-pointer ${schedule === cadence ? 'border-[#1348B8] bg-[#EEF3FC] text-[#1348B8]' : 'border-[#E2E7EF] text-slate-600'}`}>
                        {t.cadenceLabels[cadence]}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">{t.bankLast4Label}</label>
                  <input type="text" value={bankLast4} onChange={(e) => setBankLast4(e.target.value.replace(/\D/g, '').slice(0, 4))} maxLength={4} className="w-full px-3 py-2 text-sm border border-[#E2E7EF] font-mono tabular-nums focus:outline-none focus:border-[#1348B8]" />
                </div>
                <label className="flex items-center gap-2.5 text-sm text-[#0D1117] cursor-pointer">
                  <input type="checkbox" checked={autoEnabled} onChange={(e) => setAutoEnabled(e.target.checked)} className="w-4 h-4 accent-[#1348B8]" />
                  {t.enableAutoSweeps}
                </label>
                <button type="submit" disabled={busyId === 'settings' || !isAuthenticated} className="w-full py-2.5 bg-[#0D1117] hover:bg-[#1348B8] text-white text-sm font-medium transition-colors cursor-pointer disabled:opacity-50">
                  {t.saveSchedule}
                </button>
              </form>
            </div>

            <div className="lg:col-span-7 bg-white border border-[#E2E7EF] flex flex-col">
              <div className="px-6 py-4 border-b border-[#E2E7EF] flex items-center justify-between gap-4">
                <div>
                  <h2 className="font-display text-lg font-semibold text-[#0D1117]">{t.payoutLedgerTitle}</h2>
                  <p className="text-xs text-slate-500">{t.payoutLedgerSubtitle}</p>
                </div>
                <button onClick={handleExportCsv} disabled={payouts.length === 0} className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-[#E2E7EF] hover:border-[#1348B8] text-[#0D1117] cursor-pointer disabled:opacity-40 whitespace-nowrap">
                  <Download className="w-3.5 h-3.5" />
                  {t.exportCsv}
                </button>
              </div>
              {payouts.length === 0 ? (
                <div className="p-10 text-center flex-1 flex flex-col justify-center">
                  <p className="font-display text-lg font-semibold text-[#0D1117] mb-1">{t.noPayoutsTitle}</p>
                  <p className="text-sm text-slate-600">{t.noPayoutsHint}</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm min-w-[600px]">
                    <thead className="bg-[#F6F8FB] border-b border-[#E2E7EF] text-left text-xs text-slate-500">
                      <tr>
                        <th className="py-3 px-5 font-medium">{t.thReference}</th>
                        <th className="py-3 px-4 font-medium">{t.thFarm}</th>
                        <th className="py-3 px-4 font-medium text-right">{t.thOrders}</th>
                        <th className="py-3 px-4 font-medium text-right">{t.thNetTransfer}</th>
                        <th className="py-3 px-5 font-medium">{t.thStatus}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E2E7EF]">
                      {payouts.map((p) => (
                        <tr key={p.id} className="hover:bg-[#F6F8FB]/70">
                          <td className="py-3.5 px-5">
                            <p className="font-mono text-xs font-semibold text-[#0D1117]">{p.referenceCode}</p>
                            <p className="text-xs text-slate-500">•••• {p.bankLast4}</p>
                          </td>
                          <td className="py-3.5 px-4">
                            <p className="text-[#0D1117]">{p.farmName}</p>
                            <p className="text-xs text-slate-500">{p.periodLabel}</p>
                          </td>
                          <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-600">{p.orderCount}</td>
                          <td className="py-3.5 px-4 text-right font-mono font-semibold tabular-nums text-[#0D1117]">${p.netAmount.toFixed(2)}</td>
                          <td className="py-3.5 px-5 text-xs font-medium text-[#1348B8]">{t.payoutStatus[p.status]}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
