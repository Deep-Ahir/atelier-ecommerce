const dotenv = require('dotenv');
const mongoose = require('mongoose');
const connectDB = require('./config/db');
const User = require('./models/User');
const Product = require('./models/Product');
const Order = require('./models/Order');
const Coupon = require('./models/Coupon');

dotenv.config();

const couponsData = [
  {
    code: 'ATELIER10',
    discountPercent: 10,
    minOrderAmount: 0,
    isActive: true,
    expiryDate: new Date('2027-12-31T23:59:59.000Z'),
  },
  {
    code: 'WELCOME15',
    discountPercent: 15,
    minOrderAmount: 5000,
    isActive: true,
    expiryDate: new Date('2027-12-31T23:59:59.000Z'),
  },
];

const productsData = [
  {
    title: 'Double-Faced Wool Cocoon Coat',
    slug: 'double-faced-wool-cocoon-coat',
    description:
      'Sculpted from double-faced virgin wool woven in Biella. Finished with invisible hand-rolled seams, a soft dropped shoulder, and concealed natural horn buttoning for effortless architectural drape.',
    compositionAndCare: '100% Double-Faced Virgin Wool (18.2 Micron). Dry clean only.',
    price: 34900,
    category: 'Outerwear',
    isFeatured: true,
    images: [
      {
        url: 'https://images.unsplash.com/photo-1539533018447-63fcce2678e3?auto=format&fit=crop&w=1200&q=85',
        public_id: '',
      },
      {
        url: 'https://images.unsplash.com/photo-1548624313-0396c75e4b1a?auto=format&fit=crop&w=1200&q=85',
        public_id: '',
      },
    ],
    variants: [
      { color: 'Charcoal Melange', colorHex: '#2B2B2B', size: 'XS', stock: 4 },
      { color: 'Charcoal Melange', colorHex: '#2B2B2B', size: 'S', stock: 7 },
      { color: 'Charcoal Melange', colorHex: '#2B2B2B', size: 'M', stock: 9 },
      { color: 'Charcoal Melange', colorHex: '#2B2B2B', size: 'L', stock: 5 },
      { color: 'Warm Camel', colorHex: '#C2A887', size: 'S', stock: 6 },
      { color: 'Warm Camel', colorHex: '#C2A887', size: 'M', stock: 8 },
      { color: 'Warm Camel', colorHex: '#C2A887', size: 'L', stock: 4 },
    ],
  },
  {
    title: 'Architectural Storm-Flap Trench Coat',
    slug: 'architectural-storm-flap-trench-coat',
    description:
      'Cut in an elongated A-line silhouette from tightly woven water-repellent organic cotton gabardine. Detailed with a deep storm yoke, tonal horn buckles, and pleated back vent.',
    compositionAndCare: '100% Organic Cotton Gabardine. Spot clean or dry clean.',
    price: 28500,
    category: 'Outerwear',
    isFeatured: true,
    images: [
      {
        url: 'https://images.unsplash.com/photo-1591047139829-d91aecb6caea?auto=format&fit=crop&w=1200&q=85',
        public_id: '',
      },
      {
        url: 'https://images.unsplash.com/photo-1544022613-e87ca75a784a?auto=format&fit=crop&w=1200&q=85',
        public_id: '',
      },
    ],
    variants: [
      { color: 'Sandstone', colorHex: '#D6CFC2', size: 'XS', stock: 5 },
      { color: 'Sandstone', colorHex: '#D6CFC2', size: 'S', stock: 10 },
      { color: 'Sandstone', colorHex: '#D6CFC2', size: 'M', stock: 11 },
      { color: 'Sandstone', colorHex: '#D6CFC2', size: 'L', stock: 6 },
      { color: 'Deep Olive', colorHex: '#4A4E3D', size: 'M', stock: 7 },
      { color: 'Deep Olive', colorHex: '#4A4E3D', size: 'L', stock: 5 },
      { color: 'Deep Olive', colorHex: '#4A4E3D', size: 'XL', stock: 3 },
    ],
  },
  {
    title: 'Sculpted Mockneck Cashmere Knit',
    slug: 'sculpted-mockneck-cashmere-knit',
    description:
      'Spun from 12-gauge Grade-A Mongolian cashmere in an understated boxy fit. Features fully fashioned raglan sleeves, a standing mock collar, and fine ribbed cuffs.',
    compositionAndCare: '100% Grade-A Mongolian Cashmere. Hand wash cold, dry flat.',
    price: 18900,
    category: 'Women',
    isFeatured: true,
    images: [
      {
        url: 'https://images.unsplash.com/photo-1576566588028-4147f3842f27?auto=format&fit=crop&w=1200&q=85',
        public_id: '',
      },
      {
        url: 'https://images.unsplash.com/photo-1434389677669-e08b4cac3105?auto=format&fit=crop&w=1200&q=85',
        public_id: '',
      },
    ],
    variants: [
      { color: 'Oatmeal Heather', colorHex: '#E3DDD3', size: 'XS', stock: 8 },
      { color: 'Oatmeal Heather', colorHex: '#E3DDD3', size: 'S', stock: 12 },
      { color: 'Oatmeal Heather', colorHex: '#E3DDD3', size: 'M', stock: 10 },
      { color: 'Oatmeal Heather', colorHex: '#E3DDD3', size: 'L', stock: 5 },
      { color: 'Espresso', colorHex: '#3B2F2F', size: 'S', stock: 6 },
      { color: 'Espresso', colorHex: '#3B2F2F', size: 'M', stock: 9 },
    ],
  },
  {
    title: 'Bias-Cut Mulberry Silk Slip Dress',
    slug: 'bias-cut-mulberry-silk-slip-dress',
    description:
      'Fluid midi slip dress cut on a true 45-degree bias from heavyweight 22-momme sandwashed mulberry silk. Subtle matte sheen with delicate French seams and adjustable rouleau straps.',
    compositionAndCare: '100% 22-Momme Mulberry Silk. Dry clean only.',
    price: 21400,
    category: 'Women',
    isFeatured: false,
    images: [
      {
        url: 'https://images.unsplash.com/photo-1595777457583-95e059d581b8?auto=format&fit=crop&w=1200&q=85',
        public_id: '',
      },
      {
        url: 'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=1200&q=85',
        public_id: '',
      },
    ],
    variants: [
      { color: 'Ivory Alabaster', colorHex: '#F3EFE6', size: 'XS', stock: 6 },
      { color: 'Ivory Alabaster', colorHex: '#F3EFE6', size: 'S', stock: 9 },
      { color: 'Ivory Alabaster', colorHex: '#F3EFE6', size: 'M', stock: 8 },
      { color: 'Obsidian', colorHex: '#1A1A1A', size: 'S', stock: 7 },
      { color: 'Obsidian', colorHex: '#1A1A1A', size: 'M', stock: 10 },
      { color: 'Obsidian', colorHex: '#1A1A1A', size: 'L', stock: 4 },
    ],
  },
  {
    title: 'Relaxed Tailored Virgin Wool Trousers',
    slug: 'relaxed-tailored-virgin-wool-trousers',
    description:
      'Wide-leg double-pleated trousers engineered for clean vertical movement. Cut from breathable high-twist Italian virgin wool with an extended waistband tab and horn button closure.',
    compositionAndCare: '100% High-Twist Virgin Wool; Cupro lining. Dry clean only.',
    price: 14200,
    category: 'Men',
    isFeatured: false,
    images: [
      {
        url: 'https://images.unsplash.com/photo-1594938298603-c8148c4dae35?auto=format&fit=crop&w=1200&q=85',
        public_id: '',
      },
      {
        url: 'https://images.unsplash.com/photo-1507679799987-c73779587ccf?auto=format&fit=crop&w=1200&q=85',
        public_id: '',
      },
    ],
    variants: [
      { color: 'Slate Charcoal', colorHex: '#333638', size: 'S', stock: 8 },
      { color: 'Slate Charcoal', colorHex: '#333638', size: 'M', stock: 14 },
      { color: 'Slate Charcoal', colorHex: '#333638', size: 'L', stock: 11 },
      { color: 'Slate Charcoal', colorHex: '#333638', size: 'XL', stock: 5 },
      { color: 'Warm Taupe', colorHex: '#9C8F80', size: 'M', stock: 7 },
      { color: 'Warm Taupe', colorHex: '#9C8F80', size: 'L', stock: 6 },
    ],
  },
  {
    title: 'Structured Merino Knit Overshirt',
    slug: 'structured-merino-knit-overshirt',
    description:
      'Bridge tailoring and knitwear with this dense Milano-stitch extra-fine merino overshirt. Designed with a sharp shirt collar, tonal corozo nut buttons, and concealed welt pockets.',
    compositionAndCare: '100% Extra-Fine Merino Wool. Cold gentle hand wash or dry clean.',
    price: 15800,
    category: 'Men',
    isFeatured: true,
    images: [
      {
        url: 'https://images.unsplash.com/photo-1617137968427-85924c800a22?auto=format&fit=crop&w=1200&q=85',
        public_id: '',
      },
      {
        url: 'https://images.unsplash.com/photo-1552374196-1ab2a1c593e8?auto=format&fit=crop&w=1200&q=85',
        public_id: '',
      },
    ],
    variants: [
      { color: 'Midnight Navy', colorHex: '#1D2636', size: 'S', stock: 6 },
      { color: 'Midnight Navy', colorHex: '#1D2636', size: 'M', stock: 12 },
      { color: 'Midnight Navy', colorHex: '#1D2636', size: 'L', stock: 9 },
      { color: 'Midnight Navy', colorHex: '#1D2636', size: 'XL', stock: 4 },
      { color: 'Stone Grey', colorHex: '#ABA8A2', size: 'M', stock: 8 },
      { color: 'Stone Grey', colorHex: '#ABA8A2', size: 'L', stock: 6 },
    ],
  },
  {
    title: 'Organic Peruvian Pima Cotton Tee',
    slug: 'organic-peruvian-pima-cotton-tee',
    description:
      'An elevated everyday foundation crafted from 260gsm interlock-knit Peruvian Pima cotton. Mercerized for a crisp drape and subtle luster with a reinforced collar rib.',
    compositionAndCare: '100% Organic Peruvian Pima Cotton. Machine wash cold gentle.',
    price: 4800,
    category: 'Essentials',
    isFeatured: false,
    images: [
      {
        url: 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=1200&q=85',
        public_id: '',
      },
      {
        url: 'https://images.unsplash.com/photo-1583743814966-8936f5b7be1a?auto=format&fit=crop&w=1200&q=85',
        public_id: '',
      },
    ],
    variants: [
      { color: 'Chalk White', colorHex: '#F7F5F0', size: 'XS', stock: 12 },
      { color: 'Chalk White', colorHex: '#F7F5F0', size: 'S', stock: 18 },
      { color: 'Chalk White', colorHex: '#F7F5F0', size: 'M', stock: 20 },
      { color: 'Chalk White', colorHex: '#F7F5F0', size: 'L', stock: 15 },
      { color: 'Carbon Black', colorHex: '#1A1A1A', size: 'S', stock: 14 },
      { color: 'Carbon Black', colorHex: '#1A1A1A', size: 'M', stock: 18 },
      { color: 'Carbon Black', colorHex: '#1A1A1A', size: 'L', stock: 12 },
    ],
  },
  {
    title: 'Heavyweight Organic Linen Camp Shirt',
    slug: 'heavyweight-organic-linen-camp-shirt',
    description:
      'Woven from Belgian flax linen enzyme-washed for immediate softness and breathability. Features a relaxed camp collar, mother-of-pearl buttons, and straight split hem.',
    compositionAndCare: '100% Organic Belgian Linen. Machine wash cold or dry clean.',
    price: 9400,
    category: 'Essentials',
    isFeatured: false,
    images: [
      {
        url: 'https://images.unsplash.com/photo-1596755094514-f87e34085b2c?auto=format&fit=crop&w=1200&q=85',
        public_id: '',
      },
      {
        url: 'https://images.unsplash.com/photo-1602810318383-e386cc2a3ccf?auto=format&fit=crop&w=1200&q=85',
        public_id: '',
      },
    ],
    variants: [
      { color: 'Unbleached Ecru', colorHex: '#EAE4D7', size: 'XS', stock: 6 },
      { color: 'Unbleached Ecru', colorHex: '#EAE4D7', size: 'S', stock: 11 },
      { color: 'Unbleached Ecru', colorHex: '#EAE4D7', size: 'M', stock: 13 },
      { color: 'Unbleached Ecru', colorHex: '#EAE4D7', size: 'L', stock: 9 },
      { color: 'Sage Mist', colorHex: '#8E9788', size: 'M', stock: 8 },
      { color: 'Sage Mist', colorHex: '#8E9788', size: 'L', stock: 7 },
      { color: 'Sage Mist', colorHex: '#8E9788', size: 'XL', stock: 4 },
    ],
  },
];

