import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  OneToMany,
} from "typeorm";
import { Secret } from "./Secret.js";

@Entity()
export class User {
  @PrimaryGeneratedColumn("uuid")
  id: string;

  @Column({ unique: true, nullable: true })
  name: string | null;

  @Column({ unique: true, nullable: true })
  email: string | null;

  @Column({ nullable: true })
  passwordHash: string | null;

  @Column({ nullable: true })
  googleId: string | null;

  @OneToMany(() => Secret, (s) => s.owner)
  secrets: Secret[];

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
