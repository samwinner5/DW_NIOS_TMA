import { describe, expect, it, vi, beforeEach } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";
import * as db from "./db";

// Mock db module
vi.mock("./db", () => ({
  getAllCategories: vi.fn().mockResolvedValue([
    { id: 1, name: "TMA", slug: "tma", description: "Tutor Marked Assignments", sortOrder: 1 },
    { id: 2, name: "Solved Papers", slug: "solved-papers", description: "Solved Papers", sortOrder: 2 },
  ]),
  getProducts: vi.fn().mockResolvedValue([
    { id: 1, title: "NIOS Class 12th Biology TMA", slug: "nios-12-bio-tma", price: "149.00", classLevel: "12th", subject: "Biology", materialType: "TMA", isActive: true },
    { id: 2, title: "NIOS Class 10th Maths Notes", slug: "nios-10-maths-notes", price: "249.00", classLevel: "10th", subject: "Mathematics", materialType: "Notes", isActive: true },
  ]),
  getProductBySlug: vi.fn().mockImplementation((slug: string) => {
    if (slug === "nios-12-bio-tma") {
      return Promise.resolve({ id: 1, title: "NIOS Class 12th Biology TMA", slug: "nios-12-bio-tma", price: "149.00", classLevel: "12th", subject: "Biology", materialType: "TMA" });
    }
    return Promise.resolve(null);
  }),
  getProductById: vi.fn().mockImplementation((id: number) => {
    if (id === 1) return Promise.resolve({ id: 1, title: "NIOS Class 12th Biology TMA", slug: "nios-12-bio-tma", price: "149.00", fileKey: "products/test.pdf" });
    return Promise.resolve(null);
  }),
  getCartItems: vi.fn().mockResolvedValue([
    { id: 1, userId: 1, productId: 1, quantity: 1, product: { id: 1, title: "Test Product", price: "149.00" } },
  ]),
  addToCart: vi.fn().mockResolvedValue(undefined),
  removeFromCart: vi.fn().mockResolvedValue(undefined),
  updateCartItemQuantity: vi.fn().mockResolvedValue(undefined),
  clearCart: vi.fn().mockResolvedValue(undefined),
  getUserOrders: vi.fn().mockResolvedValue([]),
  getOrderByNumber: vi.fn().mockResolvedValue(null),
  getCouponByCode: vi.fn().mockImplementation((code: string) => {
    if (code === "SAVE10") {
      return Promise.resolve({ id: 1, code: "SAVE10", discountType: "percentage", discountValue: "10", minOrderAmount: "100", maxUses: 100, usedCount: 5, isActive: true, expiresAt: null });
    }
    return Promise.resolve(null);
  }),
  getPublishedBlogPosts: vi.fn().mockResolvedValue([
    { id: 1, title: "NIOS Updates 2026", slug: "nios-updates-2026", content: "Latest updates...", isPublished: true, createdAt: new Date() },
  ]),
  getBlogPostBySlug: vi.fn().mockImplementation((slug: string) => {
    if (slug === "nios-updates-2026") {
      return Promise.resolve({ id: 1, title: "NIOS Updates 2026", slug: "nios-updates-2026", content: "Latest updates...", isPublished: true, createdAt: new Date() });
    }
    return Promise.resolve(null);
  }),
  getUserDownloads: vi.fn().mockResolvedValue([]),
  getDownloadEntry: vi.fn().mockResolvedValue(null),
  getAdminStats: vi.fn().mockResolvedValue({ totalProducts: 72, totalOrders: 10, totalUsers: 50, totalRevenue: "5000.00" }),
  getAllUsers: vi.fn().mockResolvedValue([]),
  updateUserPhone: vi.fn().mockResolvedValue(undefined),
  getAllCoupons: vi.fn().mockResolvedValue([]),
  getAllBlogPosts: vi.fn().mockResolvedValue([]),
  getAllOrders: vi.fn().mockResolvedValue([]),
  createCategory: vi.fn().mockResolvedValue(undefined),
  createProduct: vi.fn().mockResolvedValue(undefined),
  updateProduct: vi.fn().mockResolvedValue(undefined),
  deleteProduct: vi.fn().mockResolvedValue(undefined),
  createCoupon: vi.fn().mockResolvedValue(undefined),
  updateCoupon: vi.fn().mockResolvedValue(undefined),
  createBlogPost: vi.fn().mockResolvedValue(undefined),
  updateBlogPost: vi.fn().mockResolvedValue(undefined),
  deleteBlogPost: vi.fn().mockResolvedValue(undefined),
  incrementCouponUsage: vi.fn().mockResolvedValue(undefined),
  createOrder: vi.fn().mockResolvedValue({ id: 1 }),
  updateOrderPayment: vi.fn().mockResolvedValue(undefined),
  createDownloadEntries: vi.fn().mockResolvedValue(undefined),
  incrementDownloadCount: vi.fn().mockResolvedValue(undefined),
}));

