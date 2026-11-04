import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { trpc } from "@/lib/trpc";
import { Link } from "wouter";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { toast } from "sonner";
import { useState, useRef } from "react";
import {
  LayoutDashboard, Package, ShoppingCart, Users, FileText, Tag,
  Plus, Pencil, Trash2, DollarSign, BookOpen, Loader2, Upload, Eye
} from "lucide-react";
import { CLASS_10_SUBJECTS, CLASS_12_SUBJECTS, MATERIAL_TYPES } from "@shared/const";

function slugify(text: string) {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
}

const defaultProductForm = {
  title: "", description: "", price: "", originalPrice: "", classLevel: "10th" as "10th" | "12th",
  subject: "", materialType: "TMA" as any, categoryId: 1, isFeatured: false, isActive: true,
  downloadLimit: 5, fileKey: "", fileUrl: "", thumbnailUrl: "",
};

export default function Admin() {
  const { user, isAuthenticated } = useAuth();
  const [activeTab, setActiveTab] = useState(() => new URLSearchParams(window.location.search).get("tab") || "dashboard");

  if (!isAuthenticated || user?.role !== "admin") {
    return (
      <div className="min-h-screen flex flex-col bg-background">
        <Navbar />
        <div className="container py-16 text-center flex-1">
          <LayoutDashboard className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-gray-700 mb-2">Admin Access Required</h2>
          <p className="text-gray-500 mb-4">You need admin privileges to access this page.</p>
          <Link href="/"><Button>Go Home</Button></Link>
        </div>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-gray-50">
      <Navbar />
      <div className="container py-8 flex-1">
        <h1 className="text-2xl font-bold text-gray-900 mb-6" style={{ fontFamily: "var(--font-heading)" }}>
          Admin Panel
        </h1>
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="mb-6 flex-wrap">
            <TabsTrigger value="dashboard"><LayoutDashboard className="w-4 h-4 mr-1" /> Dashboard</TabsTrigger>
            <TabsTrigger value="products"><Package className="w-4 h-4 mr-1" /> Products</TabsTrigger>
            <TabsTrigger value="orders"><ShoppingCart className="w-4 h-4 mr-1" /> Orders</TabsTrigger>
            <TabsTrigger value="users"><Users className="w-4 h-4 mr-1" /> Users</TabsTrigger>
            <TabsTrigger value="coupons"><Tag className="w-4 h-4 mr-1" /> Coupons</TabsTrigger>
            <TabsTrigger value="blog"><BookOpen className="w-4 h-4 mr-1" /> Blog</TabsTrigger>
          </TabsList>
          <TabsContent value="dashboard"><AdminDashboard /></TabsContent>
          <TabsContent value="products"><AdminProducts /></TabsContent>
          <TabsContent value="orders"><AdminOrders /></TabsContent>
          <TabsContent value="users"><AdminUsers /></TabsContent>
          <TabsContent value="coupons"><AdminCoupons /></TabsContent>
          <TabsContent value="blog"><AdminBlog /></TabsContent>
        </Tabs>
      </div>
      <Footer />
    </div>
  );
}

function AdminDashboard() {
  const { data: stats } = trpc.admin.stats.useQuery();
  const statCards = [
    { title: "Total Users", value: stats?.totalUsers ?? 0, icon: Users, color: "bg-blue-100 text-blue-600" },
    { title: "Paid Orders", value: stats?.totalOrders ?? 0, icon: ShoppingCart, color: "bg-green-100 text-green-600" },
    { title: "Revenue", value: `₹${(stats?.totalRevenue ?? 0).toLocaleString()}`, icon: DollarSign, color: "bg-yellow-100 text-yellow-600" },
    { title: "Products", value: stats?.totalProducts ?? 0, icon: Package, color: "bg-purple-100 text-purple-600" },
  ];
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {statCards.map((s, i) => (
        <Card key={i}>
          <CardContent className="p-6 flex items-center gap-4">
            <div className={`w-12 h-12 rounded-lg ${s.color} flex items-center justify-center`}>
              <s.icon className="w-6 h-6" />
            </div>
            <div>
              <p className="text-2xl font-bold">{s.value}</p>
              <p className="text-sm text-gray-500">{s.title}</p>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

// ============ PRODUCTS ============
function AdminProducts() {
  const utils = trpc.useUtils();
  const { data, isLoading } = trpc.products.list.useQuery({ limit: 200 });
  const [showForm, setShowForm] = useState(() => new URLSearchParams(window.location.search).get("add") === "1");
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState({ ...defaultProductForm });
  const [uploading, setUploading] = useState(false);
  const [uploadingThumbnail, setUploadingThumbnail] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const thumbnailInputRef = useRef<HTMLInputElement>(null);

  const createProduct = trpc.products.create.useMutation({
    onSuccess: () => { toast.success("Product created!"); utils.products.list.invalidate(); resetForm(); },
    onError: (e) => toast.error(e.message),
  });
  const updateProduct = trpc.products.update.useMutation({
    onSuccess: () => { toast.success("Product updated!"); utils.products.list.invalidate(); resetForm(); },
    onError: (e) => toast.error(e.message),
  });
  const deleteProduct = trpc.products.delete.useMutation({
    onSuccess: () => { toast.success("Product deleted"); utils.products.list.invalidate(); },
  });
  const uploadFile = trpc.admin.uploadFile.useMutation();

  const resetForm = () => {
    setForm({ ...defaultProductForm });
    setEditingId(null);
    setShowForm(false);
  };

  const openEdit = (p: any) => {
    setForm({
      title: p.title, description: p.description || "", price: String(p.price),
      originalPrice: p.originalPrice ? String(p.originalPrice) : "",
      classLevel: p.classLevel, subject: p.subject, materialType: p.materialType,
      categoryId: p.categoryId, isFeatured: p.isFeatured ?? false, isActive: p.isActive ?? true,
      downloadLimit: p.downloadLimit ?? 5, fileKey: p.fileKey || "", fileUrl: p.fileUrl || "", thumbnailUrl: p.thumbnailUrl || "",
    });
    setEditingId(p.id);
    setShowForm(true);
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 50 * 1024 * 1024) { toast.error("File must be under 50MB"); return; }
    setUploading(true);
    try {
      const reader = new FileReader();
      reader.onload = async () => {
        const base64 = (reader.result as string).split(",")[1];
        const result = await uploadFile.mutateAsync({
          fileName: file.name, fileData: base64, contentType: file.type || "application/pdf",
        });
        setForm(prev => ({ ...prev, fileKey: result.key, fileUrl: result.url }));
        toast.success("File uploaded successfully!");
        setUploading(false);
      };
      reader.readAsDataURL(file);
    } catch (err: any) {
      toast.error("Upload failed: " + err.message);
      setUploading(false);
    }
  };

  const handleThumbnailUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) { toast.error("Please select an image file"); return; }
    if (file.size > 5 * 1024 * 1024) { toast.error("Thumbnail must be under 5MB"); return; }
    setUploadingThumbnail(true);
    try {
      const reader = new FileReader();
      reader.onload = async () => {
        try {
          const base64 = (reader.result as string).split(",")[1];
          const result = await uploadFile.mutateAsync({
            fileName: file.name, fileData: base64, contentType: file.type,
          });
          setForm(prev => ({ ...prev, thumbnailUrl: result.url }));
          toast.success("Thumbnail uploaded successfully!");
        } catch (err: any) {
          toast.error("Thumbnail upload failed: " + err.message);
        } finally {
          setUploadingThumbnail(false);
        }
      };
      reader.readAsDataURL(file);
    } catch (err: any) {
      toast.error("Thumbnail upload failed: " + err.message);
      setUploadingThumbnail(false);
    }
  };

  const handleSubmit = () => {
    if (!form.title || !form.price || !form.subject) { toast.error("Fill required fields"); return; }
    const catId = form.materialType === "TMA" ? 1 : form.materialType === "Solved Papers" ? 2 : form.materialType === "Guess Papers" ? 3 : 4;
    if (editingId) {
      updateProduct.mutate({
        id: editingId, ...form, slug: slugify(form.title), categoryId: catId,
        downloadLimit: form.downloadLimit,
      });
    } else {
      createProduct.mutate({ ...form, slug: slugify(form.title), categoryId: catId, downloadLimit: form.downloadLimit });
    }
  };

  const subjects = form.classLevel === "10th" ? CLASS_10_SUBJECTS : CLASS_12_SUBJECTS;
  const isCustomSubject = !!form.subject && !subjects.includes(form.subject as never);

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-semibold">Products ({data?.total ?? 0})</h2>
        <Dialog open={showForm} onOpenChange={(v) => { if (!v) resetForm(); else setShowForm(true); }}>
          <DialogTrigger asChild>
            <Button className="bg-[#1e3a8a] text-white"><Plus className="w-4 h-4 mr-1" /> Add Product</Button>
          </DialogTrigger>
          <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto">
            <DialogHeader><DialogTitle>{editingId ? "Edit Product" : "Add New Product"}</DialogTitle></DialogHeader>
            <div className="space-y-4">
              <div><Label>Title *</Label><Input value={form.title} onChange={e => setForm(p => ({ ...p, title: e.target.value }))} /></div>
              <div><Label>Description</Label><Textarea value={form.description} onChange={e => setForm(p => ({ ...p, description: e.target.value }))} rows={3} /></div>
              <div className="grid grid-cols-2 gap-4">
                <div><Label>Price (₹) *</Label><Input value={form.price} onChange={e => setForm(p => ({ ...p, price: e.target.value }))} /></div>
                <div><Label>Original Price (₹)</Label><Input value={form.originalPrice} onChange={e => setForm(p => ({ ...p, originalPrice: e.target.value }))} /></div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Class *</Label>
                  <Select value={form.classLevel} onValueChange={(v: "10th" | "12th") => setForm(p => ({ ...p, classLevel: v, subject: "" }))}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="10th">Class 10th</SelectItem>
                      <SelectItem value="12th">Class 12th</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Subject *</Label>
                  <Select value={isCustomSubject ? "__custom__" : form.subject} onValueChange={v => setForm(p => ({ ...p, subject: v === "__custom__" ? "" : v }))}>
                    <SelectTrigger><SelectValue placeholder="Select or add subject" /></SelectTrigger>
                    <SelectContent>
                      {subjects.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                      <SelectItem value="__custom__">Other / Add new subject</SelectItem>
                    </SelectContent>
                  </Select>
                  {(isCustomSubject || form.subject === "") && (
                    <Input
                      className="mt-2"
                      value={isCustomSubject ? form.subject : ""}
                      onChange={e => setForm(p => ({ ...p, subject: e.target.value }))}
                      placeholder="Enter subject name"
                    />
                  )}
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Material Type *</Label>
                  <Select value={form.materialType} onValueChange={v => setForm(p => ({ ...p, materialType: v }))}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>{MATERIAL_TYPES.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Download Limit</Label>
                  <Input type="number" value={form.downloadLimit} onChange={e => setForm(p => ({ ...p, downloadLimit: Number(e.target.value) }))} />
                </div>
              </div>

              {/* File Upload */}
              <div className="border-2 border-dashed border-gray-200 rounded-lg p-4">
                <Label className="mb-2 block">PDF File</Label>
                {form.fileKey ? (
                  <div className="flex items-center gap-2 text-sm text-green-700 bg-green-50 p-2 rounded">
                    <FileText className="w-4 h-4" />
                    <span className="truncate flex-1">{form.fileKey}</span>
                    <Button size="sm" variant="ghost" className="text-red-500 h-7" onClick={() => setForm(p => ({ ...p, fileKey: "", fileUrl: "" }))}>Remove</Button>
                  </div>
                ) : (
                  <div className="text-center">
                    <input ref={fileInputRef} type="file" accept=".pdf" className="hidden" onChange={handleFileUpload} />
                    <Button variant="outline" onClick={() => fileInputRef.current?.click()} disabled={uploading} className="gap-2">
                      {uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
                      {uploading ? "Uploading..." : "Upload PDF"}
                    </Button>
                    <p className="text-xs text-gray-400 mt-1">Max 50MB, PDF files only</p>
                  </div>
                )}
              </div>

              {/* Thumbnail Upload */}
              <div className="border-2 border-dashed border-gray-200 rounded-lg p-4">
                <Label className="mb-2 block">Product Thumbnail</Label>
                {form.thumbnailUrl ? (
                  <div className="flex items-center gap-3 bg-blue-50 p-2 rounded">
                    <img src={form.thumbnailUrl} alt="Product thumbnail preview" className="w-16 h-16 rounded object-cover border border-blue-100" />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm text-blue-700 font-medium">Thumbnail ready</p>
                      <p className="text-xs text-gray-500 truncate">Shown on product cards and details</p>
                    </div>
                    <Button size="sm" variant="ghost" className="text-red-500 h-7" onClick={() => setForm(p => ({ ...p, thumbnailUrl: "" }))}>Remove</Button>
                  </div>
                ) : (
                  <div className="text-center">
                    <input ref={thumbnailInputRef} type="file" accept="image/*" className="hidden" onChange={handleThumbnailUpload} />
                    <Button variant="outline" onClick={() => thumbnailInputRef.current?.click()} disabled={uploadingThumbnail} className="gap-2">
                      {uploadingThumbnail ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
                      {uploadingThumbnail ? "Uploading..." : "Upload Thumbnail"}
                    </Button>
                    <p className="text-xs text-gray-400 mt-1">Recommended: 1600 × 900 px (16:9). Minimum 1280 × 720 px. JPG, PNG or WebP, max 5MB.</p>
                  </div>
                )}
              </div>

              <div className="flex items-center gap-6">
                <div className="flex items-center gap-2">
                  <Switch checked={form.isFeatured} onCheckedChange={v => setForm(p => ({ ...p, isFeatured: v }))} />
                  <Label>Featured</Label>
                </div>
                <div className="flex items-center gap-2">
                  <Switch checked={form.isActive} onCheckedChange={v => setForm(p => ({ ...p, isActive: v }))} />
                  <Label>Active</Label>
                </div>
              </div>
              <Button className="w-full bg-[#1e3a8a] text-white" onClick={handleSubmit}
                disabled={createProduct.isPending || updateProduct.isPending}>
                {(createProduct.isPending || updateProduct.isPending) ? <Loader2 className="w-4 h-4 animate-spin" /> : editingId ? "Update Product" : "Create Product"}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <Card>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Title</TableHead>
                  <TableHead>Class</TableHead>
                  <TableHead>Subject</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Price</TableHead>
                  <TableHead>File</TableHead>
                  <TableHead>Thumbnail</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data?.products?.slice(0, 100).map(p => (
                  <TableRow key={p.id}>
                    <TableCell className="font-medium max-w-[180px] truncate">{p.title}</TableCell>
                    <TableCell>{p.classLevel}</TableCell>
                    <TableCell className="max-w-[100px] truncate">{p.subject}</TableCell>
                    <TableCell><Badge variant="secondary" className="text-xs">{p.materialType}</Badge></TableCell>
                    <TableCell className="font-bold">₹{p.price}</TableCell>
                    <TableCell>
                      {p.fileKey ? (
                        <Badge className="bg-green-100 text-green-700 border-0 text-xs"><FileText className="w-3 h-3 mr-1" />PDF</Badge>
                      ) : (
                        <Badge className="bg-gray-100 text-gray-500 border-0 text-xs">None</Badge>
                      )}
                    </TableCell>
                    <TableCell>
                      {p.thumbnailUrl ? (
                        <img src={p.thumbnailUrl} alt="" className="w-10 h-10 rounded object-cover" />
                      ) : (
                        <Badge className="bg-gray-100 text-gray-500 border-0 text-xs">None</Badge>
                      )}
                    </TableCell>
                    <TableCell>
                      <Badge className={p.isActive ? "bg-green-100 text-green-700 border-0" : "bg-red-100 text-red-700 border-0"}>
                        {p.isActive ? "Active" : "Inactive"}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex gap-1">
                        <Button variant="ghost" size="icon" className="text-blue-500 h-8 w-8" onClick={() => { openEdit(p); setShowForm(true); }}>
                          <Pencil className="w-4 h-4" />
                        </Button>
                        <Button variant="ghost" size="icon" className="text-red-500 h-8 w-8" onClick={() => { if (confirm("Delete this product?")) deleteProduct.mutate({ id: p.id }); }}>
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
                {isLoading && <TableRow><TableCell colSpan={9} className="text-center py-8"><Loader2 className="w-6 h-6 animate-spin mx-auto" /></TableCell></TableRow>}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

// ============ ORDERS ============
function AdminOrders() {
  const utils = trpc.useUtils();
  const { data } = trpc.orders.listAll.useQuery();
  const updateStatus = trpc.orders.updateStatus.useMutation({
    onSuccess: () => { toast.success("Order status updated"); utils.orders.listAll.invalidate(); },
    onError: (e) => toast.error(e.message),
  });

  return (
    <Card>
      <CardHeader><CardTitle>All Orders ({data?.total ?? 0})</CardTitle></CardHeader>
      <CardContent className="p-0">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Order #</TableHead>
                <TableHead>Customer</TableHead>
                <TableHead>Amount</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Date</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data?.orders?.map(o => (
                <TableRow key={o.id}>
                  <TableCell className="font-mono text-sm">{o.orderNumber}</TableCell>
                  <TableCell>
                    <div>{o.customerName || "N/A"}</div>
                    <div className="text-xs text-gray-500">{o.customerEmail}</div>
                    {o.customerPhone && <div className="text-xs text-gray-400">{o.customerPhone}</div>}
                  </TableCell>
                  <TableCell className="font-bold">₹{o.totalAmount}</TableCell>
                  <TableCell>
                    <Select value={o.status} onValueChange={(v: any) => updateStatus.mutate({ orderNumber: o.orderNumber, status: v })}>
                      <SelectTrigger className="w-[110px] h-8 text-xs">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="pending">Pending</SelectItem>
                        <SelectItem value="paid">Paid</SelectItem>
                        <SelectItem value="failed">Failed</SelectItem>
                        <SelectItem value="refunded">Refunded</SelectItem>
                      </SelectContent>
                    </Select>
                  </TableCell>
                  <TableCell className="text-sm">{new Date(o.createdAt).toLocaleDateString()}</TableCell>
                  <TableCell>
                    <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => toast.info(`Order: ${o.orderNumber}\nPhone: ${o.customerPhone}\nAddress: ${o.customerAddress}, ${o.customerCity}, ${o.customerState} - ${o.customerPincode}`)}>
                      <Eye className="w-4 h-4" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
              {(!data?.orders || data.orders.length === 0) && (
                <TableRow><TableCell colSpan={6} className="text-center py-8 text-gray-500">No orders yet</TableCell></TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  );
}

// ============ USERS ============
function AdminUsers() {
  const { data: users } = trpc.admin.users.useQuery();
  return (
    <Card>
      <CardHeader><CardTitle>All Users ({users?.length ?? 0})</CardTitle></CardHeader>
      <CardContent className="p-0">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>ID</TableHead>
                <TableHead>Name</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Phone</TableHead>
                <TableHead>Role</TableHead>
                <TableHead>Joined</TableHead>
                <TableHead>Last Login</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {users?.map(u => (
                <TableRow key={u.id}>
                  <TableCell className="text-sm">{u.id}</TableCell>
                  <TableCell className="font-medium">{u.name || "N/A"}</TableCell>
                  <TableCell>{u.email || "N/A"}</TableCell>
                  <TableCell>{(u as any).phone || "N/A"}</TableCell>
                  <TableCell><Badge className={u.role === "admin" ? "bg-purple-100 text-purple-700 border-0" : "bg-gray-100 text-gray-700 border-0"}>{u.role}</Badge></TableCell>
                  <TableCell className="text-sm">{new Date(u.createdAt).toLocaleDateString()}</TableCell>
                  <TableCell className="text-sm">{new Date(u.lastSignedIn).toLocaleDateString()}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  );
}

// ============ COUPONS ============
function AdminCoupons() {
  const utils = trpc.useUtils();
  const { data: coupons } = trpc.coupons.list.useQuery();
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState({ code: "", discountType: "percentage" as "percentage" | "fixed", discountValue: "", minOrderAmount: "0", maxUses: 100, isActive: true });

  const createCoupon = trpc.coupons.create.useMutation({
    onSuccess: () => { toast.success("Coupon created!"); utils.coupons.list.invalidate(); resetForm(); },
    onError: (e) => toast.error(e.message),
  });
  const updateCoupon = trpc.coupons.update.useMutation({
    onSuccess: () => { toast.success("Coupon updated!"); utils.coupons.list.invalidate(); resetForm(); },
    onError: (e) => toast.error(e.message),
  });

  const resetForm = () => { setForm({ code: "", discountType: "percentage", discountValue: "", minOrderAmount: "0", maxUses: 100, isActive: true }); setEditingId(null); setShowForm(false); };

  const openEdit = (c: any) => {
    setForm({ code: c.code, discountType: c.discountType, discountValue: String(c.discountValue), minOrderAmount: String(c.minOrderAmount || 0), maxUses: c.maxUses || 100, isActive: c.isActive });
    setEditingId(c.id);
    setShowForm(true);
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-semibold">Coupons</h2>
        <Dialog open={showForm} onOpenChange={(v) => { if (!v) resetForm(); else setShowForm(true); }}>
          <DialogTrigger asChild>
            <Button className="bg-[#1e3a8a] text-white"><Plus className="w-4 h-4 mr-1" /> Add Coupon</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>{editingId ? "Edit Coupon" : "Create Coupon"}</DialogTitle></DialogHeader>
            <div className="space-y-4">
              <div><Label>Code</Label><Input value={form.code} onChange={e => setForm(p => ({ ...p, code: e.target.value.toUpperCase() }))} placeholder="e.g. SAVE20" /></div>
              <div>
                <Label>Discount Type</Label>
                <Select value={form.discountType} onValueChange={(v: "percentage" | "fixed") => setForm(p => ({ ...p, discountType: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="percentage">Percentage (%)</SelectItem>
                    <SelectItem value="fixed">Fixed Amount (₹)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div><Label>Discount Value</Label><Input value={form.discountValue} onChange={e => setForm(p => ({ ...p, discountValue: e.target.value }))} /></div>
                <div><Label>Min Order (₹)</Label><Input value={form.minOrderAmount} onChange={e => setForm(p => ({ ...p, minOrderAmount: e.target.value }))} /></div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div><Label>Max Uses</Label><Input type="number" value={form.maxUses} onChange={e => setForm(p => ({ ...p, maxUses: Number(e.target.value) }))} /></div>
                <div className="flex items-center gap-2 pt-6">
                  <Switch checked={form.isActive} onCheckedChange={v => setForm(p => ({ ...p, isActive: v }))} />
                  <Label>Active</Label>
                </div>
              </div>
              <Button className="w-full bg-[#1e3a8a] text-white" onClick={() => {
                if (!form.code || !form.discountValue) { toast.error("Fill required fields"); return; }
                const discountVal = Number(form.discountValue);
                if (form.discountType === "percentage" && discountVal >= 100) {
                  toast.error("Percentage discount must be less than 100%");
                  return;
                }
                if (editingId) updateCoupon.mutate({ id: editingId, ...form });
                else createCoupon.mutate(form);
              }} disabled={createCoupon.isPending || updateCoupon.isPending}>
                {(createCoupon.isPending || updateCoupon.isPending) ? <Loader2 className="w-4 h-4 animate-spin" /> : editingId ? "Update Coupon" : "Create Coupon"}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>
      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Code</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Value</TableHead>
                <TableHead>Min Order</TableHead>
                <TableHead>Used/Max</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {coupons?.map(c => (
                <TableRow key={c.id}>
                  <TableCell className="font-mono font-bold">{c.code}</TableCell>
                  <TableCell>{c.discountType}</TableCell>
                  <TableCell>{c.discountType === "percentage" ? `${c.discountValue}%` : `₹${c.discountValue}`}</TableCell>
                  <TableCell>₹{c.minOrderAmount}</TableCell>
                  <TableCell>{c.usedCount}/{c.maxUses}</TableCell>
                  <TableCell><Badge className={c.isActive ? "bg-green-100 text-green-700 border-0" : "bg-red-100 text-red-700 border-0"}>{c.isActive ? "Active" : "Inactive"}</Badge></TableCell>
                  <TableCell>
                    <Button variant="ghost" size="icon" className="text-blue-500 h-8 w-8" onClick={() => { openEdit(c); setShowForm(true); }}>
                      <Pencil className="w-4 h-4" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
              {(!coupons || coupons.length === 0) && (
                <TableRow><TableCell colSpan={7} className="text-center py-8 text-gray-500">No coupons yet</TableCell></TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}

// ============ BLOG ============
function AdminBlog() {
  const utils = trpc.useUtils();
  const { data: posts } = trpc.blog.listAll.useQuery();
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState({ title: "", content: "", excerpt: "", isPublished: false });

  const createPost = trpc.blog.create.useMutation({
    onSuccess: () => { toast.success("Blog post created!"); utils.blog.listAll.invalidate(); resetForm(); },
    onError: (e) => toast.error(e.message),
  });
  const updatePost = trpc.blog.update.useMutation({
    onSuccess: () => { toast.success("Blog post updated!"); utils.blog.listAll.invalidate(); resetForm(); },
    onError: (e) => toast.error(e.message),
  });
  const deletePost = trpc.blog.delete.useMutation({
    onSuccess: () => { toast.success("Post deleted"); utils.blog.listAll.invalidate(); },
  });

  const resetForm = () => { setForm({ title: "", content: "", excerpt: "", isPublished: false }); setEditingId(null); setShowForm(false); };

  const openEdit = (p: any) => {
    setForm({ title: p.title, content: p.content || "", excerpt: p.excerpt || "", isPublished: p.isPublished ?? false });
    setEditingId(p.id);
    setShowForm(true);
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-semibold">Blog Posts</h2>
        <Dialog open={showForm} onOpenChange={(v) => { if (!v) resetForm(); else setShowForm(true); }}>
          <DialogTrigger asChild>
            <Button className="bg-[#1e3a8a] text-white"><Plus className="w-4 h-4 mr-1" /> New Post</Button>
          </DialogTrigger>
          <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto">
            <DialogHeader><DialogTitle>{editingId ? "Edit Blog Post" : "Create Blog Post"}</DialogTitle></DialogHeader>
            <div className="space-y-4">
              <div><Label>Title</Label><Input value={form.title} onChange={e => setForm(p => ({ ...p, title: e.target.value }))} /></div>
              <div><Label>Excerpt</Label><Input value={form.excerpt} onChange={e => setForm(p => ({ ...p, excerpt: e.target.value }))} /></div>
              <div><Label>Content (Markdown)</Label><Textarea rows={10} value={form.content} onChange={e => setForm(p => ({ ...p, content: e.target.value }))} /></div>
              <div className="flex items-center gap-2">
                <Switch checked={form.isPublished} onCheckedChange={v => setForm(p => ({ ...p, isPublished: v }))} />
                <Label>Publish immediately</Label>
              </div>
              <Button className="w-full bg-[#1e3a8a] text-white" onClick={() => {
                if (!form.title) { toast.error("Title is required"); return; }
                if (editingId) updatePost.mutate({ id: editingId, ...form, slug: slugify(form.title), publishedAt: form.isPublished ? new Date() : undefined });
                else createPost.mutate({ ...form, slug: slugify(form.title), publishedAt: form.isPublished ? new Date() : undefined });
              }} disabled={createPost.isPending || updatePost.isPending}>
                {(createPost.isPending || updatePost.isPending) ? <Loader2 className="w-4 h-4 animate-spin" /> : editingId ? "Update Post" : "Create Post"}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>
      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Title</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Date</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {posts?.map(p => (
                <TableRow key={p.id}>
                  <TableCell className="font-medium">{p.title}</TableCell>
                  <TableCell><Badge className={p.isPublished ? "bg-green-100 text-green-700 border-0" : "bg-gray-100 text-gray-700 border-0"}>{p.isPublished ? "Published" : "Draft"}</Badge></TableCell>
                  <TableCell className="text-sm">{new Date(p.createdAt).toLocaleDateString()}</TableCell>
                  <TableCell>
                    <div className="flex gap-1">
                      <Button variant="ghost" size="icon" className="text-blue-500 h-8 w-8" onClick={() => { openEdit(p); setShowForm(true); }}>
                        <Pencil className="w-4 h-4" />
                      </Button>
                      <Button variant="ghost" size="icon" className="text-red-500 h-8 w-8" onClick={() => { if (confirm("Delete this post?")) deletePost.mutate({ id: p.id }); }}>
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
              {(!posts || posts.length === 0) && (
                <TableRow><TableCell colSpan={4} className="text-center py-8 text-gray-500">No blog posts yet</TableCell></TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
