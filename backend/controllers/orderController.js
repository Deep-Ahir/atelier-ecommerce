const crypto = require('crypto');
const Order = require('../models/Order');
const Product = require('../models/Product');
const { sendOrderEmail, sendAdminNewOrderEmail } = require('../utils/sendEmail');
const { generateInvoicePDF } = require('../utils/generateInvoicePDF');
const { evaluateCoupon } = require('./couponController');
const { getRazorpayInstance } = require('../utils/razorpay');
const {
  calculateEstimatedDelivery,
  DEFAULT_DELIVERY_WINDOW,
} = require('../utils/deliveryEstimate');

const escapeRegex = (str) => String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const dispatchOrderEmail = async ({ email, customerName, order, type }) => {
  try {
    let attachments = [];
    if (type === 'CONFIRMATION') {
      try {
        const pdfBuffer = await generateInvoicePDF(order);
        const orderIdShort = String(order._id || '').slice(-6).toUpperCase();
        attachments = [
          {
            filename: `ATELIER-Invoice-${orderIdShort}.pdf`,
            content: pdfBuffer,
            contentType: 'application/pdf',
          },
        ];
      } catch (pdfErr) {
        console.error(`[EMAIL_ERROR] Invoice PDF generation failed: ${pdfErr.message}`);
      }
    }

    const result = await sendOrderEmail({
      to: email,
      customerName,
      order,
      type,
      attachments,
    });

    if (result?.sent) {
      console.log(
        `[EMAIL_SENT] provider=${result.provider || 'unknown'} type=${type} orderId=${order._id} to=${email} messageId=${result.messageId}`
      );
    } else {
      console.error(
        `[EMAIL_ERROR] provider=${result?.provider || 'unknown'} type=${type} orderId=${order._id} to=${email} reason=${
          result?.error || result?.reason || 'Unknown delivery failure'
        }`
      );
    }
  } catch (emailErr) {
    console.error(
      `[EMAIL_ERROR] type=${type} orderId=${order._id} to=${email} error=${emailErr.message}`
    );
  }
};

const verifyRazorpaySignature = (orderId, paymentId, signature) => {
  const secret = process.env.RAZORPAY_KEY_SECRET;
  if (!secret || !orderId || !paymentId || !signature) {
    return false;
  }

  const expectedSignature = crypto
    .createHmac('sha256', secret)
    .update(`${orderId}|${paymentId}`)
    .digest('hex');

  const expectedBuffer = Buffer.from(expectedSignature, 'utf8');
  const actualBuffer = Buffer.from(signature, 'utf8');

  if (expectedBuffer.length !== actualBuffer.length) {
    return false;
  }

  return crypto.timingSafeEqual(expectedBuffer, actualBuffer);
};

