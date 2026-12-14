import { Router } from 'express';
import {
  CreateOrderSchema,
  ReturnOrderSchema,
  ShipOrderSchema,
  type OrderItem
} from '../../shared/types.js';
import { store } from '../db/store.js';
import { requireAuth, type AuthenticatedRequest } from '../middleware/auth.js';

export const ordersRouter = Router();

// Returns orders placed by the user AND orders containing products sold by the user
ordersRouter.get('/me', requireAuth, (req: AuthenticatedRequest, res) => {
  const userId = req.user!.id;
  const myProductIds = new Set(
    store.getProducts().filter(p => p.sellerId === userId).map(p => p.id)
  );
  const orders = store.getOrders().filter(
    o => o.buyerId === userId || o.items.some(it => myProductIds.has(it.productId))
  );
  res.json({ orders });
});

ordersRouter.post('/', requireAuth, (req: AuthenticatedRequest, res) => {
  const parsed = CreateOrderSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid order payload' });
    return;
  }

  const orderItems: OrderItem[] = [];
  let subtotal = 0;

  for (const reqItem of parsed.data.items) {
    const product = store.getProductById(reqItem.productId);
    if (!product || product.status !== 'approved') {
      res.status(400).json({ error: `Product ${reqItem.productId} is unavailable` });
      return;
    }
    if (reqItem.qty > product.stock) {
      res.status(409).json({ error: `Insufficient stock for "${product.title}" (available: ${product.stock})` });
      return;
    }
    subtotal += product.price * reqItem.qty;
    orderItems.push({
      productId: product.id,
      title: product.title,
      price: product.price,
      qty: reqItem.qty
    });
  }

  for (const line of orderItems) {
    store.decrementStock(line.productId, line.qty);
  }

  const shipping = 120;
  const nowIso = new Date().toISOString();
  const order = store.addOrder({
    id: `ORD-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 900)}`,
    buyerId: req.user!.id,
    buyerName: req.user!.name,
    items: orderItems,
    subtotal,
    shipping,
    total: subtotal + shipping,
    address: parsed.data.address,
    status: 'Pending',
    estimatedDelivery: 'Est. 1–2 days (Local Delivery)',
    statusUpdatedAt: nowIso,
    autoAdvanceDisabled: false,
    stockRestored: false,
    createdAt: nowIso
  });

  store.addNotification({
    id: `n-${Date.now()}`,
    userId: req.user!.id,
    title: `Order ${order.id} Placed`,
    body: `Confirmed order totaling ₱${order.total.toLocaleString('en-PH')}. Auto-confirming shortly.`,
    type: 'order',
    read: false,
    createdAt: nowIso
  });

  res.status(201).json({ order });
});

// Seller ships order and sets Delivery ETA
ordersRouter.patch('/:id/ship', requireAuth, (req: AuthenticatedRequest, res) => {
  const orderId = String(req.params.id || '');
  const order = store.getOrderById(orderId);
  if (!order) {
    res.status(404).json({ error: 'Order not found' });
    return;
  }

  const parsed = ShipOrderSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Delivery ETA required' });
    return;
  }

  const userId = req.user!.id;
  const isAdmin = req.user!.role === 'admin';
  const myProductIds = new Set(store.getProducts().filter(p => p.sellerId === userId).map(p => p.id));
  const isSellerOfOrder = order.items.some(it => myProductIds.has(it.productId));

  if (!isSellerOfOrder && !isAdmin) {
    res.status(403).json({ error: 'Only the seller or admin can ship this order' });
    return;
  }

  if (order.status !== 'Pending' && order.status !== 'Processing') {
    res.status(409).json({ error: `Cannot ship order in "${order.status}" status` });
    return;
  }

  const nowIso = new Date().toISOString();
  const updated = store.updateOrder(orderId, {
    status: 'Shipped',
    estimatedDelivery: parsed.data.estimatedDelivery,
    statusUpdatedAt: nowIso
  });

  store.addNotification({
    id: `n-${Date.now()}`,
    userId: order.buyerId,
    title: `Order ${order.id} Shipped`,
    body: `Seller dispatched your order. ETA: ${parsed.data.estimatedDelivery}.`,
    type: 'order',
    read: false,
    createdAt: nowIso
  });

  res.json({ order: updated });
});

