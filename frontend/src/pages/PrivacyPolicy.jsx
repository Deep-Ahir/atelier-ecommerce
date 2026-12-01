import React from 'react';
import { Link } from 'react-router-dom';
import { Lock, Mail } from 'lucide-react';

const POLICY_SECTIONS = [
  {
    index: '01',
    title: 'Information We Collect',
    paragraphs: [
      'When you register an Atelier client account, place an archival acquisition, or save garments to your personal wishlist, we collect only the details necessary to fulfill your request cleanly and provide post-purchase concierge care.',
      'This encompasses your Account Identity (full name, email address, encrypted password hash), Shipping & Billing Details (recipient name, contact telephone, street address, city, state, and 6-digit Indian pincode), and your Order & Fit History (purchased garments, selected sizes, color variants, review feedback, and GST invoice references).',
    ],
  },
  {
    index: '02',
    title: 'Payment Security & Razorpay PCI-DSS Processing',
    paragraphs: [
      'All online card, UPI, net-banking, and wallet transactions at Atelier Digital House are processed directly through Razorpay under Level-1 PCI-DSS compliance and end-to-end TLS encryption.',
      'Atelier never collects, accesses, or stores raw credit card numbers, CVV security codes, or banking PINs on our application servers. Only cryptographic Razorpay verification signatures and transaction reference identifiers are preserved to validate payment status and issue GST invoices.',
    ],
  },
  {
    index: '03',
    title: 'Cookies, Authentication & Browser Storage',
    paragraphs: [
      'We utilize minimal session cookies and browser localStorage strictly for essential storefront continuity: maintaining your authenticated JWT session token, preserving items placed inside your Shopping Bag, remembering your preferred delivery pincode for shipping estimates, and displaying recently viewed silhouettes.',
      'Atelier does not deploy intrusive cross-site advertising trackers or sell behavioral browsing profiles to external ad networks.',
    ],
  },
  {
    index: '04',
    title: 'Data Sharing & Service Custodians',
    paragraphs: [
      'Your personal records are never sold or rented to third parties. Limited operational details are shared solely with trusted infrastructure providers bound by strict confidentiality obligations: Razorpay (payment verification), white-glove domestic courier partners (physical delivery to your address), and transactional mail dispatchers (order confirmations, tracking notifications, and PDF GST invoices).',
    ],
  },
  {
    index: '05',
    title: 'Client Privacy Rights',
    paragraphs: [
      'You retain complete autonomy over your Atelier profile. At any point, you may inspect your order ledger, update or delete saved delivery addresses from your Client Profile, request export or erasure of your account data, or opt out of seasonal studio dispatches.',
    ],
  },
];

const PrivacyPolicy = () => {
  return (
    <div className="w-full bg-[#F8F7F4] text-[#1A1A1A]">
      {/* Breadcrumb */}
      <section className="px-5 lg:px-12 pt-6 pb-3 border-b border-[#E5E0D8] bg-[#FAF9F6]">
        <nav
          aria-label="Breadcrumb"
          className="flex items-center gap-2 font-caption uppercase tracking-[0.16em] text-[#666666]"
        >
          <Link to="/" className="hover:text-[#1A1A1A]">
            Atelier
          </Link>
          <span>/</span>
          <span>Legal</span>
          <span>/</span>
          <span className="text-[#1A1A1A] font-medium">Privacy Policy</span>
        </nav>
      </section>

      {/* Header */}
      <section className="px-5 lg:px-12 py-16 lg:py-20 border-b border-[#E5E0D8]">
        <div className="max-w-4xl">
          <span className="font-caption uppercase tracking-[0.22em] text-[#666666] block mb-4">
            Effective Date: November 2026 • Data Stewardship
          </span>
          <h1 className="font-display-lg-mobile lg:font-display-lg text-[#1A1A1A] mb-5">
            PRIVACY POLICY —{' '}
            <span className="italic">ATELIER DIGITAL HOUSE</span>
          </h1>
          <p className="font-body-lg text-[#444748] leading-relaxed">
            Atelier Digital House respects the confidentiality of every client.
            This policy details how personal account, shipping, and transactional
            records are safeguarded across our digital salon.
          </p>
        </div>
      </section>

      {/* Policy Clauses */}
      <section className="px-5 lg:px-12 py-14 lg:py-20">
        <div className="max-w-4xl bg-[#FFFFFF] border border-[#E5E0D8] divide-y divide-[#E5E0D8]">
          {POLICY_SECTIONS.map((sec) => (
            <article key={sec.index} className="p-7 sm:p-10 space-y-3">
              <span className="font-caption uppercase tracking-[0.18em] text-[#666666] block">
                Section {sec.index}
              </span>
              <h2 className="font-headline-sm text-[#1A1A1A] pb-1">
                {sec.title}
              </h2>
              {sec.paragraphs.map((p, idx) => (
                <p
                  key={idx}
                  className="font-body-md text-[#444748] leading-relaxed"
                >
                  {p}
                </p>
              ))}
            </article>
          ))}

          {/* Section 06: Contact */}
          <article className="p-7 sm:p-10 bg-[#FAF9F6] space-y-4">
            <span className="font-caption uppercase tracking-[0.18em] text-[#666666] block">
              Section 06
            </span>
            <h2 className="font-headline-sm text-[#1A1A1A]">
              Contact Information &amp; Data Protection Officer
            </h2>
            <p className="font-body-md text-[#444748] leading-relaxed">
              For privacy inquiries, data correction requests, or account removal
              assistance, please contact our Privacy Desk directly:
            </p>
            <div className="flex flex-wrap items-center gap-6 pt-2">
              <span className="inline-flex items-center gap-2 font-body-md font-medium text-[#1A1A1A]">
                <Mail className="w-4 h-4 text-[#1A1A1A]" strokeWidth={1.35} />
                privacy@atelier-house.example
              </span>
              <span className="inline-flex items-center gap-2 font-caption uppercase tracking-[0.14em] text-[#666666]">
                <Lock className="w-3.5 h-3.5 text-[#1A1A1A]" strokeWidth={1.35} />
                Atelier Digital House • Mumbai &amp; Milano
              </span>
            </div>
          </article>
        </div>
      </section>
    </div>
  );
};

export default PrivacyPolicy;
