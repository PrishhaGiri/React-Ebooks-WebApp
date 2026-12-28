import express from "express";
import authMiddleware from "../middleware/auth.js";
import {getAccess,getDashboard,reviewRequest} from "../controllers/admin.js";
const router=express.Router();
router.use(authMiddleware);
router.get("/access",getAccess);
router.get("/dashboard",getDashboard);
router.put("/sponsored/:requestId/review",reviewRequest);
export default router;