// Buyer cancels order ONLY before it is shipped (Pending or Processing)
ordersRouter.patch('/:id/cancel', requireAuth, (req: AuthenticatedRequest, res) => {
  const orderId = String(req.params.id || '');
  const order = store.getOrderById(orderId);
  if (!order) {
    res.status(404).json({ error: 'Order not found' });
    return;
  }

  if (order.buyerId !== req.user!.id && req.user!.role !== 'admin') {
    res.status(403).json({ error: 'Only the buyer or admin can cancel this order' });
    return;
  }

  if (order.status !== 'Pending' && order.status !== 'Processing') {
    res.status(409).json({
      error: 'Order is already shipped or delivered. Please use "Request Return" instead.'
    });
    return;
  }

  const nowIso = new Date().toISOString();
  store.restoreOrderStock(order);
  const updated = store.updateOrder(orderId, {
    status: 'Cancelled',
    statusUpdatedAt: nowIso,
    autoAdvanceDisabled: true
  });

  store.addNotification({
    id: `n-${Date.now()}`,
    userId: order.buyerId,
    title: `Order ${order.id} Cancelled`,
    body: 'Order was cancelled and product stock has been restored.',
    type: 'order',
    read: false,
    createdAt: nowIso
  });

  res.json({ order: updated });
});

// Buyer confirms order received (Shipped -> Delivered)
ordersRouter.patch('/:id/receive', requireAuth, (req: AuthenticatedRequest, res) => {
  const orderId = String(req.params.id || '');
  const order = store.getOrderById(orderId);
  if (!order) {
    res.status(404).json({ error: 'Order not found' });
    return;
  }

  if (order.buyerId !== req.user!.id && req.user!.role !== 'admin') {
    res.status(403).json({ error: 'Only the buyer can confirm delivery' });
    return;
  }

  if (order.status !== 'Shipped') {
    res.status(409).json({ error: `Cannot confirm receipt when order is "${order.status}"` });
    return;
  }

  const nowIso = new Date().toISOString();
  const updated = store.updateOrder(orderId, {
    status: 'Delivered',
    statusUpdatedAt: nowIso,
    autoAdvanceDisabled: true
  });

  store.addNotification({
    id: `n-${Date.now()}`,
    userId: order.buyerId,
    title: `Order ${order.id} Received`,
    body: 'Buyer confirmed order receipt. Transaction complete!',
    type: 'order',
    read: false,
    createdAt: nowIso
  });

  res.json({ order: updated });
});

// Buyer requests return / refuses delivery once Shipped or Delivered (flags Admin)
ordersRouter.patch('/:id/return', requireAuth, (req: AuthenticatedRequest, res) => {
  const orderId = String(req.params.id || '');
  const order = store.getOrderById(orderId);
  if (!order) {
    res.status(404).json({ error: 'Order not found' });
    return;
  }

  if (order.buyerId !== req.user!.id && req.user!.role !== 'admin') {
    res.status(403).json({ error: 'Only the buyer can request a return' });
    return;
  }

  if (order.status !== 'Shipped' && order.status !== 'Delivered') {
    res.status(409).json({ error: 'Returns can only be requested once an order is shipped or delivered.' });
    return;
  }

  const parsed = ReturnOrderSchema.safeParse(req.body || {});
  const reason = parsed.success ? parsed.data.reason : 'Issue reported upon receiving';
  const nowIso = new Date().toISOString();
  const updated = store.updateOrder(orderId, {
    status: 'Return Requested',
    returnReason: reason,
    statusUpdatedAt: nowIso,
    autoAdvanceDisabled: true
  });

  store.addNotification({
    id: `n-${Date.now()}`,
    title: `Return Requested: ${order.id}`,
    body: `${order.buyerName} requested a return: "${reason}". Admin review needed.`,
    type: 'admin',
    read: false,
    createdAt: nowIso
  });

  res.json({ order: updated });
});
