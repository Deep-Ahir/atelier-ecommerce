const Razorpay = require('razorpay');

const getRazorpayInstance = () => {
  const { RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET } = process.env;
  if (!RAZORPAY_KEY_ID || !RAZORPAY_KEY_SECRET) {
    const err = new Error('Razorpay credentials are not configured');
    err.statusCode = 500;
    throw err;
  }

  return new Razorpay({
    key_id: RAZORPAY_KEY_ID,
    key_secret: RAZORPAY_KEY_SECRET,
  });
};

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
