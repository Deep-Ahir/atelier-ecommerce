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

export const getUniqueColors = (variants = []) => {
  const map = new Map();
  variants.forEach((v) => {
    if (!map.has(v.color)) {
      map.set(v.color, {
        color: v.color,
        colorHex: resolveColorHex(v.color, v.colorHex),
      });
    }
  });
  return Array.from(map.values());
};

export const ALL_SIZES = ['XS', 'S', 'M', 'L', 'XL'];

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
