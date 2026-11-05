import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { trpc } from "@/lib/trpc";
import { Link } from "wouter";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import WhatsAppButton from "@/components/WhatsAppButton";
import {
  BookOpen, GraduationCap, FileText, Award, ShieldCheck,
  Clock, Download, Star, ArrowRight, CheckCircle, Users, Headphones
} from "lucide-react";
import { BRAND_NAME, WHATSAPP_NUMBER } from "@shared/const";

const HERO_URL = "/manus-storage/doon-winner-hero-students-2026_1ba835c9.webp";

const categoryCards = [
  { title: "TMA", subtitle: "Tutor Marked Assignments", icon: FileText, desc: "Complete solved TMAs for all subjects", slug: "tma", color: "bg-blue-50 text-blue-700" },
  { title: "Solved Papers", subtitle: "Previous Year Papers", icon: Award, desc: "Detailed solutions for past exams", slug: "solved-papers", color: "bg-yellow-50 text-yellow-700" },
  { title: "Guess Papers", subtitle: "Expected Questions", icon: Star, desc: "Most likely questions for upcoming exams", slug: "guess-papers", color: "bg-green-50 text-green-700" },
  { title: "Study Materials", subtitle: "Comprehensive Notes", icon: BookOpen, desc: "In-depth study notes by expert teachers", slug: "study-materials", color: "bg-purple-50 text-purple-700" },
];

const features = [
  { icon: Download, title: "Instant Download", desc: "Get your PDFs immediately after payment" },
  { icon: ShieldCheck, title: "Secure & Trusted", desc: "Safe payment with Razorpay gateway" },
  { icon: Clock, title: "24/7 Access", desc: "Download anytime from your dashboard" },
  { icon: Headphones, title: "WhatsApp Support", desc: "Get help instantly via WhatsApp" },
  { icon: GraduationCap, title: "Expert Content", desc: "Materials prepared by experienced teachers" },
  { icon: Users, title: "10,000+ Students", desc: "Trusted by thousands of NIOS students" },
];

