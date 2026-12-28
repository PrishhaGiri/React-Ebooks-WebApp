import express from "express";
import authMiddleware from "../middleware/auth.js";
import {listProgress,saveProgress} from "../controllers/reading.js";
const router=express.Router();
router.use(authMiddleware);
router.get("/",listProgress);
router.put("/:bookId",saveProgress);
export default router;
