const dotenv = require('dotenv');
const mongoose = require('mongoose');
const connectDB = require('./config/db');
const Product = require('./models/Product');
const Category = require('./models/Category');
const Color = require('./models/Color');
const productsData = require('./data/products');
const defaultCategories = require('./data/categories');
const defaultColors = require('./data/colors');

dotenv.config();

/**
 * Infers strict Men/Women department and clean sub-category for legacy seeded
 * products that predate the department schema field.
 */
const LEGACY_MAPPING_BY_SLUG = {
  'double-faced-wool-cocoon-coat': { department: 'Women', category: 'Outerwear' },
  'architectural-storm-flap-trench-coat': { department: 'Men', category: 'Outerwear' },
  'sculpted-mockneck-cashmere-knit': { department: 'Women', category: 'Knitwear' },
  'bias-cut-mulberry-silk-slip-dress': { department: 'Women', category: 'Dresses' },
  'relaxed-tailored-virgin-wool-trousers': { department: 'Men', category: 'Trousers' },
  'structured-merino-knit-overshirt': { department: 'Men', category: 'Shirts' },
  'organic-peruvian-pima-cotton-tee': { department: 'Men', category: 'Shirts' },
  'heavyweight-organic-linen-camp-shirt': { department: 'Men', category: 'Shirts' },
  'mongolian-cashmere-crewneck-sweater': { department: 'Men', category: 'Knitwear' },
  'ribbed-merino-turtleneck-knit': { department: 'Women', category: 'Knitwear' },
  'chunky-fisherman-wool-cardigan': { department: 'Women', category: 'Knitwear' },
  'fine-gauge-silk-cotton-polo-knit': { department: 'Men', category: 'Knitwear' },
  'drop-shoulder-alpaca-rollneck': { department: 'Women', category: 'Knitwear' },
  'cable-knit-virgin-wool-pullover': { department: 'Men', category: 'Knitwear' },
  'double-pleated-virgin-wool-trousers': { department: 'Men', category: 'Trousers' },
  'relaxed-belgian-linen-drawstring-pants': { department: 'Women', category: 'Trousers' },
  'high-waisted-wide-leg-crepe-trousers': { department: 'Women', category: 'Trousers' },
  'tapered-japanese-cotton-chino': { department: 'Men', category: 'Trousers' },
  'structured-flannel-dress-trousers': { department: 'Men', category: 'Trousers' },
  'cropped-architectural-twill-pants': { department: 'Women', category: 'Trousers' },
  'full-grain-calfskin-structured-tote': { department: 'Women', category: 'Accessories' },
  'brushed-cashmere-fringed-scarf': { department: 'Women', category: 'Accessories' },
  'minimalist-bridle-leather-belt': { department: 'Men', category: 'Accessories' },
  'acetate-architectural-sunglasses': { department: 'Men', category: 'Accessories' },
  'hand-rolled-mulberry-silk-pocket-square-neckerchief': {
    department: 'Women',
    category: 'Accessories',
  },
  'suede-weekender-holdall-bag': { department: 'Men', category: 'Accessories' },
};

const inferMapping = (product) => {
  if (product.slug && LEGACY_MAPPING_BY_SLUG[product.slug]) {
    return LEGACY_MAPPING_BY_SLUG[product.slug];
  }
  const text = `${product.title || ''} ${product.description || ''} ${product.category || ''}`.toLowerCase();
  const isWomen = /(dress|slip|women|tote|scarf|neckerchief|wide-leg|cropped|rollneck|cardigan|turtleneck)/i.test(text);
  const department = product.department === 'Women' || (product.department !== 'Men' && isWomen)
    ? 'Women'
    : 'Men';

  let category = product.category;
  if (!category || ['Men', 'Women', 'Essentials'].includes(category)) {
    if (/dress|slip/i.test(text)) category = 'Dresses';
    else if (/trouser|chino|pant/i.test(text)) category = 'Trousers';
    else if (/coat|trench|jacket/i.test(text)) category = 'Outerwear';
    else if (/knit|sweater|cashmere|cardigan|rollneck|polo/i.test(text)) category = 'Knitwear';
    else if (/tote|scarf|belt|sunglass|bag|pocket square/i.test(text)) category = 'Accessories';
    else category = department === 'Women' ? 'Tops' : 'Shirts';
  }
  return { department, category };
};

/**
 * Seeds default Men/Women categories, migrates any legacy products to strict
 * Men/Women departments + dynamic sub-categories, and inserts missing curated
 * items without touching users, orders, or coupons.
 */
const seedCategoriesAndProducts = async () => {
  try {
    await connectDB();

    // 1. Ensure default Men & Women categories exist cleanly
    const slugify = require('slugify');
    let seededCategories = 0;
    for (const cat of defaultCategories) {
      const slug = slugify(cat.name, { lower: true, strict: true });
      const res = await Category.findOneAndUpdate(
        { parentDepartment: cat.parentDepartment, slug },
        { ...cat, slug },
        { upsert: true, new: true, setDefaultsOnInsert: true }
      );
      if (res) seededCategories += 1;
    }
    console.log(`Synced ${seededCategories} default categories across Men & Women`);

    // 1b. Seed default luxury palette colors cleanly without overwriting custom additions
    let syncedColors = 0;
    for (const col of defaultColors) {
      await Color.findOneAndUpdate(
        { name: col.name },
        { $setOnInsert: col },
        { upsert: true, new: true }
      );
      syncedColors += 1;
    }
    console.log(`Synced ${syncedColors} default Atelier palette colors`);

    // 2. Optionally reset products only when explicitly passed --reset-products
    if (process.argv.includes('--reset-products')) {
      const deleted = await Product.deleteMany({});
      console.log(`Cleared ${deleted.deletedCount} existing products (--reset-products)`);
    }

    // 3. Auto-map any existing products missing department or carrying legacy categories
    const existingProducts = await Product.find({}).lean();
    let migratedCount = 0;
    for (const prod of existingProducts) {
      const needsMapping =
        !['Men', 'Women'].includes(prod.department) ||
        ['Men', 'Women', 'Essentials'].includes(prod.category);

      if (needsMapping) {
        const mapped = inferMapping(prod);
        await Product.updateOne(
          { _id: prod._id },
          { $set: { department: mapped.department, category: mapped.category } }
        );
        migratedCount += 1;
      }
    }
    if (migratedCount > 0) {
      console.log(`Migrated ${migratedCount} existing product(s) to Men/Women department mapping`);
    }

    // 4. Append only missing curated items by slug
    const currentSlugs = new Set(
      (await Product.find({}, 'slug').lean()).map((p) => p.slug)
    );
    const missingProducts = productsData.filter(
      (item) => !currentSlugs.has(item.slug)
    );
    if (missingProducts.length > 0) {
      await Product.insertMany(missingProducts);
      console.log(`Inserted ${missingProducts.length} missing curated product(s)`);
    }

    const totalProducts = await Product.countDocuments();
    const totalCats = await Category.countDocuments();
    const totalColors = await Color.countDocuments();
    console.log(
      `Final counts -> Categories: ${totalCats} | Colors: ${totalColors} | Products: ${totalProducts}`
    );

    await mongoose.connection.close();
    process.exit(0);
  } catch (error) {
    console.error(`Seed error: ${error.message}`);
    process.exit(1);
  }
};

seedCategoriesAndProducts();
