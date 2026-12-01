# Project Specification: Minimalist Luxury Clothing E-Commerce Web App

## 1. Tech Stack & Architecture
- **Frontend:** React (Vite), Tailwind CSS, React Router v6, Axios, Lucide React (thin stroke icons), Zustand or Context API (for Cart & Auth state).
- **Backend:** Node.js, Express.js, MongoDB with Mongoose.
- **Media & Payments:** Cloudinary (image uploads), Razorpay (test mode payment integration), JWT (HTTP-only cookies or Bearer token auth), Bcryptjs.
- **Design System (Strictly match `/design-refs`):**
  - Aesthetic: Minimalist Luxury (inspired by COS / Massimo Dutti).
  - Background: Warm Alabaster `#FAF9F6`, Surface: `#FFFFFF`, Text: Deep Charcoal `#1A1A1A`, Borders: `1px solid #E5E0D8`.
  - Corners: Sharp edges (`rounded-none` or `2px` max), zero heavy drop-shadows.
  - Fonts: Serif headings (`Playfair Display` / `Cormorant Garamond`) + Clean Sans-Serif body (`Inter` / `Plus Jakarta Sans`).

## 2. Folder Structure
```text
/
├── design-refs/         # Stitch UI/UX reference screens
├── backend/
│   ├── config/          # db.js, cloudinary.js
│   ├── controllers/     # authController, productController, orderController, paymentController
│   ├── middleware/      # authMiddleware (protect, adminOnly), errorHandler
│   ├── models/          # User.js, Product.js, Order.js
│   ├── routes/          # authRoutes, productRoutes, orderRoutes, paymentRoutes
│   └── server.js
└── frontend/
    ├── src/
    │   ├── components/  # Navbar, Footer, ProductCard, CartDrawer, SizeGuideModal, ProtectedRoute
    │   ├── context/     # AuthContext, CartContext
    │   ├── pages/       # Home, Catalog, ProductDetail, Checkout, Profile, AdminDashboard
    │   └── utils/       # api.js (Axios instance)


3. Database Schemas (Mongoose)
A. User Model (User.js)
name: String (required)

email: String (required, unique)

password: String (required, hashed)

role: String (enum: ['customer', 'admin'], default: 'customer')

wishlist: Array of ObjectIds (ref: 'Product')

addresses: Array of { fullName, phone, street, city, state, pincode, isDefault }

B. Product Model (Product.js)
title: String (required)

slug: String (unique)

description: String (required)

compositionAndCare: String (e.g., "100% Organic Linen. Dry clean only.")

price: Number (required, in INR)

category: String (enum: ['Men', 'Women', 'Outerwear', 'Essentials'])

isFeatured: Boolean (default: false)

variants: Array of objects:

color: String (e.g., "Sandstone")

colorHex: String (e.g., "#D6CFC2")

size: String (enum: ['XS', 'S', 'M', 'L', 'XL'])

stock: Number (required, default: 0)

images: Array of { url: String, public_id: String }

C. Order Model (Order.js)
user: ObjectId (ref: 'User', required)

items: Array of { product: ObjectId (ref: 'Product'), title: String, image: String, size: String, color: String, quantity: Number, price: Number }

shippingAddress: { fullName, phone, street, city, state, pincode }

paymentMethod: String (enum: ['Razorpay', 'COD'])

paymentStatus: String (enum: ['Pending', 'Paid', 'Failed'], default: 'Pending')

razorpayOrderId: String

razorpayPaymentId: String

orderStatus: String (enum: ['Placed', 'Packed', 'Shipped', 'Delivered', 'Cancelled'], default: 'Placed')

totalAmount: Number (required)

4. Core API Endpoints
Auth: POST /api/auth/register, POST /api/auth/login, GET /api/auth/profile, POST /api/auth/address

Products:

GET /api/products (Query params: category, size, color, minPrice, maxPrice, sort, search)

GET /api/products/:slug

POST /api/products (Admin only - supports Cloudinary image upload)

PUT /api/products/:id & DELETE /api/products/:id (Admin only)

Orders & Payments:

POST /api/payment/create-order (Razorpay order creation)

POST /api/orders (Verify payment / COD, create order, and decrement variant stock)

GET /api/orders/my-orders (Customer order history)

GET /api/orders & PUT /api/orders/:id/status (Admin only)

5. Seed Data Requirement
Create a backend/seeder.js script with 1 Admin user (deep@atelier.in / deep@0826) and 8 luxury clothing products across Men, Women, and Outerwear with realistic variants and stock counts so the storefront looks populated immediately.   atelier-studio-89x

https://github.com/Deep-Ahir/atelier-ecommerce.git