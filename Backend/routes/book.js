import express from "express";
import {listBooks,getBook} from "../controllers/book.js";

const router = express.Router();
router.get("/",listBooks);
router.get("/:id",getBook);
// Intentionally no public create/update/delete endpoints.
export default router;
