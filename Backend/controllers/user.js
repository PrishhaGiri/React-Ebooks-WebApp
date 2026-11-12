
import User from "../models/user.js";
import jwt from 'jsonwebtoken'

export const signup = async (req, res) => {
    try {
        const { name, email, password } = req.body;

        const existingUser = await User.findOne({ email });

        if (existingUser) {
            return res.status(409).json({
                message: "User already registered"
            });
        }

        const user = await User.create({
            name,
            email,
            password
        });

        return res.status(201).json({
            message: "User signup successful",
            user
        });

    } catch (error) {
        return res.status(500).json({
            errors: error.message
        });
    }
};


export const login = async (req, res) => {
    try {
        const { email, password } = req.body;

        // Find user in MongoDB
        const user = await User.findOne({ email });

        // Check if user exists and password matches
        if (!user || user.password !== password) {
            return res.status(401).json({
                message: "Invalid Credentials"
            });
        }
        const token=jwt.sign({
            userId:user._id
        },
         process.env.JWT_SECRET
    )
        // Login successful
        return res.status(200).json({
            success: true,
            message: "Login successful",
            token
        });

    } catch (error) {
        return res.status(500).json({
            errors: error.message
        });
    }
};


