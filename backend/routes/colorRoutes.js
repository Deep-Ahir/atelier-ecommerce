const express = require('express');
const {
  getColors,
  createColor,
  deleteColor,
} = require('../controllers/colorController');
const { protect, adminOnly } = require('../middleware/authMiddleware');

const router = express.Router();

router.get('/', getColors);
router.post('/', protect, adminOnly, createColor);
router.delete('/:id', protect, adminOnly, deleteColor);

module.exports = router;
