import "reflect-metadata";
import { DataSource } from "typeorm";
import { User } from "./entities/User.js";
import { Secret } from "./entities/Secret.js";
import { Share } from "./entities/Share.js";
import dotenv from "dotenv";
dotenv.config();

export const AppDataSource = new DataSource({
  type: "postgres",
  host: process.env.DATABASE_HOST || "localhost",
  port: parseInt(process.env.DATABASE_PORT || "5432"),
  username: process.env.DATABASE_USERNAME || "miftah",
  password: process.env.DATABASE_PASSWORD || "password",
  database: process.env.DATABASE_NAME || "miftahdb",
  synchronize: true,
  logging: false,
  entities: [User, Secret, Share],

  migrations: ["src/migrations/*.ts"],
});
