import { Router } from "express";

import {
  getCategories,
} from "../controllers/categoryController.js";

import {
  requireDB,
} from "../middleware/dbMiddleware.js";

const router = Router();

router.get("/", requireDB, getCategories);

export default router;
