const express = require('express');
const {
  getWishlist,
  toggleWishlistItem,
  addSavedAddress,
  deleteSavedAddress,
  setDefaultSavedAddress,
} = require('../controllers/userController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

router.get('/wishlist', protect, getWishlist);
router.post('/wishlist/:productId', protect, toggleWishlistItem);

router.post('/addresses', protect, addSavedAddress);
router.delete('/addresses/:addressId', protect, deleteSavedAddress);
router.put('/addresses/:addressId/default', protect, setDefaultSavedAddress);

module.exports = router;
