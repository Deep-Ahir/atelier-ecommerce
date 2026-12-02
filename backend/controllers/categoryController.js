const slugify = require('slugify');
const Category = require('../models/Category');
const Product = require('../models/Product');
const defaultCategories = require('../data/categories');
const {
  uploadBufferToCloudinary,
  deleteFromCloudinary,
} = require('../config/cloudinary');

const defaultMetaMap = new Map(
  defaultCategories.map((c) => [
    `${c.parentDepartment}::${slugify(c.name, { lower: true, strict: true })}`,
    c,
  ])
);

const inferCategoryGroup = (name = '') => {
  const lower = String(name).toLowerCase();
  if (/trouser|pant|chino|bottom|coat|jacket|trench|outerwear|blazer/.test(lower)) {
    return 'Bottomwear & Outerwear';
  }
  if (/accessor|bag|tote|scarf|belt|sunglass|hat|sneaker|shoe/.test(lower)) {
    return 'Accessories';
  }
  return 'Topwear';
};

// @desc    Get all categories (optionally filtered by ?department=Men|Women)
// @route   GET /api/categories
// @access  Public
const getCategories = async (req, res, next) => {
  try {
    const { department } = req.query;
    const filter = {};
    if (department && ['Men', 'Women'].includes(department)) {
      filter.parentDepartment = department;
    }

    const categories = await Category.find(filter)
      .sort({ parentDepartment: 1, displayOrder: 1, name: 1 })
      .lean();

    const productCounts = await Product.aggregate([
      {
        $group: {
          _id: {
            department: '$department',
            category: '$category',
          },
          count: { $sum: 1 },
        },
      },
    ]);

    const countMap = new Map();
    productCounts.forEach((row) => {
      const key = `${row._id.department || ''}::${(row._id.category || '').toLowerCase()}`;
      countMap.set(key, row.count);
    });

    const enriched = categories.map((cat) => {
      const fallback = defaultMetaMap.get(
        `${cat.parentDepartment}::${cat.slug || slugify(cat.name, { lower: true, strict: true })}`
      );
      return {
        ...cat,
        imageUrl: cat.imageUrl || fallback?.imageUrl || '',
        group: cat.group || fallback?.group || inferCategoryGroup(cat.name),
        displayOrder:
          typeof cat.displayOrder === 'number' && cat.displayOrder !== 0
            ? cat.displayOrder
            : fallback?.displayOrder || 0,
        productCount:
          countMap.get(`${cat.parentDepartment}::${cat.name.toLowerCase()}`) || 0,
      };
    });

    const grouped = {
      Men: enriched.filter((c) => c.parentDepartment === 'Men'),
      Women: enriched.filter((c) => c.parentDepartment === 'Women'),
    };

    res.status(200).json({
      success: true,
      count: enriched.length,
      categories: enriched,
      grouped,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Create a new dynamic sub-category under Men or Women
// @route   POST /api/categories
// @access  Private/Admin
const createCategory = async (req, res, next) => {
  try {
    const { name, parentDepartment, description, imageUrl, group, displayOrder } =
      req.body;

    if (!name || !name.trim()) {
      res.status(400);
      throw new Error('Category name is required');
    }

    if (!['Men', 'Women'].includes(parentDepartment)) {
      res.status(400);
      throw new Error('Parent department must strictly be Men or Women');
    }

    const trimmedName = name.trim();
    const slug = slugify(trimmedName, { lower: true, strict: true });

    const existing = await Category.findOne({
      parentDepartment,
      slug,
    });

    if (existing) {
      res.status(400);
      throw new Error(
        `Category "${trimmedName}" already exists under ${parentDepartment}`
      );
    }

    let resolvedImageUrl = String(imageUrl || '').trim();
    let resolvedPublicId = '';

    if (req.file) {
      const uploaded = await uploadBufferToCloudinary(
        req.file.buffer,
        'atelier/categories'
      );
      resolvedImageUrl = uploaded.url;
      resolvedPublicId = uploaded.public_id || '';
    }

    const category = await Category.create({
      name: trimmedName,
      slug,
      parentDepartment,
      description: description ? String(description).trim() : '',
      imageUrl: resolvedImageUrl,
      public_id: resolvedPublicId,
      group: String(group || '').trim() || inferCategoryGroup(trimmedName),
      displayOrder:
        displayOrder !== undefined &&
        displayOrder !== '' &&
        !Number.isNaN(Number(displayOrder))
          ? Number(displayOrder)
          : 0,
    });

    res.status(201).json({
      success: true,
      category: { ...category.toObject(), productCount: 0 },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update a category (cover image, group, displayOrder, description, name)
// @route   PUT /api/categories/:id
// @access  Private/Admin
const updateCategory = async (req, res, next) => {
  try {
    const category = await Category.findById(req.params.id);
    if (!category) {
      res.status(404);
      throw new Error('Category not found');
    }

    const { name, parentDepartment, description, imageUrl, group, displayOrder } =
      req.body;

    const nextDept =
      parentDepartment && ['Men', 'Women'].includes(parentDepartment)
        ? parentDepartment
        : category.parentDepartment;
    const nextName =
      name !== undefined && String(name).trim()
        ? String(name).trim()
        : category.name;
    const nextSlug = slugify(nextName, { lower: true, strict: true });

    if (
      nextDept !== category.parentDepartment ||
      nextSlug !== category.slug
    ) {
      const duplicate = await Category.findOne({
        _id: { $ne: category._id },
        parentDepartment: nextDept,
        slug: nextSlug,
      });
      if (duplicate) {
        res.status(400);
        throw new Error(
          `Category "${nextName}" already exists under ${nextDept}`
        );
      }
      category.parentDepartment = nextDept;
      category.name = nextName;
      category.slug = nextSlug;
    }

    if (description !== undefined) {
      category.description = String(description || '').trim();
    }
    if (group !== undefined && String(group).trim()) {
      category.group = String(group).trim();
    }
    if (
      displayOrder !== undefined &&
      displayOrder !== '' &&
      !Number.isNaN(Number(displayOrder))
    ) {
      category.displayOrder = Number(displayOrder);
    }

    if (req.file) {
      const uploaded = await uploadBufferToCloudinary(
        req.file.buffer,
        'atelier/categories'
      );
      if (category.public_id) {
        await deleteFromCloudinary(category.public_id).catch(() => {});
      }
      category.imageUrl = uploaded.url;
      category.public_id = uploaded.public_id || '';
    } else if (imageUrl !== undefined) {
      const cleanUrl = String(imageUrl || '').trim();
      if (cleanUrl !== category.imageUrl && category.public_id) {
        await deleteFromCloudinary(category.public_id).catch(() => {});
        category.public_id = '';
      }
      category.imageUrl = cleanUrl;
    }

    const updated = await category.save();

    res.status(200).json({
      success: true,
      category: updated,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Rename a Home Display Group across all matching categories
// @route   PUT /api/categories/rename-group
// @access  Private/Admin
const renameCategoryGroup = async (req, res, next) => {
  try {
    const oldGroup = String(req.body?.oldGroup || '').trim();
    const newGroup = String(req.body?.newGroup || '').trim();

    if (!oldGroup || !newGroup) {
      res.status(400);
      throw new Error('Both oldGroup and newGroup names are required');
    }

    if (oldGroup.toLowerCase() === newGroup.toLowerCase() && oldGroup === newGroup) {
      res.status(400);
      throw new Error('New group name must be different from current group name');
    }

    const categories = await Category.find({});
    let updatedCount = 0;

    for (const cat of categories) {
      const fallback = defaultMetaMap.get(
        `${cat.parentDepartment}::${cat.slug || slugify(cat.name, { lower: true, strict: true })}`
      );
      const effectiveGroup =
        cat.group || fallback?.group || inferCategoryGroup(cat.name);

      if (String(effectiveGroup).trim().toLowerCase() === oldGroup.toLowerCase()) {
        cat.group = newGroup;
        await cat.save();
        updatedCount += 1;
      }
    }

    res.status(200).json({
      success: true,
      oldGroup,
      newGroup,
      updatedCount,
      message: `Renamed "${oldGroup}" to "${newGroup}" across ${updatedCount} categor${updatedCount === 1 ? 'y' : 'ies'}.`,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete a category (blocked if products are currently assigned to it)
// @route   DELETE /api/categories/:id
// @access  Private/Admin
const deleteCategory = async (req, res, next) => {
  try {
    const category = await Category.findById(req.params.id);
    if (!category) {
      res.status(404);
      throw new Error('Category not found');
    }

    const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const assignedCount = await Product.countDocuments({
      department: category.parentDepartment,
      category: new RegExp(`^${escapeRegex(category.name)}$`, 'i'),
    });

    if (assignedCount > 0) {
      res.status(400);
      throw new Error(
        `Cannot delete "${category.name}" (${category.parentDepartment}): ${assignedCount} product(s) are currently assigned to this category. Reassign or remove them first.`
      );
    }

    if (category.public_id) {
      await deleteFromCloudinary(category.public_id).catch(() => {});
    }

    await category.deleteOne();

    res.status(200).json({
      success: true,
      message: `Category "${category.name}" (${category.parentDepartment}) removed`,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getCategories,
  createCategory,
  updateCategory,
  renameCategoryGroup,
  deleteCategory,
};
