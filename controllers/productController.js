const Product = require("../models/Product");
const mongoose = require("mongoose");
const StockHistory = require("../models/StockHistory");
const addProduct = async (req, res) => {
    try {

        const product = await Product.create({
            ...req.body,
            createdBy: req.user._id
        });

        res.status(201).json({
            success: true,
            message: "Product Added Successfully",
            product
        });

    } catch (error) {

        res.status(500).json({
            success: false,
            message: error.message
        });

    }
};

const getProducts = async (req,res)=>{
    try{
        let{
            page=1,
            limit=10,
            search="",
            category,
            sort= "createdAt",
            order="desc"
        }=req.query;

        //validation
        page=Math.max(1,parseInt(page));
        limit=Math.max(1,Math.min(100,parseInt(limit)));

        //Build Mongo Query 

        const query={
            isActive : true
        };

        //search 

        if(search)
        {
            query.name={
                $regex: search ,
                $options:"i"
            };
        }

        //Caategory 
        if(category)
        {
            query.category= category ;
        }

        //Sorting 
        const sortOption={};
        sortOption[sort]= order === "asc" ? 1:-1;


        //Paginaton
        const skip =(page-1)* limit;

        //Database Queries

        const products = (await Product.find(query).sort(sortOption).skip(skip).limit(limit));
        const totalProducts =await Product.countDocuments(query);
        const totalPages = Math.ceil(totalProducts / limit);

        //Response
        res.status(200).json({
            success: true,
            currentPage: page,
            productsPerPage: limit,
            totalPages,
            totalProducts,
            hasNextPage: page <totalPages,
            hasPreviousPage: page>1,
            products
        });
    }
    catch(error)
    {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// Function to get the product by id

const getProductById = async(req,res)=>
{
    try{
        const {id}= req.params;
        //validate objectId
        if(!mongoose.Types.ObjectId.isValid(id))
        {
            return res.status(400).json({
                success: false,
                message: "Invalid Product ID"
            });
        }
        //Find product

        const product = await Product.findOne({
            _id: id,
            isActive : true
        });

        //product not found

        if(!product)
        {
            return res.status(400).json({
                success: false,
                message:"Product not found"
            });

        }

        //Product found
        res.status(200).json({
            product
        });
    }
    catch(error)
    {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};
//update the product 
const updateProduct = async(req, res)=>
{
    try{
        const {id} = req.params;

        // validate object Id 
        if (!mongoose.Types.ObjectId.isValid(id))
        {
            return res.status(400).json({
                success: false,
                message:'Invalid product ID'
            });

        }
        //Find product
        const product = await Product.findById(id);
        if(!product)
        {
            return res.status(400).json({
                success: false,
                message: "Product not found"
            });
        }
        //ALlowed Fields
        const allowedUpdates=[
            "name",
            "description",
            "category",
            "brand",
            "discount",
            "barcode",
            "unit",
            "images"
        ];

        //update only allowed fields
        Object.keys(req.body).forEach((key)=>
        {
            if(allowedUpdates.includes(key))
            {
                product[key]= req.body[key];
            }
        });
        //save
    await product.save();
    res.status(200).json({
        success: true,
        message: "Product Updated Successfully",
        product
    });

    }
    catch(error)
    {
        res.status(500).json({
            success : false,
            message : error.message
        });
    }

    
};
const deleteProduct = async(req,res)=>
{
    try
    {
        const{id} = req.params;
        //validate objectId
        if(!mongoose.Types.ObjectId.isValid(id))
        {
            return res.status(400).json({
                success: false,
                message: "Invalid product Id"
            });
        }
        //Find active product 
        const product = await Product.findOne({
            _id: id,
            isActive: true
        });
        if(!product)
        {
            return res.status(404).json({
                success: false,
                message: " Product not found"
            });
        }
        //Soft delete
        product.isActive = false;

        await product.save();

        res.status(200).json({
            success: true,
            message: "Product deleted successfully"
        });

    }
    catch(error)
    {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};
const updateStock = async (req, res) => {
    try {
        const { id } = req.params;
        const { operation, quantity, reason = "other" } = req.body;

        // Validate Product ID
        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid Product ID",
            });
        }

        // Validate quantity
        if (
            quantity === undefined ||
            !Number.isInteger(quantity) ||
            quantity <= 0
        ) {
            return res.status(400).json({
                success: false,
                message: "Quantity must be a positive integer",
            });
        }

        // Validate operation
        if (!["increase", "decrease"].includes(operation)) {
            return res.status(400).json({
                success: false,
                message:
                    "Operation must be 'increase' or 'decrease'",
            });
        }

        // Validate reason
        const allowedReasons = [
            "restock",
            "sale",
            "return",
            "damage",
            "adjustment",
            "other",
        ];

        if (!allowedReasons.includes(reason)) {
            return res.status(400).json({
                success: false,
                message: "Invalid stock update reason",
            });
        }

        // Find active product
        const product = await Product.findOne({
            _id: id,
            isActive: true,
        });

        if (!product) {
            return res.status(404).json({
                success: false,
                message: "Product not found",
            });
        }

        // Store previous stock
        const previousStock = product.stock;

        // Calculate new stock
        let newStock;

        if (operation === "increase") {
            newStock = previousStock + quantity;
        } else {
            if (previousStock < quantity) {
                return res.status(400).json({
                    success: false,
                    message: "Insufficient stock",
                });
            }

            newStock = previousStock - quantity;
        }

        // Update product stock
        product.stock = newStock;

        await product.save();

        // Create stock history
        const stockHistory = await StockHistory.create({
            product: product._id,
            operation,
            quantity,
            previousStock,
            newStock,
            reason,
            updatedBy: req.user._id,
        });

        res.status(200).json({
            success: true,
            message: "Stock updated successfully",
            stock: {
                previousStock,
                newStock,
            },
            history: stockHistory,
        });
    } catch (error) {
        console.error("Stock Update Error:", error);

        res.status(500).json({
            success: false,
            message: "Failed to update stock",
        });
    }
};
module.exports = {
    addProduct,
    getProducts,
    getProductById,
    updateProduct,
    deleteProduct,
    updateStock
};