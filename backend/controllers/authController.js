import User from "../models/User.js";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
export const registerUser = async (req, res) => {
    try{
        const{name, email, password} = req.body;

        if(!name || !email || !password){
            return res.status(400).json({
                messsage: "Please provide all required fields"
            });

        }
        if(password.length < 8){
            return res.status(400).json({
                message: "Password must be at least 8 characters long"
            });
        }
        // check existing user
        const existingUser = await User.findOne({email:email.trim().toLowerCase()

        });
        if(existingUser){
            return res.status(400).json({
                message: "Email already in use"
            });
        }
        const hashedPassword = await bcrypt.hash(password, 10);

        // create User
        const newUser = await User.create({
            name,
            email: email.trim().toLowerCase(),
            password: hashedPassword
        });
        // await newUser.save();

        // send response
        res.status(201).json({
            message: "User registered successfully",
            user: {
                id: newUser._id,
                name: newUser.name,
                email: newUser.email,
                role: newUser.role
            }
        });
    }catch(error){
        console.error("Error registering user:", error);
        if(error.code ===11000){
            return res.status(409).json({
                message: "Email already exists"
            })
        }
        res.status(500).json({
            message: "Server error during registration"
        });
    }
};
export const loginUser = async (req, res) => {
    try{
        const {email, password} = req.body;

        // validate input
        if(!email || !password){
            return res.status(400).json({
                message: "Please provide both email and password"
            });
        }
        const user = await User.findOne({
            email: email.trim().toLowerCase()
        }).select("+password");
        if(!user){
            return res.status(401).json({
                message: "Invalid email"
            });
        }

        // compare passwords
        const isMatch = await bcrypt.compare(
            password, 
            user.password
        );
        if(!isMatch){
            return res.status(401).json({
                message: "Invalid password"
            })
        }

        // genrate JWT token
        const token = jwt.sign(
            {
                sub:user._id.toString(),
                role:user.role
            },
            process.env.JWT_SECRET,
            {
                expiresIn: "1h"
            }
        );
        res.status(200).json({
            message: "Login successful",
            token,
            user:{
                id: user._id,
                name:user.name,
                email:user.email,
                role:user.role
            }
        });

    }catch(error){
        console.error(error);
        res.status(500).json({
            message: "Server error during login"
        });
    }
};

// get user profile
export const getProfile = async (req, res) => {
    res.status(200).json({
        message: "Protected Profile Accessed Successfully",
        user: {
            id: req.user._id,
            name: req.user.name,
            email: req.user.email,
            role: req.user.role
        }
    });

};
