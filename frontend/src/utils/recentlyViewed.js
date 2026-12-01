export const RECENTLY_VIEWED_KEY = 'atelier_recently_viewed';
export const MAX_RECENTLY_VIEWED = 6;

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

export const recordRecentlyViewed = (product) => {
  if (!product || !product._id || !product.slug) return [];

  const entry = {
    _id: product._id,
    slug: product.slug,
    name: product.title || product.name || '',
    price: Number(product.price) || 0,
    category: product.category || '',
    image: resolvePrimaryImage(product),
    colorVariants: Array.isArray(product.colorVariants)
      ? product.colorVariants.map((cv) => ({
          colorName: cv.colorName || '',
          colorHex: cv.colorHex || '#1A1A1A',
          images: Array.isArray(cv.images) ? cv.images.slice(0, 2) : [],
        }))
      : [],
  };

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
