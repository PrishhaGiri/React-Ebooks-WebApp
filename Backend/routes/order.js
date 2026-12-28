import express from "express";
import authMiddleware from "../middleware/auth.js";
import {listOrders,getOrder,placeOrder} from "../controllers/order.js";
const router=express.Router();
router.use(authMiddleware);
router.get("/",listOrders);
router.get("/:orderId",getOrder);
router.post("/",placeOrder);
export default router;
