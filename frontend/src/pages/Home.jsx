import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import api from '../utils/api';
import ProductCard from '../components/ProductCard';
import RecentlyViewed from '../components/RecentlyViewed';
import { handleImageError } from '../utils/format';

const HERO_SLIDES = [
  {
    id: 'signature-edit',
    eyebrow: 'VOLUME 01 — CURATED ARCHIVE',
    titlePrefix: 'The Signature',
    titleItalic: 'Edit',
    subtitle:
      'Timeless silhouettes cut from fine Italian virgin wool, crisp organic cotton, and architectural tailoring for every season.',
    primaryCta: { label: 'EXPLORE COLLECTION', to: '/catalog' },
    secondaryCta: { label: 'READ MANIFESTO', to: '/provenance/traceability' },
    image:
      'https://images.unsplash.com/photo-1539109136881-3be0616acf4b?auto=format&fit=crop&w=2000&q=85',
    alt: 'The Signature Edit — Atelier Curated Archive',
  },
  {
    id: 'architectural-tailoring',
    eyebrow: 'MENSWEAR — REFINED ESSENTIALS',
    titlePrefix: 'Architectural',
    titleItalic: 'Tailoring',
    subtitle:
      'Elevated everyday staples crafted for effortless poise—from structured overshirts to relaxed pleated trousers.',
    primaryCta: { label: 'EXPLORE MEN', to: '/catalog?department=Men' },
    secondaryCta: { label: 'NEW ARRIVALS', to: '/catalog?sort=newest' },
    image:
      'https://images.unsplash.com/photo-1617137968427-85924c800a22?auto=format&fit=crop&w=2000&q=85',
    alt: 'Architectural Tailoring — Menswear Refined Essentials',
  },
  {
    id: 'pure-materiality',
    eyebrow: 'WOMENSWEAR — FLUID FORMS',
    titlePrefix: 'Pure',
    titleItalic: 'Materiality',
    subtitle:
      'Understated drapery, Grade-A cashmere knitwear, and enduring pieces woven by heritage mills.',
    primaryCta: { label: 'EXPLORE WOMEN', to: '/catalog?department=Women' },
    secondaryCta: { label: 'HERITAGE MILLS', to: '/provenance/heritage-mills' },
    image:
      'https://images.unsplash.com/photo-1490481651871-ab68de25d43d?auto=format&fit=crop&w=2000&q=85',
    alt: 'Pure Materiality — Womenswear Fluid Forms',
  },
  {
    id: 'tactile-craftsmanship',
    eyebrow: 'ARTISANAL TEXTILES — BIELLA & PRATO',
    titlePrefix: 'Tactile',
    titleItalic: 'Craftsmanship',
    subtitle:
      'Natural breathable weaves, raw silk blends, and meticulous hand-finished seams built for longevity.',
    primaryCta: { label: 'DISCOVER NEW ARRIVALS', to: '/catalog?sort=newest' },
    secondaryCta: { label: 'TRACEABILITY', to: '/provenance/traceability' },
    image:
      'https://images.unsplash.com/photo-1558769132-cb1aea458c5e?auto=format&fit=crop&w=2000&q=85',
    alt: 'Tactile Craftsmanship — Biella & Prato Artisanal Textiles',
  },
  {
    id: 'quiet-permanence',
    eyebrow: 'CAPSULE WARDROBE — MONOCHROME STUDY',
    titlePrefix: 'Quiet',
    titleItalic: 'Permanence',
    subtitle:
      'Versatile neutral tones and clean geometric lines designed to transcend fleeting trends.',
    primaryCta: { label: 'SHOP FULL CATALOG', to: '/catalog' },
    secondaryCta: { label: 'OUR HERITAGE', to: '/provenance/heritage-mills' },
    image:
      'https://images.unsplash.com/photo-1445205170230-053b83016050?auto=format&fit=crop&w=2000&q=85',
    alt: 'Quiet Permanence — Capsule Wardrobe Monochrome Study',
  },
];

