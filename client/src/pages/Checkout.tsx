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
import { CheckCircle, CreditCard, MapPin, ShoppingCart, ArrowLeft, ArrowRight, Loader2 } from "lucide-react";

const steps = [
  { id: 1, title: "Cart Review", icon: ShoppingCart },
  { id: 2, title: "Address & Details", icon: MapPin },
  { id: 3, title: "Payment", icon: CreditCard },
];

export default function Checkout() {
  const { user, isAuthenticated } = useAuth();
  const [, navigate] = useLocation();
  const searchString = useSearch();
  const params = new URLSearchParams(searchString);
  const couponFromCart = params.get("coupon") || "";

  const [step, setStep] = useState(1);
  const [form, setForm] = useState({
    customerName: user?.name || "",
    customerEmail: user?.email || "",
    customerPhone: "",
    customerAddress: "",
    customerCity: "",
    customerState: "",
    customerPincode: "",
  });
  const [isProcessing, setIsProcessing] = useState(false);

  const utils = trpc.useUtils();
  const { data: cartItems } = trpc.cart.list.useQuery(undefined, { enabled: isAuthenticated });

  useEffect(() => {
    if (user) {
      setForm(prev => ({
        ...prev,
        customerName: prev.customerName || user.name || "",
        customerEmail: prev.customerEmail || user.email || "",
      }));
    }
  }, [user]);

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

  const createOrder = trpc.orders.create.useMutation({
    onSuccess: async (data) => {
      // Simulate payment success (Razorpay integration placeholder)
      try {
        await confirmPayment.mutateAsync({
          orderNumber: data.orderNumber,
          razorpayPaymentId: `pay_simulated_${Date.now()}`,
          paymentMethod: "simulated",
        });
        toast.success("Payment successful! Your materials are ready for download.");
        navigate(`/order-success?order=${data.orderNumber}`);
      } catch (e: any) {
        toast.error("Payment confirmation failed: " + e.message);
      }
      setIsProcessing(false);
    },
    onError: (e) => {
      toast.error(e.message);
      setIsProcessing(false);
    },
  });

  const confirmPayment = trpc.orders.confirmPayment.useMutation();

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

  const handleSubmit = () => {
    if (!form.customerName || !form.customerEmail || !form.customerPhone || !form.customerAddress || !form.customerCity || !form.customerState || !form.customerPincode) {
      toast.error("Please fill all required fields");
      return;
    }
    setIsProcessing(true);
    createOrder.mutate({
      ...form,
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

            {/* Step 2: Address & Details */}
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
                      <Label>Email *</Label>
                      <Input type="email" value={form.customerEmail} onChange={e => setForm(p => ({ ...p, customerEmail: e.target.value }))} placeholder="your@email.com" />
                    </div>
                    <div>
                      <Label>Phone *</Label>
                      <Input value={form.customerPhone} onChange={e => setForm(p => ({ ...p, customerPhone: e.target.value }))} placeholder="10-digit mobile number" />
                    </div>
                    <div>
                      <Label>Pincode *</Label>
                      <Input value={form.customerPincode} onChange={e => setForm(p => ({ ...p, customerPincode: e.target.value }))} placeholder="6-digit pincode" />
                    </div>
                  </div>
                  <div>
                    <Label>Address *</Label>
                    <Input value={form.customerAddress} onChange={e => setForm(p => ({ ...p, customerAddress: e.target.value }))} placeholder="Street address" />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <Label>City *</Label>
                      <Input value={form.customerCity} onChange={e => setForm(p => ({ ...p, customerCity: e.target.value }))} placeholder="City" />
                    </div>
                    <div>
                      <Label>State *</Label>
                      <Input value={form.customerState} onChange={e => setForm(p => ({ ...p, customerState: e.target.value }))} placeholder="State" />
                    </div>
                  </div>
                  <div className="flex justify-between pt-4">
                    <Button variant="outline" onClick={() => setStep(1)}>
                      <ArrowLeft className="w-4 h-4 mr-2" /> Back
                    </Button>
                    <Button onClick={() => {
                      if (!form.customerName || !form.customerEmail || !form.customerPhone || !form.customerAddress || !form.customerCity || !form.customerState || !form.customerPincode) {
                        toast.error("Please fill all required fields");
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
                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                    <h3 className="font-semibold text-[#1e3a8a] mb-2">Payment Information</h3>
                    <p className="text-sm text-gray-600">
                      Your payment will be processed securely. After successful payment, you'll get instant access to download your study materials from your dashboard.
                    </p>
                  </div>

                  <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                    <h3 className="font-semibold text-yellow-800 mb-2">Razorpay Payment Gateway</h3>
                    <p className="text-sm text-yellow-700">
                      We accept UPI, Debit/Credit Cards, and Net Banking through Razorpay's secure payment gateway. Once the admin configures Razorpay keys, you'll be redirected to the payment page.
                    </p>
                  </div>

                  <div className="flex justify-between pt-4">
                    <Button variant="outline" onClick={() => setStep(2)}>
                      <ArrowLeft className="w-4 h-4 mr-2" /> Back
                    </Button>
                    <Button
                      size="lg"
                      className="bg-[#f59e0b] hover:bg-[#d97706] text-white font-semibold"
                      onClick={handleSubmit}
                      disabled={isProcessing}
                    >
                      {isProcessing ? (
                        <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Processing...</>
                      ) : (
                        <>Pay ₹{total.toFixed(2)} <CreditCard className="w-4 h-4 ml-2" /></>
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
                  <span className="text-[#1e3a8a]">₹{total.toFixed(2)}</span>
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
