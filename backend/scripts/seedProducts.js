import "dotenv/config";
import mongoose from "mongoose";
import Product from "../models/Product.js";

const productCount = Number(process.argv[2] ?? 10_000);

if (!Number.isInteger(productCount) || productCount < 1) {
    throw new Error("Product count must be a positive integer");
}

if (!process.env.MONGO_URI) {
    throw new Error("MONGO_URI is missing from .env");
}

const categories = [
    "Electronics",
    "Clothing",
    "Home",
    "Books",
    "Sports",
    "Beauty",
    "Toys",
    "Accessories"
];

try {
    await mongoose.connect(process.env.MONGO_URI);

    const operations = Array.from({ length: productCount }, (_, index) => {
        const number = index + 1;
        const category = categories[index % categories.length];

        return {
            updateOne: {
                filter: { name: `ShopSphere Sample Product ${number}` },
                update: {
                    $setOnInsert: {
                        name: `ShopSphere Sample Product ${number}`,
                        description: `Sample ${category.toLowerCase()} product ${number} for ShopSphere catalog testing.`,
                        price: Number((((index * 137) % 50000) / 100 + 1).toFixed(2)),
                        category,
                        image: `https://placehold.co/600x600?text=Product+${number}`,
                        stock: (index * 17) % 500,
                        rating: Number(((index % 51) / 10).toFixed(1))
                    }
                },
                upsert: true
            }
        };
    });

    let upsertedCount = 0;
    for (let offset = 0; offset < operations.length; offset += 1000) {
        const result = await Product.bulkWrite(
            operations.slice(offset, offset + 1000),
            { ordered: false }
        );
        upsertedCount += result.upsertedCount;
    }

    console.log(
        `Product seed complete: ${upsertedCount} added; ${productCount - upsertedCount} already existed.`
    );
} catch (error) {
    console.error("Product seed failed:", error);
    process.exitCode = 1;
} finally {
    await mongoose.disconnect();
}
