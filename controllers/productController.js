const Product = require("../models/Product");

// @desc    Create a new product (seller)
// @route   POST /api/products
exports.createProduct = async (req, res, next) => {
  try {
    const { title, description, price, stock, category, brand, tags, discount } = req.body;

    const images = req.files ? req.files.map((f) => `/uploads/${f.filename}`) : [];

    const product = await Product.create({
      title,
      description,
      price,
      stock,
      category,
      brand,
      discount: discount || 0,
      tags: tags ? tags.split(",").map((t) => t.trim()) : [],
      images,
      seller: req.user._id,
      // Products need admin approval before appearing publicly
      status: "pending",
    });

    res.status(201).json(product);
  } catch (error) {
    next(error);
  }
};

// @desc    Update a product (only its own seller or admin)
// @route   PUT /api/products/:id
exports.updateProduct = async (req, res, next) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) return res.status(404).json({ message: "Product not found" });

    if (product.seller.toString() !== req.user._id.toString() && req.user.role !== "admin") {
      return res.status(403).json({ message: "Not authorized to edit this product" });
    }

    const fields = ["title", "description", "price", "stock", "category", "brand", "discount"];
    fields.forEach((f) => {
      if (req.body[f] !== undefined) product[f] = req.body[f];
    });

    if (req.body.tags) product.tags = req.body.tags.split(",").map((t) => t.trim());
    if (req.files && req.files.length > 0) {
      product.images = req.files.map((f) => `/uploads/${f.filename}`);
    }

    // Any edit re-sends product for admin approval
    product.status = "pending";

    await product.save();
    res.status(200).json(product);
  } catch (error) {
    next(error);
  }
};

// @desc    Delete a product
// @route   DELETE /api/products/:id
exports.deleteProduct = async (req, res, next) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) return res.status(404).json({ message: "Product not found" });

    if (product.seller.toString() !== req.user._id.toString() && req.user.role !== "admin") {
      return res.status(403).json({ message: "Not authorized to delete this product" });
    }

    await product.deleteOne();
    res.status(200).json({ message: "Product deleted" });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all approved products with search/filter/pagination
// @route   GET /api/products
// query params: keyword, category, brand, minPrice, maxPrice, sort, page, limit
exports.getProducts = async (req, res, next) => {
  try {
    const { keyword, category, brand, minPrice, maxPrice, sort, page = 1, limit = 12 } = req.query;

    const query = { status: "approved" };

    if (keyword) {
      query.$text = { $search: keyword };
    }
    if (category) query.category = category;
    if (brand) query.brand = brand;
    if (minPrice || maxPrice) {
      query.price = {};
      if (minPrice) query.price.$gte = Number(minPrice);
      if (maxPrice) query.price.$lte = Number(maxPrice);
    }

    let sortOption = { createdAt: -1 };
    if (sort === "price_asc") sortOption = { price: 1 };
    if (sort === "price_desc") sortOption = { price: -1 };
    if (sort === "rating") sortOption = { averageRating: -1 };
    if (sort === "bestsellers") sortOption = { soldCount: -1 };

    const skip = (Number(page) - 1) * Number(limit);

    const [products, total] = await Promise.all([
      Product.find(query).populate("category", "name slug").sort(sortOption).skip(skip).limit(Number(limit)),
      Product.countDocuments(query),
    ]);

    res.status(200).json({
      products,
      page: Number(page),
      totalPages: Math.ceil(total / Number(limit)),
      totalResults: total,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get single product detail with related products
// @route   GET /api/products/:id
exports.getProductById = async (req, res, next) => {
  try {
    const product = await Product.findById(req.params.id)
      .populate("category", "name slug")
      .populate("seller", "firstName lastName")
      .populate("reviews.user", "firstName lastName profilePicture");

    if (!product) return res.status(404).json({ message: "Product not found" });

    const relatedProducts = await Product.find({
      _id: { $ne: product._id },
      category: product.category,
      status: "approved",
    }).limit(6);

    res.status(200).json({ product, relatedProducts });
  } catch (error) {
    next(error);
  }
};

// @desc    Get products belonging to the logged in seller
// @route   GET /api/products/seller/my-products
exports.getSellerProducts = async (req, res, next) => {
  try {
    const products = await Product.find({ seller: req.user._id }).sort({ createdAt: -1 });
    res.status(200).json(products);
  } catch (error) {
    next(error);
  }
};

// @desc    Add a review + rating to a product
// @route   POST /api/products/:id/reviews
exports.addReview = async (req, res, next) => {
  try {
    const { rating, comment } = req.body;
    const product = await Product.findById(req.params.id);
    if (!product) return res.status(404).json({ message: "Product not found" });

    const alreadyReviewed = product.reviews.find((r) => r.user.toString() === req.user._id.toString());
    if (alreadyReviewed) {
      return res.status(400).json({ message: "You already reviewed this product" });
    }

    product.reviews.push({ user: req.user._id, rating, comment });
    product.recalculateRating();
    await product.save();

    res.status(201).json({ message: "Review added" });
  } catch (error) {
    next(error);
  }
};

// @desc    Reply to a review (seller or admin)
// @route   POST /api/products/:id/reviews/:reviewId/reply
exports.replyToReview = async (req, res, next) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) return res.status(404).json({ message: "Product not found" });

    const review = product.reviews.id(req.params.reviewId);
    if (!review) return res.status(404).json({ message: "Review not found" });

    review.replies.push({ user: req.user._id, comment: req.body.comment });
    await product.save();

    res.status(201).json({ message: "Reply added" });
  } catch (error) {
    next(error);
  }
};

// @desc    Get featured / top-rated products for homepage slider
// @route   GET /api/products/homepage/featured
exports.getFeaturedProducts = async (req, res, next) => {
  try {
    const featured = await Product.find({ status: "approved", isFeatured: true }).limit(10);
    const topRated = await Product.find({ status: "approved" }).sort({ averageRating: -1 }).limit(10);
    const latest = await Product.find({ status: "approved" }).sort({ createdAt: -1 }).limit(10);
    const bestSellers = await Product.find({ status: "approved" }).sort({ soldCount: -1 }).limit(10);

    res.status(200).json({ featured, topRated, latest, bestSellers });
  } catch (error) {
    next(error);
  }
};
