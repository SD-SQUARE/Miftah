import { Request, Response } from "express";
import { AppDataSource } from "../data-source.js";
import { Secret } from "../entities/Secret.js";
import { User } from "../entities/User.js";
import { encrypt, decrypt } from "../utils/crypto.js";
import { v4 as uuidv4 } from "uuid";
import { Share } from "../entities/Share.js";

const secretRepo = () => AppDataSource.getRepository(Secret);
const userRepo = () => AppDataSource.getRepository(User);
const shareRepo = () => AppDataSource.getRepository(Share);

export async function listSecrets(req: Request, res: Response) {
  const userId = (req as any).userId;
  const list = await secretRepo().find({
    where: { owner: { id: userId } },
    select: ["id", "name", "createdAt", "updatedAt"],
  });
  return res.json(list);
}

export async function createSecret(req: Request, res: Response) {
  const userId = (req as any).userId;
  const { name, value } = req.body;
  if (!name || !value)
    return res.status(400).json({ success: false, message: "invalid_input" });
  const user = await userRepo().findOne({ where: { id: userId } });
  if (!user)
    return res.status(404).json({ success: false, message: "user_not_found" });
  const s = secretRepo().create({
    name,
    encryptedValue: encrypt(value),
    owner: user,
  });
  await secretRepo().save(s);
  return res
    .status(201)
    .json({ success: true, message: "secret_created", data: { id: s.id } });
}

export async function getSecret(req: Request, res: Response) {
  const userId = (req as any).userId;
  const s = await secretRepo().findOne({
    where: { id: req.params.id },
    relations: ["owner"],
  });
  if (!s) return res.status(404).json({ success: false, message: "not_found" });
  if (s.owner.id !== userId)
    return res.status(403).json({ success: false, message: "forbidden" });
  return res.json({
    id: s.id,
    name: s.name,
    value: decrypt(s.encryptedValue),
    createdAt: s.createdAt,
  });
}

export async function updateSecret(req: Request, res: Response) {
  const userId = (req as any).userId;
  const s = await secretRepo().findOne({
    where: { id: req.params.id },
    relations: ["owner"],
  });
  if (!s) return res.status(404).json({ success: false, message: "not_found" });
  if (s.owner.id !== userId)
    return res.status(403).json({ success: false, message: "forbidden" });
  const { name, value } = req.body;
  if (name) s.name = name;
  if (value) s.encryptedValue = encrypt(value);
  await secretRepo().save(s);
  return res.json({ success: true, message: "secret_updated" });
}

export async function deleteSecret(req: Request, res: Response) {
  const userId = (req as any).userId;
  const s = await secretRepo().findOne({
    where: { id: req.params.id },
    relations: ["owner"],
  });
  if (!s) return res.status(404).json({ success: false, message: "not_found" });
  if (s.owner.id !== userId)
    return res.status(403).json({ success: false, message: "forbidden" });
  await secretRepo().remove(s);
  return res.json({ success: true, message: "secret_deleted" });
}

export async function createShare(req: Request, res: Response) {
  const userId = (req as any).userId;
  const s = await secretRepo().findOne({
    where: { id: req.params.id },
    relations: ["owner"],
  });
  if (!s) return res.status(404).json({ success: false, message: "not_found" });
  if (s.owner.id !== userId)
    return res.status(403).json({ success: false, message: "forbidden" });
  const token = uuidv4();
  const expiresAt = new Date(
    Date.now() + parseInt(req.body.expiresIn || 300) * 1000
  );
  const share = shareRepo().create({ token, secret: s, expiresAt });
  await shareRepo().save(share);
  const url = `${
    process.env.SHARE_BASE || "http://localhost:5000"
  }/api/v1/share/${token}`;
  return res.json({ url });
}

export async function accessShare(req: Request, res: Response) {
  const token = req.params.token;
  const sh = await shareRepo().findOne({
    where: { token },
    relations: ["secret", "secret.owner"],
  });
  if (!sh || sh.expiresAt.getTime() < Date.now())
    return res
      .status(404)
      .json({ success: false, message: "invalid_or_expired" });
  return res.json({
    name: sh.secret.name,
    value: decrypt(sh.secret.encryptedValue),
  });
}
