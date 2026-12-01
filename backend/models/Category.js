const mongoose = require('mongoose');
const slugify = require('slugify');

const categorySchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Category name is required'],
      trim: true,
    },
    slug: {
      type: String,
      lowercase: true,
      trim: true,
    },
    parentDepartment: {
      type: String,
      enum: {
        values: ['Men', 'Women'],
        message: 'Parent department must be either Men or Women',
      },
      required: [true, 'Parent department (Men or Women) is required'],
    },
    description: {
      type: String,
      default: '',
      trim: true,
    },
    imageUrl: {
      type: String,
      default: '',
      trim: true,
    },
    public_id: {
      type: String,
      default: '',
      trim: true,
    },
    group: {
      type: String,
      default: 'Topwear',
      trim: true,
    },
    displayOrder: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true }
);

categorySchema.index({ parentDepartment: 1, slug: 1 }, { unique: true });

categorySchema.pre('validate', function (next) {
  if (this.name && (!this.slug || this.isModified('name'))) {
    this.slug = slugify(this.name, { lower: true, strict: true });
  }
  next();
});

module.exports = mongoose.model('Category', categorySchema);
