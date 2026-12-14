import { Router } from 'express';
import { ModerateProductSchema, UpdateOrderStatusSchema } from '../../shared/types.js';
import { store } from '../db/store.js';
import { requireAdmin, requireAuth } from '../middleware/auth.js';

export const adminRouter = Router();

adminRouter.use(requireAuth, requireAdmin);

adminRouter.get('/overview', (_req, res) => {
  const products = store.getProducts();
  const orders = store.getOrders();
  const users = store.getUsers().map(({ passwordHash: _ignored, ...u }) => u);
  const gmv = orders.reduce((sum, o) => sum + (o.status !== 'Cancelled' ? o.total : 0), 0);

  res.json({
    metrics: {
      gmv,
      activeListings: products.filter(p => p.status === 'approved').length,
      pendingApprovals: products.filter(p => p.status === 'pending').length,
      totalOrders: orders.length,
      totalUsers: users.length
    },
    products,
    orders,
    users
  });
});

adminRouter.patch('/products/:id/status', (req, res) => {
  const parsed = ModerateProductSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid status' });
    return;
  }
  const updated = store.updateProductStatus(String(req.params.id || ''), parsed.data.status);
  if (!updated) {
    res.status(404).json({ error: 'Product not found' });
    return;
  }
  store.addNotification({
    id: `n-${Date.now()}`,
    title: `Listing ${updated.status}`,
    body: `"${updated.title}" was marked as ${updated.status} by Admin.`,
    type: 'info',
    read: false,
    createdAt: new Date().toISOString()
  });
  res.json({ product: updated });
});

adminRouter.patch('/orders/:id/status', (req, res) => {
  const parsed = UpdateOrderStatusSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid order status' });
    return;
  }
  const updated = store.updateOrderStatus(String(req.params.id || ''), parsed.data.status);
  if (!updated) {
    res.status(404).json({ error: 'Order not found' });
    return;
  }
  store.addNotification({
    id: `n-${Date.now()}`,
    userId: updated.buyerId,
    title: `Order ${updated.id} ${updated.status}`,
    body: `Your order status is now ${updated.status}.`,
    type: 'order',
    read: false,
    createdAt: new Date().toISOString()
  });
  res.json({ order: updated });
});
