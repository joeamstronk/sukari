import { RouteStopPoint } from '../types/market';

export interface HubPoint {
  name: string;
  x: number;
  y: number;
}

export const SUKARI_HUB: HubPoint = {
  name: 'Sukari Central Micro-Hub',
  x: 48,
  y: 50,
};

const GRID_SCALE_KM = 0.14; // Maps 0..100 coordinate space to ~14 km metro delivery zone

export function distanceKm(
  a: { x: number; y: number },
  b: { x: number; y: number },
  trafficMultiplier = 1,
): number {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  // Blend Euclidean and Manhattan slightly for realistic urban road network
  const euclidean = Math.hypot(dx, dy);
  const manhattan = Math.abs(dx) + Math.abs(dy);
  return (euclidean * 0.65 + manhattan * 0.35) * GRID_SCALE_KM * trafficMultiplier;
}

export function totalRouteDistanceKm(
  hub: HubPoint,
  stops: RouteStopPoint[],
  trafficPenalty = false,
): number {
  if (stops.length === 0) return 0;
  let total = 0;
  let current: { x: number; y: number } = hub;
  for (const stop of stops) {
    const congestion = trafficPenalty && stop.x > 40 && stop.x < 70 && stop.y > 35 && stop.y < 65 ? 1.28 : 1;
    total += distanceKm(current, stop, congestion);
    current = stop;
  }
  total += distanceKm(current, hub, 1);
  return Number(total.toFixed(2));
}

function twoOptImprove(
  hub: HubPoint,
  initial: RouteStopPoint[],
  trafficPenalty: boolean,
): RouteStopPoint[] {
  let route = [...initial];
  let bestDist = totalRouteDistanceKm(hub, route, trafficPenalty);
  let improved = true;
  let iterations = 0;

  while (improved && iterations < 50) {
    improved = false;
    iterations += 1;
    for (let i = 0; i < route.length - 1; i += 1) {
      for (let k = i + 1; k < route.length; k += 1) {
        const candidate = [
          ...route.slice(0, i),
          ...route.slice(i, k + 1).reverse(),
          ...route.slice(k + 1),
        ];
        const candidateDist = totalRouteDistanceKm(hub, candidate, trafficPenalty);
        if (candidateDist + 0.001 < bestDist) {
          route = candidate;
          bestDist = candidateDist;
          improved = true;
        }
      }
    }
  }
  return route;
}

export interface OptimizationResult {
  baselineStops: RouteStopPoint[];
  optimizedStops: RouteStopPoint[];
  baselineDistanceKm: number;
  optimizedDistanceKm: number;
  savedKm: number;
  savedPercent: number;
  estimatedMinutes: number;
  co2SavedKg: number;
}

export function optimizeDeliveryRoute(
  hub: HubPoint,
  stops: RouteStopPoint[],
  options: { vehicleSpeedKmh: number; prioritizeExpress: boolean; avoidTraffic: boolean },
): OptimizationResult {
  const baselineStops = [...stops];
  const baselineDistanceKm = totalRouteDistanceKm(hub, baselineStops, options.avoidTraffic);

  if (stops.length <= 1) {
    const dist = baselineDistanceKm;
    return {
      baselineStops,
      optimizedStops: baselineStops.map((s) => ({ ...s, etaMinutes: Math.max(4, Math.round((dist / options.vehicleSpeedKmh) * 60) + 3) })),
      baselineDistanceKm: dist,
      optimizedDistanceKm: dist,
      savedKm: 0,
      savedPercent: 0,
      estimatedMinutes: stops.length === 0 ? 0 : Math.max(5, Math.round((dist / options.vehicleSpeedKmh) * 60) + 3),
      co2SavedKg: 0,
    };
  }

  // Nearest-Neighbor construction with optional priority weighting
  const remaining = [...stops];
  const nnRoute: RouteStopPoint[] = [];
  let cursor: { x: number; y: number } = hub;

  while (remaining.length > 0) {
    let bestIdx = 0;
    let bestCost = Number.POSITIVE_INFINITY;
    for (let i = 0; i < remaining.length; i += 1) {
      const stop = remaining[i];
      const congestion =
        options.avoidTraffic && stop.x > 40 && stop.x < 70 && stop.y > 35 && stop.y < 65 ? 1.28 : 1;
      const d = distanceKm(cursor, stop, congestion);
      const priorityBias = options.prioritizeExpress && stop.priority ? 0.58 : 1;
      const cost = d * priorityBias;
      if (cost < bestCost) {
        bestCost = cost;
        bestIdx = i;
      }
    }
    const [picked] = remaining.splice(bestIdx, 1);
    nnRoute.push(picked);
    cursor = picked;
  }

  const improved = twoOptImprove(hub, nnRoute, options.avoidTraffic);
  const optimizedDistanceKm = totalRouteDistanceKm(hub, improved, options.avoidTraffic);
  const savedKm = Math.max(0, Number((baselineDistanceKm - optimizedDistanceKm).toFixed(2)));
  const savedPercent =
    baselineDistanceKm > 0 ? Math.round((savedKm / baselineDistanceKm) * 100) : 0;

  let elapsedMinutes = 0;
  let prev: { x: number; y: number } = hub;
  const stopsWithEta = improved.map((stop) => {
    const legKm = distanceKm(prev, stop, options.avoidTraffic ? 1.08 : 1);
    elapsedMinutes += Math.max(2, Math.round((legKm / options.vehicleSpeedKmh) * 60)) + 2;
    prev = stop;
    return { ...stop, etaMinutes: elapsedMinutes };
  });

  const returnLegKm = distanceKm(prev, hub, 1);
  const estimatedMinutes = elapsedMinutes + Math.max(2, Math.round((returnLegKm / options.vehicleSpeedKmh) * 60));

  return {
    baselineStops,
    optimizedStops: stopsWithEta,
    baselineDistanceKm,
    optimizedDistanceKm,
    savedKm,
    savedPercent,
    estimatedMinutes,
    co2SavedKg: Number((savedKm * 0.21).toFixed(2)),
  };
}
