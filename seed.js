const mongoose = require("mongoose");
require("dotenv").config();

const User = require("./models/User");
const Category = require("./models/Category");
const Product = require("./models/Product");

// Change this to your admin/seller account email if different
const SELLER_EMAIL = "atefmenna916@gmail.com";

const categoriesData = [
  { name: "ملابس رجالي", slug: "men-clothing" },
  { name: "ملابس حريمي", slug: "women-clothing" },
  { name: "إلكترونيات", slug: "electronics" },
  { name: "منتجات منزلية", slug: "home-products" },
  { name: "إكسسوارات", slug: "accessories" },
];

const productsData = [
  {
    title: "جاكيت جلد رجالي",
    description: "جاكيت جلد طبيعي فاخر، مناسب للشتاء، متوفر بمقاسات مختلفة.",
    price: 2500,
    discount: 10,
    stock: 20,
    brand: "Leather Co",
    tags: ["جاكيت", "شتوي", "رجالي"],
    categorySlug: "men-clothing",
    images: ["https://images.unsplash.com/photo-1551028719-00167b16eac5?w=500&h=500&fit=crop"],
    isFeatured: true,
  },
  {
    title: "قميص قطن كاجوال",
    description: "قميص قطن 100% مريح ومناسب للاستخدام اليومي.",
    price: 350,
    discount: 0,
    stock: 50,
    brand: "CottonWear",
    tags: ["قميص", "كاجوال", "قطن"],
    categorySlug: "men-clothing",
    images: ["https://images.unsplash.com/photo-1602810318383-e386cc2a3ccf?w=500&h=500&fit=crop"],
  },
  {
    title: "فستان صيفي منقوش",
    description: "فستان صيفي خفيف بتصميم عصري ومريح.",
    price: 600,
    discount: 15,
    stock: 30,
    brand: "Bella",
    tags: ["فستان", "صيفي", "حريمي"],
    categorySlug: "women-clothing",
    images: ["https://images.unsplash.com/photo-1595777457583-95e059d581b8?w=500&h=500&fit=crop"],
    isFeatured: true,
  },
  {
    title: "حقيبة يد جلد",
    description: "حقيبة يد أنيقة مصنوعة من الجلد الطبيعي.",
    price: 850,
    discount: 0,
    stock: 15,
    brand: "Bella",
    tags: ["حقيبة", "جلد", "حريمي"],
    categorySlug: "women-clothing",
    images: ["https://images.unsplash.com/photo-1584917865442-de89df76afd3?w=500&h=500&fit=crop"],
  },
  {
    title: "سماعات لاسلكية بلوتوث",
    description: "سماعات بلوتوث عالية الجودة مع خاصية إلغاء الضوضاء.",
    price: 1200,
    discount: 20,
    stock: 40,
    brand: "SoundMax",
    tags: ["سماعات", "بلوتوث", "إلكترونيات"],
    categorySlug: "electronics",
    images: ["https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=500&h=500&fit=crop"],
    isFeatured: true,
  },
  {
    title: "شاحن سريع USB-C",
    description: "شاحن سريع 65 وات متوافق مع معظم الأجهزة الحديثة.",
    price: 400,
    discount: 0,
    stock: 60,
    brand: "PowerTech",
    tags: ["شاحن", "إلكترونيات"],
    categorySlug: "electronics",
    images: ["https://images.unsplash.com/photo-1583863788434-e58a36330cf0?w=500&h=500&fit=crop"],
  },
  {
    title: "طقم أواني طهي غير لاصق",
    description: "طقم أواني طهي 8 قطع غير لاصقة وسهلة التنظيف.",
    price: 1500,
    discount: 10,
    stock: 25,
    brand: "HomeChef",
    tags: ["مطبخ", "طهي", "منزلي"],
    categorySlug: "home-products",
    images: ["https://images.unsplash.com/photo-1590794056226-79ef3a8147e1?w=500&h=500&fit=crop"],
  },
  {
    title: "مصباح مكتب LED",
    description: "مصباح مكتب قابل للتعديل بإضاءة LED موفرة للطاقة.",
    price: 300,
    discount: 0,
    stock: 45,
    brand: "BrightHome",
    tags: ["إضاءة", "مكتب", "منزلي"],
    categorySlug: "home-products",
    images: ["https://images.unsplash.com/photo-1507473885765-e6ed057f782c?w=500&h=500&fit=crop"],
  },
  {
    title: "ساعة يد كلاسيك",
    description: "ساعة يد أنيقة بتصميم كلاسيكي يناسب كل المناسبات.",
    price: 950,
    discount: 5,
    stock: 18,
    brand: "TimeStyle",
    tags: ["ساعة", "إكسسوار"],
    categorySlug: "accessories",
    images: ["https://images.unsplash.com/photo-1524805444758-089113d48a6d?w=500&h=500&fit=crop"],
    isFeatured: true,
  },
  {
    title: "نظارة شمسية عصرية",
    description: "نظارة شمسية بحماية كاملة من الأشعة فوق البنفسجية.",
    price: 450,
    discount: 0,
    stock: 35,
    brand: "SunStyle",
    tags: ["نظارة", "إكسسوار", "صيفي"],
    categorySlug: "accessories",
    images: ["https://images.unsplash.com/photo-1572635196237-14b3f281503f?w=500&h=500&fit=crop"],
  },
];

async function seed() {
  await mongoose.connect(process.env.MONGO_URI);
  console.log("Connected to database...");

  const seller = await User.findOne({ email: SELLER_EMAIL });
  if (!seller) {
    console.log(`No account found with email ${SELLER_EMAIL}. Update SELLER_EMAIL at the top of this file.`);
    process.exit(1);
  }

  // Create categories (skip if they already exist)
  const categoryMap = {};
  for (const cat of categoriesData) {
    let existing = await Category.findOne({ slug: cat.slug });
    if (!existing) {
      existing = await Category.create(cat);
      console.log(`Category created: ${cat.name}`);
    } else {
      console.log(`Category already exists: ${cat.name}`);
    }
    categoryMap[cat.slug] = existing._id;
  }

  // Create products (skip if a product with the same title already exists)
  for (const prod of productsData) {
    const existing = await Product.findOne({ title: prod.title });
    if (existing) {
      existing.images = prod.images;
      existing.description = prod.description;
      existing.price = prod.price;
      existing.discount = prod.discount;
      existing.stock = prod.stock;
      existing.brand = prod.brand;
      existing.tags = prod.tags;
      existing.category = categoryMap[prod.categorySlug];
      existing.status = "approved";
      existing.isFeatured = Boolean(prod.isFeatured);
      await existing.save();
      console.log(`Product updated (including image): ${prod.title}`);
      continue;
    }

    await Product.create({

      title: prod.title,
      description: prod.description,
      price: prod.price,
      discount: prod.discount,
      stock: prod.stock,
      brand: prod.brand,
      tags: prod.tags,
      images: prod.images,
      category: categoryMap[prod.categorySlug],
      seller: seller._id,
      status: "approved", // auto-approved so it appears immediately without manual admin review
      isFeatured: Boolean(prod.isFeatured),
    });
    console.log(`Product created: ${prod.title}`);
  }

  console.log("\nSeed data added successfully!");
  await mongoose.disconnect();
  process.exit(0);
}

seed().catch((err) => {
  console.error("An error occurred:", err);
  process.exit(1);
});
