import jwt from "jsonwebtoken";

const authMiddleware = (req, res, next) => {
  try {
    const authorization = req.headers.authorization;
    const match = typeof authorization === "string" && authorization.match(/^Bearer ([^\s]+)$/i);
    if (!match) return res.status(401).json({ message: "Login first" });

    const decoded = jwt.verify(match[1], process.env.JWT_SECRET, {
      algorithms: ["HS256"],
      issuer: "knowledge-for-all",
      audience: "knowledge-for-all-web",
      maxAge: "2h",
    });
    if (typeof decoded !== "object" || typeof decoded.userId !== "string" ||
        !/^[a-f0-9]{24}$/i.test(decoded.userId) ||
        !Number.isFinite(decoded.exp)) {
      return res.status(401).json({ message: "Invalid or expired token" });
    }
    req.user = { userId: decoded.userId };
    next();
  } catch {
    return res.status(401).json({ message: "Invalid or expired token" });
  }
};
export default authMiddleware;
