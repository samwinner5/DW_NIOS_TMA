import { Card, CardContent } from "@/components/ui/card";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import WhatsAppButton from "@/components/WhatsAppButton";
import { BRAND_NAME, WHATSAPP_NUMBER } from "@shared/const";

const pages: Record<string, { title: string; content: string }> = {
  "privacy-policy": {
    title: "Privacy Policy",
    content: `
## Privacy Policy

**Last Updated:** April 2026

${BRAND_NAME} ("we", "us", or "our") is committed to protecting your privacy. This Privacy Policy explains how we collect, use, and safeguard your personal information.

### Information We Collect

- **Personal Information:** Name, email address, phone number, and billing address provided during registration or checkout.
- **Payment Information:** Payment details are processed securely through Razorpay. We do not store your card details on our servers.
- **Usage Data:** We may collect information about how you access and use our website, including your IP address, browser type, and pages visited.

### How We Use Your Information

- To process your orders and deliver digital products
- To create and manage your user account
- To send order confirmations and download links via email
- To provide customer support
- To improve our website and services

### Data Security

We implement appropriate security measures to protect your personal information. All data transmissions are encrypted using SSL technology.

### Third-Party Services

We use Razorpay for payment processing. Your payment information is handled according to Razorpay's privacy policy.

### Contact Us

If you have questions about this Privacy Policy, contact us at:
- **WhatsApp:** ${WHATSAPP_NUMBER}
- **Email:** info@doonwinneracademy.com
    `,
  },
  "refund-policy": {
    title: "Refund Policy",
    content: `
## Refund Policy

**Last Updated:** April 2026

### Digital Products

Since we sell digital PDF study materials, please note the following:

- **No Refunds After Download:** Once a PDF has been downloaded, we cannot offer a refund as the product has been delivered and consumed.
- **Wrong Product:** If you accidentally purchased the wrong product and have not downloaded it, contact us within 24 hours for a replacement or refund.
- **Technical Issues:** If you face technical issues downloading your purchased materials, our support team will assist you. If the issue cannot be resolved, a full refund will be provided.
- **Duplicate Purchase:** If you accidentally purchased the same product twice, we will refund the duplicate payment.

### How to Request a Refund

1. Contact us via WhatsApp at ${WHATSAPP_NUMBER}
2. Provide your order number and reason for the refund request
3. Our team will review your request within 24-48 hours
4. Approved refunds will be processed within 5-7 business days

### Contact

For any refund-related queries, reach out to us:
- **WhatsApp:** ${WHATSAPP_NUMBER}
- **Email:** info@doonwinneracademy.com
    `,
  },
  terms: {
    title: "Terms & Conditions",
    content: `
## Terms & Conditions

**Last Updated:** April 2026

By using ${BRAND_NAME}'s website and services, you agree to the following terms:

### 1. Products & Services

- We provide digital PDF study materials for NIOS Class 10th and 12th students.
- All materials are for personal educational use only.
- Redistribution, reselling, or sharing of purchased materials is strictly prohibited.

### 2. User Accounts

- You must provide accurate information during registration.
- You are responsible for maintaining the confidentiality of your account credentials.
- One account per user. Sharing accounts is not permitted.

### 3. Purchases & Payments

- All prices are listed in Indian Rupees (INR).
- Payment is processed securely through Razorpay.
- Upon successful payment, you will receive instant access to download your purchased materials.

### 4. Download Limits

- Each purchased product comes with a limited number of download attempts (typically 5).
- If you exhaust your download attempts, contact our support team for assistance.

### 5. Intellectual Property

- All study materials, content, and branding are the intellectual property of ${BRAND_NAME}.
- Unauthorized copying, distribution, or modification of our materials is prohibited.

### 6. Limitation of Liability

- We strive to provide accurate and up-to-date study materials but do not guarantee exam results.
- Our materials are supplementary aids and should be used alongside official NIOS textbooks.

### 7. Changes to Terms

We reserve the right to update these terms at any time. Continued use of our services constitutes acceptance of the updated terms.

### Contact

For questions about these terms:
- **WhatsApp:** ${WHATSAPP_NUMBER}
- **Email:** info@doonwinneracademy.com
    `,
  },
};

export default function StaticPage({ page }: { page: string }) {
  const pageData = pages[page];

  if (!pageData) {
    return (
      <div className="min-h-screen flex flex-col bg-background">
        <Navbar />
        <div className="container py-16 text-center flex-1">
          <h2 className="text-xl font-semibold text-gray-700">Page Not Found</h2>
        </div>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Navbar />

      <section className="bg-gradient-to-r from-[#1e3a8a] to-[#2563eb] py-10">
        <div className="container">
          <h1 className="text-3xl font-bold text-white" style={{ fontFamily: "var(--font-heading)" }}>{pageData.title}</h1>
        </div>
      </section>

      <div className="container py-8 flex-1">
        <Card className="max-w-4xl mx-auto">
          <CardContent className="p-8 prose prose-lg max-w-none">
            <div dangerouslySetInnerHTML={{ __html: pageData.content.replace(/^## .+$/gm, (match) => `<h2 class="text-2xl font-bold text-[#1e3a8a] mt-8 mb-4">${match.replace("## ", "")}</h2>`).replace(/^### .+$/gm, (match) => `<h3 class="text-lg font-semibold text-gray-900 mt-6 mb-2">${match.replace("### ", "")}</h3>`).replace(/\n- /g, '\n<li class="text-gray-600 ml-4">').replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/\n\n/g, '</p><p class="text-gray-600 leading-relaxed mb-4">') }} />
          </CardContent>
        </Card>
      </div>

      <Footer />
      <WhatsAppButton />
    </div>
  );
}
