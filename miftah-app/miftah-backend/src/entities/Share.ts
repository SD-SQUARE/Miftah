import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  CreateDateColumn,
  BeforeInsert,
} from "typeorm";
import { Secret } from "./Secret.js";

@Entity()
export class Share {
  @PrimaryGeneratedColumn("uuid")
  id: string;

  @Column({ unique: true })
  token: string;

  @ManyToOne(() => Secret, { onDelete: "CASCADE" })
  secret: Secret;

  @Column({ type: "timestamp" })
  expiresAt: Date;

  @CreateDateColumn()
  createdAt: Date;

  // Ensure expiresAt has a default value if not provided
  @BeforeInsert()
  ensureExpiry() {
    if (!this.expiresAt) {
      // Default expiry: 5 minutes from creation
      this.expiresAt = new Date(Date.now() + 5 * 60 * 1000);
    }
  }
}