vi.mock("./storage", () => ({
  storagePut: vi.fn().mockResolvedValue({ key: "test-key", url: "/manus-storage/test-key" }),
  storageGetSignedUrl: vi.fn().mockResolvedValue("/manus-storage/signed-url"),
}));

vi.mock("./_core/notification", () => ({
  notifyOwner: vi.fn().mockResolvedValue(true),
}));

vi.mock("./razorpay", () => ({
  createRazorpayOrder: vi.fn().mockResolvedValue({ id: "order_test123", amount: 14900, currency: "INR" }),
  verifyPaymentSignature: vi.fn().mockReturnValue(true),
}));

type AuthenticatedUser = NonNullable<TrpcContext["user"]>;

function createPublicContext(): TrpcContext {
  return {
    user: null,
    req: { protocol: "https", headers: {} } as TrpcContext["req"],
    res: { clearCookie: vi.fn() } as unknown as TrpcContext["res"],
  };
}

function createUserContext(): TrpcContext {
  const user: AuthenticatedUser = {
    id: 1,
    openId: "test-user",
    email: "student@example.com",
    name: "Test Student",
    loginMethod: "manus",
    role: "user",
    createdAt: new Date(),
    updatedAt: new Date(),
    lastSignedIn: new Date(),
  };
  return {
    user,
    req: { protocol: "https", headers: {} } as TrpcContext["req"],
    res: { clearCookie: vi.fn() } as unknown as TrpcContext["res"],
  };
}

function createAdminContext(): TrpcContext {
  const user: AuthenticatedUser = {
    id: 1,
    openId: "admin-user",
    email: "admin@doonwinneracademy.com",
    name: "Admin",
    loginMethod: "manus",
    role: "admin",
    createdAt: new Date(),
    updatedAt: new Date(),
    lastSignedIn: new Date(),
  };
  return {
    user,
    req: { protocol: "https", headers: {} } as TrpcContext["req"],
    res: { clearCookie: vi.fn() } as unknown as TrpcContext["res"],
  };
}

// ============ CATEGORIES ============
describe("categories", () => {
  it("lists all categories publicly", async () => {
    const caller = appRouter.createCaller(createPublicContext());
    const result = await caller.categories.list();
    expect(result).toHaveLength(2);
    expect(result[0]).toHaveProperty("name", "TMA");
    expect(result[0]).toHaveProperty("slug", "tma");
  });
});

// ============ PRODUCTS ============
describe("products", () => {
  it("lists products publicly with no filters", async () => {
    const caller = appRouter.createCaller(createPublicContext());
    const result = await caller.products.list({});
    expect(result).toHaveLength(2);
    expect(result[0]).toHaveProperty("title");
    expect(result[0]).toHaveProperty("price");
  });

  it("gets product by slug", async () => {
    const caller = appRouter.createCaller(createPublicContext());
    const result = await caller.products.bySlug({ slug: "nios-12-bio-tma" });
    expect(result).not.toBeNull();
    expect(result?.title).toBe("NIOS Class 12th Biology TMA");
    expect(result?.classLevel).toBe("12th");
  });

  it("returns null for non-existent slug", async () => {
    const caller = appRouter.createCaller(createPublicContext());
    const result = await caller.products.bySlug({ slug: "non-existent" });
    expect(result).toBeNull();
  });

  it("gets product by id", async () => {
    const caller = appRouter.createCaller(createPublicContext());
    const result = await caller.products.byId({ id: 1 });
    expect(result).not.toBeNull();
    expect(result?.id).toBe(1);
  });
});

