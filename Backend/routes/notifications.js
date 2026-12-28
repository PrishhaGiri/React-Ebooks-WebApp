import express from "express";
import authMiddleware from "../middleware/auth.js";
import {listReads,markReads} from "../controllers/notifications.js";
const router=express.Router();
router.use(authMiddleware);
router.get("/read",listReads);
router.put("/read",markReads);
export default router;
