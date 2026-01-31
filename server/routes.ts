import type { Express } from "express";
import type { Server } from "http";
import { setupAuth, registerAuthRoutes, isAuthenticated } from "./replit_integrations/auth";
import { db, ensureDbConstraints } from "./db";
import { modulePermissions, userRoles, dashboards, dashboardPermissions } from "@shared/schema";
import { eq, and } from "drizzle-orm";
import { z } from "zod";

const VALID_MODULES = [
  "ventas", "operaciones", "compras", "cobranza", "almacen",
  "finanzas", "cmi", "marketing", "capital-humano", "sistemas", "bi"
] as const;

const VALID_ROLES = ["user", "admin"] as const;

const updatePermissionsSchema = z.object({
  modules: z.array(z.enum(VALID_MODULES)).default([]),
  role: z.enum(VALID_ROLES).default("user"),
});

const createUserSchema = z.object({
  email: z.string().email(),
  modules: z.array(z.enum(VALID_MODULES)).default([]),
  role: z.enum(VALID_ROLES).default("user"),
});

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  await ensureDbConstraints();
  await setupAuth(app);
  registerAuthRoutes(app);

  app.get("/api/user/permissions", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      
      const permissions = await db
        .select()
        .from(modulePermissions)
        .where(eq(modulePermissions.userId, userId));
      
      const userRole = await db
        .select()
        .from(userRoles)
        .where(eq(userRoles.userId, userId));
      
      const existingAdmins = await db
        .select()
        .from(userRoles)
        .where(eq(userRoles.role, "admin"));
      
      const role = userRole[0]?.role || "user";
      const isAdmin = role === "admin";
      const adminExists = existingAdmins.length > 0;
      
      res.json({
        role,
        isAdmin,
        adminExists,
        modules: permissions.map(p => p.moduleId),
      });
    } catch (error) {
      console.error("Error fetching permissions:", error);
      res.status(500).json({ message: "Failed to fetch permissions" });
    }
  });

  app.get("/api/admin/users", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const userRole = await db
        .select()
        .from(userRoles)
        .where(eq(userRoles.userId, userId));
      
      if (userRole[0]?.role !== "admin") {
        return res.status(403).json({ message: "Forbidden" });
      }

      const { users } = await import("@shared/schema");
      const allUsers = await db.select().from(users);
      const allRoles = await db.select().from(userRoles);
      const allPermissions = await db.select().from(modulePermissions);

      const usersWithDetails = allUsers.map(user => {
        const role = allRoles.find(r => r.userId === user.id);
        const perms = allPermissions.filter(p => p.userId === user.id);
        return {
          ...user,
          role: role?.role || "user",
          isActive: role?.isActive ?? true,
          modules: perms.map(p => p.moduleId),
        };
      });

      res.json(usersWithDetails);
    } catch (error) {
      console.error("Error fetching users:", error);
      res.status(500).json({ message: "Failed to fetch users" });
    }
  });

  app.post("/api/admin/users/:userId/permissions", isAuthenticated, async (req: any, res) => {
    try {
      const adminId = req.user.claims.sub;
      const { userId } = req.params;

      const parseResult = updatePermissionsSchema.safeParse(req.body);
      if (!parseResult.success) {
        return res.status(400).json({ 
          message: "Invalid request body",
          errors: parseResult.error.errors 
        });
      }

      const { modules, role } = parseResult.data;

      const adminRole = await db
        .select()
        .from(userRoles)
        .where(eq(userRoles.userId, adminId));
      
      if (adminRole[0]?.role !== "admin") {
        return res.status(403).json({ message: "Forbidden" });
      }

      if (adminId === userId && role !== "admin") {
        const otherAdmins = await db
          .select()
          .from(userRoles)
          .where(eq(userRoles.role, "admin"));
        
        if (otherAdmins.length <= 1) {
          return res.status(400).json({ 
            message: "Cannot demote the last admin. Assign another admin first." 
          });
        }
      }

      await db.delete(modulePermissions).where(eq(modulePermissions.userId, userId));

      if (modules.length > 0) {
        const uniqueModules = Array.from(new Set(modules));
        await db.insert(modulePermissions).values(
          uniqueModules.map((moduleId) => ({
            userId,
            moduleId,
          }))
        );
      }

      const existingRole = await db
        .select()
        .from(userRoles)
        .where(eq(userRoles.userId, userId));

      if (existingRole.length > 0) {
        await db
          .update(userRoles)
          .set({ role, updatedAt: new Date() })
          .where(eq(userRoles.userId, userId));
      } else {
        await db.insert(userRoles).values({ userId, role });
      }

      res.json({ success: true });
    } catch (error) {
      console.error("Error updating permissions:", error);
      res.status(500).json({ message: "Failed to update permissions" });
    }
  });

  app.post("/api/admin/users", isAuthenticated, async (req: any, res) => {
    try {
      const adminId = req.user.claims.sub;

      const adminRole = await db
        .select()
        .from(userRoles)
        .where(eq(userRoles.userId, adminId));
      
      if (adminRole[0]?.role !== "admin") {
        return res.status(403).json({ message: "Forbidden" });
      }

      const parseResult = createUserSchema.safeParse(req.body);
      if (!parseResult.success) {
        return res.status(400).json({ 
          message: "Invalid request body",
          errors: parseResult.error.errors 
        });
      }

      const { email: rawEmail, modules, role } = parseResult.data;
      const email = rawEmail.toLowerCase().trim();

      const { users } = await import("@shared/schema");
      
      const existingUser = await db
        .select()
        .from(users)
        .where(eq(users.email, email));

      if (existingUser.length > 0) {
        return res.status(400).json({ message: "Ya existe un usuario con este correo electrónico" });
      }

      const newUserId = `pending-${Date.now()}`;
      
      await db.transaction(async (tx) => {
        await tx.insert(users).values({
          id: newUserId,
          email,
          firstName: null,
          lastName: null,
          profileImageUrl: null,
        });

        await tx.insert(userRoles).values({
          userId: newUserId,
          role,
        });

        if (modules.length > 0) {
          const uniqueModules = [...new Set(modules)];
          for (const moduleId of uniqueModules) {
            await tx.insert(modulePermissions).values({
              userId: newUserId,
              moduleId,
            });
          }
        }
      });

      res.json({ success: true, userId: newUserId });
    } catch (error) {
      console.error("Error creating user:", error);
      res.status(500).json({ message: "Failed to create user" });
    }
  });

  app.post("/api/admin/setup-first-admin", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      
      const existingAdmins = await db
        .select()
        .from(userRoles)
        .where(eq(userRoles.role, "admin"));

      if (existingAdmins.length > 0) {
        return res.status(400).json({ message: "Admin already exists" });
      }

      const existingUserRole = await db
        .select()
        .from(userRoles)
        .where(eq(userRoles.userId, userId));

      try {
        if (existingUserRole.length > 0) {
          await db
            .update(userRoles)
            .set({ role: "admin", updatedAt: new Date() })
            .where(eq(userRoles.userId, userId));
        } else {
          await db.insert(userRoles).values({
            userId,
            role: "admin",
          });
        }
      } catch (dbError: any) {
        if (dbError.code === '23505') {
          return res.status(400).json({ message: "Admin already exists" });
        }
        throw dbError;
      }

      await db.delete(modulePermissions).where(eq(modulePermissions.userId, userId));

      await db.insert(modulePermissions).values(
        VALID_MODULES.map(moduleId => ({
          userId,
          moduleId,
        }))
      );

      res.json({ success: true, message: "You are now an admin" });
    } catch (error) {
      console.error("Error setting up admin:", error);
      res.status(500).json({ message: "Failed to setup admin" });
    }
  });

  app.get("/api/modules/:moduleId/dashboards", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { moduleId } = req.params;

      const userRole = await db
        .select()
        .from(userRoles)
        .where(eq(userRoles.userId, userId));
      
      const isAdmin = userRole[0]?.role === "admin";

      const moduleDashboards = await db
        .select()
        .from(dashboards)
        .where(eq(dashboards.moduleId, moduleId));

      if (isAdmin) {
        return res.json(moduleDashboards);
      }

      const userDashboardPerms = await db
        .select()
        .from(dashboardPermissions)
        .where(eq(dashboardPermissions.userId, userId));

      const permittedDashboardIds = new Set(userDashboardPerms.map(p => p.dashboardId));
      const accessibleDashboards = moduleDashboards.filter(d => permittedDashboardIds.has(d.id));

      res.json(accessibleDashboards);
    } catch (error) {
      console.error("Error fetching dashboards:", error);
      res.status(500).json({ message: "Failed to fetch dashboards" });
    }
  });

  app.get("/api/user/dashboard-permissions", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;

      const userRole = await db
        .select()
        .from(userRoles)
        .where(eq(userRoles.userId, userId));
      
      const isAdmin = userRole[0]?.role === "admin";

      if (isAdmin) {
        const allDashboards = await db.select().from(dashboards);
        return res.json({
          isAdmin: true,
          dashboards: allDashboards.map(d => d.id),
        });
      }

      const permissions = await db
        .select()
        .from(dashboardPermissions)
        .where(eq(dashboardPermissions.userId, userId));

      res.json({
        isAdmin: false,
        dashboards: permissions.map(p => p.dashboardId),
      });
    } catch (error) {
      console.error("Error fetching dashboard permissions:", error);
      res.status(500).json({ message: "Failed to fetch dashboard permissions" });
    }
  });

  app.get("/api/admin/dashboards", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const userRole = await db
        .select()
        .from(userRoles)
        .where(eq(userRoles.userId, userId));
      
      if (userRole[0]?.role !== "admin") {
        return res.status(403).json({ message: "Forbidden" });
      }

      const allDashboards = await db.select().from(dashboards);
      res.json(allDashboards);
    } catch (error) {
      console.error("Error fetching dashboards:", error);
      res.status(500).json({ message: "Failed to fetch dashboards" });
    }
  });

  app.get("/api/admin/users/:userId/dashboard-permissions", isAuthenticated, async (req: any, res) => {
    try {
      const adminId = req.user.claims.sub;
      const { userId } = req.params;

      const adminRole = await db
        .select()
        .from(userRoles)
        .where(eq(userRoles.userId, adminId));
      
      if (adminRole[0]?.role !== "admin") {
        return res.status(403).json({ message: "Forbidden" });
      }

      const permissions = await db
        .select()
        .from(dashboardPermissions)
        .where(eq(dashboardPermissions.userId, userId));

      res.json(permissions.map(p => p.dashboardId));
    } catch (error) {
      console.error("Error fetching user dashboard permissions:", error);
      res.status(500).json({ message: "Failed to fetch dashboard permissions" });
    }
  });

  app.post("/api/admin/users/:userId/dashboard-permissions", isAuthenticated, async (req: any, res) => {
    try {
      const adminId = req.user.claims.sub;
      const { userId } = req.params;
      const { dashboardIds } = req.body;

      if (!Array.isArray(dashboardIds)) {
        return res.status(400).json({ message: "dashboardIds must be an array" });
      }

      const adminRole = await db
        .select()
        .from(userRoles)
        .where(eq(userRoles.userId, adminId));
      
      if (adminRole[0]?.role !== "admin") {
        return res.status(403).json({ message: "Forbidden" });
      }

      await db.transaction(async (tx) => {
        await tx.delete(dashboardPermissions).where(eq(dashboardPermissions.userId, userId));

        const uniqueDashboards = [...new Set(dashboardIds as string[])];
        for (const dashboardId of uniqueDashboards) {
          await tx.insert(dashboardPermissions).values({
            userId,
            dashboardId,
          });
        }
      });

      res.json({ success: true });
    } catch (error) {
      console.error("Error updating dashboard permissions:", error);
      res.status(500).json({ message: "Failed to update dashboard permissions" });
    }
  });

  return httpServer;
}
