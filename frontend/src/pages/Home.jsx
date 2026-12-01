import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Check,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  ShieldCheck,
  Truck,
} from 'lucide-react';
import api from '../utils/api';
import CatalogCard from '../components/CatalogCard';
import RecentlyViewed from '../components/RecentlyViewed';
import { formatINR, handleImageError, PLACEHOLDER_IMAGE_URL } from '../utils/format';

const DEFAULT_HERO_SLIDES = [
  {
    _id: 'default-tshirts',
    eyebrow: 'EXPLORE',
    title: 'T-SHIRTS',
    subtitle: 'OVERSIZED | RELAXED | FITTED',
    imageUrl:
      'https://images.unsplash.com/photo-1539109136881-3be0616acf4b?auto=format&fit=crop&w=2000&q=85',
    linkUrl: '/catalog?category=Shirts',
  },
  {
    _id: 'default-shirts',
    eyebrow: 'EXPLORE',
    title: 'SHIRTS',
    subtitle: 'LINEN | STRUCTURED | TAILORED',
    imageUrl:
      'https://images.unsplash.com/photo-1617137968427-85924c800a22?auto=format&fit=crop&w=2000&q=85',
    linkUrl: '/catalog?gender=Men&category=Shirts',
  },
  {
    _id: 'default-bottoms',
    eyebrow: 'EXPLORE',
    title: 'BOTTOMS',
    subtitle: 'PLEATED | WIDE-LEG | VIRGIN WOOL',
    imageUrl:
      'https://images.unsplash.com/photo-1490481651871-ab68de25d43d?auto=format&fit=crop&w=2000&q=85',
    linkUrl: '/catalog?category=Trousers',
  },
  {
    _id: 'default-accessories',
    eyebrow: 'EXPLORE',
    title: 'ACCESSORIES',
    subtitle: 'CALFSKIN | CASHMERE SCARVES | SILK',
    imageUrl:
      'https://images.unsplash.com/photo-1558769132-cb1aea458c5e?auto=format&fit=crop&w=2000&q=85',
    linkUrl: '/catalog?category=Accessories',
  },
  {
    _id: 'default-sneakers',
    eyebrow: 'EXPLORE',
    title: 'SNEAKERS',
    subtitle: 'ARCHITECTURAL | MINIMAL | EVERY SEASON',
    imageUrl:
      'https://images.unsplash.com/photo-1445205170230-053b83016050?auto=format&fit=crop&w=2000&q=85',
    linkUrl: '/catalog',
  },
];

const NEW_IN_SPOTLIGHTS = [
  {
    id: 'spotlight-popular-demand',
    eyebrow: 'CURATED EDIT',
    title: 'BACK ON POPULAR DEMAND',
    subtitle: 'RESTORED SIGNATURE PIECES IN LIMITED QUANTITIES',
    imageUrl:
      'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=1800&q=85',
    linkUrl: '/catalog?sort=newest',
  },
  {
    id: 'spotlight-linen-archive',
    eyebrow: 'SEASONAL DROP',
    title: 'THE LINEN ARCHIVE',
    subtitle: 'BREATHABLE BELGIAN FLAX TAILORING FOR WARM TRANSITIONS',
    imageUrl:
      'https://images.unsplash.com/photo-1596755094514-f87e34085b2c?auto=format&fit=crop&w=1800&q=85',
    linkUrl: '/catalog?category=Shirts',
  },
  {
    id: 'spotlight-virgin-wool',
    eyebrow: 'ITALIAN MILL EDITION',
    title: 'BIELLA VIRGIN WOOL',
    subtitle: 'ARCHITECTURAL OVERCOATS & PLEATED TROUSERS',
    imageUrl:
      'https://images.unsplash.com/photo-1539533018447-63fcce2678e3?auto=format&fit=crop&w=1800&q=85',
    linkUrl: '/catalog?category=Outerwear',
  },
];

const GROUP_HEADINGS = {
  Topwear: 'TOPWEAR',
  'Bottomwear & Outerwear': 'OUTERWEAR & BOTTOMS',
  Accessories: 'ACCESSORIES',
};

const GROUP_ORDER = ['Topwear', 'Bottomwear & Outerwear', 'Accessories'];

const HERO_CACHE_KEY = 'atelier_hero_slides';

