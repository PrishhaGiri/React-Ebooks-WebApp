
import jwt from 'jsonwebtoken';

const authMiddleware = (req, res, next) => {
    try {
        // Extract token after "Bearer"
        const token = req.headers.authorization?.split(' ')[1];

        if (!token) {
            return res.status(401).json({
                message: "Login first"
            });
        }

        // Verify token
        const decoded = jwt.verify(
            token,
            process.env.JWT_SECRET
        );

        req.user = decoded;

        next();

    } catch (error) {
        return res.status(401).json({
            errors: "Invalid or expired token"
        });
    }
};

export default authMiddleware;
