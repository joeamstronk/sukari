import { useEffect, useMemo, useState } from 'react';
import {
  User,
  signOut,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { BlogInfoView } from './components/BlogInfoView';
import { CartDrawer } from './components/CartDrawer';
import { ErrorBoundary } from './components/ErrorBoundary';
import { OrdersView } from './components/OrdersView';
import { RouteOptimizerView } from './components/RouteOptimizerView';
import { StorefrontView } from './components/StorefrontView';
import { TopNav } from './components/TopNav';
import { VendorHubView } from './components/VendorHubView';
import { IMAGE_ASSETS, STARTER_FARMS, STARTER_PRODUCTS } from './data/seedCatalog';
import { useLanguage } from './i18n/LanguageContext';
import {
  DEFAULT_DRIVE_FOLDER_ID,
  DriveAuthError,
  syncDriveFolderArticles,
} from './lib/driveSync';
import {
  OperationType,
  auth,
  clearAccessToken,
  db,
  getAccessToken,
  handleFirestoreError,
  signInWithGoogle,
  subscribeAuthState,
} from './lib/firebase';
import { SUKARI_HUB } from './lib/routeOptimizer';
import {
  AppView,
  ArticleKind,
  ArticlePage,
  CartItem,
  DELIVERY_ZONES,
  DeliveryRoute,
  Farm,
  Order,
  OrderStatus,
  PaymentMethod,
  PayoutRecord,
  PayoutSchedule,
  Product,
  ProductCategory,
  UserProfile,
} from './types/market';

const PLATFORM_FEE_RATE = 0.045;

function makeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 10);
  return `${prefix}_${Date.now()}_${rand}`;
}

function makeCategoryImage(category: ProductCategory): string {
  if (category === 'fruits') return IMAGE_ASSETS.fruits;
  if (category === 'dairy') return IMAGE_ASSETS.dairy;
  if (category === 'bakery') return IMAGE_ASSETS.bakery;
  if (category === 'protein') return IMAGE_ASSETS.protein;
  return IMAGE_ASSETS.produce;
}

