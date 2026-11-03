import { useAuth } from "@/_core/hooks/useAuth";
import { getLoginUrl } from "@/const";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { trpc } from "@/lib/trpc";
import { useLocation, useSearch, Link } from "wouter";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { toast } from "sonner";
import { useState, useMemo, useEffect } from "react";
import { CheckCircle, CreditCard, User, ShoppingCart, ArrowLeft, ArrowRight, Loader2 } from "lucide-react";
import { BRAND_NAME } from "@shared/const";

const RAZORPAY_KEY_ID = import.meta.env.VITE_RAZORPAY_KEY_ID || "";

const steps = [
  { id: 1, title: "Cart Review", icon: ShoppingCart },
  { id: 2, title: "Your Details", icon: User },
  { id: 3, title: "Payment", icon: CreditCard },
];

// Load Razorpay script
function loadRazorpayScript(): Promise<boolean> {
  return new Promise((resolve) => {
    if (document.getElementById("razorpay-script")) {
      resolve(true);
      return;
    }
    const script = document.createElement("script");
    script.id = "razorpay-script";
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export default function Checkout() {
  const { user, isAuthenticated } = useAuth();
  const [, navigate] = useLocation();
  const searchString = useSearch();
  const params = new URLSearchParams(searchString);
  const couponFromCart = params.get("coupon") || "";

  const [step, setStep] = useState(1);
  const [form, setForm] = useState({
    customerName: "",
    customerPhone: "",
  });
  const [isProcessing, setIsProcessing] = useState(false);

  const utils = trpc.useUtils();
  const { data: cartItems } = trpc.cart.list.useQuery(undefined, { enabled: isAuthenticated });

  useEffect(() => {
    if (user) {
      setForm(prev => ({
        ...prev,
        customerName: prev.customerName || user.name || "",
        customerPhone: prev.customerPhone || user.phone || "",
      }));
    }
  }, [user]);

  // Pre-load Razorpay script
  useEffect(() => {
    loadRazorpayScript();
  }, []);

  const subtotal = useMemo(() => {
    return cartItems?.reduce((sum, item) => sum + Number(item.product?.price ?? 0) * (item.quantity || 1), 0) ?? 0;
  }, [cartItems]);

  const [couponDiscount, setCouponDiscount] = useState(0);

  useEffect(() => {
    if (couponFromCart && subtotal > 0) {
      utils.client.coupons.validate.query({ code: couponFromCart, orderAmount: subtotal }).then(result => {
        if (result.valid) setCouponDiscount(result.discount ?? 0);
      }).catch(() => {});
    }
  }, [couponFromCart, subtotal]);

  const total = subtotal - couponDiscount;
  const isZeroTotal = total <= 0;

  const createOrder = trpc.orders.create.useMutation({
    onSuccess: async (data) => {
      if (data.isZeroTotal) {
        // For zero-total orders, skip Razorpay and go directly to success
        toast.success("Order completed! Your materials are ready for download.");
        // Clear cart for zero-total orders
        utils.cart.list.invalidate();
        navigate(`/order-success?order=${data.orderNumber}`);
      } else {
        // Open Razorpay checkout for paid orders
        openRazorpayCheckout(data.razorpayOrderId, data.orderNumber, data.totalAmount);
      }
    },
    onError: (e) => {
      toast.error(e.message);
      setIsProcessing(false);
    },
  });

  const confirmPayment = trpc.orders.confirmPayment.useMutation({
    onSuccess: () => {
      toast.success("Payment successful! Your materials are ready for download.");
      utils.cart.list.invalidate();
    },
    onError: (e) => {
      toast.error("Payment verification failed: " + e.message);
      setIsProcessing(false);
    },
  });

  const openRazorpayCheckout = (razorpayOrderId: string, orderNumber: string, amount: number) => {
    const options = {
      key: RAZORPAY_KEY_ID,
      amount: Math.round(amount * 100),
      currency: "INR",
      name: BRAND_NAME,
      description: `Order: ${orderNumber}`,
      order_id: razorpayOrderId,
      handler: async function (response: { razorpay_payment_id: string; razorpay_order_id: string; razorpay_signature: string }) {
        // Verify payment on server
        try {
          await confirmPayment.mutateAsync({
            orderNumber,
            razorpayOrderId: response.razorpay_order_id,
            razorpayPaymentId: response.razorpay_payment_id,
            razorpaySignature: response.razorpay_signature,
          });
          navigate(`/order-success?order=${orderNumber}`);
        } catch (e) {
          // Error handled by mutation onError
        }
        setIsProcessing(false);
      },
      prefill: {
        name: form.customerName,
        email: user?.email || "",
        contact: form.customerPhone,
      },
      notes: {
        orderNumber,
      },
      theme: {
        color: "#1e3a8a",
      },
      modal: {
        ondismiss: function () {
          setIsProcessing(false);
          toast.info("Payment cancelled. You can try again.");
        },
      },
    };

    const rzp = new (window as any).Razorpay(options);
    rzp.on("payment.failed", function (response: any) {
      setIsProcessing(false);
      toast.error("Payment failed: " + (response.error?.description || "Please try again"));
    });
    rzp.open();
  };

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen flex flex-col bg-background">
        <Navbar />
        <div className="container py-16 text-center flex-1">
          <CreditCard className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-gray-700 mb-2">Please Login to Checkout</h2>
          <p className="text-gray-500 mb-6">Login or register to complete your purchase</p>
          <a href={getLoginUrl()}><Button className="bg-[#1e3a8a] hover:bg-[#1e3a8a]/90 text-white">Login Now</Button></a>
        </div>
        <Footer />
      </div>
    );
  }

  if (!cartItems || cartItems.length === 0) {
    return (
      <div className="min-h-screen flex flex-col bg-background">
        <Navbar />
        <div className="container py-16 text-center flex-1">
          <ShoppingCart className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-gray-700 mb-2">Your Cart is Empty</h2>
          <Link href="/products"><Button className="bg-[#1e3a8a] hover:bg-[#1e3a8a]/90 text-white">Browse Products</Button></Link>
        </div>
        <Footer />
      </div>
    );
  }

  const handleSubmit = async () => {
    if (!form.customerName || !form.customerPhone) {
      toast.error("Please fill your name and phone number");
      return;
    }
    if (form.customerPhone.length < 10) {
      toast.error("Please enter a valid 10-digit phone number");
      return;
    }

    setIsProcessing(true);

    // For zero-total orders, skip Razorpay validation
    if (isZeroTotal) {
      createOrder.mutate({
        customerName: form.customerName,
        customerPhone: form.customerPhone,
        couponCode: couponFromCart || undefined,
      });
      return;
    }

    // For paid orders, validate Razorpay
    if (!RAZORPAY_KEY_ID) {
      toast.error("Payment gateway is not configured. Please contact support.");
      setIsProcessing(false);
      return;
    }
    const scriptLoaded = await loadRazorpayScript();
    if (!scriptLoaded || !(window as any).Razorpay) {
      toast.error("Failed to load payment gateway. Please refresh and try again.");
      setIsProcessing(false);
      return;
    }

    createOrder.mutate({
      customerName: form.customerName,
      customerPhone: form.customerPhone,
      couponCode: couponFromCart || undefined,
    });
  };

  return (
    <div className="min-h-screen flex flex-col bg-gray-50">
      <Navbar />

      <div className="container py-8 flex-1">
        {/* Steps */}
        <div className="flex items-center justify-center gap-2 mb-8">
          {steps.map((s, i) => (
            <div key={s.id} className="flex items-center">
              <div className={`flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium transition-colors ${step >= s.id ? "bg-[#1e3a8a] text-white" : "bg-gray-200 text-gray-500"}`}>
                <s.icon className="w-4 h-4" />
                <span className="hidden sm:inline">{s.title}</span>
              </div>
              {i < steps.length - 1 && <div className={`w-8 h-0.5 mx-1 ${step > s.id ? "bg-[#1e3a8a]" : "bg-gray-200"}`} />}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2">
            {/* Step 1: Cart Review */}
            {step === 1 && (
              <Card>
                <CardHeader><CardTitle>Review Your Cart</CardTitle></CardHeader>
                <CardContent className="space-y-4">
                  {cartItems.map(item => (
                    <div key={item.id} className="flex items-center justify-between py-3 border-b border-gray-50 last:border-0">
                      <div>
                        <p className="font-medium text-gray-900">{item.product?.title}</p>
                        <p className="text-sm text-gray-500">{item.product?.subject} | Class {item.product?.classLevel}</p>
                      </div>
                      <span className="font-bold text-[#1e3a8a]">₹{item.product?.price}</span>
                    </div>
                  ))}
                  <div className="flex justify-end pt-4">
                    <Button onClick={() => setStep(2)} className="bg-[#1e3a8a] hover:bg-[#1e3a8a]/90 text-white">
                      Continue <ArrowRight className="w-4 h-4 ml-2" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Step 2: Name & Phone */}
            {step === 2 && (
              <Card>
                <CardHeader><CardTitle>Your Details</CardTitle></CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <Label>Full Name *</Label>
                      <Input value={form.customerName} onChange={e => setForm(p => ({ ...p, customerName: e.target.value }))} placeholder="Enter your full name" />
                    </div>
                    <div>
                      <Label>Phone Number *</Label>
                      <Input
                        type="tel"
                        inputMode="numeric"
                        autoComplete="tel"
                        value={form.customerPhone}
                        onChange={e => setForm(p => ({ ...p, customerPhone: e.target.value.replace(/\D/g, "").slice(0, 10) }))}
                        placeholder="10-digit mobile number"
                        maxLength={10}
                      />
                    </div>
                  </div>
                  <p className="text-sm text-gray-500">Your phone number will be used for order updates and WhatsApp support.</p>
                  <div className="flex justify-between pt-4">
                    <Button variant="outline" onClick={() => setStep(1)}>
                      <ArrowLeft className="w-4 h-4 mr-2" /> Back
                    </Button>
                    <Button onClick={() => {
                      if (!form.customerName || !form.customerPhone) {
                        toast.error("Please fill your name and phone number");
                        return;
                      }
                      if (form.customerPhone.length < 10) {
                        toast.error("Please enter a valid 10-digit phone number");
                        return;
                      }
                      setStep(3);
                    }} className="bg-[#1e3a8a] hover:bg-[#1e3a8a]/90 text-white">
                      Continue to Payment <ArrowRight className="w-4 h-4 ml-2" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Step 3: Payment */}
            {step === 3 && (
              <Card>
                <CardHeader><CardTitle>Payment</CardTitle></CardHeader>
                <CardContent className="space-y-6">
                  {isZeroTotal ? (
                    <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                      <h3 className="font-semibold text-green-700 mb-2">✓ 100% Discount Applied</h3>
                      <p className="text-sm text-gray-600">
                        Your order total is ₹0 due to the applied coupon. Click "Complete Order" to finalize your purchase and get instant access to download your study materials.
                      </p>
                    </div>
                  ) : (
                    <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                      <h3 className="font-semibold text-[#1e3a8a] mb-2">Secure Payment via Razorpay</h3>
                      <p className="text-sm text-gray-600">
                        Click "Pay Now" to open the Razorpay payment gateway. You can pay using UPI, Debit/Credit Cards, or Net Banking. After successful payment, you'll get instant access to download your study materials.
                      </p>
                    </div>
                  )}

                  {!isZeroTotal && (
                    <div className="grid grid-cols-3 gap-3">
                      <div className="bg-gray-50 rounded-lg p-3 text-center">
                        <div className="text-2xl mb-1">📱</div>
                        <p className="text-xs font-medium text-gray-700">UPI</p>
                      </div>
                      <div className="bg-gray-50 rounded-lg p-3 text-center">
                        <div className="text-2xl mb-1">💳</div>
                        <p className="text-xs font-medium text-gray-700">Cards</p>
                      </div>
                      <div className="bg-gray-50 rounded-lg p-3 text-center">
                        <div className="text-2xl mb-1">🏦</div>
                        <p className="text-xs font-medium text-gray-700">Net Banking</p>
                      </div>
                    </div>
                  )}

                  <div className="flex justify-between pt-4">
                    <Button variant="outline" onClick={() => setStep(2)}>
                      <ArrowLeft className="w-4 h-4 mr-2" /> Back
                    </Button>
                    <Button
                      size="lg"
                      className={isZeroTotal ? "bg-green-600 hover:bg-green-700 text-white font-semibold px-8" : "bg-[#f59e0b] hover:bg-[#d97706] text-white font-semibold px-8"}
                      onClick={handleSubmit}
                      disabled={isProcessing}
                    >
                      {isProcessing ? (
                        <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Processing...</>
                      ) : isZeroTotal ? (
                        <>Complete Order <CheckCircle className="w-4 h-4 ml-2" /></>
                      ) : (
                        <>Pay ₹{total.toFixed(0)} Now <CreditCard className="w-4 h-4 ml-2" /></>
                      )}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>

          {/* Order Summary Sidebar */}
          <div>
            <Card className="sticky top-20">
              <CardHeader><CardTitle className="text-lg">Order Summary</CardTitle></CardHeader>
              <CardContent className="space-y-3">
                {cartItems.map(item => (
                  <div key={item.id} className="flex justify-between text-sm">
                    <span className="text-gray-600 line-clamp-1 flex-1 mr-2">{item.product?.title}</span>
                    <span className="font-medium shrink-0">₹{item.product?.price}</span>
                  </div>
                ))}
                <Separator />
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">Subtotal</span>
                  <span className="font-medium">₹{subtotal.toFixed(2)}</span>
                </div>
                {couponDiscount > 0 && (
                  <div className="flex justify-between text-sm text-green-600">
                    <span>Discount ({couponFromCart})</span>
                    <span>-₹{couponDiscount.toFixed(2)}</span>
                  </div>
                )}
                <Separator />
                <div className="flex justify-between font-bold text-lg">
                  <span>Total</span>
                  <span className={isZeroTotal ? "text-green-600" : "text-[#1e3a8a]"}>₹{Math.max(total, 0).toFixed(0)}</span>
                </div>
                <div className="text-xs text-gray-400 text-center mt-2">
                  {isZeroTotal ? "100% Discount Applied" : "Powered by Razorpay | 100% Secure"}
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>

      <Footer />
    </div>
  );
}
