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
    name: "Revenue Numaris",
    description: "Análisis estadístico de ventas, tendencias y métricas clave",
    icon: "BarChart3",
    order: 1,
    embedUrl: "https://revenue.numaris.com/",
  },
  {
    id: "ventas-setup",
    moduleId: "ventas",
    name: "Ventas Setup",
    description: "Ingresos, facturación y proyecciones de ventas",
    icon: "DollarSign",
    order: 2,
    embedUrl: null,
  },
  {
    id: "compras-gastos",
    moduleId: "compras",
    name: "Compras y Gastos",
    description: "Seguimiento de compras y gastos operativos",
    icon: "ShoppingCart",
    order: 1,
    embedUrl: null,
  },
  {
    id: "capital-humano-vacantes",
    moduleId: "capital-humano",
    name: "Vacantes y Headcount",
    description: "Control de vacantes activas, cobertura y headcount",
    icon: "Users",
    order: 1,
    embedUrl: "https://lookerstudio.google.com/embed/reporting/9e8ea638-c4b3-47f2-8c36-13e8b5efa2a8/page/PeeoF",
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
        embedUrl: d.embedUrl,
      });
      console.log(`Seeded dashboard: ${d.id}`);
    } else {
      const updates: Record<string, any> = {};
      if (existing[0].name !== d.name) updates.name = d.name;
      if (existing[0].embedUrl !== (d.embedUrl ?? null)) updates.embedUrl = d.embedUrl ?? null;
      if (existing[0].order !== String(d.order)) updates.order = String(d.order);
      if (Object.keys(updates).length > 0) {
        await db.update(schema.dashboards)
          .set(updates)
          .where(eq(schema.dashboards.id, d.id));
        console.log(`Updated dashboard: ${d.id} (${Object.keys(updates).join(", ")})`);
      }
    }
  }
}

export async function ensureDbConstraints() {
  try {
    await db.execute(sql`
      DROP INDEX IF EXISTS user_roles_single_admin_idx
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
