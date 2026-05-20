import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { trpc } from "@/lib/trpc";
import { Link, useSearch } from "wouter";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { CheckCircle, Download, ArrowRight, FileText, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { useState } from "react";

export default function OrderSuccess() {
  const searchString = useSearch();
  const params = new URLSearchParams(searchString);
  const orderNumber = params.get("order") || "";
  const [loadingProducts, setLoadingProducts] = useState<Set<number>>(new Set());

  const { data: order } = trpc.orders.byNumber.useQuery({ orderNumber }, { enabled: !!orderNumber });
  const { data: downloads } = trpc.downloads.myDownloads.useQuery();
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

  return (
    <div className="min-h-screen flex flex-col bg-gray-50">
      <Navbar />

      <div className="container py-16 flex-1">
        <div className="max-w-2xl mx-auto text-center">
          <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
            <CheckCircle className="w-10 h-10 text-green-600" />
          </div>
          <h1 className="text-3xl font-bold text-gray-900 mb-2" style={{ fontFamily: "var(--font-heading)" }}>
            Payment Successful!
          </h1>
          <p className="text-gray-500 mb-8">
            Thank you for your purchase. Your study materials are now available for download.
          </p>

          {order && (
            <Card className="mb-6 text-left">
              <CardContent className="p-6 space-y-3">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-500">Order Number</span>
                  <span className="font-mono font-medium">{order.orderNumber}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-500">Total Amount</span>
                  <span className="font-bold text-[#1e3a8a]">₹{order.totalAmount}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-500">Status</span>
                  <span className="text-green-600 font-medium capitalize">{order.status}</span>
                </div>

                {order.items && order.items.length > 0 && (
                  <div className="pt-3 border-t space-y-2">
                    <p className="text-sm font-semibold text-gray-700 mb-3">Your Downloads:</p>
                    {order.items.map((item: any) => {
                      const dl = downloads?.find(d => d.productId === item.productId);
                      const isLoading = loadingProducts.has(item.productId);
                      return (
                        <div key={item.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                          <div className="flex items-center gap-3">
                            <div className="w-9 h-9 bg-blue-100 rounded flex items-center justify-center">
                              <FileText className="w-4 h-4 text-[#1e3a8a]" />
                            </div>
                            <div>
                              <p className="text-sm font-medium text-gray-900">{item.productTitle}</p>
                              <p className="text-xs text-gray-500">₹{item.price}</p>
                            </div>
                          </div>
                          {dl ? (
                            <Button
                              size="sm"
                              className="bg-[#1e3a8a] hover:bg-[#1e3a8a]/90 text-white"
                              onClick={() => handleDownload(item.productId)}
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
                          ) : (
                            <span className="text-xs text-gray-400">Processing...</span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <Link href="/dashboard/downloads">
              <Button className="bg-[#1e3a8a] hover:bg-[#1e3a8a]/90 text-white">
                <Download className="w-4 h-4 mr-2" /> Go to My Downloads
              </Button>
            </Link>
            <Link href="/products">
              <Button variant="outline">
                Continue Shopping <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
            </Link>
          </div>
        </div>
      </div>

      <Footer />
    </div>
  );
}
