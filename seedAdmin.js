require("dotenv").config();

const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

const connectDB = require("./config/db");
const User = require("./models/User");

const seedAdmin = async () => {
    try {
        await connectDB();

        const adminExists = await User.findOne({
            email: "admin@supermart.com"
        });

        if (adminExists) {
            console.log("Admin already exists.");
            process.exit();
        }

        const hashedPassword = await bcrypt.hash("Abi@884", 10);

        await User.create({
            name: "Super Admin",
            email: "thalamanmaligai@gmail.com",
            password: hashedPassword,
            role: "admin"
        });

        console.log("✅ Admin created successfully!");
        process.exit();

    } catch (error) {
        console.error(error);
        process.exit(1);
    }
};

seedAdmin();