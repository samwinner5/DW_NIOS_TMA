import { ArrowRight, BookOpen, CheckCircle2, ShieldCheck, Sparkles } from "lucide-react";
import { Link, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { getLoginUrl } from "@/const";
import { BRAND_NAME } from "@shared/const";

const LOGO_URL = "/manus-storage/doon-winner-logo-auth_39000ce1.png";

export default function Login() {
  const [, navigate] = useLocation();

  const continueToLogin = () => {
    window.location.href = getLoginUrl();
  };

  return (
    <main className="min-h-screen bg-[#f7faff] text-[#12204a]">
      <div className="mx-auto grid min-h-screen max-w-7xl lg:grid-cols-[1.05fr_0.95fr]">
        <section className="relative hidden overflow-hidden bg-[#071d68] px-10 py-10 text-white lg:flex lg:flex-col lg:justify-between xl:px-16">
          <div className="absolute -right-28 -top-28 h-80 w-80 rounded-full border-[28px] border-[#ffd400]/20" />
          <div className="absolute -bottom-36 -left-20 h-96 w-96 rounded-full border-[34px] border-white/10" />
          <div className="relative z-10">
            <Link href="/" className="inline-flex items-center gap-3 rounded-2xl bg-white px-4 py-3 shadow-lg shadow-black/10">
              <img src={LOGO_URL} alt={BRAND_NAME} className="h-12 w-12 rounded-full object-cover" />
              <div>
                <div className="text-lg font-bold leading-tight text-[#071d68]">Doon Winner</div>
                <div className="text-xs font-bold tracking-[0.22em] text-[#e0a900]">ACADEMY</div>
              </div>
            </Link>
          </div>

          <div className="relative z-10 max-w-xl py-12">
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-[#ffd400]/30 bg-[#ffd400]/10 px-3 py-1.5 text-sm font-medium text-[#ffe37a]">
              <Sparkles className="h-4 w-4" /> Your study journey starts here
            </div>
            <h1 className="max-w-lg text-4xl font-bold leading-[1.1] tracking-tight xl:text-5xl">
              One secure account for all your NIOS materials.
            </h1>
            <p className="mt-5 max-w-lg text-base leading-7 text-blue-100">
              Sign in to access your purchased PDFs, track orders, and continue preparing with Doon Winner Academy.
            </p>
            <div className="mt-9 grid gap-4 text-sm text-blue-50">
              {[
                "Instant access to your purchased study materials",
                "Secure checkout and protected downloads",
                "Your order history available anytime",
              ].map((item) => (
                <div key={item} className="flex items-center gap-3">
                  <CheckCircle2 className="h-5 w-5 shrink-0 text-[#ffd400]" />
                  <span>{item}</span>
                </div>
              ))}
            </div>
          </div>

          <p className="relative z-10 text-sm text-blue-200">Trusted academic support for NIOS students.</p>
        </section>

        <section className="flex min-h-screen flex-col bg-white px-5 py-6 sm:px-10 lg:px-16 lg:py-10">
          <div className="flex items-center justify-between lg:justify-end">
            <Link href="/" className="flex items-center gap-2 lg:hidden">
              <img src={LOGO_URL} alt={BRAND_NAME} className="h-10 w-10 rounded-full object-cover" />
              <span className="font-bold text-[#071d68]">Doon Winner <span className="text-[#e0a900]">Academy</span></span>
            </Link>
            <Link href="/" className="text-sm font-medium text-slate-500 transition-colors hover:text-[#071d68]">
              Back to website
            </Link>
          </div>

          <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-10">
            <div className="mb-8 flex justify-center lg:hidden">
              <div className="rounded-full bg-[#fff8d6] p-3 ring-8 ring-[#fffbea]">
                <img src={LOGO_URL} alt="Doon Winner Academy logo" className="h-20 w-20 rounded-full object-cover" />
              </div>
            </div>
            <div className="mb-8">
              <p className="mb-3 text-sm font-semibold uppercase tracking-[0.18em] text-[#d69e00]">Welcome back</p>
              <h2 className="text-3xl font-bold tracking-tight text-[#071d68] sm:text-4xl">Sign in to your account</h2>
              <p className="mt-3 text-base leading-7 text-slate-500">
                Use your secure Manus account to continue. New here? The same button also lets you create an account.
              </p>
            </div>

            <div className="rounded-2xl border border-blue-100 bg-[#f8fbff] p-5 shadow-sm sm:p-6">
              <Button
                type="button"
                onClick={continueToLogin}
                className="h-12 w-full bg-[#071d68] text-base font-semibold text-white shadow-lg shadow-blue-900/15 transition-all hover:bg-[#0b2b91] hover:shadow-xl"
              >
                Continue to secure login
                <ArrowRight className="ml-2 h-5 w-5" />
              </Button>
              <div className="mt-5 flex items-start gap-3 text-sm leading-6 text-slate-500">
                <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
                <span>You’ll be redirected to Manus to securely sign in or create your account, then returned to Doon Winner Academy.</span>
              </div>
            </div>

            <div className="mt-7 grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-slate-100 bg-white p-4 shadow-sm">
                <BookOpen className="mb-2 h-5 w-5 text-[#071d68]" />
                <p className="text-sm font-semibold text-slate-800">Your materials</p>
                <p className="mt-1 text-xs leading-5 text-slate-500">Find every purchased PDF in your dashboard.</p>
              </div>
              <div className="rounded-xl border border-slate-100 bg-white p-4 shadow-sm">
                <ShieldCheck className="mb-2 h-5 w-5 text-emerald-600" />
                <p className="text-sm font-semibold text-slate-800">Secure access</p>
                <p className="mt-1 text-xs leading-5 text-slate-500">Your account protects checkout and downloads.</p>
              </div>
            </div>

            <p className="mt-8 text-center text-xs leading-5 text-slate-400">
              By continuing, you agree to use this service for your personal academic preparation.
            </p>
          </div>

          <p className="text-center text-xs text-slate-400">© {new Date().getFullYear()} {BRAND_NAME}</p>
        </section>
      </div>
    </main>
  );
}
