import fs from 'node:fs';
import path from 'node:path';
import type { CartItem, DatabaseSchema, NotificationItem, Order, Product, User } from '../../shared/types.js';
import { hashPassword } from '../middleware/auth.js';

const DATA_FILE = path.resolve(process.env.DATA_FILE || './data/vendorra.json');

function buildSeedData(): DatabaseSchema {
  return {
    users: [
      {
        id: 'u-buyer',
        name: 'Maya Santos',
        email: 'maya@vendorra.ph',
        passwordHash: hashPassword('password123'),
        role: 'buyer',
        location: 'Bacolod City, PH',
        joinedAt: '2026-10-12'
      },
      {
        id: 'u-seller',
        name: 'Carlo Reyes',
        email: 'carlo@vendorra.ph',
        passwordHash: hashPassword('password123'),
        role: 'seller',
        location: 'Iloilo City, PH',
        joinedAt: '2026-10-18'
      },
      {
        id: 'u-admin',
        name: 'Alex Cruz',
        email: 'admin@vendorra.ph',
        passwordHash: hashPassword('admin123'),
        role: 'admin',
        location: 'Bacolod City, PH',
        joinedAt: '2026-09-01'
      }
    ],
    products: [
      {
        id: 'p-1001',
        qrCode: 'VND-1001',
        title: 'AeroPulse Terracotta ANC Headphones',
        price: 4290,
        category: 'Electronics',
        condition: 'Like New',
        stock: 6,
        sellerId: 'u-seller',
        sellerName: 'Carlo Reyes',
        location: 'Bacolod City, Negros Occidental',
        coords: { lat: 10.6765, lng: 122.9509 },
        status: 'approved',
        description: 'Active noise-canceling over-ear Bluetooth 5.3 headphones with 40-hour battery life and USB-C fast charging.',
        image: '',
        createdAt: '2026-12-07T09:30:00Z'
      },
      {
        id: 'p-1002',
        qrCode: 'VND-1002',
        title: 'KeyCraft 75% Burnt Orange Mechanical Keyboard',
        price: 3650,
        category: 'Electronics',
        condition: 'Brand New',
        stock: 4,
        sellerId: 'u-buyer',
        sellerName: 'Maya Santos',
        location: 'Lacson St, Bacolod City',
        coords: { lat: 10.684, lng: 122.9562 },
        status: 'approved',
        description: 'Hot-swappable 75% aluminum-frame mechanical keyboard with tactile switches and rotary volume knob.',
        image: '',
        createdAt: '2026-12-08T14:15:00Z'
      },
      {
        id: 'p-1003',
        qrCode: 'VND-1003',
        title: 'Handcrafted Cognac Leather Everyday Backpack',
        price: 2890,
        category: 'Bags & Fashion',
        condition: 'Brand New',
        stock: 5,
        sellerId: 'u-seller',
        sellerName: 'Carlo Reyes',
        location: 'Cebu City, Central Visayas',
        coords: { lat: 10.3157, lng: 123.8854 },
        status: 'approved',
        description: 'Full-grain cognac leather minimalist daypack with padded 15-inch laptop sleeve and brass YKK zippers.',
        image: '',
        createdAt: '2026-12-08T16:40:00Z'
      },
      {
        id: 'p-1004',
        qrCode: 'VND-1004',
        title: 'Artisan Terracotta Pour-Over Coffee Dripper Set',
        price: 1250,
        category: 'Home & Coffee',
        condition: 'Brand New',
        stock: 9,
        sellerId: 'u-buyer',
        sellerName: 'Maya Santos',
        location: 'Talisay City, Negros Occidental',
        coords: { lat: 10.7376, lng: 122.9675 },
        status: 'approved',
        description: 'Wheel-thrown speckled stoneware pour-over dripper paired with a matching 300ml ceramic mug.',
        image: '',
        createdAt: '2026-12-09T08:10:00Z'
      },
      {
        id: 'p-1005',
        qrCode: 'VND-1005',
        title: 'Studio Desk Wireless Charging Pad (Matte Amber)',
        price: 890,
        category: 'Accessories',
        condition: 'Brand New',
        stock: 8,
        sellerId: 'u-seller',
        sellerName: 'Carlo Reyes',
        location: 'Bacolod City, Negros Occidental',
        coords: { lat: 10.6712, lng: 122.948 },
        status: 'pending',
        description: '15W Qi2 magnetic wireless charger wrapped in warm amber vegan leather with braided USB-C cable.',
        image: '',
        createdAt: '2026-12-10T01:20:00Z'
      }
    ],
    orders: [
      {
        id: 'ORD-2026-881',
        buyerId: 'u-buyer',
        buyerName: 'Maya Santos',
        items: [
          { productId: 'p-1003', title: 'Handcrafted Cognac Leather Everyday Backpack', price: 2890, qty: 1 }
        ],
        subtotal: 2890,
        shipping: 120,
        total: 3010,
        address: 'Brgy. Villamonte, Bacolod City, Negros Occidental',
        status: 'Shipped',
        estimatedDelivery: 'Est. Tomorrow, 2:00 PM',
        statusUpdatedAt: '2026-12-09T15:00:00Z',
        autoAdvanceDisabled: true,
        stockRestored: false,
        createdAt: '2026-12-09T11:25:00Z'
      }
    ],
    notifications: [
      {
        id: 'n-1',
        title: 'Order ORD-2026-881 Shipped',
        body: 'Your Handcrafted Cognac Leather Everyday Backpack is on its way.',
        type: 'order',
        read: false,
        createdAt: '2026-12-09T15:00:00Z'
      }
    ]
  };
}

