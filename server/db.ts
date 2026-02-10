import { drizzle } from "drizzle-orm/node-postgres";
import { sql, eq } from "drizzle-orm";
import pg from "pg";
import * as schema from "@shared/schema";

if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL must be set. Did you forget to provision a database?");
}

const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
});

export const db = drizzle(pool, { schema });

const SEED_DASHBOARDS = [
  {
    id: "ventas-estadistica",
    moduleId: "ventas",
    name: "Estadística de Ventas",
    description: "Análisis estadístico de ventas, tendencias y métricas clave",
    icon: "BarChart3",
    order: 1,
  },
  {
    id: "ventas-setup",
    moduleId: "ventas",
    name: "Revenue Setup",
    description: "Ingresos, facturación y proyecciones de ventas",
    icon: "DollarSign",
    order: 2,
  },
  {
    id: "compras-gastos",
    moduleId: "compras",
    name: "Compras y Gastos",
    description: "Seguimiento de compras y gastos operativos",
    icon: "ShoppingCart",
    order: 1,
  },
];

async function seedDashboards() {
  for (const d of SEED_DASHBOARDS) {
    const existing = await db
      .select()
      .from(schema.dashboards)
      .where(eq(schema.dashboards.id, d.id));
    if (existing.length === 0) {
      await db.insert(schema.dashboards).values({
        id: d.id,
        moduleId: d.moduleId,
        name: d.name,
        description: d.description,
        icon: d.icon,
        order: String(d.order),
      });
      console.log(`Seeded dashboard: ${d.id}`);
    }
  }
}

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
    
    await seedDashboards();
    
    console.log("Database constraints verified successfully");
  } catch (error) {
    console.error("CRITICAL: Failed to create database constraints:", error);
    throw new Error("Failed to initialize database constraints. Server cannot start safely.");
  }
}