// @desc    Verify payment / COD, create order, and decrement variant stock
// @route   POST /api/orders
// @access  Private
const createOrder = async (req, res, next) => {
  const decrementedVariants = [];

  try {
    const {
      items,
      shippingAddress,
      paymentMethod,
      razorpayOrderId,
      razorpayPaymentId,
      razorpaySignature,
      couponCode,
      estimatedDeliveryDate: providedDeliveryDate,
      deliveryWindow: providedDeliveryWindow,
    } = req.body;

    if (!Array.isArray(items) || items.length === 0) {
      res.status(400);
      throw new Error('Order must contain at least one item');
    }

    if (
      !shippingAddress ||
      !shippingAddress.fullName ||
      !shippingAddress.phone ||
      !shippingAddress.street ||
      !shippingAddress.city ||
      !shippingAddress.state ||
      !shippingAddress.pincode
    ) {
      res.status(400);
      throw new Error('Complete shipping address is required');
    }

    if (!['Razorpay', 'COD'].includes(paymentMethod)) {
      res.status(400);
      throw new Error('Payment method must be Razorpay or COD');
    }

    let paymentStatus = 'Pending';
    if (paymentMethod === 'Razorpay') {
      const isValid = verifyRazorpaySignature(
        razorpayOrderId,
        razorpayPaymentId,
        razorpaySignature
      );
      if (!isValid) {
        res.status(400);
        throw new Error('Invalid Razorpay payment signature');
      }
      paymentStatus = 'Paid';
    }

    const orderItems = [];
    let totalAmount = 0;

    for (const item of items) {
      const { product: productId, size, color, quantity } = item;
      const qty = Number(quantity);

      if (!productId || !size || !color || !qty || qty < 1) {
        res.status(400);
        throw new Error('Each item requires product, size, color, and valid quantity');
      }

      const product = await Product.findById(productId);
      if (!product) {
        res.status(404);
        throw new Error(`Product not found: ${productId}`);
      }

      const matchedVariant = product.variants.find(
        (v) =>
          v.size === size &&
          v.color.toLowerCase() === String(color).trim().toLowerCase()
      );

      if (!matchedVariant) {
        res.status(400);
        throw new Error(
          `Variant (${color} / ${size}) is unavailable for ${product.title}`
        );
      }

      const updated = await Product.findOneAndUpdate(
        {
          _id: product._id,
          variants: {
            $elemMatch: {
              _id: matchedVariant._id,
              stock: { $gte: qty },
            },
          },
        },
        {
          $inc: { 'variants.$.stock': -qty },
        },
        { new: true }
      );

      if (!updated) {
        res.status(400);
        throw new Error(
          `Insufficient stock for ${product.title} (${matchedVariant.color} / ${size})`
        );
      }

      decrementedVariants.push({
        productId: product._id,
        variantId: matchedVariant._id,
        qty,
      });

      orderItems.push({
        product: product._id,
        title: product.title,
        image: product.images?.[0]?.url || '',
        size,
        color: matchedVariant.color,
        quantity: qty,
        price: product.price,
      });

      totalAmount += product.price * qty;
    }

    let appliedCouponCode = '';
    let discountAmount = 0;

    if (couponCode && String(couponCode).trim()) {
      const { coupon, discountAmount: computedDiscount } = await evaluateCoupon(
        couponCode,
        totalAmount
      );
      appliedCouponCode = coupon.code;
      discountAmount = computedDiscount;
      totalAmount = Math.max(0, totalAmount - discountAmount);
    }

    const computedDelivery = calculateEstimatedDelivery(
      shippingAddress.pincode || shippingAddress.postalCode
    );
    const resolvedDeliveryDate =
      (providedDeliveryDate && String(providedDeliveryDate).trim()) ||
      computedDelivery.estimatedDeliveryDate;
    const resolvedDeliveryWindow =
      (providedDeliveryWindow && String(providedDeliveryWindow).trim()) ||
      computedDelivery.deliveryWindow ||
      DEFAULT_DELIVERY_WINDOW;

    const order = await Order.create({
      user: req.user._id,
      items: orderItems,
      shippingAddress,
      paymentMethod,
      paymentStatus,
      paidAt: paymentStatus === 'Paid' ? new Date() : null,
      razorpayOrderId: razorpayOrderId || '',
      razorpayPaymentId: razorpayPaymentId || '',
      orderStatus: 'Placed',
      estimatedDeliveryDate: resolvedDeliveryDate,
      deliveryWindow: resolvedDeliveryWindow,
      couponCode: appliedCouponCode,
      discountAmount,
      totalAmount,
    });

    await dispatchOrderEmail({
      email: req.user.email,
      customerName: req.user.name || shippingAddress.fullName,
      order,
      type: 'CONFIRMATION',
    });

    try {
      const adminAlertResult = await sendAdminNewOrderEmail({
        order,
        customerName: req.user.name || shippingAddress.fullName,
        customerEmail: req.user.email,
      });
      if (adminAlertResult?.sent) {
        console.log(
          `[ADMIN_EMAIL_SENT] provider=${adminAlertResult.provider || 'unknown'} orderId=${order._id} messageId=${adminAlertResult.messageId}`
        );
      } else {
        console.warn(
          `[ADMIN_EMAIL_SKIPPED] orderId=${order._id} reason=${
            adminAlertResult?.error || adminAlertResult?.reason || 'Not sent'
          }`
        );
      }
    } catch (adminEmailErr) {
      console.error(
        `[ADMIN_EMAIL_ERROR] orderId=${order._id} error=${adminEmailErr.message}`
      );
    }

    res.status(201).json({
      success: true,
      order,
    });
  } catch (error) {
    if (decrementedVariants.length > 0) {
      await Promise.allSettled(
        decrementedVariants.map((entry) =>
          Product.findOneAndUpdate(
            { _id: entry.productId, 'variants._id': entry.variantId },
            { $inc: { 'variants.$.stock': entry.qty } }
          )
        )
      );
    }
    next(error);
  }
};

