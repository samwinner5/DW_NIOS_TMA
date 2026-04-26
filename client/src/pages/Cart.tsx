import { useAuth } from "@/_core/hooks/useAuth";
import { getLoginUrl } from "@/const";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Input } from "@/components/ui/input";
import { trpc } from "@/lib/trpc";
import { Link, useLocation } from "wouter";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import WhatsAppButton from "@/components/WhatsAppButton";
import { toast } from "sonner";
import { ShoppingCart, Trash2, ArrowRight, FileText, Tag, Plus, Minus } from "lucide-react";
import { useState, useMemo } from "react";

export default function Cart() {
  const { isAuthenticated } = useAuth();
  const [, navigate] = useLocation();
  const utils = trpc.useUtils();

  const { data: cartItems, isLoading } = trpc.cart.list.useQuery(undefined, { enabled: isAuthenticated });

  const removeFromCart = trpc.cart.remove.useMutation({
    onSuccess: () => { toast.success("Removed from cart"); utils.cart.list.invalidate(); },
  });

  const updateQuantity = trpc.cart.updateQuantity.useMutation({
    onSuccess: () => { utils.cart.list.invalidate(); },
  });

  const [couponCode, setCouponCode] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState<{ code: string; discount: number } | null>(null);

  const subtotal = useMemo(() => {
    return cartItems?.reduce((sum, item) => sum + Number(item.product?.price ?? 0) * (item.quantity || 1), 0) ?? 0;
  }, [cartItems]);

  const handleApplyCoupon = async () => {
    if (!couponCode.trim()) return;
    const result = await utils.client.coupons.validate.query({ code: couponCode, orderAmount: subtotal });
    if (result.valid) {
      setAppliedCoupon({ code: couponCode, discount: result.discount ?? 0 });
      toast.success(result.message);
    } else {
      toast.error(result.message);
    }
  };

  const total = subtotal - (appliedCoupon?.discount ?? 0);

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen flex flex-col bg-background">
        <Navbar />
        <div className="container py-16 text-center flex-1">
          <ShoppingCart className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-gray-700 mb-2">Please Login to View Cart</h2>
          <p className="text-gray-500 mb-6">You need to be logged in to manage your cart</p>
          <a href={getLoginUrl()}><Button className="bg-[#1e3a8a] hover:bg-[#1e3a8a]/90 text-white">Login Now</Button></a>
        </div>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Navbar />

      <div className="container py-8 flex-1">
        <h1 className="text-2xl font-bold text-gray-900 mb-6" style={{ fontFamily: "var(--font-heading)" }}>
          Shopping Cart
        </h1>

        {isLoading ? (
          <div className="animate-pulse space-y-4">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="h-24 bg-gray-200 rounded-lg" />
            ))}
          </div>
        ) : !cartItems || cartItems.length === 0 ? (
          <div className="text-center py-16">
            <ShoppingCart className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <h2 className="text-xl font-semibold text-gray-700 mb-2">Your Cart is Empty</h2>
            <p className="text-gray-500 mb-6">Browse our study materials and add items to your cart</p>
            <Link href="/products"><Button className="bg-[#1e3a8a] hover:bg-[#1e3a8a]/90 text-white">Browse Products</Button></Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Cart Items */}
            <div className="lg:col-span-2 space-y-4">
              {cartItems.map(item => (
                <Card key={item.id} className="border-gray-100">
                  <CardContent className="p-4">
                    <div className="flex gap-4">
                      <div className="w-20 h-20 bg-gradient-to-br from-blue-50 to-blue-100 rounded-lg flex items-center justify-center shrink-0">
                        <FileText className="w-8 h-8 text-[#1e3a8a]/30" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <Link href={`/product/${item.product?.slug}`}>
                          <h3 className="font-semibold text-gray-900 hover:text-[#1e3a8a] transition-colors line-clamp-1 cursor-pointer">
                            {item.product?.title}
                          </h3>
                        </Link>
                        <p className="text-sm text-gray-500">{item.product?.subject} | Class {item.product?.classLevel}</p>
                        <div className="flex items-center gap-4 mt-2">
                          <div className="flex items-center gap-1 border rounded-md">
                            <Button
                              variant="ghost" size="icon" className="h-7 w-7"
                              onClick={() => updateQuantity.mutate({ productId: item.productId, quantity: Math.max(0, (item.quantity || 1) - 1) })}
                            >
                              <Minus className="w-3 h-3" />
                            </Button>
                            <span className="w-8 text-center text-sm font-medium">{item.quantity || 1}</span>
                            <Button
                              variant="ghost" size="icon" className="h-7 w-7"
                              onClick={() => updateQuantity.mutate({ productId: item.productId, quantity: (item.quantity || 1) + 1 })}
                            >
                              <Plus className="w-3 h-3" />
                            </Button>
                          </div>
                          <p className="text-lg font-bold text-[#1e3a8a]">₹{(Number(item.product?.price ?? 0) * (item.quantity || 1)).toFixed(2)}</p>
                        </div>
                      </div>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="text-red-400 hover:text-red-600 hover:bg-red-50 shrink-0"
                        onClick={() => removeFromCart.mutate({ productId: item.productId })}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>

            {/* Order Summary */}
            <div>
              <Card className="border-gray-100 sticky top-20">
                <CardHeader>
                  <CardTitle className="text-lg">Order Summary</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">Subtotal ({cartItems.length} items)</span>
                    <span className="font-medium">₹{subtotal.toFixed(2)}</span>
                  </div>

                  {appliedCoupon && (
                    <div className="flex justify-between text-sm text-green-600">
                      <span>Discount ({appliedCoupon.code})</span>
                      <span>-₹{appliedCoupon.discount.toFixed(2)}</span>
                    </div>
                  )}

                  <Separator />

                  {/* Coupon */}
                  <div>
                    <label className="text-sm font-medium text-gray-700 mb-1.5 block">Have a coupon?</label>
                    <div className="flex gap-2">
                      <Input
                        placeholder="Enter code"
                        value={couponCode}
                        onChange={e => setCouponCode(e.target.value.toUpperCase())}
                        className="text-sm"
                      />
                      <Button size="sm" variant="outline" onClick={handleApplyCoupon} className="shrink-0">
                        <Tag className="w-3.5 h-3.5 mr-1" /> Apply
                      </Button>
                    </div>
                  </div>

                  <Separator />

                  <div className="flex justify-between font-bold text-lg">
                    <span>Total</span>
                    <span className="text-[#1e3a8a]">₹{total.toFixed(2)}</span>
                  </div>

                  <Button
                    size="lg"
                    className="w-full bg-[#f59e0b] hover:bg-[#d97706] text-white font-semibold"
                    onClick={() => navigate(`/checkout?coupon=${appliedCoupon?.code || ""}`)}
                  >
                    Proceed to Checkout <ArrowRight className="w-4 h-4 ml-2" />
                  </Button>

                  <Link href="/products">
                    <Button variant="ghost" className="w-full text-sm text-gray-500">
                      Continue Shopping
                    </Button>
                  </Link>
                </CardContent>
              </Card>
            </div>
          </div>
        )}
      </div>

      <Footer />
      <WhatsAppButton />
    </div>
  );
}
