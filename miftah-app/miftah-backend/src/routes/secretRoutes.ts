import { Router } from "express";
import { requireAuth } from "../middleware/auth.js";
import {
  listSecrets,
  createSecret,
  getSecret,
  updateSecret,
  deleteSecret,
  createShare,
} from "../controllers/secretsController.js";

const router = Router();

router.use(requireAuth);

router.get("/", listSecrets);
router.post("/", createSecret);
router.get("/:id", getSecret);
router.put("/:id", updateSecret);
router.delete("/:id", deleteSecret);
router.post("/:id/share", createShare);

export default router;
