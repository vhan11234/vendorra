import { Router } from 'express';
import { CreateOrderSchema, type OrderItem } from '../../shared/types.js';
import { store } from '../db/store.js';
import { requireAuth, type AuthenticatedRequest } from '../middleware/auth.js';

export const ordersRouter = Router();

ordersRouter.get('/me', requireAuth, (req: AuthenticatedRequest, res) => {
  const orders = store.getOrders().filter(o => o.buyerId === req.user!.id);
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
    createdAt: new Date().toISOString()
  });

  store.addNotification({
    id: `n-${Date.now()}`,
    userId: req.user!.id,
    title: `Order ${order.id} Placed`,
    body: `Confirmed order totaling ₱${order.total.toLocaleString('en-PH')}.`,
    type: 'order',
    read: false,
    createdAt: new Date().toISOString()
  });

  res.status(201).json({ order });
});
