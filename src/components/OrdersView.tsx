import { LogIn, PackageCheck } from 'lucide-react';
import { AppView, ORDER_STATUS_META, Order, OrderStatus } from '../types/market';

interface OrdersViewProps {
  orders: Order[];
  isAuthenticated: boolean;
  onSignIn: () => void;
  onNavigate: (view: AppView) => void;
  onAdvanceStatus: (order: Order, nextStatus: OrderStatus) => Promise<void>;
}

const STEPS: OrderStatus[] = ['placed', 'packed', 'out_for_delivery', 'delivered'];

export function OrdersView({
  orders,
  isAuthenticated,
  onSignIn,
  onNavigate,
  onAdvanceStatus,
}: OrdersViewProps) {
  return (
    <div className="bg-[#F6F8FB] min-h-[calc(100vh-64px)]">
      <div className="max-w-[1320px] mx-auto px-5 md:px-8 py-9">
        <div className="pb-6 border-b border-[#E2E7EF] mb-7 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-[#1348B8] mb-1">Fulfillment tracking</p>
            <h1 className="font-display text-3xl font-bold tracking-tight text-[#0D1117]">
              Orders
            </h1>
            <p className="text-sm text-slate-600 mt-1">
              Track live cold-chain status, assigned stops, and farmer payout readiness.
            </p>
          </div>
          <button
            onClick={() => onNavigate('market')}
            className="px-4 py-2 bg-[#0D1117] hover:bg-[#1348B8] text-white text-sm font-medium transition-colors cursor-pointer whitespace-nowrap"
          >
            Continue Shopping
          </button>
        </div>

        {!isAuthenticated ? (
          <div className="bg-white border border-[#E2E7EF] p-12 text-center max-w-lg mx-auto">
            <PackageCheck className="w-10 h-10 text-[#1348B8] mx-auto mb-3" />
            <h2 className="font-display text-xl font-bold text-[#0D1117] mb-2">
              Sign in to view your orders
            </h2>
            <p className="text-sm text-slate-600 mb-6">
              Your orders and farm fulfillment updates are securely tied to your account.
            </p>
            <button
              onClick={onSignIn}
              className="inline-flex items-center gap-2 bg-[#1348B8] hover:bg-[#0E3790] text-white text-sm font-medium px-5 py-2.5 transition-colors cursor-pointer"
            >
              <LogIn className="w-4 h-4" />
              Sign in with Google
            </button>
          </div>
        ) : orders.length === 0 ? (
          <div className="bg-white border border-[#E2E7EF] p-12 text-center max-w-lg mx-auto">
            <PackageCheck className="w-10 h-10 text-slate-400 mx-auto mb-3" />
            <h2 className="font-display text-xl font-bold text-[#0D1117] mb-2">
              No orders placed yet
            </h2>
            <p className="text-sm text-slate-600 mb-6">
              Place your first grocery order from the Sukari harvest catalog to see live tracking and payouts in action.
            </p>
            <button
              onClick={() => onNavigate('market')}
              className="px-5 py-2.5 bg-[#1348B8] hover:bg-[#0E3790] text-white text-sm font-medium transition-colors cursor-pointer"
            >
              Shop Harvest
            </button>
          </div>
        ) : (
          <div className="space-y-5">
            {orders.map((order) => {
              const currentIdx = STEPS.indexOf(order.status);
              const nextStatus = currentIdx >= 0 && currentIdx < STEPS.length - 1 ? STEPS[currentIdx + 1] : null;
              const statusMeta = ORDER_STATUS_META[order.status];

              return (
                <article key={order.id} className="bg-white border border-[#E2E7EF] p-6">
                  <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-[#E2E7EF]">
                    <div>
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mb-1">
                        <span className="font-mono font-semibold text-[#0D1117]">{order.orderNumber}</span>
                        <span aria-hidden="true">·</span>
                        <span>{order.farmName}</span>
                        <span aria-hidden="true">·</span>
                        <span>{order.deliveryZone}</span>
                      </div>
                      <p className="text-sm text-slate-600">{order.addressLabel}</p>
                    </div>
                    <div className="text-right">
                      <p className={`text-xs font-semibold ${statusMeta.className}`}>{statusMeta.label}</p>
                      <p className="font-mono text-lg font-bold tabular-nums text-[#0D1117]">
                        ${order.totalAmount.toFixed(2)}
                      </p>
                    </div>
                  </div>

                  {/* Step progress bar */}
                  {order.status !== 'cancelled' && (
                    <div className="grid grid-cols-4 gap-2 py-4">
                      {STEPS.map((step, i) => {
                        const done = i <= currentIdx;
                        return (
                          <div key={step}>
                            <div
                              className={`h-1.5 w-full mb-1.5 ${
                                done ? (step === 'out_for_delivery' ? 'bg-[#C81E2B]' : 'bg-[#1348B8]') : 'bg-[#E2E7EF]'
                              }`}
                            />
                            <p className={`text-[11px] ${done ? 'text-[#0D1117] font-medium' : 'text-slate-400'}`}>
                              {ORDER_STATUS_META[step].label}
                            </p>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  <div className="pt-3 border-t border-[#E2E7EF] flex flex-wrap items-center justify-between gap-4">
                    <div className="text-xs text-slate-600">
                      {order.items.map((it) => `${it.qty}× ${it.name}`).join(', ')}
                      <span className="mx-2 text-slate-300">·</span>
                      <span className={order.payoutSettled ? 'text-[#B8860B] font-medium' : 'text-slate-500'}>
                        {order.payoutSettled ? 'Farmer paid out' : 'Payout pending'}
                      </span>
                    </div>

                    {nextStatus && (
                      <button
                        onClick={() => onAdvanceStatus(order, nextStatus)}
                        className="px-3.5 py-1.5 bg-[#0D1117] hover:bg-[#1348B8] text-white text-xs font-medium transition-colors cursor-pointer whitespace-nowrap"
                      >
                        Mark {ORDER_STATUS_META[nextStatus].label}
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
