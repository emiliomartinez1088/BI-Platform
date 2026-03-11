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
    id: "revenue",
    moduleId: "finanzas",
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
    icon: "BanknoteArrowUp",
    order: 1,
    embedUrl: null,
  },
  {
    id: "compras-gastos",
    moduleId: "compras",
    name: "Compras y Gastos",
    description: "Seguimiento de compras y gastos operativos",
    icon: "LayoutList",
    order: 1,
    embedUrl: null,
  },
  {
    id: "vacantes-headcount",
    moduleId: "capital-humano",
    name: "Headcount y Vacantes",
    description: "Control de vacantes activas, cobertura y headcount",
    icon: "Users",
    order: 1,
    embedUrl: "https://lookerstudio.google.com/embed/u/0/reporting/9e8ea638-c4b3-47f2-8c36-13e8b5efa2a8/page/p_ox3sv9xw0d",
  },
  {
    id: "altas-bajas",
    moduleId: "capital-humano",
    name: "Altas y Bajas",
    description: "Registro de altas y bajas de personal",
    icon: "FileUser",
    order: 2,
    embedUrl: null,
  },
  {
    id: "vacantes",
    moduleId: "capital-humano",
    name: "Vacantes",
    description: "Seguimiento de vacantes activas y proceso de reclutamiento",
    icon: "UserRound",
    order: 3,
    embedUrl: null,
  },
  {
    id: "monitoreo-reactivo",
    moduleId: "cmi",
    name: "Monitoreo Reactivo",
    description: "Monitoreo reactivo de custodias y atención a eventos",
    icon: "Van",
    order: 1,
    embedUrl: "https://monitoreo-numaris.replit.app/",
  },
  {
    id: "pipeline-oportunidades",
    moduleId: "marketing",
    name: "Pipeline Oportunidades",
    description: "Pipeline de oportunidades y seguimiento de deals",
    icon: "Target",
    order: 1,
    embedUrl: "https://numaris-deals.replit.app",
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
      if (existing[0].moduleId !== d.moduleId) updates.moduleId = d.moduleId;
      if (existing[0].name !== d.name) updates.name = d.name;
      if (existing[0].icon !== d.icon) updates.icon = d.icon;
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

  const seedIds = SEED_DASHBOARDS.map(d => d.id);
  const allDashboards = await db.select().from(schema.dashboards);
  for (const existing of allDashboards) {
    if (!seedIds.includes(existing.id)) {
      await db.delete(schema.dashboardPermissions)
        .where(eq(schema.dashboardPermissions.dashboardId, existing.id));
      await db.delete(schema.dashboards)
        .where(eq(schema.dashboards.id, existing.id));
      console.log(`Removed stale dashboard: ${existing.id}`);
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
