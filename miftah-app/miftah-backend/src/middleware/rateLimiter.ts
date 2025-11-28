import rateLimit from "express-rate-limit";


const Minute = 60 * 1000;
const ResquestRefresTime = 1 * Minute; // 1 minute
const RequestPerMinute = 100; // limit per IP

export const limiter = rateLimit({
  windowMs: ResquestRefresTime, 
  max: RequestPerMinute,
  standardHeaders: true,
  legacyHeaders: false,
});

