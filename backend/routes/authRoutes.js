const express = require('express');
const {
  register,
  login,
  logout,
  getProfile,
  addAddress,
  toggleWishlist,
} = require('../controllers/authController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

router.post('/register', register);
router.post('/login', login);
router.post('/logout', logout);
router.get('/profile', protect, getProfile);
router.post('/address', protect, addAddress);
router.post('/wishlist', protect, toggleWishlist);

module.exports = router;
