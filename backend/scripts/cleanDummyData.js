const fs = require('fs');
const path = require('path');
const dotenv = require('dotenv');
const mongoose = require('mongoose');

// Load environment variables from backend/.env regardless of cwd
dotenv.config({ path: path.resolve(__dirname, '../.env') });

const User = require('../models/User');
const Product = require('../models/Product');
const Order = require('../models/Order');

/**
 * Dynamically load optional models only if their files exist in backend/models/.
 */
const loadOptionalModel = (modelName) => {
  const modelPath = path.resolve(__dirname, '../models', `${modelName}.js`);
  if (fs.existsSync(modelPath)) {
    return require(modelPath);
  }
  return null;
};

const cleanDummyData = async () => {
  const keepProducts = process.argv.includes('--keep-products');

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
    console.log(
      `Mode: ${keepProducts ? 'Keeping products (--keep-products)' : 'Full dummy data cleanup'}\n`
    );

    const summary = [];

    // 1. Delete all Orders
    const orderResult = await Order.deleteMany({});
    summary.push({ collection: 'Order', deleted: orderResult.deletedCount });

    // 2. Delete optional Cart, Wishlist, Subscriber collections if present
    for (const optionalName of ['Cart', 'Wishlist', 'Subscriber']) {
      const OptionalModel = loadOptionalModel(optionalName);
      if (OptionalModel) {
        const res = await OptionalModel.deleteMany({});
        summary.push({ collection: optionalName, deleted: res.deletedCount });
      }
    }

    // 3. Delete all Products unless --keep-products flag is passed
    if (keepProducts) {
      summary.push({ collection: 'Product', deleted: '0 (skipped via --keep-products)' });
    } else {
      const productResult = await Product.deleteMany({});
      summary.push({ collection: 'Product', deleted: productResult.deletedCount });
    }

    // 4. Delete all non-admin Users while strictly preserving Admin accounts
    const nonAdminFilter = {
      $nor: [{ role: 'admin' }, { isAdmin: true }],
    };
    const userResult = await User.deleteMany(nonAdminFilter);
    summary.push({ collection: 'User (non-admin)', deleted: userResult.deletedCount });

    const preservedAdmins = await User.find({
      $or: [{ role: 'admin' }, { isAdmin: true }],
    })
      .select('name email role isAdmin')
      .lean();

    console.log('--- Database Cleanup Summary ---');
    for (const item of summary) {
      console.log(`- ${item.collection}: ${item.deleted} deleted`);
    }

    console.log('\n--- Preserved Admin Accounts ---');
    if (preservedAdmins.length === 0) {
      console.log('- Warning: No admin accounts found in database.');
    } else {
      for (const admin of preservedAdmins) {
        console.log(`- ${admin.email} (${admin.name || 'Admin'}, role: ${admin.role || 'admin'})`);
      }
    }

    await mongoose.connection.close();
    console.log('\nMongoDB connection closed cleanly.');
    process.exit(0);
  } catch (error) {
    console.error(`Cleanup failed: ${error.message}`);
    if (mongoose.connection.readyState !== 0) {
      await mongoose.connection.close();
    }
    process.exit(1);
  }
};

cleanDummyData();
