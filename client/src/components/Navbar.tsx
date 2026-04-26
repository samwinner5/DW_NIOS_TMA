import { useAuth } from "@/_core/hooks/useAuth";
import { getLoginUrl } from "@/const";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { trpc } from "@/lib/trpc";
import { Link, useLocation } from "wouter";
import { ShoppingCart, User, Menu, Search, ChevronDown, BookOpen, Phone, LogOut, Package, LayoutDashboard } from "lucide-react";
import { useState } from "react";
import { BRAND_NAME, WHATSAPP_NUMBER } from "@shared/const";

const LOGO_URL = "https://d2xsxph8kpxj0f.cloudfront.net/310519663377862192/8rKExfVtSPqss4UTTe4kWC/dwa-logo-5JDUDMp5eqsDNL8WRc5DVL.webp";

const navLinks = [
  { label: "Home", href: "/" },
  { label: "Class 10th", href: "/products?class=10th" },
  { label: "Class 12th", href: "/products?class=12th" },
  { label: "Blog", href: "/blog" },
  { label: "About Us", href: "/about" },
  { label: "Contact", href: "/contact" },
];

export default function Navbar() {
  const { user, isAuthenticated, logout } = useAuth();
  const [location, navigate] = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);

  const cartQuery = trpc.cart.list.useQuery(undefined, { enabled: isAuthenticated });
  const cartCount = cartQuery.data?.length ?? 0;

  return (
    <>
      {/* Top bar */}
      <div className="bg-[#1e3a8a] text-white text-sm py-1.5">
        <div className="container flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Phone className="w-3.5 h-3.5" />
            <span>For Admission Queries Call or WhatsApp: <a href={`https://wa.me/91${WHATSAPP_NUMBER}`} className="font-semibold hover:underline">{WHATSAPP_NUMBER}</a></span>
          </div>
          <div className="hidden md:flex items-center gap-4">
            <Link href="/about" className="hover:underline">About Us</Link>
            <Link href="/contact" className="hover:underline">Contact</Link>
          </div>
        </div>
      </div>

      {/* Main navbar */}
      <header className="bg-white sticky top-0 z-50 border-b border-gray-100 shadow-sm">
        <div className="container flex items-center justify-between h-16">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-2 shrink-0">
            <img src={LOGO_URL} alt={BRAND_NAME} className="h-10 w-auto" />
            <div className="hidden sm:block">
              <div className="text-lg font-bold text-[#1e3a8a] leading-tight" style={{ fontFamily: "var(--font-heading)" }}>Doon Winner</div>
              <div className="text-xs text-[#f59e0b] font-semibold -mt-0.5 tracking-wide">ACADEMY</div>
            </div>
          </Link>

          {/* Desktop nav */}
          <nav className="hidden lg:flex items-center gap-1">
            {navLinks.map(link => (
              <Link key={link.href} href={link.href}>
                <Button variant="ghost" size="sm" className={`text-sm font-medium ${location === link.href ? "text-[#1e3a8a] bg-blue-50" : "text-gray-700 hover:text-[#1e3a8a]"}`}>
                  {link.label}
                </Button>
              </Link>
            ))}
          </nav>

          {/* Right side */}
          <div className="flex items-center gap-2">
            {/* Search */}
            <Link href="/products">
              <Button variant="ghost" size="icon" className="text-gray-600 hover:text-[#1e3a8a]">
                <Search className="w-5 h-5" />
              </Button>
            </Link>

            {/* Cart */}
            <Link href="/cart">
              <Button variant="ghost" size="icon" className="relative text-gray-600 hover:text-[#1e3a8a]">
                <ShoppingCart className="w-5 h-5" />
                {cartCount > 0 && (
                  <Badge className="absolute -top-1 -right-1 h-5 w-5 flex items-center justify-center p-0 text-[10px] bg-[#f59e0b] text-white border-0">
                    {cartCount}
                  </Badge>
                )}
              </Button>
            </Link>

            {/* User menu */}
            {isAuthenticated ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="sm" className="gap-1.5 text-gray-700">
                    <User className="w-4 h-4" />
                    <span className="hidden sm:inline text-sm">{user?.name?.split(" ")[0] || "Account"}</span>
                    <ChevronDown className="w-3.5 h-3.5" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-48">
                  <DropdownMenuItem onClick={() => navigate("/dashboard")}>
                    <LayoutDashboard className="w-4 h-4 mr-2" /> Dashboard
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => navigate("/dashboard/orders")}>
                    <Package className="w-4 h-4 mr-2" /> My Orders
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => navigate("/dashboard/downloads")}>
                    <BookOpen className="w-4 h-4 mr-2" /> My Downloads
                  </DropdownMenuItem>
                  {user?.role === "admin" && (
                    <>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem onClick={() => navigate("/admin")}>
                        <LayoutDashboard className="w-4 h-4 mr-2" /> Admin Panel
                      </DropdownMenuItem>
                    </>
                  )}
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={() => logout()}>
                    <LogOut className="w-4 h-4 mr-2" /> Logout
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <a href={getLoginUrl()}>
                <Button size="sm" className="bg-[#1e3a8a] hover:bg-[#1e3a8a]/90 text-white">
                  Login
                </Button>
              </a>
            )}

            {/* Mobile menu */}
            <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon" className="lg:hidden text-gray-600">
                  <Menu className="w-5 h-5" />
                </Button>
              </SheetTrigger>
              <SheetContent side="right" className="w-72 p-0">
                <div className="p-4 border-b">
                  <div className="flex items-center gap-2">
                    <img src={LOGO_URL} alt={BRAND_NAME} className="h-8 w-auto" />
                    <span className="font-bold text-[#1e3a8a]">{BRAND_NAME}</span>
                  </div>
                </div>
                <nav className="p-4 flex flex-col gap-1">
                  {navLinks.map(link => (
                    <Link key={link.href} href={link.href} onClick={() => setMobileOpen(false)}>
                      <Button variant="ghost" className="w-full justify-start text-gray-700 hover:text-[#1e3a8a] hover:bg-blue-50">
                        {link.label}
                      </Button>
                    </Link>
                  ))}
                </nav>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </header>
    </>
  );
}
