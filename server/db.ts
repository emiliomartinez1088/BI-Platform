import { drizzle } from "drizzle-orm/node-postgres";
import { sql } from "drizzle-orm";
import pg from "pg";
import * as schema from "@shared/schema";

if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL must be set. Did you forget to provision a database?");
}

const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
});

export const db = drizzle(pool, { schema });

export async function ensureDbConstraints() {
  try {
    await db.execute(sql`
      CREATE UNIQUE INDEX IF NOT EXISTS user_roles_single_admin_idx 
      ON user_roles (role) 
      WHERE role = 'admin'
    `);
    
    await db.execute(sql`
      CREATE UNIQUE INDEX IF NOT EXISTS users_email_unique_idx 
      ON users (LOWER(email)) 
      WHERE email IS NOT NULL
    `);
    
    console.log("Database constraints verified successfully");
  } catch (error) {
    console.error("CRITICAL: Failed to create database constraints:", error);
    throw new Error("Failed to initialize database constraints. Server cannot start safely.");
  }
}