const readCachedHeroSlides = () => {
  try {
    const raw = localStorage.getItem(HERO_CACHE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : [];
  } catch {
    return [];
  }
};

const Home = () => {
  const navigate = useNavigate();
  const [allProducts, setAllProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dispatchEmail, setDispatchEmail] = useState('');
  const [dispatchSent, setDispatchSent] = useState(false);
  const [heroSlides, setHeroSlides] = useState(() => readCachedHeroSlides());
  const [isHeroLoading, setIsHeroLoading] = useState(
    () => readCachedHeroSlides().length === 0
  );
  const [loadedHeroImages, setLoadedHeroImages] = useState({});
  const [activeSlide, setActiveSlide] = useState(0);
  const [isHeroPaused, setIsHeroPaused] = useState(false);
  const [activeSpotlight, setActiveSpotlight] = useState(0);
  const [isSpotlightPaused, setIsSpotlightPaused] = useState(false);
  const [isSpotlightInstant, setIsSpotlightInstant] = useState(false);
  const [isDesktopSpotlight, setIsDesktopSpotlight] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 768 : true
  );
  const [newArrivalPage, setNewArrivalPage] = useState(0);
  const [categoryDeptFilter, setCategoryDeptFilter] = useState('ALL');
  const [activePill, setActivePill] = useState('Trending');
  const touchStartXRef = useRef(null);
  const spotlightTouchStartXRef = useRef(null);

  useEffect(() => {
    let mounted = true;
    const fetchHeroSlides = async () => {
      try {
        const { data } = await api.get('/hero-slides');
        if (!mounted) return;
        const list = data?.slides || [];
        if (list.length > 0) {
          setHeroSlides(list);
          setActiveSlide(0);
          try {
            localStorage.setItem(HERO_CACHE_KEY, JSON.stringify(list));
          } catch {
            // Ignore storage quota errors
          }
        } else {
          setHeroSlides((prev) =>
            prev.length > 0 ? prev : DEFAULT_HERO_SLIDES
          );
        }
      } catch (err) {
        console.error('Failed to load hero slides:', err);
        if (mounted) {
          setHeroSlides((prev) =>
            prev.length > 0 ? prev : DEFAULT_HERO_SLIDES
          );
        }
      } finally {
        if (mounted) {
          setIsHeroLoading(false);
        }
      }
    };
    fetchHeroSlides();
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (isHeroPaused || heroSlides.length <= 1) return undefined;
    const timer = setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % heroSlides.length);
    }, 5000);
    return () => clearInterval(timer);
  }, [isHeroPaused, heroSlides.length]);

  const handlePrevSlide = (e) => {
    if (e) e.stopPropagation();
    setActiveSlide((prev) => (prev - 1 + heroSlides.length) % heroSlides.length);
  };

  const handleNextSlide = (e) => {
    if (e) e.stopPropagation();
    setActiveSlide((prev) => (prev + 1) % heroSlides.length);
  };

  const handleTouchStart = (e) => {
    setIsHeroPaused(true);
    touchStartXRef.current = e.touches?.[0]?.clientX ?? null;
  };

  const handleTouchEnd = (e) => {
    const startX = touchStartXRef.current;
    const endX = e.changedTouches?.[0]?.clientX ?? null;
    if (startX !== null && endX !== null) {
      const diff = startX - endX;
      if (Math.abs(diff) > 40 && heroSlides.length > 1) {
        if (diff > 0) {
          setActiveSlide((prev) => (prev + 1) % heroSlides.length);
        } else {
          setActiveSlide(
            (prev) => (prev - 1 + heroSlides.length) % heroSlides.length
          );
        }
      }
    }
    touchStartXRef.current = null;
    setIsHeroPaused(false);
  };

  useEffect(() => {
    const fetchCatalogData = async () => {
      try {
        const [productsRes, categoriesRes] = await Promise.all([
          api.get('/products'),
          api.get('/categories'),
        ]);
        const productList = productsRes.data?.products || [];
        const categoryList = categoriesRes.data?.categories || [];
        setAllProducts(productList);
        setCategories(categoryList);
      } catch (err) {
        console.error('Failed to load storefront catalog data:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchCatalogData();
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;
    const mq = window.matchMedia('(min-width: 768px)');
    const syncViewport = (e) => setIsDesktopSpotlight(e.matches);
    setIsDesktopSpotlight(mq.matches);
    mq.addEventListener('change', syncViewport);
    return () => mq.removeEventListener('change', syncViewport);
  }, []);

  // Derived Section B: Smart Auto-New + Admin Override Spotlight (isNewInSpotlight === true, newest first)
  const spotlightSlides = useMemo(() => {
    if (!allProducts || allProducts.length === 0) {
      return NEW_IN_SPOTLIGHTS;
    }

    const chosen = [...allProducts]
      .filter((p) => p.isNewInSpotlight === true)
      .sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));

    return chosen.map((prod, idx) => {
      const primaryImg =
        prod.colorVariants?.[0]?.images?.[0] ||
        (typeof prod.images?.[0] === 'string'
          ? prod.images[0]
          : prod.images?.[0]?.url) ||
        prod.image ||
        NEW_IN_SPOTLIGHTS[idx % NEW_IN_SPOTLIGHTS.length]?.imageUrl ||
        PLACEHOLDER_IMAGE_URL;

      const rawFabric = String(prod.compositionAndCare || '')
        .split(/[.(;]/)[0]
        .trim();
      const descriptor =
        rawFabric && rawFabric.length <= 36
          ? rawFabric
          : [prod.department, prod.category].filter(Boolean).join(' • ') ||
            'NEW SEASON';

      return {
        id: prod._id || `spotlight-${idx}`,
        eyebrow: 'SEASONAL DROP',
        title: String(prod.title || 'ATELIER EDITION').toUpperCase(),
        subtitle: `${descriptor.toUpperCase()} • ${formatINR(prod.price)}`,
        imageUrl: primaryImg,
        linkUrl: prod.slug ? `/product/${prod.slug}` : `/product/${prod._id}`,
      };
    });
  }, [allProducts]);

  const canScrollSpotlight = isDesktopSpotlight
    ? spotlightSlides.length > 3
    : spotlightSlides.length > 1;

  const spotlightTrackItems = useMemo(() => {
    if (!canScrollSpotlight) return spotlightSlides;
    return [...spotlightSlides, ...spotlightSlides.slice(0, 3)];
  }, [spotlightSlides, canScrollSpotlight]);

  const handleSpotlightNext = () => {
    if (!canScrollSpotlight) return;
    setActiveSpotlight((prev) =>
      prev >= spotlightSlides.length ? spotlightSlides.length : prev + 1
    );
  };

  const handleSpotlightPrev = () => {
    if (!canScrollSpotlight) return;
    if (activeSpotlight === 0) {
      setIsSpotlightInstant(true);
      setActiveSpotlight(spotlightSlides.length);
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          setIsSpotlightInstant(false);
          setActiveSpotlight(spotlightSlides.length - 1);
        });
      });
      return;
    }
    setActiveSpotlight((prev) => Math.max(0, prev - 1));
  };

  const handleSpotlightTransitionEnd = () => {
    if (activeSpotlight >= spotlightSlides.length && canScrollSpotlight) {
      setIsSpotlightInstant(true);
      setActiveSpotlight(0);
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          setIsSpotlightInstant(false);
        });
      });
    }
  };

  // Auto-advance NEW IN spotlight smoothly right-to-left every 3.5 seconds
  useEffect(() => {
    if (!canScrollSpotlight || isSpotlightPaused) return undefined;
    const timer = setInterval(() => {
      setActiveSpotlight((prev) =>
        prev >= spotlightSlides.length ? spotlightSlides.length : prev + 1
      );
    }, 3500);
    return () => clearInterval(timer);
  }, [canScrollSpotlight, isSpotlightPaused, spotlightSlides.length]);

  useEffect(() => {
    if (!canScrollSpotlight && activeSpotlight !== 0) {
      setActiveSpotlight(0);
    }
  }, [canScrollSpotlight, activeSpotlight]);

  // Derived Section C: New Arrivals sorted newest-first, paginated in groups of 4
  const newArrivalsList = useMemo(() => {
    return [...allProducts]
      .sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0))
      .slice(0, 12);
  }, [allProducts]);

  const newArrivalPages = Math.max(1, Math.ceil(newArrivalsList.length / 4));
  const visibleNewArrivals = useMemo(() => {
    const safePage = Math.min(newArrivalPage, newArrivalPages - 1);
    return newArrivalsList.slice(safePage * 4, safePage * 4 + 4);
  }, [newArrivalsList, newArrivalPage, newArrivalPages]);

  // Derived Section D: Grouped Category Tiles (TOPWEAR, OUTERWEAR & BOTTOMS, ACCESSORIES)
  const groupedCategorySections = useMemo(() => {
    const filtered =
      categoryDeptFilter === 'ALL'
        ? categories
        : categories.filter((c) => c.parentDepartment === categoryDeptFilter);

    const bucketMap = new Map();
    const seenKeys = new Set();

    [...filtered]
      .sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0))
      .forEach((cat) => {
        const groupName = cat.group || 'Topwear';
        const dedupeKey =
          categoryDeptFilter === 'ALL'
            ? `${groupName}::${String(cat.name || '').toLowerCase()}`
            : `${groupName}::${cat.parentDepartment}::${String(cat.name || '').toLowerCase()}`;
        if (seenKeys.has(dedupeKey)) return;
        seenKeys.add(dedupeKey);

        const sharedAcrossDepts =
          categories.filter(
            (other) =>
              String(other.name || '').toLowerCase() ===
              String(cat.name || '').toLowerCase()
          ).length > 1;

        const targetUrl =
          categoryDeptFilter === 'ALL' && sharedAcrossDepts
            ? `/catalog?category=${encodeURIComponent(cat.name)}`
            : `/catalog?gender=${encodeURIComponent(
                cat.parentDepartment
              )}&category=${encodeURIComponent(cat.name)}`;

        if (!bucketMap.has(groupName)) bucketMap.set(groupName, []);
        bucketMap.get(groupName).push({ ...cat, targetUrl });
      });

    const orderedGroups = [...GROUP_ORDER];
    for (const grp of bucketMap.keys()) {
      if (!orderedGroups.includes(grp)) orderedGroups.push(grp);
    }

    return orderedGroups
      .filter((grp) => (bucketMap.get(grp) || []).length > 0)
      .map((grp) => ({
        groupKey: grp,
        heading: GROUP_HEADINGS[grp] || grp.toUpperCase(),
        items: bucketMap.get(grp),
        allUrl:
          categoryDeptFilter === 'ALL'
            ? `/catalog?category=${encodeURIComponent(bucketMap.get(grp)[0]?.name || '')}`
            : `/catalog?gender=${encodeURIComponent(categoryDeptFilter)}`,
      }));
  }, [categories, categoryDeptFilter]);

  // Derived Section E: Interactive Pills & Product Grid
  const filterPills = useMemo(() => {
    const names = [];
    const seen = new Set();
    [...categories]
      .sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0))
      .forEach((c) => {
        const label = String(c.name || '').trim();
        if (label && !seen.has(label.toLowerCase())) {
          seen.add(label.toLowerCase());
          names.push(label);
        }
      });
    return ['Trending', ...names];
  }, [categories]);

  const pillProducts = useMemo(() => {
    if (activePill === 'Trending') {
      const featured = allProducts.filter((p) => p.isFeatured);
      return (featured.length >= 4 ? featured : allProducts).slice(0, 8);
    }
    return allProducts
      .filter(
        (p) =>
          String(p.category || '').toLowerCase() === activePill.toLowerCase()
      )
      .slice(0, 8);
  }, [allProducts, activePill]);

  const handleDispatchSubmit = (e) => {
    e.preventDefault();
    if (!dispatchEmail.trim()) return;
    setDispatchSent(true);
    setDispatchEmail('');
  };

  const currentSlide = heroSlides[activeSlide] || heroSlides[0];

  const handleSlideNavigate = () => {
    if (currentSlide?.linkUrl) {
      navigate(currentSlide.linkUrl);
    }
  };

  const renderHeroDots = () => (
    <div
      className="flex items-center gap-2.5"
      role="tablist"
      aria-label="Hero slides"
    >
      {heroSlides.map((slide, idx) => {
        const isDotActive = idx === activeSlide;
        return (
          <button
            key={slide._id || idx}
            type="button"
            role="tab"
            aria-selected={isDotActive}
            aria-label={`Go to slide ${idx + 1}: ${slide.title}`}
            onClick={(e) => {
              e.stopPropagation();
              setActiveSlide(idx);
            }}
            className={`h-2 rounded-full transition-all duration-300 ${
              isDotActive ? 'w-7 bg-white' : 'w-2 bg-white/45 hover:bg-white/80'
            }`}
          />
        );
      })}
    </div>
  );

  return (
    <div className="flex flex-col w-full bg-[#FAF9F6]">
      {/* 1. Hero Section — Full-Bleed Wide Landscape Editorial Banner Slider */}
      <section className="relative w-full px-5 lg:px-12 pt-4 pb-14">
        {isHeroLoading && heroSlides.length === 0 ? (
          <div
            aria-label="Loading editorial highlights"
            className="w-full aspect-[16/9] md:aspect-[21/9] max-h-[76vh] bg-[#EAE5DD] border border-[#E5E0D8] animate-pulse"
          />
        ) : (
        <div
          role="button"
          tabIndex={0}
          aria-label={`Explore ${currentSlide?.title || 'Collection'}`}
          onClick={handleSlideNavigate}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              handleSlideNavigate();
            }
          }}
          onMouseEnter={() => setIsHeroPaused(true)}
          onMouseLeave={() => setIsHeroPaused(false)}
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
          className="w-full aspect-[16/9] md:aspect-[21/9] max-h-[76vh] relative overflow-hidden bg-[#EAE5DD] border border-[#E5E0D8] group cursor-pointer"
        >
          {heroSlides.map((slide, idx) => {
            const isActive = idx === activeSlide;
            const slideKey = slide._id || slide.imageUrl || String(idx);
            const imgKey = slide.imageUrl || slideKey;
            const isImgLoaded = Boolean(loadedHeroImages[imgKey]);
            return (
              <div
                key={slideKey}
                aria-hidden={!isActive}
                className={`absolute inset-0 transition-opacity duration-1000 ease-in-out ${
                  isActive ? 'opacity-100 z-10' : 'opacity-0 z-0 pointer-events-none'
                }`}
              >
                <img
                  src={slide.imageUrl}
                  alt={slide.title || 'Atelier Editorial'}
                  onLoad={() =>
                    setLoadedHeroImages((prev) =>
                      prev[imgKey] ? prev : { ...prev, [imgKey]: true }
                    )
                  }
                  onError={(e) => {
                    handleImageError(e);
                    setLoadedHeroImages((prev) =>
                      prev[imgKey] ? prev : { ...prev, [imgKey]: true }
                    );
                  }}
                  className={`w-full h-full object-cover object-center bg-[#EAE5DD] transition-opacity duration-500 ${
                    isImgLoaded ? 'opacity-100' : 'opacity-0'
                  }`}
                />
                <div className="absolute inset-0 bg-gradient-to-r from-black/60 via-black/25 to-transparent" />
                <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-black/45 to-transparent pointer-events-none" />
              </div>
            );
          })}

          {/* Editorial Overlay Copy */}
          <div className="relative z-20 h-full flex flex-col justify-between p-5 sm:p-10 lg:p-14">
            <div className="max-w-2xl text-white pt-1 sm:pt-3">
              <span className="font-caption tracking-[0.26em] uppercase text-[#E9E8E5] block mb-1.5 sm:mb-2">
                {currentSlide?.eyebrow || 'EXPLORE'}
              </span>
              <h1 className="font-display-lg-mobile lg:font-display-lg font-normal uppercase tracking-tight">
                {currentSlide?.title}
              </h1>
              <div className="mt-3 sm:mt-4">
                <Link
                  to={currentSlide?.linkUrl || '/catalog'}
                  onClick={(e) => e.stopPropagation()}
                  className="inline-flex items-center gap-2 font-label-sm uppercase tracking-[0.18em] text-white border-b border-white pb-1 hover:opacity-75 transition-opacity"
                >
                  <span>Shop Selection</span>
                  <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.35} />
                </Link>
              </div>
            </div>

            <div className="flex flex-col items-center text-center gap-2.5 sm:gap-3 pb-1">
              {currentSlide?.subtitle && (
                <p className="font-label-sm uppercase tracking-[0.22em] text-[#FAF9F6]">
                  {currentSlide.subtitle}
                </p>
              )}
              {renderHeroDots()}
            </div>
          </div>

          {/* Subtle Left / Right Navigation Arrows */}
          {heroSlides.length > 1 && (
            <>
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
            </>
          )}

          {/* Bottom-Right Slide Counter */}
          <span className="hidden sm:block absolute bottom-6 right-6 sm:bottom-10 sm:right-10 lg:bottom-14 lg:right-14 z-30 font-caption uppercase tracking-[0.2em] text-white/85 tabular-nums pointer-events-none">
            {String(activeSlide + 1).padStart(2, '0')} /{' '}
            {String(heroSlides.length).padStart(2, '0')}
          </span>
        </div>
        )}
      </section>

      {/* Section A: Minimalist Brand Trust Strip */}
      <section className="w-full px-5 lg:px-12 py-5 border-y border-[#E5E0D8] bg-[#FAF9F6]">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-6">
          <div className="flex items-center justify-center sm:justify-start gap-3">
            <RefreshCw className="w-4 h-4 text-[#1A1A1A] shrink-0" strokeWidth={1.35} />
            <span className="font-caption uppercase tracking-[0.18em] text-[#1A1A1A]">
              7-DAY EXCHANGE &amp; REFUND
            </span>
          </div>
          <div className="flex items-center justify-center gap-3 sm:border-x sm:border-[#E5E0D8] sm:px-4">
            <Truck className="w-4 h-4 text-[#1A1A1A] shrink-0" strokeWidth={1.35} />
            <span className="font-caption uppercase tracking-[0.18em] text-[#1A1A1A]">
              COMPLIMENTARY EXPRESS DELIVERY
            </span>
          </div>
          <div className="flex items-center justify-center sm:justify-end gap-3">
            <ShieldCheck className="w-4 h-4 text-[#1A1A1A] shrink-0" strokeWidth={1.35} />
            <span className="font-caption uppercase tracking-[0.18em] text-[#1A1A1A]">
              ARCHIVAL QUALITY GUARANTEE
            </span>
          </div>
        </div>
      </section>

      {/* Section B: NEW IN — 3-Card Curated Lookbook Auto-Scroll Carousel */}
      {(loading || spotlightSlides.length > 0) && (
      <section className="w-full px-5 lg:px-12 py-12 sm:py-16">
        <div className="text-center mb-8">
          <span className="font-caption uppercase tracking-[0.22em] text-[#666666] block mb-1.5">
            Seasonal Highlights
          </span>
          <h2 className="font-headline-lg text-[#1A1A1A] uppercase tracking-[0.06em]">
            NEW IN
          </h2>
        </div>

        {loading && allProducts.length === 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                aria-label="Loading seasonal highlights"
                className={`aspect-[3/4] w-full bg-[#EAE5DD] border border-[#E5E0D8] animate-pulse ${
                  n > 1 ? 'hidden md:block' : ''
                }`}
              />
            ))}
          </div>
        ) : (
          <div
            onMouseEnter={() => setIsSpotlightPaused(true)}
            onMouseLeave={() => setIsSpotlightPaused(false)}
            onTouchStart={(e) => {
              setIsSpotlightPaused(true);
              spotlightTouchStartXRef.current = e.touches[0].clientX;
            }}
            onTouchEnd={(e) => {
              setIsSpotlightPaused(false);
              if (spotlightTouchStartXRef.current === null) return;
              const diff =
                e.changedTouches[0].clientX - spotlightTouchStartXRef.current;
              spotlightTouchStartXRef.current = null;
              if (Math.abs(diff) < 40 || !canScrollSpotlight) return;
              if (diff < 0) {
                handleSpotlightNext();
              } else {
                handleSpotlightPrev();
              }
            }}
            className="relative group"
          >
            {/* Overflow Container */}
            <div className="overflow-hidden w-full">
              <div
                onTransitionEnd={handleSpotlightTransitionEnd}
                style={{
                  transform: isDesktopSpotlight
                    ? `translateX(calc(-${activeSpotlight} * ((100% + 24px) / 3)))`
                    : `translateX(calc(-${activeSpotlight} * (100% + 16px)))`,
                }}
                className={`flex gap-4 md:gap-6 ${
                  isSpotlightInstant
                    ? 'transition-none'
                    : 'transition-transform duration-700 ease-in-out'
                }`}
              >
                {spotlightTrackItems.map((item, idx) => (
                  <Link
                    key={`${item.id}-${idx}`}
                    to={item.linkUrl || '/catalog'}
                    className="w-full md:w-[calc(33.333%-16px)] shrink-0 group/card relative aspect-[3/4] overflow-hidden bg-[#F3EFEA] border border-[#E5E0D8] block"
                  >
                    <img
                      src={item.imageUrl}
                      alt={item.title}
                      onError={handleImageError}
                      className="w-full h-full object-cover object-top bg-[#F3EFEA] transition-transform duration-700 ease-out group-hover/card:scale-105"
                    />
                    <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/80 via-black/35 to-transparent pointer-events-none" />
                    <div className="absolute inset-x-0 bottom-0 z-10 p-6 flex flex-col justify-end text-left pointer-events-none">
                      <span className="font-caption uppercase tracking-[0.22em] text-white/85 mb-1.5">
                        {item.eyebrow}
                      </span>
                      <h3 className="font-serif text-xl lg:text-2xl text-white uppercase tracking-[0.04em] leading-snug">
                        {item.title}
                      </h3>
                      <p className="font-caption uppercase tracking-[0.16em] text-white/85 mt-2">
                        {item.subtitle}
                      </p>
                    </div>
                  </Link>
                ))}
              </div>
            </div>

            {/* Subtle Manual Left / Right Navigation Arrows */}
            {canScrollSpotlight && (
              <>
                <button
                  type="button"
                  aria-label="Previous NEW IN look"
                  onClick={handleSpotlightPrev}
                  className="flex items-center justify-center absolute left-3 top-1/2 -translate-y-1/2 z-20 w-9 h-9 bg-[#FAF9F6]/90 hover:bg-[#1A1A1A] text-[#1A1A1A] hover:text-[#FAF9F6] border border-[#E5E0D8] transition-all duration-200 md:opacity-0 md:group-hover:opacity-100"
                >
                  <ChevronLeft className="w-4 h-4" strokeWidth={1.35} />
                </button>
                <button
                  type="button"
                  aria-label="Next NEW IN look"
                  onClick={handleSpotlightNext}
                  className="flex items-center justify-center absolute right-3 top-1/2 -translate-y-1/2 z-20 w-9 h-9 bg-[#FAF9F6]/90 hover:bg-[#1A1A1A] text-[#1A1A1A] hover:text-[#FAF9F6] border border-[#E5E0D8] transition-all duration-200 md:opacity-0 md:group-hover:opacity-100"
                >
                  <ChevronRight className="w-4 h-4" strokeWidth={1.35} />
                </button>
              </>
            )}

            {/* Pagination Dots */}
            {canScrollSpotlight && (
              <div className="flex items-center justify-center gap-2.5 mt-6">
                {spotlightSlides.map((item, idx) => {
                  const activeDotIdx = activeSpotlight % spotlightSlides.length;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      aria-label={`View ${item.title}`}
                      onClick={() => {
                        setIsSpotlightInstant(false);
                        setActiveSpotlight(idx);
                      }}
                      className={`h-2 rounded-full transition-all duration-300 ${
                        idx === activeDotIdx
                          ? 'w-7 bg-[#1A1A1A]'
                          : 'w-2 bg-[#D3CEC5] hover:bg-[#666666]'
                      }`}
                    />
                  );
                })}
              </div>
            )}
          </div>
        )}
      </section>
      )}

      {/* Section C: NEW ARRIVALS Product Carousel */}
      <section className="w-full px-5 lg:px-12 py-12 sm:py-14 border-t border-[#E5E0D8]">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <span className="font-caption uppercase tracking-[0.2em] text-[#666666] block mb-1">
              Latest Releases
            </span>
            <h2 className="font-headline-lg text-[#1A1A1A] uppercase tracking-tight">
              NEW ARRIVALS
            </h2>
          </div>

          <div className="flex items-center gap-4">
            {newArrivalPages > 1 && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  aria-label="Previous new arrivals"
                  onClick={() =>
                    setNewArrivalPage(
                      (prev) => (prev - 1 + newArrivalPages) % newArrivalPages
                    )
                  }
                  className="w-8 h-8 border border-[#E5E0D8] bg-[#FFFFFF] text-[#1A1A1A] hover:border-[#1A1A1A] flex items-center justify-center transition-colors"
                >
                  <ChevronLeft className="w-4 h-4" strokeWidth={1.35} />
                </button>
                <button
                  type="button"
                  aria-label="Next new arrivals"
                  onClick={() =>
                    setNewArrivalPage((prev) => (prev + 1) % newArrivalPages)
                  }
                  className="w-8 h-8 border border-[#E5E0D8] bg-[#FFFFFF] text-[#1A1A1A] hover:border-[#1A1A1A] flex items-center justify-center transition-colors"
                >
                  <ChevronRight className="w-4 h-4" strokeWidth={1.35} />
                </button>
              </div>
            )}
            <Link
              to="/catalog?sort=newest"
              className="inline-flex items-center gap-1.5 font-label-lg uppercase tracking-[0.16em] text-[#1A1A1A] border-b border-[#1A1A1A] pb-1 hover:opacity-60 transition-opacity"
            >
              <span>Shop All</span>
              <ArrowRight className="w-4 h-4" strokeWidth={1.35} />
            </Link>
          </div>
        </div>

        {loading ? (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5 lg:gap-6">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="animate-pulse">
                <div className="aspect-[3/4] bg-[#EFEEEB] border border-[#E5E0D8]" />
                <div className="h-4 bg-[#E9E8E5] mt-3 w-3/4" />
                <div className="h-3 bg-[#EFEEEB] mt-2 w-1/2" />
              </div>
            ))}
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5 lg:gap-6">
              {visibleNewArrivals.map((product) => (
                <CatalogCard key={product._id} product={product} />
              ))}
            </div>

            {newArrivalPages > 1 && (
              <div className="flex items-center justify-center gap-2 mt-7">
                {Array.from({ length: newArrivalPages }).map((_, idx) => (
                  <button
                    key={idx}
                    type="button"
                    aria-label={`New arrivals page ${idx + 1}`}
                    onClick={() => setNewArrivalPage(idx)}
                    className={`h-1.5 rounded-full transition-all duration-300 ${
                      idx === newArrivalPage
                        ? 'w-6 bg-[#1A1A1A]'
                        : 'w-2 bg-[#D3CEC5] hover:bg-[#666666]'
                    }`}
                  />
                ))}
              </div>
            )}
          </>
        )}
      </section>

      {/* Section D: Visual Category Tile Grids (TOPWEAR, OUTERWEAR & BOTTOMS, ACCESSORIES) */}
      {groupedCategorySections.length > 0 && (
        <section className="w-full px-5 lg:px-12 py-12 sm:py-14 border-t border-[#E5E0D8] space-y-12">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <span className="font-caption uppercase tracking-[0.2em] text-[#666666] block mb-1">
                Wardrobe Architecture
              </span>
              <h2 className="font-headline-lg text-[#1A1A1A] uppercase tracking-tight">
                SHOP BY CATEGORY
              </h2>
            </div>

            {/* Clean Department Filter */}
            <div className="flex items-center gap-2">
              {['ALL', 'WOMEN', 'MEN'].map((dept) => {
                const label =
                  dept === 'ALL'
                    ? 'ALL'
                    : dept === 'WOMEN'
                    ? 'Women'
                    : 'Men';
                const isSelected = categoryDeptFilter === label;
                return (
                  <button
                    key={dept}
                    type="button"
                    onClick={() => setCategoryDeptFilter(label)}
                    className={`px-4 py-1.5 font-caption uppercase tracking-[0.16em] border transition-colors ${
                      isSelected
                        ? 'border-[#1A1A1A] bg-[#1A1A1A] text-[#FAF9F6]'
                        : 'border-[#E5E0D8] bg-[#FFFFFF] text-[#1A1A1A] hover:border-[#1A1A1A]'
                    }`}
                  >
                    {dept}
                  </button>
                );
              })}
            </div>
          </div>

          {groupedCategorySections.map((group) => (
            <div key={group.groupKey}>
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-headline-sm text-[#1A1A1A] uppercase tracking-[0.12em]">
                  {group.heading}
                </h3>
                <Link
                  to={group.allUrl}
                  className="font-caption uppercase tracking-[0.16em] text-[#666666] hover:text-[#1A1A1A] transition-colors"
                >
                  Explore All →
                </Link>
              </div>

              <div className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-2 sm:gap-3 lg:gap-4">
                <Link
                  to={
                    categoryDeptFilter === 'ALL'
                      ? '/catalog'
                      : `/catalog?gender=${encodeURIComponent(categoryDeptFilter)}`
                  }
                  className="relative aspect-[4/5] overflow-hidden bg-[#1A1A1A] border border-[#E5E0D8] group flex items-center justify-center p-3 text-center"
                >
                  {group.items[0]?.imageUrl && (
                    <img
                      src={group.items[0].imageUrl}
                      alt={`All ${group.heading}`}
                      onError={handleImageError}
                      className="absolute inset-0 w-full h-full object-cover opacity-55 transition-transform duration-700 ease-out group-hover:scale-105"
                    />
                  )}
                  <div className="absolute inset-0 bg-black/45 group-hover:bg-black/35 transition-colors" />
                  <span className="relative z-10 font-caption sm:font-label-lg uppercase tracking-[0.16em] text-white font-semibold leading-snug">
                    ALL {group.heading}
                  </span>
                </Link>

                {group.items.map((cat) => (
                  <Link
                    key={cat._id || `${cat.parentDepartment}-${cat.name}`}
                    to={cat.targetUrl}
                    className="relative aspect-[4/5] overflow-hidden bg-[#EAE6DF] border border-[#E5E0D8] group block"
                  >
                    <img
                      src={cat.imageUrl || PLACEHOLDER_IMAGE_URL}
                      alt={cat.name}
                      onError={handleImageError}
                      className="w-full h-full object-cover object-center bg-[#EAE6DF] transition-transform duration-700 ease-out group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-black/15 group-hover:from-black/80 transition-colors" />
                    <div className="absolute inset-x-2 bottom-3 sm:bottom-4 flex flex-col items-center text-center">
                      <span className="font-caption sm:font-label-lg uppercase tracking-[0.16em] text-white font-semibold leading-tight">
                        {cat.name}
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          ))}
        </section>
      )}

      {/* Section E: Interactive TRENDING & Category Pill Product Grid */}
      <section className="w-full px-5 lg:px-12 py-12 sm:py-16 border-t border-[#E5E0D8]">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
          <div>
            <span className="font-caption uppercase tracking-[0.2em] text-[#666666] block mb-1">
              Permanent &amp; Seasonal Selection
            </span>
            <h2 className="font-headline-lg text-[#1A1A1A] uppercase tracking-tight">
              TRENDING NOW
            </h2>
          </div>

          <Link
            to={
              activePill === 'Trending'
                ? '/catalog'
                : `/catalog?category=${encodeURIComponent(activePill)}`
            }
            className="inline-flex items-center gap-1.5 font-label-lg uppercase tracking-[0.16em] text-[#1A1A1A] border-b border-[#1A1A1A] pb-1 hover:opacity-60 transition-opacity self-start sm:self-auto"
          >
            <span>VIEW ALL</span>
            <ArrowRight className="w-4 h-4" strokeWidth={1.35} />
          </Link>
        </div>

        {/* Horizontally Scrollable Rounded Pills */}
        <div className="flex items-center gap-2.5 overflow-x-auto pb-4 mb-6">
          {filterPills.map((pill) => {
            const isActive = activePill === pill;
            return (
              <button
                key={pill}
                type="button"
                onClick={() => setActivePill(pill)}
                className={`shrink-0 rounded-full px-5 py-2 font-caption uppercase tracking-[0.16em] border transition-colors ${
                  isActive
                    ? 'border-[#1A1A1A] bg-[#1A1A1A] text-[#FAF9F6]'
                    : 'border-[#E5E0D8] bg-[#FFFFFF] text-[#1A1A1A] hover:border-[#1A1A1A]'
                }`}
              >
                {pill}
              </button>
            );
          })}
        </div>

        {loading ? (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5 lg:gap-6">
            {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
              <div key={n} className="animate-pulse">
                <div className="aspect-[3/4] bg-[#EFEEEB] border border-[#E5E0D8]" />
                <div className="h-4 bg-[#E9E8E5] mt-3 w-3/4" />
                <div className="h-3 bg-[#EFEEEB] mt-2 w-1/2" />
              </div>
            ))}
          </div>
        ) : pillProducts.length === 0 ? (
          <div className="border border-[#E5E0D8] bg-[#FFFFFF] py-14 px-6 text-center">
            <p className="font-body-md text-[#666666] mb-4">
              No silhouettes currently stocked under {activePill}.
            </p>
            <button
              type="button"
              onClick={() => setActivePill('Trending')}
              className="px-6 py-2.5 bg-[#1A1A1A] text-[#FAF9F6] font-caption uppercase tracking-[0.16em]"
            >
              Show Trending Pieces
            </button>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5 lg:gap-6">
              {pillProducts.map((product) => (
                <CatalogCard key={product._id} product={product} />
              ))}
            </div>

            <div className="mt-10 text-center">
              <Link
                to={
                  activePill === 'Trending'
                    ? '/catalog'
                    : `/catalog?category=${encodeURIComponent(activePill)}`
                }
                className="inline-flex items-center gap-2 border border-[#1A1A1A] bg-transparent text-[#1A1A1A] hover:bg-[#1A1A1A] hover:text-[#FAF9F6] px-8 py-3.5 font-label-lg uppercase tracking-[0.18em] transition-colors"
              >
                <span>VIEW ALL {activePill === 'Trending' ? 'COLLECTION' : activePill.toUpperCase()}</span>
                <ArrowRight className="w-4 h-4" strokeWidth={1.35} />
              </Link>
            </div>
          </>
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
