export const formatINR = (amount) => {
  const num = Number(amount) || 0;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(num);
};

const COLOR_NAME_FALLBACKS = [
  [/obsidian|black|carbon|onyx|noir|ebony/i, '#1A1A1A'],
  [/charcoal|slate|graphite|ash/i, '#333638'],
  [/espresso|brown|chocolate|chestnut|mahogany/i, '#4B362A'],
  [/cognac|rust|terracotta|sienna|tan/i, '#8B4A2B'],
  [/camel|biscuit|khaki|ochre/i, '#C2A887'],
  [/taupe|mushroom|greige|stone/i, '#9C8F80'],
  [/grey|gray|silver|pewter/i, '#8E8E8B'],
  [/sand|beige|oatmeal|ecru|cream|linen|bone/i, '#D6CFC2'],
  [/alabaster|ivory|white|chalk/i, '#F3EFE6'],
  [/olive|moss|forest/i, '#4A4E3D'],
  [/sage|mint|eucalyptus/i, '#8E9788'],
  [/navy|midnight|indigo/i, '#1D2636'],
  [/blue|cobalt|denim|slate blue/i, '#4F6478'],
  [/burgundy|wine|oxblood|plum/i, '#5E2129'],
];

export const resolveColorHex = (colorName, colorHex) => {
  const trimmed = typeof colorHex === 'string' ? colorHex.trim() : '';
  if (trimmed) return trimmed;
  const name = typeof colorName === 'string' ? colorName : '';
  for (const [pattern, hex] of COLOR_NAME_FALLBACKS) {
    if (pattern.test(name)) return hex;
  }
  return '#1A1A1A';
};

export const getProductColorOptions = (product) => {
  if (!product) return [];
  const map = new Map();

  if (Array.isArray(product.colorVariants)) {
    product.colorVariants.forEach((cv) => {
      const name = String(cv.colorName || '').trim();
      if (!name) return;
      const imgs = Array.isArray(cv.images)
        ? cv.images.map((u) => String(u || '').trim()).filter(Boolean)
        : [];
      map.set(name.toLowerCase(), {
        color: name,
        colorHex: resolveColorHex(name, cv.colorHex),
        images: imgs,
      });
    });
  }

  if (Array.isArray(product.variants)) {
    product.variants.forEach((v) => {
      const name = String(v.color || '').trim();
      if (!name) return;
      const key = name.toLowerCase();
      if (!map.has(key)) {
        map.set(key, {
          color: name,
          colorHex: resolveColorHex(name, v.colorHex),
          images: [],
        });
      } else {
        const existing = map.get(key);
        if (!existing.colorHex && v.colorHex) {
          existing.colorHex = resolveColorHex(name, v.colorHex);
        }
      }
    });
  }

  return Array.from(map.values());
};

export const shouldShowColorSwatches = (product) => {
  const colors = getProductColorOptions(product);
  if (colors.length > 1) return true;
  if (colors.length === 0) return false;
  if (product?.showColorSwatch === false) return false;
  const singleName = String(colors[0]?.color || '').trim().toLowerCase();
  if (!singleName || singleName === 'standard' || singleName === 'default') {
    return false;
  }
  return true;
};

export const getColorGalleryImages = (product, colorName, colorHex = '') => {
  if (!product) return [];
  const targetName = String(colorName || '').trim().toLowerCase();
  const targetHex = String(colorHex || '').trim().toLowerCase();

  // 1. Direct match inside colorVariants by colorName (case-insensitive) or colorHex
  if (Array.isArray(product.colorVariants) && product.colorVariants.length > 0) {
    const matched = product.colorVariants.find((cv) => {
      const cvName = String(cv.colorName || '').trim().toLowerCase();
      const cvHex = String(cv.colorHex || '').trim().toLowerCase();
      return (
        (targetName && cvName === targetName) ||
        (targetHex && cvHex === targetHex)
      );
    });
    if (matched && Array.isArray(matched.images) && matched.images.length > 0) {
      return matched.images.filter(Boolean);
    }
  }

  // 2. Fallback to legacy images array (product.images / product.image) with colorIndex mapping
  const legacyImgs = (product.images || [])
    .map((img) => (typeof img === 'string' ? img : img?.url))
    .filter(Boolean);

  if (legacyImgs.length === 0) {
    return product.image ? [product.image] : [];
  }

  const colorOptions = getProductColorOptions(product);
  const colorIndex = colorOptions.findIndex((c) => {
    const cName = String(c.color || '').trim().toLowerCase();
    const cHex = String(c.colorHex || '').trim().toLowerCase();
    return (
      (targetName && cName === targetName) ||
      (targetHex && cHex === targetHex)
    );
  });

  if (colorIndex >= 0 && legacyImgs.length > 1) {
    // Only consider unclaimed pool when another colorVariant already claimed one of legacyImgs
    const claimedPrimary = new Set(
      (product.colorVariants || [])
        .map((cv) => cv.images?.[0])
        .filter(Boolean)
    );
    if (claimedPrimary.size > 0) {
      const unclaimed = legacyImgs.filter((url) => !claimedPrimary.has(url));
      if (unclaimed.length > 0) {
        const rest = legacyImgs.filter((url) => !unclaimed.includes(url));
        return [...unclaimed, ...rest];
      }
    }

    const mappedIdx = colorIndex % legacyImgs.length;
    const primary = legacyImgs[mappedIdx];
    const remaining = legacyImgs.filter((_, idx) => idx !== mappedIdx);
    return [primary, ...remaining];
  }

  return legacyImgs;
};

