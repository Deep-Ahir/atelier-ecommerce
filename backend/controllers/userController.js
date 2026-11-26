const mongoose = require('mongoose');
const User = require('../models/User');
const Product = require('../models/Product');

const syncLegacyAddresses = (user) => {
  if (
    (!user.savedAddresses || user.savedAddresses.length === 0) &&
    Array.isArray(user.addresses) &&
    user.addresses.length > 0
  ) {
    user.savedAddresses = user.addresses.map((a) => ({
      _id: a._id,
      fullName: a.fullName,
      phone: a.phone,
      street: a.street,
      city: a.city,
      state: a.state,
      pincode: a.pincode,
      isDefault: Boolean(a.isDefault),
    }));
  }
};

// @desc    Get logged-in user's populated wishlist
// @route   GET /api/users/wishlist
// @access  Private
const getWishlist = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id).populate('wishlist');
    if (!user) {
      res.status(404);
      throw new Error('User not found');
    }

    res.status(200).json({
      success: true,
      count: user.wishlist.length,
      wishlist: user.wishlist,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Toggle a product in logged-in user's wishlist
// @route   POST /api/users/wishlist/:productId
// @access  Private
const toggleWishlistItem = async (req, res, next) => {
  try {
    const { productId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(productId)) {
      res.status(400);
      throw new Error('Invalid product identifier');
    }

    const user = await User.findById(req.user._id);
    if (!user) {
      res.status(404);
      throw new Error('User not found');
    }

    const alreadySaved = user.wishlist.some(
      (id) => id.toString() === productId
    );

    if (alreadySaved) {
      user.wishlist = user.wishlist.filter(
        (id) => id.toString() !== productId
      );
    } else {
      const productExists = await Product.exists({ _id: productId });
      if (!productExists) {
        res.status(404);
        throw new Error('Product not found');
      }
      user.wishlist.push(productId);
    }

    await user.save();
    await user.populate('wishlist');

    res.status(200).json({
      success: true,
      saved: !alreadySaved,
      wishlist: user.wishlist,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Add a saved address to user profile
// @route   POST /api/users/addresses
// @access  Private
const addSavedAddress = async (req, res, next) => {
  try {
    const { fullName, phone, street, city, state, pincode, isDefault } =
      req.body;

    if (!fullName || !phone || !street || !city || !state || !pincode) {
      res.status(400);
      throw new Error('All address fields are required');
    }

    const user = await User.findById(req.user._id);
    if (!user) {
      res.status(404);
      throw new Error('User not found');
    }

    syncLegacyAddresses(user);

    const makeDefault =
      Boolean(isDefault) || user.savedAddresses.length === 0;
    if (makeDefault) {
      user.savedAddresses.forEach((addr) => {
        addr.isDefault = false;
      });
    }

    user.savedAddresses.push({
      fullName: String(fullName).trim(),
      phone: String(phone).trim(),
      street: String(street).trim(),
      city: String(city).trim(),
      state: String(state).trim(),
      pincode: String(pincode).trim(),
      isDefault: makeDefault,
    });

    user.addresses = user.savedAddresses;
    await user.save();

    res.status(201).json({
      success: true,
      savedAddresses: user.savedAddresses,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete a saved address from user profile
// @route   DELETE /api/users/addresses/:addressId
// @access  Private
const deleteSavedAddress = async (req, res, next) => {
  try {
    const { addressId } = req.params;
    const user = await User.findById(req.user._id);
    if (!user) {
      res.status(404);
      throw new Error('User not found');
    }

    syncLegacyAddresses(user);

    const target = user.savedAddresses.find(
      (addr) => addr._id.toString() === addressId
    );
    if (!target) {
      res.status(404);
      throw new Error('Saved address not found');
    }

    const wasDefault = Boolean(target.isDefault);
    user.savedAddresses = user.savedAddresses.filter(
      (addr) => addr._id.toString() !== addressId
    );

    if (wasDefault && user.savedAddresses.length > 0) {
      user.savedAddresses[0].isDefault = true;
    }

    user.addresses = user.savedAddresses;
    await user.save();

    res.status(200).json({
      success: true,
      savedAddresses: user.savedAddresses,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Set a saved address as default
// @route   PUT /api/users/addresses/:addressId/default
// @access  Private
const setDefaultSavedAddress = async (req, res, next) => {
  try {
    const { addressId } = req.params;
    const user = await User.findById(req.user._id);
    if (!user) {
      res.status(404);
      throw new Error('User not found');
    }

    syncLegacyAddresses(user);

    const exists = user.savedAddresses.some(
      (addr) => addr._id.toString() === addressId
    );
    if (!exists) {
      res.status(404);
      throw new Error('Saved address not found');
    }

    user.savedAddresses.forEach((addr) => {
      addr.isDefault = addr._id.toString() === addressId;
    });

    user.addresses = user.savedAddresses;
    await user.save();

    res.status(200).json({
      success: true,
      savedAddresses: user.savedAddresses,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getWishlist,
  toggleWishlistItem,
  addSavedAddress,
  deleteSavedAddress,
  setDefaultSavedAddress,
};