// @desc    Get logged-in customer's order history
// @route   GET /api/orders/my-orders
// @access  Private
const getMyOrders = async (req, res, next) => {
  try {
    const orders = await Order.find({ user: req.user._id }).sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: orders.length,
      orders,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all orders (Admin)
// @route   GET /api/orders
// @access  Private/Admin
const getAllOrders = async (req, res, next) => {
  try {
    const orders = await Order.find({})
      .populate('user', 'name email')
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: orders.length,
      orders,
    });
  } catch (error) {
    next(error);
  }
};

const ORDER_STATUS_MAP = {
  placed: 'Placed',
  packed: 'Packed',
  shipped: 'Shipped',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
};

const PAYMENT_STATUS_MAP = {
  pending: 'Pending',
  paid: 'Paid',
  failed: 'Failed',
  refunded: 'Refunded',
  cancelled: 'Cancelled',
};

const restoreOrderVariantStock = async (order) => {
  await Promise.all(
    (order.items || []).map((item) =>
      Product.findOneAndUpdate(
        {
          _id: item.product,
          variants: {
            $elemMatch: {
              size: item.size,
              color: new RegExp(`^${escapeRegex(item.color)}$`, 'i'),
            },
          },
        },
        {
          $inc: { 'variants.$.stock': Number(item.quantity) || 0 },
        }
      )
    )
  );
};

const processOrderCancellation = async ({ order, emailOverride, nameOverride }) => {
  if (order.orderStatus === 'Cancelled') {
    return order;
  }

  // 1. Restore purchased variant stock (only once)
  await restoreOrderVariantStock(order);

  const wasPaid = String(order.paymentStatus || '').toUpperCase() === 'PAID';
  const isRazorpay = String(order.paymentMethod || '').toUpperCase() === 'RAZORPAY';
  const isCod = String(order.paymentMethod || '').toUpperCase() === 'COD';

  order.orderStatus = 'Cancelled';

  // 2. Payment / Refund handling
  if (isCod) {
    order.paymentStatus = 'Cancelled';
  } else if (isRazorpay && wasPaid && order.razorpayPaymentId) {
    try {
      const razorpayInstance = getRazorpayInstance();
      const refund = await razorpayInstance.payments.refund(
        order.razorpayPaymentId,
        {
          amount: Math.round((Number(order.totalAmount) || 0) * 100),
          notes: {
            orderId: order._id.toString(),
            reason: 'Order Cancelled',
          },
        }
      );
      order.refundId = refund?.id || '';
      order.refundStatus = 'INITIATED';
      order.paymentStatus = 'Refunded';
      order.refundedAt = new Date();
      console.log(
        `[REFUND_INITIATED] orderId=${order._id} paymentId=${order.razorpayPaymentId} refundId=${order.refundId}`
      );
    } catch (refundErr) {
      const errMsg =
        refundErr?.error?.description || refundErr?.message || 'Refund failed';
      order.refundStatus = 'FAILED';
      console.error(
        `[REFUND_ERROR] orderId=${order._id} paymentId=${order.razorpayPaymentId} error=${errMsg}`
      );
    }
  }

  const updatedOrder = await order.save();

  await dispatchOrderEmail({
    email: order.user?.email || emailOverride,
    customerName:
      order.user?.name || nameOverride || order.shippingAddress?.fullName,
    order: updatedOrder,
    type: 'CANCELLED',
  });

  return updatedOrder;
};

