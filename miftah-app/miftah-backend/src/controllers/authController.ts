import { Request, Response } from "express";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { AppDataSource } from "../data-source.js";
import { User } from "../entities/User.js";
import { OAuth2Client } from "google-auth-library";
import dotenv from "dotenv";
import logger from "../utils/logger.js";
dotenv.config();

const userRepo = () => AppDataSource.getRepository(User);

function createTokens(userId: string) {
  const access = jwt.sign(
    { sub: userId },
    process.env.JWT_ACCESS_SECRET || "access_secret",
    { expiresIn: "1d" }
  );
  const refresh = jwt.sign(
    { sub: userId },
    process.env.JWT_REFRESH_SECRET || "refresh_secret",
    { expiresIn: "7d" }
  );
  return { access, refresh };
}

export async function signup(req: Request, res: Response) {
  const { email, password, name } = req.body;
  if (!email || !password || !name)
    return res.status(400).json({ success: false, message: "invalid_input" });
  const repo = userRepo();
  const exist = await repo.findOne({ where: { email } });
  if (exist)
    return res.status(409).json({ success: false, message: "email_in_use" });
  const hash = await bcrypt.hash(password, 10);
  const user = repo.create({ email, passwordHash: hash , name});
  await repo.save(user);
  return res
    .status(201)
    .json({
      success: true,
      message: "account_created",
      data: { userId: user.id },
    });
}

export async function login(req: Request, res: Response) {
  const { email, password } = req.body;
  if (!email || !password)
    return res.status(400).json({ success: false, message: "invalid_input" });
  const repo = userRepo();
  const user = await repo.findOne({ where: { email } });
  if (!user || !user.passwordHash)
    return res
      .status(401)
      .json({ success: false, message: "INVALID_CREDENTIALS" });
  const ok = await bcrypt.compare(password, user.passwordHash);
  if (!ok)
    return res
      .status(401)
      .json({ success: false, message: "INVALID_CREDENTIALS" });
  const tokens = createTokens(user.id);
  res.cookie("accessToken", tokens.access, { httpOnly: true, sameSite: "lax" });
  res.cookie("refreshToken", tokens.refresh, {
    httpOnly: true,
    sameSite: "lax",
  });
  res.cookie("userId", user.id, { httpOnly: false, sameSite: "lax" });
  return res.json({
    success: true,
    message: "login_successful",
    data: { userId: user.id },
  });
}

export async function refresh(req: Request, res: Response) {
  try {
    const token = req.cookies?.refreshToken;
    if (!token)
      return res
        .status(401)
        .json({ success: false, message: "missing_refresh" });
    const payload: any = jwt.verify(
      token,
      process.env.JWT_REFRESH_SECRET || "refresh_secret"
    );
    const tokens = createTokens(payload.sub);
    res.cookie("accessToken", tokens.access, {
      httpOnly: true,
      sameSite: "lax",
    });
    return res.json({ success: true, message: "token_refreshed" });
  } catch {
    return res.status(401).json({ success: false, message: "invalid_refresh" });
  }
}

export async function logout(req: Request, res: Response) {
  res.clearCookie("accessToken");
  res.clearCookie("refreshToken");
  return res.json({ success: true, message: "logout_successful" });
}

export async function googleUrl(req: Request, res: Response) {
  const client = new OAuth2Client(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET,
    process.env.GOOGLE_REDIRECT_URI
  );
  const url = client.generateAuthUrl({
    access_type: "offline",
    scope: ["openid", "email", "profile"],
  });
  return res.json({ url });
}

export async function googleCallback(req: Request, res: Response) {
  const code = req.query.code as string;
  if (!code)
    return res.status(400).json({ success: false, message: "missing_code" });
  const client = new OAuth2Client(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET,
    process.env.GOOGLE_REDIRECT_URI
  );
  const r = await client.getToken(code);
  const idToken = r.tokens.id_token;
  if (!idToken)
    return res.status(401).json({ success: false, message: "no_id_token" });
  const ticket = await client.verifyIdToken({
    idToken,
    audience: process.env.GOOGLE_CLIENT_ID,
  });
  const payload = ticket.getPayload();
  if (!payload)
    return res.status(401).json({ success: false, message: "invalid_token" });

  logger.info(`Google login: ${JSON.stringify(payload)}`);
  const email = payload.email!;
  const name = payload.name!;
  const googleId = payload.sub!;
  const repo = userRepo();
  let user = await repo.findOne({ where: [{ googleId }, { email, name }] });
  if (!user) {
    user = repo.create({ email, name, googleId });
    await repo.save(user);
  } else if (!user.googleId) {
    user.googleId = googleId;
    await repo.save(user);
  }
  const tokens = createTokens(user.id);
  res.cookie("accessToken", tokens.access, { httpOnly: false, sameSite: "lax" });
  res.cookie("refreshToken", tokens.refresh, {
    httpOnly: false,
    sameSite: "lax",
  });
  res.cookie("userId", user.id, { httpOnly: false, sameSite: "lax" });
  return res.redirect("http://localhost:3005/secrets");
}
