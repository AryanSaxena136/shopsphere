import express from "express";
import cors from "cors";
import dotenv from "dotenv";

import connectDB from "./config/db.js";
import authRoutes from "./routes/authRoutes.js";

import productRoutes from "./routes/productRoutes.js";

import cartRoutes from "./routes/cartRoutes.js";

import orderRoutes from "./routes/orderRoutes.js";

dotenv.config();
const app=express();


// middleware
app.use(cors());
app.use(express.json());

// main Routes
app.use("/api/auth", authRoutes);

app.use("/api/products", productRoutes);

app.use("/api/cart", cartRoutes);

app.use("/api/orders", orderRoutes);


// test route
app.get("/", (req, res)=>{
    res.json({
        message:"Welcome to ShopSphere API"
    });
})




// start server sfter database connection
const startServer = async() =>{
    try{
        if(!process.env.JWT_SECRET){
            throw new Error("JWT_SECRET is missing from .env");

        }
        await connectDB();
        const PORT = process.env.PORT || 5000;
        app.listen(PORT, () => {
            console.log(`Server is listening on port ${PORT}`);
        });
    }catch(error){
        console.log("Error starting server:", error);
        process.exit(1);
    }
};
startServer();
// const PORT = process.env.PORT || 5000;
// app.listen(PORT, () => {
//     console.log(`Server is listening on port ${PORT}`);
// });