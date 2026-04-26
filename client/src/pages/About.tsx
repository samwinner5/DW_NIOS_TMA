import { Card, CardContent } from "@/components/ui/card";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import WhatsAppButton from "@/components/WhatsAppButton";
import { BRAND_NAME, WHATSAPP_NUMBER } from "@shared/const";
import { GraduationCap, Users, BookOpen, Award, Target, Heart } from "lucide-react";

export default function About() {
  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Navbar />

      <section className="bg-gradient-to-r from-[#1e3a8a] to-[#2563eb] py-10">
        <div className="container">
          <h1 className="text-3xl font-bold text-white mb-2" style={{ fontFamily: "var(--font-heading)" }}>About Us</h1>
          <p className="text-blue-100">Learn more about {BRAND_NAME} and our mission</p>
        </div>
      </section>

      <div className="container py-12 flex-1">
        <div className="max-w-4xl mx-auto">
          <div className="prose prose-lg max-w-none mb-12">
            <h2 className="text-2xl font-bold text-[#1e3a8a]" style={{ fontFamily: "var(--font-heading)" }}>Welcome to {BRAND_NAME}</h2>
            <p className="text-gray-600 leading-relaxed">
              {BRAND_NAME} is a trusted educational platform dedicated to helping NIOS (National Institute of Open Schooling) students succeed in their academic journey. We provide high-quality study materials, Tutor Marked Assignments (TMAs), solved papers, guess papers, and comprehensive notes for Class 10th and 12th students.
            </p>
            <p className="text-gray-600 leading-relaxed">
              Founded with a vision to make quality education accessible to all, we understand the unique challenges faced by NIOS students. Our team of experienced educators and subject matter experts work tirelessly to create materials that are accurate, up-to-date, and aligned with the latest NIOS curriculum.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-12">
            {[
              { icon: Target, title: "Our Mission", desc: "To empower NIOS students with quality study materials that help them achieve academic excellence." },
              { icon: Heart, title: "Our Values", desc: "Quality, accessibility, and student success are at the core of everything we do." },
              { icon: Award, title: "Our Promise", desc: "Expert-prepared, updated materials with instant digital delivery and dedicated support." },
              { icon: GraduationCap, title: "Expert Teachers", desc: "Our materials are prepared by experienced educators with deep knowledge of NIOS curriculum." },
              { icon: Users, title: "10,000+ Students", desc: "Trusted by thousands of students across India for their NIOS exam preparation." },
              { icon: BookOpen, title: "Comprehensive Coverage", desc: "Complete study materials for all subjects in Class 10th and 12th." },
            ].map((item, i) => (
              <Card key={i} className="border-gray-100 hover:shadow-md transition-shadow">
                <CardContent className="p-6 text-center">
                  <div className="w-14 h-14 rounded-xl bg-[#1e3a8a]/10 flex items-center justify-center mx-auto mb-4">
                    <item.icon className="w-7 h-7 text-[#1e3a8a]" />
                  </div>
                  <h3 className="font-bold text-gray-900 mb-2">{item.title}</h3>
                  <p className="text-sm text-gray-500">{item.desc}</p>
                </CardContent>
              </Card>
            ))}
          </div>

          <Card className="bg-gradient-to-r from-[#1e3a8a] to-[#2563eb] text-white border-0">
            <CardContent className="p-8 text-center">
              <h3 className="text-2xl font-bold mb-4" style={{ fontFamily: "var(--font-heading)" }}>Need Help with NIOS Admission?</h3>
              <p className="text-blue-100 mb-6">We also provide counselling for NIOS admission, CBSE failed or compartment students. Contact us for personalized guidance.</p>
              <a
                href={`https://wa.me/91${WHATSAPP_NUMBER}?text=Hi%2C%20I%20need%20help%20with%20NIOS%20Admission`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 bg-[#f59e0b] hover:bg-[#d97706] text-white px-6 py-3 rounded-lg font-semibold transition-colors"
              >
                WhatsApp Us: {WHATSAPP_NUMBER}
              </a>
            </CardContent>
          </Card>
        </div>
      </div>

      <Footer />
      <WhatsAppButton />
    </div>
  );
}
