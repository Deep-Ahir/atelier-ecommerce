import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Globe } from 'lucide-react';

const Footer = () => {
  const [email, setEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);

  const handleSubscribe = (e) => {
    e.preventDefault();
    if (!email.trim()) return;
    setSubscribed(true);
    setEmail('');
  };

  return (
    <footer className="bg-[#FAF9F6] border-t border-[#E5E0D8] px-5 lg:px-12 pt-16 pb-10 text-[#1A1A1A]">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10 pb-14 border-b border-[#E5E0D8]">
        {/* Newsletter */}
        <div>
          <h4 className="font-sans font-medium text-[11px] uppercase tracking-[0.18em] text-[#1A1A1A] mb-4">
            Newsletter
          </h4>
          <p className="font-body-md text-[#666666] mb-6 max-w-xs">
            Subscribe to receive curated releases, private salon previews, and seasonal editorials.
          </p>
          <form
            onSubmit={handleSubscribe}
            className="flex items-center border-b border-[#1A1A1A] pb-2 max-w-xs"
          >
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="EMAIL ADDRESS"
              required
              className="w-full bg-transparent text-[11px] tracking-[0.14em] uppercase placeholder:text-[#8A857C] focus:outline-none"
            />
            <button
              type="submit"
              aria-label="Subscribe"
              className="text-[#1A1A1A] hover:opacity-60 transition-opacity"
            >
              <ArrowRight className="w-4 h-4" strokeWidth={1.35} />
            </button>
          </form>
          {subscribed && (
            <p className="font-caption uppercase tracking-[0.14em] text-[#1A1A1A] mt-3">
              Registered for Atelier private dispatches.
            </p>
          )}
        </div>

        {/* Collections */}
        <div>
          <h4 className="font-sans font-medium text-[11px] uppercase tracking-[0.18em] text-[#1A1A1A] mb-4">
            Collections
          </h4>
          <ul className="space-y-2.5 font-body-md text-[#444748]">
            <li>
              <Link to="/catalog?category=Women" className="hover:text-[#1A1A1A] transition-colors">
                Women
              </Link>
            </li>
            <li>
              <Link to="/catalog?category=Men" className="hover:text-[#1A1A1A] transition-colors">
                Men
              </Link>
            </li>
            <li>
              <Link to="/catalog?category=Outerwear" className="hover:text-[#1A1A1A] transition-colors">
                Tailored Outerwear
              </Link>
            </li>
            <li>
              <Link to="/catalog?category=Knitwear" className="hover:text-[#1A1A1A] transition-colors">
                Knitwear
              </Link>
            </li>
            <li>
              <Link to="/catalog?category=Trousers" className="hover:text-[#1A1A1A] transition-colors">
                Tailored Trousers
              </Link>
            </li>
            <li>
              <Link to="/catalog?category=Accessories" className="hover:text-[#1A1A1A] transition-colors">
                Accessories
              </Link>
            </li>
          </ul>
        </div>

        {/* Client Services */}
        <div>
          <h4 className="font-sans font-medium text-[11px] uppercase tracking-[0.18em] text-[#1A1A1A] mb-4">
            Client Services
          </h4>
          <ul className="space-y-2.5 font-body-md text-[#444748]">
            <li>
              <Link to="/profile" className="hover:text-[#1A1A1A] transition-colors">
                Order Tracking
              </Link>
            </li>
            <li>
              <Link to="/profile" className="hover:text-[#1A1A1A] transition-colors">
                Saved Addresses
              </Link>
            </li>
            <li>
              <Link to="/catalog" className="hover:text-[#1A1A1A] transition-colors">
                Care &amp; Garment Maintenance
              </Link>
            </li>
            <li>
              <Link to="/checkout" className="hover:text-[#1A1A1A] transition-colors">
                Complimentary Shipping
              </Link>
            </li>
          </ul>
        </div>

        {/* Sustainability & Legal */}
        <div>
          <h4 className="font-sans font-medium text-[11px] uppercase tracking-[0.18em] text-[#1A1A1A] mb-4">
            Provenance &amp; Legal
          </h4>
          <ul className="space-y-2.5 font-body-md text-[#444748]">
            <li>
              <Link
                to="/provenance/heritage-mills"
                className="hover:text-[#1A1A1A] transition-colors"
              >
                Biella &amp; Prato Heritage Mills
              </Link>
            </li>
            <li>
              <Link
                to="/provenance/traceability"
                className="hover:text-[#1A1A1A] transition-colors"
              >
                Traceability Manifest
              </Link>
            </li>
            <li>
              <Link
                to="/legal/privacy-policy"
                className="hover:text-[#1A1A1A] transition-colors"
              >
                Privacy Policy
              </Link>
            </li>
            <li>
              <Link
                to="/legal/terms-of-service"
                className="hover:text-[#1A1A1A] transition-colors"
              >
                Terms of Service
              </Link>
            </li>
          </ul>
        </div>
      </div>

      <div className="pt-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 font-caption uppercase tracking-[0.14em] text-[#666666]">
        <p>© 2026 ATELIER DIGITAL HOUSE. ALL RIGHTS RESERVED.</p>
        <div className="flex items-center gap-6">
          <span className="inline-flex items-center gap-1.5 text-[#1A1A1A]">
            <Globe className="w-3.5 h-3.5" strokeWidth={1.35} />
            INR (₹)
          </span>
          <span>ENGLISH</span>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
