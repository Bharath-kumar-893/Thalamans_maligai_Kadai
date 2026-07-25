const mongoose = require("mongoose");
const dotenv = require("dotenv");

dotenv.config();

const migrateProductCategories = async () => {
    try {
        await mongoose.connect(process.env.MONGO_URI);

        console.log("MongoDB Connected");

        const db = mongoose.connection.db;

        const productsCollection =
            db.collection("products");

        const categoriesCollection =
            db.collection("categories");

        const products =
            await productsCollection.find({}).toArray();

        console.log(
            `Found ${products.length} products`
        );

        let migrated = 0;
        let skipped = 0;

        for (const product of products) {

            // Already ObjectId
            if (
                product.category instanceof mongoose.Types.ObjectId
            ) {
                skipped++;
                continue;
            }

            // Find matching category
            const category =
                await categoriesCollection.findOne({
                    name: product.category,
                    isActive: true,
                });

            if (!category) {

                console.log(
                    `⚠️ Category not found: ${product.category}`
                );

                console.log(
                    `Product: ${product.name}`
                );

                skipped++;

                continue;
            }

            // Update product
            await productsCollection.updateOne(
                {
                    _id: product._id,
                },
                {
                    $set: {
                        category: category._id,
                    },
                }
            );

            console.log(
                `✅ ${product.name} → ${category.name}`
            );

            migrated++;
        }

        console.log("\n========================");
        console.log("Migration Completed");
        console.log("========================");
        console.log(`Migrated: ${migrated}`);
        console.log(`Skipped: ${skipped}`);

        process.exit(0);

    } catch (error) {

        console.error(
            "Migration Error:",
            error
        );

        process.exit(1);
    }
};

migrateProductCategories();