function MarketplaceApp() {
  const { lang, setLang, t } = useLanguage();
  const [activeView, setActiveView] = useState<AppView>('market');
  const [cartOpen, setCartOpen] = useState(false);
  const [selectedZone, setSelectedZone] = useState(DELIVERY_ZONES[0].name);
  const [cart, setCart] = useState<CartItem[]>([]);

  // Auth state
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [driveToken, setDriveToken] = useState<string | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);

  // Firestore synced data
  const [dbFarms, setDbFarms] = useState<Farm[]>([]);
  const [dbProducts, setDbProducts] = useState<Product[]>([]);
  const [articles, setArticles] = useState<ArticlePage[]>([]);
  const [articlesLoaded, setArticlesLoaded] = useState(false);
  const [farmsLoaded, setFarmsLoaded] = useState(false);
  const [productsLoaded, setProductsLoaded] = useState(false);
  const [buyerOrders, setBuyerOrders] = useState<Order[]>([]);
  const [vendorOrders, setVendorOrders] = useState<Order[]>([]);
  const [payouts, setPayouts] = useState<PayoutRecord[]>([]);
  const [savedRoutes, setSavedRoutes] = useState<DeliveryRoute[]>([]);
  const [seeding, setSeeding] = useState(false);
  const [driveSyncing, setDriveSyncing] = useState(false);
  const [driveSyncProgress, setDriveSyncProgress] = useState<string | null>(null);
  const [driveSyncError, setDriveSyncError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast((curr) => (curr === msg ? null : curr)), 3200);
  };

  // Auth subscription & profile hydration
  useEffect(() => {
    const unsub = subscribeAuthState(async (nextUser, nextToken) => {
      setUser(nextUser);
      setDriveToken(nextToken);
      setAuthReady(true);
      if (!nextUser) {
        setUserProfile(null);
        setBuyerOrders([]);
        setVendorOrders([]);
        setPayouts([]);
        setSavedRoutes([]);
        setDriveToken(null);
        return;
      }

      try {
        const profileRef = doc(db, 'users', nextUser.uid);
        const snap = await getDoc(profileRef);
        if (snap.exists()) {
          setUserProfile(snap.data() as UserProfile);
        } else {
          const cleanDisplay = (nextUser.displayName || nextUser.email?.split('@')[0] || 'Sukari Member').slice(0, 100);
          const freshProfile: UserProfile = {
            uid: nextUser.uid,
            displayName: cleanDisplay,
            role: 'vendor',
            farmId: 'farm_green_valley',
            farmName: 'Green Valley Growers',
            payoutSchedule: 'daily',
            autoPayoutEnabled: true,
            bankLast4: '4821',
          };
          await setDoc(profileRef, {
            ...freshProfile,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          await setDoc(doc(db, 'users', nextUser.uid, 'private', 'info'), {
            email: (nextUser.email || '').slice(0, 160),
            deliveryZone: selectedZone,
            updatedAt: serverTimestamp(),
          });
          setUserProfile(freshProfile);
        }
      } catch (err) {
        console.error('Profile sync error:', err);
      }
    });
    return unsub;
  }, [selectedZone]);

  // Public real-time listeners: farms & products
  useEffect(() => {
    const farmsQ = query(collection(db, 'farms'), limit(20));
    const unsubFarms = onSnapshot(
      farmsQ,
      (snap) => {
        setDbFarms(snap.docs.map((d) => d.data() as Farm));
        setFarmsLoaded(true);
      },
      (err) => {
        console.error('Farms snapshot error:', err);
        setFarmsLoaded(true);
      },
    );

    const prodQ = query(collection(db, 'products'), limit(50));
    const unsubProducts = onSnapshot(
      prodQ,
      (snap) => {
        setDbProducts(snap.docs.map((d) => d.data() as Product));
        setProductsLoaded(true);
      },
      (err) => {
        console.error('Products snapshot error:', err);
        setProductsLoaded(true);
      },
    );

    const articlesQ = query(collection(db, 'articles'), limit(50));
    const unsubArticles = onSnapshot(
      articlesQ,
      (snap) => {
        const list = snap.docs.map((d) => d.data() as ArticlePage);
        list.sort((a, b) => a.title.localeCompare(b.title));
        setArticles(list);
        setArticlesLoaded(true);
      },
      (err) => {
        console.error('Articles snapshot error:', err);
        setArticlesLoaded(true);
      },
    );

    return () => {
      unsubFarms();
      unsubProducts();
      unsubArticles();
    };
  }, []);

  // Authenticated scoped listeners: orders, payouts, routes
  const uid = user?.uid ?? null;
  useEffect(() => {
    if (!authReady || !uid) return;

    const buyerQ = query(collection(db, 'orders'), where('buyerId', '==', uid), limit(50));
    const unsubBuyer = onSnapshot(
      buyerQ,
      (snap) => setBuyerOrders(snap.docs.map((d) => d.data() as Order)),
      (err) => handleFirestoreError(err, OperationType.LIST, 'orders'),
    );

    const vendorQ = query(collection(db, 'orders'), where('vendorId', '==', uid), limit(50));
    const unsubVendor = onSnapshot(
      vendorQ,
      (snap) => setVendorOrders(snap.docs.map((d) => d.data() as Order)),
      (err) => handleFirestoreError(err, OperationType.LIST, 'orders'),
    );

    const payoutQ = query(collection(db, 'payouts'), where('vendorId', '==', uid), limit(50));
    const unsubPayouts = onSnapshot(
      payoutQ,
      (snap) => setPayouts(snap.docs.map((d) => d.data() as PayoutRecord)),
      (err) => handleFirestoreError(err, OperationType.LIST, 'payouts'),
    );

    const routesQ = query(collection(db, 'routes'), where('dispatcherId', '==', uid), limit(25));
    const unsubRoutes = onSnapshot(
      routesQ,
      (snap) => setSavedRoutes(snap.docs.map((d) => d.data() as DeliveryRoute)),
      (err) => handleFirestoreError(err, OperationType.LIST, 'routes'),
    );

    return () => {
      unsubBuyer();
      unsubVendor();
      unsubPayouts();
      unsubRoutes();
    };
  }, [authReady, uid]);

  const isUsingSeedPreview = dbProducts.length === 0;
  const farms: Farm[] = useMemo(
    () => (dbFarms.length > 0 ? dbFarms : STARTER_FARMS),
    [dbFarms],
  );
  const products: Product[] = useMemo(
    () => (dbProducts.length > 0 ? dbProducts : STARTER_PRODUCTS),
    [dbProducts],
  );

  // Merge buyer & vendor orders without duplication
  const orders: Order[] = useMemo(() => {
    const map = new Map<string, Order>();
    for (const o of [...buyerOrders, ...vendorOrders]) {
      map.set(o.id, o);
    }
    return Array.from(map.values()).sort((a, b) => b.orderNumber.localeCompare(a.orderNumber));
  }, [buyerOrders, vendorOrders]);

  const cartCount = useMemo(() => cart.reduce((sum, item) => sum + item.qty, 0), [cart]);

  const handleSignIn = async () => {
    try {
      const { user: signedInUser, accessToken } = await signInWithGoogle();
      setUser(signedInUser);
      setDriveToken(accessToken);
      setDriveSyncError(null);
      showToast('Signed in to Sukari');
    } catch (err) {
      console.error('Sign in failed:', err);
      showToast('Sign-in was cancelled or blocked');
    }
  };

  const handleSyncDriveFolder = async (folderId: string, tokenOverride?: string | null) => {
    const activeToken = tokenOverride ?? driveToken ?? getAccessToken();
    const activeUser = user ?? auth.currentUser;
    if (!activeUser || !activeToken) {
      setDriveSyncError('Please sign in with Google to grant read access to the folder.');
      return;
    }
    setDriveSyncing(true);
    setDriveSyncError(null);
    setDriveSyncProgress('Scanning Google Drive folder...');

    try {
      const imported = await syncDriveFolderArticles({
        folderId,
        accessToken: activeToken,
        authorId: activeUser.uid,
        authorName: (activeUser.displayName || activeUser.email?.split('@')[0] || 'Sukari Editor').slice(0, 100),
        onProgress: (curr, total, name) => {
          setDriveSyncProgress(`Reading ${curr} of ${total}: ${name}`);
        },
      });

      if (imported.length === 0) {
        setDriveSyncProgress(null);
        showToast('No files found in that Google Drive folder');
        return;
      }

      setDriveSyncProgress(`Publishing ${imported.length} pages to Sukari...`);
      const existingIds = new Set(articles.map((a) => a.id));
      // Commit in batches safely below Firestore limits
      const chunkSize = 20;
      for (let i = 0; i < imported.length; i += chunkSize) {
        const batch = writeBatch(db);
        const slice = imported.slice(i, i + chunkSize);
        for (const page of slice) {
          const ref = doc(db, 'articles', page.id);
          if (existingIds.has(page.id)) {
            batch.update(ref, {
              driveFileId: page.driveFileId,
              title: page.title,
              excerpt: page.excerpt,
              content: page.content,
              kind: page.kind,
              mimeType: page.mimeType,
              folderPath: page.folderPath,
              sourceUrl: page.sourceUrl,
              thumbnailUrl: page.thumbnailUrl || '',
              authorName: page.authorName,
              modifiedLabel: page.modifiedLabel,
              wordCount: page.wordCount,
              updatedAt: serverTimestamp(),
            });
          } else {
            batch.set(ref, {
              ...page,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          }
        }
        await batch.commit();
      }
      setDriveSyncProgress(null);
      showToast(`Imported ${imported.length} page${imported.length === 1 ? '' : 's'} from Google Drive`);
    } catch (err) {
      setDriveSyncProgress(null);
      if (err instanceof DriveAuthError) {
        if (err.status === 401) {
          clearAccessToken();
          setDriveToken(null);
        }
        setDriveSyncError(err.message);
        return;
      }
      const msg = err instanceof Error ? err.message : 'Unable to sync Google Drive folder.';
      setDriveSyncError(msg);
      if (msg.includes('Missing or insufficient permissions')) {
        handleFirestoreError(err, OperationType.WRITE, 'articles');
      }
    } finally {
      setDriveSyncing(false);
    }
  };

  const handleSignInWithDrive = async () => {
    try {
      const { user: signedInUser, accessToken } = await signInWithGoogle();
      setUser(signedInUser);
      setDriveToken(accessToken);
      setDriveSyncError(null);
      if (accessToken) {
        await handleSyncDriveFolder(DEFAULT_DRIVE_FOLDER_ID, accessToken);
      } else {
        setDriveSyncError('Google sign-in completed without Drive permission. Please try again and allow Drive access.');
      }
    } catch (err) {
      console.error('Drive sign-in failed:', err);
      setDriveSyncError('Sign-in was cancelled or blocked. Allow pop-ups and try again.');
    }
  };

  const handleUpdateArticleKind = async (article: ArticlePage, nextKind: ArticleKind) => {
    if (!user) return;
    try {
      await updateDoc(doc(db, 'articles', article.id), {
        kind: nextKind,
        updatedAt: serverTimestamp(),
      });
      showToast(`Moved "${article.title}" to ${nextKind}`);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `articles/${article.id}`);
    }
  };

  const handleDeleteArticle = async (article: ArticlePage) => {
    if (!user) return;
    try {
      await deleteDoc(doc(db, 'articles', article.id));
      showToast(`Removed "${article.title}"`);
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `articles/${article.id}`);
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
    clearAccessToken();
    setDriveToken(null);
    showToast('Signed out');
  };

  // Explicit one-time catalog seed action owned by current user
  const seedStarterCatalogToDb = async (ownerUid: string): Promise<void> => {
    setSeeding(true);
    try {
      const batch = writeBatch(db);
      for (const farm of STARTER_FARMS) {
        batch.set(doc(db, 'farms', farm.id), {
          ...farm,
          ownerId: ownerUid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      for (const prod of STARTER_PRODUCTS) {
        batch.set(doc(db, 'products', prod.id), {
          ...prod,
          vendorId: ownerUid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      const seedSnap = await getDoc(doc(db, 'meta', 'seed'));
      if (!seedSnap.exists()) {
        batch.set(doc(db, 'meta', 'seed'), {
          seeded: true,
          seededBy: ownerUid,
          seededAt: serverTimestamp(),
        });
      }
      await batch.commit();
      showToast('Sukari live catalog synced to database');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'products');
    } finally {
      setSeeding(false);
    }
  };

  const handleAddToCart = (product: Product) => {
    setCart((prev) => {
      const existing = prev.find((c) => c.product.id === product.id);
      if (existing) {
        if (existing.qty >= product.stock) return prev;
        return prev.map((c) =>
          c.product.id === product.id ? { ...c, qty: c.qty + 1 } : c,
        );
      }
      return [...prev, { product, qty: 1 }];
    });
    showToast(`Added ${product.name} to bag`);
  };

  const handleUpdateCartQty = (productId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) => {
          if (item.product.id !== productId) return item;
          const nextQty = item.qty + delta;
          if (nextQty <= 0) return null;
          return { ...item, qty: Math.min(item.product.stock, nextQty) };
        })
        .filter((x): x is CartItem => x !== null),
    );
  };

  const handleRemoveCartItem = (productId: string) => {
    setCart((prev) => prev.filter((item) => item.product.id !== productId));
  };

  const handleCheckout = async (details: {
    zone: string;
    addressLabel: string;
    paymentMethod: PaymentMethod;
  }): Promise<string[]> => {
    if (!user) throw new Error('Please sign in to place your order.');
    if (cart.length === 0) throw new Error('Your bag is empty.');

    // If catalog hasn't been synced to Firestore yet, sync it first so orders reference real live products
    if (dbProducts.length === 0) {
      await seedStarterCatalogToDb(user.uid);
    }

    const zoneMeta = DELIVERY_ZONES.find((z) => z.name === details.zone) || DELIVERY_ZONES[0];
    const subtotalAll = cart.reduce((s, c) => s + c.product.price * c.qty, 0);
    const totalDeliveryFee = subtotalAll >= 35 ? 0 : zoneMeta.fee;

    // Group items by farmId so each farmer receives an exact order & automated payout
    const byFarm = new Map<string, CartItem[]>();
    for (const item of cart) {
      const list = byFarm.get(item.product.farmId) || [];
      list.push(item);
      byFarm.set(item.product.farmId, list);
    }

    const batch = writeBatch(db);
    const createdOrderNums: string[] = [];
    const farmGroups = Array.from(byFarm.entries());

    farmGroups.forEach(([farmId, items], idx) => {
      const firstProd = items[0].product;
      const vendorId = dbProducts.length === 0 ? user.uid : firstProd.vendorId;
      const orderId = makeId('ord');
      const orderNumber = `SKR-${Math.floor(1000 + Math.random() * 8999)}`;
      createdOrderNums.push(orderNumber);

      const subtotal = Number(items.reduce((s, c) => s + c.product.price * c.qty, 0).toFixed(2));
      const deliveryFee = idx === 0 ? totalDeliveryFee : 0;
      const totalAmount = Number((subtotal + deliveryFee).toFixed(2));

      // Jitter coordinate slightly around selected zone for visual route clarity
      const deliveryX = Math.max(8, Math.min(92, zoneMeta.x + (Math.random() - 0.5) * 14));
      const deliveryY = Math.max(10, Math.min(90, zoneMeta.y + (Math.random() - 0.5) * 14));

      const orderDoc: Omit<Order, 'createdAt' | 'updatedAt'> = {
        id: orderId,
        orderNumber,
        buyerId: user.uid,
        buyerName: (user.displayName || user.email?.split('@')[0] || 'Buyer').slice(0, 100),
        vendorId,
        farmId,
        farmName: firstProd.farmName,
        items: items.map((c) => ({
          productId: c.product.id,
          name: c.product.name,
          unit: c.product.unit,
          price: c.product.price,
          qty: c.qty,
          imageUrl: c.product.imageUrl,
        })),
        subtotal,
        deliveryFee,
        totalAmount,
        status: 'placed',
        deliveryZone: details.zone,
        addressLabel: details.addressLabel.slice(0, 180),
        deliveryX: Number(deliveryX.toFixed(1)),
        deliveryY: Number(deliveryY.toFixed(1)),
        paymentMethod: details.paymentMethod,
        routeStopIndex: 0,
        payoutSettled: false,
        payoutId: '',
      };

      batch.set(doc(db, 'orders', orderId), {
        ...orderDoc,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      // Real-time stock decrement for each ordered product
      for (const item of items) {
        const nextStock = Math.max(0, item.product.stock - item.qty);
        batch.update(doc(db, 'products', item.product.id), {
          stock: nextStock,
          updatedAt: serverTimestamp(),
        });
      }
    });

    try {
      await batch.commit();
      setCart([]);
      showToast(`Confirmed ${createdOrderNums.join(', ')}`);
      return createdOrderNums;
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'orders');
    }
  };

  const handleAdjustStock = async (product: Product, nextStock: number) => {
    if (!user) {
      showToast('Sign in to edit inventory');
      return;
    }
    if (isUsingSeedPreview) {
      await seedStarterCatalogToDb(user.uid);
    }
    try {
      await updateDoc(doc(db, 'products', product.id), {
        stock: Math.max(0, Math.round(nextStock)),
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `products/${product.id}`);
    }
  };

  const handleToggleProductActive = async (product: Product) => {
    if (!user) return;
    if (isUsingSeedPreview) {
      await seedStarterCatalogToDb(user.uid);
    }
    try {
      await updateDoc(doc(db, 'products', product.id), {
        isActive: !product.isActive,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `products/${product.id}`);
    }
  };

  const handleCreateProduct = async (payload: {
    name: string;
    description: string;
    category: ProductCategory;
    farmId: string;
    price: number;
    unit: string;
    stock: number;
    lowStockThreshold: number;
    originLabel: string;
  }) => {
    if (!user) throw new Error('Sign in with Google to publish new products.');
    if (isUsingSeedPreview) {
      await seedStarterCatalogToDb(user.uid);
    }
    const farm = farms.find((f) => f.id === payload.farmId) || farms[0];
    const id = makeId('prod');
    try {
      await setDoc(doc(db, 'products', id), {
        id,
        name: payload.name.slice(0, 120),
        description: payload.description.slice(0, 400),
        category: payload.category,
        farmId: farm.id,
        farmName: farm.name,
        vendorId: user.uid,
        price: Number(payload.price.toFixed(2)),
        unit: payload.unit.slice(0, 40),
        stock: payload.stock,
        lowStockThreshold: payload.lowStockThreshold,
        imageUrl: makeCategoryImage(payload.category),
        originLabel: payload.originLabel.slice(0, 80),
        isActive: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `products/${id}`);
    }
  };

  const handleDeleteProduct = async (product: Product) => {
    if (!user || isUsingSeedPreview) return;
    try {
      await deleteDoc(doc(db, 'products', product.id));
      showToast(`Removed ${product.name}`);
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `products/${product.id}`);
    }
  };

  const handleRunAutomatedPayout = async (farmId: string) => {
    if (!user) throw new Error('Sign in required.');
    const eligible = vendorOrders.filter(
      (o) => !o.payoutSettled && o.status !== 'cancelled' && o.farmId === farmId,
    );
    if (eligible.length === 0) throw new Error('No unsettled orders for this farm.');

    const gross = Number(eligible.reduce((s, o) => s + o.subtotal, 0).toFixed(2));
    const platformFee = Number((gross * PLATFORM_FEE_RATE).toFixed(2));
    const netAmount = Number((gross - platformFee).toFixed(2));
    const farm = farms.find((f) => f.id === farmId) || farms[0];
    const payoutId = makeId('pay');
    const refCode = `PAY-${Math.floor(100000 + Math.random() * 899999)}`;

    const batch = writeBatch(db);
    batch.set(doc(db, 'payouts', payoutId), {
      id: payoutId,
      vendorId: user.uid,
      farmId: farm.id,
      farmName: farm.name,
      amount: gross,
      platformFee,
      netAmount,
      orderCount: eligible.length,
      status: 'paid',
      schedule: userProfile?.payoutSchedule || 'daily',
      bankLast4: (userProfile?.bankLast4 || '4821').padStart(4, '0').slice(-4),
      referenceCode: refCode,
      periodLabel: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    for (const order of eligible) {
      batch.update(doc(db, 'orders', order.id), {
        payoutSettled: true,
        payoutId,
        updatedAt: serverTimestamp(),
      });
    }

    try {
      await batch.commit();
      showToast(`Paid out $${netAmount.toFixed(2)} (${refCode})`);
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'payouts');
    }
  };

  const handleUpdatePayoutSettings = async (settings: {
    payoutSchedule: PayoutSchedule;
    autoPayoutEnabled: boolean;
    bankLast4: string;
  }) => {
    if (!user) throw new Error('Sign in required.');
    try {
      await updateDoc(doc(db, 'users', user.uid), {
        payoutSchedule: settings.payoutSchedule,
        autoPayoutEnabled: settings.autoPayoutEnabled,
        bankLast4: settings.bankLast4,
        updatedAt: serverTimestamp(),
      });
      setUserProfile((prev) =>
        prev ? { ...prev, ...settings } : prev,
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${user.uid}`);
    }
  };

  const handleDispatchRoute = async (payload: {
    vehicleName: string;
    stopOrderIds: string[];
    totalDistanceKm: number;
    baselineDistanceKm: number;
    savedKm: number;
    estimatedMinutes: number;
  }) => {
    if (!user) throw new Error('Sign in to dispatch routes.');
    const routeId = makeId('rte');
    try {
      await setDoc(doc(db, 'routes', routeId), {
        id: routeId,
        dispatcherId: user.uid,
        vehicleName: payload.vehicleName.slice(0, 80),
        hubName: SUKARI_HUB.name,
        stopOrderIds: payload.stopOrderIds.slice(0, 25),
        stopCount: Math.min(25, payload.stopOrderIds.length),
        totalDistanceKm: payload.totalDistanceKm,
        baselineDistanceKm: payload.baselineDistanceKm,
        savedKm: payload.savedKm,
        estimatedMinutes: payload.estimatedMinutes,
        status: 'dispatched',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      showToast('Route dispatched and saved');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `routes/${routeId}`);
    }
  };

  const handleAdvanceOrderStatus = async (order: Order, nextStatus: OrderStatus) => {
    if (!user) return;
    try {
      await updateDoc(doc(db, 'orders', order.id), {
        status: nextStatus,
        updatedAt: serverTimestamp(),
      });
      showToast(`Order ${order.orderNumber} updated`);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `orders/${order.id}`);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-white text-[#0D1117]">
      <TopNav
        activeView={activeView}
        onNavigate={setActiveView}
        cartCount={cartCount}
        onOpenCart={() => setCartOpen(true)}
      />

      <main className="flex-1">
        {activeView === 'market' && (
          <StorefrontView
            products={products}
            farms={farms}
            cart={cart}
            onAddToCart={handleAddToCart}
            onUpdateCartQty={handleUpdateCartQty}
            selectedZone={selectedZone}
            onZoneChange={setSelectedZone}
            onNavigate={setActiveView}
            isAuthenticated={Boolean(user)}
            userDisplayName={user?.displayName || user?.email || null}
            onSignIn={handleSignIn}
            onSignOut={handleSignOut}
            isUsingSeedPreview={isUsingSeedPreview}
            onSeedCatalog={() => user && seedStarterCatalogToDb(user.uid)}
            seeding={seeding}
            loading={!farmsLoaded || !productsLoaded}
          />
        )}

        {activeView === 'vendor' && (
          <VendorHubView
            products={products}
            farms={farms}
            orders={orders}
            payouts={payouts}
            userProfile={userProfile}
            currentUid={uid}
            isAuthenticated={Boolean(user)}
            onSignIn={handleSignIn}
            isUsingSeedPreview={isUsingSeedPreview}
            onSeedCatalog={() => user && seedStarterCatalogToDb(user.uid)}
            seeding={seeding}
            onAdjustStock={handleAdjustStock}
            onToggleActive={handleToggleProductActive}
            onCreateProduct={handleCreateProduct}
            onDeleteProduct={handleDeleteProduct}
            onRunAutomatedPayout={handleRunAutomatedPayout}
            onUpdatePayoutSettings={handleUpdatePayoutSettings}
          />
        )}

        {activeView === 'routes' && (
          <RouteOptimizerView
            farms={farms}
            orders={orders}
            savedRoutes={savedRoutes}
            isAuthenticated={Boolean(user)}
            onDispatchRoute={handleDispatchRoute}
          />
        )}

        {activeView === 'orders' && (
          <OrdersView
            orders={orders}
            isAuthenticated={Boolean(user)}
            onSignIn={handleSignIn}
            onNavigate={setActiveView}
            onAdvanceStatus={handleAdvanceOrderStatus}
          />
        )}

        {activeView === 'journal' && (
          <BlogInfoView
            articles={articles}
            articlesLoading={!articlesLoaded}
            isAuthenticated={Boolean(user)}
            hasDriveToken={Boolean(driveToken)}
            driveToken={driveToken}
            currentUid={uid}
            syncing={driveSyncing}
            syncProgress={driveSyncProgress}
            syncError={driveSyncError}
            onSignInWithDrive={handleSignInWithDrive}
            onSyncFolder={(fid) => handleSyncDriveFolder(fid)}
            onUpdateArticleKind={handleUpdateArticleKind}
            onDeleteArticle={handleDeleteArticle}
          />
        )}
      </main>

      <footer className="border-t border-[#E2E7EF] bg-[#0D1117] text-slate-300">
        <div className="max-w-[1320px] mx-auto px-5 md:px-8 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs">
          <div className="flex flex-wrap items-center gap-3">
            <span className="font-display text-lg font-bold text-white">Sukari</span>
            <span aria-hidden="true" className="text-slate-600">·</span>
            <span>{t.footerTagline}</span>
          </div>
          <div className="flex flex-wrap items-center gap-5">
            <button onClick={() => setActiveView('market')} className="hover:text-white cursor-pointer">
              {t.navMarket}
            </button>
            <button onClick={() => setActiveView('vendor')} className="hover:text-white cursor-pointer">
              {t.navVendor}
            </button>
            <button onClick={() => setActiveView('routes')} className="hover:text-white cursor-pointer">
              {t.navRoutes}
            </button>
            <button onClick={() => setActiveView('journal')} className="hover:text-white cursor-pointer">
              {t.navJournal}
            </button>
            <div className="inline-flex items-center gap-1 border-l border-slate-700 pl-4">
              <button
                onClick={() => setLang('id')}
                className={`px-1.5 py-0.5 font-mono text-[11px] cursor-pointer ${
                  lang === 'id' ? 'text-[#0D1117] bg-[#F0C44B] font-semibold' : 'text-slate-400 hover:text-white'
                }`}
              >
                ID
              </button>
              <button
                onClick={() => setLang('en')}
                className={`px-1.5 py-0.5 font-mono text-[11px] cursor-pointer ${
                  lang === 'en' ? 'text-[#0D1117] bg-[#F0C44B] font-semibold' : 'text-slate-400 hover:text-white'
                }`}
              >
                EN
              </button>
            </div>
            <span className="text-slate-500">© {new Date().getFullYear()} Sukari</span>
          </div>
        </div>
      </footer>

      <CartDrawer
        open={cartOpen}
        onClose={() => setCartOpen(false)}
        cart={cart}
        onUpdateQty={handleUpdateCartQty}
        onRemoveItem={handleRemoveCartItem}
        selectedZone={selectedZone}
        onZoneChange={setSelectedZone}
        isAuthenticated={Boolean(user)}
        onSignIn={handleSignIn}
        onCheckout={handleCheckout}
      />

      {toast && (
        <div
          role="status"
          className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 bg-[#0D1117] text-white border border-[#D4A017]/50 px-5 py-2.5 text-xs font-medium shadow-lg"
        >
          {toast}
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <MarketplaceApp />
    </ErrorBoundary>
  );
}
