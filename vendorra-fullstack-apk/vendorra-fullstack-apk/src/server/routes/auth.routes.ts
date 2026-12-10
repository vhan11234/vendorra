import { Router } from 'express';
import { LoginSchema, RegisterSchema } from '../../shared/types.js';
import { store } from '../db/store.js';
import { hashPassword, requireAuth, signToken, verifyPassword, type AuthenticatedRequest } from '../middleware/auth.js';

export const authRouter = Router();

authRouter.post('/register', (req, res) => {
  const parsed = RegisterSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid registration payload' });
    return;
  }
  const { name, email, password, location } = parsed.data;
  if (store.getUserByEmail(email)) {
    res.status(409).json({ error: 'An account with this email already exists' });
    return;
  }
  const user = store.addUser({
    id: `u-${Date.now()}`,
    name,
    email,
    passwordHash: hashPassword(password),
    role: 'user',
    location,
    joinedAt: new Date().toISOString().slice(0, 10)
  });
  const token = signToken(user.id, user.role);
  const { passwordHash: _ignored, ...publicUser } = user;
  res.status(201).json({ token, user: publicUser });
});

authRouter.post('/login', (req, res) => {
  const parsed = LoginSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Email and password are required' });
    return;
  }
  const user = store.getUserByEmail(parsed.data.email);
  if (!user || !verifyPassword(parsed.data.password, user.passwordHash)) {
    res.status(401).json({ error: 'Invalid email or password' });
    return;
  }
  const token = signToken(user.id, user.role);
  const { passwordHash: _ignored, ...publicUser } = user;
  res.json({ token, user: publicUser });
});

authRouter.get('/me', requireAuth, (req: AuthenticatedRequest, res) => {
  res.json({ user: req.user });
});
