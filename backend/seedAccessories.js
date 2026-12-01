const path = require('path');
const dotenv = require('dotenv');
const mongoose = require('mongoose');
const slugify = require('slugify');

dotenv.config({ path: path.join(__dirname, '.env') });

const connectDB = require('./config/db');
const Category = require('./models/Category');
const Product = require('./models/Product');

const ACCESSORY_CATEGORIES = [
  {
    name: 'Accessories',
    parentDepartment: 'Men',
    group: 'Accessories',
    displayOrder: 5,
    imageUrl:
      'https://images.unsplash.com/photo-1624222247344-550fb60583dc?auto=format&fit=crop&w=900&q=85',
    description:
      'Bridle leather belts, Italian pebbled wallets, timepieces, and weekend luggage.',
  },
  {
    name: 'Accessories',
    parentDepartment: 'Women',
    group: 'Accessories',
    displayOrder: 6,
    imageUrl:
      'https://images.unsplash.com/photo-1584917865442-de89df76afd3?auto=format&fit=crop&w=900&q=85',
    description:
      'Structured calfskin totes, Grade-A cashmere scarves, waist belts, and Como silk.',
  },
];

const LUXURY_ACCESSORIES = [
  // Men — Accessories
  {
    title: 'Full-Grain Bridle Leather Belt',
    department: 'Men',
    category: 'Accessories',
    price: 4200,
    isFeatured: false,
    showColorSwatch: true,
    compositionAndCare:
      '100% Vegetable-Tanned Full-Grain Calfskin Leather • Brushed Solid Brass Buckle.',
    description:
      'Cut from full-grain vegetable-tanned bridle hide with burnished raw edges, fine tonal saddle stitching, and a minimal sand-cast brushed brass roller buckle.',
    colorVariants: [
      {
        colorName: 'Obsidian',
        colorHex: '#1A1A1A',
        images: [
          'https://images.unsplash.com/photo-1624222247344-550fb60583dc?auto=format&fit=crop&w=1200&q=85',
        ],
      },
      {
        colorName: 'Cognac',
        colorHex: '#6E3B23',
        images: [
          'https://images.unsplash.com/photo-1627123424574-724758594e93?auto=format&fit=crop&w=1200&q=85',
        ],
      },
    ],
    sizes: ['30', '32', '34', '36'],
    stockPerVariant: 10,
  },
  {
    title: 'Bi-Fold Pebbled Calfskin Wallet',
    department: 'Men',
    category: 'Accessories',
    price: 3800,
    isFeatured: false,
    showColorSwatch: false,
    compositionAndCare:
      '100% Italian Pebbled Calfskin Leather • 6 Card Slots & Full-Length Note Sleeve.',
    description:
      'Slim-profile bi-fold crafted in Tuscany from supple pebbled calfskin leather with hand-painted edge ink, discreet blind debossing, and six contoured card compartments.',
    colorVariants: [
      {
        colorName: 'Obsidian',
        colorHex: '#1A1A1A',
        images: [
          'https://images.unsplash.com/photo-1627123424574-724758594e93?auto=format&fit=crop&w=1200&q=85',
        ],
      },
    ],
    sizes: ['ONE SIZE'],
    stockPerVariant: 20,
  },
  {
    title: 'Structured Leather Weekender Holdall',
    department: 'Men',
    category: 'Accessories',
    price: 14500,
    isFeatured: true,
    showColorSwatch: false,
    compositionAndCare:
      'Full-Grain Tuscan Saddle Leather • Cotton Twill Lining & Detachable Shoulder Strap.',
    description:
      'Cabin-compliant weekender shaped from full-grain Tuscan saddle leather with rolled bridle grab handles, solid metal feet, and a spacious organic cotton twill interior.',
    colorVariants: [
      {
        colorName: 'Espresso',
        colorHex: '#3A2821',
        images: [
          'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=1200&q=85',
          'https://images.unsplash.com/photo-1525103504173-8dc1582c7430?auto=format&fit=crop&w=1200&q=85',
        ],
      },
    ],
    sizes: ['ONE SIZE'],
    stockPerVariant: 8,
  },
  {
    title: 'Minimalist Chronograph Dress Watch (40mm)',
    department: 'Men',
    category: 'Accessories',
    price: 12900,
    isFeatured: true,
    showColorSwatch: true,
    compositionAndCare:
      '316L Brushed Stainless Steel Case • Sapphire Crystal & Italian Calfskin Strap.',
    description:
      'Architectural 40mm dress watch featuring a sunray dial under anti-reflective sapphire crystal, baton indices, and a quick-release stitched Italian calfskin strap.',
    colorVariants: [
      {
        colorName: 'Obsidian',
        colorHex: '#1A1A1A',
        images: [
          'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=1200&q=85',
        ],
      },
      {
        colorName: 'Warm Sand',
        colorHex: '#D2C5B4',
        images: [
          'https://images.unsplash.com/photo-1524592094714-0f0654e20314?auto=format&fit=crop&w=1200&q=85',
        ],
      },
    ],
    sizes: ['ONE SIZE'],
    stockPerVariant: 12,
  },

  // Women — Accessories
  {
    title: 'Sculpted Calfskin Top-Handle Tote',
    department: 'Women',
    category: 'Accessories',
    price: 13800,
    isFeatured: true,
    showColorSwatch: true,
    compositionAndCare:
      'Smooth French Calfskin Leather • Suede Interior Lining & Magnetic Clasp.',
    description:
      'Structured geometric tote sculpted from smooth French box calfskin with softened gusset folds, suede interior slip pocket, and concealed magnetic top closure.',
    colorVariants: [
      {
        colorName: 'Alabaster',
        colorHex: '#EFECE6',
        images: [
          'https://images.unsplash.com/photo-1584917865442-de89df76afd3?auto=format&fit=crop&w=1200&q=85',
        ],
      },
      {
        colorName: 'Obsidian',
        colorHex: '#1A1A1A',
        images: [
          'https://images.unsplash.com/photo-1590874103328-eac38a683ce7?auto=format&fit=crop&w=1200&q=85',
        ],
      },
    ],
    sizes: ['ONE SIZE'],
    stockPerVariant: 10,
  },
  {
    title: 'Pure Grade-A Cashmere Fringed Scarf',
    department: 'Women',
    category: 'Accessories',
    price: 6400,
    isFeatured: false,
    showColorSwatch: true,
    compositionAndCare:
      '100% Inner Mongolian Grade-A Cashmere (200cm × 70cm). Dry clean only.',
    description:
      'Generously scaled shawl wrap spun from long-staple Inner Mongolian cashmere and softly brushed for warmth, weightless drape, and fine twisted fringe edges.',
    colorVariants: [
      {
        colorName: 'Warm Sand',
        colorHex: '#D2C5B4',
        images: [
          'https://images.unsplash.com/photo-1609803384069-19f3e5a70e75?auto=format&fit=crop&w=1200&q=85',
        ],
      },
      {
        colorName: 'Slate Grey',
        colorHex: '#7A7D80',
        images: [
          'https://images.unsplash.com/photo-1520903920243-00d872a2d1c9?auto=format&fit=crop&w=1200&q=85',
        ],
      },
    ],
    sizes: ['ONE SIZE'],
    stockPerVariant: 15,
  },
  {
    title: 'Slim Gold-Buckle Waist Belt',
    department: 'Women',
    category: 'Accessories',
    price: 3600,
    isFeatured: false,
    showColorSwatch: false,
    compositionAndCare:
      'Smooth Box Calfskin Leather • 18k Gold-Plated Minimalist Buckle.',
    description:
      'Refined narrow silhouette designed to cinch tailored coats, knitwear, and high-waisted trousers, completed with a sculpted 18k gold-plated pin buckle.',
    colorVariants: [
      {
        colorName: 'Espresso',
        colorHex: '#3A2821',
        images: [
          'https://images.unsplash.com/photo-1555494183-648c287e29bc?auto=format&fit=crop&w=1200&q=85',
        ],
      },
    ],
    sizes: ['28', '30', '32', '34'],
    stockPerVariant: 12,
  },
  {
    title: 'Twill Mulberry Silk Foulard',
    department: 'Women',
    category: 'Accessories',
    price: 3200,
    isFeatured: false,
    showColorSwatch: false,
    compositionAndCare:
      '100% 16-Momme Mulberry Silk Twill • Hand-Rolled Edges (90cm × 90cm).',
    description:
      'Luminous square foulard woven from 16-momme mulberry silk twill with crisp hand-rolled roulotté borders—versatile at the neck, wrist, or handbag handle.',
    colorVariants: [
      {
        colorName: 'Ivory',
        colorHex: '#F3EFEA',
        images: [
          'https://images.unsplash.com/photo-1601924994987-69e26d50dc26?auto=format&fit=crop&w=1200&q=85',
        ],
      },
    ],
    sizes: ['ONE SIZE'],
    stockPerVariant: 18,
  },
];

