const HeroSlide = require('../models/HeroSlide');
const {
  uploadBufferToCloudinary,
  deleteFromCloudinary,
} = require('../config/cloudinary');

const DEFAULT_HERO_SLIDES = [
  {
    eyebrow: 'EXPLORE',
    title: 'T-SHIRTS',
    subtitle: 'OVERSIZED | RELAXED | FITTED',
    imageUrl:
      'https://images.unsplash.com/photo-1539109136881-3be0616acf4b?auto=format&fit=crop&w=2000&q=85',
    linkUrl: '/catalog?category=Shirts',
    order: 1,
    isActive: true,
  },
  {
    eyebrow: 'EXPLORE',
    title: 'SHIRTS',
    subtitle: 'LINEN | STRUCTURED | TAILORED',
    imageUrl:
      'https://images.unsplash.com/photo-1617137968427-85924c800a22?auto=format&fit=crop&w=2000&q=85',
    linkUrl: '/catalog?gender=Men&category=Shirts',
    order: 2,
    isActive: true,
  },
  {
    eyebrow: 'EXPLORE',
    title: 'BOTTOMS',
    subtitle: 'PLEATED | WIDE-LEG | VIRGIN WOOL',
    imageUrl:
      'https://images.unsplash.com/photo-1490481651871-ab68de25d43d?auto=format&fit=crop&w=2000&q=85',
    linkUrl: '/catalog?category=Trousers',
    order: 3,
    isActive: true,
  },
  {
    eyebrow: 'EXPLORE',
    title: 'ACCESSORIES',
    subtitle: 'CALFSKIN | CASHMERE SCARVES | SILK',
    imageUrl:
      'https://images.unsplash.com/photo-1558769132-cb1aea458c5e?auto=format&fit=crop&w=2000&q=85',
    linkUrl: '/catalog?category=Accessories',
    order: 4,
    isActive: true,
  },
  {
    eyebrow: 'EXPLORE',
    title: 'SNEAKERS',
    subtitle: 'ARCHITECTURAL | MINIMAL | EVERY SEASON',
    imageUrl:
      'https://images.unsplash.com/photo-1445205170230-053b83016050?auto=format&fit=crop&w=2000&q=85',
    linkUrl: '/catalog',
    order: 5,
    isActive: true,
  },
];

const ensureDefaultHeroSlides = async () => {
  const count = await HeroSlide.countDocuments();
  if (count === 0) {
    await HeroSlide.insertMany(DEFAULT_HERO_SLIDES);
  }
};

// @desc    Get active hero slides sorted by display order (seeds 5 defaults if empty)
// @route   GET /api/hero-slides
// @access  Public
const getPublicHeroSlides = async (req, res, next) => {
  try {
    await ensureDefaultHeroSlides();
    const slides = await HeroSlide.find({ isActive: true }).sort({
      order: 1,
      createdAt: 1,
    });
    res.status(200).json({
      success: true,
      count: slides.length,
      slides,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all hero slides including inactive (Admin)
// @route   GET /api/hero-slides/admin
// @access  Private/Admin
const getAdminHeroSlides = async (req, res, next) => {
  try {
    await ensureDefaultHeroSlides();
    const slides = await HeroSlide.find({}).sort({ order: 1, createdAt: 1 });
    res.status(200).json({
      success: true,
      count: slides.length,
      slides,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Create a new hero slide
// @route   POST /api/hero-slides
// @access  Private/Admin
const createHeroSlide = async (req, res, next) => {
  try {
    const { eyebrow, title, subtitle, imageUrl, linkUrl, order, isActive } =
      req.body;

    if (!title || !String(title).trim()) {
      res.status(400);
      throw new Error('Slide headline title is required');
    }

    let resolvedImageUrl = String(imageUrl || '').trim();
    let resolvedPublicId = '';

    if (req.file) {
      const uploaded = await uploadBufferToCloudinary(
        req.file.buffer,
        'atelier/hero'
      );
      resolvedImageUrl = uploaded.url;
      resolvedPublicId = uploaded.public_id || '';
    }

    if (!resolvedImageUrl) {
      res.status(400);
      throw new Error('Please upload an image or provide an image URL');
    }

    const slide = await HeroSlide.create({
      eyebrow: String(eyebrow || 'EXPLORE').trim() || 'EXPLORE',
      title: String(title).trim(),
      subtitle: String(subtitle || '').trim(),
      imageUrl: resolvedImageUrl,
      public_id: resolvedPublicId,
      linkUrl: String(linkUrl || '/catalog').trim() || '/catalog',
      order:
        order !== undefined && order !== '' && !Number.isNaN(Number(order))
          ? Number(order)
          : 0,
      isActive:
        isActive === undefined ? true : String(isActive) !== 'false' && Boolean(isActive),
    });

    res.status(201).json({
      success: true,
      slide,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update an existing hero slide
// @route   PUT /api/hero-slides/:id
// @access  Private/Admin
const updateHeroSlide = async (req, res, next) => {
  try {
    const slide = await HeroSlide.findById(req.params.id);
    if (!slide) {
      res.status(404);
      throw new Error('Hero slide not found');
    }

    const { eyebrow, title, subtitle, imageUrl, linkUrl, order, isActive } =
      req.body;

    if (eyebrow !== undefined) {
      slide.eyebrow = String(eyebrow || '').trim() || 'EXPLORE';
    }
    if (title !== undefined) {
      if (!String(title).trim()) {
        res.status(400);
        throw new Error('Slide headline title cannot be empty');
      }
      slide.title = String(title).trim();
    }
    if (subtitle !== undefined) {
      slide.subtitle = String(subtitle || '').trim();
    }
    if (linkUrl !== undefined) {
      slide.linkUrl = String(linkUrl || '/catalog').trim() || '/catalog';
    }
    if (order !== undefined && order !== '' && !Number.isNaN(Number(order))) {
      slide.order = Number(order);
    }
    if (isActive !== undefined) {
      slide.isActive =
        typeof isActive === 'boolean'
          ? isActive
          : String(isActive).toLowerCase() !== 'false';
    }

    if (req.file) {
      const uploaded = await uploadBufferToCloudinary(
        req.file.buffer,
        'atelier/hero'
      );
      if (slide.public_id) {
        await deleteFromCloudinary(slide.public_id).catch(() => {});
      }
      slide.imageUrl = uploaded.url;
      slide.public_id = uploaded.public_id || '';
    } else if (imageUrl !== undefined && String(imageUrl).trim()) {
      const nextUrl = String(imageUrl).trim();
      if (nextUrl !== slide.imageUrl && slide.public_id) {
        await deleteFromCloudinary(slide.public_id).catch(() => {});
        slide.public_id = '';
      }
      slide.imageUrl = nextUrl;
    }

    const updated = await slide.save();

    res.status(200).json({
      success: true,
      slide: updated,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete a hero slide
// @route   DELETE /api/hero-slides/:id
// @access  Private/Admin
const deleteHeroSlide = async (req, res, next) => {
  try {
    const slide = await HeroSlide.findById(req.params.id);
    if (!slide) {
      res.status(404);
      throw new Error('Hero slide not found');
    }

    if (slide.public_id) {
      await deleteFromCloudinary(slide.public_id).catch(() => {});
    }

    await slide.deleteOne();

    res.status(200).json({
      success: true,
      message: 'Hero slide deleted successfully',
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getPublicHeroSlides,
  getAdminHeroSlides,
  createHeroSlide,
  updateHeroSlide,
  deleteHeroSlide,
};
