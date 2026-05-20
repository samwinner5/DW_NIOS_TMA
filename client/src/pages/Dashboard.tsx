import { useAuth } from "@/_core/hooks/useAuth";
import { getLoginUrl } from "@/const";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { trpc } from "@/lib/trpc";
import { Link, useLocation } from "wouter";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import WhatsAppButton from "@/components/WhatsAppButton";
import { toast } from "sonner";
import { Package, Download, User, FileText, Loader2, Mail, Calendar, Shield } from "lucide-react";
import { useParams } from "wouter";
import { useState } from "react";

export default function Dashboard() {
  const { user, isAuthenticated } = useAuth();
  const { tab } = useParams<{ tab?: string }>();
  const [, navigate] = useLocation();
  const [loadingProducts, setLoadingProducts] = useState<Set<number>>(new Set());
  const activeTab = tab || "overview";

  const { data: orders } = trpc.orders.myOrders.useQuery(undefined, { enabled: isAuthenticated });
  const { data: downloads } = trpc.downloads.myDownloads.useQuery(undefined, { enabled: isAuthenticated });
  const utils = trpc.useUtils();

  const getDownloadLink = trpc.downloads.getLink.useMutation({
    onSuccess: (data) => {
      // Create a temporary link element and trigger download
      const link = document.createElement('a');
      link.href = data.url;
      link.setAttribute('download', '');
      link.setAttribute('target', '_blank');
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      toast.success(`Download started! ${data.remainingDownloads} downloads remaining.`);
      utils.downloads.myDownloads.invalidate();
    },
    onError: (e) => toast.error(e.message),
  });

  const handleDownload = (productId: number) => {
    setLoadingProducts(prev => new Set(Array.from(prev).concat(productId)));
    getDownloadLink.mutate({ productId }, {
      onSettled: () => {
        setLoadingProducts(prev => {
          const next = new Set(Array.from(prev));
          next.delete(productId);
          return next;
        });
      },
    });
  };

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen flex flex-col bg-background">
        <Navbar />
        <div className="container py-16 text-center flex-1">
          <User className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-gray-700 mb-2">Please Login</h2>
          <a href={getLoginUrl()}><Button className="bg-[#1e3a8a] hover:bg-[#1e3a8a]/90 text-white">Login Now</Button></a>
        </div>
        <Footer />
      </div>
    );
  }

  const paidOrders = orders?.filter(o => o.status === "paid") ?? [];
  const totalSpent = paidOrders.reduce((sum, o) => sum + Number(o.totalAmount), 0);

  return (
    <div className="min-h-screen flex flex-col bg-gray-50">
      <Navbar />

      <div className="container py-8 flex-1">
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-gray-900" style={{ fontFamily: "var(--font-heading)" }}>
            Welcome, {user?.name || "Student"}!
          </h1>
          <p className="text-gray-500">Manage your purchases and downloads</p>
        </div>

        <Tabs value={activeTab} onValueChange={(v) => navigate(v === "overview" ? "/dashboard" : `/dashboard/${v}`)}>
          <TabsList className="mb-6">
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="orders">My Orders</TabsTrigger>
            <TabsTrigger value="downloads">My Downloads</TabsTrigger>
            <TabsTrigger value="profile">Profile</TabsTrigger>
          </TabsList>

          {/* Overview */}
          <TabsContent value="overview">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
              <Card>
                <CardContent className="p-6 flex items-center gap-4">
                  <div className="w-12 h-12 rounded-lg bg-blue-100 flex items-center justify-center">
                    <Package className="w-6 h-6 text-[#1e3a8a]" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold text-gray-900">{orders?.length ?? 0}</p>
                    <p className="text-sm text-gray-500">Total Orders</p>
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-6 flex items-center gap-4">
                  <div className="w-12 h-12 rounded-lg bg-green-100 flex items-center justify-center">
                    <Download className="w-6 h-6 text-green-600" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold text-gray-900">{downloads?.length ?? 0}</p>
                    <p className="text-sm text-gray-500">Available Downloads</p>
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-6 flex items-center gap-4">
                  <div className="w-12 h-12 rounded-lg bg-yellow-100 flex items-center justify-center">
                    <User className="w-6 h-6 text-yellow-600" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold text-gray-900">₹{totalSpent.toLocaleString()}</p>
                    <p className="text-sm text-gray-500">Total Spent</p>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Recent Orders */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Recent Orders</CardTitle>
              </CardHeader>
              <CardContent>
                {!orders || orders.length === 0 ? (
                  <div className="text-center py-8">
                    <Package className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                    <p className="text-gray-500">No orders yet</p>
                    <Link href="/products"><Button variant="link" className="text-[#1e3a8a]">Browse Products</Button></Link>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {orders.slice(0, 5).map(order => (
                      <div key={order.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                        <div>
                          <p className="font-medium text-sm">{order.orderNumber}</p>
                          <p className="text-xs text-gray-500">{new Date(order.createdAt).toLocaleDateString()} · {order.items?.length ?? 0} items</p>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="font-bold text-[#1e3a8a]">₹{order.totalAmount}</span>
                          <Badge className={order.status === "paid" ? "bg-green-100 text-green-700 border-0" : "bg-yellow-100 text-yellow-700 border-0"}>
                            {order.status}
                          </Badge>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Orders */}
          <TabsContent value="orders">
            <Card>
              <CardHeader><CardTitle>Order History</CardTitle></CardHeader>
              <CardContent>
                {!orders || orders.length === 0 ? (
                  <div className="text-center py-8">
                    <Package className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                    <p className="text-gray-500">No orders yet</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {orders.map(order => (
                      <Card key={order.id} className="border-gray-100">
                        <CardContent className="p-4">
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-3">
                            <div>
                              <p className="font-mono text-sm font-medium">{order.orderNumber}</p>
                              <p className="text-xs text-gray-500">{new Date(order.createdAt).toLocaleString()}</p>
                            </div>
                            <div className="flex items-center gap-3">
                              <span className="text-lg font-bold text-[#1e3a8a]">₹{order.totalAmount}</span>
                              <Badge className={order.status === "paid" ? "bg-green-100 text-green-700 border-0" : order.status === "failed" ? "bg-red-100 text-red-700 border-0" : "bg-yellow-100 text-yellow-700 border-0"}>
                                {order.status}
                              </Badge>
                            </div>
                          </div>
                          {order.items && order.items.length > 0 && (
                            <div className="space-y-1">
                              {order.items.map((item: any) => (
                                <div key={item.id} className="flex items-center justify-between text-sm">
                                  <span className="text-gray-600">• {item.productTitle}</span>
                                  <span className="text-gray-500">₹{item.price} x {item.quantity}</span>
                                </div>
                              ))}
                            </div>
                          )}
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Downloads */}
          <TabsContent value="downloads">
            <Card>
              <CardHeader><CardTitle>My Downloads</CardTitle></CardHeader>
              <CardContent>
                {!downloads || downloads.length === 0 ? (
                  <div className="text-center py-8">
                    <Download className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                    <p className="text-gray-500">No downloads available yet</p>
                    <p className="text-xs text-gray-400 mt-1">Purchase study materials to get download access</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {downloads.map(dl => {
                      const isLoading = loadingProducts.has(dl.productId);
                      return (
                        <div key={dl.id} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                              <FileText className="w-5 h-5 text-[#1e3a8a]" />
                            </div>
                            <div>
                              <p className="font-medium text-sm">{dl.product?.title || "Study Material"}</p>
                              <p className="text-xs text-gray-500">
                                {dl.downloadCount}/{dl.maxDownloads} downloads used
                              </p>
                            </div>
                          </div>
                          <Button
                            size="sm"
                            className="bg-[#1e3a8a] hover:bg-[#1e3a8a]/90 text-white"
                            onClick={() => handleDownload(dl.productId)}
                            disabled={dl.downloadCount >= dl.maxDownloads || isLoading}
                          >
                            {isLoading ? (
                              <Loader2 className="w-4 h-4 animate-spin" />
                            ) : dl.downloadCount >= dl.maxDownloads ? (
                              "Limit Reached"
                            ) : (
                              <><Download className="w-4 h-4 mr-1" /> Download</>
                            )}
                          </Button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Profile */}
          <TabsContent value="profile">
            <Card>
              <CardHeader><CardTitle>My Profile</CardTitle></CardHeader>
              <CardContent className="space-y-6">
                <div className="flex items-center gap-6">
                  <div className="w-20 h-20 bg-gradient-to-br from-[#1e3a8a] to-[#3b82f6] rounded-full flex items-center justify-center">
                    <span className="text-2xl font-bold text-white">{(user?.name || "U")[0].toUpperCase()}</span>
                  </div>
                  <div>
                    <h2 className="text-xl font-bold text-gray-900">{user?.name || "Student"}</h2>
                    <p className="text-gray-500">{user?.role === "admin" ? "Administrator" : "Student"}</p>
                  </div>
                </div>

                <div className="space-y-3 border-t pt-6">
                  <div className="flex items-center gap-3">
                    <Mail className="w-5 h-5 text-gray-400" />
                    <div>
                      <p className="text-xs text-gray-500">Email</p>
                      <p className="text-sm font-medium text-gray-900">{user?.email || "Not provided"}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <Calendar className="w-5 h-5 text-gray-400" />
                    <div>
                      <p className="text-xs text-gray-500">Member Since</p>
                      <p className="text-sm font-medium text-gray-900">{user?.createdAt ? new Date(user.createdAt).toLocaleDateString() : "Unknown"}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <Shield className="w-5 h-5 text-gray-400" />
                    <div>
                      <p className="text-xs text-gray-500">Account Status</p>
                      <p className="text-sm font-medium text-green-600">Active</p>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>

      <WhatsAppButton />
      <Footer />
    </div>
  );
}
