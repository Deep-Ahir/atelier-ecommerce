const slugify = require('slugify');
const Category = require('../models/Category');
const Product = require('../models/Product');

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
      .sort({ parentDepartment: 1, name: 1 })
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

    const enriched = categories.map((cat) => ({
      ...cat,
      productCount:
        countMap.get(`${cat.parentDepartment}::${cat.name.toLowerCase()}`) || 0,
    }));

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
    const { name, parentDepartment, description } = req.body;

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

    const category = await Category.create({
      name: trimmedName,
      slug,
      parentDepartment,
      description: description ? String(description).trim() : '',
    });

    res.status(201).json({
      success: true,
      category: { ...category.toObject(), productCount: 0 },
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
  deleteCategory,
};
