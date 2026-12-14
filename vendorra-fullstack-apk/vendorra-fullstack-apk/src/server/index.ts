import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express, { type NextFunction, type Request, type Response } from 'express';
import compression from 'compression';
import cors from 'cors';
import helmet from 'helmet';
import { authRouter } from './routes/auth.routes.js';
import { productsRouter } from './routes/products.routes.js';
import { ordersRouter } from './routes/orders.routes.js';
import { cartRouter } from './routes/cart.routes.js';
import { adminRouter } from './routes/admin.routes.js';
import { store } from './db/store.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PUBLIC_DIR = path.resolve(__dirname, '../../public');

export function createApp() {
  const app = express();

  app.use(helmet({ contentSecurityPolicy: false }));
  app.use(cors());
  app.use(compression());
  app.use(express.json({ limit: '2mb' }));

  // Health & Sync Check
  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      service: 'vendorra-marketplace',
      timestamp: new Date().toISOString(),
      counts: {
        products: store.getProducts().length,
        orders: store.getOrders().length,
        users: store.getUsers().length
      }
    });
  });

  app.get('/api/notifications', (_req, res) => {
    res.json({ notifications: store.getNotifications() });
  });

  app.use('/api/auth', authRouter);
  app.use('/api/products', productsRouter);
  app.use('/api/orders', ordersRouter);
  app.use('/api/cart', cartRouter);
  app.use('/api/admin', adminRouter);

  // Serve Mobile PWA & Web Frontend
  app.use(express.static(PUBLIC_DIR));
  app.get('*', (_req, res) => {
    res.sendFile(path.join(PUBLIC_DIR, 'index.html'));
  });

  // Centralized error handler
  app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
    console.error('[Vendorra Error]', err.message);
    res.status(500).json({ error: 'Internal server error' });
  });

  return app;
}

const isDirectRun = process.argv[1] && path.resolve(process.argv[1]) === __filename;
if (isDirectRun) {
  const PORT = Number(process.env.PORT) || 3000;
  const app = createApp();
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Vendorra running on http://localhost:${PORT}`);
  });
}
