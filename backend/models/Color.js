const mongoose = require('mongoose');

const colorSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Color name is required'],
      trim: true,
      unique: true,
    },
    hex: {
      type: String,
      required: [true, 'Hex color code is required'],
      trim: true,
      uppercase: true,
      match: [/^#[0-9A-F]{6}$/i, 'Hex code must be a valid 6-digit hex (e.g. #1A1A1A)'],
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Color', colorSchema);
