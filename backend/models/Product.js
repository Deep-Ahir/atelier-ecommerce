const mongoose = require('mongoose');
const slugify = require('slugify');

const variantSchema = new mongoose.Schema(
  {
    color: {
      type: String,
      required: [true, 'Variant color is required'],
      trim: true,
    },
    colorHex: {
      type: String,
      default: '',
      trim: true,
    },
    size: {
      type: String,
      required: [true, 'Variant size is required'],
      trim: true,
      uppercase: true,
    },
    stock: {
      type: Number,
      required: true,
      default: 0,
      min: [0, 'Stock cannot be negative'],
    },
  },
  { _id: true }
);

const imageSchema = new mongoose.Schema(
  {
    url: { type: String, required: true },
    public_id: { type: String, default: '' },
  },
  { _id: true }
);

const colorVariantSchema = new mongoose.Schema(
  {
    colorName: {
      type: String,
      required: [true, 'Color name is required'],
      trim: true,
    },
    colorHex: {
      type: String,
      required: [true, 'Color hex is required'],
      trim: true,
      default: '#1A1A1A',
    },
    images: [
      {
        type: String,
        required: true,
        trim: true,
      },
    ],
  },
  { _id: true }
);

const reviewSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    rating: {
      type: Number,
      required: [true, 'Rating is required'],
      min: [1, 'Rating must be between 1 and 5'],
      max: [5, 'Rating must be between 1 and 5'],
    },
    fitFeedback: {
      type: String,
      enum: ['Runs Small', 'True to Size', 'Runs Large'],
      required: [true, 'Fit feedback is required'],
    },
    comment: {
      type: String,
      required: [true, 'Review comment is required'],
      trim: true,
    },
  },
  { timestamps: true }
);

const productSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Product title is required'],
      trim: true,
    },
    slug: {
      type: String,
      unique: true,
      lowercase: true,
      trim: true,
    },
    description: {
      type: String,
      required: [true, 'Product description is required'],
    },
    compositionAndCare: {
      type: String,
      default: '',
    },
    price: {
      type: Number,
      required: [true, 'Product price in INR is required'],
      min: [0, 'Price cannot be negative'],
    },
    department: {
      type: String,
      enum: {
        values: ['Men', 'Women'],
        message: 'Department must strictly be Men or Women',
      },
      required: [true, 'Department (Men or Women) is required'],
      trim: true,
    },
    category: {
      type: String,
      required: [true, 'Product category is required'],
      trim: true,
    },
    isFeatured: {
      type: Boolean,
      default: false,
    },
    isNewInSpotlight: {
      type: Boolean,
      default: true,
    },
    showColorSwatch: {
      type: Boolean,
      default: true,
    },
    variants: [variantSchema],
    colorVariants: {
      type: [colorVariantSchema],
      default: [],
    },
    image: {
      type: String,
      default: '',
      trim: true,
    },
    colors: {
      type: [String],
      default: [],
    },
    images: [imageSchema],
    reviews: [reviewSchema],
    numReviews: {
      type: Number,
      default: 0,
    },
    averageRating: {
      type: Number,
      default: 0,
    },
  },
  {
    timestamps: true,
  }
);

productSchema.pre('validate', function (next) {
  if (this.title && (!this.slug || this.isModified('title'))) {
    this.slug = slugify(this.title, { lower: true, strict: true });
  }
  next();
});

module.exports = mongoose.model('Product', productSchema);