export const ALL_SIZES = ['XS', 'S', 'M', 'L', 'XL'];

export const SIZE_PRESETS = [
  { id: 'apparel', label: 'Apparel', subtitle: 'XS–XL', sizes: ['XS', 'S', 'M', 'L', 'XL'] },
  { id: 'one_size', label: 'One Size', subtitle: 'ONE SIZE', sizes: ['ONE SIZE'] },
  { id: 'belts', label: 'Belts', subtitle: '30–38', sizes: ['30', '32', '34', '36', '38'] },
  {
    id: 'footwear',
    label: 'Sneakers / Footwear',
    subtitle: 'UK 6–UK 11',
    sizes: ['UK 6', 'UK 7', 'UK 8', 'UK 9', 'UK 10', 'UK 11'],
  },
];

export const ALL_SIZE_OPTIONS = [
  'XS',
  'S',
  'M',
  'L',
  'XL',
  'XXL',
  'ONE SIZE',
  '28',
  '30',
  '32',
  '34',
  '36',
  '38',
  'UK 6',
  'UK 7',
  'UK 8',
  'UK 9',
  'UK 10',
  'UK 11',
];

export const getProductSizes = (product) => {
  const variantSizes = [];
  const seen = new Set();
  (product?.variants || []).forEach((v) => {
    const clean = String(v?.size || '').trim().toUpperCase();
    if (clean && !seen.has(clean)) {
      seen.add(clean);
      variantSizes.push(clean);
    }
  });

  if (variantSizes.length === 0) return ALL_SIZES;

  if (variantSizes.includes('ONE SIZE') && variantSizes.length === 1) {
    return ['ONE SIZE'];
  }

  const presetMatches = (preset) =>
    variantSizes.some((s) => preset.sizes.includes(s));

  const beltPreset = SIZE_PRESETS.find((p) => p.id === 'belts');
  if (presetMatches(beltPreset) || variantSizes.includes('28')) {
    const base = variantSizes.includes('28')
      ? ['28', ...beltPreset.sizes]
      : [...beltPreset.sizes];
    const extras = variantSizes.filter((s) => !base.includes(s));
    return [...base, ...extras];
  }

  const footwearPreset = SIZE_PRESETS.find((p) => p.id === 'footwear');
  if (presetMatches(footwearPreset)) {
    const extras = variantSizes.filter((s) => !footwearPreset.sizes.includes(s));
    return [...footwearPreset.sizes, ...extras];
  }

  const apparelPreset = SIZE_PRESETS.find((p) => p.id === 'apparel');
  if (presetMatches(apparelPreset) || variantSizes.includes('XXL')) {
    const base = [...apparelPreset.sizes];
    if (variantSizes.includes('XXL')) base.push('XXL');
    const extras = variantSizes.filter((s) => !base.includes(s));
    return [...base, ...extras];
  }

  return variantSizes;
};

export const getTotalStock = (variants = []) =>
  variants.reduce((sum, v) => sum + (Number(v.stock) || 0), 0);

export const PLACEHOLDER_IMAGE_URL =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="900" height="1200" viewBox="0 0 900 1200">
      <rect width="900" height="1200" fill="#EFECE6"/>
      <rect x="48" y="48" width="804" height="1104" fill="none" stroke="#E5E0D8" stroke-width="2"/>
      <text x="50%" y="48%" dominant-baseline="middle" text-anchor="middle" fill="#1A1A1A" font-family="Georgia, serif" font-size="34" letter-spacing="10">ATELIER</text>
      <text x="50%" y="53%" dominant-baseline="middle" text-anchor="middle" fill="#666666" font-family="sans-serif" font-size="14" letter-spacing="5">ARCHIVAL STUDY</text>
    </svg>`
  );

export const handleImageError = (e) => {
  const img = e.currentTarget;
  if (img.dataset.fallbackApplied) return;
  img.dataset.fallbackApplied = 'true';
  img.src = PLACEHOLDER_IMAGE_URL;
};
