import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { trpc } from "@/lib/trpc";
import { useParams, Link } from "wouter";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import WhatsAppButton from "@/components/WhatsAppButton";
import { useAuth } from "@/_core/hooks/useAuth";
import { getLoginUrl } from "@/const";
import { toast } from "sonner";
import {
  ShoppingCart, FileText, Download, Shield, Clock,
  CheckCircle, ArrowLeft, BookOpen, Star
} from "lucide-react";

export default function ProductDetail() {
  const { slug } = useParams<{ slug: string }>();
  const { isAuthenticated } = useAuth();
  const utils = trpc.useUtils();

  const { data: product, isLoading } = trpc.products.bySlug.useQuery({ slug: slug || "" }, { enabled: !!slug });

  const addToCart = trpc.cart.add.useMutation({
    onSuccess: () => { toast.success("Added to cart!"); utils.cart.list.invalidate(); },
    onError: (e) => toast.error(e.message),
  });

  if (isLoading) {
    return (
      <div className="min-h-screen flex flex-col bg-background">
        <Navbar />
        <div className="container py-12">
          <div className="animate-pulse grid grid-cols-1 lg:grid-cols-2 gap-8">
            <div className="h-96 bg-gray-200 rounded-xl" />
            <div className="space-y-4">
              <div className="h-8 bg-gray-200 rounded w-3/4" />
              <div className="h-4 bg-gray-200 rounded w-1/2" />
              <div className="h-24 bg-gray-200 rounded" />
            </div>
          </div>
        </div>
        <Footer />
      </div>
    );
  }

  if (!product) {
    return (
      <div className="min-h-screen flex flex-col bg-background">
        <Navbar />
        <div className="container py-16 text-center">
          <FileText className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-gray-700 mb-2">Product Not Found</h2>
          <p className="text-gray-500 mb-4">The product you're looking for doesn't exist or has been removed.</p>
          <Link href="/products"><Button>Browse Products</Button></Link>
        </div>
        <Footer />
      </div>
    );
  }

  const discount = product.originalPrice ? Math.round((1 - Number(product.price) / Number(product.originalPrice)) * 100) : 0;

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Navbar />

      <div className="container py-8">
        {/* Breadcrumb */}
        <div className="flex items-center gap-2 text-sm text-gray-500 mb-6">
          <Link href="/" className="hover:text-[#1e3a8a]">Home</Link>
          <span>/</span>
          <Link href="/products" className="hover:text-[#1e3a8a]">Products</Link>
          <span>/</span>
          <Link href={`/products?class=${product.classLevel}`} className="hover:text-[#1e3a8a]">Class {product.classLevel}</Link>
          <span>/</span>
          <span className="text-gray-700 truncate">{product.title}</span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
          {/* Product Image / Preview */}
          <div>
            <Card className="overflow-hidden border-gray-100">
              <CardContent className="p-0">
                <div className="relative h-80 lg:h-[450px] bg-gradient-to-br from-blue-50 via-blue-100 to-white flex items-center justify-center">
                  {product.thumbnailUrl ? (
                    <img src={product.thumbnailUrl} alt={`${product.title} thumbnail`} className="h-full w-full object-cover" />
                  ) : (
                    <div className="text-center">
                      <FileText className="w-24 h-24 text-[#1e3a8a]/20 mx-auto mb-4" />
                      <p className="text-[#1e3a8a]/40 font-medium">PDF Study Material</p>
                    </div>
                  )}
                  {discount > 0 && (
                    <Badge className="absolute top-4 right-4 bg-red-500 text-white border-0 text-sm px-3 py-1">
                      {discount}% OFF
                    </Badge>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Product Info */}
          <div>
            <div className="flex gap-2 mb-3">
              <Badge className="bg-[#1e3a8a] text-white border-0">Class {product.classLevel}</Badge>
              <Badge className="bg-[#f59e0b] text-white border-0">{product.materialType}</Badge>
              <Badge variant="outline">{product.subject}</Badge>
            </div>

            <h1 className="text-2xl lg:text-3xl font-bold text-gray-900 mb-4" style={{ fontFamily: "var(--font-heading)" }}>
              {product.title}
            </h1>

            <div className="flex items-baseline gap-3 mb-4">
              <span className="text-3xl font-bold text-[#1e3a8a]">₹{product.price}</span>
              {product.originalPrice && (
                <>
                  <span className="text-xl text-gray-400 line-through">₹{product.originalPrice}</span>
                  <Badge className="bg-green-100 text-green-700 border-0">Save ₹{(Number(product.originalPrice) - Number(product.price)).toFixed(0)}</Badge>
                </>
              )}
            </div>

            <Separator className="my-4" />

            <p className="text-gray-600 leading-relaxed mb-6">
              {product.description || `Complete ${product.materialType} for NIOS Class ${product.classLevel} ${product.subject}. Prepared by expert teachers with detailed explanations and solutions. Updated for 2026 session.`}
            </p>

            {/* Features */}
            <div className="space-y-3 mb-6">
              {[
                { icon: Download, text: "Instant digital delivery after payment" },
                { icon: Shield, text: "Secure download with limited attempts" },
                { icon: Clock, text: "24/7 access from your dashboard" },
                { icon: CheckCircle, text: "Prepared by experienced NIOS teachers" },
              ].map((f, i) => (
                <div key={i} className="flex items-center gap-3 text-sm text-gray-600">
                  <f.icon className="w-4 h-4 text-green-500 shrink-0" />
                  <span>{f.text}</span>
                </div>
              ))}
            </div>

            <Separator className="my-4" />

            {/* Action Buttons */}
            <div className="flex flex-col sm:flex-row gap-3">
              {isAuthenticated ? (
                <Button
                  size="lg"
                  className="bg-[#f59e0b] hover:bg-[#d97706] text-white font-semibold flex-1"
                  onClick={() => addToCart.mutate({ productId: product.id })}
                  disabled={addToCart.isPending}
                >
                  <ShoppingCart className="w-5 h-5 mr-2" />
                  {addToCart.isPending ? "Adding..." : "Add to Cart"}
                </Button>
              ) : (
                <a href={getLoginUrl()} className="flex-1">
                  <Button size="lg" className="bg-[#f59e0b] hover:bg-[#d97706] text-white font-semibold w-full">
                    Login to Buy
                  </Button>
                </a>
              )}
              <Link href="/products" className="flex-1 sm:flex-initial">
                <Button size="lg" variant="outline" className="w-full sm:w-auto">
                  <ArrowLeft className="w-4 h-4 mr-2" /> Continue Shopping
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </div>

      <Footer />
      <WhatsAppButton />
    </div>
  );
}