class VendorraStore {
  private data: DatabaseSchema;
  private filePath: string;

  constructor(filePath: string) {
    this.filePath = filePath;
    this.data = this.loadOrSeed();
  }

  private loadOrSeed(): DatabaseSchema {
    try {
      if (fs.existsSync(this.filePath)) {
        const raw = fs.readFileSync(this.filePath, 'utf8');
        const parsed = JSON.parse(raw) as DatabaseSchema;
        if (Array.isArray(parsed.users) && Array.isArray(parsed.products)) {
          parsed.users = parsed.users.map(u => {
            if (u.id === 'u-buyer' || u.email === 'maya@vendorra.ph') return { ...u, role: 'buyer' };
            if (u.id === 'u-seller' || u.email === 'carlo@vendorra.ph') return { ...u, role: 'seller' };
            if (u.id === 'u-admin' || u.email === 'admin@vendorra.ph') return { ...u, role: 'admin' };
            return u;
          });
          if (!parsed.carts) parsed.carts = {};
          return parsed;
        }
      }
    } catch {
      // Fall through to seed
    }
    const seeded = buildSeedData();
    this.data = seeded;
    this.persist();
    return seeded;
  }

  private persist(): void {
    const dir = path.dirname(this.filePath);
    fs.mkdirSync(dir, { recursive: true });
    const tmp = `${this.filePath}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(this.data, null, 2), 'utf8');
    fs.renameSync(tmp, this.filePath);
  }

  reset(): void {
    this.data = buildSeedData();
    this.persist();
  }

  getUsers(): User[] {
    return this.data.users;
  }

  getUserById(id: string): User | undefined {
    return this.data.users.find(u => u.id === id);
  }

  getUserByEmail(email: string): User | undefined {
    return this.data.users.find(u => u.email.toLowerCase() === email.toLowerCase());
  }

  addUser(user: User): User {
    this.data.users.push(user);
    this.persist();
    return user;
  }

  getProducts(): Product[] {
    return this.data.products;
  }

  getProductById(id: string): Product | undefined {
    return this.data.products.find(p => p.id === id);
  }

  getProductByQr(qrCode: string): Product | undefined {
    const target = qrCode.trim().toUpperCase();
    return this.data.products.find(p => p.qrCode.toUpperCase() === target);
  }

  addProduct(product: Product): Product {
    this.data.products.unshift(product);
    this.persist();
    return product;
  }

  updateProductStatus(id: string, status: Product['status']): Product | undefined {
    const p = this.getProductById(id);
    if (!p) return undefined;
    p.status = status;
    this.persist();
    return p;
  }

  deleteProduct(id: string): boolean {
    const prev = this.data.products.length;
    this.data.products = this.data.products.filter(p => p.id !== id);
    if (this.data.products.length !== prev) {
      this.persist();
      return true;
    }
    return false;
  }

  advanceDynamicOrders(): boolean {
    const now = Date.now();
    let changed = false;

    for (const o of this.data.orders) {
      if (o.autoAdvanceDisabled) continue;
      if (o.status === 'Cancelled' || o.status === 'Delivered' || o.status === 'Return Requested') continue;

      const createdMs = Date.parse(o.createdAt);
      const updatedMs = Date.parse(o.statusUpdatedAt || o.createdAt);
      if (!Number.isFinite(createdMs)) continue;

      const elapsedTotal = (now - createdMs) / 1000;
      const elapsedSinceUpdate = Number.isFinite(updatedMs) ? (now - updatedMs) / 1000 : elapsedTotal;

      if (o.status === 'Pending' && elapsedTotal >= 15) {
        o.status = 'Processing';
        o.statusUpdatedAt = new Date(now).toISOString();
        this.data.notifications.unshift({
          id: `n-${now}-${Math.floor(Math.random() * 1000)}`,
          userId: o.buyerId,
          title: `Order ${o.id} Confirmed`,
          body: 'Payment & stock verified. Seller is now preparing your order.',
          type: 'order',
          read: false,
          createdAt: o.statusUpdatedAt
        });
        changed = true;
      } else if (o.status === 'Processing' && elapsedTotal >= 35) {
        o.status = 'Shipped';
        o.estimatedDelivery = o.estimatedDelivery || 'Est. Today, 2–4 hrs (Courier Dispatched)';
        o.statusUpdatedAt = new Date(now).toISOString();
        this.data.notifications.unshift({
          id: `n-${now}-${Math.floor(Math.random() * 1000)}`,
          userId: o.buyerId,
          title: `Order ${o.id} Shipped`,
          body: `Your package is on the way! ETA: ${o.estimatedDelivery}.`,
          type: 'order',
          read: false,
          createdAt: o.statusUpdatedAt
        });
        changed = true;
      } else if (o.status === 'Shipped' && elapsedTotal >= 60 && elapsedSinceUpdate >= 25) {
        o.status = 'Delivered';
        o.statusUpdatedAt = new Date(now).toISOString();
        o.autoAdvanceDisabled = true;
        this.data.notifications.unshift({
          id: `n-${now}-${Math.floor(Math.random() * 1000)}`,
          userId: o.buyerId,
          title: `Order ${o.id} Delivered`,
          body: 'Order marked as delivered. You can still request a return if needed.',
          type: 'order',
          read: false,
          createdAt: o.statusUpdatedAt
        });
        changed = true;
      }
    }

    if (changed) this.persist();
    return changed;
  }

  getOrders(): Order[] {
    this.advanceDynamicOrders();
    return this.data.orders;
  }

  getOrderById(orderId: string): Order | undefined {
    this.advanceDynamicOrders();
    return this.data.orders.find(x => x.id === orderId);
  }

  addOrder(order: Order): Order {
    this.data.orders.unshift(order);
    this.persist();
    return order;
  }

  decrementStock(productId: string, qty: number): void {
    const p = this.getProductById(productId);
    if (p) {
      p.stock = Math.max(0, p.stock - qty);
      this.persist();
    }
  }

  restoreOrderStock(order: Order): void {
    if (order.stockRestored) return;
    for (const item of order.items) {
      const p = this.getProductById(item.productId);
      if (p) {
        p.stock += item.qty;
      }
    }
    order.stockRestored = true;
    this.persist();
  }

  updateOrder(orderId: string, patch: Partial<Order>): Order | undefined {
    const o = this.data.orders.find(x => x.id === orderId);
    if (!o) return undefined;
    Object.assign(o, patch);
    this.persist();
    return o;
  }

  updateOrderStatus(orderId: string, status: Order['status']): Order | undefined {
    const o = this.data.orders.find(x => x.id === orderId);
    if (!o) return undefined;
    o.status = status;
    o.statusUpdatedAt = new Date().toISOString();
    o.autoAdvanceDisabled = true;
    if (status === 'Cancelled') {
      this.restoreOrderStock(o);
    }
    this.persist();
    return o;
  }

  getNotifications(): NotificationItem[] {
    return this.data.notifications;
  }

  getCart(userId: string): CartItem[] {
    if (!this.data.carts) this.data.carts = {};
    return this.data.carts[userId] || [];
  }

  setCart(userId: string, items: CartItem[]): CartItem[] {
    if (!this.data.carts) this.data.carts = {};
    this.data.carts[userId] = items;
    this.persist();
    return items;
  }

  addNotification(n: NotificationItem): void {
    this.data.notifications.unshift(n);
    this.persist();
  }
}

export const store = new VendorraStore(DATA_FILE);