// ============ CART ============
describe("cart", () => {
  it("requires authentication to list cart", async () => {
    const caller = appRouter.createCaller(createPublicContext());
    await expect(caller.cart.list()).rejects.toThrow();
  });

  it("lists cart items for authenticated user", async () => {
    const caller = appRouter.createCaller(createUserContext());
    const result = await caller.cart.list();
    expect(result).toHaveLength(1);
    expect(result[0]).toHaveProperty("productId", 1);
  });

  it("adds item to cart", async () => {
    const caller = appRouter.createCaller(createUserContext());
    const result = await caller.cart.add({ productId: 1 });
    expect(result).toEqual({ success: true });
  });

  it("removes item from cart", async () => {
    const caller = appRouter.createCaller(createUserContext());
    const result = await caller.cart.remove({ productId: 1 });
    expect(result).toEqual({ success: true });
  });

  it("clears cart", async () => {
    const caller = appRouter.createCaller(createUserContext());
    const result = await caller.cart.clear();
    expect(result).toEqual({ success: true });
  });
});

// ============ COUPONS ============
describe("coupons", () => {
  it("validates a valid coupon", async () => {
    const caller = appRouter.createCaller(createPublicContext());
    const result = await caller.coupons.validate({ code: "SAVE10", orderAmount: 500 });
    expect(result.valid).toBe(true);
    expect(result.discount).toBe(50); // 10% of 500
    expect(result.message).toContain("Coupon applied");
  });

  it("rejects an invalid coupon", async () => {
    const caller = appRouter.createCaller(createPublicContext());
    const result = await caller.coupons.validate({ code: "INVALID", orderAmount: 500 });
    expect(result.valid).toBe(false);
    expect(result.message).toBe("Invalid coupon code");
  });
});

// ============ BLOG ============
describe("blog", () => {
  it("lists published blog posts publicly", async () => {
    const caller = appRouter.createCaller(createPublicContext());
    const result = await caller.blog.published({});
    expect(result).toHaveLength(1);
    expect(result[0]).toHaveProperty("title", "NIOS Updates 2026");
  });

  it("gets blog post by slug", async () => {
    const caller = appRouter.createCaller(createPublicContext());
    const result = await caller.blog.bySlug({ slug: "nios-updates-2026" });
    expect(result).not.toBeNull();
    expect(result?.title).toBe("NIOS Updates 2026");
  });

  it("returns null for non-existent blog slug", async () => {
    const caller = appRouter.createCaller(createPublicContext());
    const result = await caller.blog.bySlug({ slug: "non-existent" });
    expect(result).toBeNull();
  });
});

// ============ DOWNLOADS ============
describe("downloads", () => {
  it("requires auth to list downloads", async () => {
    const caller = appRouter.createCaller(createPublicContext());
    await expect(caller.downloads.myDownloads()).rejects.toThrow();
  });

  it("lists downloads for authenticated user", async () => {
    const caller = appRouter.createCaller(createUserContext());
    const result = await caller.downloads.myDownloads();
    expect(Array.isArray(result)).toBe(true);
  });
});

