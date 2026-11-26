const Color = require('../models/Color');

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// @desc    Get all luxury palette colors
// @route   GET /api/colors
// @access  Public
const getColors = async (req, res, next) => {
  try {
    const colors = await Color.find({}).sort({ createdAt: 1 }).lean();
    res.status(200).json({
      success: true,
      count: colors.length,
      colors,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Create a new color swatch
// @route   POST /api/colors
// @access  Private/Admin
const createColor = async (req, res, next) => {
  try {
    const { name, hex } = req.body;

    if (!name || !name.trim()) {
      res.status(400);
      throw new Error('Color name is required');
    }

    const cleanHex = String(hex || '').trim().toUpperCase();
    if (!/^#[0-9A-F]{6}$/.test(cleanHex)) {
      res.status(400);
      throw new Error('Please choose a valid hex color (e.g. #1A1A1A)');
    }

    const trimmedName = name.trim();
    const existing = await Color.findOne({
      name: new RegExp(`^${escapeRegex(trimmedName)}$`, 'i'),
    });

    if (existing) {
      res.status(400);
      throw new Error(`Color "${trimmedName}" already exists in the palette`);
    }

    const color = await Color.create({
      name: trimmedName,
      hex: cleanHex,
    });

    res.status(201).json({
      success: true,
      color,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete a color swatch
// @route   DELETE /api/colors/:id
// @access  Private/Admin
const deleteColor = async (req, res, next) => {
  try {
    const color = await Color.findById(req.params.id);
    if (!color) {
      res.status(404);
      throw new Error('Color not found');
    }

    await color.deleteOne();

    res.status(200).json({
      success: true,
      message: `Color "${color.name}" removed from palette`,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getColors,
  createColor,
  deleteColor,
};
