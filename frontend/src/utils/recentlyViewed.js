export const RECENTLY_VIEWED_KEY = 'atelier_recently_viewed';
const MAX_RECENTLY_VIEWED = 6;

const resolvePrimaryImage = (product) => {
  if (!product) return '';
  if (Array.isArray(product.colorVariants)) {
    for (const cv of product.colorVariants) {
      if (Array.isArray(cv?.images) && cv.images[0]) {
        return cv.images[0];
      }
    }
  }
  if (Array.isArray(product.images) && product.images.length > 0) {
    const first = product.images[0];
    if (typeof first === 'string' && first.trim()) return first.trim();
    if (first?.url) return first.url;
  }
  return product.image || '';
};

const isValidRecentEntry = (item) =>
  Boolean(item && typeof item === 'object' && item._id && item.slug);

const buildRecentEntry = (product) => ({
  _id: product._id,
  slug: product.slug,
  name: product.title || product.name || '',
  price: Number(product.price) || 0,
  category: product.category || '',
  showColorSwatch:
    product.showColorSwatch === undefined ? true : Boolean(product.showColorSwatch),
  image: resolvePrimaryImage(product),
  colorVariants: Array.isArray(product.colorVariants)
    ? product.colorVariants.map((cv) => ({
        colorName: cv.colorName || '',
        colorHex: cv.colorHex || '#1A1A1A',
        images: Array.isArray(cv.images) ? cv.images.slice(0, 2) : [],
      }))
    : [],
});

export const getRecentlyViewed = (excludeProductId = null) => {
  try {
    const raw = localStorage.getItem(RECENTLY_VIEWED_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];

    return parsed
      .filter(isValidRecentEntry)
      .filter(
        (item) =>
          !excludeProductId || String(item._id) !== String(excludeProductId)
      )
      .slice(0, MAX_RECENTLY_VIEWED);
  } catch {
    return [];
  }
};

export const syncRecentlyViewedWithCatalog = (
  liveProducts = [],
  excludeProductId = null
) => {
  const cachedAll = getRecentlyViewed();
  if (!Array.isArray(liveProducts)) {
    return getRecentlyViewed(excludeProductId);
  }

  const byId = new Map();
  const bySlug = new Map();
  liveProducts.forEach((prod) => {
    if (!prod || !prod._id) return;
    byId.set(String(prod._id), prod);
    if (prod.slug) {
      bySlug.set(String(prod.slug).toLowerCase(), prod);
    }
  });

  const cleanedAll = [];
  const seenIds = new Set();

  cachedAll.forEach((cached) => {
    const live =
      byId.get(String(cached._id)) ||
      (cached.slug ? bySlug.get(String(cached.slug).toLowerCase()) : null);
    if (!live) return;
    const idKey = String(live._id);
    if (seenIds.has(idKey)) return;
    seenIds.add(idKey);
    cleanedAll.push(buildRecentEntry(live));
  });

  const trimmedAll = cleanedAll.slice(0, MAX_RECENTLY_VIEWED);
  try {
    localStorage.setItem(RECENTLY_VIEWED_KEY, JSON.stringify(trimmedAll));
  } catch {
    // Ignore storage errors
  }

  return trimmedAll.filter(
    (item) =>
      !excludeProductId || String(item._id) !== String(excludeProductId)
  );
};

export const recordRecentlyViewed = (product) => {
  if (!product || !product._id || !product.slug) return [];

  const entry = buildRecentEntry(product);

  try {
    const existing = getRecentlyViewed();
    const updated = [
      entry,
      ...existing.filter((item) => String(item._id) !== String(entry._id)),
    ].slice(0, MAX_RECENTLY_VIEWED);

    localStorage.setItem(RECENTLY_VIEWED_KEY, JSON.stringify(updated));
    return updated;
  } catch {
    return [entry];
  }
};
