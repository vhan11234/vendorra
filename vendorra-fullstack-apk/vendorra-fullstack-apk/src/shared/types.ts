import { z } from 'zod';

export type UserRole = 'buyer' | 'seller' | 'user' | 'admin';
export type ProductStatus = 'pending' | 'approved' | 'rejected';
export type OrderStatus =
  | 'Pending'
  | 'Processing'
  | 'Shipped'
  | 'Delivered'
  | 'Return Requested'
  | 'Cancelled';

export interface User {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  role: UserRole;
  location: string;
  joinedAt: string;
}

export type PublicUser = Omit<User, 'passwordHash'>;

export interface Product {
  id: string;
  qrCode: string;
  title: string;
  price: number;
  category: string;
  condition: string;
  stock: number;
  sellerId: string;
  sellerName: string;
  location: string;
  coords?: { lat: number; lng: number };
  status: ProductStatus;
  description: string;
  image: string;
  createdAt: string;
}

export interface OrderItem {
  productId: string;
  title: string;
  price: number;
  qty: number;
}

export interface Order {
  id: string;
  buyerId: string;
  buyerName: string;
  items: OrderItem[];
  subtotal: number;
  shipping: number;
  total: number;
  address: string;
  status: OrderStatus;
  estimatedDelivery?: string;
  statusUpdatedAt?: string;
  returnReason?: string;
  autoAdvanceDisabled?: boolean;
  stockRestored?: boolean;
  createdAt: string;
}

export interface NotificationItem {
  id: string;
  userId?: string;
  title: string;
  body: string;
  type: 'order' | 'admin' | 'info';
  read: boolean;
  createdAt: string;
}

export interface CartItem { productId: string; qty: number; }

export interface DatabaseSchema {
  users: User[];
  products: Product[];
  orders: Order[];
  notifications: NotificationItem[];
  carts?: Record<string, CartItem[]>;
}

export const RegisterSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(80),
  email: z.string().trim().email('Valid email required').toLowerCase(),
  password: z.string().min(6, 'Password must be at least 6 characters').max(128),
  location: z.string().trim().max(120).optional().default('Bacolod City, PH')
});

export const LoginSchema = z.object({
  email: z.string().trim().email().toLowerCase(),
  password: z.string().min(1)
});

export const CreateProductSchema = z.object({
  title: z.string().trim().min(3).max(120),
  price: z.coerce.number().positive().max(10_000_000),
  category: z.string().trim().min(2).max(40),
  condition: z.enum(['Brand New', 'Like New', 'Gently Used']).default('Brand New'),
  stock: z.coerce.number().int().min(1).max(9999),
  location: z.string().trim().min(2).max(140),
  coords: z.object({ lat: z.number(), lng: z.number() }).optional(),
  description: z.string().trim().min(10).max(2000),
  image: z.string().max(1_500_000).optional().default('')
});

export const CreateOrderSchema = z.object({
  address: z.string().trim().min(4).max(240),
  items: z.array(
    z.object({
      productId: z.string().min(1),
      qty: z.coerce.number().int().min(1).max(100)
    })
  ).min(1, 'Order must contain at least one item')
});

export const ShipOrderSchema = z.object({
  estimatedDelivery: z.string().trim().min(2, 'Delivery ETA is required').max(120)
});

export const ReturnOrderSchema = z.object({
  reason: z.string().trim().min(2).max(240).optional().default('Item issue reported upon receiving')
});

export const ModerateProductSchema = z.object({
  status: z.enum(['approved', 'rejected', 'pending'])
});

export const UpdateOrderStatusSchema = z.object({
  status: z.enum(['Pending', 'Processing', 'Shipped', 'Delivered', 'Return Requested', 'Cancelled'])
});
