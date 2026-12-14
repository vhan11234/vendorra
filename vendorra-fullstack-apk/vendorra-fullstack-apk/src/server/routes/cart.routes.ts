import { Router } from 'express';
import { z } from 'zod';
import { store } from '../db/store.js';
import { requireAuth, type AuthenticatedRequest } from '../middleware/auth.js';

export const cartRouter = Router();

const UpdateCartSchema = z.object({
  items: z.array(
    z.object({
      productId: z.string().min(1),
      qty: z.coerce.number().int().min(1).max(100)
    })
  )
});

cartRouter.get('/', requireAuth, (req: AuthenticatedRequest, res) => {
  res.json({ items: store.getCart(req.user!.id) });
});

cartRouter.put('/', requireAuth, (req: AuthenticatedRequest, res) => {
  const parsed = UpdateCartSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid cart payload' });
    return;
  }
  const saved = store.setCart(req.user!.id, parsed.data.items);
  res.json({ items: saved });
});
