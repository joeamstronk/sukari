# Sukari Security Specification

## Data Invariants
1. **Identity & Privilege Isolation**: No user may self-assign admin status or mutate another user's profile or private PII (`/users/{uid}/private/info`).
2. **Real-Time Inventory Integrity**: Only the owning vendor (or verified admin) can create, delete, or edit product metadata/price. Buyers can only decrement `stock` (`incoming.stock < existing.stock && incoming.stock >= 0`) alongside `updatedAt == request.time`.
3. **Order Scope & Terminal Locks**: Every order references a single `buyerId` and single `vendorId`. Only buyer, vendor, or admin can read it. Delivered or cancelled orders cannot revert state; vendors may only flip `payoutSettled` from `false` to `true` when issuing a payout.
4. **Automated Payout Isolation**: Payout documents are readable and writable exclusively by their `vendorId` owner or admin. Settled (`status == 'paid'`) payouts are immutable for non-admins.
5. **Route Optimization Ownership**: Delivery routes are readable and updatable only by their `dispatcherId` or admin; completed routes are locked.
6. **Temporal & Volumetric Bounds**: All `createdAt` and `updatedAt` timestamps must match `request.time`. All strings, IDs, prices, stocks, and arrays enforce explicit min/max limits.

## Dirty Dozen Adversarial Payloads
1. **Admin Escalation**: Create `/users/u1` with `{ role: "admin" }` → `PERMISSION_DENIED`.
2. **Shadow Field Injection**: Update `/products/p1` with extra `{ featuredOverride: true }` → `PERMISSION_DENIED`.
3. **Spoofed Product Owner**: Create `/products/p2` as `u1` with `vendorId: "other_vendor"` → `PERMISSION_DENIED`.
4. **Buyer Price Tampering**: Buyer updates `/products/p1` changing `price` from `6.5` to `0.01` → `PERMISSION_DENIED`.
5. **Negative Inventory Attack**: Buyer updates `/products/p1` setting `stock: -5` → `PERMISSION_DENIED`.
6. **Client Timestamp Forgery**: Create `/orders/o1` with client-provided `createdAt` in the past → `PERMISSION_DENIED`.
7. **PII Leak Attempt**: User `u2` reads `/users/u1/private/info` → `PERMISSION_DENIED`.
8. **Cross-Vendor Payout Read**: Vendor `v2` lists `/payouts` belonging to `v1` → `PERMISSION_DENIED`.
9. **Double Payout Settlement**: Vendor updates `/orders/o1` where `payoutSettled` is already `true` → `PERMISSION_DENIED`.
10. **Delivered Order Reopen**: Vendor changes `/orders/o1` status from `delivered` back to `placed` → `PERMISSION_DENIED`.
11. **Oversized Order Line Items**: Create `/orders/o2` with `items.size() == 25` (exceeds max 20) → `PERMISSION_DENIED`.
12. **Poisoned Document ID**: Create `/products/` with 200-char ID or invalid characters → `PERMISSION_DENIED`.