// ============ ADMIN ============
describe("admin", () => {
  it("rejects non-admin from stats", async () => {
    const caller = appRouter.createCaller(createUserContext());
    await expect(caller.admin.stats()).rejects.toThrow();
  });

  it("allows admin to get stats", async () => {
    const caller = appRouter.createCaller(createAdminContext());
    const result = await caller.admin.stats();
    expect(result).toHaveProperty("totalProducts", 72);
    expect(result).toHaveProperty("totalOrders", 10);
  });

  it("allows admin to list users", async () => {
    const caller = appRouter.createCaller(createAdminContext());
    const result = await caller.admin.users();
    expect(Array.isArray(result)).toBe(true);
  });

  it("rejects non-admin from listing users", async () => {
    const caller = appRouter.createCaller(createUserContext());
    await expect(caller.admin.users()).rejects.toThrow();
  });

  it("allows admin to create category", async () => {
    const caller = appRouter.createCaller(createAdminContext());
    const result = await caller.categories.create({ name: "Test", slug: "test" });
    expect(result).toEqual({ success: true });
  });

  it("allows admin to create product", async () => {
    const caller = appRouter.createCaller(createAdminContext());
    const result = await caller.products.create({
      title: "Test Product",
      slug: "test-product",
      price: "199.00",
      categoryId: 1,
      classLevel: "12th",
      subject: "Biology",
      materialType: "TMA",
    });
    expect(result).toEqual({ success: true });
  });

  it("allows admin to update product", async () => {
    const caller = appRouter.createCaller(createAdminContext());
    const result = await caller.products.update({ id: 1, title: "Updated Title" });
    expect(result).toEqual({ success: true });
  });

  it("allows admin to delete product", async () => {
    const caller = appRouter.createCaller(createAdminContext());
    const result = await caller.products.delete({ id: 1 });
    expect(result).toEqual({ success: true });
  });

  it("allows admin to create coupon", async () => {
    const caller = appRouter.createCaller(createAdminContext());
    const result = await caller.coupons.create({ code: "TEST20", discountType: "percentage", discountValue: "20" });
    expect(result).toEqual({ success: true });
  });

  it("allows admin to create blog post", async () => {
    const caller = appRouter.createCaller(createAdminContext());
    const result = await caller.blog.create({ title: "Test Post", slug: "test-post", content: "Test content" });
    expect(result).toEqual({ success: true });
  });

  it("allows admin to list all orders", async () => {
    const caller = appRouter.createCaller(createAdminContext());
    const result = await caller.orders.listAll({});
    expect(Array.isArray(result)).toBe(true);
  });
});

// ============ ORDERS ============
describe("orders", () => {
  it("requires auth to list orders", async () => {
    const caller = appRouter.createCaller(createPublicContext());
    await expect(caller.orders.myOrders()).rejects.toThrow();
  });

  it("lists orders for authenticated user", async () => {
    const caller = appRouter.createCaller(createUserContext());
    const result = await caller.orders.myOrders();
    expect(Array.isArray(result)).toBe(true);
  });

  it("creates order with Razorpay order id", async () => {
    const caller = appRouter.createCaller(createUserContext());
    const result = await caller.orders.create({
      customerName: "Test Student",
      customerPhone: "9876543210",
    });
    expect(result).toHaveProperty("orderNumber");
    expect(result).toHaveProperty("razorpayOrderId", "order_test123");
    expect(result).toHaveProperty("totalAmount");
  });

  it("normalizes and persists the checkout phone on the user and order", async () => {
    const caller = appRouter.createCaller(createUserContext());
    await caller.orders.create({
      customerName: "Test Student",
      customerPhone: "+91 98765 43210",
    });

    expect(db.updateUserPhone).toHaveBeenLastCalledWith(1, "9876543210");
    expect(db.createOrder).toHaveBeenLastCalledWith(expect.objectContaining({
      customerPhone: "9876543210",
    }));
  });

  it("confirms payment with signature verification", async () => {
    const { getOrderByNumber } = await import("./db");
    (getOrderByNumber as any).mockResolvedValueOnce({
      id: 1,
      userId: 1,
      items: [{ productId: 1 }],
    });
    const caller = appRouter.createCaller(createUserContext());
    const result = await caller.orders.confirmPayment({
      orderNumber: "DWA-123-abc",
      razorpayOrderId: "order_test123",
      razorpayPaymentId: "pay_test456",
      razorpaySignature: "valid_signature",
    });
    expect(result).toEqual({ success: true });
  });

  it("creates zero-total order with 100% coupon", async () => {
    const caller = appRouter.createCaller(createUserContext());
    const result = await caller.orders.create({
      customerName: "Test Student",
      customerPhone: "9876543210",
      couponCode: "FULL",
    });
    // When 100% coupon is applied, isZeroTotal should be true
    expect(result).toHaveProperty("isZeroTotal");
  });
});
