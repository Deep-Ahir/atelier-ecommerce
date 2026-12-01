const { getRazorpayInstance } = require('../utils/razorpay');

// @desc    Create a Razorpay order
// @route   POST /api/payment/create-order
// @access  Private
const createRazorpayOrder = async (req, res, next) => {
  try {
    const { amount, currency = 'INR', receipt } = req.body;

    const numericAmount = Number(amount);
    if (!numericAmount || Number.isNaN(numericAmount) || numericAmount <= 0) {
      res.status(400);
      throw new Error('A valid positive amount in INR is required');
    }

    const razorpay = getRazorpayInstance();
    const options = {
      amount: Math.round(numericAmount * 100), // Convert INR to paise
      currency,
      receipt: receipt || `atelier_rcpt_${Date.now()}`,
    };

    const order = await razorpay.orders.create(options);

    res.status(201).json({
      success: true,
      order,
      keyId: process.env.RAZORPAY_KEY_ID,
    });
  } catch (error) {
    if (error.statusCode && typeof error.statusCode === 'number') {
      res.status(error.statusCode);
    }
    const message =
      error?.error?.description || error.message || 'Failed to create Razorpay order';
    next(new Error(message));
  }
};

module.exports = {
  createRazorpayOrder,
};
