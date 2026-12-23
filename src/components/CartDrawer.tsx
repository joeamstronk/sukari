import { useState } from 'react';
import { CheckCircle2, LogIn, Minus, Plus, Trash2, X } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import { CartItem, DELIVERY_ZONES, PaymentMethod } from '../types/market';

interface CartDrawerProps {
  open: boolean;
  onClose: () => void;
  cart: CartItem[];
  onUpdateQty: (productId: string, delta: number) => void;
  onRemoveItem: (productId: string) => void;
  selectedZone: string;
  onZoneChange: (zone: string) => void;
  isAuthenticated: boolean;
  onSignIn: () => void;
  onCheckout: (details: {
    zone: string;
    addressLabel: string;
    paymentMethod: PaymentMethod;
  }) => Promise<string[]>;
}

export function CartDrawer({
  open,
  onClose,
  cart,
  onUpdateQty,
  onRemoveItem,
  selectedZone,
  onZoneChange,
  isAuthenticated,
  onSignIn,
  onCheckout,
}: CartDrawerProps) {
  const { t } = useLanguage();
  const zoneMeta = DELIVERY_ZONES.find((z) => z.name === selectedZone) || DELIVERY_ZONES[0];
  const [address, setAddress] = useState(zoneMeta.sampleAddress);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('instant_pay');
  const [submitting, setSubmitting] = useState(false);
  const [confirmedOrders, setConfirmedOrders] = useState<string[] | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!open) return null;

  const subtotal = cart.reduce((sum, item) => sum + item.product.price * item.qty, 0);
  const freeDeliveryThreshold = 35;
  const deliveryFee = cart.length === 0 || subtotal >= freeDeliveryThreshold ? 0 : zoneMeta.fee;
  const total = subtotal + deliveryFee;
  const uniqueFarms = Array.from(new Set(cart.map((c) => c.product.farmName)));

  const handleZoneChange = (zoneName: string) => {
    onZoneChange(zoneName);
    const found = DELIVERY_ZONES.find((z) => z.name === zoneName);
    if (found) setAddress(found.sampleAddress);
  };

  const handlePlaceOrder = async () => {
    setErrorMsg(null);
    if (!address.trim()) {
      setErrorMsg(t.enterAddressError);
      return;
    }
    setSubmitting(true);
    try {
      const orderNumbers = await onCheckout({
        zone: selectedZone,
        addressLabel: address.trim(),
        paymentMethod,
      });
      setConfirmedOrders(orderNumbers);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : t.placeOrderError);
    } finally {
      setSubmitting(false);
    }
  };

  const handleClose = () => {
    setConfirmedOrders(null);
    setErrorMsg(null);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label={t.yourBag}>
      <div className="fixed inset-0 bg-[#0D1117]/50" onClick={handleClose} />
      <aside className="relative w-full max-w-md bg-white h-full flex flex-col border-l border-[#E2E7EF]">
        <div className="px-6 py-4 border-b border-[#E2E7EF] flex items-center justify-between">
          <div>
            <h2 className="font-display text-xl font-bold text-[#0D1117]">{t.yourBag}</h2>
            <p className="text-xs text-slate-500">{t.bagMeta(cart.length, uniqueFarms.length)}</p>
          </div>
          <button
            onClick={handleClose}
            aria-label={t.cancel}
            className="w-9 h-9 flex items-center justify-center text-slate-600 hover:bg-[#F6F8FB] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {confirmedOrders ? (
          <div className="p-8 flex-1 flex flex-col justify-center text-center">
            <CheckCircle2 className="w-12 h-12 text-[#1348B8] mx-auto mb-4" />
            <h3 className="font-display text-2xl font-bold text-[#0D1117] mb-2">{t.orderConfirmed}</h3>
            <p className="text-sm text-slate-600 mb-5">{t.orderConfirmedHint}</p>
            <div className="border border-[#E2E7EF] bg-[#F6F8FB] p-4 mb-6 text-left space-y-1.5">
              <p className="text-xs text-slate-500">{t.orderNumbers}</p>
              {confirmedOrders.map((num) => (
                <p key={num} className="font-mono text-sm font-semibold text-[#0D1117]">
                  {num}
                </p>
              ))}
              <p className="text-xs text-slate-500 pt-2">
                {t.zoneLabel}: {selectedZone} · {address}
              </p>
            </div>
            <button
              onClick={handleClose}
              className="w-full py-3 bg-[#1348B8] hover:bg-[#0E3790] text-white text-sm font-medium transition-colors cursor-pointer"
            >
              {t.done}
            </button>
          </div>
        ) : cart.length === 0 ? (
          <div className="p-8 flex-1 flex flex-col items-center justify-center text-center">
            <p className="font-display text-lg font-semibold text-[#0D1117] mb-2">{t.bagEmpty}</p>
            <p className="text-sm text-slate-600 mb-6">{t.bagEmptyHint}</p>
            <button
              onClick={handleClose}
              className="px-5 py-2.5 bg-[#0D1117] text-white text-sm font-medium hover:bg-[#1348B8] transition-colors cursor-pointer"
            >
              {t.browseHarvest}
            </button>
          </div>
        ) : (
          <>
            <div className="flex-1 overflow-y-auto px-6 py-4 divide-y divide-[#E2E7EF]">
              {cart.map(({ product, qty }) => (
                <div key={product.id} className="py-4 flex gap-3.5">
                  <img
                    src={product.imageUrl}
                    alt={product.name}
                    referrerPolicy="no-referrer"
                    className="w-16 h-16 object-cover bg-[#F6F8FB] border border-[#E2E7EF] shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[#0D1117] truncate">{product.name}</p>
                        <p className="text-xs text-slate-500">
                          {product.farmName} · {product.unit}
                        </p>
                      </div>
                      <button
                        onClick={() => onRemoveItem(product.id)}
                        aria-label={`Remove ${product.name}`}
                        className="text-slate-400 hover:text-[#C81E2B] cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    <div className="mt-2.5 flex items-center justify-between">
                      <div className="inline-flex items-center border border-[#E2E7EF]">
                        <button
                          onClick={() => onUpdateQty(product.id, -1)}
                          aria-label={`-1 ${product.name}`}
                          className="w-7 h-7 flex items-center justify-center hover:bg-[#F6F8FB] cursor-pointer"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="w-7 text-center font-mono text-xs tabular-nums font-medium">
                          {qty}
                        </span>
                        <button
                          onClick={() => onUpdateQty(product.id, 1)}
                          disabled={qty >= product.stock}
                          aria-label={`+1 ${product.name}`}
                          className="w-7 h-7 flex items-center justify-center hover:bg-[#F6F8FB] disabled:opacity-40 cursor-pointer"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>
                      <span className="font-mono text-sm font-semibold tabular-nums text-[#0D1117]">
                        ${(product.price * qty).toFixed(2)}
                      </span>
                    </div>
                  </div>
                </div>
              ))}

              <div className="pt-5 space-y-4">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1.5">{t.deliveryZone}</label>
                  <select
                    value={selectedZone}
                    onChange={(e) => handleZoneChange(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-[#E2E7EF] bg-white focus:outline-none focus:border-[#1348B8]"
                  >
                    {DELIVERY_ZONES.map((z) => (
                      <option key={z.name} value={z.name}>
                        {z.name} ({t.standardFee(z.fee.toFixed(2))})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1.5">{t.streetAddress}</label>
                  <input
                    type="text"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    maxLength={180}
                    className="w-full px-3 py-2 text-sm border border-[#E2E7EF] bg-white focus:outline-none focus:border-[#1348B8]"
                    placeholder={t.addressPlaceholder}
                  />
                </div>

                <div>
                  <p className="text-xs font-medium text-slate-600 mb-1.5">{t.paymentMethod}</p>
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { id: 'instant_pay' as PaymentMethod, label: t.instantPay },
                      { id: 'card' as PaymentMethod, label: t.card },
                      { id: 'cod' as PaymentMethod, label: t.cod },
                    ].map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setPaymentMethod(opt.id)}
                        className={`py-2 px-2 text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                          paymentMethod === opt.id
                            ? 'border-[#1348B8] bg-[#EEF3FC] text-[#1348B8]'
                            : 'border-[#E2E7EF] text-slate-600 hover:border-slate-400'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            <div className="border-t border-[#E2E7EF] bg-[#F6F8FB] px-6 py-5 space-y-2.5">
              <div className="flex justify-between text-xs text-slate-600">
                <span>{t.subtotal}</span>
                <span className="font-mono tabular-nums">${subtotal.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-xs text-slate-600">
                <span>
                  {t.expressDelivery} {subtotal >= freeDeliveryThreshold ? t.freeOver35 : ''}
                </span>
                <span className="font-mono tabular-nums">
                  {deliveryFee === 0 ? t.free : `$${deliveryFee.toFixed(2)}`}
                </span>
              </div>
              <div className="flex justify-between text-base font-bold text-[#0D1117] pt-2 border-t border-[#E2E7EF]">
                <span>{t.total}</span>
                <span className="font-mono tabular-nums">${total.toFixed(2)}</span>
              </div>

              {errorMsg && (
                <p className="text-xs text-[#C81E2B] bg-[#FDF2F3] border border-[#F5C6CB] px-3 py-2">
                  {errorMsg}
                </p>
              )}

              {isAuthenticated ? (
                <button
                  onClick={handlePlaceOrder}
                  disabled={submitting}
                  className="w-full py-3 bg-[#1348B8] hover:bg-[#0E3790] disabled:opacity-60 text-white text-sm font-medium transition-colors cursor-pointer"
                >
                  {submitting ? t.confirmingOrder : t.placeOrder(total.toFixed(2))}
                </button>
              ) : (
                <button
                  onClick={onSignIn}
                  className="w-full py-3 bg-[#0D1117] hover:bg-[#1348B8] text-white text-sm font-medium transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <LogIn className="w-4 h-4" />
                  {t.signInToCheckout}
                </button>
              )}
              <p className="text-[11px] text-slate-500 text-center">{t.splitOrderHint}</p>
            </div>
          </>
        )}
      </aside>
    </div>
  );
}
