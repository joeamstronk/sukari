export type ProductCategory = 'produce' | 'fruits' | 'dairy' | 'bakery' | 'protein';
export type UserRole = 'customer' | 'vendor';
export type PayoutSchedule = 'daily' | 'weekly' | 'biweekly';
export type OrderStatus = 'placed' | 'packed' | 'out_for_delivery' | 'delivered' | 'cancelled';
export type PaymentMethod = 'instant_pay' | 'card' | 'cod';
export type PayoutStatus = 'processing' | 'scheduled' | 'paid';
export type RouteStatus = 'planned' | 'dispatched' | 'completed';

export interface UserProfile {
  uid: string;
  displayName: string;
  role: UserRole;
  farmId?: string;
  farmName?: string;
  payoutSchedule: PayoutSchedule;
  autoPayoutEnabled: boolean;
  bankLast4?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface UserPrivateInfo {
  email: string;
  phone?: string;
  addressLabel?: string;
  deliveryZone?: string;
  updatedAt?: unknown;
}

export interface Farm {
  id: string;
  name: string;
  region: string;
  specialty: string;
  ownerId: string;
  rating: number;
  leadTimeMinutes: number;
  hubX: number;
  hubY: number;
  active: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Product {
  id: string;
  name: string;
  description: string;
  category: ProductCategory;
  farmId: string;
  farmName: string;
  vendorId: string;
  price: number;
  compareAtPrice?: number;
  unit: string;
  stock: number;
  lowStockThreshold: number;
  imageUrl: string;
  originLabel: string;
  isActive: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface OrderLineItem {
  productId: string;
  name: string;
  unit: string;
  price: number;
  qty: number;
  imageUrl: string;
}

export interface Order {
  id: string;
  orderNumber: string;
  buyerId: string;
  buyerName: string;
  vendorId: string;
  farmId: string;
  farmName: string;
  items: OrderLineItem[];
  subtotal: number;
  deliveryFee: number;
  totalAmount: number;
  status: OrderStatus;
  deliveryZone: string;
  addressLabel: string;
  deliveryX: number;
  deliveryY: number;
  paymentMethod: PaymentMethod;
  routeStopIndex: number;
  payoutSettled: boolean;
  payoutId: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface PayoutRecord {
  id: string;
  vendorId: string;
  farmId: string;
  farmName: string;
  amount: number;
  platformFee: number;
  netAmount: number;
  orderCount: number;
  status: PayoutStatus;
  schedule: PayoutSchedule;
  bankLast4: string;
  referenceCode: string;
  periodLabel: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface DeliveryRoute {
  id: string;
  dispatcherId: string;
  vehicleName: string;
  hubName: string;
  stopOrderIds: string[];
  stopCount: number;
  totalDistanceKm: number;
  baselineDistanceKm: number;
  savedKm: number;
  estimatedMinutes: number;
  status: RouteStatus;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface CartItem {
  product: Product;
  qty: number;
}

export interface RouteStopPoint {
  id: string;
  label: string;
  address: string;
  zone: string;
  x: number;
  y: number;
  etaMinutes?: number;
  orderNumber?: string;
  itemsSummary?: string;
  priority?: boolean;
  status?: OrderStatus;
}

export type AppView = 'market' | 'vendor' | 'routes' | 'orders' | 'journal';

export type ArticleKind = 'blog' | 'info' | 'data' | 'file';

export interface ArticlePage {
  id: string;
  driveFileId: string;
  title: string;
  excerpt: string;
  content: string;
  kind: ArticleKind;
  mimeType: string;
  folderPath: string;
  sourceUrl: string;
  thumbnailUrl?: string;
  authorId: string;
  authorName: string;
  modifiedLabel: string;
  wordCount: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export const CATEGORY_LABELS: Record<'all' | ProductCategory, string> = {
  all: 'All Harvest',
  produce: 'Produce',
  fruits: 'Fruits',
  dairy: 'Dairy & Eggs',
  bakery: 'Bakery & Pantry',
  protein: 'Protein',
};

export const ORDER_STATUS_META: Record<OrderStatus, { label: string; className: string }> = {
  placed: { label: 'Placed', className: 'text-[#1348B8]' },
  packed: { label: 'Packed', className: 'text-[#B8860B]' },
  out_for_delivery: { label: 'Out for Delivery', className: 'text-[#C81E2B]' },
  delivered: { label: 'Delivered', className: 'text-[#0D1117]' },
  cancelled: { label: 'Cancelled', className: 'text-slate-500' },
};

export const DELIVERY_ZONES: { name: string; fee: number; x: number; y: number; sampleAddress: string }[] = [
  { name: 'Central District', fee: 1.99, x: 52, y: 44, sampleAddress: '48 Harborview Ave, Suite 3' },
  { name: 'North Market', fee: 2.49, x: 34, y: 20, sampleAddress: '112 Orchard Lane' },
  { name: 'Harbor Quarter', fee: 2.99, x: 78, y: 66, sampleAddress: '204 Pier Rd, Apt 7B' },
  { name: 'West Terrace', fee: 2.49, x: 20, y: 58, sampleAddress: '89 Cedar Park Blvd' },
  { name: 'East Gardens', fee: 1.99, x: 74, y: 28, sampleAddress: '15 Magnolia Terrace' },
  { name: 'South Ridge', fee: 3.49, x: 46, y: 82, sampleAddress: '330 Summit Ridge Dr' },
];
