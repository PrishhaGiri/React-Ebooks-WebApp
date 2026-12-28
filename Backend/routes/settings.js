import express from "express";
import authMiddleware from "../middleware/auth.js";
import {getSettings,saveSettings} from "../controllers/settings.js";
const router=express.Router();
router.use(authMiddleware);
router.get("/",getSettings);
router.put("/",saveSettings);
export default router;
