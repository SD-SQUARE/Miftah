import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import dotenv from "dotenv";
dotenv.config();

export interface AuthRequest extends Request {
  userId?: string;
}

/**
 * Middleware to verify the access token of the user.
 * If the token is valid, it sets the `userId` property of the request.
 * If the token is invalid or missing, it returns a 401 error with a JSON response.
 * @param {AuthRequest} req - The request object.
 * @param {Response} res - The response object.
 * @param {NextFunction} next - The next function to call in the middleware chain.
 */
export function requireAuth(
  req: AuthRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const token = req.cookies?.accessToken;
    if (!token)
      return res.status(401).json({ success: false, message: "missing_token" });
    const payload = jwt.verify(
      token,
      process.env.JWT_ACCESS_SECRET || "access_secret"
    );
    // @ts-ignore
    req.userId = payload.sub;
    next();
  } catch {
    return res.status(401).json({ success: false, message: "invalid_token" });
  }
}
