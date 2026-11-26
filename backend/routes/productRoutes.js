const express = require('express');
const {
  getProducts,
  getProductBySlug,
  createProduct,
  updateProduct,
  deleteProduct,
  createProductReview,
} = require('../controllers/productController');
const { protect, adminOnly } = require('../middleware/authMiddleware');
const { upload } = require('../config/cloudinary');

const router = express.Router();

router
  .route('/')
  .get(getProducts)
  .post(protect, adminOnly, upload.array('images', 6), createProduct);

router.post('/:id/reviews', protect, createProductReview);
router.get('/:slug', getProductBySlug);

router
  .route('/:id')
  .put(protect, adminOnly, upload.array('images', 6), updateProduct)
  .delete(protect, adminOnly, deleteProduct);

module.exports = router;