const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const ensureAccessoryCategories = async () => {
  for (const catDef of ACCESSORY_CATEGORIES) {
    const existing = await Category.findOne({
      parentDepartment: catDef.parentDepartment,
      $or: [
        { slug: 'accessories' },
        { name: { $regex: /^accessories$/i } },
      ],
    });

    if (existing) {
      let updated = false;
      if (!existing.group) {
        existing.group = catDef.group;
        updated = true;
      }
      if (!existing.imageUrl) {
        existing.imageUrl = catDef.imageUrl;
        updated = true;
      }
      if (!existing.description) {
        existing.description = catDef.description;
        updated = true;
      }
      if (updated) {
        await existing.save();
        console.log(
          `[Category] Updated existing ${catDef.parentDepartment} -> Accessories`
        );
      } else {
        console.log(
          `[Category] Verified ${catDef.parentDepartment} -> Accessories`
        );
      }
    } else {
      await Category.create(catDef);
      console.log(
        `[Category] Created ${catDef.parentDepartment} -> Accessories`
      );
    }
  }
};

const upsertAccessoryProducts = async () => {
  let createdCount = 0;
  let updatedCount = 0;

  for (const item of LUXURY_ACCESSORIES) {
    const slug = slugify(item.title, { lower: true, strict: true });

    const variants = [];
    for (const cv of item.colorVariants) {
      for (const size of item.sizes) {
        variants.push({
          color: cv.colorName,
          colorHex: cv.colorHex,
          size: String(size).trim().toUpperCase(),
          stock: item.stockPerVariant,
        });
      }
    }

    const flatImages = [];
    const seenUrls = new Set();
    for (const cv of item.colorVariants) {
      for (const url of cv.images) {
        if (url && !seenUrls.has(url)) {
          seenUrls.add(url);
          flatImages.push({ url, public_id: '' });
        }
      }
    }

    const payload = {
      title: item.title,
      slug,
      description: item.description,
      compositionAndCare: item.compositionAndCare,
      price: item.price,
      department: item.department,
      category: item.category,
      isFeatured: Boolean(item.isFeatured),
      showColorSwatch: Boolean(item.showColorSwatch),
      colorVariants: item.colorVariants,
      variants,
      colors: item.colorVariants.map((cv) => cv.colorName),
      images: flatImages,
      image: flatImages[0]?.url || '',
    };

    const existing = await Product.findOne({
      $or: [
        { slug },
        { title: { $regex: new RegExp(`^${escapeRegex(item.title)}$`, 'i') } },
      ],
    });

    if (existing) {
      Object.assign(existing, payload);
      await existing.save();
      updatedCount += 1;
      console.log(
        `[Updated] ${existing.department} / ${existing.title} — ₹${existing.price} (sizes: ${item.sizes.join(', ')}, showColorSwatch: ${existing.showColorSwatch})`
      );
    } else {
      const created = await Product.create(payload);
      createdCount += 1;
      console.log(
        `[Created] ${created.department} / ${created.title} — ₹${created.price} (sizes: ${item.sizes.join(', ')}, showColorSwatch: ${created.showColorSwatch})`
      );
    }
  }

  console.log(
    `\nAccessories seed complete: ${createdCount} created, ${updatedCount} updated (0 existing items removed).`
  );
};

const run = async () => {
  try {
    await connectDB();
    await ensureAccessoryCategories();
    await upsertAccessoryProducts();
    await mongoose.connection.close();
    console.log('MongoDB connection closed cleanly.');
    process.exit(0);
  } catch (error) {
    console.error(`Accessory seed failed: ${error.message}`);
    try {
      await mongoose.connection.close();
    } catch {
      // Ignore close error
    }
    process.exit(1);
  }
};

run();
