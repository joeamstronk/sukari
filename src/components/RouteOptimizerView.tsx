import { useEffect, useMemo, useState } from 'react';
import { Navigation, Play, RotateCcw, Truck } from 'lucide-react';
import { DEFAULT_DISPATCH_STOPS } from '../data/seedCatalog';
import { optimizeDeliveryRoute, SUKARI_HUB } from '../lib/routeOptimizer';
import { DeliveryRoute, Farm, Order, RouteStopPoint } from '../types/market';

interface RouteOptimizerViewProps {
  farms: Farm[];
  orders: Order[];
  savedRoutes: DeliveryRoute[];
  isAuthenticated: boolean;
  onDispatchRoute: (payload: {
    vehicleName: string;
    stopOrderIds: string[];
    totalDistanceKm: number;
    baselineDistanceKm: number;
    savedKm: number;
    estimatedMinutes: number;
  }) => Promise<void>;
}

const VEHICLES = [
  { id: 'ecargo', name: 'E-Cargo Bike 04', speedKmh: 24 },
  { id: 'van1', name: 'Chilled Van 01', speedKmh: 34 },
  { id: 'van2', name: 'Chilled Van 02', speedKmh: 32 },
];

export function RouteOptimizerView({
  farms,
  orders,
  savedRoutes,
  isAuthenticated,
  onDispatchRoute,
}: RouteOptimizerViewProps) {
  const [selectedVehicle, setSelectedVehicle] = useState(VEHICLES[1]);
  const [prioritizeExpress, setPrioritizeExpress] = useState(true);
  const [avoidTraffic, setAvoidTraffic] = useState(true);
  const [showBaseline, setShowBaseline] = useState(true);
  const [isOptimized, setIsOptimized] = useState(true);
  const [animProgress, setAnimProgress] = useState(0);
  const [simulating, setSimulating] = useState(false);
  const [dispatching, setDispatching] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  // Merge active Firestore orders into stops alongside default dispatch queue
  const stops: RouteStopPoint[] = useMemo(() => {
    const activeOrders = orders.filter((o) => o.status !== 'cancelled' && o.status !== 'delivered');
    if (activeOrders.length >= 2) {
      return activeOrders.map((o) => ({
        id: o.id,
        label: o.buyerName,
        address: o.addressLabel,
        zone: o.deliveryZone,
        x: o.deliveryX,
        y: o.deliveryY,
        orderNumber: o.orderNumber,
        itemsSummary: `${o.items.length} item${o.items.length > 1 ? 's' : ''} · ${o.farmName}`,
        priority: o.paymentMethod === 'instant_pay',
        status: o.status,
      }));
    }
    const extraFromOrders: RouteStopPoint[] = activeOrders.map((o) => ({
      id: o.id,
      label: o.buyerName,
      address: o.addressLabel,
      zone: o.deliveryZone,
      x: o.deliveryX,
      y: o.deliveryY,
      orderNumber: o.orderNumber,
      itemsSummary: `${o.items.length} item${o.items.length > 1 ? 's' : ''} · ${o.farmName}`,
      priority: true,
      status: o.status,
    }));
    return [...extraFromOrders, ...DEFAULT_DISPATCH_STOPS];
  }, [orders]);

  const result = useMemo(
    () =>
      optimizeDeliveryRoute(SUKARI_HUB, stops, {
        vehicleSpeedKmh: selectedVehicle.speedKmh,
        prioritizeExpress,
        avoidTraffic,
      }),
    [stops, selectedVehicle.speedKmh, prioritizeExpress, avoidTraffic],
  );

  const activeSequence = isOptimized ? result.optimizedStops : result.baselineStops;

  // Build polyline path from Hub -> Stops -> Hub
  const routePoints = useMemo(
    () => [{ x: SUKARI_HUB.x, y: SUKARI_HUB.y }, ...activeSequence, { x: SUKARI_HUB.x, y: SUKARI_HUB.y }],
    [activeSequence],
  );

  const baselinePoints = useMemo(
    () => [{ x: SUKARI_HUB.x, y: SUKARI_HUB.y }, ...result.baselineStops, { x: SUKARI_HUB.x, y: SUKARI_HUB.y }],
    [result.baselineStops],
  );

  // Smooth courier dot simulation along active route
  useEffect(() => {
    if (!simulating) return;
    let frame = 0;
    const step = () => {
      setAnimProgress((prev) => {
        if (prev >= 1) {
          setSimulating(false);
          return 1;
        }
        return prev + 0.006;
      });
      frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [simulating]);

  const courierPos = useMemo(() => {
    if (routePoints.length < 2) return SUKARI_HUB;
    const totalSegs = routePoints.length - 1;
    const scaled = Math.min(0.9999, Math.max(0, animProgress)) * totalSegs;
    const idx = Math.floor(scaled);
    const localT = scaled - idx;
    const a = routePoints[idx];
    const b = routePoints[idx + 1];
    return {
      x: a.x + (b.x - a.x) * localT,
      y: a.y + (b.y - a.y) * localT,
    };
  }, [routePoints, animProgress]);

  const handleDispatch = async () => {
    setDispatching(true);
    setMessage(null);
    try {
      await onDispatchRoute({
        vehicleName: selectedVehicle.name,
        stopOrderIds: result.optimizedStops.map((s) => s.id),
        totalDistanceKm: result.optimizedDistanceKm,
        baselineDistanceKm: result.baselineDistanceKm,
        savedKm: result.savedKm,
        estimatedMinutes: result.estimatedMinutes,
      });
      setMessage(`Dispatched ${selectedVehicle.name} with ${result.optimizedStops.length} optimized stops.`);
      setAnimProgress(0);
      setSimulating(true);
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Unable to dispatch route.');
    } finally {
      setDispatching(false);
    }
  };

  const toSvg = (val: number) => val * 6; // 0..100 -> 0..600 viewBox

  const polylineStr = (pts: { x: number; y: number }[]) =>
    pts.map((p) => `${toSvg(p.x)},${toSvg(p.y)}`).join(' ');

  return (
    <div className="bg-[#F6F8FB] min-h-[calc(100vh-64px)]">
      <div className="max-w-[1320px] mx-auto px-5 md:px-8 py-9">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-[#E2E7EF] mb-7">
          <div>
            <p className="text-xs font-medium text-[#1348B8] mb-1">Last-mile cold-chain dispatch</p>
            <h1 className="font-display text-3xl font-bold tracking-tight text-[#0D1117]">
              Delivery Route Optimization
            </h1>
            <p className="text-sm text-slate-600 mt-1">
              Nearest-Neighbor construction with 2-Opt TSP refinement across metro delivery zones.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              onClick={() => {
                setIsOptimized((prev) => !prev);
                setAnimProgress(0);
              }}
              className="px-4 py-2 text-xs font-medium border border-[#0D1117] bg-white text-[#0D1117] hover:bg-[#0D1117] hover:text-white transition-colors cursor-pointer whitespace-nowrap"
            >
              {isOptimized ? 'View Unoptimized Baseline' : 'Apply 2-Opt Optimization'}
            </button>
            <button
              onClick={() => {
                setAnimProgress(0);
                setSimulating(true);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium bg-[#0D1117] hover:bg-[#1348B8] text-white transition-colors cursor-pointer whitespace-nowrap"
            >
              <Play className="w-3.5 h-3.5" />
              Simulate Run
            </button>
            <button
              onClick={handleDispatch}
              disabled={dispatching || !isAuthenticated}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium bg-[#1348B8] hover:bg-[#0E3790] text-white transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap"
            >
              <Navigation className="w-3.5 h-3.5" />
              {dispatching ? 'Saving...' : 'Dispatch Route'}
            </button>
          </div>
        </div>

        {message && (
          <div className="mb-6 px-4 py-3 text-sm bg-[#EEF3FC] border border-[#C7D7F5] text-[#0E3790]">
            {message}
          </div>
        )}

        {/* Metrics Comparison Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 bg-white border border-[#E2E7EF] divide-y lg:divide-y-0 lg:divide-x divide-[#E2E7EF] mb-7">
          <div className="p-5">
            <p className="text-xs text-slate-500 mb-1">Optimized distance</p>
            <p className="font-mono text-2xl font-semibold tabular-nums text-[#1348B8]">
              {result.optimizedDistanceKm.toFixed(1)} km
            </p>
            <p className="text-xs text-slate-500 mt-1 line-through">
              Baseline {result.baselineDistanceKm.toFixed(1)} km
            </p>
          </div>
          <div className="p-5">
            <p className="text-xs text-slate-500 mb-1">Distance saved</p>
            <p className="font-mono text-2xl font-semibold tabular-nums text-[#B8860B]">
              {result.savedKm.toFixed(1)} km
            </p>
            <p className="text-xs text-slate-500 mt-1">{result.savedPercent}% shorter route</p>
          </div>
          <div className="p-5">
            <p className="text-xs text-slate-500 mb-1">Estimated cycle</p>
            <p className="font-mono text-2xl font-semibold tabular-nums text-[#0D1117]">
              {result.estimatedMinutes} min
            </p>
            <p className="text-xs text-slate-500 mt-1">{selectedVehicle.name}</p>
          </div>
          <div className="p-5">
            <p className="text-xs text-slate-500 mb-1">CO₂ avoided</p>
            <p className="font-mono text-2xl font-semibold tabular-nums text-[#0D1117]">
              {result.co2SavedKg.toFixed(2)} kg
            </p>
            <p className="text-xs text-slate-500 mt-1">Per batch run</p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Interactive Metro Grid Map */}
          <div className="lg:col-span-7 bg-white border border-[#E2E7EF] flex flex-col">
            <div className="px-5 py-3.5 border-b border-[#E2E7EF] flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3 h-0.5 bg-[#1348B8] inline-block" /> Optimized
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3 h-0.5 border-t border-dashed border-[#C81E2B] inline-block" /> Baseline
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 bg-[#D4A017] inline-block" /> Micro-Hub
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 bg-[#0D1117] inline-block" /> Local Farm
                </span>
              </div>
              <button
                onClick={() => setAnimProgress(0)}
                aria-label="Reset simulation"
                className="text-slate-500 hover:text-[#0D1117] cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            </div>

            <div className="relative flex-1 bg-[#F9FBFE] p-4 flex items-center justify-center">
              <svg
                viewBox="0 0 600 540"
                className="w-full h-auto max-h-[520px] select-none"
                role="img"
                aria-label="Optimized delivery route map showing Sukari micro-hub, partner farms, and ordered drop-off stops"
              >
                {/* Architectural grid */}
                <defs>
                  <pattern id="cityGrid" width="60" height="60" patternUnits="userSpaceOnUse">
                    <path d="M 60 0 L 0 0 0 60" fill="none" stroke="#E2E7EF" strokeWidth="1" />
                  </pattern>
                </defs>
                <rect width="600" height="540" fill="url(#cityGrid)" />

                {/* Central congestion zone indicator */}
                {avoidTraffic && (
                  <rect
                    x={240}
                    y={210}
                    width={180}
                    height={160}
                    fill="#C81E2B"
                    fillOpacity="0.06"
                    stroke="#C81E2B"
                    strokeOpacity="0.25"
                    strokeDasharray="5 5"
                  />
                )}
                {avoidTraffic && (
                  <text x="248" y="228" fontSize="11" fill="#C81E2B" fontFamily="IBM Plex Mono">
                    Peak traffic zone
                  </text>
                )}

                {/* Baseline dashed route */}
                {showBaseline && (
                  <polyline
                    fill="none"
                    stroke="#C81E2B"
                    strokeWidth="1.75"
                    strokeDasharray="6 6"
                    strokeOpacity="0.55"
                    points={polylineStr(baselinePoints)}
                  />
                )}

                {/* Active route */}
                <polyline
                  fill="none"
                  stroke={isOptimized ? '#1348B8' : '#C81E2B'}
                  strokeWidth="3.5"
                  strokeLinejoin="round"
                  strokeLinecap="round"
                  points={polylineStr(routePoints)}
                />

                {/* Local farm nodes */}
                {farms.map((farm) => (
                  <g key={farm.id} transform={`translate(${toSvg(farm.hubX)}, ${toSvg(farm.hubY)})`}>
                    <rect x="-7" y="-7" width="14" height="14" fill="#0D1117" />
                    <text
                      x="11"
                      y="4"
                      fontSize="10"
                      fill="#0D1117"
                      fontFamily="DM Sans"
                      fontWeight="600"
                    >
                      {farm.name.split(' ')[0]} Farm
                    </text>
                  </g>
                ))}

                {/* Central Sukari Micro-Hub */}
                <g transform={`translate(${toSvg(SUKARI_HUB.x)}, ${toSvg(SUKARI_HUB.y)})`}>
                  <rect x="-12" y="-12" width="24" height="24" fill="#D4A017" stroke="#0D1117" strokeWidth="2" />
                  <text x="0" y="4" textAnchor="middle" fontSize="10" fill="#0D1117" fontWeight="700" fontFamily="IBM Plex Mono">
                    H
                  </text>
                  <text x="0" y="-18" textAnchor="middle" fontSize="11" fill="#0D1117" fontWeight="700" fontFamily="DM Sans">
                    Sukari Hub
                  </text>
                </g>

                {/* Numbered Delivery Stops */}
                {activeSequence.map((stop, idx) => (
                  <g key={stop.id} transform={`translate(${toSvg(stop.x)}, ${toSvg(stop.y)})`}>
                    <circle
                      r="13"
                      fill={stop.priority ? '#C81E2B' : '#1348B8'}
                      stroke="#FFFFFF"
                      strokeWidth="2.5"
                    />
                    <text
                      y="4"
                      textAnchor="middle"
                      fontSize="11"
                      fill="#FFFFFF"
                      fontWeight="700"
                      fontFamily="IBM Plex Mono"
                    >
                      {idx + 1}
                    </text>
                    <text
                      y="26"
                      textAnchor="middle"
                      fontSize="10"
                      fill="#0D1117"
                      fontWeight="500"
                      fontFamily="DM Sans"
                    >
                      {stop.zone}
                    </text>
                  </g>
                ))}

                {/* Animated courier vehicle marker */}
                <g transform={`translate(${toSvg(courierPos.x)}, ${toSvg(courierPos.y)})`}>
                  <circle r="9" fill="#0D1117" stroke="#F0C44B" strokeWidth="3" />
                </g>
              </svg>
            </div>
          </div>

          {/* Right Panel: Controls & Stop Sequence */}
          <div className="lg:col-span-5 flex flex-col gap-5">
            <div className="bg-white border border-[#E2E7EF] p-5 space-y-4">
              <div className="flex items-center gap-2 text-[#0D1117]">
                <Truck className="w-4 h-4 text-[#1348B8]" />
                <h2 className="font-display text-base font-semibold">Dispatch Parameters</h2>
              </div>

              <div className="grid grid-cols-3 gap-2">
                {VEHICLES.map((v) => (
                  <button
                    key={v.id}
                    onClick={() => setSelectedVehicle(v)}
                    className={`py-2 px-2 text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap truncate ${
                      selectedVehicle.id === v.id
                        ? 'border-[#1348B8] bg-[#EEF3FC] text-[#1348B8]'
                        : 'border-[#E2E7EF] text-slate-600'
                    }`}
                  >
                    {v.name.replace('Chilled ', '')}
                  </button>
                ))}
              </div>

              <div className="space-y-2 text-sm">
                <label className="flex items-center gap-2.5 cursor-pointer text-slate-700">
                  <input
                    type="checkbox"
                    checked={prioritizeExpress}
                    onChange={(e) => setPrioritizeExpress(e.target.checked)}
                    className="w-4 h-4 accent-[#1348B8]"
                  />
                  Prioritize express / Instant Pay orders
                </label>
                <label className="flex items-center gap-2.5 cursor-pointer text-slate-700">
                  <input
                    type="checkbox"
                    checked={avoidTraffic}
                    onChange={(e) => setAvoidTraffic(e.target.checked)}
                    className="w-4 h-4 accent-[#C81E2B]"
                  />
                  Penalize central peak-traffic corridor
                </label>
                <label className="flex items-center gap-2.5 cursor-pointer text-slate-700">
                  <input
                    type="checkbox"
                    checked={showBaseline}
                    onChange={(e) => setShowBaseline(e.target.checked)}
                    className="w-4 h-4 accent-[#0D1117]"
                  />
                  Overlay unoptimized baseline path
                </label>
              </div>
            </div>

            <div className="bg-white border border-[#E2E7EF] flex-1 flex flex-col">
              <div className="px-5 py-3.5 border-b border-[#E2E7EF] flex items-center justify-between">
                <h2 className="font-display text-base font-semibold text-[#0D1117]">
                  Stop Sequence ({activeSequence.length})
                </h2>
                <span className="text-xs font-mono text-[#1348B8]">
                  {isOptimized ? '2-Opt TSP' : 'Original'}
                </span>
              </div>
              <ol className="divide-y divide-[#E2E7EF] max-h-[340px] overflow-y-auto">
                {activeSequence.map((stop, idx) => (
                  <li key={stop.id} className="px-5 py-3 flex items-start gap-3">
                    <span
                      className={`w-6 h-6 shrink-0 flex items-center justify-center font-mono text-xs font-semibold text-white ${
                        stop.priority ? 'bg-[#C81E2B]' : 'bg-[#1348B8]'
                      }`}
                    >
                      {idx + 1}
                    </span>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-sm font-medium text-[#0D1117] truncate">
                          {stop.orderNumber ? `${stop.orderNumber} · ` : ''}
                          {stop.label}
                        </p>
                        {stop.etaMinutes !== undefined && (
                          <span className="font-mono text-xs tabular-nums text-[#B8860B] shrink-0">
                            +{stop.etaMinutes}m
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-500 truncate">
                        {stop.address} · {stop.zone}
                      </p>
                      {stop.itemsSummary && (
                        <p className="text-[11px] text-slate-500 mt-0.5">{stop.itemsSummary}</p>
                      )}
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </div>

        {/* Saved Dispatched Routes */}
        {savedRoutes.length > 0 && (
          <div className="mt-7 bg-white border border-[#E2E7EF]">
            <div className="px-6 py-4 border-b border-[#E2E7EF]">
              <h2 className="font-display text-lg font-semibold text-[#0D1117]">Dispatched Route History</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm min-w-[600px]">
                <thead className="bg-[#F6F8FB] border-b border-[#E2E7EF] text-left text-xs text-slate-500">
                  <tr>
                    <th className="py-3 px-6 font-medium">Vehicle</th>
                    <th className="py-3 px-4 font-medium text-right">Stops</th>
                    <th className="py-3 px-4 font-medium text-right">Optimized km</th>
                    <th className="py-3 px-4 font-medium text-right">Saved km</th>
                    <th className="py-3 px-6 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E7EF]">
                  {savedRoutes.map((r) => (
                    <tr key={r.id}>
                      <td className="py-3 px-6 font-medium text-[#0D1117]">{r.vehicleName}</td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums">{r.stopCount}</td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums">{r.totalDistanceKm.toFixed(1)}</td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-[#B8860B]">{r.savedKm.toFixed(1)}</td>
                      <td className="py-3 px-6 text-xs font-medium capitalize text-[#1348B8]">{r.status}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
