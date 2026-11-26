const Coupon = require('../models/Coupon');

const formatINR = (amount) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(Number(amount) || 0);

const evaluateCoupon = async (rawCode, orderAmount) => {
  const normalizedCode = String(rawCode || '')
    .trim()
    .toUpperCase();

  if (!normalizedCode) {
    const err = new Error('Please enter a promo code');
    err.statusCode = 400;
    throw err;
  }

  const numericAmount = Number(orderAmount);
  if (Number.isNaN(numericAmount) || numericAmount <= 0) {
    const err = new Error('Order amount must be greater than zero');
    err.statusCode = 400;
    throw err;
  }

  const coupon = await Coupon.findOne({ code: normalizedCode });
  if (!coupon) {
    const err = new Error('Invalid promo code');
    err.statusCode = 404;
    throw err;
  }

  if (!coupon.isActive) {
    const err = new Error('This promo code is no longer active');
    err.statusCode = 400;
    throw err;
  }

  if (new Date(coupon.expiryDate) <= new Date()) {
    const err = new Error('This promo code has expired');
    err.statusCode = 400;
    throw err;
  }

  if (numericAmount < coupon.minOrderAmount) {
    const err = new Error(
      `Minimum order of ${formatINR(coupon.minOrderAmount)} required for ${coupon.code}`
    );
    err.statusCode = 400;
    throw err;
  }

  const discountAmount = Math.round(
    (numericAmount * coupon.discountPercent) / 100
  );
  const finalAmount = Math.max(0, numericAmount - discountAmount);

  return {
    coupon,
    discountAmount,
    finalAmount,
  };
};

// @desc    Validate a promo code against current order subtotal
// @route   POST /api/coupons/validate
// @access  Public
const validateCoupon = async (req, res, next) => {
  try {
    const { code, orderAmount, subtotal } = req.body;
    const amount = orderAmount !== undefined ? orderAmount : subtotal;

    const { coupon, discountAmount, finalAmount } = await evaluateCoupon(
      code,
      amount
    );

    res.status(200).json({
      success: true,
      coupon: {
        code: coupon.code,
        discountPercent: coupon.discountPercent,
        minOrderAmount: coupon.minOrderAmount,
        expiryDate: coupon.expiryDate,
      },
      discountAmount,
      finalAmount,
    });
  } catch (error) {
    if (error.statusCode) {
      res.status(error.statusCode);
    }
    next(error);
  }
};

module.exports = {
  evaluateCoupon,
  validateCoupon,
};
