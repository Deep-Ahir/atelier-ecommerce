const mongoose = require('mongoose');
const slugify = require('slugify');
const Product = require('../models/Product');
const Color = require('../models/Color');
const {
  uploadBufferToCloudinary,
  deleteFromCloudinary,
} = require('../config/cloudinary');

const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const parseJsonField = (value, fallback) => {
  if (value === undefined || value === null || value === '') {
    return fallback;
  }
  if (typeof value === 'string') {
    return JSON.parse(value);
  }
  return value;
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

const resolveColorHex = (colorName, providedHex) => {
  const trimmedHex = typeof providedHex === 'string' ? providedHex.trim() : '';
  if (trimmedHex) return trimmedHex;
  const name = typeof colorName === 'string' ? colorName : '';
  for (const [pattern, hex] of COLOR_NAME_FALLBACKS) {
    if (pattern.test(name)) return hex;
  }
  return '#1A1A1A';
};

const getPaletteMap = async () => {
  const paletteDocs = await Color.find({}, 'name hex').lean();
  return new Map(paletteDocs.map((c) => [c.name.toLowerCase(), c.hex]));
};

const normalizeVariants = async (variants = [], existingPaletteMap = null) => {
  if (!Array.isArray(variants)) return [];
  const paletteMap = existingPaletteMap || (await getPaletteMap());
  return variants.map((v) => {
    const cleanColor = String(v.color || '').trim();
    const dbHex = paletteMap.get(cleanColor.toLowerCase());
    return {
      color: cleanColor,
      colorHex: resolveColorHex(cleanColor, v.colorHex || dbHex),
      size: String(v.size || '').trim().toUpperCase(),
      stock: Number(v.stock) || 0,
    };
  });
};

const normalizeColorVariants = async (
  colorVariants = [],
  files = [],
  existingPaletteMap = null
) => {
  if (!Array.isArray(colorVariants)) return [];
  const paletteMap = existingPaletteMap || (await getPaletteMap());

  const filesByColorIndex = new Map();
  for (const file of files || []) {
    const match = String(file.fieldname || '').match(/^colorImages_(\d+)$/);
    if (match) {
      const idx = Number(match[1]);
      if (!filesByColorIndex.has(idx)) filesByColorIndex.set(idx, []);
      filesByColorIndex.get(idx).push(file);
    }
  }

  const normalized = [];
  for (let i = 0; i < colorVariants.length; i += 1) {
    const raw = colorVariants[i] || {};
    const colorName = String(raw.colorName || raw.color || '').trim();
    if (!colorName) continue;

    const dbHex = paletteMap.get(colorName.toLowerCase());
    const colorHex = resolveColorHex(colorName, raw.colorHex || dbHex);

    let imgs = Array.isArray(raw.images)
      ? raw.images
          .map((item) => (typeof item === 'string' ? item.trim() : String(item?.url || '').trim()))
          .filter(Boolean)
      : [];

    const extraFiles = filesByColorIndex.get(i) || [];
    if (extraFiles.length > 0) {
      const uploaded = await Promise.all(
        extraFiles.map((f) => uploadBufferToCloudinary(f.buffer, 'atelier/products'))
      );
      imgs = [...imgs, ...uploaded.map((u) => u.url).filter(Boolean)];
    }

    // Deduplicate URLs per color while preserving order
    imgs = Array.from(new Set(imgs));

    normalized.push({
      colorName,
      colorHex,
      images: imgs,
    });
  }

  return normalized;
};

const deriveFallbackGallery = (colorVariants = []) => {
  const seen = new Set();
  const list = [];
  colorVariants.forEach((cv) => {
    (cv.images || []).forEach((url) => {
      if (url && !seen.has(url)) {
        seen.add(url);
        list.push({ url, public_id: '' });
      }
    });
  });
  return list;
};

// @desc    Upload multiple product images to Cloudinary (Admin)
// @route   POST /api/products/upload
// @access  Private/Admin
const uploadProductImages = async (req, res, next) => {
  try {
    if (!req.files || req.files.length === 0) {
      res.status(400);
      throw new Error('Please attach at least one image file');
    }

    const uploaded = await Promise.all(
      req.files.map((file) => uploadBufferToCloudinary(file.buffer, 'atelier/products'))
    );

    res.status(200).json({
      success: true,
      images: uploaded,
      urls: uploaded.map((img) => img.url),
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all products with filtering, search, and sorting
// @route   GET /api/products
// @access  Public
const getProducts = async (req, res, next) => {
  try {
    const {
      department,
      category,
      size,
      color,
      minPrice,
      maxPrice,
      sort,
      search,
      featured,
    } = req.query;

    const filter = {};

    if (department && department !== 'All') {
      filter.department = new RegExp(`^${escapeRegex(department.trim())}$`, 'i');
    }

    if (category && category !== 'All') {
      const trimmedCat = category.trim();
      if (!department && /^(Men|Women)$/i.test(trimmedCat)) {
        filter.department = new RegExp(`^${escapeRegex(trimmedCat)}$`, 'i');
      } else {
        filter.category = new RegExp(`^${escapeRegex(trimmedCat)}$`, 'i');
      }
    }

    if (featured === 'true') {
      filter.isFeatured = true;
    }

    const variantMatch = {};
    if (size) {
      variantMatch.size = size;
    }
    if (color) {
      variantMatch.color = new RegExp(`^${escapeRegex(color.trim())}$`, 'i');
    }
    if (Object.keys(variantMatch).length > 0) {
      filter.variants = { $elemMatch: variantMatch };
    }

    if (minPrice !== undefined || maxPrice !== undefined) {
      const priceQuery = {};
      if (minPrice !== undefined && minPrice !== '' && !Number.isNaN(Number(minPrice))) {
        priceQuery.$gte = Number(minPrice);
      }
      if (maxPrice !== undefined && maxPrice !== '' && !Number.isNaN(Number(maxPrice))) {
        priceQuery.$lte = Number(maxPrice);
      }
      if (Object.keys(priceQuery).length > 0) {
        filter.price = priceQuery;
      }
    }

    if (search && search.trim()) {
      const regex = new RegExp(escapeRegex(search.trim()), 'i');
      filter.$or = [
        { title: regex },
        { description: regex },
        { compositionAndCare: regex },
        { department: regex },
        { category: regex },
      ];
    }

    let sortOption = { createdAt: -1 };
    switch (sort) {
      case 'price_asc':
        sortOption = { price: 1 };
        break;
      case 'price_desc':
        sortOption = { price: -1 };
        break;
      case 'oldest':
        sortOption = { createdAt: 1 };
        break;
      case 'newest':
      default:
        sortOption = { createdAt: -1 };
        break;
    }

    const products = await Product.find(filter).sort(sortOption);

    res.status(200).json({
      success: true,
      count: products.length,
      products,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get product merchandising recommendations (Frequently Bought Together & You May Also Like)
// @route   GET /api/products/:id/recommendations
// @access  Public
const getProductRecommendations = async (req, res, next) => {
  try {
    const { id } = req.params;
    let currentProduct = null;

    if (mongoose.Types.ObjectId.isValid(id)) {
      currentProduct = await Product.findById(id).lean();
    }
    if (!currentProduct) {
      currentProduct = await Product.findOne({ slug: String(id || '').toLowerCase() }).lean();
    }

    if (!currentProduct) {
      res.status(404);
      throw new Error('Product not found');
    }

    const candidates = await Product.find({ _id: { $ne: currentProduct._id } })
      .sort({ isFeatured: -1, createdAt: -1 })
      .lean();

    const isInStock = (p) =>
      Array.isArray(p.variants) && p.variants.some((v) => Number(v.stock) > 0);

    const currentDept = String(currentProduct.department || '').trim().toLowerCase();
    const currentCat = String(currentProduct.category || '').trim().toLowerCase();

    // Score candidates for Frequently Bought Together:
    // Prefer same department + different category + in stock
    const fbtScored = candidates
      .map((p) => {
        const dept = String(p.department || '').trim().toLowerCase();
        const cat = String(p.category || '').trim().toLowerCase();
        const sameDept = Boolean(currentDept && dept === currentDept);
        const diffCat = Boolean(currentCat && cat !== currentCat);
        const inStock = isInStock(p);

        let score = 0;
        if (inStock) score += 100;
        if (sameDept) score += 40;
        if (diffCat) score += 30;
        if (p.isFeatured) score += 5;

        return { product: p, score, cat };
      })
      .sort((a, b) => b.score - a.score);

    const frequentlyBoughtTogether = [];
    const usedFbtIds = new Set();
    const usedFbtCats = new Set();

    // First pass: pick up to 2 complementary items with distinct categories
    for (const entry of fbtScored) {
      if (frequentlyBoughtTogether.length >= 2) break;
      if (!usedFbtCats.has(entry.cat)) {
        frequentlyBoughtTogether.push(entry.product);
        usedFbtIds.add(String(entry.product._id));
        usedFbtCats.add(entry.cat);
      }
    }

    // Second pass fallback if DB only has items from the same category
    if (frequentlyBoughtTogether.length < 2) {
      for (const entry of fbtScored) {
        if (frequentlyBoughtTogether.length >= 2) break;
        const pid = String(entry.product._id);
        if (!usedFbtIds.has(pid)) {
          frequentlyBoughtTogether.push(entry.product);
          usedFbtIds.add(pid);
        }
      }
    }

    // Score candidates for You May Also Like:
    // Prioritize matching category + department, then featured/newest fallback
    const ymalScored = candidates
      .map((p) => {
        const dept = String(p.department || '').trim().toLowerCase();
        const cat = String(p.category || '').trim().toLowerCase();
        const sameDept = Boolean(currentDept && dept === currentDept);
        const sameCat = Boolean(currentCat && cat === currentCat);
        const inStock = isInStock(p);
        const notInFbt = !usedFbtIds.has(String(p._id));

        let score = 0;
        if (sameCat && sameDept) score += 120;
        else if (sameCat) score += 80;
        else if (sameDept) score += 50;
        if (inStock) score += 20;
        if (p.isFeatured) score += 10;
        if (notInFbt) score += 30;

        return { product: p, score };
      })
      .sort((a, b) => b.score - a.score);

    const youMayAlsoLike = ymalScored.slice(0, 4).map((entry) => entry.product);

    res.status(200).json({
      success: true,
      frequentlyBoughtTogether,
      youMayAlsoLike,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get single product by slug (or ObjectId fallback)
// @route   GET /api/products/:slug
// @access  Public
const getProductBySlug = async (req, res, next) => {
  try {
    const { slug } = req.params;
    let product = await Product.findOne({ slug: slug.toLowerCase() });

    if (!product && mongoose.Types.ObjectId.isValid(slug)) {
      product = await Product.findById(slug);
    }

    if (!product) {
      res.status(404);
      throw new Error('Product not found');
    }

    res.status(200).json({
      success: true,
      product,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Create a new product (supports Cloudinary uploads or image URLs)
// @route   POST /api/products
// @access  Private/Admin
const createProduct = async (req, res, next) => {
  try {
    const {
      title,
      slug,
      description,
      compositionAndCare,
      price,
      department,
      category,
      isFeatured,
      isNewInSpotlight,
      showColorSwatch,
      variants,
      colorVariants,
      images,
      image,
      colors,
    } = req.body;

    if (!title || !description || price === undefined || !department || !category) {
      res.status(400);
      throw new Error('Title, description, price, department, and category are required');
    }

    if (!['Men', 'Women'].includes(department)) {
      res.status(400);
      throw new Error('Department must strictly be Men or Women');
    }

    const paletteMap = await getPaletteMap();

    let parsedVariants = [];
    try {
      parsedVariants = await normalizeVariants(
        parseJsonField(variants, []),
        paletteMap
      );
    } catch {
      res.status(400);
      throw new Error('Invalid variants format; expected JSON array');
    }

    let parsedColorVariants = [];
    try {
      parsedColorVariants = await normalizeColorVariants(
        parseJsonField(colorVariants, []),
        req.files || [],
        paletteMap
      );
    } catch {
      res.status(400);
      throw new Error('Invalid colorVariants format; expected JSON array');
    }

    let productImages = [];
    try {
      const bodyImages = parseJsonField(images, []);
      if (Array.isArray(bodyImages)) {
        productImages = bodyImages
          .map((img) =>
            typeof img === 'string'
              ? { url: img.trim(), public_id: '' }
              : { url: String(img?.url || '').trim(), public_id: img?.public_id || '' }
          )
          .filter((img) => img.url);
      }
    } catch {
      res.status(400);
      throw new Error('Invalid images format; expected JSON array');
    }

    const topLevelFiles = (req.files || []).filter(
      (f) => !/^colorImages_\d+$/.test(String(f.fieldname || ''))
    );
    if (topLevelFiles.length > 0) {
      const uploadedImages = await Promise.all(
        topLevelFiles.map((file) => uploadBufferToCloudinary(file.buffer, 'atelier/products'))
      );
      productImages = [...productImages, ...uploadedImages];
    }

    if (productImages.length === 0 && parsedColorVariants.length > 0) {
      productImages = deriveFallbackGallery(parsedColorVariants);
    }

    const fallbackPrimaryImage =
      String(image || '').trim() ||
      parsedColorVariants[0]?.images?.[0] ||
      productImages[0]?.url ||
      '';

    const parsedColors = parseJsonField(colors, []);

    const computedSlug = slug
      ? slugify(slug, { lower: true, strict: true })
      : slugify(title, { lower: true, strict: true });

    const product = await Product.create({
      title: title.trim(),
      slug: computedSlug,
      description,
      compositionAndCare: compositionAndCare || '',
      price: Number(price),
      department,
      category: category.trim(),
      isFeatured: isFeatured === true || isFeatured === 'true',
      isNewInSpotlight:
        isNewInSpotlight === undefined
          ? true
          : isNewInSpotlight === true || isNewInSpotlight === 'true',
      showColorSwatch:
        showColorSwatch === undefined
          ? true
          : showColorSwatch === true || showColorSwatch === 'true',
      variants: parsedVariants,
      colorVariants: parsedColorVariants,
      image: fallbackPrimaryImage,
      colors: Array.isArray(parsedColors) ? parsedColors : [],
      images: productImages,
    });

    res.status(201).json({
      success: true,
      product,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update a product
// @route   PUT /api/products/:id
// @access  Private/Admin
const updateProduct = async (req, res, next) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) {
      res.status(404);
      throw new Error('Product not found');
    }

    const {
      title,
      slug,
      description,
      compositionAndCare,
      price,
      department,
      category,
      isFeatured,
      isNewInSpotlight,
      showColorSwatch,
      variants,
      colorVariants,
      images,
      image,
      colors,
      replaceImages,
    } = req.body;

    if (title !== undefined) product.title = title.trim();
    if (slug !== undefined) {
      product.slug = slugify(slug, { lower: true, strict: true });
    } else if (title !== undefined) {
      product.slug = slugify(title, { lower: true, strict: true });
    }
    if (description !== undefined) product.description = description;
    if (compositionAndCare !== undefined) product.compositionAndCare = compositionAndCare;
    if (price !== undefined) product.price = Number(price);
    if (department !== undefined) {
      if (!['Men', 'Women'].includes(department)) {
        res.status(400);
        throw new Error('Department must strictly be Men or Women');
      }
      product.department = department;
    }
    if (category !== undefined) product.category = category.trim();
    if (isFeatured !== undefined) {
      product.isFeatured = isFeatured === true || isFeatured === 'true';
    }
    if (isNewInSpotlight !== undefined) {
      product.isNewInSpotlight =
        isNewInSpotlight === true || isNewInSpotlight === 'true';
    }
    if (showColorSwatch !== undefined) {
      product.showColorSwatch =
        showColorSwatch === true || showColorSwatch === 'true';
    }

    const paletteMap = await getPaletteMap();

    if (variants !== undefined) {
      try {
        product.variants = await normalizeVariants(
          parseJsonField(variants, []),
          paletteMap
        );
      } catch {
        res.status(400);
        throw new Error('Invalid variants format; expected JSON array');
      }
    }

    if (colorVariants !== undefined) {
      try {
        product.colorVariants = await normalizeColorVariants(
          parseJsonField(colorVariants, []),
          req.files || [],
          paletteMap
        );
      } catch {
        res.status(400);
        throw new Error('Invalid colorVariants format; expected JSON array');
      }
    }

    if (colors !== undefined) {
      const parsedColors = parseJsonField(colors, []);
      if (Array.isArray(parsedColors)) {
        product.colors = parsedColors;
      }
    }

    let nextImages = [...(product.images || [])];
    if (images !== undefined) {
      try {
        const bodyImages = parseJsonField(images, []);
        if (Array.isArray(bodyImages)) {
          nextImages = bodyImages
            .map((img) =>
              typeof img === 'string'
                ? { url: img.trim(), public_id: '' }
                : { url: String(img?.url || '').trim(), public_id: img?.public_id || '' }
            )
            .filter((img) => img.url);
        }
      } catch {
        res.status(400);
        throw new Error('Invalid images format; expected JSON array');
      }
    }

    const topLevelFiles = (req.files || []).filter(
      (f) => !/^colorImages_\d+$/.test(String(f.fieldname || ''))
    );
    if (topLevelFiles.length > 0) {
      const uploadedImages = await Promise.all(
        topLevelFiles.map((file) => uploadBufferToCloudinary(file.buffer, 'atelier/products'))
      );
      if (replaceImages === true || replaceImages === 'true') {
        nextImages = uploadedImages;
      } else {
        nextImages = [...nextImages, ...uploadedImages];
      }
    }

    if (
      (nextImages.length === 0 || (colorVariants !== undefined && images === undefined)) &&
      product.colorVariants?.length > 0
    ) {
      const derived = deriveFallbackGallery(product.colorVariants);
      if (derived.length > 0) {
        nextImages = derived;
      }
    }

    product.images = nextImages;

    if (image !== undefined) {
      product.image = String(image || '').trim();
    } else {
      product.image =
        product.colorVariants?.[0]?.images?.[0] ||
        nextImages[0]?.url ||
        product.image ||
        '';
    }

    const updatedProduct = await product.save();

    res.status(200).json({
      success: true,
      product: updatedProduct,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete a product
// @route   DELETE /api/products/:id
// @access  Private/Admin
const deleteProduct = async (req, res, next) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) {
      res.status(404);
      throw new Error('Product not found');
    }

    if (Array.isArray(product.images)) {
      await Promise.allSettled(
        product.images
          .filter((img) => img.public_id)
          .map((img) => deleteFromCloudinary(img.public_id))
      );
    }

    await product.deleteOne();

    res.status(200).json({
      success: true,
      message: 'Product deleted successfully',
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Add a verified fit review to a product
// @route   POST /api/products/:id/reviews
// @access  Private
const createProductReview = async (req, res, next) => {
  try {
    const { rating, fitFeedback, comment } = req.body;
    const numericRating = Number(rating);

    if (
      !numericRating ||
      Number.isNaN(numericRating) ||
      numericRating < 1 ||
      numericRating > 5
    ) {
      res.status(400);
      throw new Error('Please provide a rating between 1 and 5');
    }

    if (!['Runs Small', 'True to Size', 'Runs Large'].includes(fitFeedback)) {
      res.status(400);
      throw new Error(
        'Fit feedback must be Runs Small, True to Size, or Runs Large'
      );
    }

    if (!comment || !String(comment).trim()) {
      res.status(400);
      throw new Error('Please provide a brief review comment');
    }

    const product = await Product.findById(req.params.id);
    if (!product) {
      res.status(404);
      throw new Error('Product not found');
    }

    const alreadyReviewed = product.reviews.some(
      (r) => r.user.toString() === req.user._id.toString()
    );
    if (alreadyReviewed) {
      res.status(400);
      throw new Error('You have already submitted a review for this garment');
    }

    product.reviews.unshift({
      user: req.user._id,
      name: req.user.name,
      rating: numericRating,
      fitFeedback,
      comment: String(comment).trim(),
    });

    product.numReviews = product.reviews.length;
    const sumRatings = product.reviews.reduce((sum, r) => sum + r.rating, 0);
    product.averageRating = Number((sumRatings / product.numReviews).toFixed(1));

    await product.save();

    res.status(201).json({
      success: true,
      product,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getProducts,
  getProductBySlug,
  getProductRecommendations,
  createProduct,
  updateProduct,
  deleteProduct,
  createProductReview,
  uploadProductImages,
};
