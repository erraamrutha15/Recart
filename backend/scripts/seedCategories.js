import mongoose from "mongoose";

import { connectDB } from "../config/db.js";

import Category from "../models/Category.js";
import Product from "../models/Product.js";

const categories = [
  { name: "Electronics", slug: "electronics" },
  { name: "Mobiles", slug: "mobiles" },
  { name: "Computers", slug: "computers" },
  { name: "Fashion", slug: "fashion" },
  { name: "Furniture", slug: "furniture" },
  { name: "Home Appliances", slug: "home-appliances" },
  { name: "Books", slug: "books" },
  { name: "Sports", slug: "sports" },
  { name: "Vehicles", slug: "vehicles" },
  { name: "Accessories", slug: "accessories" },
  { name: "Other", slug: "other" },
];

const seedCategories = async () => {
  try {
    await connectDB();

    await Category.createIndexes();
    await Product.createIndexes();

    for (const category of categories) {
      await Category.updateOne(
        { slug: category.slug },
        {
          $setOnInsert: category,
        },
        {
          upsert: true,
        }
      );
    }

    console.log("Categories initialized successfully");
  } catch (error) {
    console.error("Category initialization failed:", error.name);

    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
};

seedCategories();