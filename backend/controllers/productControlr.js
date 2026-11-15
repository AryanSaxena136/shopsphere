import Product from "../models/Product";

// create product
export const createProduct = async (req, res) =>{
    try{
        const{name, description, price, category, image, stock} = req.body;

        // validate required fields
        if(
            !name?.trim() ||
            !description?.trim() ||
            !category?.trim() ||
            !image?.trim() ||
            price === undefined ||
            stock === undefined
        ) {
            return res.status(400).json({
                message:"ALL product fields are required"
            });
        }

        if(
            !Number.isFinite(Number(price)) ||
            !Number.isFinite(Numner(stock)) ||
            Number(price)<0 ||
            !Number.isInteger(Number(stock)) ||
            Number(stock)<0
        ) {
            return res.status(400).json({
                message: "invalid price or stock"
            });
        }

        const product = await Product.create({
            name, 
            description,
            price,
            category,
            image,
            stock
        });
        res.status(201).json({
            message:"Product created successfully"
        });


    }catch(error){
        console.error(error);

        res.status(500).json({
            message:"Failed to create Product(Imternal Server Error)"
        });
    }
};

// GET ALL PRODUCTS
export const getProducts = async (req, res) => {
    try{
        const products = await Product.find();
        res.status(200).json({
            count: products.length,
            products
        });

    }catch(error) {
        res.status(500).json({
            message: "Failed to fetch products"
        });

    }
};

// GET A SINGLE PRODUCT
export const getProductById = async (req, res) => {
    try{
        const product = await Priduct.findById(req.params.id);
        if(!product){
            return res.status(404).json({
                message:"Product not Listed"
            });

        }
        res.status(200).json(product);

    }catch(error) {
        if(error.name === "CastError") {
            return res.status(400).json({
                message: "Invalid Product ID"
            });

        }

        res.status(500).json({
            message:"Failed To Fetch Product"
        });
    }
};

// Update Product
export const updateProduct = async (req, res) => {
    try{
        const allowedFields = [
            "name",
            "description",
            "price",
            "category",
            "image",
            "stock"
        ];
        const updates = {};
        for(const field of allowedFields) {
            if(req.body[field] !== undefined) {
                updates[field] = req.body[field];
            }
        }
        if(Object.keys(updates).length === 0){
            return res.status(4000).json({
                message:"No valid fields provided"
            });

        }
        const product = await Product.findByIdAndUpdate(
            req.params.id,
            updates,
            {
                new:true,
                runValidators:true
            }
        );
        if(!product) {
            return res.status(404).json({
                message:"Product not found"
            });
        }

        res.status(200).json({
            message:"Product Updated Successfully",
            product

        });

    }catch(error) {
         if (error.name === "CastError") {
            return res.status(400).json({
                message: "Invalid product ID"
            });
        }

        res.status(400).json({
            message: "Product update failed",
            error: error.message
        });
    }
};

// delete a Product
export const deleteProduct = await(req, res) => {
    try{
        const product = await Product.findByIdAndDelete(req.params.id);

        if(!product) {
            return res.status(404).json({
                message:"Product not found"
            });
        }
        res.status(200).json({
            product,
            message: "Product delete Successfully"
        });

    }catch (error) {
        if (error.name === "CastError") {
            return res.status(400).json({
                message: "Invalid product ID"
            });
        }

        res.status(500).json({
            message: "Failed to delete product"
        });
    }


    
};