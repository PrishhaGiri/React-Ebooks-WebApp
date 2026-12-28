import express from "express";
import authMiddleware from "../middleware/auth.js";
import {
    listSaved,
    addSaved,
    removeSaved
} from "../controllers/collection.js";

const router = express.Router();

router.use(authMiddleware);

router.get("/:kind", listSaved);
router.put("/:kind/:bookId", addSaved);
router.delete("/:kind/:bookId", removeSaved);

export default router;