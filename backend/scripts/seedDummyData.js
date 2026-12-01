const path = require('path');
const dotenv = require('dotenv');
const mongoose = require('mongoose');
const slugify = require('slugify');

// Load environment variables from backend/.env regardless of cwd
dotenv.config({ path: path.resolve(__dirname, '../.env') });

const Product = require('../models/Product');
const Order = require('../models/Order');
const User = require('../models/User');
const Category = require('../models/Category');
const Color = require('../models/Color');
const defaultCategories = require('../data/categories');
const defaultColors = require('../data/colors');

const STANDARD_SIZES = ['XS', 'S', 'M', 'L', 'XL'];

const buildVariantsForColors = (colorSpecs = [], stockPattern = [4, 8, 10, 7, 3]) => {
  const variants = [];
  colorSpecs.forEach((cv, cIdx) => {
    STANDARD_SIZES.forEach((size, sIdx) => {
      const baseStock = stockPattern[(sIdx + cIdx) % stockPattern.length];
      variants.push({
        color: cv.colorName,
        colorHex: cv.colorHex,
        size,
        stock: baseStock,
      });
    });
  });
  return variants;
};

const SEED_CATALOG = [
  // ======================== MEN (4 ITEMS) ========================
  {
    title: 'Architectural Overshirt',
    slug: 'architectural-overshirt',
    description:
      'Cut in a clean boxy silhouette from double-woven Italian cotton twill. Detailed with concealed corozo nut buttons, deep chest welt pockets, and felled interior seams for effortless layering.',
    compositionAndCare: '100% Organic Cotton Twill (310 GSM). Cold gentle wash, dry flat.',
    price: 4500,
    department: 'Men',
    category: 'Shirts',
    isFeatured: true,
    colorVariants: [
      {
        colorName: 'Midnight Navy',
        colorHex: '#1B2A4A',
        images: [
          'https://images.unsplash.com/photo-1617137968427-85924c800a22?auto=format&fit=crop&w=1200&q=85',
          'https://images.unsplash.com/photo-1507679799987-c73779587ccf?auto=format&fit=crop&w=1200&q=85',
        ],
      },
      {
        colorName: 'Slate Charcoal',
        colorHex: '#333638',
        images: [
          'https://images.unsplash.com/photo-1594938298603-c8148c4dae35?auto=format&fit=crop&w=1200&q=85',
          'https://images.unsplash.com/photo-1583743814966-8936f5b7be1a?auto=format&fit=crop&w=1200&q=85',
        ],
      },
      {
        colorName: 'Stone Sand',
        colorHex: '#D6CEC2',
        images: [
          'https://images.unsplash.com/photo-1552374196-1ab2a1c593e8?auto=format&fit=crop&w=1200&q=85',
          'https://images.unsplash.com/photo-1596755094514-f87e34085b2c?auto=format&fit=crop&w=1200&q=85',
        ],
      },
    ],
  },
  {
    title: 'Pleated Virgin Wool Trousers',
    slug: 'pleated-virgin-wool-trousers',
    description:
      'Relaxed-tapered trousers tailored from breathable high-twist Biella virgin wool. Features sharp twin front pleats, an extended horn-button waistband tab, and half-lined Cupro knee paneling.',
    compositionAndCare: '100% Virgin Wool; 100% Cupro lining. Dry clean only.',
    price: 5800,
    department: 'Men',
    category: 'Trousers',
    isFeatured: true,
    colorVariants: [
      {
        colorName: 'Obsidian',
        colorHex: '#141414',
        images: [
          'https://images.unsplash.com/photo-1624378439575-d8705ad7ae80?auto=format&fit=crop&w=1200&q=85',
          'https://images.unsplash.com/photo-1624835589323-442670703bc0?auto=format&fit=crop&w=1200&q=85',
        ],
      },
      {
        colorName: 'Espresso',
        colorHex: '#3B2F2F',
        images: [
          'https://images.unsplash.com/photo-1473966968600-fa801b869a1a?auto=format&fit=crop&w=1200&q=85',
          'https://images.unsplash.com/photo-1541099649105-f69ad21f3246?auto=format&fit=crop&w=1200&q=85',
        ],
      },
    ],
  },
  {
    title: 'Structured Cashmere Overcoat',
    slug: 'structured-cashmere-overcoat',
    description:
      'Full-length tailored overcoat crafted from brushed cashmere and superfine merino melange. Constructed with a softly roped shoulder, notched lapel, and deep single rear vent.',
    compositionAndCare: '85% Virgin Wool, 15% Mongolian Cashmere. Specialist dry clean.',
    price: 12500,
    department: 'Men',
    category: 'Outerwear',
    isFeatured: true,
    colorVariants: [
      {
        colorName: 'Camel',
        colorHex: '#B88B58',
        images: [
          'https://images.unsplash.com/photo-1591047139829-d91aecb6caea?auto=format&fit=crop&w=1200&q=85',
          'https://images.unsplash.com/photo-1552374196-1ab2a1c593e8?auto=format&fit=crop&w=1200&q=85',
        ],
      },
      {
        colorName: 'Charcoal',
        colorHex: '#2E3033',
        images: [
          'https://images.unsplash.com/photo-1544022613-e87ca75a784a?auto=format&fit=crop&w=1200&q=85',
          'https://images.unsplash.com/photo-1507679799987-c73779587ccf?auto=format&fit=crop&w=1200&q=85',
        ],
      },
    ],
  },
  {
    title: 'Supima Heavyweight Crewneck',
    slug: 'supima-heavyweight-crewneck',
    description:
      'Architectural jersey tee knitted from long-staple 280 GSM Supima cotton. Enzyme-washed for a dry, smooth handfeel with a compact ribbed collar that retains crisp structure.',
    compositionAndCare: '100% Extra-Long Staple Supima Cotton. Machine wash cold.',
    price: 2400,
    department: 'Men',
    category: 'Shirts',
    isFeatured: false,
    colorVariants: [
      {
        colorName: 'Alabaster White',
        colorHex: '#F4F2ED',
        images: [
          'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=1200&q=85',
          'https://images.unsplash.com/photo-1602810318383-e386cc2a3ccf?auto=format&fit=crop&w=1200&q=85',
        ],
      },
      {
        colorName: 'Obsidian',
        colorHex: '#141414',
        images: [
          'https://images.unsplash.com/photo-1583743814966-8936f5b7be1a?auto=format&fit=crop&w=1200&q=85',
          'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=1200&q=85',
        ],
      },
      {
        colorName: 'Olive Drab',
        colorHex: '#4A5240',
        images: [
          'https://images.unsplash.com/photo-1596755094514-f87e34085b2c?auto=format&fit=crop&w=1200&q=85',
          'https://images.unsplash.com/photo-1544022613-e87ca75a784a?auto=format&fit=crop&w=1200&q=85',
        ],
      },
    ],
  },

  // ======================= WOMEN (4 ITEMS) =======================
  {
    title: 'Grade-A Cashmere Turtleneck',
    slug: 'grade-a-cashmere-turtleneck',
    description:
      'Spun from 12-gauge Grade-A Mongolian cashmere with a sculptural folded collar and relaxed dropped shoulder. Fully fashioned seams minimize bulk and elevate everyday knitwear.',
    compositionAndCare: '100% Grade-A Mongolian Cashmere. Hand wash cold, dry flat.',
    price: 6900,
    department: 'Women',
    category: 'Knitwear',
    isFeatured: true,
    colorVariants: [
      {
        colorName: 'Oatmeal',
        colorHex: '#DDD5C7',
        images: [
          'https://images.unsplash.com/photo-1574201635302-388dd92a4c3f?auto=format&fit=crop&w=1200&q=85',
          'https://images.unsplash.com/photo-1434389677669-e08b4cac3105?auto=format&fit=crop&w=1200&q=85',
        ],
      },
      {
        colorName: 'Obsidian',
        colorHex: '#141414',
        images: [
          'https://images.unsplash.com/photo-1623183949963-0557c9532763?auto=format&fit=crop&w=1200&q=85',
          'https://images.unsplash.com/photo-1556821840-3a63f95609a7?auto=format&fit=crop&w=1200&q=85',
        ],
      },
      {
        colorName: 'Terracotta',
        colorHex: '#9E5A47',
        images: [
          'https://images.unsplash.com/photo-1581497396202-5645e76a3a8e?auto=format&fit=crop&w=1200&q=85',
          'https://images.unsplash.com/photo-1516762689617-e1cffcef479d?auto=format&fit=crop&w=1200&q=85',
        ],
      },
    ],
  },
  {
    title: 'Draped Silk-Wool Trench Coat',
    slug: 'draped-silk-wool-trench-coat',
    description:
      'Fluid belted trench tailored from a luminous Prato mulberry silk and fine wool gabardine. Features an oversized storm collar, welt pockets, and detachable tonal self-tie belt.',
    compositionAndCare: '68% Virgin Wool, 32% Mulberry Silk. Specialist dry clean.',
    price: 14200,
    department: 'Women',
    category: 'Outerwear',
    isFeatured: true,
    colorVariants: [
      {
        colorName: 'Warm Sand',
        colorHex: '#CBBBA0',
        images: [
          'https://images.unsplash.com/photo-1539533018447-63fcce2678e3?auto=format&fit=crop&w=1200&q=85',
          'https://images.unsplash.com/photo-1548624313-0396c75e4b1a?auto=format&fit=crop&w=1200&q=85',
        ],
      },
      {
        colorName: 'Midnight Navy',
        colorHex: '#1B2A4A',
        images: [
          'https://images.unsplash.com/photo-1539109136881-3be0616acf4b?auto=format&fit=crop&w=1200&q=85',
          'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=1200&q=85',
        ],
      },
    ],
  },
  {
    title: 'Tailored Wide-Leg Trousers',
    slug: 'tailored-wide-leg-trousers',
    description:
      'High-waisted tailored trousers cut with an elongated full-length leg and crisp pressed center creases. Woven from fluid virgin wool crepe with concealed hook-and-bar fastening.',
    compositionAndCare: '100% High-Twist Wool Crepe. Dry clean only.',
    price: 5400,
    department: 'Women',
    category: 'Trousers',
    isFeatured: false,
    colorVariants: [
      {
        colorName: 'Ivory',
        colorHex: '#F5F3EE',
        images: [
          'https://images.unsplash.com/photo-1506629082955-511b1aa562c8?auto=format&fit=crop&w=1200&q=85',
          'https://images.unsplash.com/photo-1588053255751-705cd8177935?auto=format&fit=crop&w=1200&q=85',
        ],
      },
      {
        colorName: 'Espresso',
        colorHex: '#3B2F2F',
        images: [
          'https://images.unsplash.com/photo-1594633312681-425c7b97ccd1?auto=format&fit=crop&w=1200&q=85',
          'https://images.unsplash.com/photo-1552902865-b72c031ac5ea?auto=format&fit=crop&w=1200&q=85',
        ],
      },
    ],
  },
  {
    title: 'Structured Merino Cardigan',
    slug: 'structured-merino-cardigan',
    description:
      'Dense Milano-stitch extra-fine Australian merino cardigan offering jacket-like architectural structure with knit comfort. Finished with tonal matte horn buttons and patch pockets.',
    compositionAndCare: '100% Extra-Fine Merino Wool (19.5 Micron). Dry clean or hand wash cold.',
    price: 6200,
    department: 'Women',
    category: 'Knitwear',
    isFeatured: true,
    colorVariants: [
      {
        colorName: 'Heather Grey',
        colorHex: '#8C8D8E',
        images: [
          'https://images.unsplash.com/photo-1620799140408-edc6dcb6d633?auto=format&fit=crop&w=1200&q=85',
          'https://images.unsplash.com/photo-1584030373081-f37b7bb4fa8e?auto=format&fit=crop&w=1200&q=85',
        ],
      },
      {
        colorName: 'Camel',
        colorHex: '#B88B58',
        images: [
          'https://images.unsplash.com/photo-1581497396202-5645e76a3a8e?auto=format&fit=crop&w=1200&q=85',
          'https://images.unsplash.com/photo-1566206091558-7f218b696731?auto=format&fit=crop&w=1200&q=85',
        ],
      },
    ],
  },
];

