import React, { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowUpDown,
  Check,
  Menu,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import api from '../utils/api';
import CatalogCard from '../components/CatalogCard';
import { getProductColorOptions, resolveColorHex } from '../utils/format';

const GENDERS = ['Men', 'Women'];
const CATALOG_SIZES = ['XS', 'S', 'M', 'L', 'XL', 'XXL'];
const SORT_OPTIONS = [
  { id: 'relevance', label: 'Relevance' },
  { id: 'newest', label: 'Newest Arrivals' },
  { id: 'price_asc', label: 'Price: Low to High' },
  { id: 'price_desc', label: 'Price: High to Low' },
];

const parseMultiParam = (raw) =>
  String(raw || '')
    .split(',')
    .map((s) => s.trim())
    .filter((s) => s && s.toLowerCase() !== 'all');

const productHasSize = (product, size) =>
  (product.variants || []).some(
    (v) =>
      String(v.size || '').toUpperCase() === String(size || '').toUpperCase() &&
      Number(v.stock) > 0
  ) ||
  (product.variants || []).some(
    (v) =>
      String(v.size || '').toUpperCase() === String(size || '').toUpperCase()
  );

const productHasColor = (product, colorName) => {
  const target = String(colorName || '').trim().toLowerCase();
  if (!target) return false;
  const options = getProductColorOptions(product);
  return options.some((c) => c.color.toLowerCase() === target);
};

const Catalog = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [allProducts, setAllProducts] = useState([]);
  const [dynamicCategories, setDynamicCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  // Sidebar search filters
  const [sizeQuery, setSizeQuery] = useState('');
  const [colorQuery, setColorQuery] = useState('');

  // Mobile drawers
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);
  const [mobileSortOpen, setMobileSortOpen] = useState(false);
  const [draftFilters, setDraftFilters] = useState(null);

  // URL state parsing (supports both ?gender= and legacy ?department=)
  const rawGender =
    searchParams.get('gender') || searchParams.get('department') || '';
  const rawCategory = searchParams.get('category') || '';
  const isLegacyDept =
    !rawGender && (rawCategory === 'Men' || rawCategory === 'Women');
  const selectedGender = rawGender
    ? rawGender.trim()
    : isLegacyDept
    ? rawCategory.trim()
    : '';
  const selectedCategories = useMemo(
    () => (isLegacyDept ? [] : parseMultiParam(rawCategory)),
    [rawCategory, isLegacyDept]
  );
  const selectedSizes = useMemo(
    () => parseMultiParam(searchParams.get('size')),
    [searchParams]
  );
  const selectedColors = useMemo(
    () => parseMultiParam(searchParams.get('color')),
    [searchParams]
  );
  const searchTerm = (searchParams.get('search') || '').trim();
  const sort = searchParams.get('sort') || 'relevance';
  const minPrice = searchParams.get('minPrice') || '';
  const maxPrice = searchParams.get('maxPrice') || '';

  useEffect(() => {
    let active = true;
    const loadCatalog = async () => {
      setLoading(true);
      try {
        const [prodRes, catRes] = await Promise.all([
          api.get('/products'),
          api.get('/categories'),
        ]);
        if (!active) return;
        setAllProducts(prodRes.data.products || []);
        setDynamicCategories(catRes.data.categories || []);
      } catch (err) {
        console.error('Failed to fetch catalog:', err);
      } finally {
        if (active) setLoading(false);
      }
    };
    loadCatalog();
    return () => {
      active = false;
    };
  }, []);

  // URL Sync helpers
  const commitUrlParams = (updater) => {
    const next = new URLSearchParams(searchParams);
    next.delete('department');
    updater(next);
    setSearchParams(next);
  };

  const setGender = (genderVal) => {
    commitUrlParams((next) => {
      if (!genderVal) {
        next.delete('gender');
      } else {
        next.set('gender', genderVal);
      }
      // Keep only categories valid in the selected gender
      if (genderVal && selectedCategories.length > 0) {
        const validNames = new Set(
          dynamicCategories
            .filter(
              (c) =>
                c.parentDepartment.toLowerCase() === genderVal.toLowerCase()
            )
            .map((c) => c.name.toLowerCase())
        );
        const retained = selectedCategories.filter((cat) =>
          validNames.has(cat.toLowerCase())
        );
        if (retained.length > 0) {
          next.set('category', retained.join(','));
        } else {
          next.delete('category');
        }
      }
    });
  };

  const setSingleCategory = (catName) => {
    commitUrlParams((next) => {
      if (!catName || catName === 'All') {
        next.delete('category');
      } else {
        next.set('category', catName);
      }
    });
  };

  const toggleMultiFilter = (paramKey, value, currentList) => {
    commitUrlParams((next) => {
      const exists = currentList.some(
        (item) => item.toLowerCase() === value.toLowerCase()
      );
      const updated = exists
        ? currentList.filter(
            (item) => item.toLowerCase() !== value.toLowerCase()
          )
        : [...currentList, value];
      if (updated.length > 0) {
        next.set(paramKey, updated.join(','));
      } else {
        next.delete(paramKey);
      }
    });
  };

  const setSort = (nextSort) => {
    commitUrlParams((next) => {
      if (!nextSort || nextSort === 'relevance') {
        next.delete('sort');
      } else {
        next.set('sort', nextSort);
      }
    });
  };

  const clearAllFilters = () => {
    setSizeQuery('');
    setColorQuery('');
    const next = new URLSearchParams();
    if (sort && sort !== 'relevance') next.set('sort', sort);
    setSearchParams(next);
  };

  // Facet helper: filter products excluding a specified dimension so counts reflect live choices cleanly
  const filterByFacets = (
    list,
    {
      gender = selectedGender,
      categories = selectedCategories,
      sizes = selectedSizes,
      colors = selectedColors,
      ignoreDimension = null,
    } = {}
  ) =>
    list.filter((p) => {
      if (
        ignoreDimension !== 'gender' &&
        gender &&
        String(p.department || '').toLowerCase() !== gender.toLowerCase()
      ) {
        return false;
      }
      if (
        ignoreDimension !== 'category' &&
        categories.length > 0 &&
        !categories.some(
          (cat) => String(p.category || '').toLowerCase() === cat.toLowerCase()
        )
      ) {
        return false;
      }
      if (
        ignoreDimension !== 'size' &&
        sizes.length > 0 &&
        !sizes.some((sz) => productHasSize(p, sz))
      ) {
        return false;
      }
      if (
        ignoreDimension !== 'color' &&
        colors.length > 0 &&
        !colors.some((col) => productHasColor(p, col))
      ) {
        return false;
      }
      if (minPrice && Number(p.price) < Number(minPrice)) return false;
      if (maxPrice && Number(p.price) > Number(maxPrice)) return false;
      if (searchTerm) {
        const q = searchTerm.toLowerCase();
        const text = `${p.title || ''} ${p.description || ''} ${
          p.compositionAndCare || ''
        } ${p.department || ''} ${p.category || ''}`.toLowerCase();
        if (!text.includes(q)) return false;
      }
      return true;
    });

  // Filtered & sorted catalog products
  const filteredProducts = useMemo(() => {
    const matched = filterByFacets(allProducts);
    const sorted = [...matched];
    if (sort === 'price_asc') {
      sorted.sort((a, b) => (Number(a.price) || 0) - (Number(b.price) || 0));
    } else if (sort === 'price_desc') {
      sorted.sort((a, b) => (Number(b.price) || 0) - (Number(a.price) || 0));
    } else if (sort === 'newest') {
      sorted.sort(
        (a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0)
      );
    } else {
      // Relevance: featured pieces first, then newest
      sorted.sort((a, b) => {
        const featDiff = Number(Boolean(b.isFeatured)) - Number(Boolean(a.isFeatured));
        if (featDiff !== 0) return featDiff;
        return new Date(b.createdAt || 0) - new Date(a.createdAt || 0);
      });
    }
    return sorted;
  }, [
    allProducts,
    selectedGender,
    selectedCategories,
    selectedSizes,
    selectedColors,
    minPrice,
    maxPrice,
    searchTerm,
    sort,
  ]);

  // Gender facet counts
  const genderCounts = useMemo(() => {
    const scoped = filterByFacets(allProducts, { ignoreDimension: 'gender' });
    return GENDERS.map((g) => ({
      name: g,
      count: scoped.filter(
        (p) => String(p.department || '').toLowerCase() === g.toLowerCase()
      ).length,
    }));
  }, [allProducts, selectedCategories, selectedSizes, selectedColors, minPrice, maxPrice, searchTerm]);

  // Dynamic category options + live counts
  const categoryOptions = useMemo(() => {
    const scopedByGender = selectedGender
      ? dynamicCategories.filter(
          (c) =>
            String(c.parentDepartment || '').toLowerCase() ===
            selectedGender.toLowerCase()
        )
      : dynamicCategories;

    const namesSet = new Set(scopedByGender.map((c) => c.name));
    allProducts.forEach((p) => {
      if (
        (!selectedGender ||
          String(p.department || '').toLowerCase() ===
            selectedGender.toLowerCase()) &&
        p.category
      ) {
        namesSet.add(p.category);
      }
    });

    const basePool = filterByFacets(allProducts, { ignoreDimension: 'category' });
    return Array.from(namesSet).map((name) => ({
      name,
      count: basePool.filter(
        (p) => String(p.category || '').toLowerCase() === name.toLowerCase()
      ).length,
    }));
  }, [
    dynamicCategories,
    allProducts,
    selectedGender,
    selectedSizes,
    selectedColors,
    minPrice,
    maxPrice,
    searchTerm,
  ]);

  // Size facet counts (respects optional "Search for Size")
  const sizeOptions = useMemo(() => {
    const basePool = filterByFacets(allProducts, { ignoreDimension: 'size' });
    const q = sizeQuery.trim().toLowerCase();
    return CATALOG_SIZES.filter((s) => !q || s.toLowerCase().includes(q)).map(
      (s) => ({
        size: s,
        count: basePool.filter((p) => productHasSize(p, s)).length,
      })
    );
  }, [
    allProducts,
    selectedGender,
    selectedCategories,
    selectedColors,
    minPrice,
    maxPrice,
    searchTerm,
    sizeQuery,
  ]);

  // Color facet counts extracted dynamically from product variants + colorVariants
  const colorOptions = useMemo(() => {
    const map = new Map();
    const allColorPool = selectedGender
      ? allProducts.filter(
          (p) =>
            String(p.department || '').toLowerCase() ===
            selectedGender.toLowerCase()
        )
      : allProducts;

    allColorPool.forEach((p) => {
      getProductColorOptions(p).forEach((c) => {
        const key = c.color.toLowerCase();
        if (!map.has(key)) {
          map.set(key, {
            name: c.color,
            hex: resolveColorHex(c.color, c.colorHex),
          });
        }
      });
    });

    const basePool = filterByFacets(allProducts, { ignoreDimension: 'color' });
    const q = colorQuery.trim().toLowerCase();

    return Array.from(map.values())
      .filter((c) => !q || c.name.toLowerCase().includes(q))
      .map((c) => ({
        ...c,
        count: basePool.filter((p) => productHasColor(p, c.name)).length,
      }))
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
  }, [
    allProducts,
    selectedGender,
    selectedCategories,
    selectedSizes,
    minPrice,
    maxPrice,
    searchTerm,
    colorQuery,
  ]);

  const activeFilterCount =
    (selectedGender ? 1 : 0) +
    selectedCategories.length +
    selectedSizes.length +
    selectedColors.length +
    (minPrice || maxPrice ? 1 : 0) +
    (searchTerm ? 1 : 0);

  const hasActiveFilters = activeFilterCount > 0;

  // Derived Page Heading & Breadcrumbs
  const headingTitle =
    selectedCategories.length === 1
      ? selectedCategories[0]
      : selectedCategories.length > 1
      ? selectedCategories.join(' & ')
      : selectedGender
      ? `${selectedGender} Collection`
      : 'All Collections';

  // Mobile Filter Drawer handlers
  const openMobileFilterDrawer = () => {
    setDraftFilters({
      gender: selectedGender,
      categories: [...selectedCategories],
      sizes: [...selectedSizes],
      colors: [...selectedColors],
    });
    setMobileFilterOpen(true);
  };

  const applyMobileFilters = () => {
    if (!draftFilters) return;
    commitUrlParams((next) => {
      if (draftFilters.gender) next.set('gender', draftFilters.gender);
      else next.delete('gender');

      if (draftFilters.categories.length > 0) {
        next.set('category', draftFilters.categories.join(','));
      } else {
        next.delete('category');
      }

      if (draftFilters.sizes.length > 0) {
        next.set('size', draftFilters.sizes.join(','));
      } else {
        next.delete('size');
      }

      if (draftFilters.colors.length > 0) {
        next.set('color', draftFilters.colors.join(','));
      } else {
        next.delete('color');
      }
    });
    setMobileFilterOpen(false);
  };

  return (
    <div className="flex flex-col w-full bg-[#FAF9F6] pb-20 lg:pb-16">
      {/* Desktop Header Bar (Breadcrumb, Category Heading + Count, Right Sort By) */}
      <section className="hidden lg:block w-full px-12 pt-8 pb-6 border-b border-[#E5E0D8]">
        <nav
          aria-label="Breadcrumb"
          className="flex items-center space-x-2 font-caption tracking-[0.16em] text-[#666666] uppercase mb-4"
        >
          <Link to="/" className="hover:text-[#1A1A1A] transition-colors">
            Home
          </Link>
          {selectedGender && (
            <>
              <span>/</span>
              <button
                type="button"
                onClick={() => {
                  setGender(selectedGender);
                  setSingleCategory('All');
                }}
                className="uppercase hover:text-[#1A1A1A] transition-colors"
              >
                {selectedGender}
              </button>
            </>
          )}
          {selectedCategories.length > 0 ? (
            <>
              <span>/</span>
              <span className="text-[#1A1A1A] font-medium">
                {selectedCategories.join(', ')}
              </span>
            </>
          ) : !selectedGender ? (
            <>
              <span>/</span>
              <span className="text-[#1A1A1A] font-medium">Catalog</span>
            </>
          ) : null}
        </nav>

        <div className="flex items-end justify-between gap-6">
          <div className="flex items-baseline gap-4">
            <h1 className="font-headline-lg text-[#1A1A1A] tracking-tight">
              {headingTitle}{' '}
              <span className="font-body-lg text-[#666666] font-normal tabular-nums">
                — {filteredProducts.length}{' '}
                {filteredProducts.length === 1 ? 'item' : 'items'}
              </span>
            </h1>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <label
              htmlFor="desktop-catalog-sort"
              className="font-label-sm uppercase tracking-[0.16em] text-[#666666]"
            >
              Sort By:
            </label>
            <select
              id="desktop-catalog-sort"
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              className="bg-[#FFFFFF] border border-[#E5E0D8] focus:border-[#1A1A1A] px-3.5 py-2 font-label-sm uppercase tracking-[0.14em] text-[#1A1A1A] focus:outline-none cursor-pointer"
            >
              {SORT_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </section>

      {/* Mobile Horizontal Sub-Category Pills (< lg) */}
      <section className="lg:hidden sticky top-20 z-30 bg-[#FAF9F6]/95 backdrop-blur-md border-b border-[#E5E0D8] px-3 py-2.5">
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
          <button
            type="button"
            onClick={() => setSingleCategory('All')}
            className={`px-3.5 py-1.5 rounded-full border font-caption uppercase tracking-[0.12em] whitespace-nowrap shrink-0 transition-colors ${
              selectedCategories.length === 0
                ? 'bg-[#1A1A1A] text-[#FAF9F6] border-[#1A1A1A]'
                : 'bg-[#FFFFFF] text-[#1A1A1A] border-[#E5E0D8]'
            }`}
          >
            All {selectedGender || 'Archive'}
          </button>

          {categoryOptions.map((cat) => {
            const isSelected = selectedCategories.some(
              (c) => c.toLowerCase() === cat.name.toLowerCase()
            );
            return (
              <button
                key={cat.name}
                type="button"
                onClick={() =>
                  setSingleCategory(isSelected ? 'All' : cat.name)
                }
                className={`px-3.5 py-1.5 rounded-full border font-caption uppercase tracking-[0.12em] whitespace-nowrap shrink-0 transition-colors ${
                  isSelected
                    ? 'bg-[#1A1A1A] text-[#FAF9F6] border-[#1A1A1A]'
                    : 'bg-[#FFFFFF] text-[#1A1A1A] border-[#E5E0D8]'
                }`}
              >
                {cat.name}
              </button>
            );
          })}
        </div>
      </section>

      {/* Main Catalog Workspace: Desktop Left Sticky Sidebar + 4-Col Grid / Mobile 2-Col Grid */}
      <section className="w-full lg:px-12 lg:pt-8">
        <div className="flex flex-col lg:flex-row lg:items-start lg:gap-10">
          {/* Desktop Left Sticky Filter Sidebar (~260px) */}
          <aside className="hidden lg:block w-[260px] shrink-0 sticky top-24 self-start bg-[#FFFFFF] border border-[#E5E0D8] p-6 space-y-6 max-h-[calc(100vh-7rem)] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-[#E5E0D8]">
              <span className="font-label-sm uppercase tracking-[0.18em] text-[#1A1A1A]">
                Filters
              </span>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={clearAllFilters}
                  className="font-caption uppercase tracking-[0.14em] text-[#1A1A1A] underline underline-offset-4 hover:opacity-60"
                >
                  Clear All Filters
                </button>
              )}
            </div>

            {/* GENDER Radio */}
            <div className="pb-5 border-b border-[#E5E0D8]">
              <span className="font-label-sm uppercase tracking-[0.16em] text-[#1A1A1A] block mb-3">
                Gender
              </span>
              <div className="space-y-2.5">
                {genderCounts.map((g) => {
                  const checked =
                    selectedGender.toLowerCase() === g.name.toLowerCase();
                  return (
                    <label
                      key={g.name}
                      className="flex items-center justify-between cursor-pointer group"
                    >
                      <span className="flex items-center gap-2.5">
                        <input
                          type="radio"
                          name="desktop-gender"
                          checked={checked}
                          onChange={() => setGender(g.name)}
                          className="sr-only"
                        />
                        <span
                          className={`w-3.5 h-3.5 rounded-full border flex items-center justify-center ${
                            checked
                              ? 'border-[#1A1A1A]'
                              : 'border-[#B8B4AC] group-hover:border-[#1A1A1A]'
                          }`}
                        >
                          {checked && (
                            <span className="w-1.5 h-1.5 rounded-full bg-[#1A1A1A]" />
                          )}
                        </span>
                        <span className="font-body-md text-[13px] text-[#1A1A1A]">
                          {g.name}
                        </span>
                      </span>
                      <span className="font-caption text-[#666666] tabular-nums">
                        ({g.count})
                      </span>
                    </label>
                  );
                })}
              </div>
            </div>

            {/* CATEGORY Checkboxes */}
            <div className="pb-5 border-b border-[#E5E0D8]">
              <span className="font-label-sm uppercase tracking-[0.16em] text-[#1A1A1A] block mb-3">
                Category
              </span>
              <div className="space-y-2.5 max-h-48 overflow-y-auto pr-1">
                {categoryOptions.map((cat) => {
                  const checked = selectedCategories.some(
                    (c) => c.toLowerCase() === cat.name.toLowerCase()
                  );
                  return (
                    <label
                      key={cat.name}
                      className="flex items-center justify-between cursor-pointer group"
                    >
                      <span className="flex items-center gap-2.5">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() =>
                            toggleMultiFilter(
                              'category',
                              cat.name,
                              selectedCategories
                            )
                          }
                          className="sr-only"
                        />
                        <span
                          className={`w-3.5 h-3.5 border flex items-center justify-center transition-colors ${
                            checked
                              ? 'bg-[#1A1A1A] border-[#1A1A1A] text-[#FAF9F6]'
                              : 'bg-[#FFFFFF] border-[#B8B4AC] group-hover:border-[#1A1A1A]'
                          }`}
                        >
                          {checked && <Check className="w-2.5 h-2.5" strokeWidth={2.2} />}
                        </span>
                        <span className="font-body-md text-[13px] text-[#1A1A1A]">
                          {cat.name}
                        </span>
                      </span>
                      <span className="font-caption text-[#666666] tabular-nums">
                        ({cat.count})
                      </span>
                    </label>
                  );
                })}
              </div>
            </div>

            {/* SIZE Search + Rectangular Pill Grid */}
            <div className="pb-5 border-b border-[#E5E0D8]">
              <span className="font-label-sm uppercase tracking-[0.16em] text-[#1A1A1A] block mb-2.5">
                Size
              </span>
              <div className="relative mb-3">
                <Search
                  className="w-3.5 h-3.5 text-[#8A857C] absolute left-2.5 top-1/2 -translate-y-1/2"
                  strokeWidth={1.35}
                />
                <input
                  type="text"
                  value={sizeQuery}
                  onChange={(e) => setSizeQuery(e.target.value)}
                  placeholder="Search for Size"
                  className="w-full bg-[#FAF9F6] border border-[#E5E0D8] focus:border-[#1A1A1A] pl-8 pr-2.5 py-1.5 text-xs text-[#1A1A1A] placeholder:text-[#8A857C] focus:outline-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                {sizeOptions.map((item) => {
                  const active = selectedSizes.some(
                    (s) => s.toUpperCase() === item.size
                  );
                  return (
                    <button
                      key={item.size}
                      type="button"
                      onClick={() =>
                        toggleMultiFilter('size', item.size, selectedSizes)
                      }
                      className={`px-2 py-1.5 border font-caption uppercase tracking-[0.1em] tabular-nums transition-colors ${
                        active
                          ? 'bg-[#1A1A1A] text-[#FAF9F6] border-[#1A1A1A]'
                          : 'bg-[#FAF9F6] text-[#1A1A1A] border-[#E5E0D8] hover:border-[#1A1A1A]'
                      }`}
                    >
                      {item.size} ({item.count})
                    </button>
                  );
                })}
              </div>
            </div>

            {/* COLOUR Search + Scrollable Checkbox Swatch List */}
            <div>
              <span className="font-label-sm uppercase tracking-[0.16em] text-[#1A1A1A] block mb-2.5">
                Colour
              </span>
              <div className="relative mb-3">
                <Search
                  className="w-3.5 h-3.5 text-[#8A857C] absolute left-2.5 top-1/2 -translate-y-1/2"
                  strokeWidth={1.35}
                />
                <input
                  type="text"
                  value={colorQuery}
                  onChange={(e) => setColorQuery(e.target.value)}
                  placeholder="Search for Colour"
                  className="w-full bg-[#FAF9F6] border border-[#E5E0D8] focus:border-[#1A1A1A] pl-8 pr-2.5 py-1.5 text-xs text-[#1A1A1A] placeholder:text-[#8A857C] focus:outline-none"
                />
              </div>
              <div className="space-y-2.5 max-h-48 overflow-y-auto pr-1">
                {colorOptions.map((c) => {
                  const checked = selectedColors.some(
                    (col) => col.toLowerCase() === c.name.toLowerCase()
                  );
                  return (
                    <label
                      key={c.name}
                      className="flex items-center justify-between gap-2 cursor-pointer group"
                    >
                      <span className="flex items-center gap-2 min-w-0">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() =>
                            toggleMultiFilter('color', c.name, selectedColors)
                          }
                          className="sr-only"
                        />
                        <span
                          className={`w-3.5 h-3.5 border shrink-0 flex items-center justify-center transition-colors ${
                            checked
                              ? 'bg-[#1A1A1A] border-[#1A1A1A] text-[#FAF9F6]'
                              : 'bg-[#FFFFFF] border-[#B8B4AC] group-hover:border-[#1A1A1A]'
                          }`}
                        >
                          {checked && <Check className="w-2.5 h-2.5" strokeWidth={2.2} />}
                        </span>
                        <span
                          className="w-3 h-3 rounded-full border border-[#B8B4AC] shrink-0"
                          style={{ backgroundColor: c.hex }}
                        />
                        <span className="font-body-md text-[13px] text-[#1A1A1A] truncate">
                          {c.name}
                        </span>
                      </span>
                      <span className="font-caption text-[#666666] tabular-nums shrink-0">
                        ({c.count})
                      </span>
                    </label>
                  );
                })}
              </div>
            </div>
          </aside>

          {/* Product Grid Area */}
          <div className="flex-1 min-w-0">
            {/* Active Filter Chips Bar */}
            {hasActiveFilters && (
              <div className="px-3 lg:px-0 pt-3 lg:pt-0 pb-4 lg:pb-6 flex flex-wrap items-center gap-2">
                {selectedGender && (
                  <button
                    type="button"
                    onClick={() => setGender('')}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-[#FFFFFF] border border-[#E5E0D8] font-caption uppercase tracking-[0.12em] text-[#1A1A1A]"
                  >
                    Gender: {selectedGender} <X className="w-3 h-3" />
                  </button>
                )}
                {selectedCategories.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() =>
                      toggleMultiFilter('category', cat, selectedCategories)
                    }
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-[#FFFFFF] border border-[#E5E0D8] font-caption uppercase tracking-[0.12em] text-[#1A1A1A]"
                  >
                    {cat} <X className="w-3 h-3" />
                  </button>
                ))}
                {selectedSizes.map((sz) => (
                  <button
                    key={sz}
                    type="button"
                    onClick={() => toggleMultiFilter('size', sz, selectedSizes)}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-[#FFFFFF] border border-[#E5E0D8] font-caption uppercase tracking-[0.12em] text-[#1A1A1A]"
                  >
                    Size: {sz} <X className="w-3 h-3" />
                  </button>
                ))}
                {selectedColors.map((col) => (
                  <button
                    key={col}
                    type="button"
                    onClick={() =>
                      toggleMultiFilter('color', col, selectedColors)
                    }
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-[#FFFFFF] border border-[#E5E0D8] font-caption uppercase tracking-[0.12em] text-[#1A1A1A]"
                  >
                    {col} <X className="w-3 h-3" />
                  </button>
                ))}
                {searchTerm && (
                  <button
                    type="button"
                    onClick={() =>
                      commitUrlParams((next) => next.delete('search'))
                    }
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-[#FFFFFF] border border-[#E5E0D8] font-caption uppercase tracking-[0.12em] text-[#1A1A1A]"
                  >
                    Search: &ldquo;{searchTerm}&rdquo; <X className="w-3 h-3" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={clearAllFilters}
                  className="font-caption uppercase tracking-[0.14em] text-[#666666] hover:text-[#1A1A1A] underline ml-1"
                >
                  Clear All
                </button>
              </div>
            )}

            {/* Mobile item count line */}
            <div className="lg:hidden px-3 pt-3 pb-2 flex items-center justify-between font-caption uppercase tracking-[0.14em] text-[#666666]">
              <span>
                {filteredProducts.length}{' '}
                {filteredProducts.length === 1 ? 'Piece' : 'Pieces'}
              </span>
              <span>
                {SORT_OPTIONS.find((s) => s.id === sort)?.label || 'Relevance'}
              </span>
            </div>

            {loading ? (
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-x-2.5 gap-y-5 px-2.5 lg:px-0 lg:gap-6">
                {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
                  <div key={n} className="animate-pulse">
                    <div className="aspect-[3/4] bg-[#EFEEEB] border border-[#E5E0D8]" />
                    <div className="h-4 bg-[#E9E8E5] mt-2.5 w-3/4" />
                    <div className="h-3 bg-[#EFEEEB] mt-1.5 w-1/2" />
                  </div>
                ))}
              </div>
            ) : filteredProducts.length === 0 ? (
              <div className="mx-3 lg:mx-0 py-20 text-center border border-[#E5E0D8] bg-[#FFFFFF] px-6">
                <h2 className="font-headline-sm text-[#1A1A1A] mb-2">
                  No pieces match your current selection.
                </h2>
                <p className="font-body-md text-[#666666] mb-6">
                  Adjust your gender, category, size, or colour filters to
                  explore the full archive.
                </p>
                <button
                  type="button"
                  onClick={clearAllFilters}
                  className="bg-[#1A1A1A] text-white font-label-lg uppercase tracking-[0.14em] px-8 py-3.5 hover:bg-[#333333] transition-colors"
                >
                  Clear All Filters
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-x-2.5 gap-y-5 px-2.5 lg:px-0 lg:gap-6">
                {filteredProducts.map((product) => (
                  <CatalogCard key={product._id} product={product} />
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Fixed Mobile Bottom Sticky Action Bar (< lg) */}
      <div className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-[#FAF9F6] border-t border-[#E5E0D8] grid grid-cols-3 divide-x divide-[#E5E0D8]">
        <button
          type="button"
          onClick={() =>
            window.dispatchEvent(new CustomEvent('atelier:open-mobile-menu'))
          }
          className="py-3.5 flex items-center justify-center gap-2 font-label-sm uppercase tracking-[0.14em] text-[#1A1A1A] active:bg-[#EFEEEB]"
        >
          <Menu className="w-4 h-4" strokeWidth={1.35} />
          <span>Menu</span>
        </button>

        <button
          type="button"
          onClick={openMobileFilterDrawer}
          className="py-3.5 flex items-center justify-center gap-2 font-label-sm uppercase tracking-[0.14em] text-[#1A1A1A] active:bg-[#EFEEEB] relative"
        >
          <SlidersHorizontal className="w-4 h-4" strokeWidth={1.35} />
          <span>Filter</span>
          {activeFilterCount > 0 && (
            <span className="inline-flex items-center justify-center min-w-[16px] h-4 px-1 rounded-full bg-[#1A1A1A] text-[#FAF9F6] text-[9px] tabular-nums">
              {activeFilterCount}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => setMobileSortOpen(true)}
          className="py-3.5 flex items-center justify-center gap-2 font-label-sm uppercase tracking-[0.14em] text-[#1A1A1A] active:bg-[#EFEEEB]"
        >
          <ArrowUpDown className="w-4 h-4" strokeWidth={1.35} />
          <span>Sort By</span>
        </button>
      </div>

      {/* Mobile Full-Height Slide-Up Filter Drawer */}
      {mobileFilterOpen && draftFilters && (
        <div className="lg:hidden fixed inset-0 z-50 flex flex-col bg-[#FAF9F6]">
          <div className="px-5 py-4 border-b border-[#E5E0D8] bg-[#FFFFFF] flex items-center justify-between">
            <div>
              <span className="font-caption uppercase tracking-[0.18em] text-[#666666] block">
                Refine Archive
              </span>
              <h2 className="font-headline-sm text-[#1A1A1A]">Filters</h2>
            </div>
            <button
              type="button"
              onClick={() => setMobileFilterOpen(false)}
              aria-label="Close filters"
              className="p-1.5 text-[#1A1A1A]"
            >
              <X className="w-5 h-5" strokeWidth={1.35} />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto px-5 py-6 space-y-7">
            {/* Gender */}
            <div className="pb-5 border-b border-[#E5E0D8]">
              <span className="font-label-sm uppercase tracking-[0.16em] text-[#1A1A1A] block mb-3">
                Gender
              </span>
              <div className="grid grid-cols-2 gap-2.5">
                {GENDERS.map((g) => {
                  const active =
                    draftFilters.gender.toLowerCase() === g.toLowerCase();
                  return (
                    <button
                      key={g}
                      type="button"
                      onClick={() =>
                        setDraftFilters((prev) => ({
                          ...prev,
                          gender: active ? '' : g,
                        }))
                      }
                      className={`py-2.5 border font-caption uppercase tracking-[0.14em] transition-colors ${
                        active
                          ? 'bg-[#1A1A1A] text-[#FAF9F6] border-[#1A1A1A]'
                          : 'bg-[#FFFFFF] text-[#1A1A1A] border-[#E5E0D8]'
                      }`}
                    >
                      {g}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Category */}
            <div className="pb-5 border-b border-[#E5E0D8]">
              <span className="font-label-sm uppercase tracking-[0.16em] text-[#1A1A1A] block mb-3">
                Category
              </span>
              <div className="flex flex-wrap gap-2">
                {categoryOptions.map((cat) => {
                  const active = draftFilters.categories.some(
                    (c) => c.toLowerCase() === cat.name.toLowerCase()
                  );
                  return (
                    <button
                      key={cat.name}
                      type="button"
                      onClick={() =>
                        setDraftFilters((prev) => ({
                          ...prev,
                          categories: active
                            ? prev.categories.filter(
                                (c) =>
                                  c.toLowerCase() !== cat.name.toLowerCase()
                              )
                            : [...prev.categories, cat.name],
                        }))
                      }
                      className={`px-3 py-2 border font-caption uppercase tracking-[0.12em] transition-colors ${
                        active
                          ? 'bg-[#1A1A1A] text-[#FAF9F6] border-[#1A1A1A]'
                          : 'bg-[#FFFFFF] text-[#1A1A1A] border-[#E5E0D8]'
                      }`}
                    >
                      {cat.name} ({cat.count})
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Size Pills */}
            <div className="pb-5 border-b border-[#E5E0D8]">
              <span className="font-label-sm uppercase tracking-[0.16em] text-[#1A1A1A] block mb-3">
                Size
              </span>
              <div className="grid grid-cols-3 gap-2">
                {CATALOG_SIZES.map((s) => {
                  const active = draftFilters.sizes.includes(s);
                  return (
                    <button
                      key={s}
                      type="button"
                      onClick={() =>
                        setDraftFilters((prev) => ({
                          ...prev,
                          sizes: active
                            ? prev.sizes.filter((x) => x !== s)
                            : [...prev.sizes, s],
                        }))
                      }
                      className={`py-2.5 border font-caption uppercase tracking-[0.14em] transition-colors ${
                        active
                          ? 'bg-[#1A1A1A] text-[#FAF9F6] border-[#1A1A1A]'
                          : 'bg-[#FFFFFF] text-[#1A1A1A] border-[#E5E0D8]'
                      }`}
                    >
                      {s}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Colour Swatches */}
            <div>
              <span className="font-label-sm uppercase tracking-[0.16em] text-[#1A1A1A] block mb-3">
                Colour
              </span>
              <div className="flex flex-wrap gap-2">
                {colorOptions.map((c) => {
                  const active = draftFilters.colors.some(
                    (col) => col.toLowerCase() === c.name.toLowerCase()
                  );
                  return (
                    <button
                      key={c.name}
                      type="button"
                      onClick={() =>
                        setDraftFilters((prev) => ({
                          ...prev,
                          colors: active
                            ? prev.colors.filter(
                                (col) =>
                                  col.toLowerCase() !== c.name.toLowerCase()
                              )
                            : [...prev.colors, c.name],
                        }))
                      }
                      className={`inline-flex items-center gap-2 px-3 py-2 border font-caption uppercase tracking-[0.12em] transition-colors ${
                        active
                          ? 'bg-[#1A1A1A] text-[#FAF9F6] border-[#1A1A1A]'
                          : 'bg-[#FFFFFF] text-[#1A1A1A] border-[#E5E0D8]'
                      }`}
                    >
                      <span
                        className="w-3 h-3 rounded-full border border-[#B8B4AC]"
                        style={{ backgroundColor: c.hex }}
                      />
                      <span>{c.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="p-4 border-t border-[#E5E0D8] bg-[#FFFFFF] grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => {
                setDraftFilters({
                  gender: '',
                  categories: [],
                  sizes: [],
                  colors: [],
                });
              }}
              className="py-3.5 border border-[#1A1A1A] text-[#1A1A1A] font-label-sm uppercase tracking-[0.16em]"
            >
              Clear
            </button>
            <button
              type="button"
              onClick={applyMobileFilters}
              className="py-3.5 bg-[#1A1A1A] text-[#FAF9F6] font-label-sm uppercase tracking-[0.16em]"
            >
              Apply
            </button>
          </div>
        </div>
      )}

      {/* Mobile Sort By Bottom Sheet */}
      {mobileSortOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex items-end">
          <div
            onClick={() => setMobileSortOpen(false)}
            className="fixed inset-0 bg-[#1A1A1A]/35 backdrop-blur-[1px]"
          />
          <div className="relative z-10 w-full bg-[#FFFFFF] border-t border-[#E5E0D8] pb-4">
            <div className="px-5 py-4 border-b border-[#E5E0D8] flex items-center justify-between">
              <span className="font-label-sm uppercase tracking-[0.18em] text-[#1A1A1A]">
                Sort By
              </span>
              <button
                type="button"
                onClick={() => setMobileSortOpen(false)}
                aria-label="Close sort sheet"
                className="text-[#1A1A1A] p-1"
              >
                <X className="w-4 h-4" strokeWidth={1.35} />
              </button>
            </div>
            <div className="divide-y divide-[#E5E0D8]">
              {SORT_OPTIONS.map((opt) => {
                const active = sort === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      setSort(opt.id);
                      setMobileSortOpen(false);
                    }}
                    className="w-full px-5 py-4 flex items-center justify-between text-left hover:bg-[#FAF9F6]"
                  >
                    <span
                      className={`font-body-md ${
                        active
                          ? 'text-[#1A1A1A] font-medium'
                          : 'text-[#444748]'
                      }`}
                    >
                      {opt.label}
                    </span>
                    {active && (
                      <Check
                        className="w-4 h-4 text-[#1A1A1A]"
                        strokeWidth={1.6}
                      />
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Catalog;
