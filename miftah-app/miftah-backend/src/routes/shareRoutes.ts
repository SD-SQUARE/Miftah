import { Router } from "express";
import { accessShare } from "../controllers/secretsController.js";

const router = Router();

router.get("/:token", accessShare);

export default router;
