const express = require('express');
const {
  getPublicHeroSlides,
  getAdminHeroSlides,
  createHeroSlide,
  updateHeroSlide,
  deleteHeroSlide,
} = require('../controllers/heroController');
const { protect, adminOnly } = require('../middleware/authMiddleware');
const { upload } = require('../config/cloudinary');

const router = express.Router();

router.get('/', getPublicHeroSlides);
router.get('/admin', protect, adminOnly, getAdminHeroSlides);
router.post('/', protect, adminOnly, upload.single('image'), createHeroSlide);
router.put('/:id', protect, adminOnly, upload.single('image'), updateHeroSlide);
router.delete('/:id', protect, adminOnly, deleteHeroSlide);

module.exports = router;
