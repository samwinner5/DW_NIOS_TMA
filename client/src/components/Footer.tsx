import { Link } from "wouter";
import { Phone, Mail, MapPin } from "lucide-react";
import { BRAND_NAME } from "@shared/const";

const LOGO_URL = "https://d2xsxph8kpxj0f.cloudfront.net/310519663377862192/8rKExfVtSPqss4UTTe4kWC/dwa-logo-5JDUDMp5eqsDNL8WRc5DVL.webp";

export default function Footer() {
  return (
    <footer className="bg-[#0f2557] text-white">
      <div className="container py-12">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          {/* Brand */}
          <div>
            <div className="flex items-center gap-2 mb-4">
              <img src={LOGO_URL} alt={BRAND_NAME} className="h-10 w-auto brightness-200" />
              <div>
                <div className="text-lg font-bold leading-tight">Doon Winner</div>
                <div className="text-xs text-[#f59e0b] font-semibold -mt-0.5 tracking-wide">ACADEMY</div>
              </div>
            </div>
            <p className="text-gray-300 text-sm leading-relaxed">
              Doon Winner Academy helps students with NIOS admissions, study materials, CBSE private and compartment guidance, and reliable academic support.
            </p>
            <a
              href="https://doonwinner.in/"
              target="_blank"
              rel="noreferrer"
              className="inline-flex mt-4 text-sm text-[#f59e0b] hover:text-white transition-colors"
            >
              Visit our main website →
            </a>
          </div>

          {/* Quick Links */}
          <div>
            <h3 className="text-[#f59e0b] font-semibold mb-4">Quick Links</h3>
            <ul className="space-y-2 text-sm">
              <li><Link href="/" className="text-gray-300 hover:text-white transition-colors">Home</Link></li>
              <li><Link href="/products?class=10th" className="text-gray-300 hover:text-white transition-colors">Class 10th Materials</Link></li>
              <li><Link href="/products?class=12th" className="text-gray-300 hover:text-white transition-colors">Class 12th Materials</Link></li>
              <li><Link href="/blog" className="text-gray-300 hover:text-white transition-colors">Blog</Link></li>
              <li><Link href="/about" className="text-gray-300 hover:text-white transition-colors">About Us</Link></li>
              <li><Link href="/contact" className="text-gray-300 hover:text-white transition-colors">Contact Us</Link></li>
              <li><a href="https://doonwinner.in/" target="_blank" rel="noreferrer" className="text-gray-300 hover:text-white transition-colors">Main Website</a></li>
            </ul>
          </div>

          {/* Policies */}
          <div>
            <h3 className="text-[#f59e0b] font-semibold mb-4">Policies</h3>
            <ul className="space-y-2 text-sm">
              <li><Link href="/privacy-policy" className="text-gray-300 hover:text-white transition-colors">Privacy Policy</Link></li>
              <li><Link href="/refund-policy" className="text-gray-300 hover:text-white transition-colors">Refund Policy</Link></li>
              <li><Link href="/terms" className="text-gray-300 hover:text-white transition-colors">Terms & Conditions</Link></li>
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h3 className="text-[#f59e0b] font-semibold mb-4">Contact Us</h3>
            <ul className="space-y-3 text-sm">
              <li className="flex items-start gap-2">
                <Phone className="w-4 h-4 mt-0.5 text-[#f59e0b]" />
                <div>
                  <a href="tel:+918874042453" className="text-gray-300 hover:text-white transition-colors">8874042453</a>
                  <a href="https://wa.me/918874042453" target="_blank" rel="noreferrer" className="block text-xs text-gray-400 hover:text-white transition-colors">Call / WhatsApp</a>
                </div>
              </li>
              <li className="flex items-start gap-2">
                <Mail className="w-4 h-4 mt-0.5 text-[#f59e0b]" />
                <a href="mailto:support@doonwinner.in" className="text-gray-300 hover:text-white transition-colors">support@doonwinner.in</a>
              </li>
              <li className="flex items-start gap-2">
                <MapPin className="w-4 h-4 mt-0.5 text-[#f59e0b]" />
                <span className="text-gray-300">Near SBI Bank, Fazilnagar, Kushinagar, Uttar Pradesh, 274401</span>
              </li>
            </ul>
          </div>
        </div>
      </div>

      {/* Bottom bar */}
      <div className="border-t border-white/10">
        <div className="container py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-gray-400">
          <p>&copy; {new Date().getFullYear()} {BRAND_NAME}. All rights reserved.</p>
          <p>Designed for NIOS Students</p>
        </div>
      </div>
    </footer>
  );
}
