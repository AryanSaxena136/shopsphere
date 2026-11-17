import Product from "../models/Product.js";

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
            !Number.isFinite(Number(stock)) ||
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
            message:"Product created successfully",
            product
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
        
        const{
            search,
            category,
            minPrice,
            maxPrice,
            page=1,
            limit = 10,
            sort = "newest"
        } = req.query;

        const currentPage = Number(page);
        const pageSize = Number(limit);
        if(
            !Number.isInteger(currentPage) ||
            !Number.isInteger(pageSize) ||
            currentPage<1 ||
            pageSize<1 ||
            pageSize>100
        ) {
            return res.status(400).json({
                message: "invalid Pagination values"
            });
        }

        // Build MobgoDB filter
        const filter = {};
        if(search){
            const safeSearch = search.replace(
                /[.*+?^${}()|[\]\\]/g,
                "\\$&"
            );

            filter.name = {
                $regex: safeSearch,
                $options: "i"
            };

        }
        if(category) {
            filter.category = category;
        }

        if(minPrice !== undefined || maxPrice !== undefined){
            filter.price = {};
            if(minPrice !== undefined){
                filter.price.$gte = Number(minPrice);
            }
            if(maxPrice !== undefined){
                filter.price.$lte = Number(maxPrice);
            }

            if(
                Object.values(filter.price).some(
                    value =>!Number.isFinite(value) ||
                    value<0
                ) ||
                (filter.price.$gte !== undefined &&
                    filter.price.$lte !== undefined &&
                    filter.prite.$gte > filter.price.$lte
                )
            ) {
                return res.status(400).json({
                    message : "Imvalid price range"
                });
            }
            
        }



        // sorting
        let sortOption = {createdAt: -1};

        if(sort === "Price_asc") {
            sortOption = {pirice: 1};

        }else if(sort === "price_desc") {
            sortOption = {price: -1};
        }
        const skip = (currentPage -1)*pageSize;
        const products = await Product.find(filter)
            .sort(sortOption)
            .skip(skip)
            .limit(pageSize);

        const totalProducts = await Product.countDocuments(filter);
        res.status(200).json({
            totalProducts,
            currentPage,
            totalPages: Math.ceil(totalProducts / pageSize),
            products
        });




    }catch(error) {
        console.error(error);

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
export const deleteProduct = async (req, res) => {
    try{
        const product = await Product.findByIdAndDelete(req.params.id);

        if(!product) {
            return res.status(404).json({
                message:"Product not found"
            });
        }
        res.status(200).json({
            message: "Product delete Successfully",
            product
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