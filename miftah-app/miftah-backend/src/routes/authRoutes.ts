import { Router } from "express";
import {
  signup,
  login,
  refresh,
  logout,
  googleUrl,
  googleCallback,
} from "../controllers/authController.js";

const router = Router();

router.post("/signup", signup);
router.post("/login", login);
router.post("/refresh", refresh);
router.post("/logout", logout);
router.get("/google/url", googleUrl);
router.get("/google/callback", googleCallback);

export default router;
