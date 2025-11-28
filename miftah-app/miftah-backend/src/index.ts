import express from "express";
import cookieParser from "cookie-parser";
import cors from "cors";
import helmet from "helmet";
import xss from "xss-clean";
import dotenv from "dotenv";
import { AppDataSource } from "./data-source.js";
import authRoutes from "./routes/authRoutes.js";
import secretRoutes from "./routes/secretRoutes.js";
import shareRoutes from "./routes/shareRoutes.js";
import { limiter } from "./middleware/rateLimiter.js";
import logger from "./utils/logger.js";
import cron from "node-cron";
import { Share } from "./entities/Share.js";

dotenv.config();

const app = express();
const port = process.env.PORT || 3000;

/**
 * Configure CORS to allow cross-origin requests from any domain.
 * Configure helmet to set security-related HTTP headers.
 * Configure xss to prevent cross-site scripting attacks.
 * Configure express to parse JSON bodies in requests.
 * Configure cookie-parser to parse cookies in requests.
 * Configure rate limiter to limit the number of requests from the same IP address within a certain time window.
 */
app.use(cors({ origin: "http://localhost:3005", credentials: true }));
app.use(helmet());
app.use(xss());
app.use(express.json());
app.use(cookieParser());
app.use(limiter);

app.get("/", (req, res) => {
  res.send("Welcome to Miftah!");
});
const asyncWrapper = (fn) => async (req: express.Request, res: express.Response, next: express.NextFunction) => {
  try {
    await fn(req, res, next);
  } catch (err) {
    logger.error(err.stack);
    res.status(500).json({ success: false, message: "internal_error", error: err.message });
  }
};

app.use("/api/v1/auth", asyncWrapper(authRoutes));
app.use("/api/v1/secrets", asyncWrapper(secretRoutes));
app.use("/api/v1/share", asyncWrapper(shareRoutes));

// Error handler
app.use(
  (
    err: any,
    req: express.Request,
    res: express.Response,
    next: express.NextFunction
  ) => {
    logger.error(err.stack);
    res
      .status(500)
      .json({ success: false, message: "internal_error", error: err.message });
  }
);

/**
 * Starts the server by initializing the database connection and
 * starting the express server. If the database connection fails,
 * it will retry up to 10 times with a 3 second delay between
 * retries. If all retries fail, it will exit the process with a
 * status code of 1.
 */
async function startServer() {
  const maxRetries = 10;
  let retries = maxRetries;

  while (retries > 0) {
    try {
      await AppDataSource.initialize();
      logger.info("Database connected");

      // Start server
      app.listen(port, () => {
        logger.info(`Server running at http://localhost:${port}`);
      });

      // Cron job: Delete expired shares every minute
      cron.schedule("* * * * *", async () => {
        const shareRepo = AppDataSource.getRepository(Share);
        const result = await shareRepo
          .createQueryBuilder()
          .delete()
          .from(Share)
          .where("expiresAt <= :now", { now: new Date() })
          .execute();
        if (result.affected && result.affected > 0) {
          logger.info(`Deleted ${result.affected} expired share(s)`);
        }
      });

      break; // Exit the retry loop once connected
    } catch (err) {
      retries--;
      logger.error(`Database connection failed. Retries left: ${retries}`, err);
      if (retries === 0) {
        logger.error("Could not connect to database. Exiting...");
        process.exit(1);
      }
      // Wait 3 seconds before retry
      await new Promise((res) => setTimeout(res, 3000));
    }
  }
}

startServer();
