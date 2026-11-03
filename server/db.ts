import { eq, and, like, or, desc, asc, sql, inArray } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import {
  InsertUser, users, categories, products, cartItems,
  orders, orderItems, downloads, coupons, blogPosts,
  type Category, type Product, type Order, type OrderItem, type Download, type Coupon, type BlogPost
} from "../drizzle/schema";
import { ENV } from './_core/env';

let _db: ReturnType<typeof drizzle> | null = null;

export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = drizzle(process.env.DATABASE_URL);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

// ============ USER HELPERS ============
export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) throw new Error("User openId is required for upsert");
  const db = await getDb();
  if (!db) return;
  try {
    const values: InsertUser = { openId: user.openId };
    const updateSet: Record<string, unknown> = {};
    const textFields = ["name", "email", "loginMethod", "phone"] as const;
    type TextField = (typeof textFields)[number];
    const assignNullable = (field: TextField) => {
      const value = user[field];
      if (value === undefined) return;
      const normalized = value ?? null;
      (values as any)[field] = normalized;
      updateSet[field] = normalized;
    };
    textFields.forEach(assignNullable);
    if (user.lastSignedIn !== undefined) { values.lastSignedIn = user.lastSignedIn; updateSet.lastSignedIn = user.lastSignedIn; }
    if (user.role !== undefined) { values.role = user.role; updateSet.role = user.role; }
    else if (user.openId === ENV.ownerOpenId) { values.role = 'admin'; updateSet.role = 'admin'; }
    if (!values.lastSignedIn) values.lastSignedIn = new Date();
    if (Object.keys(updateSet).length === 0) updateSet.lastSignedIn = new Date();
    await db.insert(users).values(values).onDuplicateKeyUpdate({ set: updateSet });
  } catch (error) {
    console.error("[Database] Failed to upsert user:", error);
    throw error;
  }
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function getAllUsers() {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(users).orderBy(desc(users.createdAt));
}

export async function updateUserPhone(userId: number, phone: string) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  await db.update(users).set({ phone }).where(eq(users.id, userId));
}

// ============ CATEGORY HELPERS ============
export async function getAllCategories() {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(categories).orderBy(asc(categories.sortOrder));
}

export async function getCategoryBySlug(slug: string) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(categories).where(eq(categories.slug, slug)).limit(1);
  return result[0];
}

export async function createCategory(data: { name: string; slug: string; description?: string; imageUrl?: string; sortOrder?: number }) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  await db.insert(categories).values(data);
}

// ============ PRODUCT HELPERS ============
export async function getProducts(filters?: { classLevel?: string; subject?: string; materialType?: string; categoryId?: number; search?: string; isFeatured?: boolean; isActive?: boolean; limit?: number; offset?: number }) {
  const db = await getDb();
  if (!db) return { products: [], total: 0 };
  const conditions = [];
  if (filters?.isActive !== undefined) conditions.push(eq(products.isActive, filters.isActive));
  else conditions.push(eq(products.isActive, true));
  if (filters?.classLevel) conditions.push(eq(products.classLevel, filters.classLevel as any));
  if (filters?.subject) conditions.push(eq(products.subject, filters.subject));
  if (filters?.materialType) conditions.push(eq(products.materialType, filters.materialType as any));
  if (filters?.categoryId) conditions.push(eq(products.categoryId, filters.categoryId));
  if (filters?.isFeatured) conditions.push(eq(products.isFeatured, true));
  if (filters?.search) {
    conditions.push(or(like(products.title, `%${filters.search}%`), like(products.subject, `%${filters.search}%`)));
  }
  const where = conditions.length > 0 ? and(...conditions) : undefined;
  const [items, countResult] = await Promise.all([
    db.select().from(products).where(where).orderBy(desc(products.createdAt)).limit(filters?.limit ?? 50).offset(filters?.offset ?? 0),
    db.select({ count: sql<number>`count(*)` }).from(products).where(where),
  ]);
  return { products: items, total: Number(countResult[0]?.count ?? 0) };
}

export async function getProductBySlug(slug: string) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(products).where(eq(products.slug, slug)).limit(1);
  return result[0];
}

export async function getProductById(id: number) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(products).where(eq(products.id, id)).limit(1);
  return result[0];
}

export async function createProduct(data: any) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  const result = await db.insert(products).values(data);
  return result;
}

