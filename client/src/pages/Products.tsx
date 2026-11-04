import { useState, useMemo, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { trpc } from "@/lib/trpc";
import { Link, useSearch } from "wouter";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import WhatsAppButton from "@/components/WhatsAppButton";
import { Search, FileText, Filter, X, ShoppingCart } from "lucide-react";
import { CLASS_10_SUBJECTS, CLASS_12_SUBJECTS, MATERIAL_TYPES, CLASS_LEVELS } from "@shared/const";
import { useAuth } from "@/_core/hooks/useAuth";
import { toast } from "sonner";

function getMaterialType(params: URLSearchParams) {
  const explicitType = params.get("type");
  if (explicitType) return explicitType;
  const category = params.get("category");
  if (category === "tma") return "TMA";
  if (category === "solved-papers") return "Solved Papers";
  if (category === "guess-papers") return "Guess Papers";
  if (category === "study-materials") return "Notes";
  return "";
}

export default function Products() {
  const searchString = useSearch();
  const params = useMemo(() => new URLSearchParams(searchString), [searchString]);

  const [classFilter, setClassFilter] = useState(params.get("class") || "");
  const [subjectFilter, setSubjectFilter] = useState(params.get("subject") || "");
  const [typeFilter, setTypeFilter] = useState(getMaterialType(params));
  const [searchQuery, setSearchQuery] = useState(params.get("search") || "");

  useEffect(() => {
    setClassFilter(params.get("class") || "");
    setSubjectFilter(params.get("subject") || "");
    setTypeFilter(getMaterialType(params));
    setSearchQuery(params.get("search") || "");
  }, [params]);

  const { isAuthenticated } = useAuth();
  const addToCart = trpc.cart.add.useMutation({
    onSuccess: () => { toast.success("Added to cart!"); utils.cart.list.invalidate(); },
    onError: (e) => toast.error(e.message),
  });
  const utils = trpc.useUtils();

  const queryInput = useMemo(() => ({
    classLevel: classFilter || undefined,
    subject: subjectFilter || undefined,
    materialType: typeFilter || undefined,
    search: searchQuery || undefined,
    limit: 100,
  }), [classFilter, subjectFilter, typeFilter, searchQuery]);

  const { data, isLoading } = trpc.products.list.useQuery(queryInput);

  const subjects = classFilter === "10th" ? CLASS_10_SUBJECTS : classFilter === "12th" ? CLASS_12_SUBJECTS : [...CLASS_10_SUBJECTS, ...CLASS_12_SUBJECTS];
  const uniqueSubjects = Array.from(new Set(subjects));

  const clearFilters = () => {
    setClassFilter("");
    setSubjectFilter("");
    setTypeFilter("");
    setSearchQuery("");
  };

  const hasFilters = classFilter || subjectFilter || typeFilter || searchQuery;

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Navbar />

      {/* Header */}
      <section className="bg-gradient-to-r from-[#1e3a8a] to-[#2563eb] py-10">
        <div className="container">
          <h1 className="text-3xl font-bold text-white mb-2" style={{ fontFamily: "var(--font-heading)" }}>
            {classFilter ? `Class ${classFilter} Study Materials` : "All Study Materials"}
          </h1>
          <p className="text-blue-100">Browse our collection of NIOS study materials, TMAs, and solved papers</p>
        </div>
      </section>

      <div className="container py-8">
        <div className="flex flex-col lg:flex-row gap-8">
          {/* Sidebar Filters */}
          <aside className="lg:w-64 shrink-0">
            <div className="sticky top-20 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-semibold text-gray-900 flex items-center gap-2">
                  <Filter className="w-4 h-4" /> Filters
                </h3>
                {hasFilters && (
                  <Button variant="ghost" size="sm" onClick={clearFilters} className="text-xs text-gray-500">
                    <X className="w-3 h-3 mr-1" /> Clear
                  </Button>
                )}
              </div>

              {/* Search */}
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <Input
                  placeholder="Search materials..."
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  className="pl-9"
                />
              </div>

              {/* Class Filter */}
              <div>
                <label className="text-sm font-medium text-gray-700 mb-1.5 block">Class</label>
                <Select value={classFilter} onValueChange={(v) => { setClassFilter(v === "all" ? "" : v); setSubjectFilter(""); }}>
                  <SelectTrigger><SelectValue placeholder="All Classes" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Classes</SelectItem>
                    {CLASS_LEVELS.map(c => <SelectItem key={c} value={c}>Class {c}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>

              {/* Subject Filter */}
              <div>
                <label className="text-sm font-medium text-gray-700 mb-1.5 block">Subject</label>
                <Select value={subjectFilter} onValueChange={(v) => setSubjectFilter(v === "all" ? "" : v)}>
                  <SelectTrigger><SelectValue placeholder="All Subjects" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Subjects</SelectItem>
                    {uniqueSubjects.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>

              {/* Material Type Filter */}
              <div>
                <label className="text-sm font-medium text-gray-700 mb-1.5 block">Material Type</label>
                <Select value={typeFilter} onValueChange={(v) => setTypeFilter(v === "all" ? "" : v)}>
                  <SelectTrigger><SelectValue placeholder="All Types" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Types</SelectItem>
                    {MATERIAL_TYPES.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </aside>

          {/* Product Grid */}
          <div className="flex-1">
            <div className="flex items-center justify-between mb-6">
              <p className="text-sm text-gray-500">
                {data?.total ?? 0} products found
              </p>
            </div>

            {isLoading ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
                {Array.from({ length: 6 }).map((_, i) => (
                  <Card key={i} className="animate-pulse">
                    <CardContent className="p-4">
                      <div className="aspect-video bg-gray-200 rounded-lg mb-3" />
                      <div className="h-4 bg-gray-200 rounded mb-2" />
                      <div className="h-3 bg-gray-200 rounded w-2/3" />
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : data?.products?.length === 0 ? (
              <div className="text-center py-16">
                <FileText className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                <h3 className="text-lg font-semibold text-gray-700 mb-2">No products found</h3>
                <p className="text-gray-500 mb-4">Try adjusting your filters or search query</p>
                <Button onClick={clearFilters} variant="outline">Clear Filters</Button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
                {data?.products?.map(product => (
                  <Card key={product.id} className="group hover:shadow-lg transition-all duration-300 border-gray-100 h-full flex flex-col">
                    <CardContent className="p-4 flex flex-col flex-1">
                      <Link href={`/product/${product.slug}`}>
                      <div className="relative aspect-video bg-gradient-to-br from-blue-50 to-blue-100 rounded-lg mb-3 flex items-center justify-center cursor-pointer overflow-hidden">
                          {product.thumbnailUrl ? (
                            <img src={product.thumbnailUrl} alt={`${product.title} thumbnail`} className="h-full w-full object-cover" />
                          ) : (
                            <FileText className="w-10 h-10 text-[#1e3a8a]/30" />
                          )}
                          <div className="absolute top-2 left-2 flex gap-1">
                            <Badge variant="secondary" className="text-[10px] bg-[#1e3a8a] text-white border-0">{product.classLevel}</Badge>
                            <Badge variant="secondary" className="text-[10px] bg-[#f59e0b] text-white border-0">{product.materialType}</Badge>
                          </div>
                        </div>
                      </Link>
                      <div className="flex-1">
                        <Link href={`/product/${product.slug}`}>
                          <h3 className="font-semibold text-sm text-gray-900 line-clamp-2 mb-1 hover:text-[#1e3a8a] transition-colors cursor-pointer">
                            {product.title}
                          </h3>
                        </Link>
                        <p className="text-xs text-gray-500 mb-3">{product.subject} | Class {product.classLevel}</p>
                      </div>
                      <div className="flex items-center justify-between mt-auto pt-2 border-t border-gray-50">
                        <div className="flex items-center gap-2">
                          <span className="text-lg font-bold text-[#1e3a8a]">₹{product.price}</span>
                          {product.originalPrice && (
                            <span className="text-sm text-gray-400 line-through">₹{product.originalPrice}</span>
                          )}
                        </div>
                        <Button
                          size="sm"
                          className="bg-[#f59e0b] hover:bg-[#d97706] text-white text-xs"
                          onClick={(e) => {
                            e.preventDefault();
                            if (!isAuthenticated) { toast.error("Please login to add items to cart"); return; }
                            addToCart.mutate({ productId: product.id });
                          }}
                          disabled={addToCart.isPending}
                        >
                          <ShoppingCart className="w-3.5 h-3.5 mr-1" /> Add
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      <Footer />
      <WhatsAppButton />
    </div>
  );
}