const Home = () => {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dispatchEmail, setDispatchEmail] = useState('');
  const [dispatchSent, setDispatchSent] = useState(false);
  const [activeSlide, setActiveSlide] = useState(0);
  const [isHeroPaused, setIsHeroPaused] = useState(false);

  useEffect(() => {
    if (isHeroPaused) return undefined;
    const timer = setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % HERO_SLIDES.length);
    }, 5000);
    return () => clearInterval(timer);
  }, [isHeroPaused]);

  const handlePrevSlide = () => {
    setActiveSlide((prev) => (prev - 1 + HERO_SLIDES.length) % HERO_SLIDES.length);
  };

  const handleNextSlide = () => {
    setActiveSlide((prev) => (prev + 1) % HERO_SLIDES.length);
  };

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

  const currentSlide = HERO_SLIDES[activeSlide];

  return (
    <div className="flex flex-col w-full bg-[#FAF9F6]">
      {/* 1. Hero Section — 5-Slide Editorial Slider */}
      <section className="relative w-full px-5 lg:px-12 pt-4 pb-14">
        <div
          onMouseEnter={() => setIsHeroPaused(true)}
          onMouseLeave={() => setIsHeroPaused(false)}
          className="relative w-full aspect-[4/5] sm:aspect-[16/10] lg:aspect-[21/9] overflow-hidden bg-[#EAE6DF] border border-[#E5E0D8] group"
        >
          {/* Slide Stack with Crossfade & Subtle Slow Zoom */}
          {HERO_SLIDES.map((slide, idx) => {
            const isActive = idx === activeSlide;
            return (
              <div
                key={slide.id}
                aria-hidden={!isActive}
                className={`absolute inset-0 transition-opacity duration-1000 ease-in-out ${
                  isActive ? 'opacity-100 z-10' : 'opacity-0 z-0 pointer-events-none'
                }`}
              >
                <img
                  src={slide.image}
                  alt={slide.alt}
                  onError={handleImageError}
                  className={`w-full h-full object-cover object-center bg-[#EAE6DF] transition-transform duration-[5000ms] ease-out ${
                    isActive ? 'scale-100' : 'scale-105'
                  }`}
                />
                <div className="absolute inset-0 bg-gradient-to-r from-black/70 via-black/40 to-black/20" />
              </div>
            );
          })}

          {/* Editorial Overlay Copy */}
          <div className="relative z-20 h-full flex flex-col justify-end p-6 sm:p-10 lg:p-14 pr-6 sm:pr-44">
            <div key={currentSlide.id} className="max-w-2xl text-white">
              <span className="font-caption tracking-[0.2em] uppercase text-[#E9E8E5] block mb-2">
                {currentSlide.eyebrow}
              </span>
              <h1 className="font-display-lg-mobile lg:font-display-lg mb-3 font-normal">
                {currentSlide.titlePrefix}{' '}
                <span className="italic">{currentSlide.titleItalic}</span>
              </h1>
              <p className="font-body-md text-[#E9E8E5] max-w-lg mb-7 font-light">
                {currentSlide.subtitle}
              </p>
              <div className="flex flex-wrap items-center gap-6 sm:gap-8">
                <Link
                  to={currentSlide.primaryCta.to}
                  className="inline-flex items-center gap-2 font-label-lg uppercase tracking-[0.16em] text-white border-b border-white pb-1 hover:opacity-75 transition-opacity"
                >
                  <span>{currentSlide.primaryCta.label}</span>
                  <ArrowRight className="w-4 h-4" strokeWidth={1.35} />
                </Link>
                <Link
                  to={currentSlide.secondaryCta.to}
                  className="inline-flex items-center font-label-lg uppercase tracking-[0.16em] text-[#E5E0D8] hover:text-white transition-colors"
                >
                  {currentSlide.secondaryCta.label}
                </Link>
              </div>
            </div>
          </div>

          {/* Subtle Hover Left / Right Navigation Arrows */}
          <button
            type="button"
            onClick={handlePrevSlide}
            aria-label="Previous slide"
            className="hidden sm:flex items-center justify-center absolute left-4 top-1/2 -translate-y-1/2 z-30 w-10 h-10 bg-black/35 hover:bg-black/60 text-white border border-white/25 backdrop-blur-sm opacity-0 group-hover:opacity-100 transition-opacity duration-300"
          >
            <ChevronLeft className="w-4 h-4" strokeWidth={1.35} />
          </button>
          <button
            type="button"
            onClick={handleNextSlide}
            aria-label="Next slide"
            className="hidden sm:flex items-center justify-center absolute right-4 top-1/2 -translate-y-1/2 z-30 w-10 h-10 bg-black/35 hover:bg-black/60 text-white border border-white/25 backdrop-blur-sm opacity-0 group-hover:opacity-100 transition-opacity duration-300"
          >
            <ChevronRight className="w-4 h-4" strokeWidth={1.35} />
          </button>

          {/* Bottom-Right Minimalist Counter & Clickable Progress Bars */}
          <div className="absolute bottom-6 right-6 sm:bottom-10 sm:right-10 lg:bottom-14 lg:right-14 z-30 flex flex-col items-end gap-2.5">
            <span className="font-caption uppercase tracking-[0.2em] text-white/90 tabular-nums">
              {String(activeSlide + 1).padStart(2, '0')} /{' '}
              {String(HERO_SLIDES.length).padStart(2, '0')}
            </span>
            <div className="flex items-center gap-2" role="tablist" aria-label="Hero slides">
              {HERO_SLIDES.map((slide, idx) => {
                const isActive = idx === activeSlide;
                return (
                  <button
                    key={slide.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    aria-label={`Go to slide ${idx + 1}: ${slide.titlePrefix} ${slide.titleItalic}`}
                    onClick={() => setActiveSlide(idx)}
                    className={`h-[2px] transition-all duration-500 ${
                      isActive
                        ? 'w-8 bg-white'
                        : 'w-4 bg-white/40 hover:bg-white/75'
                    }`}
                  />
                );
              })}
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
              className="relative w-full aspect-[3/4] overflow-hidden bg-[#EAE6DF] border border-[#E5E0D8] mb-5 block"
            >
              <img
                src="https://images.unsplash.com/photo-1539533018447-63fcce2678e3?auto=format&fit=crop&w=1400&q=85"
                alt="Tailoring and Outerwear"
                onError={handleImageError}
                className="w-full h-full object-cover object-center bg-[#EAE6DF] transition-transform duration-700 ease-out group-hover:scale-[1.03]"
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
                className="relative w-full aspect-[4/3] overflow-hidden bg-[#EAE6DF] border border-[#E5E0D8] mb-4 block"
              >
                <img
                  src="https://images.unsplash.com/photo-1574201635302-388dd92a4c3f?auto=format&fit=crop&w=1200&q=85"
                  alt="The Cashmere Essentials"
                  onError={handleImageError}
                  className="w-full h-full object-cover object-center bg-[#EAE6DF] transition-transform duration-700 ease-out group-hover:scale-[1.03]"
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
                className="relative w-full aspect-[4/3] overflow-hidden bg-[#EAE6DF] border border-[#E5E0D8] mb-4 block"
              >
                <img
                  src="https://images.unsplash.com/photo-1552374196-1ab2a1c593e8?auto=format&fit=crop&w=1200&q=85"
                  alt="Architectural Menswear"
                  onError={handleImageError}
                  className="w-full h-full object-cover object-center bg-[#EAE6DF] transition-transform duration-700 ease-out group-hover:scale-[1.03]"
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

      {/* Recently Viewed */}
      <RecentlyViewed />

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
