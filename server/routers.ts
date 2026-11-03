import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, protectedProcedure, adminProcedure, router } from "./_core/trpc";
import { z } from "zod";
import { nanoid } from "nanoid";
import * as db from "./db";
import { storagePut, storageGetSignedUrl } from "./storage";
import { notifyOwner } from "./_core/notification";
import { createRazorpayOrder, verifyPaymentSignature } from "./razorpay";

export const appRouter = router({
  system: systemRouter,
  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return { success: true } as const;
    }),
  }),

  // ============ CATEGORIES ============
  categories: router({
    list: publicProcedure.query(async () => {
      return db.getAllCategories();
    }),
    create: adminProcedure.input(z.object({
      name: z.string().min(1),
      slug: z.string().min(1),
      description: z.string().optional(),
      imageUrl: z.string().optional(),
      sortOrder: z.number().optional(),
    })).mutation(async ({ input }) => {
      await db.createCategory(input);
      return { success: true };
    }),
  }),

  // ============ PRODUCTS ============
  products: router({
    list: publicProcedure.input(z.object({
      classLevel: z.string().optional(),
      subject: z.string().optional(),
      materialType: z.string().optional(),
      categoryId: z.number().optional(),
      search: z.string().optional(),
      isFeatured: z.boolean().optional(),
      limit: z.number().optional(),
      offset: z.number().optional(),
    }).optional()).query(async ({ input }) => {
      return db.getProducts(input ?? {});
    }),
    bySlug: publicProcedure.input(z.object({ slug: z.string() })).query(async ({ input }) => {
      return db.getProductBySlug(input.slug);
    }),
    byId: publicProcedure.input(z.object({ id: z.number() })).query(async ({ input }) => {
      return db.getProductById(input.id);
    }),
    create: adminProcedure.input(z.object({
      title: z.string().min(1),
      slug: z.string().min(1),
      description: z.string().optional(),
      price: z.string(),
      originalPrice: z.string().optional(),
      categoryId: z.number(),
      classLevel: z.enum(["10th", "12th"]),
      subject: z.string(),
      materialType: z.enum(["TMA", "Solved Papers", "Guess Papers", "Notes", "Study Material"]),
      fileKey: z.string().optional(),
      fileUrl: z.string().optional(),
      previewUrl: z.string().optional(),
      thumbnailUrl: z.string().optional(),
      downloadLimit: z.number().optional(),
      isActive: z.boolean().optional(),
      isFeatured: z.boolean().optional(),
    })).mutation(async ({ input }) => {
      await db.createProduct(input);
      return { success: true };
    }),
    update: adminProcedure.input(z.object({
      id: z.number(),
      title: z.string().optional(),
      slug: z.string().optional(),
      description: z.string().optional(),
      price: z.string().optional(),
      originalPrice: z.string().optional(),
      categoryId: z.number().optional(),
      classLevel: z.enum(["10th", "12th"]).optional(),
      subject: z.string().optional(),
      materialType: z.enum(["TMA", "Solved Papers", "Guess Papers", "Notes", "Study Material"]).optional(),
      fileKey: z.string().optional(),
      fileUrl: z.string().optional(),
      previewUrl: z.string().optional(),
      thumbnailUrl: z.string().optional(),
      downloadLimit: z.number().optional(),
      isActive: z.boolean().optional(),
      isFeatured: z.boolean().optional(),
    })).mutation(async ({ input }) => {
      const { id, ...data } = input;
      await db.updateProduct(id, data);
      return { success: true };
    }),
    delete: adminProcedure.input(z.object({ id: z.number() })).mutation(async ({ input }) => {
      await db.deleteProduct(input.id);
      return { success: true };
    }),
  }),

  // ============ CART ============
  cart: router({
    list: protectedProcedure.query(async ({ ctx }) => {
      return db.getCartItems(ctx.user.id);
    }),
    add: protectedProcedure.input(z.object({ productId: z.number() })).mutation(async ({ ctx, input }) => {
      await db.addToCart(ctx.user.id, input.productId);
      return { success: true };
    }),
    remove: protectedProcedure.input(z.object({ productId: z.number() })).mutation(async ({ ctx, input }) => {
      await db.removeFromCart(ctx.user.id, input.productId);
      return { success: true };
    }),
    updateQuantity: protectedProcedure.input(z.object({ productId: z.number(), quantity: z.number() })).mutation(async ({ ctx, input }) => {
      await db.updateCartItemQuantity(ctx.user.id, input.productId, input.quantity);
      return { success: true };
    }),
    clear: protectedProcedure.mutation(async ({ ctx }) => {
      await db.clearCart(ctx.user.id);
      return { success: true };
    }),
  }),

  // ============ ORDERS ============
  orders: router({
    create: protectedProcedure.input(z.object({
      couponCode: z.string().optional(),
      customerName: z.string().min(1),
      customerEmail: z.string().optional(),
      customerPhone: z.string().trim().min(10).max(20),
    })).mutation(async ({ ctx, input }) => {
      const cartItems = await db.getCartItems(ctx.user.id);
      if (cartItems.length === 0) throw new Error("Cart is empty");

      // Accept common Indian formatting such as +91 98765 43210, but store one
      // canonical ten-digit value in both the order and the user's profile.
      const phoneDigits = input.customerPhone.replace(/\D/g, "");
      const customerPhone = phoneDigits.length === 12 && phoneDigits.startsWith("91")
        ? phoneDigits.slice(2)
        : phoneDigits;
      if (customerPhone.length !== 10) {
        throw new Error("Please enter a valid 10-digit phone number");
      }
      await db.updateUserPhone(ctx.user.id, customerPhone);

      let totalAmount = 0;
      const items = cartItems.map(item => {
        const price = Number(item.product?.price ?? 0);
        totalAmount += price * (item.quantity || 1);
        return {
          productId: item.productId,
          productTitle: item.product?.title ?? "Unknown",
          price: String(price),
          quantity: item.quantity || 1,
        };
      });

      let discountAmount = 0;
      if (input.couponCode) {
        const coupon = await db.getCouponByCode(input.couponCode);
        if (coupon && coupon.isActive) {
          const minOrder = Number(coupon.minOrderAmount ?? 0);
          if (totalAmount >= minOrder) {
            if (coupon.discountType === "percentage") {
              discountAmount = totalAmount * Number(coupon.discountValue) / 100;
            } else {
              discountAmount = Number(coupon.discountValue);
            }
            if (discountAmount > totalAmount) discountAmount = totalAmount;
            await db.incrementCouponUsage(input.couponCode);
          }
        }
      }

      const finalAmount = totalAmount - discountAmount;
      const orderNumber = `DWA-${Date.now()}-${nanoid(6)}`;
      const isZeroTotal = finalAmount <= 0;

      const order = await db.createOrder({
        userId: ctx.user.id,
        orderNumber,
        totalAmount: String(finalAmount),
        discountAmount: String(discountAmount),
        couponCode: input.couponCode,
        customerName: input.customerName,
        customerEmail: input.customerEmail || ctx.user.email || "",
        customerPhone,
        customerAddress: "",
        customerCity: "",
        customerState: "",
        customerPincode: "",
        items,
      });

      // For zero-total orders, skip Razorpay and auto-complete
      if (isZeroTotal) {
        // Mark order as paid
        await db.updateOrderPayment(orderNumber, {
          status: "paid",
          razorpayOrderId: "",
        });

        // Create download entries for all items
        const productIds = items.map(item => {
          const prod = cartItems.find(ci => ci.product?.title === item.productTitle);
          return prod?.productId || 0;
        }).filter(id => id > 0);
        await db.createDownloadEntries(ctx.user.id, order.id, productIds);

        // Notify owner
        try {
          await notifyOwner({
            title: `New Order (100% Discount): ${orderNumber}`,
            content: `New order from ${input.customerName} (${input.customerPhone}) for ₹0 (100% discount applied). Items: ${items.map(i => i.productTitle).join(", ")}`,
          });
        } catch (e) {
          console.error("Failed to notify owner:", e);
        }

        return { orderNumber, totalAmount: finalAmount, razorpayOrderId: "", order, isZeroTotal: true };
      }

      // Create Razorpay order for paid orders
      const amountInPaise = Math.round(finalAmount * 100);
      const razorpayOrder = await createRazorpayOrder({
        amount: amountInPaise,
        receipt: orderNumber,
        notes: {
          orderNumber,
          customerName: input.customerName,
          customerPhone,
        },
      });

      // Store razorpay order id
      await db.updateOrderPayment(orderNumber, {
        status: "pending",
        razorpayOrderId: razorpayOrder.id,
      });

      // Notify owner about new order
      try {
        await notifyOwner({
          title: `New Order: ${orderNumber}`,
          content: `New order from ${input.customerName} (${customerPhone}) for ₹${finalAmount}. Items: ${items.map(i => i.productTitle).join(", ")}`,
        });
      } catch (e) {
        console.error("Failed to notify owner:", e);
      }

      return { orderNumber, totalAmount: finalAmount, razorpayOrderId: razorpayOrder.id, order, isZeroTotal: false };
    }),
    myOrders: protectedProcedure.query(async ({ ctx }) => {
      return db.getUserOrders(ctx.user.id);
    }),
    byNumber: protectedProcedure.input(z.object({ orderNumber: z.string() })).query(async ({ ctx, input }) => {
      const order = await db.getOrderByNumber(input.orderNumber);
      if (!order) return null;
      if (order.userId !== ctx.user.id && ctx.user.role !== "admin") return null;
      return order;
    }),
    confirmPayment: protectedProcedure.input(z.object({
      orderNumber: z.string(),
      razorpayOrderId: z.string(),
      razorpayPaymentId: z.string(),
      razorpaySignature: z.string(),
    })).mutation(async ({ ctx, input }) => {
      // Verify Razorpay payment signature
      const isValid = verifyPaymentSignature({
        razorpayOrderId: input.razorpayOrderId,
        razorpayPaymentId: input.razorpayPaymentId,
        razorpaySignature: input.razorpaySignature,
      });

      if (!isValid) {
        await db.updateOrderPayment(input.orderNumber, { status: "failed" });
        throw new Error("Payment verification failed. Invalid signature.");
      }

      await db.updateOrderPayment(input.orderNumber, {
        status: "paid",
        razorpayOrderId: input.razorpayOrderId,
        razorpayPaymentId: input.razorpayPaymentId,
        razorpaySignature: input.razorpaySignature,
        paymentMethod: "razorpay",
      });

      // Create download entries
      const order = await db.getOrderByNumber(input.orderNumber);
      if (order) {
        const productIds = order.items.map(i => i.productId);
        await db.createDownloadEntries(ctx.user.id, order.id, productIds);
      }

      // Clear cart
      await db.clearCart(ctx.user.id);

      return { success: true };
    }),
    // Admin: list all orders
    listAll: adminProcedure.input(z.object({
      limit: z.number().optional(),
      offset: z.number().optional(),
    }).optional()).query(async ({ input }) => {
      return db.getAllOrders(input?.limit, input?.offset);
    }),
    // Admin: update order status
    updateStatus: adminProcedure.input(z.object({
      orderNumber: z.string(),
      status: z.enum(["pending", "paid", "failed", "refunded"]),
    })).mutation(async ({ input }) => {
      await db.updateOrderPayment(input.orderNumber, { status: input.status });
      return { success: true };
    }),
  }),

  // ============ DOWNLOADS ============
  downloads: router({
    myDownloads: protectedProcedure.query(async ({ ctx }) => {
      return db.getUserDownloads(ctx.user.id);
    }),
    getLink: protectedProcedure.input(z.object({ productId: z.number() })).mutation(async ({ ctx, input }) => {
      const entry = await db.getDownloadEntry(ctx.user.id, input.productId);
      if (!entry) throw new Error("No download access for this product");
      if (entry.downloadCount >= entry.maxDownloads) throw new Error("Download limit reached");

      const product = await db.getProductById(input.productId);
      if (!product?.fileKey) throw new Error("File not available");

      await db.incrementDownloadCount(entry.id);
      const signedUrl = await storageGetSignedUrl(product.fileKey);
      return { url: signedUrl, remainingDownloads: entry.maxDownloads - entry.downloadCount - 1 };
    }),
  }),

  // ============ COUPONS ============
  coupons: router({
    validate: publicProcedure.input(z.object({ code: z.string(), orderAmount: z.number() })).query(async ({ input }) => {
      const coupon = await db.getCouponByCode(input.code);
      if (!coupon) return { valid: false, message: "Invalid coupon code" };
      if (!coupon.isActive) return { valid: false, message: "Coupon is no longer active" };
      if (coupon.expiresAt && new Date(coupon.expiresAt) < new Date()) return { valid: false, message: "Coupon has expired" };
      if (coupon.maxUses && coupon.usedCount >= coupon.maxUses) return { valid: false, message: "Coupon usage limit reached" };
      const minOrder = Number(coupon.minOrderAmount ?? 0);
      if (input.orderAmount < minOrder) return { valid: false, message: `Minimum order amount is ₹${minOrder}` };

      let discount = 0;
      if (coupon.discountType === "percentage") {
        discount = input.orderAmount * Number(coupon.discountValue) / 100;
      } else {
        discount = Number(coupon.discountValue);
      }
      if (discount > input.orderAmount) discount = input.orderAmount;

      return { valid: true, discount, discountType: coupon.discountType, discountValue: Number(coupon.discountValue), message: `Coupon applied! You save ₹${discount.toFixed(2)}` };
    }),
    // Admin
    list: adminProcedure.query(async () => {
      return db.getAllCoupons();
    }),
    create: adminProcedure.input(z.object({
      code: z.string().min(1),
      discountType: z.enum(["percentage", "fixed"]),
      discountValue: z.string(),
      minOrderAmount: z.string().optional(),
      maxUses: z.number().optional(),
      isActive: z.boolean().optional(),
      expiresAt: z.date().optional(),
    })).mutation(async ({ input }) => {
      const discountVal = Number(input.discountValue);
      if (input.discountType === "percentage" && discountVal >= 100) {
        throw new Error("Percentage discount must be less than 100%");
      }
      await db.createCoupon(input);
      return { success: true };
    }),
    update: adminProcedure.input(z.object({
      id: z.number(),
      code: z.string().optional(),
      discountType: z.enum(["percentage", "fixed"]).optional(),
      discountValue: z.string().optional(),
      minOrderAmount: z.string().optional(),
      maxUses: z.number().optional(),
      isActive: z.boolean().optional(),
      expiresAt: z.date().optional(),
    })).mutation(async ({ input }) => {
      const { id, ...data } = input;
      if (data.discountType === "percentage" && data.discountValue) {
        const discountVal = Number(data.discountValue);
        if (discountVal >= 100) {
          throw new Error("Percentage discount must be less than 100%");
        }
      }
      await db.updateCoupon(id, data);
      return { success: true };
    }),
  }),

  // ============ BLOG ============
  blog: router({
    published: publicProcedure.input(z.object({
      limit: z.number().optional(),
      offset: z.number().optional(),
    }).optional()).query(async ({ input }) => {
      return db.getPublishedBlogPosts(input?.limit, input?.offset);
    }),
    bySlug: publicProcedure.input(z.object({ slug: z.string() })).query(async ({ input }) => {
      return db.getBlogPostBySlug(input.slug);
    }),
    // Admin
    listAll: adminProcedure.query(async () => {
      return db.getAllBlogPosts();
    }),
    create: adminProcedure.input(z.object({
      title: z.string().min(1),
      slug: z.string().min(1),
      content: z.string().optional(),
      excerpt: z.string().optional(),
      coverImageUrl: z.string().optional(),
      isPublished: z.boolean().optional(),
      publishedAt: z.date().optional(),
    })).mutation(async ({ ctx, input }) => {
      await db.createBlogPost({ ...input, authorId: ctx.user.id });
      return { success: true };
    }),
    update: adminProcedure.input(z.object({
      id: z.number(),
      title: z.string().optional(),
      slug: z.string().optional(),
      content: z.string().optional(),
      excerpt: z.string().optional(),
      coverImageUrl: z.string().optional(),
      isPublished: z.boolean().optional(),
      publishedAt: z.date().optional(),
    })).mutation(async ({ input }) => {
      const { id, ...data } = input;
      await db.updateBlogPost(id, data);
      return { success: true };
    }),
    delete: adminProcedure.input(z.object({ id: z.number() })).mutation(async ({ input }) => {
      await db.deleteBlogPost(input.id);
      return { success: true };
    }),
  }),

  // ============ ADMIN ============
  admin: router({
    stats: adminProcedure.query(async () => {
      return db.getAdminStats();
    }),
    users: adminProcedure.query(async () => {
      return db.getAllUsers();
    }),
    uploadFile: adminProcedure.input(z.object({
      fileName: z.string(),
      fileData: z.string(), // base64 encoded
      contentType: z.string(),
    })).mutation(async ({ input }) => {
      const buffer = Buffer.from(input.fileData, "base64");
      const key = `products/${nanoid(8)}-${input.fileName}`;
      const result = await storagePut(key, buffer, input.contentType);
      return result;
    }),
  }),
});

export type AppRouter = typeof appRouter;
