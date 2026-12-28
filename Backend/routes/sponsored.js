import express from "express";
import authMiddleware from "../middleware/auth.js";
import {listRequests,submitRequest,withdrawRequest} from "../controllers/sponsored.js";
const router=express.Router();
router.use(authMiddleware);
router.get("/",listRequests);
router.post("/",submitRequest);
router.put("/:requestId/withdraw",withdrawRequest);
export default router;