const seedDummyData = async () => {
  const resetOrders = process.argv.includes('--reset-orders');

  if (!process.env.MONGO_URI) {
    console.error('Error: MONGO_URI is not defined in backend/.env');
    process.exit(1);
  }

  try {
    const conn = await mongoose.connect(process.env.MONGO_URI, {
      dbName: 'atelier',
    });

    console.log(
      `Connected to MongoDB: ${conn.connection.host} (db: ${conn.connection.name})`
    );

    // 1. Ensure default categories & colors exist cleanly without removing admin customizations
    for (const cat of defaultCategories) {
      const catSlug = slugify(cat.name, { lower: true, strict: true });
      await Category.findOneAndUpdate(
        { parentDepartment: cat.parentDepartment, slug: catSlug },
        { $setOnInsert: { ...cat, slug: catSlug } },
        { upsert: true, new: true }
      );
    }
    for (const col of defaultColors) {
      await Color.findOneAndUpdate(
        { name: col.name },
        { $setOnInsert: col },
        { upsert: true, new: true }
      );
    }

    // 2. Clear existing Products cleanly
    const deletedProducts = await Product.deleteMany({});
    console.log(`Cleared ${deletedProducts.deletedCount} existing product(s).`);

    // 3. Optionally clear Orders if --reset-orders is passed
    if (resetOrders) {
      const deletedOrders = await Order.deleteMany({});
      console.log(
        `Cleared ${deletedOrders.deletedCount} existing order(s) (--reset-orders).`
      );
    }

    // 4. Strictly preserve all User accounts
    const preservedUsers = await User.find({})
      .select('email role')
      .lean();
    const adminEmails = preservedUsers
      .filter((u) => u.role === 'admin')
      .map((u) => u.email);

    // 5. Build schema-compliant product documents & insert
    const preparedDocs = SEED_CATALOG.map((item, idx) => {
      const allImages = [];
      const seenUrls = new Set();
      item.colorVariants.forEach((cv) => {
        cv.images.forEach((url) => {
          if (url && !seenUrls.has(url)) {
            seenUrls.add(url);
            allImages.push({ url, public_id: '' });
          }
        });
      });

      return {
        ...item,
        image: item.colorVariants[0]?.images?.[0] || '',
        colors: item.colorVariants.map((cv) => cv.colorName),
        images: allImages,
        variants: buildVariantsForColors(
          item.colorVariants,
          idx % 2 === 0 ? [4, 8, 10, 6, 3] : [5, 9, 7, 4, 2]
        ),
      };
    });

    const inserted = await Product.insertMany(preparedDocs);

    console.log(`\n--- Seeded ${inserted.length} Luxury Products ---`);
    for (const p of inserted) {
      const totalUnits = (p.variants || []).reduce((sum, v) => sum + v.stock, 0);
      console.log(
        `- [${p.department} | ${p.category}] ${p.title} — ₹${p.price.toLocaleString(
          'en-IN'
        )} | ${p.colorVariants.length} colors | ${p.variants.length} size variants (${totalUnits} units) | slug: ${p.slug}`
      );
    }

    console.log('\n--- Preserved Users ---');
    console.log(
      `- Total Users preserved: ${preservedUsers.length} (Admin(s): ${
        adminEmails.length ? adminEmails.join(', ') : 'none'
      })`
    );

    await mongoose.connection.close();
    console.log('\nMongoDB connection closed cleanly.');
    process.exit(0);
  } catch (error) {
    console.error(`Seeding failed: ${error.message}`);
    if (mongoose.connection.readyState !== 0) {
      await mongoose.connection.close();
    }
    process.exit(1);
  }
};

seedDummyData();
