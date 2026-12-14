import { Router } from 'express';
import { CreateProductSchema } from '../../shared/types.js';
import { store } from '../db/store.js';
import { requireAuth, type AuthenticatedRequest } from '../middleware/auth.js';

export const productsRouter = Router();

productsRouter.get('/', (req, res) => {
  const search = String(req.query.search || '').trim().toLowerCase();
  const category = String(req.query.category || 'All');
  const includeAll = req.query.status === 'all';

  let list = store.getProducts();
  if (!includeAll) {
    list = list.filter(p => p.status === 'approved');
  }
  if (category && category !== 'All') {
    list = list.filter(p => p.category === category);
  }
  if (search) {
    list = list.filter(
      p =>
        p.title.toLowerCase().includes(search) ||
        p.description.toLowerCase().includes(search) ||
        p.sellerName.toLowerCase().includes(search) ||
        p.qrCode.toLowerCase().includes(search)
    );
  }
  res.json({ products: list });
});

productsRouter.get('/qr/:code', (req, res) => {
  const product = store.getProductByQr(String(req.params.code || ''));
  if (!product) {
    res.status(404).json({ error: 'Listing not found for that QR code' });
    return;
  }
  res.json({ product });
});

productsRouter.get('/:id', (req, res) => {
  const product = store.getProductById(String(req.params.id || ''));
  if (!product) {
    res.status(404).json({ error: 'Product not found' });
    return;
  }
  res.json({ product });
});

productsRouter.post('/', requireAuth, (req: AuthenticatedRequest, res) => {
  const parsed = CreateProductSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid product payload' });
    return;
  }
  const user = req.user!;
  const qrNum = 1001 + store.getProducts().length + Math.floor(Math.random() * 90);
  const product = store.addProduct({
    id: `p-${Date.now()}`,
    qrCode: `VND-${qrNum}`,
    ...parsed.data,
    sellerId: user.id,
    sellerName: user.name,
    status: user.role === 'admin' ? 'approved' : 'pending',
    createdAt: new Date().toISOString()
  });
  store.addNotification({
    id: `n-${Date.now()}`,
    title: product.status === 'pending' ? 'New Listing Pending Review' : 'Listing Published',
    body: `"${product.title}" was listed by ${user.name}.`,
    type: product.status === 'pending' ? 'admin' : 'info',
    read: false,
    createdAt: new Date().toISOString()
  });
  res.status(201).json({ product });
});

productsRouter.delete('/:id', requireAuth, (req: AuthenticatedRequest, res) => {
  const product = store.getProductById(String(req.params.id || ''));
  if (!product) {
    res.status(404).json({ error: 'Product not found' });
    return;
  }
  if (product.sellerId !== req.user!.id && req.user!.role !== 'admin') {
    res.status(403).json({ error: 'You can only delete your own listings' });
    return;
  }
  store.deleteProduct(product.id);
  res.json({ deleted: true, id: product.id });
});
