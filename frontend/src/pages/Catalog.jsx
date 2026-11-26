import React, { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ChevronDown, Columns3, LayoutGrid, SlidersHorizontal, X } from 'lucide-react';
import api from '../utils/api';
import ProductCard from '../components/ProductCard';
import { ALL_SIZES, handleImageError, resolveColorHex } from '../utils/format';

const DEPARTMENTS = ['All', 'Women', 'Men'];
const PRICE_RANGES = [
  { label: 'All Prices', min: '', max: '' },
  { label: 'Under ₹15,000', min: '', max: '15000' },
  { label: '₹15,000 – ₹25,000', min: '15000', max: '25000' },
  { label: '₹25,000+', min: '25000', max: '' },
];

const Catalog = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [products, setProducts] = useState([]);
  const [dynamicCategories, setDynamicCategories] = useState([]);
  const [availableColors, setAvailableColors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterDrawerOpen, setFilterDrawerOpen] = useState(false);
  const [columns, setColumns] = useState(3);

  const rawDeptParam = searchParams.get('department') || '';
  const rawCatParam = searchParams.get('category') || '';
  const isLegacyDept = !rawDeptParam && (rawCatParam === 'Men' || rawCatParam === 'Women');
  const department = rawDeptParam || (isLegacyDept ? rawCatParam : 'All');
  const category = isLegacyDept ? 'All' : rawCatParam || 'All';
  const size = searchParams.get('size') || '';
  const color = searchParams.get('color') || '';
  const minPrice = searchParams.get('minPrice') || '';
  const maxPrice = searchParams.get('maxPrice') || '';
  const sort = searchParams.get('sort') || 'newest';
  const search = searchParams.get('search') || '';

  const subCategoryOptions = useMemo(() => {
    const filtered =
      department === 'Men' || department === 'Women'
        ? dynamicCategories.filter((c) => c.parentDepartment === department)
        : dynamicCategories;
    const names = Array.from(new Set(filtered.map((c) => c.name)));
    return ['All', ...names];
  }, [dynamicCategories, department]);

  const setDepartmentFilter = (nextDept) => {
    const next = new URLSearchParams(searchParams);
    if (!nextDept || nextDept === 'All') {
      next.delete('department');
    } else {
      next.set('department', nextDept);
    }
    // Preserve sub-category only if it exists in the selected department
    if (category && category !== 'All' && (nextDept === 'Men' || nextDept === 'Women')) {
      const validInDept = dynamicCategories.some(
        (c) => c.parentDepartment === nextDept && c.name === category
      );
      if (!validInDept) next.delete('category');
    }
    setSearchParams(next);
  };

  const updateParam = (key, value) => {
    const next = new URLSearchParams(searchParams);
    if (!value || value === 'All') {
      next.delete(key);
    } else {
      next.set(key, value);
    }
    setSearchParams(next);
  };

  const setPriceRange = (min, max) => {
    const next = new URLSearchParams(searchParams);
    if (min) next.set('minPrice', min);
    else next.delete('minPrice');
    if (max) next.set('maxPrice', max);
    else next.delete('maxPrice');
    setSearchParams(next);
  };

  const clearAllFilters = () => {
    setSearchParams({});
  };

  useEffect(() => {
    const fetchMeta = async () => {
      try {
        const [catRes, prodRes] = await Promise.all([
          api.get('/categories'),
          api.get('/products'),
        ]);
        setDynamicCategories(catRes.data.categories || []);
        const colorMap = new Map();
        (prodRes.data.products || []).forEach((p) => {
          (p.variants || []).forEach((v) => {
            if (!colorMap.has(v.color)) {
              colorMap.set(v.color, resolveColorHex(v.color, v.colorHex));
            }
          });
        });
        setAvailableColors(
          Array.from(colorMap.entries()).map(([name, hex]) => ({ name, hex }))
        );
      } catch {
        // Ignore metadata failure
      }
    };
    fetchMeta();
  }, []);

  useEffect(() => {
    const fetchProducts = async () => {
      setLoading(true);
      try {
        const params = {};
        if (department && department !== 'All') params.department = department;
        if (category && category !== 'All') params.category = category;
        if (size) params.size = size;
        if (color) params.color = color;
        if (minPrice) params.minPrice = minPrice;
        if (maxPrice) params.maxPrice = maxPrice;
        if (sort) params.sort = sort;
        if (search) params.search = search;

        const { data } = await api.get('/products', { params });
        setProducts(data.products || []);
      } catch (err) {
        console.error('Failed to fetch catalog:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchProducts();
  }, [department, category, size, color, minPrice, maxPrice, sort, search]);

  const hasActiveFilters = Boolean(
    (department && department !== 'All') ||
      (category && category !== 'All') ||
      size ||
      color ||
      minPrice ||
      maxPrice ||
      search
  );

  const firstRow = products.slice(0, 3);
  const restRows = products.slice(3);

  return (
    <div className="flex flex-col w-full bg-[#FAF9F6]">
      {/* Breadcrumb & Metadata */}
      <section className="w-full px-5 lg:px-12 pt-5 pb-2">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 border-b border-[#E5E0D8] pb-3">
          <nav
            aria-label="Breadcrumb"
            className="flex items-center space-x-2 font-caption tracking-[0.16em] text-[#666666] uppercase"
          >
            <Link to="/" className="hover:text-[#1A1A1A] transition-colors">
              Atelier
            </Link>
            <span>/</span>
            <span>Autumn–Winter</span>
            <span>/</span>
            <span className="text-[#1A1A1A] font-medium">
              {department === 'All' && category === 'All'
                ? 'All Collections'
                : [
                    department !== 'All' ? department : null,
                    category !== 'All' ? category : null,
                  ]
                    .filter(Boolean)
                    .join(' / ')}
            </span>
          </nav>
          <div className="flex items-center gap-3 font-caption tracking-[0.16em] uppercase text-[#666666]">
            <span>Archive Edition 04</span>
            <span className="w-1 h-1 bg-[#747878] rounded-full" />
            <span>Biella &amp; Prato Weft</span>
          </div>
        </div>
      </section>

      {/* Editorial Category Header */}
      <section className="w-full px-5 lg:px-12 pt-8 pb-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-end">
          <div className="lg:col-span-8">
            <div className="inline-flex items-center px-3 py-1 mb-4 bg-[#EFEEEB] text-[#444748] font-label-sm uppercase tracking-[0.18em]">
              {products.length} {products.length === 1 ? 'Piece' : 'Pieces'} Curated
            </div>
            <h1 className="font-headline-lg lg:font-display-lg text-[#1A1A1A] tracking-tight">
              {department === 'All' && category === 'All' ? (
                <>
                  Curated <span className="italic">Archive</span>
                </>
              ) : (
                <>
                  {department !== 'All' ? `${department} — ` : 'Tailored '}
                  <span className="italic">
                    {category === 'All' ? 'Collection' : category}
                  </span>
                </>
              )}
            </h1>
          </div>

          <div className="lg:col-span-4 flex flex-col justify-end">
            <p className="font-body-md text-[#444748] leading-relaxed">
              Architectural cuts in virgin double-faced wool, Mongolian
              cashmere, sandwashed mulberry silk, and organic Belgian flax.
              Engineered for enduring poise.
            </p>
            <div className="mt-4 pt-3 border-t border-[#E5E0D8] flex items-center justify-between font-caption uppercase tracking-[0.14em] text-[#666666]">
              <span>Milan Atelier Finish</span>
              <span>Zero Synthetic Fillers</span>
            </div>
          </div>
        </div>
      </section>

      {/* Sticky Filter & Sort Utility Bar */}
      <section className="sticky top-20 z-30 bg-[#FAF9F6]/95 backdrop-blur-md border-y border-[#E5E0D8]">
        <div className="w-full px-5 lg:px-12 py-3.5 flex flex-wrap items-center justify-between gap-4">
          {/* Category Links + Filter Drawer Trigger */}
          <div className="flex items-center flex-wrap gap-x-6 gap-y-2">
            <button
              type="button"
              onClick={() => {
                setFilterDrawerOpen((prev) => {
                  const next = !prev;
                  if (next && window.scrollY > 240) {
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }
                  return next;
                });
              }}
              className="inline-flex items-center gap-2 font-label-sm uppercase tracking-[0.16em] text-[#1A1A1A] border border-[#1A1A1A] px-3 py-1.5 hover:bg-[#1A1A1A] hover:text-white transition-colors"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" strokeWidth={1.35} />
              <span>Filters</span>
              <ChevronDown
                className={`w-3.5 h-3.5 transition-transform ${
                  filterDrawerOpen ? 'rotate-180' : ''
                }`}
                strokeWidth={1.35}
              />
            </button>

            <div className="hidden md:flex items-center gap-4">
              {/* Department Switcher: All / Women / Men */}
              <div className="flex items-center border border-[#E5E0D8] bg-[#FFFFFF]">
                {DEPARTMENTS.map((dept) => (
                  <button
                    key={dept}
                    type="button"
                    onClick={() => setDepartmentFilter(dept)}
                    className={`px-3 py-1 font-caption uppercase tracking-[0.16em] transition-colors ${
                      department === dept
                        ? 'bg-[#1A1A1A] text-[#FAF9F6]'
                        : 'text-[#666666] hover:text-[#1A1A1A]'
                    }`}
                  >
                    {dept}
                  </button>
                ))}
              </div>

              <div className="h-4 w-px bg-[#E5E0D8]" />

              {/* Dynamic Sub-Category Filter Pills */}
              <div className="flex items-center flex-wrap gap-2">
                {subCategoryOptions.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => updateParam('category', cat)}
                    className={`px-3 py-1 font-caption uppercase tracking-[0.14em] border transition-colors ${
                      category === cat
                        ? 'bg-[#1A1A1A] text-[#FAF9F6] border-[#1A1A1A]'
                        : 'bg-[#FAF9F6] text-[#1A1A1A] border-[#E5E0D8] hover:border-[#1A1A1A]'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Sort & Column Switcher */}
          <div className="flex items-center gap-5">
            <div className="flex items-center gap-2">
              <span className="font-label-sm uppercase tracking-[0.16em] text-[#666666] hidden sm:inline">
                Sort:
              </span>
              <select
                value={sort}
                onChange={(e) => updateParam('sort', e.target.value)}
                className="bg-transparent font-label-sm uppercase tracking-[0.14em] text-[#1A1A1A] border-b border-transparent focus:border-[#1A1A1A] focus:outline-none cursor-pointer py-1"
              >
                <option value="newest">Newest Additions</option>
                <option value="price_asc">Price: Low to High</option>
                <option value="price_desc">Price: High to Low</option>
                <option value="oldest">Archive Chronological</option>
              </select>
            </div>

            <div className="h-4 w-px bg-[#E5E0D8] hidden sm:block" />

            <div className="hidden lg:flex items-center gap-1.5">
              <button
                type="button"
                aria-label="3-Column Grid"
                onClick={() => setColumns(3)}
                className={`p-1 transition-colors ${
                  columns === 3 ? 'text-[#1A1A1A]' : 'text-[#8A857C] hover:text-[#1A1A1A]'
                }`}
              >
                <Columns3 className="w-4 h-4" strokeWidth={1.35} />
              </button>
              <button
                type="button"
                aria-label="2-Column Editorial View"
                onClick={() => setColumns(2)}
                className={`p-1 transition-colors ${
                  columns === 2 ? 'text-[#1A1A1A]' : 'text-[#8A857C] hover:text-[#1A1A1A]'
                }`}
              >
                <LayoutGrid className="w-4 h-4" strokeWidth={1.35} />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Collapsible Filter Tray (in normal flow so scrolling never obscures product cards) */}
      {filterDrawerOpen && (
        <div className="relative z-20 border-b border-[#E5E0D8] bg-[#F4F3F1] px-5 lg:px-12 py-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
              {/* Department & Sub-Category (mobile-friendly) */}
              <div>
                <span className="font-caption uppercase tracking-[0.18em] text-[#666666] block mb-2">
                  Department
                </span>
                <div className="flex flex-wrap gap-2 mb-4">
                  {DEPARTMENTS.map((dept) => (
                    <button
                      key={dept}
                      type="button"
                      onClick={() => setDepartmentFilter(dept)}
                      className={`px-3 py-1.5 font-caption uppercase tracking-[0.14em] border transition-colors ${
                        department === dept
                          ? 'bg-[#1A1A1A] text-[#FAF9F6] border-[#1A1A1A]'
                          : 'bg-[#FAF9F6] text-[#1A1A1A] border-[#E5E0D8] hover:border-[#1A1A1A]'
                      }`}
                    >
                      {dept}
                    </button>
                  ))}
                </div>
                <span className="font-caption uppercase tracking-[0.18em] text-[#666666] block mb-2">
                  Sub-Category
                </span>
                <div className="flex flex-wrap gap-2">
                  {subCategoryOptions.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => updateParam('category', cat)}
                      className={`px-3 py-1.5 font-caption uppercase tracking-[0.14em] border transition-colors ${
                        category === cat
                          ? 'bg-[#1A1A1A] text-[#FAF9F6] border-[#1A1A1A]'
                          : 'bg-[#FAF9F6] text-[#1A1A1A] border-[#E5E0D8] hover:border-[#1A1A1A]'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>

              {/* Size Filter */}
              <div>
                <span className="font-caption uppercase tracking-[0.18em] text-[#666666] block mb-3">
                  Size
                </span>
                <div className="flex flex-wrap gap-2">
                  {ALL_SIZES.map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => updateParam('size', size === s ? '' : s)}
                      className={`w-10 h-9 font-caption uppercase tracking-[0.12em] border transition-colors ${
                        size === s
                          ? 'bg-[#1A1A1A] text-white border-[#1A1A1A]'
                          : 'bg-[#FAF9F6] text-[#1A1A1A] border-[#E5E0D8] hover:border-[#1A1A1A]'
                      }`}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>

              {/* Color Palette Filter */}
              <div>
                <span className="font-caption uppercase tracking-[0.18em] text-[#666666] block mb-3">
                  Color Palette
                </span>
                <div className="flex flex-wrap gap-2 max-h-24 overflow-y-auto pr-1">
                  {availableColors.map((c) => (
                    <button
                      key={c.name}
                      type="button"
                      onClick={() =>
                        updateParam('color', color === c.name ? '' : c.name)
                      }
                      className={`inline-flex items-center gap-2 px-2.5 py-1 border font-caption uppercase tracking-[0.1em] transition-colors ${
                        color === c.name
                          ? 'bg-[#1A1A1A] text-white border-[#1A1A1A]'
                          : 'bg-[#FAF9F6] text-[#1A1A1A] border-[#E5E0D8] hover:border-[#1A1A1A]'
                      }`}
                    >
                      <span
                        className="w-2.5 h-2.5 rounded-full border border-[#C4C7C7]"
                        style={{ backgroundColor: c.hex }}
                      />
                      <span>{c.name}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Price Range Filter */}
              <div>
                <span className="font-caption uppercase tracking-[0.18em] text-[#666666] block mb-3">
                  Price Tier (INR)
                </span>
                <div className="flex flex-wrap gap-2 mb-3">
                  {PRICE_RANGES.map((range) => {
                    const active =
                      minPrice === range.min && maxPrice === range.max;
                    return (
                      <button
                        key={range.label}
                        type="button"
                        onClick={() => setPriceRange(range.min, range.max)}
                        className={`px-2.5 py-1 font-caption uppercase tracking-[0.12em] border transition-colors ${
                          active
                            ? 'bg-[#1A1A1A] text-white border-[#1A1A1A]'
                            : 'bg-[#FAF9F6] text-[#1A1A1A] border-[#E5E0D8] hover:border-[#1A1A1A]'
                        }`}
                      >
                        {range.label}
                      </button>
                    );
                  })}
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    placeholder="MIN ₹"
                    value={minPrice}
                    onChange={(e) => updateParam('minPrice', e.target.value)}
                    className="w-24 bg-transparent border-b border-[#E5E0D8] focus:border-[#1A1A1A] py-1 font-caption uppercase focus:outline-none"
                  />
                  <span className="text-[#666666]">—</span>
                  <input
                    type="number"
                    placeholder="MAX ₹"
                    value={maxPrice}
                    onChange={(e) => updateParam('maxPrice', e.target.value)}
                    className="w-24 bg-transparent border-b border-[#E5E0D8] focus:border-[#1A1A1A] py-1 font-caption uppercase focus:outline-none"
                  />
                </div>
              </div>
            </div>

            {hasActiveFilters && (
              <div className="mt-5 pt-4 border-t border-[#E5E0D8] flex items-center justify-between">
                <span className="font-caption uppercase tracking-[0.14em] text-[#666666]">
                  Active filters applied
                </span>
                <button
                  type="button"
                  onClick={clearAllFilters}
                  className="inline-flex items-center gap-1.5 font-caption uppercase tracking-[0.16em] text-[#1A1A1A] underline underline-offset-4 hover:opacity-60"
                >
                  <X className="w-3.5 h-3.5" strokeWidth={1.35} />
                  Clear All Filters
                </button>
              </div>
            )}
          </div>
        )}

      {/* Active Filter Chips Bar */}
      {hasActiveFilters && (
        <div className="px-5 lg:px-12 pt-6 flex flex-wrap items-center gap-2">
          {department && department !== 'All' && (
            <button
              type="button"
              onClick={() => setDepartmentFilter('All')}
              className="inline-flex items-center gap-1.5 px-3 py-1 bg-[#FFFFFF] border border-[#E5E0D8] font-caption uppercase tracking-[0.12em]"
            >
              Department: {department} <X className="w-3 h-3" />
            </button>
          )}
          {category && category !== 'All' && (
            <button
              type="button"
              onClick={() => updateParam('category', 'All')}
              className="inline-flex items-center gap-1.5 px-3 py-1 bg-[#FFFFFF] border border-[#E5E0D8] font-caption uppercase tracking-[0.12em]"
            >
              Category: {category} <X className="w-3 h-3" />
            </button>
          )}
          {search && (
            <button
              type="button"
              onClick={() => updateParam('search', '')}
              className="inline-flex items-center gap-1.5 px-3 py-1 bg-[#FFFFFF] border border-[#E5E0D8] font-caption uppercase tracking-[0.12em]"
            >
              Search: &ldquo;{search}&rdquo; <X className="w-3 h-3" />
            </button>
          )}
          {size && (
            <button
              type="button"
              onClick={() => updateParam('size', '')}
              className="inline-flex items-center gap-1.5 px-3 py-1 bg-[#FFFFFF] border border-[#E5E0D8] font-caption uppercase tracking-[0.12em]"
            >
              Size: {size} <X className="w-3 h-3" />
            </button>
          )}
          {color && (
            <button
              type="button"
              onClick={() => updateParam('color', '')}
              className="inline-flex items-center gap-1.5 px-3 py-1 bg-[#FFFFFF] border border-[#E5E0D8] font-caption uppercase tracking-[0.12em]"
            >
              Color: {color} <X className="w-3 h-3" />
            </button>
          )}
          {(minPrice || maxPrice) && (
            <button
              type="button"
              onClick={() => setPriceRange('', '')}
              className="inline-flex items-center gap-1.5 px-3 py-1 bg-[#FFFFFF] border border-[#E5E0D8] font-caption uppercase tracking-[0.12em]"
            >
              Price: ₹{minPrice || '0'} – {maxPrice ? `₹${maxPrice}` : '∞'}{' '}
              <X className="w-3 h-3" />
            </button>
          )}
        </div>
      )}

      {/* Product Grid */}
      <section className="w-full px-5 lg:px-12 py-12">
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-12">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <div key={n} className="animate-pulse">
                <div className="aspect-[3/4] bg-[#EFEEEB] border border-[#E5E0D8]" />
                <div className="h-4 bg-[#E9E8E5] mt-3 w-3/4" />
                <div className="h-3 bg-[#EFEEEB] mt-2 w-1/2" />
              </div>
            ))}
          </div>
        ) : products.length === 0 ? (
          <div className="py-24 text-center border border-[#E5E0D8] bg-[#FFFFFF]">
            <h2 className="font-headline-sm text-[#1A1A1A] mb-2">
              No pieces match your current selection.
            </h2>
            <p className="font-body-md text-[#666666] mb-6">
              Adjust your size, color palette, or price tier to explore the full archive.
            </p>
            <button
              type="button"
              onClick={clearAllFilters}
              className="bg-[#1A1A1A] text-white font-label-lg uppercase tracking-[0.14em] px-8 py-3.5 hover:bg-[#333333] transition-colors"
            >
              Reset All Filters
            </button>
          </div>
        ) : (
          <>
            <div
              className={`grid grid-cols-1 sm:grid-cols-2 ${
                columns === 2 ? 'lg:grid-cols-2 gap-x-10' : 'lg:grid-cols-3 gap-x-6'
              } gap-y-12`}
            >
              {firstRow.map((product) => (
                <ProductCard key={product._id} product={product} />
              ))}
            </div>

            {restRows.length > 0 && (
              <>
                {/* Editorial Quote Strip */}
                <div className="my-16 py-12 border-y border-[#E5E0D8] grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                  <div className="lg:col-span-5">
                    <div className="relative aspect-[16/10] bg-[#EFEEEB] border border-[#E5E0D8] overflow-hidden">
                      <img
                        src="https://images.unsplash.com/photo-1558769132-cb1aea458c5e?auto=format&fit=crop&w=1000&q=85"
                        alt="Heritage Wool Weave"
                        onError={handleImageError}
                        className="w-full h-full object-cover"
                      />
                      <span className="absolute bottom-3 left-3 bg-[#FAF9F6]/90 px-2.5 py-1 font-caption uppercase tracking-[0.14em] text-[#1A1A1A]">
                        Mill Spec. 18.2 Micron Merino
                      </span>
                    </div>
                  </div>
                  <div className="lg:col-span-7 lg:pl-6">
                    <span className="font-caption uppercase tracking-[0.2em] text-[#666666] block mb-3">
                      The Philosophy of Form &amp; Weft
                    </span>
                    <blockquote className="font-headline-lg text-[#1A1A1A] leading-snug mb-8">
                      &ldquo;Sourced from multigenerational heritage mills in Biella
                      and Prato. Every seam is finished by hand in our Milan
                      studio.&rdquo;
                    </blockquote>
                    <div className="grid grid-cols-3 gap-4 pt-5 border-t border-[#E5E0D8]">
                      <div>
                        <span className="font-label-sm uppercase tracking-[0.14em] text-[#1A1A1A] block">
                          64 Hours
                        </span>
                        <span className="font-caption text-[#666666] uppercase">
                          Hand assembly per garment
                        </span>
                      </div>
                      <div>
                        <span className="font-label-sm uppercase tracking-[0.14em] text-[#1A1A1A] block">
                          Unlined Finish
                        </span>
                        <span className="font-caption text-[#666666] uppercase">
                          Self-bound seam logic
                        </span>
                      </div>
                      <div>
                        <span className="font-label-sm uppercase tracking-[0.14em] text-[#1A1A1A] block">
                          Zero Waste
                        </span>
                        <span className="font-caption text-[#666666] uppercase">
                          Precision cut patterning
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                <div
                  className={`grid grid-cols-1 sm:grid-cols-2 ${
                    columns === 2 ? 'lg:grid-cols-2 gap-x-10' : 'lg:grid-cols-3 gap-x-6'
                  } gap-y-12`}
                >
                  {restRows.map((product) => (
                    <ProductCard key={product._id} product={product} />
                  ))}
                </div>
              </>
            )}
          </>
        )}
      </section>
    </div>
  );
};

export default Catalog;
