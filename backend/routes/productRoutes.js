const express = require('express');
const {
  getProducts,
  getProductBySlug,
  getProductRecommendations,
  createProduct,
  updateProduct,
  deleteProduct,
  createProductReview,
  uploadProductImages,
} = require('../controllers/productController');
const { protect, adminOnly } = require('../middleware/authMiddleware');
const { upload } = require('../config/cloudinary');

const router = express.Router();

router.post(
  '/upload',
  protect,
  adminOnly,
  upload.array('images', 10),
  uploadProductImages
);

router
  .route('/')
  .get(getProducts)
  .post(protect, adminOnly, upload.any(), createProduct);

router.post('/:id/reviews', protect, createProductReview);
router.get('/:id/recommendations', getProductRecommendations);
router.get('/:slug', getProductBySlug);

router
  .route('/:id')
  .put(protect, adminOnly, upload.any(), updateProduct)
  .delete(protect, adminOnly, deleteProduct);

module.exports = router;