const importData = async () => {
  try {
    await connectDB();

    await Order.deleteMany({});
    await Product.deleteMany({});
    await User.deleteMany({});
    await Coupon.deleteMany({});
    await Coupon.deleteMany({});

    const adminUser = await User.create({
      name: 'Atelier Admin',
      email: 'deep@atelier.in',
      password: 'deep@0826',
      role: 'admin',
    });

    const createdProducts = await Product.insertMany(productsData);
    const createdCoupons = await Coupon.insertMany(couponsData);

    console.log(`Seeded admin user: ${adminUser.email} (role: ${adminUser.role})`);
    console.log(`Seeded ${createdProducts.length} luxury products`);
    console.log(`Seeded ${createdCoupons.length} promo coupons`);

    await mongoose.connection.close();
    process.exit(0);
  } catch (error) {
    console.error(`Seeder error: ${error.message}`);
    process.exit(1);
  }
};

const destroyData = async () => {
  try {
    await connectDB();

    await Order.deleteMany({});
    await Product.deleteMany({});
    await User.deleteMany({});
    await Coupon.deleteMany({});

    console.log('Database cleared successfully');
    await mongoose.connection.close();
    process.exit(0);
  } catch (error) {
    console.error(`Seeder destroy error: ${error.message}`);
    process.exit(1);
  }
};

if (process.argv[2] === '-d') {
  destroyData();
} else {
  importData();
}