export async function updateProduct(id: number, data: any) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  await db.update(products).set(data).where(eq(products.id, id));
}

export async function deleteProduct(id: number) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  await db.delete(products).where(eq(products.id, id));
}

// ============ CART HELPERS ============
export async function getCartItems(userId: number) {
  const db = await getDb();
  if (!db) return [];
  const items = await db.select().from(cartItems).where(eq(cartItems.userId, userId));
  if (items.length === 0) return [];
  const productIds = items.map(i => i.productId);
  const prods = await db.select().from(products).where(inArray(products.id, productIds));
  return items.map(item => ({
    ...item,
    product: prods.find(p => p.id === item.productId),
  }));
}

export async function addToCart(userId: number, productId: number) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  const existing = await db.select().from(cartItems).where(and(eq(cartItems.userId, userId), eq(cartItems.productId, productId))).limit(1);
  if (existing.length > 0) {
    await db.update(cartItems).set({ quantity: (existing[0].quantity || 1) + 1 }).where(eq(cartItems.id, existing[0].id));
  } else {
    await db.insert(cartItems).values({ userId, productId, quantity: 1 });
  }
}

export async function removeFromCart(userId: number, productId: number) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  await db.delete(cartItems).where(and(eq(cartItems.userId, userId), eq(cartItems.productId, productId)));
}

export async function clearCart(userId: number) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  await db.delete(cartItems).where(eq(cartItems.userId, userId));
}

export async function updateCartItemQuantity(userId: number, productId: number, quantity: number) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  if (quantity <= 0) {
    await removeFromCart(userId, productId);
  } else {
    await db.update(cartItems).set({ quantity }).where(and(eq(cartItems.userId, userId), eq(cartItems.productId, productId)));
  }
}

// ============ ORDER HELPERS ============
export async function createOrder(data: {
  userId: number; orderNumber: string; totalAmount: string; discountAmount?: string;
  couponCode?: string; customerName?: string; customerEmail?: string; customerPhone?: string;
  customerAddress?: string; customerCity?: string; customerState?: string; customerPincode?: string;
  items: { productId: number; productTitle: string; price: string; quantity: number }[];
}) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  const { items, ...orderData } = data;
  await db.insert(orders).values(orderData);
  const [order] = await db.select().from(orders).where(eq(orders.orderNumber, data.orderNumber)).limit(1);
  if (order && items.length > 0) {
    await db.insert(orderItems).values(items.map(item => ({ ...item, orderId: order.id })));
  }
  return order;
}

export async function getOrderByNumber(orderNumber: string) {
  const db = await getDb();
  if (!db) return undefined;
  const [order] = await db.select().from(orders).where(eq(orders.orderNumber, orderNumber)).limit(1);
  if (!order) return undefined;
  const items = await db.select().from(orderItems).where(eq(orderItems.orderId, order.id));
  return { ...order, items };
}

export async function getOrderById(id: number) {
  const db = await getDb();
  if (!db) return undefined;
  const [order] = await db.select().from(orders).where(eq(orders.id, id)).limit(1);
  if (!order) return undefined;
  const items = await db.select().from(orderItems).where(eq(orderItems.orderId, order.id));
  return { ...order, items };
}

export async function getUserOrders(userId: number) {
  const db = await getDb();
  if (!db) return [];
  const userOrders = await db.select().from(orders).where(eq(orders.userId, userId)).orderBy(desc(orders.createdAt));
  const allItems = userOrders.length > 0
    ? await db.select().from(orderItems).where(inArray(orderItems.orderId, userOrders.map(o => o.id)))
    : [];
  return userOrders.map(order => ({
    ...order,
    items: allItems.filter(item => item.orderId === order.id),
  }));
}

export async function getAllOrders(limit = 50, offset = 0) {
  const db = await getDb();
  if (!db) return { orders: [], total: 0 };
  const [items, countResult] = await Promise.all([
    db.select().from(orders).orderBy(desc(orders.createdAt)).limit(limit).offset(offset),
    db.select({ count: sql<number>`count(*)` }).from(orders),
  ]);
  return { orders: items, total: Number(countResult[0]?.count ?? 0) };
}

export async function updateOrderPayment(orderNumber: string, data: {
  status: "pending" | "paid" | "failed" | "refunded";
  razorpayOrderId?: string; razorpayPaymentId?: string; razorpaySignature?: string; paymentMethod?: string;
}) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  await db.update(orders).set(data).where(eq(orders.orderNumber, orderNumber));
}

