import jwt from "jsonwebtoken";
import User from"../models/User.js";
// verify user
export const protect = async(req, res, next) => {
    try{
        let token;
        if(
            req.headers.authorization &&
            req.headers.authorization.startsWith("Bearer ")
        ){
            token = req.headers.authorization.split(" ")[1];
        }
        if(!token) {
            return res.status(401).json({
                message:"not authorized. no token provided."
            });
        }
        
        // verify token
        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        // get current user from database
        const user = await User.findById(decoded.sub);
        if(!user) {
            return req.status(401).json({
                message:"user no longer exists"
            });
        }

        // attatch user to request
        req.user = user;

        next();
    }catch(error){
        return res.status(401).json({
            message:"invalid or expired token"

        });
    }

};

// ADMIN AUTHORIZATION
export const adminOnly = (res, req, next) => {
    if(req.user && req.user.role === 'admin') {
        return next();
    }
    return res.status(403).json({
        message: "Access Ddenied, Admin Only."
    });
};