export default function Home() {
  const { data: featuredData, isLoading } = trpc.products.list.useQuery({ isFeatured: true, limit: 8 });

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Navbar />

      {/* Hero Section */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0">
          <img src={HERO_URL} alt="Young students studying together" className="w-full h-full object-cover object-center" />
          <div className="absolute inset-0 bg-gradient-to-r from-[#102e78]/95 via-[#1e3a8a]/72 to-[#1e3a8a]/15" />
        </div>
        <div className="container relative min-h-[520px] md:min-h-[600px] flex items-center py-20 md:py-24 lg:py-28">
          <div className="max-w-xl lg:max-w-2xl">
            <Badge className="bg-[#f59e0b] text-white border-0 mb-5 text-sm px-3 py-1">
              NIOS Class 10th & 12th
            </Badge>
            <h1 className="text-3xl md:text-4xl lg:text-5xl font-extrabold text-white leading-[1.12] mb-6" style={{ fontFamily: "var(--font-heading)" }}>
              Your Path to Success Starts with{" "}
              <span className="text-[#f59e0b]">{BRAND_NAME}</span>
            </h1>
            <p className="max-w-xl text-base md:text-lg text-blue-100 mb-10 leading-8">
              Get high-quality NIOS study materials — TMAs, Solved Papers, Guess Papers & Notes.
              Instant digital delivery. Trusted by thousands of students across India.
            </p>
            <div className="flex flex-wrap items-center gap-4">
              <Link href="/products">
                <Button size="lg" className="bg-[#f59e0b] hover:bg-[#d97706] text-white font-semibold text-base px-8">
                  Explore Courses <ArrowRight className="w-4 h-4 ml-2" />
                </Button>
              </Link>
              <Link href="/products?type=TMA">
                <Button size="lg" variant="outline" className="border-white text-white hover:bg-white/10 font-semibold text-base px-8">
                  Buy Now
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Admission Banner */}
      <section className="bg-gradient-to-r from-[#1e3a8a] to-[#2563eb] py-4">
        <div className="container flex flex-col sm:flex-row items-center justify-between gap-3">
          <p className="text-white font-semibold text-lg">
            Struggling with NIOS Admission? We're Here to Help!
          </p>
          <a href={`https://wa.me/91${WHATSAPP_NUMBER}?text=Hi%2C%20I%20need%20help%20with%20NIOS%20Admission`} target="_blank" rel="noopener noreferrer">
            <Button className="bg-[#f59e0b] hover:bg-[#d97706] text-white font-semibold">
              Consult Now
            </Button>
          </a>
        </div>
      </section>

      {/* Categories Section */}
      <section className="py-16 bg-white">
        <div className="container">
          <div className="text-center mb-10">
            <p className="text-[#f59e0b] font-semibold text-sm uppercase tracking-wider mb-2">Study Resources</p>
            <h2 className="text-3xl font-bold text-[#1e3a8a]" style={{ fontFamily: "var(--font-heading)" }}>Browse by Category</h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {categoryCards.map(cat => (
              <Link key={cat.slug} href={`/products?category=${cat.slug}`}>
                <Card className="group hover:shadow-lg transition-all duration-300 border-gray-100 hover:border-[#1e3a8a]/20 cursor-pointer h-full">
                  <CardContent className="p-6 text-center">
                    <div className={`w-14 h-14 rounded-xl ${cat.color} flex items-center justify-center mx-auto mb-4 group-hover:scale-110 transition-transform`}>
                      <cat.icon className="w-7 h-7" />
                    </div>
                    <h3 className="font-bold text-lg text-gray-900 mb-1">{cat.title}</h3>
                    <p className="text-sm text-gray-500 mb-2">{cat.subtitle}</p>
                    <p className="text-xs text-gray-400">{cat.desc}</p>
                    <div className="mt-3 text-[#1e3a8a] text-sm font-medium flex items-center justify-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      Browse <ArrowRight className="w-3.5 h-3.5" />
                    </div>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Class Selection */}
      <section className="py-16 bg-gray-50">
        <div className="container">
          <div className="text-center mb-10">
            <p className="text-[#f59e0b] font-semibold text-sm uppercase tracking-wider mb-2">Choose Your Class</p>
            <h2 className="text-3xl font-bold text-[#1e3a8a]" style={{ fontFamily: "var(--font-heading)" }}>Select Your Class Level</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 max-w-3xl mx-auto">
            <Link href="/products?class=10th">
              <Card className="group hover:shadow-xl transition-all duration-300 cursor-pointer border-2 border-transparent hover:border-[#1e3a8a] overflow-hidden">
                <CardContent className="p-8 text-center bg-gradient-to-br from-blue-50 to-white">
                  <div className="w-20 h-20 rounded-full bg-[#1e3a8a] text-white flex items-center justify-center mx-auto mb-4 text-2xl font-bold group-hover:scale-110 transition-transform">
                    10th
                  </div>
                  <h3 className="text-xl font-bold text-[#1e3a8a] mb-2">Class 10th</h3>
                  <p className="text-gray-500 text-sm mb-3">Hindi, English, Maths, Science, Social Science & more</p>
                  <Badge className="bg-[#1e3a8a] text-white border-0">9 Subjects Available</Badge>
                </CardContent>
              </Card>
            </Link>
            <Link href="/products?class=12th">
              <Card className="group hover:shadow-xl transition-all duration-300 cursor-pointer border-2 border-transparent hover:border-[#f59e0b] overflow-hidden">
                <CardContent className="p-8 text-center bg-gradient-to-br from-yellow-50 to-white">
                  <div className="w-20 h-20 rounded-full bg-[#f59e0b] text-white flex items-center justify-center mx-auto mb-4 text-2xl font-bold group-hover:scale-110 transition-transform">
                    12th
                  </div>
                  <h3 className="text-xl font-bold text-[#f59e0b] mb-2">Class 12th</h3>
                  <p className="text-gray-500 text-sm mb-3">Physics, Chemistry, Biology, History, Economics & more</p>
                  <Badge className="bg-[#f59e0b] text-white border-0">9 Subjects Available</Badge>
                </CardContent>
              </Card>
            </Link>
          </div>
        </div>
      </section>

      {/* Featured Products */}
      <section className="py-16 bg-white">
        <div className="container">
          <div className="text-center mb-10">
            <p className="text-[#f59e0b] font-semibold text-sm uppercase tracking-wider mb-2">Popular Materials</p>
            <h2 className="text-3xl font-bold text-[#1e3a8a]" style={{ fontFamily: "var(--font-heading)" }}>Featured Study Materials</h2>
          </div>
          {isLoading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {Array.from({ length: 4 }).map((_, i) => (
                <Card key={i} className="animate-pulse">
                  <CardContent className="p-4">
                    <div className="aspect-video bg-gray-200 rounded-lg mb-3" />
                    <div className="h-4 bg-gray-200 rounded mb-2" />
                    <div className="h-3 bg-gray-200 rounded w-2/3" />
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {featuredData?.products?.slice(0, 8).map(product => (
                <Link key={product.id} href={`/product/${product.slug}`}>
                  <Card className="group hover:shadow-lg transition-all duration-300 cursor-pointer h-full border-gray-100">
                    <CardContent className="p-4">
                      <div className="relative aspect-video bg-gradient-to-br from-blue-50 to-blue-100 rounded-lg mb-3 flex items-center justify-center overflow-hidden">
                        {product.thumbnailUrl ? (
                          <img src={product.thumbnailUrl} alt={`${product.title} thumbnail`} className="h-full w-full object-cover" />
                        ) : (
                          <FileText className="w-12 h-12 text-[#1e3a8a]/30" />
                        )}
                        <div className="absolute top-2 left-2 flex gap-1">
                          <Badge variant="secondary" className="text-[10px] bg-[#1e3a8a] text-white border-0">{product.classLevel}</Badge>
                          <Badge variant="secondary" className="text-[10px] bg-[#f59e0b] text-white border-0">{product.materialType}</Badge>
                        </div>
                      </div>
                      <h3 className="font-semibold text-sm text-gray-900 line-clamp-2 mb-1 group-hover:text-[#1e3a8a] transition-colors">
                        {product.title}
                      </h3>
                      <p className="text-xs text-gray-500 mb-2">{product.subject}</p>
                      <div className="flex items-center gap-2">
                        <span className="text-lg font-bold text-[#1e3a8a]">₹{product.price}</span>
                        {product.originalPrice && (
                          <span className="text-sm text-gray-400 line-through">₹{product.originalPrice}</span>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              ))}
            </div>
          )}
          <div className="text-center mt-8">
            <Link href="/products">
              <Button size="lg" className="bg-[#1e3a8a] hover:bg-[#1e3a8a]/90 text-white">
                View All Products <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Why Choose Us */}
      <section className="py-16 bg-gray-50">
        <div className="container">
          <div className="text-center mb-10">
            <p className="text-[#f59e0b] font-semibold text-sm uppercase tracking-wider mb-2">Why Us</p>
            <h2 className="text-3xl font-bold text-[#1e3a8a]" style={{ fontFamily: "var(--font-heading)" }}>Reasons to Choose {BRAND_NAME}</h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map((feature, i) => (
              <Card key={i} className="border-gray-100 hover:shadow-md transition-shadow">
                <CardContent className="p-6 flex items-start gap-4">
                  <div className="w-12 h-12 rounded-lg bg-[#1e3a8a]/10 flex items-center justify-center shrink-0">
                    <feature.icon className="w-6 h-6 text-[#1e3a8a]" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-gray-900 mb-1">{feature.title}</h3>
                    <p className="text-sm text-gray-500">{feature.desc}</p>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-16 bg-gradient-to-r from-[#1e3a8a] to-[#2563eb]">
        <div className="container text-center">
          <h2 className="text-3xl font-bold text-white mb-4" style={{ fontFamily: "var(--font-heading)" }}>
            Ready to Ace Your NIOS Exams?
          </h2>
          <p className="text-blue-100 text-lg mb-8 max-w-2xl mx-auto">
            Join thousands of successful NIOS students. Get instant access to premium study materials, solved papers, and expert-prepared TMAs.
          </p>
          <div className="flex flex-wrap justify-center gap-4">
            <Link href="/products">
              <Button size="lg" className="bg-[#f59e0b] hover:bg-[#d97706] text-white font-semibold text-base px-8">
                Browse Materials <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
            </Link>
            <a href={`https://wa.me/91${WHATSAPP_NUMBER}`} target="_blank" rel="noopener noreferrer">
              <Button size="lg" variant="outline" className="border-white text-white hover:bg-white/10 font-semibold text-base px-8">
                WhatsApp Us
              </Button>
            </a>
          </div>
        </div>
      </section>

      <Footer />
      <WhatsAppButton />
    </div>
  );
}
