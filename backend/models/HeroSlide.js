const mongoose = require('mongoose');

const heroSlideSchema = new mongoose.Schema(
  {
    eyebrow: {
      type: String,
      default: 'EXPLORE',
      trim: true,
    },
    title: {
      type: String,
      required: [true, 'Slide headline title is required'],
      trim: true,
    },
    subtitle: {
      type: String,
      default: '',
      trim: true,
    },
    imageUrl: {
      type: String,
      required: [true, 'Slide image URL is required'],
      trim: true,
    },
    public_id: {
      type: String,
      default: '',
      trim: true,
    },
    linkUrl: {
      type: String,
      required: [true, 'Target link URL is required'],
      trim: true,
      default: '/catalog',
    },
    order: {
      type: Number,
      default: 0,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('HeroSlide', heroSlideSchema);
