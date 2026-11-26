import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ArrowUpRight, Check } from 'lucide-react';
import api from '../utils/api';
import ProductCard from '../components/ProductCard';
import { handleImageError } from '../utils/format';

const Home = () => {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dispatchEmail, setDispatchEmail] = useState('');
  const [dispatchSent, setDispatchSent] = useState(false);

  useEffect(() => {
    const fetchFeatured = async () => {
      try {
        const { data } = await api.get('/products');
        const list = data.products || [];
        const featured = list.filter((p) => p.isFeatured);
        setProducts((featured.length >= 4 ? featured : list).slice(0, 4));
      } catch (err) {
        console.error('Failed to load curated products:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchFeatured();
  }, []);

  const handleDispatchSubmit = (e) => {
    e.preventDefault();
    if (!dispatchEmail.trim()) return;
    setDispatchSent(true);
    setDispatchEmail('');
  };

  return (
    <div className="flex flex-col w-full bg-[#FAF9F6]">
      {/* 1. Hero Section */}
      <section className="relative w-full px-5 lg:px-12 pt-4 pb-14">
        <div className="relative w-full aspect-[4/5] sm:aspect-[16/10] lg:aspect-[21/9] overflow-hidden bg-[#EFEEEB] border border-[#E5E0D8]">
          <img
            src="https://images.unsplash.com/photo-1539533018447-63fcce2678e3?auto=format&fit=crop&w=1800&q=85"
            alt="Atelier Autumn Winter Edit"
            onError={handleImageError}
            className="w-full h-full object-cover object-center transition-transform duration-1000 ease-out hover:scale-[1.02]"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#1A1A1A]/70 via-[#1A1A1A]/20 to-transparent flex flex-col justify-end p-6 sm:p-10 lg:p-14">
            <div className="max-w-2xl text-white">
              <span className="font-caption tracking-[0.2em] uppercase text-[#E9E8E5] block mb-2">
                Volume 04 — Autumn / Winter
              </span>
              <h1 className="font-display-lg-mobile lg:font-display-lg mb-3 font-normal">
                The Autumn <span className="italic">Edit</span>
              </h1>
              <p className="font-body-md text-[#E9E8E5] max-w-lg mb-7 font-light">
                Modern silhouettes cut from heavy Italian virgin wool, structural
                tailoring, and Grade-A Mongolian cashmere.
              </p>
              <div className="flex items-center gap-8">
                <Link
                  to="/catalog"
                  className="inline-flex items-center gap-2 font-label-lg uppercase tracking-[0.16em] text-white border-b border-white pb-1 hover:opacity-75 transition-opacity"
                >
                  <span>Explore Collection</span>
                  <ArrowRight className="w-4 h-4" strokeWidth={1.35} />
                </Link>
                <a
                  href="#studio-manifesto"
                  className="inline-flex items-center font-label-lg uppercase tracking-[0.16em] text-[#E5E0D8] hover:text-white transition-colors"
                >
                  Read Manifesto
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Editorial Statement / Brand Narrative Ticker */}
      <section className="w-full px-5 lg:px-12 py-6 border-y border-[#E5E0D8] bg-[#FAF9F6]">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <span className="w-1.5 h-1.5 bg-[#1A1A1A]" />
            <span className="font-caption uppercase tracking-[0.2em] text-[#666666]">
              Editorial Directive
            </span>
          </div>
          <p className="font-headline-sm text-[#1A1A1A] text-center md:text-left">
            FORM. TEXTURE. RESTRAINT.{' '}
            <span className="font-body-md text-[#666666] font-light block sm:inline sm:ml-2">
              — Contemporary ready-to-wear crafted with architectural intention.
            </span>
          </p>
          <div className="hidden lg:flex items-center gap-3 text-[#666666] font-caption tracking-[0.18em] uppercase">
            <span>Milano</span>
            <span>•</span>
            <span>Kyoto</span>
            <span>•</span>
            <span>Mumbai</span>
          </div>
        </div>
      </section>

      {/* 3. Asymmetric 60/40 Editorial Category Showcase */}
      <section className="w-full px-5 lg:px-12 py-16">
        <div className="flex flex-col lg:flex-row items-stretch gap-8 lg:gap-12">
          {/* Dominant Column (60%) */}
          <div className="w-full lg:w-[60%] flex flex-col justify-between group">
            <Link
              to="/catalog?category=Outerwear"
              className="relative w-full aspect-[3/4] overflow-hidden bg-[#EFEEEB] border border-[#E5E0D8] mb-5 block"
            >
              <img
                src="https://images.unsplash.com/photo-1591047139829-d91aecb6caea?auto=format&fit=crop&w=1400&q=85"
                alt="Tailoring and Outerwear"
                onError={handleImageError}
                className="w-full h-full object-cover object-top transition-transform duration-700 ease-out group-hover:scale-105"
              />
              <span className="absolute top-5 left-5 bg-[#FAF9F6]/90 backdrop-blur-sm px-3 py-1 font-caption uppercase tracking-[0.18em] text-[#1A1A1A]">
                Look 01 — Series A
              </span>
            </Link>
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <span className="font-caption uppercase tracking-[0.18em] text-[#666666] block mb-1">
                  Couture Tailoring
                </span>
                <h3 className="font-headline-sm text-[#1A1A1A] uppercase tracking-tight">
                  Tailoring &amp; Outerwear
                </h3>
                <p className="font-body-md text-[#666666] mt-1 max-w-md">
                  Precision tailoring engineered for tactile longevity and fluid
                  motion across changing climates.
                </p>
              </div>
              <Link
                to="/catalog?category=Outerwear"
                className="inline-flex items-center gap-1.5 font-label-lg uppercase tracking-[0.14em] text-[#1A1A1A] border-b border-[#1A1A1A] pb-1 hover:opacity-60 transition-opacity whitespace-nowrap self-start sm:self-auto"
              >
                <span>Discover Outerwear</span>
                <ArrowUpRight className="w-4 h-4" strokeWidth={1.35} />
              </Link>
            </div>
          </div>

          {/* Stacked Refined Column (40%) */}
          <div className="w-full lg:w-[40%] flex flex-col justify-between gap-12">
            {/* Top Item */}
            <div className="group flex flex-col">
              <Link
                to="/catalog?department=Women"
                className="relative w-full aspect-[4/3] overflow-hidden bg-[#EFEEEB] border border-[#E5E0D8] mb-4 block"
              >
                <img
                  src="https://images.unsplash.com/photo-1576566588028-4147f3842f27?auto=format&fit=crop&w=1200&q=85"
                  alt="The Cashmere Essentials"
                  onError={handleImageError}
                  className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                />
                <span className="absolute bottom-3 right-3 bg-[#FAF9F6]/90 backdrop-blur-sm px-2.5 py-1 font-caption uppercase tracking-[0.16em] text-[#1A1A1A]">
                  100% Grade-A Cashmere
                </span>
              </Link>
              <div className="flex items-end justify-between gap-4">
                <div>
                  <span className="font-caption uppercase tracking-[0.18em] text-[#666666] block mb-1">
                    Materiality
                  </span>
                  <h4 className="font-headline-sm text-[#1A1A1A] uppercase tracking-tight">
                    Womenswear &amp; Knitwear
                  </h4>
                </div>
                <Link
                  to="/catalog?department=Women"
                  className="inline-flex items-center gap-1.5 font-label-lg uppercase tracking-[0.14em] text-[#1A1A1A] border-b border-[#1A1A1A] pb-1 hover:opacity-60 transition-opacity shrink-0"
                >
                  <span>Explore Women</span>
                  <ArrowRight className="w-4 h-4" strokeWidth={1.35} />
                </Link>
              </div>
            </div>

            <div className="w-full h-px bg-[#E5E0D8]" />

            {/* Bottom Item */}
            <div className="group flex flex-col">
              <Link
                to="/catalog?department=Men"
                className="relative w-full aspect-[4/3] overflow-hidden bg-[#EFEEEB] border border-[#E5E0D8] mb-4 block"
              >
                <img
                  src="https://images.unsplash.com/photo-1594938298603-c8148c4dae35?auto=format&fit=crop&w=1200&q=85"
                  alt="Architectural Menswear"
                  onError={handleImageError}
                  className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                />
                <span className="absolute top-3 right-3 bg-[#FAF9F6]/90 backdrop-blur-sm px-2.5 py-1 font-caption uppercase tracking-[0.16em] text-[#1A1A1A]">
                  Architectural Form
                </span>
              </Link>
              <div className="flex items-end justify-between gap-4">
                <div>
                  <span className="font-caption uppercase tracking-[0.18em] text-[#666666] block mb-1">
                    Tailored Silhouette
                  </span>
                  <h4 className="font-headline-sm text-[#1A1A1A] uppercase tracking-tight">
                    Menswear &amp; Foundations
                  </h4>
                </div>
                <Link
                  to="/catalog?department=Men"
                  className="inline-flex items-center gap-1.5 font-label-lg uppercase tracking-[0.14em] text-[#1A1A1A] border-b border-[#1A1A1A] pb-1 hover:opacity-60 transition-opacity shrink-0"
                >
                  <span>Explore Men</span>
                  <ArrowRight className="w-4 h-4" strokeWidth={1.35} />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4. Curated Essentials Grid */}
      <section className="w-full px-5 lg:px-12 py-14 border-t border-[#E5E0D8]">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <span className="font-caption uppercase tracking-[0.18em] text-[#666666] block mb-1">
              Immediate Wardrobe
            </span>
            <h2 className="font-headline-lg text-[#1A1A1A] uppercase tracking-tight">
              Curated Essentials
            </h2>
            <p className="font-body-md text-[#666666] mt-1">
              Autumn / Winter Permanent Selection
            </p>
          </div>
          <Link
            to="/catalog"
            className="inline-flex items-center gap-1.5 font-label-lg uppercase tracking-[0.16em] text-[#1A1A1A] border-b border-[#1A1A1A] pb-1 hover:opacity-60 transition-opacity self-start sm:self-auto"
          >
            <span>View All</span>
            <ArrowRight className="w-4 h-4" strokeWidth={1.35} />
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="animate-pulse">
                <div className="aspect-[3/4] bg-[#EFEEEB] border border-[#E5E0D8]" />
                <div className="h-4 bg-[#E9E8E5] mt-3 w-3/4" />
                <div className="h-3 bg-[#EFEEEB] mt-2 w-1/2" />
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {products.map((product) => (
              <ProductCard key={product._id} product={product} />
            ))}
          </div>
        )}
      </section>

      {/* 5. Inside the Studio: The Milan Workshop */}
      <section
        id="studio-manifesto"
        className="w-full px-5 lg:px-12 py-16 border-t border-[#E5E0D8]"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
          <div className="lg:col-span-7 space-y-4">
            <div className="relative aspect-[16/10] bg-[#EFEEEB] border border-[#E5E0D8] overflow-hidden">
              <img
                src="https://images.unsplash.com/photo-1558769132-cb1aea458c5e?auto=format&fit=crop&w=1400&q=85"
                alt="Inside the Atelier Studio"
                onError={handleImageError}
                className="w-full h-full object-cover"
              />
              <span className="absolute bottom-4 left-4 bg-[#FAF9F6]/90 px-3 py-1 font-caption uppercase tracking-[0.16em] text-[#1A1A1A]">
                Via San Maurizio — Milano
              </span>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="aspect-[4/3] bg-[#EFEEEB] border border-[#E5E0D8] overflow-hidden">
                <img
                  src="https://images.unsplash.com/photo-1490481651871-ab68de25d43d?auto=format&fit=crop&w=900&q=85"
                  alt="Garment craftsmanship"
                  onError={handleImageError}
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="aspect-[4/3] bg-[#EFEEEB] border border-[#E5E0D8] overflow-hidden">
                <img
                  src="https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=900&q=85"
                  alt="Atelier archive gallery"
                  onError={handleImageError}
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>

          <div className="lg:col-span-5">
            <span className="font-caption uppercase tracking-[0.2em] text-[#666666] block mb-3">
              Chapter III — Provenance &amp; Process
            </span>
            <h2 className="font-headline-lg text-[#1A1A1A] uppercase tracking-tight mb-6">
              Inside the Studio: The Milan Workshop
            </h2>
            <p className="font-body-md text-[#444748] leading-relaxed mb-4">
              Every silhouette begins as an architectural sketch before
              undergoing dozens of structural iterations in our Milanese atelier.
              By working directly with multi-generational family mills in Biella
              and Prato, we preserve heirloom weaving techniques while adhering
              to strict environmental certifications.
            </p>
            <p className="font-body-md text-[#444748] leading-relaxed mb-8">
              We reject the accelerated cadence of conventional fashion
              calendars. Each design is released only when proportion, seam
              placement, and tactile weight achieve quiet equilibrium.
            </p>
            <div className="flex items-center justify-between pt-6 border-t border-[#E5E0D8]">
              <Link
                to="/catalog?category=Knitwear"
                className="inline-flex items-center gap-2 font-label-lg uppercase tracking-[0.16em] text-[#1A1A1A] border-b border-[#1A1A1A] pb-1 hover:opacity-60 transition-opacity"
              >
                <span>Explore Knitwear Archive</span>
                <ArrowRight className="w-4 h-4" strokeWidth={1.35} />
              </Link>
              <span className="font-caption uppercase tracking-[0.16em] text-[#666666]">
                Edition 04
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* 6. Bespoke Client Dispatch */}
      <section className="w-full px-5 lg:px-12 py-20 bg-[#F4F3F1] border-t border-[#E5E0D8] text-center">
        <div className="max-w-xl mx-auto">
          <span className="font-caption uppercase tracking-[0.2em] text-[#666666] block mb-2">
            Atelier Private Registry
          </span>
          <h2 className="font-headline-lg text-[#1A1A1A] uppercase tracking-tight mb-3">
            Bespoke Client Dispatch
          </h2>
          <p className="font-body-md text-[#666666] mb-8">
            Receive private salon previews, seasonal collection notes, and
            archival release notifications before global presentation.
          </p>

          <form
            onSubmit={handleDispatchSubmit}
            className="flex items-center border-b border-[#1A1A1A] pb-2.5 max-w-md mx-auto"
          >
            <input
              type="email"
              value={dispatchEmail}
              onChange={(e) => setDispatchEmail(e.target.value)}
              placeholder="ENTER YOUR EMAIL"
              required
              className="flex-1 bg-transparent text-[11px] uppercase tracking-[0.16em] placeholder:text-[#8A857C] focus:outline-none"
            />
            <button
              type="submit"
              className="font-label-sm uppercase tracking-[0.18em] text-[#1A1A1A] hover:opacity-60 transition-opacity"
            >
              Subscribe
            </button>
          </form>

          {dispatchSent && (
            <p className="font-caption uppercase tracking-[0.16em] text-[#1A1A1A] mt-4">
              Your address has been entered into the private registry.
            </p>
          )}

          <div className="flex flex-wrap items-center justify-center gap-6 mt-8 font-caption uppercase tracking-[0.14em] text-[#666666]">
            <span className="inline-flex items-center gap-1.5">
              <Check className="w-3 h-3 text-[#1A1A1A]" strokeWidth={1.5} />
              Private Invitations
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Check className="w-3 h-3 text-[#1A1A1A]" strokeWidth={1.5} />
              No Promotional Cadence
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Check className="w-3 h-3 text-[#1A1A1A]" strokeWidth={1.5} />
              Unsubscribe Discretion
            </span>
          </div>
        </div>
      </section>
    </div>
  );
};

export default Home;