const applyAdminOrderUpdates = async ({
  orderId,
  orderStatus,
  paymentStatus,
  estimatedDeliveryDate,
  deliveryWindow,
}) => {
  const order = await Order.findById(orderId).populate('user', 'name email');
  if (!order) {
    const err = new Error('Order not found');
    err.statusCode = 404;
    throw err;
  }

  const previousStatus = order.orderStatus;

  if (orderStatus !== undefined) {
    const canonicalOrderStatus =
      ORDER_STATUS_MAP[String(orderStatus).trim().toLowerCase()];
    if (!canonicalOrderStatus) {
      const err = new Error(
        'Invalid orderStatus. Allowed: Placed, Packed, Shipped, Delivered, Cancelled'
      );
      err.statusCode = 400;
      throw err;
    }

    if (canonicalOrderStatus === 'Cancelled' && previousStatus !== 'Cancelled') {
      if (estimatedDeliveryDate !== undefined) {
        order.estimatedDeliveryDate = String(estimatedDeliveryDate || '').trim();
      }
      if (deliveryWindow !== undefined && String(deliveryWindow).trim()) {
        order.deliveryWindow = String(deliveryWindow).trim();
      }
      return await processOrderCancellation({ order });
    }

    order.orderStatus = canonicalOrderStatus;
  }

  if (paymentStatus !== undefined) {
    const canonicalPaymentStatus =
      PAYMENT_STATUS_MAP[String(paymentStatus).trim().toLowerCase()];
    if (!canonicalPaymentStatus) {
      const err = new Error(
        'Invalid paymentStatus. Allowed: Pending, Paid, Failed, Refunded, Cancelled'
      );
      err.statusCode = 400;
      throw err;
    }
    order.paymentStatus = canonicalPaymentStatus;
    if (canonicalPaymentStatus === 'Paid') {
      order.paidAt = order.paidAt || new Date();
    } else if (['Pending', 'Failed', 'Cancelled'].includes(canonicalPaymentStatus)) {
      order.paidAt = null;
    }
  } else if (
    String(order.orderStatus || '').toUpperCase() === 'DELIVERED' &&
    String(order.paymentMethod || '').toUpperCase() === 'COD' &&
    String(order.paymentStatus || '').toUpperCase() === 'PENDING'
  ) {
    // Auto-mark COD orders as Paid upon Delivery
    order.paymentStatus = 'Paid';
    order.paidAt = new Date();
  }

  if (estimatedDeliveryDate !== undefined) {
    order.estimatedDeliveryDate = String(estimatedDeliveryDate || '').trim();
  }

  if (deliveryWindow !== undefined && String(deliveryWindow).trim()) {
    order.deliveryWindow = String(deliveryWindow).trim();
  }

  const updatedOrder = await order.save();

  if (
    orderStatus !== undefined &&
    updatedOrder.orderStatus !== previousStatus &&
    ['Shipped', 'Delivered'].includes(updatedOrder.orderStatus)
  ) {
    await dispatchOrderEmail({
      email: order.user?.email,
      customerName: order.user?.name || updatedOrder.shippingAddress?.fullName,
      order: updatedOrder,
      type: 'STATUS_UPDATE',
    });
  }

  return updatedOrder;
};

// @desc    Update order status (Admin)
// @route   PUT /api/orders/:id/status
// @access  Private/Admin
const updateOrderStatus = async (req, res, next) => {
  try {
    const {
      orderStatus,
      paymentStatus,
      estimatedDeliveryDate,
      deliveryWindow,
    } = req.body;

    const updatedOrder = await applyAdminOrderUpdates({
      orderId: req.params.id,
      orderStatus,
      paymentStatus,
      estimatedDeliveryDate,
      deliveryWindow,
    });

    res.status(200).json({
      success: true,
      order: updatedOrder,
    });
  } catch (error) {
    if (error.statusCode) {
      res.status(error.statusCode);
    }
    next(error);
  }
};

// @desc    Update order payment status independently (Admin)
// @route   PUT /api/orders/:id/payment-status
// @access  Private/Admin
const updatePaymentStatus = async (req, res, next) => {
  try {
    const { paymentStatus } = req.body;
    if (paymentStatus === undefined) {
      res.status(400);
      throw new Error('paymentStatus is required');
    }

    const updatedOrder = await applyAdminOrderUpdates({
      orderId: req.params.id,
      paymentStatus,
    });

    res.status(200).json({
      success: true,
      order: updatedOrder,
    });
  } catch (error) {
    if (error.statusCode) {
      res.status(error.statusCode);
    }
    next(error);
  }
};

// @desc    Cancel customer's own order (only Placed or Packed) & restore variant stock
// @route   PUT /api/orders/:id/cancel
// @access  Private
const cancelOrder = async (req, res, next) => {
  try {
    const order = await Order.findById(req.params.id).populate(
      'user',
      'name email'
    );

    if (!order) {
      res.status(404);
      throw new Error('Order not found');
    }

    const orderOwnerId = order.user?._id
      ? order.user._id.toString()
      : order.user?.toString();

    if (orderOwnerId !== req.user._id.toString()) {
      res.status(403);
      throw new Error('Not authorized to cancel this order');
    }

    if (!['Placed', 'Packed'].includes(order.orderStatus)) {
      res.status(400);
      throw new Error(
        `Order cannot be cancelled once it is ${order.orderStatus}`
      );
    }

    const updatedOrder = await processOrderCancellation({
      order,
      emailOverride: req.user.email,
      nameOverride: req.user.name,
    });

    res.status(200).json({
      success: true,
      order: updatedOrder,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createOrder,
  getMyOrders,
  getAllOrders,
  updateOrderStatus,
  updatePaymentStatus,
  cancelOrder,
};
