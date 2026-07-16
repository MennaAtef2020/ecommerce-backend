# Backend Documentation - E-commerce Project

## 1. Tech Stack
- **Node.js + Express**: REST API framework.
- **MongoDB + Mongoose**: NoSQL database, well suited for flexible data such as products and reviews.
- **JWT (jsonwebtoken)**: Authentication (stateless, no server-side sessions).
- **bcryptjs**: Password hashing.
- **nodemailer**: Sending emails (account activation, password reset, order confirmation).
- **multer**: File uploads (profile pictures, product images).

## 2. Project Structure
```
ecommerce-backend/
├── config/db.js          -> Database connection
├── models/                -> Mongoose schemas
│   ├── User.js
│   ├── Product.js
│   ├── Category.js
│   ├── Cart.js
│   └── Order.js
├── controllers/           -> Business logic
│   ├── authController.js
│   ├── userController.js
│   ├── productController.js
│   ├── cartController.js
│   ├── orderController.js
│   ├── categoryController.js
│   └── adminController.js
├── routes/                -> API endpoints
├── middleware/
│   ├── authMiddleware.js  -> Route protection + role-based authorization
│   ├── uploadMiddleware.js-> Image uploads
│   └── errorMiddleware.js -> Centralized error handling
├── utils/
│   ├── sendEmail.js
│   └── generateToken.js
├── seed.js                -> Optional script to populate sample categories/products
├── server.js              -> Application entry point
└── .env.example
```

## 3. Feature Overview

### a) Authentication
- `POST /api/auth/register`: Registers a new user (first/last name, email, password, confirm password, mobile phone, optional profile picture).
  - Generates an activation token (hashed with SHA256), valid for 24 hours.
  - Sends an activation email with a link.
- `GET /api/auth/activate/:token`: Activates the account (`isActive = true`).
- `POST /api/auth/login`: Login; rejected if the account is not yet activated.
- `POST /api/auth/forgot-password` and `POST /api/auth/reset-password/:token`: Password recovery using a similar time-limited token (1 hour).

### b) User Profile
- `GET /api/users/me`: View profile.
- `PUT /api/users/me`: Update profile (email cannot be changed).
- `GET /api/users/me/orders`: User's order history.
- Wishlist: add/remove/view favorite products.

### c) Products
- Only sellers can `POST /api/products` (supports up to 6 images).
- Every new or edited product goes into `pending` status until an admin approves or rejects it.
- Search & filtering: `GET /api/products?keyword=...&category=...&minPrice=...&maxPrice=...&sort=...`
  - Uses a Mongoose text index for fast search across title/brand/tags.
- Product detail page: `GET /api/products/:id` returns the product plus related products from the same category.
- Reviews & ratings: `POST /api/products/:id/reviews` and replies via `POST /api/products/:id/reviews/:reviewId/reply`.

### d) Cart & Orders
- **Cart**: persisted per logged-in user. Guests keep their cart in browser localStorage on the frontend; once they log in, it is merged into their server cart via `POST /api/cart/merge`.
- **Checkout**: `POST /api/orders` validates stock, computes totals + shipping, decrements stock, and sends a confirmation email.
- **Order Status Flow**: `Pending → Processing → Shipped → Delivered`, updated via `PUT /api/orders/:id/status` (seller or admin only).
- Sellers can view their sales via `GET /api/orders/seller/my-sales`.

### e) Admin Panel
- User management: view/change role, activate/deactivate, delete.
- Product approval: `GET /api/admin/products/pending` and `PUT /api/admin/products/:id/review`.
- Feature a product: `PUT /api/admin/products/:id/feature`.
- Sales analytics: `GET /api/admin/analytics` (total orders, revenue, top-selling products, etc.).

### f) Homepage
- `GET /api/products/homepage/featured` returns four ready-made lists: Featured, Top Rated, Latest, Best Sellers.

## 4. Roles
Three roles exist: `user`, `seller`, `admin`. The `authorize("seller", "admin")` middleware checks the caller has the right permission.

> Note: the first admin account must be created manually by editing a user's `role` field directly in the database, since there is no public admin sign-up.

## 5. Running the Project
```bash
cd ecommerce-backend
npm install
cp .env.example .env   # then edit the values (especially MONGO_URI and EMAIL_USER/PASS)
npm run dev             # starts the server with nodemon
```
Make sure MongoDB is running (locally or via MongoDB Atlas).

To send real emails from Gmail, you need an "App Password" (not your regular Gmail password), generated from Google Account > Security > App Passwords.

## 6. Optional: Seed Sample Data
Run `node seed.js` once to populate a handful of sample categories and approved products (useful for demos).

## 7. Next Steps
This backend can be consumed by any frontend (React/Vue/Angular) via its REST endpoints. Send the JWT token with each authenticated request:
```
Authorization: Bearer <token>
```
