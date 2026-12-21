const Category = require("../models/Category");

exports.getCategories = async (req, res, next) => {
  try {
    const categories = await Category.find().sort({ name: 1 });
    res.status(200).json(categories);
  } catch (error) {
    next(error);
  }
};

exports.createCategory = async (req, res, next) => {
  try {
    const { name } = req.body;
    const slug = name.toLowerCase().trim().replace(/\s+/g, "-");
    const image = req.file ? `/uploads/${req.file.filename}` : "";

    const category = await Category.create({ name, slug, image });
    res.status(201).json(category);
  } catch (error) {
    next(error);
  }
};

exports.updateCategory = async (req, res, next) => {
  try {
    const category = await Category.findById(req.params.id);
    if (!category) return res.status(404).json({ message: "Category not found" });

    if (req.body.name) {
      category.name = req.body.name;
      category.slug = req.body.name.toLowerCase().trim().replace(/\s+/g, "-");
    }
    if (req.file) category.image = `/uploads/${req.file.filename}`;

    await category.save();
    res.status(200).json(category);
  } catch (error) {
    next(error);
  }
};

exports.deleteCategory = async (req, res, next) => {
  try {
    const category = await Category.findById(req.params.id);
    if (!category) return res.status(404).json({ message: "Category not found" });
    await category.deleteOne();
    res.status(200).json({ message: "Category deleted" });
  } catch (error) {
    next(error);
  }
};