// ============ DOWNLOAD HELPERS ============
export async function createDownloadEntries(userId: number, orderId: number, productIds: number[]) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  // Fetch per-product download limits
  const prods = await db.select().from(products).where(inArray(products.id, productIds));
  const entries = productIds.map(productId => {
    const prod = prods.find(p => p.id === productId);
    return { userId, productId, orderId, downloadCount: 0, maxDownloads: prod?.downloadLimit ?? 5 };
  });
  await db.insert(downloads).values(entries);
}

export async function getUserDownloads(userId: number) {
  const db = await getDb();
  if (!db) return [];
  const dls = await db.select().from(downloads).where(eq(downloads.userId, userId));
  if (dls.length === 0) return [];
  const productIds = dls.map(d => d.productId);
  const prods = await db.select().from(products).where(inArray(products.id, productIds));
  return dls.map(dl => ({ ...dl, product: prods.find(p => p.id === dl.productId) }));
}

export async function getDownloadEntry(userId: number, productId: number) {
  const db = await getDb();
  if (!db) return undefined;
  const [entry] = await db.select().from(downloads).where(and(eq(downloads.userId, userId), eq(downloads.productId, productId))).limit(1);
  return entry;
}

export async function incrementDownloadCount(downloadId: number) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  await db.update(downloads).set({ downloadCount: sql`${downloads.downloadCount} + 1`, lastDownloadAt: new Date() }).where(eq(downloads.id, downloadId));
}

// ============ COUPON HELPERS ============
export async function getCouponByCode(code: string) {
  const db = await getDb();
  if (!db) return undefined;
  const [coupon] = await db.select().from(coupons).where(eq(coupons.code, code.toUpperCase())).limit(1);
  return coupon;
}

export async function getAllCoupons() {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(coupons).orderBy(desc(coupons.createdAt));
}

export async function createCoupon(data: any) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  await db.insert(coupons).values({ ...data, code: data.code.toUpperCase() });
}

export async function updateCoupon(id: number, data: any) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  await db.update(coupons).set(data).where(eq(coupons.id, id));
}

export async function incrementCouponUsage(code: string) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  await db.update(coupons).set({ usedCount: sql`${coupons.usedCount} + 1` }).where(eq(coupons.code, code.toUpperCase()));
}

// ============ BLOG HELPERS ============
export async function getPublishedBlogPosts(limit = 20, offset = 0) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(blogPosts).where(eq(blogPosts.isPublished, true)).orderBy(desc(blogPosts.publishedAt)).limit(limit).offset(offset);
}

export async function getBlogPostBySlug(slug: string) {
  const db = await getDb();
  if (!db) return undefined;
  const [post] = await db.select().from(blogPosts).where(eq(blogPosts.slug, slug)).limit(1);
  return post;
}

export async function getAllBlogPosts() {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(blogPosts).orderBy(desc(blogPosts.createdAt));
}

export async function createBlogPost(data: any) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  await db.insert(blogPosts).values(data);
}

export async function updateBlogPost(id: number, data: any) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  await db.update(blogPosts).set(data).where(eq(blogPosts.id, id));
}

export async function deleteBlogPost(id: number) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  await db.delete(blogPosts).where(eq(blogPosts.id, id));
}

// ============ ADMIN STATS ============
export async function getAdminStats() {
  const db = await getDb();
  if (!db) return { totalUsers: 0, totalOrders: 0, totalRevenue: 0, totalProducts: 0 };
  const [userCount] = await db.select({ count: sql<number>`count(*)` }).from(users);
  const [orderCount] = await db.select({ count: sql<number>`count(*)` }).from(orders).where(eq(orders.status, "paid"));
  const [revenueResult] = await db.select({ total: sql<string>`COALESCE(SUM(totalAmount), 0)` }).from(orders).where(eq(orders.status, "paid"));
  const [productCount] = await db.select({ count: sql<number>`count(*)` }).from(products);
  return {
    totalUsers: Number(userCount?.count ?? 0),
    totalOrders: Number(orderCount?.count ?? 0),
    totalRevenue: Number(revenueResult?.total ?? 0),
    totalProducts: Number(productCount?.count ?? 0),
  };
}
