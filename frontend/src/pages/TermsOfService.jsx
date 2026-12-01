import React from 'react';
import { Link } from 'react-router-dom';
import { Scale } from 'lucide-react';

const TERMS_SECTIONS = [
  {
    index: '01',
    title: 'Store Usage & Account Eligibility',
    paragraphs: [
      'By accessing or placing an order through Atelier Digital House, you agree to be bound by these Terms of Service. Clients must be at least 18 years of age (or ordering under parental supervision) and provide accurate, verifiable contact and shipping details.',
      'Pieces curated across our permanent and seasonal edits are intended strictly for personal, non-commercial wardrobe acquisition. You remain responsible for safeguarding your account password and reviewing activity within your Client Profile.',
    ],
  },
  {
    index: '02',
    title: 'Pricing & Taxes (INR Inclusive of GST)',
    paragraphs: [
      'All catalog prices are quoted strictly in Indian Rupees (INR) and are inclusive of applicable Indian Goods and Services Tax (GST). Your official downloadable PDF GST Invoice—accessible both via email confirmation and your Profile order ledger—itemizes taxable value, 18% GST breakdown, applied promo discounts, and grand total.',
    ],
  },
  {
    index: '03',
    title: 'Order Acceptance & Cancellation Policy',
    paragraphs: [
      'Receipt of an order confirmation signifies our studio’s formal entry of your acquisition into preparation. All inventory reservations remain subject to final quality inspection prior to dispatch.',
      'Clients may initiate a self-service cancellation directly from their Profile while an order carries the status "Placed" or "Packed". Upon cancellation, reserved units are restored immediately to studio inventory, and prepaid Razorpay amounts are refunded to the original payment method within 5–7 business days. Once an order advances to "Shipped" or "Delivered", cancellations can no longer be processed directly and instead fall under our post-delivery return window.',
    ],
  },
  {
    index: '04',
    title: 'Complimentary Shipping & Delivery Windows',
    paragraphs: [
      'Atelier provides complimentary insured white-glove courier shipping across India alongside Cash on Delivery (COD) eligibility for verified 6-digit Indian pincodes.',
      'Estimated delivery timelines—typically 2–3 business days for Gujarat & major metro hubs and 4–5 business days across the rest of India—are calculated excluding Sundays, with dispatches generally scheduled between 10:00 AM and 8:00 PM local time. Actual transit durations may occasionally vary due to regional carrier conditions.',
    ],
  },
  {
    index: '05',
    title: 'Returns & Exchanges (7-Day Policy)',
    paragraphs: [
      'Unworn, unwashed garments preserving all original ATELIER woven tags, archival seals, and unbleached linen presentation packaging are eligible for easy size/color exchange or full refund within 7 calendar days of recorded delivery with complimentary doorstep reverse pickup across serviceable pincodes.',
      'Items showing signs of wear, alteration, perfume, or missing packaging cannot be accepted back into the Atelier archive. Upon pickup verification, prepaid Razorpay refunds are credited back to the original payment method within 5–7 business days, while COD refunds are processed via bank transfer or UPI.',
    ],
  },
  {
    index: '06',
    title: 'Intellectual Property',
    paragraphs: [
      'All content hosted on Atelier Digital House—including the Atelier wordmark, editorial photography, lookbook copy, garment specifications, custom UI layouts, and downloadable invoice styling—remains the exclusive intellectual property of Atelier Digital House and may not be reproduced or scraped for commercial distribution without written consent.',
    ],
  },
  {
    index: '07',
    title: 'Governing Law & Jurisdiction',
    paragraphs: [
      'These Terms of Service and any dispute arising out of acquisitions made on Atelier Digital House shall be governed by and construed in accordance with the laws of the Republic of India, with exclusive jurisdiction vested in the competent courts of Mumbai, Maharashtra.',
    ],
  },
];

const TermsOfService = () => {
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
          <span className="text-[#1A1A1A] font-medium">Terms of Service</span>
        </nav>
      </section>

      {/* Header */}
      <section className="px-5 lg:px-12 py-16 lg:py-20 border-b border-[#E5E0D8]">
        <div className="max-w-4xl">
          <span className="font-caption uppercase tracking-[0.22em] text-[#666666] block mb-4">
            Effective Date: November 2026 • Conditions of Acquisition
          </span>
          <h1 className="font-display-lg-mobile lg:font-display-lg text-[#1A1A1A] mb-5">
            TERMS OF SERVICE —{' '}
            <span className="italic">ATELIER DIGITAL HOUSE</span>
          </h1>
          <p className="font-body-lg text-[#444748] leading-relaxed">
            These conditions govern your access to the Atelier Digital House
            storefront, pricing structures, white-glove dispatch timelines, and
            client return protections across India.
          </p>
        </div>
      </section>

      {/* Clauses */}
      <section className="px-5 lg:px-12 py-14 lg:py-20">
        <div className="max-w-4xl bg-[#FFFFFF] border border-[#E5E0D8] divide-y divide-[#E5E0D8]">
          {TERMS_SECTIONS.map((sec) => (
            <article key={sec.index} className="p-7 sm:p-10 space-y-3">
              <span className="font-caption uppercase tracking-[0.18em] text-[#666666] block">
                Article {sec.index}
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

          <div className="p-7 sm:p-10 bg-[#FAF9F6] flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-2.5 font-caption uppercase tracking-[0.14em] text-[#666666]">
              <Scale className="w-4 h-4 text-[#1A1A1A]" strokeWidth={1.35} />
              <span>Atelier Digital House • Mumbai, India</span>
            </div>
            <Link
              to="/legal/privacy-policy"
              className="font-label-sm uppercase tracking-[0.16em] text-[#1A1A1A] border-b border-[#1A1A1A] pb-0.5 hover:opacity-60"
            >
              Read Privacy Policy →
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
};

export default TermsOfService;
