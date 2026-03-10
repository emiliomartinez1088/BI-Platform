import type { Express } from "express";
import type { Server } from "http";
import { setupAuth, registerAuthRoutes, isAuthenticated } from "./replit_integrations/auth";
import { db, ensureDbConstraints } from "./db";
import { modulePermissions, userRoles, dashboards, dashboardPermissions, adminNotifications, activityLog } from "@shared/schema";
import { users } from "@shared/models/auth";
import { eq, and, desc, asc, count, max, sql } from "drizzle-orm";
import { z } from "zod";
import { supabase } from "./supabase";

const VALID_MODULES = [
  "ventas", "operaciones", "compras", "cobranza", "almacen",
  "finanzas", "cmi", "marketing", "capital-humano", "sistemas", "bi"
] as const;

const VALID_ROLES = ["colaborador", "direccion", "admin"] as const;

const updatePermissionsSchema = z.object({
  modules: z.array(z.enum(VALID_MODULES)).default([]),
  role: z.enum(VALID_ROLES).default("colaborador"),
});

const createUserSchema = z.object({
  email: z.string().email(),
  firstName: z.string().optional().default(""),
  lastName: z.string().optional().default(""),
  profileImageUrl: z.string().optional().default(""),
  modules: z.array(z.enum(VALID_MODULES)).default([]),
  dashboardIds: z.array(z.string()).default([]),
  role: z.enum(VALID_ROLES).default("colaborador"),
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
      
      const rawRole = userRole[0]?.role || "colaborador";
      const role = rawRole === "user" ? "colaborador" : rawRole;
      const isAdmin = role === "admin";
      const isDireccion = role === "direccion";
      
      res.json({
        role,
        isAdmin,
        modules: (isAdmin || isDireccion) ? VALID_MODULES.slice() : permissions.map(p => p.moduleId),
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
      const allUsers = await db.select().from(users).orderBy(desc(users.createdAt));
      const allRoles = await db.select().from(userRoles);
      const allPermissions = await db.select().from(modulePermissions);
      const allDashboardPerms = await db.select().from(dashboardPermissions);
      const allDashboards = await db.select().from(dashboards);
      const dashboardMap = Object.fromEntries(allDashboards.map(d => [d.id, d]));

      const lastDashViewRows = await db
        .select({
          userId: activityLog.userId,
          lastVisit: sql<string>`MAX(${activityLog.createdAt})`,
        })
        .from(activityLog)
        .where(eq(activityLog.action, "dashboard_view"))
        .groupBy(activityLog.userId);
      const lastDashVisitMap = Object.fromEntries(
        lastDashViewRows.map(r => [r.userId, r.lastVisit ? r.lastVisit.replace(' ', 'T') + 'Z' : null])
      );

      const usersWithDetails = allUsers.map(user => {
        const role = allRoles.find(r => r.userId === user.id);
        const perms = allPermissions.filter(p => p.userId === user.id);
        const dashPerms = allDashboardPerms.filter(p => p.userId === user.id);
        const rawRole = role?.role || "colaborador";
        const normalizedRole = rawRole === "user" ? "colaborador" : rawRole;
        const lastDash = user.lastDashboardId ? dashboardMap[user.lastDashboardId] : null;
        return {
          ...user,
          role: normalizedRole,
          isActive: role?.isActive ?? true,
          modules: perms.map(p => p.moduleId),
          dashboardIds: dashPerms.map(p => p.dashboardId),
          lastLoginAt: user.lastLoginAt,
          lastDashboardId: user.lastDashboardId,
          lastDashboardName: lastDash?.name || null,
          lastDashboardVisitAt: lastDashVisitMap[user.id] || null,
        };
      });

      res.json(usersWithDetails);
    } catch (error) {
      console.error("Error fetching users:", error);
      res.status(500).json({ message: "Failed to fetch users" });
    }
  });

  app.patch("/api/admin/users/:userId/profile", isAuthenticated, async (req: any, res) => {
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

      const profileSchema = z.object({
        firstName: z.string().optional(),
        lastName: z.string().optional(),
        profileImageUrl: z.string().url().or(z.literal("")).optional(),
      });

      const parseResult = profileSchema.safeParse(req.body);
      if (!parseResult.success) {
        return res.status(400).json({
          message: "Invalid request body",
          errors: parseResult.error.errors,
        });
      }

      const updates: Record<string, any> = { updatedAt: new Date() };
      if (parseResult.data.firstName !== undefined) updates.firstName = parseResult.data.firstName;
      if (parseResult.data.lastName !== undefined) updates.lastName = parseResult.data.lastName;
      if (parseResult.data.profileImageUrl !== undefined) updates.profileImageUrl = parseResult.data.profileImageUrl || null;

      await db.update(users).set(updates).where(eq(users.id, userId));

      res.json({ success: true });
    } catch (error) {
      console.error("Error updating user profile:", error);
      res.status(500).json({ message: "Failed to update user profile" });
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

      const { email: rawEmail, firstName, lastName, profileImageUrl, modules, dashboardIds, role } = parseResult.data;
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
          firstName: firstName || null,
          lastName: lastName || null,
          profileImageUrl: profileImageUrl || null,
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

        if (dashboardIds.length > 0) {
          const uniqueDashboards = [...new Set(dashboardIds)];
          for (const dashboardId of uniqueDashboards) {
            await tx.insert(dashboardPermissions).values({
              userId: newUserId,
              dashboardId,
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

  app.delete("/api/admin/users/:userId", isAuthenticated, async (req: any, res) => {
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

      if (adminId === userId) {
        return res.status(400).json({ message: "No puedes eliminarte a ti mismo" });
      }

      const targetUserRole = await db
        .select()
        .from(userRoles)
        .where(eq(userRoles.userId, userId));

      if (targetUserRole[0]?.role === "admin") {
        const allAdmins = await db
          .select()
          .from(userRoles)
          .where(eq(userRoles.role, "admin"));
        
        if (allAdmins.length <= 1) {
          return res.status(400).json({ message: "No puedes eliminar al único administrador" });
        }
      }

      const { users } = await import("@shared/schema");

      await db.delete(dashboardPermissions).where(eq(dashboardPermissions.userId, userId));
      await db.delete(modulePermissions).where(eq(modulePermissions.userId, userId));
      await db.delete(userRoles).where(eq(userRoles.userId, userId));
      await db.delete(users).where(eq(users.id, userId));

      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting user:", error);
      res.status(500).json({ message: "Failed to delete user" });
    }
  });

  // Admin notifications endpoints
  app.get("/api/admin/notifications", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;

      const userRole = await db
        .select()
        .from(userRoles)
        .where(eq(userRoles.userId, userId));

      if (userRole[0]?.role !== "admin") {
        return res.status(403).json({ message: "Admin access required" });
      }

      const notificationsWithUser = await db
        .select({
          id: adminNotifications.id,
          type: adminNotifications.type,
          relatedUserId: adminNotifications.relatedUserId,
          message: adminNotifications.message,
          isRead: adminNotifications.isRead,
          createdAt: adminNotifications.createdAt,
          userFirstName: users.firstName,
          userLastName: users.lastName,
          userEmail: users.email,
          userProfileImageUrl: users.profileImageUrl,
        })
        .from(adminNotifications)
        .leftJoin(users, eq(adminNotifications.relatedUserId, users.id))
        .orderBy(desc(adminNotifications.createdAt))
        .limit(50);

      const [countResult] = await db
        .select({ count: count() })
        .from(adminNotifications)
        .where(eq(adminNotifications.isRead, false));

      const unreadCount = countResult?.count ?? 0;

      res.json({ notifications: notificationsWithUser, unreadCount });
    } catch (error) {
      console.error("Error fetching notifications:", error);
      res.status(500).json({ message: "Failed to fetch notifications" });
    }
  });

  app.post("/api/admin/notifications/:notificationId/read", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { notificationId } = req.params;

      const userRole = await db
        .select()
        .from(userRoles)
        .where(eq(userRoles.userId, userId));

      if (userRole[0]?.role !== "admin") {
        return res.status(403).json({ message: "Admin access required" });
      }

      await db
        .update(adminNotifications)
        .set({ isRead: true })
        .where(eq(adminNotifications.id, notificationId));

      res.json({ success: true });
    } catch (error) {
      console.error("Error marking notification as read:", error);
      res.status(500).json({ message: "Failed to mark notification as read" });
    }
  });

  app.post("/api/admin/notifications/mark-all-read", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;

      const userRole = await db
        .select()
        .from(userRoles)
        .where(eq(userRoles.userId, userId));

      if (userRole[0]?.role !== "admin") {
        return res.status(403).json({ message: "Admin access required" });
      }

      await db
        .update(adminNotifications)
        .set({ isRead: true })
        .where(eq(adminNotifications.isRead, false));

      res.json({ success: true });
    } catch (error) {
      console.error("Error marking all notifications as read:", error);
      res.status(500).json({ message: "Failed to mark all notifications as read" });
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
      
      const userRoleVal = userRole[0]?.role;
      const isAdmin = userRoleVal === "admin";
      const isDireccion = userRoleVal === "direccion";

      const moduleDashboards = await db
        .select()
        .from(dashboards)
        .where(eq(dashboards.moduleId, moduleId))
        .orderBy(asc(dashboards.order));

      if (isAdmin || isDireccion) {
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

  app.get("/api/dashboards/:dashboardId", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { dashboardId } = req.params;

      const dashboard = await db
        .select()
        .from(dashboards)
        .where(eq(dashboards.id, dashboardId));

      if (!dashboard.length) {
        return res.status(404).json({ message: "Dashboard not found" });
      }

      const userRole = await db
        .select()
        .from(userRoles)
        .where(eq(userRoles.userId, userId));
      
      const isAdminOrDir = userRole[0]?.role === "admin" || userRole[0]?.role === "direccion";

      if (isAdminOrDir) {
        return res.json(dashboard[0]);
      }

      const userDashboardPerm = await db
        .select()
        .from(dashboardPermissions)
        .where(
          and(
            eq(dashboardPermissions.userId, userId),
            eq(dashboardPermissions.dashboardId, dashboardId)
          )
        );

      if (!userDashboardPerm.length) {
        return res.status(403).json({ message: "Access denied" });
      }

      res.json(dashboard[0]);
    } catch (error) {
      console.error("Error fetching dashboard:", error);
      res.status(500).json({ message: "Failed to fetch dashboard" });
    }
  });

  const applyNullableFilter = (query: any, field: string, values: string[], mode: string = "include") => {
    if (values.length === 0) return query;
    const hasSinAsignar = values.includes('Sin asignar');
    const namedValues = values.filter(s => s !== 'Sin asignar');

    if (mode === "exclude") {
      if (hasSinAsignar && namedValues.length > 0) {
        query = query.not(field, 'in', `(${namedValues.map(s => `"${s}"`).join(',')})`)
          .not(field, 'is', null)
          .neq(field, '');
      } else if (hasSinAsignar) {
        query = query.not(field, 'is', null).neq(field, '');
      } else {
        query = query.not(field, 'in', `(${namedValues.map(s => `"${s}"`).join(',')})`);
      }
    } else {
      if (hasSinAsignar && namedValues.length > 0) {
        query = query.or(`${field}.in.(${namedValues.map(s => `"${s}"`).join(',')}),${field}.is.null,${field}.eq.""`);
      } else if (hasSinAsignar) {
        query = query.or(`${field}.is.null,${field}.eq.""`);
      } else {
        query = query.in(field, namedValues);
      }
    }
    return query;
  };

  const applySectorFilter = (query: any, sectors: string[], mode: string = "include") => applyNullableFilter(query, 'sector', sectors, mode);
  const applyMarcaFilter = (query: any, marcas: string[], mode: string = "include") => applyNullableFilter(query, 'marca_numaris', marcas, mode);
  const applyResponsableFilter = (query: any, responsables: string[], mode: string = "include") => applyNullableFilter(query, 'responsable', responsables, mode);
  const applyCompanyNameFilter = (query: any, companies: string[], mode: string = "include") => applyNullableFilter(query, 'company_name', companies, mode);
  const applySubcategoriaFilter = (query: any, subcategorias: string[], mode: string = "include") => applyNullableFilter(query, 'subcategoria', subcategorias, mode);
  const applyTeamComercialFilter = (query: any, teams: string[], mode: string = "include") => applyNullableFilter(query, 'team_comercial', teams, mode);

  const parseFilterModes = (query: any) => ({
    sectorMode: (query.sector_mode as string) || "include",
    unidadNegocioMode: (query.unidad_negocio_mode as string) || "include",
    responsableMode: (query.responsable_mode as string) || "include",
    marcaNumarisMode: (query.marca_numaris_mode as string) || "include",
    companyNameMode: (query.company_name_mode as string) || "include",
    subcategoriaMode: (query.subcategoria_mode as string) || "include",
    teamComercialMode: (query.team_comercial_mode as string) || "include",
  });

  app.get("/api/revenue/totals", isAuthenticated, async (req: any, res) => {
    try {
      if (!supabase) {
        return res.status(500).json({ message: "Supabase connection not configured" });
      }

      const { startDate, endDate, sector, unidad_negocio, responsable, marca_numaris, company_name: companyNameParam, subcategoria: subcategoriaParam, team_comercial: teamComercialParam } = req.query;

      const sectors = sector ? (sector as string).split(",") : [];
      const unidadNegocios = unidad_negocio ? (unidad_negocio as string).split(",") : [];
      const responsables = responsable ? (responsable as string).split(",") : [];
      const marcasNumaris = marca_numaris ? (marca_numaris as string).split(",") : [];
      const companyNames = companyNameParam ? (companyNameParam as string).split(",") : [];
      const subcategorias = subcategoriaParam ? (subcategoriaParam as string).split(",") : [];
      const teamsComercial = teamComercialParam ? (teamComercialParam as string).split(",") : [];
      const { sectorMode, unidadNegocioMode, responsableMode, marcaNumarisMode, companyNameMode, subcategoriaMode, teamComercialMode } = parseFilterModes(req.query);

      console.log("Filters:", { startDate, endDate, sectors, unidadNegocios, responsables, marcasNumaris });

      // Paginate through all results (Supabase limits to 1000 per request)
      const pageSize = 1000;
      
      // Fetch revenue_numaris data
      let numarisData: any[] = [];
      let from = 0;
      let hasMore = true;

      while (hasMore) {
        let query = supabase
          .from('revenue_numaris')
          .select('sub_total, total_quantity')
          .range(from, from + pageSize - 1);

        if (startDate) {
          query = query.gte('fecha_emision', startDate);
        }
        if (endDate) {
          query = query.lte('fecha_emision', endDate);
        }
        query = applySectorFilter(query, sectors, sectorMode);
        if (unidadNegocios.length > 0) {
          if (unidadNegocioMode === "exclude") {
            query = query.not('unidad_negocio', 'in', `(${unidadNegocios.join(',')})`);
          } else {
            query = query.in('unidad_negocio', unidadNegocios);
          }
        }
        if (responsables.length > 0) {
          query = applyResponsableFilter(query, responsables, responsableMode);
        }
        query = applyMarcaFilter(query, marcasNumaris, marcaNumarisMode);
        if (companyNames.length > 0) query = applyCompanyNameFilter(query, companyNames, companyNameMode);
        if (teamsComercial.length > 0) query = applyTeamComercialFilter(query, teamsComercial, teamComercialMode);
        if (subcategorias.length > 0) query = applySubcategoriaFilter(query, subcategorias, subcategoriaMode);

        const { data, error } = await query;

        if (error) {
          console.error("Supabase error (numaris):", error);
          return res.status(500).json({ message: "Failed to fetch revenue data", error: error.message });
        }

        if (data && data.length > 0) {
          numarisData = numarisData.concat(data);
          from += pageSize;
          hasMore = data.length === pageSize;
        } else {
          hasMore = false;
        }
      }

      // Fetch revenue_cuotas data
      let cuotasData: any[] = [];
      from = 0;
      hasMore = true;

      while (hasMore) {
        let query = supabase
          .from('revenue_cuota')
          .select('sub_total, total_quantity')
          .range(from, from + pageSize - 1);

        if (startDate) {
          query = query.gte('fecha', startDate);
        }
        if (endDate) {
          query = query.lte('fecha', endDate);
        }
        query = applySectorFilter(query, sectors, sectorMode);
        if (unidadNegocios.length > 0) {
          if (unidadNegocioMode === "exclude") {
            query = query.not('unidad_negocio', 'in', `(${unidadNegocios.join(',')})`);
          } else {
            query = query.in('unidad_negocio', unidadNegocios);
          }
        }
        if (responsables.length > 0) {
          query = applyResponsableFilter(query, responsables, responsableMode);
        }
        query = applyMarcaFilter(query, marcasNumaris, marcaNumarisMode);
        if (subcategorias.length > 0) query = applySubcategoriaFilter(query, subcategorias, subcategoriaMode);
        if (teamsComercial.length > 0) query = applyTeamComercialFilter(query, teamsComercial, teamComercialMode);

        const { data, error } = await query;

        if (error) {
          console.error("Supabase error (cuotas):", error);
          return res.status(500).json({ message: "Failed to fetch cuotas data", error: error.message });
        }

        if (data && data.length > 0) {
          cuotasData = cuotasData.concat(data);
          from += pageSize;
          hasMore = data.length === pageSize;
        } else {
          hasMore = false;
        }
      }

      console.log("Total rows fetched - numaris:", numarisData.length, "cuotas:", cuotasData.length);

      // Calculate numaris totals
      const totalMonto = numarisData.reduce((sum, row) => {
        const value = Number(row.sub_total) || 0;
        return sum + value;
      }, 0);

      const totalSetup = numarisData.reduce((sum, row) => {
        const value = Number(row.total_quantity) || 0;
        return sum + value;
      }, 0);

      // Calculate cuotas totals
      const cuotasMonto = cuotasData.reduce((sum, row) => {
        const value = Number(row.sub_total) || 0;
        return sum + value;
      }, 0);

      const cuotasSetup = cuotasData.reduce((sum, row) => {
        const value = Number(row.total_quantity) || 0;
        return sum + value;
      }, 0);

      // Calculate percentages
      const montoPercent = cuotasMonto > 0 ? (totalMonto / cuotasMonto) * 100 : null;
      const setupPercent = cuotasSetup > 0 ? (totalSetup / cuotasSetup) * 100 : null;

      console.log("Calculated totals:", { totalMonto, totalSetup, cuotasMonto, cuotasSetup, montoPercent, setupPercent });

      res.json({
        montoTotal: totalMonto,
        setupTotal: totalSetup,
        cuotasMonto: cuotasMonto,
        cuotasSetup: cuotasSetup,
        montoPercent: montoPercent !== null ? Math.round(montoPercent * 10) / 10 : null,
        setupPercent: setupPercent !== null ? Math.round(setupPercent * 10) / 10 : null,
      });
    } catch (error) {
      console.error("Error fetching revenue totals:", error);
      res.status(500).json({ message: "Failed to fetch revenue totals" });
    }
  });

  app.get("/api/revenue/by-responsable", isAuthenticated, async (req: any, res) => {
    try {
      if (!supabase) {
        return res.status(500).json({ message: "Supabase connection not configured" });
      }

      const { startDate, endDate, sector, unidad_negocio, responsable, marca_numaris, company_name: companyNameParam, subcategoria: subcategoriaParam, team_comercial: teamComercialParam } = req.query;

      const sectors = sector ? (sector as string).split(",") : [];
      const unidadNegocios = unidad_negocio ? (unidad_negocio as string).split(",") : [];
      const responsables = responsable ? (responsable as string).split(",") : [];
      const marcasNumaris = marca_numaris ? (marca_numaris as string).split(",") : [];
      const companyNames = companyNameParam ? (companyNameParam as string).split(",") : [];
      const subcategorias = subcategoriaParam ? (subcategoriaParam as string).split(",") : [];
      const teamsComercial = teamComercialParam ? (teamComercialParam as string).split(",") : [];
      const { sectorMode, unidadNegocioMode, responsableMode, marcaNumarisMode, companyNameMode, subcategoriaMode, teamComercialMode } = parseFilterModes(req.query);

      const pageSize = 1000;

      let numarisData: any[] = [];
      let from = 0;
      let hasMore = true;

      while (hasMore) {
        let query = supabase
          .from('revenue_numaris')
          .select('responsable, sub_total, total_quantity')
          .range(from, from + pageSize - 1);

        if (startDate) query = query.gte('fecha_emision', startDate);
        if (endDate) query = query.lte('fecha_emision', endDate);
        query = applySectorFilter(query, sectors, sectorMode);
        if (unidadNegocios.length > 0) {
          if (unidadNegocioMode === "exclude") {
            query = query.not('unidad_negocio', 'in', `(${unidadNegocios.join(',')})`);
          } else {
            query = query.in('unidad_negocio', unidadNegocios);
          }
        }
        if (responsables.length > 0) query = applyResponsableFilter(query, responsables, responsableMode);
        query = applyMarcaFilter(query, marcasNumaris, marcaNumarisMode);
        if (companyNames.length > 0) query = applyCompanyNameFilter(query, companyNames, companyNameMode);
        if (teamsComercial.length > 0) query = applyTeamComercialFilter(query, teamsComercial, teamComercialMode);
        if (subcategorias.length > 0) query = applySubcategoriaFilter(query, subcategorias, subcategoriaMode);

        const { data, error } = await query;
        if (error) {
          console.error("Supabase error (numaris by-responsable):", error);
          return res.status(500).json({ message: "Failed to fetch revenue data", error: error.message });
        }
        if (data && data.length > 0) {
          numarisData = numarisData.concat(data);
          from += pageSize;
          hasMore = data.length === pageSize;
        } else {
          hasMore = false;
        }
      }

      let cuotasData: any[] = [];
      from = 0;
      hasMore = true;

      while (hasMore) {
        let query = supabase
          .from('revenue_cuota')
          .select('responsable, sub_total, total_quantity')
          .range(from, from + pageSize - 1);

        if (startDate) query = query.gte('fecha', startDate);
        if (endDate) query = query.lte('fecha', endDate);
        query = applySectorFilter(query, sectors, sectorMode);
        if (unidadNegocios.length > 0) {
          if (unidadNegocioMode === "exclude") {
            query = query.not('unidad_negocio', 'in', `(${unidadNegocios.join(',')})`);
          } else {
            query = query.in('unidad_negocio', unidadNegocios);
          }
        }
        if (responsables.length > 0) query = applyResponsableFilter(query, responsables, responsableMode);
        query = applyMarcaFilter(query, marcasNumaris, marcaNumarisMode);
        if (subcategorias.length > 0) query = applySubcategoriaFilter(query, subcategorias, subcategoriaMode);
        if (teamsComercial.length > 0) query = applyTeamComercialFilter(query, teamsComercial, teamComercialMode);

        const { data, error } = await query;
        if (error) {
          console.error("Supabase error (cuotas by-responsable):", error);
          return res.status(500).json({ message: "Failed to fetch cuotas data", error: error.message });
        }
        if (data && data.length > 0) {
          cuotasData = cuotasData.concat(data);
          from += pageSize;
          hasMore = data.length === pageSize;
        } else {
          hasMore = false;
        }
      }

      const responsableMap: Record<string, { setupFacturado: number; montoFacturado: number; setupCuota: number; montoCuota: number }> = {};

      for (const row of numarisData) {
        const name = row.responsable || "Sin asignar";
        if (!responsableMap[name]) {
          responsableMap[name] = { setupFacturado: 0, montoFacturado: 0, setupCuota: 0, montoCuota: 0 };
        }
        responsableMap[name].setupFacturado += Number(row.total_quantity) || 0;
        responsableMap[name].montoFacturado += Number(row.sub_total) || 0;
      }

      for (const row of cuotasData) {
        const name = row.responsable || "Sin asignar";
        if (!responsableMap[name]) {
          responsableMap[name] = { setupFacturado: 0, montoFacturado: 0, setupCuota: 0, montoCuota: 0 };
        }
        responsableMap[name].setupCuota += Number(row.total_quantity) || 0;
        responsableMap[name].montoCuota += Number(row.sub_total) || 0;
      }

      const result = Object.entries(responsableMap).map(([name, data]) => ({
        responsable: name,
        setupFacturado: data.setupFacturado,
        setupCuota: data.setupCuota,
        setupAvance: data.setupCuota > 0 ? Math.round((data.setupFacturado / data.setupCuota) * 1000) / 10 : null,
        montoFacturado: data.montoFacturado,
        montoCuota: data.montoCuota,
        montoAvance: data.montoCuota > 0 ? Math.round((data.montoFacturado / data.montoCuota) * 1000) / 10 : null,
      }));

      result.sort((a, b) => b.montoFacturado - a.montoFacturado);

      res.json(result);
    } catch (error) {
      console.error("Error fetching revenue by responsable:", error);
      res.status(500).json({ message: "Failed to fetch revenue by responsable" });
    }
  });

  app.get("/api/revenue/by-sector", isAuthenticated, async (req: any, res) => {
    try {
      if (!supabase) {
        return res.status(500).json({ message: "Supabase connection not configured" });
      }

      const { startDate, endDate, sector, unidad_negocio, responsable, marca_numaris, company_name: companyNameParam, subcategoria: subcategoriaParam, team_comercial: teamComercialParam } = req.query;

      const sectors = sector ? (sector as string).split(",") : [];
      const unidadNegocios = unidad_negocio ? (unidad_negocio as string).split(",") : [];
      const responsables = responsable ? (responsable as string).split(",") : [];
      const marcasNumaris = marca_numaris ? (marca_numaris as string).split(",") : [];
      const companyNames = companyNameParam ? (companyNameParam as string).split(",") : [];
      const subcategorias = subcategoriaParam ? (subcategoriaParam as string).split(",") : [];
      const teamsComercial = teamComercialParam ? (teamComercialParam as string).split(",") : [];
      const { sectorMode, unidadNegocioMode, responsableMode, marcaNumarisMode, companyNameMode, subcategoriaMode, teamComercialMode } = parseFilterModes(req.query);

      const pageSize = 1000;

      let numarisData: any[] = [];
      let from = 0;
      let hasMore = true;

      while (hasMore) {
        let query = supabase
          .from('revenue_numaris')
          .select('sector, sub_total, total_quantity')
          .range(from, from + pageSize - 1);

        if (startDate) query = query.gte('fecha_emision', startDate);
        if (endDate) query = query.lte('fecha_emision', endDate);
        query = applySectorFilter(query, sectors, sectorMode);
        if (unidadNegocios.length > 0) {
          if (unidadNegocioMode === "exclude") {
            query = query.not('unidad_negocio', 'in', `(${unidadNegocios.join(',')})`);
          } else {
            query = query.in('unidad_negocio', unidadNegocios);
          }
        }
        if (responsables.length > 0) query = applyResponsableFilter(query, responsables, responsableMode);
        query = applyMarcaFilter(query, marcasNumaris, marcaNumarisMode);
        if (companyNames.length > 0) query = applyCompanyNameFilter(query, companyNames, companyNameMode);
        if (teamsComercial.length > 0) query = applyTeamComercialFilter(query, teamsComercial, teamComercialMode);
        if (subcategorias.length > 0) query = applySubcategoriaFilter(query, subcategorias, subcategoriaMode);

        const { data, error } = await query;
        if (error) {
          console.error("Supabase error (numaris by-sector):", error);
          return res.status(500).json({ message: "Failed to fetch revenue data", error: error.message });
        }
        if (data && data.length > 0) {
          numarisData = numarisData.concat(data);
          from += pageSize;
          hasMore = data.length === pageSize;
        } else {
          hasMore = false;
        }
      }

      let cuotasData: any[] = [];
      from = 0;
      hasMore = true;

      while (hasMore) {
        let query = supabase
          .from('revenue_cuota')
          .select('sector, sub_total, total_quantity')
          .range(from, from + pageSize - 1);

        if (startDate) query = query.gte('fecha', startDate);
        if (endDate) query = query.lte('fecha', endDate);
        query = applySectorFilter(query, sectors, sectorMode);
        if (unidadNegocios.length > 0) {
          if (unidadNegocioMode === "exclude") {
            query = query.not('unidad_negocio', 'in', `(${unidadNegocios.join(',')})`);
          } else {
            query = query.in('unidad_negocio', unidadNegocios);
          }
        }
        if (responsables.length > 0) query = applyResponsableFilter(query, responsables, responsableMode);
        query = applyMarcaFilter(query, marcasNumaris, marcaNumarisMode);
        if (subcategorias.length > 0) query = applySubcategoriaFilter(query, subcategorias, subcategoriaMode);
        if (teamsComercial.length > 0) query = applyTeamComercialFilter(query, teamsComercial, teamComercialMode);

        const { data, error } = await query;
        if (error) {
          console.error("Supabase error (cuotas by-sector):", error);
          return res.status(500).json({ message: "Failed to fetch cuotas data", error: error.message });
        }
        if (data && data.length > 0) {
          cuotasData = cuotasData.concat(data);
          from += pageSize;
          hasMore = data.length === pageSize;
        } else {
          hasMore = false;
        }
      }

      const sectorMap: Record<string, { setupFacturado: number; montoFacturado: number; setupCuota: number; montoCuota: number }> = {};

      for (const row of numarisData) {
        const name = row.sector || "Sin asignar";
        if (!sectorMap[name]) {
          sectorMap[name] = { setupFacturado: 0, montoFacturado: 0, setupCuota: 0, montoCuota: 0 };
        }
        sectorMap[name].setupFacturado += Number(row.total_quantity) || 0;
        sectorMap[name].montoFacturado += Number(row.sub_total) || 0;
      }

      for (const row of cuotasData) {
        const name = row.sector || "Sin asignar";
        if (!sectorMap[name]) {
          sectorMap[name] = { setupFacturado: 0, montoFacturado: 0, setupCuota: 0, montoCuota: 0 };
        }
        sectorMap[name].setupCuota += Number(row.total_quantity) || 0;
        sectorMap[name].montoCuota += Number(row.sub_total) || 0;
      }

      const result = Object.entries(sectorMap).map(([name, data]) => ({
        sector: name,
        setupFacturado: data.setupFacturado,
        setupCuota: data.setupCuota,
        setupAvance: data.setupCuota > 0 ? Math.round((data.setupFacturado / data.setupCuota) * 1000) / 10 : null,
        montoFacturado: data.montoFacturado,
        montoCuota: data.montoCuota,
        montoAvance: data.montoCuota > 0 ? Math.round((data.montoFacturado / data.montoCuota) * 1000) / 10 : null,
      }));

      result.sort((a, b) => b.montoFacturado - a.montoFacturado);

      res.json(result);
    } catch (error) {
      console.error("Error fetching revenue by sector:", error);
      res.status(500).json({ message: "Failed to fetch revenue by sector" });
    }
  });

  app.get("/api/revenue/by-sub-sector", isAuthenticated, async (req: any, res) => {
    try {
      if (!supabase) {
        return res.status(500).json({ message: "Supabase connection not configured" });
      }

      const { startDate, endDate, sector, unidad_negocio, responsable, marca_numaris, company_name: companyNameParam, subcategoria: subcategoriaParam, team_comercial: teamComercialParam } = req.query;

      const sectors = sector ? (sector as string).split(",") : [];
      const unidadNegocios = unidad_negocio ? (unidad_negocio as string).split(",") : [];
      const responsables = responsable ? (responsable as string).split(",") : [];
      const marcasNumaris = marca_numaris ? (marca_numaris as string).split(",") : [];
      const companyNames = companyNameParam ? (companyNameParam as string).split(",") : [];
      const subcategorias = subcategoriaParam ? (subcategoriaParam as string).split(",") : [];
      const teamsComercial = teamComercialParam ? (teamComercialParam as string).split(",") : [];
      const { sectorMode, unidadNegocioMode, responsableMode, marcaNumarisMode, companyNameMode, subcategoriaMode, teamComercialMode } = parseFilterModes(req.query);

      const pageSize = 1000;

      let numarisData: any[] = [];
      let from = 0;
      let hasMore = true;

      while (hasMore) {
        let query = supabase
          .from('revenue_numaris')
          .select('sub_sector, sub_total, total_quantity')
          .range(from, from + pageSize - 1);

        if (startDate) query = query.gte('fecha_emision', startDate);
        if (endDate) query = query.lte('fecha_emision', endDate);
        query = applySectorFilter(query, sectors, sectorMode);
        if (unidadNegocios.length > 0) {
          if (unidadNegocioMode === "exclude") {
            query = query.not('unidad_negocio', 'in', `(${unidadNegocios.join(',')})`);
          } else {
            query = query.in('unidad_negocio', unidadNegocios);
          }
        }
        if (responsables.length > 0) query = applyResponsableFilter(query, responsables, responsableMode);
        query = applyMarcaFilter(query, marcasNumaris, marcaNumarisMode);
        if (companyNames.length > 0) query = applyCompanyNameFilter(query, companyNames, companyNameMode);
        if (teamsComercial.length > 0) query = applyTeamComercialFilter(query, teamsComercial, teamComercialMode);
        if (subcategorias.length > 0) query = applySubcategoriaFilter(query, subcategorias, subcategoriaMode);

        const { data, error } = await query;
        if (error) {
          console.error("Supabase error (numaris by-sub-sector):", error);
          return res.status(500).json({ message: "Failed to fetch revenue data", error: error.message });
        }
        if (data && data.length > 0) {
          numarisData = numarisData.concat(data);
          from += pageSize;
          hasMore = data.length === pageSize;
        } else {
          hasMore = false;
        }
      }

      let cuotasData: any[] = [];
      from = 0;
      hasMore = true;

      while (hasMore) {
        let query = supabase
          .from('revenue_cuota')
          .select('sub_sector, sub_total, total_quantity')
          .range(from, from + pageSize - 1);

        if (startDate) query = query.gte('fecha', startDate);
        if (endDate) query = query.lte('fecha', endDate);
        query = applySectorFilter(query, sectors, sectorMode);
        if (unidadNegocios.length > 0) {
          if (unidadNegocioMode === "exclude") {
            query = query.not('unidad_negocio', 'in', `(${unidadNegocios.join(',')})`);
          } else {
            query = query.in('unidad_negocio', unidadNegocios);
          }
        }
        if (responsables.length > 0) query = applyResponsableFilter(query, responsables, responsableMode);
        query = applyMarcaFilter(query, marcasNumaris, marcaNumarisMode);
        if (subcategorias.length > 0) query = applySubcategoriaFilter(query, subcategorias, subcategoriaMode);
        if (teamsComercial.length > 0) query = applyTeamComercialFilter(query, teamsComercial, teamComercialMode);

        const { data, error } = await query;
        if (error) {
          console.error("Supabase error (cuotas by-sub-sector):", error);
          return res.status(500).json({ message: "Failed to fetch cuotas data", error: error.message });
        }
        if (data && data.length > 0) {
          cuotasData = cuotasData.concat(data);
          from += pageSize;
          hasMore = data.length === pageSize;
        } else {
          hasMore = false;
        }
      }

      const subSectorMap: Record<string, { setupFacturado: number; montoFacturado: number; setupCuota: number; montoCuota: number }> = {};

      for (const row of numarisData) {
        const name = row.sub_sector || "Sin asignar";
        if (!subSectorMap[name]) {
          subSectorMap[name] = { setupFacturado: 0, montoFacturado: 0, setupCuota: 0, montoCuota: 0 };
        }
        subSectorMap[name].setupFacturado += Number(row.total_quantity) || 0;
        subSectorMap[name].montoFacturado += Number(row.sub_total) || 0;
      }

      for (const row of cuotasData) {
        const name = row.sub_sector || "Sin asignar";
        if (!subSectorMap[name]) {
          subSectorMap[name] = { setupFacturado: 0, montoFacturado: 0, setupCuota: 0, montoCuota: 0 };
        }
        subSectorMap[name].setupCuota += Number(row.total_quantity) || 0;
        subSectorMap[name].montoCuota += Number(row.sub_total) || 0;
      }

      const result = Object.entries(subSectorMap).map(([name, data]) => ({
        subSector: name,
        setupFacturado: data.setupFacturado,
        setupCuota: data.setupCuota,
        setupAvance: data.setupCuota > 0 ? Math.round((data.setupFacturado / data.setupCuota) * 1000) / 10 : null,
        montoFacturado: data.montoFacturado,
        montoCuota: data.montoCuota,
        montoAvance: data.montoCuota > 0 ? Math.round((data.montoFacturado / data.montoCuota) * 1000) / 10 : null,
      }));

      result.sort((a, b) => b.montoFacturado - a.montoFacturado);

      res.json(result);
    } catch (error) {
      console.error("Error fetching revenue by sub-sector:", error);
      res.status(500).json({ message: "Failed to fetch revenue by sub-sector" });
    }
  });

  app.get("/api/revenue/by-categoria", isAuthenticated, async (req: any, res) => {
    try {
      if (!supabase) {
        return res.status(500).json({ message: "Supabase connection not configured" });
      }

      const { startDate, endDate, sector, unidad_negocio, responsable, marca_numaris, company_name: companyNameParam, subcategoria: subcategoriaParam, team_comercial: teamComercialParam } = req.query;

      const sectors = sector ? (sector as string).split(",") : [];
      const unidadNegocios = unidad_negocio ? (unidad_negocio as string).split(",") : [];
      const responsables = responsable ? (responsable as string).split(",") : [];
      const marcasNumaris = marca_numaris ? (marca_numaris as string).split(",") : [];
      const companyNames = companyNameParam ? (companyNameParam as string).split(",") : [];
      const subcategorias = subcategoriaParam ? (subcategoriaParam as string).split(",") : [];
      const teamsComercial = teamComercialParam ? (teamComercialParam as string).split(",") : [];
      const { sectorMode, unidadNegocioMode, responsableMode, marcaNumarisMode, companyNameMode, subcategoriaMode, teamComercialMode } = parseFilterModes(req.query);

      const pageSize = 1000;

      let numarisData: any[] = [];
      let from = 0;
      let hasMore = true;

      while (hasMore) {
        let query = supabase
          .from('revenue_numaris')
          .select('subcategoria, sub_total, total_quantity')
          .range(from, from + pageSize - 1);

        if (startDate) query = query.gte('fecha_emision', startDate);
        if (endDate) query = query.lte('fecha_emision', endDate);
        query = applySectorFilter(query, sectors, sectorMode);
        if (unidadNegocios.length > 0) {
          if (unidadNegocioMode === "exclude") {
            query = query.not('unidad_negocio', 'in', `(${unidadNegocios.join(',')})`);
          } else {
            query = query.in('unidad_negocio', unidadNegocios);
          }
        }
        if (responsables.length > 0) query = applyResponsableFilter(query, responsables, responsableMode);
        query = applyMarcaFilter(query, marcasNumaris, marcaNumarisMode);
        if (companyNames.length > 0) query = applyCompanyNameFilter(query, companyNames, companyNameMode);
        if (teamsComercial.length > 0) query = applyTeamComercialFilter(query, teamsComercial, teamComercialMode);
        if (subcategorias.length > 0) query = applySubcategoriaFilter(query, subcategorias, subcategoriaMode);

        const { data, error } = await query;
        if (error) {
          console.error("Supabase error (numaris by-categoria):", error);
          return res.status(500).json({ message: "Failed to fetch revenue data", error: error.message });
        }
        if (data && data.length > 0) {
          numarisData = numarisData.concat(data);
          from += pageSize;
          hasMore = data.length === pageSize;
        } else {
          hasMore = false;
        }
      }

      let cuotasData: any[] = [];
      from = 0;
      hasMore = true;

      while (hasMore) {
        let query = supabase
          .from('revenue_cuota')
          .select('subcategoria, sub_total, total_quantity')
          .range(from, from + pageSize - 1);

        if (startDate) query = query.gte('fecha', startDate);
        if (endDate) query = query.lte('fecha', endDate);
        query = applySectorFilter(query, sectors, sectorMode);
        if (unidadNegocios.length > 0) {
          if (unidadNegocioMode === "exclude") {
            query = query.not('unidad_negocio', 'in', `(${unidadNegocios.join(',')})`);
          } else {
            query = query.in('unidad_negocio', unidadNegocios);
          }
        }
        if (responsables.length > 0) query = applyResponsableFilter(query, responsables, responsableMode);
        query = applyMarcaFilter(query, marcasNumaris, marcaNumarisMode);
        if (subcategorias.length > 0) query = applySubcategoriaFilter(query, subcategorias, subcategoriaMode);
        if (teamsComercial.length > 0) query = applyTeamComercialFilter(query, teamsComercial, teamComercialMode);

        const { data, error } = await query;
        if (error) {
          console.error("Supabase error (cuotas by-categoria):", error);
          return res.status(500).json({ message: "Failed to fetch cuotas data", error: error.message });
        }
        if (data && data.length > 0) {
          cuotasData = cuotasData.concat(data);
          from += pageSize;
          hasMore = data.length === pageSize;
        } else {
          hasMore = false;
        }
      }

      const categoriaMap: Record<string, { setupFacturado: number; montoFacturado: number; setupCuota: number; montoCuota: number }> = {};

      for (const row of numarisData) {
        const name = row.subcategoria || "Sin asignar";
        if (!categoriaMap[name]) {
          categoriaMap[name] = { setupFacturado: 0, montoFacturado: 0, setupCuota: 0, montoCuota: 0 };
        }
        categoriaMap[name].setupFacturado += Number(row.total_quantity) || 0;
        categoriaMap[name].montoFacturado += Number(row.sub_total) || 0;
      }

      for (const row of cuotasData) {
        const name = row.subcategoria || "Sin asignar";
        if (!categoriaMap[name]) {
          categoriaMap[name] = { setupFacturado: 0, montoFacturado: 0, setupCuota: 0, montoCuota: 0 };
        }
        categoriaMap[name].setupCuota += Number(row.total_quantity) || 0;
        categoriaMap[name].montoCuota += Number(row.sub_total) || 0;
      }

      const result = Object.entries(categoriaMap).map(([name, data]) => ({
        categoria: name,
        setupFacturado: data.setupFacturado,
        setupCuota: data.setupCuota,
        setupAvance: data.setupCuota > 0 ? Math.round((data.setupFacturado / data.setupCuota) * 1000) / 10 : null,
        montoFacturado: data.montoFacturado,
        montoCuota: data.montoCuota,
        montoAvance: data.montoCuota > 0 ? Math.round((data.montoFacturado / data.montoCuota) * 1000) / 10 : null,
      }));

      result.sort((a, b) => b.montoFacturado - a.montoFacturado);

      res.json(result);
    } catch (error) {
      console.error("Error fetching revenue by categoria:", error);
      res.status(500).json({ message: "Failed to fetch revenue by categoria" });
    }
  });

  app.get("/api/revenue/clients", isAuthenticated, async (req: any, res) => {
    try {
      if (!supabase) {
        return res.status(500).json({ message: "Supabase connection not configured" });
      }

      const { startDate, endDate, sector, unidad_negocio, responsable, marca_numaris, company_name: companyNameParam, subcategoria: subcategoriaParam, team_comercial: teamComercialParam } = req.query;

      const sectors = sector ? (sector as string).split(",") : [];
      const unidadNegocios = unidad_negocio ? (unidad_negocio as string).split(",") : [];
      const responsables = responsable ? (responsable as string).split(",") : [];
      const marcasNumaris = marca_numaris ? (marca_numaris as string).split(",") : [];
      const companyNames = companyNameParam ? (companyNameParam as string).split(",") : [];
      const subcategorias = subcategoriaParam ? (subcategoriaParam as string).split(",") : [];
      const teamsComercial = teamComercialParam ? (teamComercialParam as string).split(",") : [];
      const { sectorMode, unidadNegocioMode, responsableMode, marcaNumarisMode, companyNameMode, subcategoriaMode, teamComercialMode } = parseFilterModes(req.query);

      const pageSize = 1000;
      let allData: any[] = [];
      let from = 0;
      let hasMore = true;

      while (hasMore) {
        let query = supabase
          .from('revenue_numaris')
          .select('company_name, total_quantity, sub_total')
          .range(from, from + pageSize - 1);

        if (startDate) query = query.gte('fecha_emision', startDate);
        if (endDate) query = query.lte('fecha_emision', endDate);
        query = applySectorFilter(query, sectors, sectorMode);
        if (unidadNegocios.length > 0) {
          if (unidadNegocioMode === "exclude") {
            query = query.not('unidad_negocio', 'in', `(${unidadNegocios.join(',')})`);
          } else {
            query = query.in('unidad_negocio', unidadNegocios);
          }
        }
        if (responsables.length > 0) query = applyResponsableFilter(query, responsables, responsableMode);
        query = applyMarcaFilter(query, marcasNumaris, marcaNumarisMode);
        if (companyNames.length > 0) query = applyCompanyNameFilter(query, companyNames, companyNameMode);
        if (teamsComercial.length > 0) query = applyTeamComercialFilter(query, teamsComercial, teamComercialMode);
        if (subcategorias.length > 0) query = applySubcategoriaFilter(query, subcategorias, subcategoriaMode);

        const { data, error } = await query;
        if (error) {
          console.error("Supabase error (clients):", error);
          return res.status(500).json({ message: "Failed to fetch clients", error: error.message });
        }
        if (data && data.length > 0) {
          allData = allData.concat(data);
          from += pageSize;
          hasMore = data.length === pageSize;
        } else {
          hasMore = false;
        }
      }

      const grouped: Record<string, { company_name: string; total_quantity: number; sub_total: number }> = {};
      for (const row of allData) {
        const name = row.company_name || "Sin cliente";
        if (!grouped[name]) {
          grouped[name] = { company_name: name, total_quantity: 0, sub_total: 0 };
        }
        grouped[name].total_quantity += Number(row.total_quantity) || 0;
        grouped[name].sub_total += Number(row.sub_total) || 0;
      }

      const result = Object.values(grouped);
      result.sort((a, b) => b.sub_total - a.sub_total);

      res.json(result);
    } catch (error) {
      console.error("Error fetching clients:", error);
      res.status(500).json({ message: "Failed to fetch clients" });
    }
  });

  app.get("/api/revenue/invoices", isAuthenticated, async (req: any, res) => {
    try {
      if (!supabase) {
        return res.status(500).json({ message: "Supabase connection not configured" });
      }

      const { startDate, endDate, sector, unidad_negocio, responsable, marca_numaris, company_name: companyNameParam, subcategoria: subcategoriaParam, team_comercial: teamComercialParam } = req.query;

      const sectors = sector ? (sector as string).split(",") : [];
      const unidadNegocios = unidad_negocio ? (unidad_negocio as string).split(",") : [];
      const responsables = responsable ? (responsable as string).split(",") : [];
      const marcasNumaris = marca_numaris ? (marca_numaris as string).split(",") : [];
      const companyNames = companyNameParam ? (companyNameParam as string).split(",") : [];
      const subcategorias = subcategoriaParam ? (subcategoriaParam as string).split(",") : [];
      const teamsComercial = teamComercialParam ? (teamComercialParam as string).split(",") : [];
      const { sectorMode, unidadNegocioMode, responsableMode, marcaNumarisMode, companyNameMode, subcategoriaMode, teamComercialMode } = parseFilterModes(req.query);

      const pageSize = 1000;
      let allData: any[] = [];
      let from = 0;
      let hasMore = true;

      while (hasMore) {
        let query = supabase
          .from('revenue_numaris')
          .select('fecha_emision, invoice_number, company_name, marca_numaris, total_quantity, sub_total, unidad_negocio, responsable')
          .order('fecha_emision', { ascending: false })
          .order('id', { ascending: true })
          .range(from, from + pageSize - 1);

        if (startDate) query = query.gte('fecha_emision', startDate);
        if (endDate) query = query.lte('fecha_emision', endDate);
        query = applySectorFilter(query, sectors, sectorMode);
        if (unidadNegocios.length > 0) {
          if (unidadNegocioMode === "exclude") {
            query = query.not('unidad_negocio', 'in', `(${unidadNegocios.join(',')})`);
          } else {
            query = query.in('unidad_negocio', unidadNegocios);
          }
        }
        if (responsables.length > 0) query = applyResponsableFilter(query, responsables, responsableMode);
        query = applyMarcaFilter(query, marcasNumaris, marcaNumarisMode);
        if (companyNames.length > 0) query = applyCompanyNameFilter(query, companyNames, companyNameMode);
        if (teamsComercial.length > 0) query = applyTeamComercialFilter(query, teamsComercial, teamComercialMode);
        if (subcategorias.length > 0) query = applySubcategoriaFilter(query, subcategorias, subcategoriaMode);

        const { data, error } = await query;
        if (error) {
          console.error("Supabase error (invoices):", error);
          return res.status(500).json({ message: "Failed to fetch invoices", error: error.message });
        }
        if (data && data.length > 0) {
          allData = allData.concat(data);
          from += pageSize;
          hasMore = data.length === pageSize;
        } else {
          hasMore = false;
        }
      }

      const grouped: Record<string, any> = {};
      for (const row of allData) {
        const key = row.invoice_number || `no-invoice-${Math.random()}`;
        if (!grouped[key]) {
          grouped[key] = {
            fecha_emision: row.fecha_emision,
            invoice_number: row.invoice_number,
            company_name: row.company_name,
            marca_numaris: row.marca_numaris,
            total_quantity: Number(row.total_quantity) || 0,
            sub_total: Number(row.sub_total) || 0,
            unidad_negocio: row.unidad_negocio,
            responsable: row.responsable,
          };
        } else {
          grouped[key].total_quantity += Number(row.total_quantity) || 0;
          grouped[key].sub_total += Number(row.sub_total) || 0;
          if (row.responsable) grouped[key].responsable = row.responsable;
          if (row.unidad_negocio) grouped[key].unidad_negocio = row.unidad_negocio;
        }
      }

      const result = Object.values(grouped);
      result.sort((a: any, b: any) => (b.fecha_emision || '').localeCompare(a.fecha_emision || ''));

      res.json(result);
    } catch (error) {
      console.error("Error fetching invoices:", error);
      res.status(500).json({ message: "Failed to fetch invoices" });
    }
  });

  app.get("/api/revenue/unassigned-clients", isAuthenticated, async (req: any, res) => {
    try {
      if (!supabase) {
        return res.status(500).json({ message: "Supabase connection not configured" });
      }

      const { startDate, endDate, sector, unidad_negocio, marca_numaris, company_name: companyNameParam, subcategoria: subcategoriaParam, team_comercial: teamComercialParam } = req.query;

      const sectors = sector ? (sector as string).split(",") : [];
      const unidadNegocios = unidad_negocio ? (unidad_negocio as string).split(",") : [];
      const marcasNumaris = marca_numaris ? (marca_numaris as string).split(",") : [];
      const companyNames = companyNameParam ? (companyNameParam as string).split(",") : [];
      const subcategorias = subcategoriaParam ? (subcategoriaParam as string).split(",") : [];
      const teamsComercial = teamComercialParam ? (teamComercialParam as string).split(",") : [];
      const { sectorMode, unidadNegocioMode, marcaNumarisMode, companyNameMode, subcategoriaMode, teamComercialMode } = parseFilterModes(req.query);

      const pageSize = 1000;
      let allData: any[] = [];
      let from = 0;
      let hasMore = true;

      while (hasMore) {
        let query = supabase
          .from('revenue_numaris')
          .select('company_name, unidad_negocio, responsable, marca_numaris, sector, total_quantity, sub_total')
          .is('responsable', null)
          .range(from, from + pageSize - 1);

        if (startDate) query = query.gte('fecha_emision', startDate);
        if (endDate) query = query.lte('fecha_emision', endDate);
        query = applySectorFilter(query, sectors, sectorMode);
        if (unidadNegocios.length > 0) {
          if (unidadNegocioMode === "exclude") {
            query = query.not('unidad_negocio', 'in', `(${unidadNegocios.join(',')})`);
          } else {
            query = query.in('unidad_negocio', unidadNegocios);
          }
        }
        query = applyMarcaFilter(query, marcasNumaris, marcaNumarisMode);
        if (companyNames.length > 0) query = applyCompanyNameFilter(query, companyNames, companyNameMode);
        if (teamsComercial.length > 0) query = applyTeamComercialFilter(query, teamsComercial, teamComercialMode);
        if (subcategorias.length > 0) query = applySubcategoriaFilter(query, subcategorias, subcategoriaMode);

        const { data, error } = await query;
        if (error) {
          console.error("Supabase error (unassigned-clients):", error);
          return res.status(500).json({ message: "Failed to fetch unassigned clients", error: error.message });
        }
        if (data && data.length > 0) {
          allData = allData.concat(data);
          from += pageSize;
          hasMore = data.length === pageSize;
        } else {
          hasMore = false;
        }
      }

      const grouped: Record<string, { company_name: string; unidad_negocio: string; responsable: string; marca_numaris: string; sector: string; total_quantity: number; sub_total: number }> = {};
      for (const row of allData) {
        const name = row.company_name || "Sin cliente";
        if (!grouped[name]) {
          grouped[name] = {
            company_name: name,
            unidad_negocio: row.unidad_negocio || '',
            responsable: row.responsable || '',
            marca_numaris: row.marca_numaris || '',
            sector: row.sector || '',
            total_quantity: 0,
            sub_total: 0,
          };
        }
        if (!grouped[name].unidad_negocio && row.unidad_negocio) grouped[name].unidad_negocio = row.unidad_negocio;
        if (!grouped[name].responsable && row.responsable) grouped[name].responsable = row.responsable;
        if (!grouped[name].marca_numaris && row.marca_numaris) grouped[name].marca_numaris = row.marca_numaris;
        if (!grouped[name].sector && row.sector) grouped[name].sector = row.sector;
        grouped[name].total_quantity += Number(row.total_quantity) || 0;
        grouped[name].sub_total += Number(row.sub_total) || 0;
      }

      const result = Object.values(grouped);
      result.sort((a, b) => b.sub_total - a.sub_total);

      res.json(result);
    } catch (error) {
      console.error("Error fetching unassigned clients:", error);
      res.status(500).json({ message: "Failed to fetch unassigned clients" });
    }
  });

  app.get("/api/revenue/filter-options", isAuthenticated, async (req: any, res) => {
    try {
      if (!supabase) {
        return res.status(500).json({ message: "Supabase connection not configured" });
      }

      const { marca_numaris, unidad_negocio, sector, responsable, startDate, endDate, company_name: companyNameParam, subcategoria: subcategoriaParam, team_comercial: teamComercialParam } = req.query;

      const marcasNumaris = marca_numaris ? (marca_numaris as string).split(",") : [];
      const unidadNegocios = unidad_negocio ? (unidad_negocio as string).split(",") : [];
      const sectors = sector ? (sector as string).split(",") : [];
      const responsables = responsable ? (responsable as string).split(",") : [];
      const companyNames = companyNameParam ? (companyNameParam as string).split(",") : [];
      const subcategorias = subcategoriaParam ? (subcategoriaParam as string).split(",") : [];
      const teamsComercial = teamComercialParam ? (teamComercialParam as string).split(",") : [];
      const { sectorMode, unidadNegocioMode, responsableMode, marcaNumarisMode, companyNameMode, subcategoriaMode, teamComercialMode } = parseFilterModes(req.query);

      const sharedFields = ['unidad_negocio', 'responsable', 'marca_numaris', 'subcategoria', 'team_comercial'];
      const numarisOnlyFields = ['sector', 'company_name'];
      const allFields = [...numarisOnlyFields, ...sharedFields];

      const options: Record<string, string[]> = {};
      const pageSize = 1000;

      const applyFilters = (query: any, field: string, table: 'numaris' | 'cuota') => {
        if (startDate) {
          query = query.gte(table === 'numaris' ? 'fecha_emision' : 'fecha', startDate as string);
        }
        if (endDate) {
          query = query.lte(table === 'numaris' ? 'fecha_emision' : 'fecha', endDate as string);
        }
        if (field !== 'marca_numaris' && marcasNumaris.length > 0) {
          query = applyMarcaFilter(query, marcasNumaris, marcaNumarisMode);
        }
        if (field !== 'unidad_negocio' && unidadNegocios.length > 0) {
          if (unidadNegocioMode === "exclude") {
            query = query.not('unidad_negocio', 'in', `(${unidadNegocios.join(',')})`);
          } else {
            query = query.in('unidad_negocio', unidadNegocios);
          }
        }
        if (table === 'numaris' && field !== 'sector' && sectors.length > 0) {
          query = applySectorFilter(query, sectors, sectorMode);
        }
        if (field !== 'responsable' && responsables.length > 0) {
          query = applyResponsableFilter(query, responsables, responsableMode);
        }
        if (table === 'numaris' && field !== 'company_name' && companyNames.length > 0) {
          query = applyCompanyNameFilter(query, companyNames, companyNameMode);
        }
        if (field !== 'subcategoria' && subcategorias.length > 0) {
          query = applySubcategoriaFilter(query, subcategorias, subcategoriaMode);
        }
        if (field !== 'team_comercial' && teamsComercial.length > 0) {
          query = applyTeamComercialFilter(query, teamsComercial, teamComercialMode);
        }
        return query;
      };

      const fetchAllValues = async (tableName: string, field: string, table: 'numaris' | 'cuota'): Promise<string[]> => {
        let allValues: string[] = [];
        let from = 0;
        let hasMore = true;

        while (hasMore) {
          let query = supabase
            .from(tableName)
            .select(field)
            .not(field, 'is', null)
            .range(from, from + pageSize - 1);

          query = applyFilters(query, field, table);

          const { data, error } = await query;

          if (error) {
            console.error(`Error fetching ${field} options from ${tableName}:`, error);
            hasMore = false;
            break;
          }

          if (data && data.length > 0) {
            allValues = allValues.concat(data.map((row: any) => row[field]).filter(Boolean));
            from += pageSize;
            hasMore = data.length === pageSize;
          } else {
            hasMore = false;
          }
        }

        return allValues;
      };

      const checkHasNullOrEmpty = async (tableName: string, field: string, table: 'numaris' | 'cuota'): Promise<boolean> => {
        let query = supabase
          .from(tableName)
          .select(field)
          .or(`${field}.is.null,${field}.eq.`)
          .limit(1);
        query = applyFilters(query, field, table);
        const { data } = await query;
        return !!(data && data.length > 0);
      };

      for (const field of allFields) {
        const numarisValues = await fetchAllValues('revenue_numaris', field, 'numaris');

        let cuotaValues: string[] = [];
        if (sharedFields.includes(field)) {
          cuotaValues = await fetchAllValues('revenue_cuota', field, 'cuota');
        }

        const uniqueValues = [...new Set([...numarisValues, ...cuotaValues])] as string[];
        options[field] = uniqueValues.sort();

        if (field === 'sector' || field === 'marca_numaris' || field === 'responsable' || field === 'company_name' || field === 'subcategoria' || field === 'team_comercial') {
          const numarisHasEmpty = await checkHasNullOrEmpty('revenue_numaris', field, 'numaris');
          const cuotaHasEmpty = await checkHasNullOrEmpty('revenue_cuota', field, 'cuota');
          if (numarisHasEmpty || cuotaHasEmpty) {
            options[field].push('Sin asignar');
          }
        }
      }

      res.json(options);
    } catch (error) {
      console.error("Error fetching filter options:", error);
      res.status(500).json({ message: "Failed to fetch filter options" });
    }
  });

  app.get("/api/revenue/monthly", isAuthenticated, async (req: any, res) => {
    try {
      if (!supabase) {
        return res.status(500).json({ message: "Supabase connection not configured" });
      }

      const { sector, unidad_negocio, responsable, marca_numaris, chartPeriod, company_name: companyNameParam, subcategoria: subcategoriaParam, team_comercial: teamComercialParam } = req.query;

      const sectors = sector ? (sector as string).split(",") : [];
      const unidadNegocios = unidad_negocio ? (unidad_negocio as string).split(",") : [];
      const responsables = responsable ? (responsable as string).split(",") : [];
      const marcasNumaris = marca_numaris ? (marca_numaris as string).split(",") : [];
      const companyNames = companyNameParam ? (companyNameParam as string).split(",") : [];
      const subcategorias = subcategoriaParam ? (subcategoriaParam as string).split(",") : [];
      const teamsComercial = teamComercialParam ? (teamComercialParam as string).split(",") : [];
      const { sectorMode, unidadNegocioMode, responsableMode, marcaNumarisMode, companyNameMode, subcategoriaMode, teamComercialMode } = parseFilterModes(req.query);

      const now = new Date();
      const isCuatrimestreMode = chartPeriod === "cuatrimestre";
      const isYearMode = chartPeriod === "year";
      const startDate = (isCuatrimestreMode || isYearMode)
        ? new Date(now.getFullYear(), 0, 1)
        : new Date(now.getFullYear(), now.getMonth() - 12, 1);
      const startStr = `${startDate.getFullYear()}-${String(startDate.getMonth() + 1).padStart(2, '0')}-01`;
      const endDate = (isCuatrimestreMode || isYearMode)
        ? new Date(now.getFullYear(), 11, 31)
        : new Date(now.getFullYear(), now.getMonth() + 1, 0);
      const endStr = `${endDate.getFullYear()}-${String(endDate.getMonth() + 1).padStart(2, '0')}-${String(endDate.getDate()).padStart(2, '0')}`;

      const pageSize = 1000;

      let numarisData: any[] = [];
      let from = 0;
      let hasMore = true;

      while (hasMore) {
        let query = supabase
          .from('revenue_numaris')
          .select('fecha_emision, sub_total, total_quantity')
          .gte('fecha_emision', startStr)
          .lte('fecha_emision', endStr)
          .range(from, from + pageSize - 1);

        query = applySectorFilter(query, sectors, sectorMode);
        if (unidadNegocios.length > 0) {
          if (unidadNegocioMode === "exclude") {
            query = query.not('unidad_negocio', 'in', `(${unidadNegocios.join(',')})`);
          } else {
            query = query.in('unidad_negocio', unidadNegocios);
          }
        }
        if (responsables.length > 0) query = applyResponsableFilter(query, responsables, responsableMode);
        query = applyMarcaFilter(query, marcasNumaris, marcaNumarisMode);
        if (companyNames.length > 0) query = applyCompanyNameFilter(query, companyNames, companyNameMode);
        if (teamsComercial.length > 0) query = applyTeamComercialFilter(query, teamsComercial, teamComercialMode);
        if (subcategorias.length > 0) query = applySubcategoriaFilter(query, subcategorias, subcategoriaMode);

        const { data, error } = await query;
        if (error) {
          console.error("Supabase error (monthly numaris):", error);
          return res.status(500).json({ message: "Failed to fetch monthly numaris data", error: error.message });
        }
        if (data && data.length > 0) {
          numarisData = numarisData.concat(data);
          from += pageSize;
          hasMore = data.length === pageSize;
        } else {
          hasMore = false;
        }
      }

      let cuotasData: any[] = [];
      from = 0;
      hasMore = true;

      while (hasMore) {
        let query = supabase
          .from('revenue_cuota')
          .select('fecha, sub_total, total_quantity')
          .gte('fecha', startStr)
          .lte('fecha', endStr)
          .range(from, from + pageSize - 1);

        query = applySectorFilter(query, sectors, sectorMode);
        if (unidadNegocios.length > 0) {
          if (unidadNegocioMode === "exclude") {
            query = query.not('unidad_negocio', 'in', `(${unidadNegocios.join(',')})`);
          } else {
            query = query.in('unidad_negocio', unidadNegocios);
          }
        }
        if (responsables.length > 0) query = applyResponsableFilter(query, responsables, responsableMode);
        query = applyMarcaFilter(query, marcasNumaris, marcaNumarisMode);
        if (subcategorias.length > 0) query = applySubcategoriaFilter(query, subcategorias, subcategoriaMode);
        if (teamsComercial.length > 0) query = applyTeamComercialFilter(query, teamsComercial, teamComercialMode);

        const { data, error } = await query;
        if (error) {
          console.error("Supabase error (monthly cuotas):", error);
          return res.status(500).json({ message: "Failed to fetch monthly cuotas data", error: error.message });
        }
        if (data && data.length > 0) {
          cuotasData = cuotasData.concat(data);
          from += pageSize;
          hasMore = data.length === pageSize;
        } else {
          hasMore = false;
        }
      }

      const monthNames = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];

      if (isCuatrimestreMode) {
        const cuatriMap: Record<string, { month: string; setupFacturado: number; setupCuota: number; montoFacturado: number; montoCuota: number }> = {
          'C1': { month: `C1 (${monthNames[0]}–${monthNames[3]})`, setupFacturado: 0, setupCuota: 0, montoFacturado: 0, montoCuota: 0 },
          'C2': { month: `C2 (${monthNames[4]}–${monthNames[7]})`, setupFacturado: 0, setupCuota: 0, montoFacturado: 0, montoCuota: 0 },
          'C3': { month: `C3 (${monthNames[8]}–${monthNames[11]})`, setupFacturado: 0, setupCuota: 0, montoFacturado: 0, montoCuota: 0 },
        };

        const getCuatriKey = (m: number) => m <= 3 ? 'C1' : m <= 7 ? 'C2' : 'C3';

        for (const row of numarisData) {
          if (!row.fecha_emision) continue;
          const date = new Date(row.fecha_emision);
          const ck = getCuatriKey(date.getMonth());
          cuatriMap[ck].setupFacturado += Number(row.total_quantity) || 0;
          cuatriMap[ck].montoFacturado += Number(row.sub_total) || 0;
        }

        for (const row of cuotasData) {
          if (!row.fecha) continue;
          const date = new Date(row.fecha);
          const ck = getCuatriKey(date.getMonth());
          cuatriMap[ck].setupCuota += Number(row.total_quantity) || 0;
          cuatriMap[ck].montoCuota += Number(row.sub_total) || 0;
        }

        const result = ['C1', 'C2', 'C3'].map(k => ({
          ...cuatriMap[k],
          montoFacturado: Math.round(cuatriMap[k].montoFacturado * 100) / 100,
          montoCuota: Math.round(cuatriMap[k].montoCuota * 100) / 100,
        }));

        res.json(result);
      } else {
        const monthlyMap: Record<string, { month: string; setupFacturado: number; setupCuota: number; montoFacturado: number; montoCuota: number }> = {};

        const totalMonths = isYearMode
          ? 12
          : 13;
        for (let i = 0; i < totalMonths; i++) {
          const d = new Date(startDate.getFullYear(), startDate.getMonth() + i, 1);
          const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
          monthlyMap[key] = {
            month: `${monthNames[d.getMonth()]} ${d.getFullYear()}`,
            setupFacturado: 0,
            setupCuota: 0,
            montoFacturado: 0,
            montoCuota: 0,
          };
        }

        for (const row of numarisData) {
          if (!row.fecha_emision) continue;
          const date = new Date(row.fecha_emision);
          const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
          if (monthlyMap[key]) {
            monthlyMap[key].setupFacturado += Number(row.total_quantity) || 0;
            monthlyMap[key].montoFacturado += Number(row.sub_total) || 0;
          }
        }

        for (const row of cuotasData) {
          if (!row.fecha) continue;
          const date = new Date(row.fecha);
          const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
          if (monthlyMap[key]) {
            monthlyMap[key].setupCuota += Number(row.total_quantity) || 0;
            monthlyMap[key].montoCuota += Number(row.sub_total) || 0;
          }
        }

        const sortedKeys = Object.keys(monthlyMap).sort();
        const result = sortedKeys.map(k => ({
          ...monthlyMap[k],
          montoFacturado: Math.round(monthlyMap[k].montoFacturado * 100) / 100,
          montoCuota: Math.round(monthlyMap[k].montoCuota * 100) / 100,
        }));

        res.json(result);
      }
    } catch (error) {
      console.error("Error fetching monthly revenue:", error);
      res.status(500).json({ message: "Failed to fetch monthly revenue data" });
    }
  });

  app.get("/api/user/dashboard-permissions", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;

      const userRole = await db
        .select()
        .from(userRoles)
        .where(eq(userRoles.userId, userId));
      
      const roleVal = userRole[0]?.role;
      const isAdmin = roleVal === "admin";
      const isDireccion = roleVal === "direccion";

      if (isAdmin || isDireccion) {
        const allDashboards = await db.select().from(dashboards);
        return res.json({
          isAdmin,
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

  app.post("/api/activity/dashboard-view", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { dashboardId, moduleId } = req.body;

      if (!dashboardId) {
        return res.status(400).json({ message: "dashboardId is required" });
      }

      await Promise.all([
        db.update(users)
          .set({ lastDashboardId: dashboardId })
          .where(eq(users.id, userId)),
        db.insert(activityLog).values({
          userId,
          action: "dashboard_view",
          dashboardId,
          moduleId: moduleId || null,
        }),
      ]);

      res.json({ ok: true });
    } catch (error) {
      console.error("Error tracking dashboard view:", error);
      res.status(500).json({ message: "Failed to track activity" });
    }
  });

  app.get("/api/activity/last-visits", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const rows = await db
        .select({
          dashboardId: activityLog.dashboardId,
          lastVisit: max(activityLog.createdAt),
        })
        .from(activityLog)
        .where(and(
          eq(activityLog.userId, userId),
          eq(activityLog.action, "dashboard_view"),
        ))
        .groupBy(activityLog.dashboardId);

      const result: Record<string, string> = {};
      for (const row of rows) {
        if (row.dashboardId && row.lastVisit) {
          result[row.dashboardId] = row.lastVisit.toISOString();
        }
      }
      res.json(result);
    } catch (error) {
      console.error("Error fetching last visits:", error);
      res.status(500).json({ message: "Failed to fetch last visits" });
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

  let cachedComprasData: any[] | null = null;
  let comprasCacheTimestamp = 0;
  let cachedBudgetData: any[] | null = null;
  let budgetCacheTimestamp = 0;
  const CACHE_TTL = 5 * 60 * 1000;

  async function fetchAllRows(table: string): Promise<any[]> {
    if (!supabase) {
      throw new Error("Supabase client not configured");
    }
    const PAGE_SIZE = 1000;
    let allRows: any[] = [];
    let offset = 0;
    while (true) {
      const { data, error } = await supabase
        .from(table)
        .select("*")
        .order("id", { ascending: true })
        .range(offset, offset + PAGE_SIZE - 1);
      if (error) {
        throw new Error(`Failed to fetch ${table}: ${error.message}`);
      }
      if (!data || data.length === 0) break;
      allRows = allRows.concat(data);
      if (data.length < PAGE_SIZE) break;
      offset += PAGE_SIZE;
    }
    return allRows;
  }

  async function fetchSheetData(): Promise<any[]> {
    const now = Date.now();
    if (cachedComprasData && (now - comprasCacheTimestamp) < CACHE_TTL) {
      return cachedComprasData;
    }

    cachedComprasData = await fetchAllRows("compras_numaris");
    comprasCacheTimestamp = now;
    return cachedComprasData;
  }

  async function fetchBudgetData(): Promise<any[]> {
    const now = Date.now();
    if (cachedBudgetData && (now - budgetCacheTimestamp) < CACHE_TTL) {
      return cachedBudgetData;
    }

    cachedBudgetData = await fetchAllRows("compras_presupuesto");
    budgetCacheTimestamp = now;
    return cachedBudgetData;
  }

  let cachedBillsTotalData: any[] | null = null;
  let billsTotalCacheTimestamp = 0;

  async function fetchBillsTotalData(): Promise<any[]> {
    const now = Date.now();
    if (cachedBillsTotalData && (now - billsTotalCacheTimestamp) < CACHE_TTL) {
      return cachedBillsTotalData;
    }
    cachedBillsTotalData = await fetchAllRows("compras_billspaid");
    billsTotalCacheTimestamp = now;
    return cachedBillsTotalData;
  }

  let cachedBillsOpenData: any[] | null = null;
  let billsOpenCacheTimestamp = 0;

  async function fetchBillsOpenData(): Promise<any[]> {
    const now = Date.now();
    if (cachedBillsOpenData && (now - billsOpenCacheTimestamp) < CACHE_TTL) {
      return cachedBillsOpenData;
    }
    cachedBillsOpenData = await fetchAllRows("compras_billsopen");
    billsOpenCacheTimestamp = now;
    return cachedBillsOpenData;
  }

  function parseBudgetAmount(value: any): number {
    if (value == null) return 0;
    if (typeof value === "number") return value;
    const cleaned = String(value).replace(/[^\d.\-]/g, "");
    const num = parseFloat(cleaned);
    return isNaN(num) ? 0 : num;
  }

  function parseSheetDate(dateVal: any): Date | null {
    if (!dateVal) return null;
    if (dateVal instanceof Date) return dateVal;
    const str = String(dateVal);
    const parts = str.split("/");
    if (parts.length === 3) {
      const day = parseInt(parts[0], 10);
      const month = parseInt(parts[1], 10) - 1;
      const year = parseInt(parts[2], 10);
      if (!isNaN(day) && !isNaN(month) && !isNaN(year)) {
        return new Date(year, month, day);
      }
    }
    const d = new Date(str);
    return isNaN(d.getTime()) ? null : d;
  }

  function parseSubtotal(value: any): number {
    if (value == null) return 0;
    if (typeof value === "number") return value;
    const cleaned = String(value).replace(/[^\d.\-]/g, "");
    const num = parseFloat(cleaned);
    return isNaN(num) ? 0 : num;
  }

  function filterBudgetByRange(budgetRows: any[], dashboardFilter: string, start: Date | null, end: Date | null, query?: any): any[] {
    const sucursalFilter = query?.sucursal_numaris ? (query.sucursal_numaris as string).split(",") : [];
    const vendorFilter = query?.vendor_name ? (query.vendor_name as string).split("|") : [];
    const categoriaFilter = query?.categoria ? (query.categoria as string).split(",") : [];
    const sucursalMode = query?.sucursal_numaris_mode === "exclude" ? "exclude" : "include";
    const vendorMode = query?.vendor_name_mode === "exclude" ? "exclude" : "include";
    const categoriaMode = query?.categoria_mode === "exclude" ? "exclude" : "include";
    return budgetRows.filter((row: any) => {
      if (String(row.dashboard) !== dashboardFilter) return false;
      if (start || end) {
        const rowDate = parseSheetDate(row.fecha);
        if (!rowDate) return false;
        if (start && rowDate < start) return false;
        if (end && rowDate > end) return false;
      }
      if (sucursalFilter.length > 0) {
        const val = (row.sucursal_numaris || "").trim();
        if (sucursalMode === "exclude") {
          if (sucursalFilter.includes(val)) return false;
        } else {
          if (!sucursalFilter.includes(val)) return false;
        }
      }
      if (vendorFilter.length > 0) {
        if (vendorMode === "exclude") {
          if (matchesVendorFilterGlobal(row.vendor_name, vendorFilter)) return false;
        } else {
          if (!matchesVendorFilterGlobal(row.vendor_name, vendorFilter)) return false;
        }
      }
      if (categoriaFilter.length > 0) {
        const val = (row.categoria || "").trim();
        if (categoriaMode === "exclude") {
          if (categoriaFilter.includes(val)) return false;
        } else {
          if (!categoriaFilter.includes(val)) return false;
        }
      }
      return true;
    });
  }

  app.get("/api/compras-gastos/filter-options", isAuthenticated, async (req: any, res) => {
    try {
      const { startDate, endDate, tab, sucursal_numaris, vendor_name, categoria } = req.query;
      const dashboardFilter = tab === "gastos" ? "2" : "1";
      const start = startDate ? new Date(startDate as string) : null;
      const end = endDate ? new Date(endDate as string) : null;

      const [data, budgetData] = await Promise.all([fetchSheetData(), fetchBudgetData()]);

      let filteredData = data.filter((row: any) => {
        if (String(row.dashboard) !== dashboardFilter) return false;
        if (start || end) {
          const rowDate = parseSheetDate(row.fecha_emision);
          if (!rowDate) return false;
          if (start && rowDate < start) return false;
          if (end && rowDate > end) return false;
        }
        return true;
      });

      let filteredBudget = budgetData.filter((row: any) => {
        if (String(row.dashboard) !== dashboardFilter) return false;
        if (start || end) {
          const rowDate = parseSheetDate(row.fecha);
          if (!rowDate) return false;
          if (start && rowDate < start) return false;
          if (end && rowDate > end) return false;
        }
        return true;
      });

      const sucursalFilter = sucursal_numaris ? (sucursal_numaris as string).split(",") : [];
      const vendorFilter = vendor_name ? (vendor_name as string).split("|") : [];
      const categoriaFilter = categoria ? (categoria as string).split(",") : [];

      const matchesVendorFilter = (rowVendor: string, filter: string[]) => {
        const v = (rowVendor || "").trim();
        if (filter.length === 0) return true;
        if (!v && filter.includes("-")) return true;
        return filter.includes(v);
      };

      const applyOtherFilters = (excludeField: string) => {
        return filteredData.filter((row: any) => {
          if (excludeField !== "sucursal_numaris" && sucursalFilter.length > 0 && !sucursalFilter.includes((row.sucursal_numaris || "").trim())) return false;
          if (excludeField !== "vendor_name" && !matchesVendorFilter(row.vendor_name, vendorFilter)) return false;
          if (excludeField !== "categoria" && categoriaFilter.length > 0 && !categoriaFilter.includes((row.categoria || "").trim())) return false;
          return true;
        });
      };

      const applyOtherFiltersBudget = (excludeField: string) => {
        return filteredBudget.filter((row: any) => {
          if (excludeField !== "sucursal_numaris" && sucursalFilter.length > 0 && !sucursalFilter.includes((row.sucursal_numaris || "").trim())) return false;
          if (excludeField !== "vendor_name" && !matchesVendorFilter(row.vendor_name, vendorFilter)) return false;
          if (excludeField !== "categoria" && categoriaFilter.length > 0 && !categoriaFilter.includes((row.categoria || "").trim())) return false;
          return true;
        });
      };

      const sucursalOptions = [...new Set([
        ...applyOtherFilters("sucursal_numaris").map((r: any) => (r.sucursal_numaris || "").trim()),
        ...applyOtherFiltersBudget("sucursal_numaris").map((r: any) => (r.sucursal_numaris || "").trim()),
      ].filter(Boolean))].sort();
      const vendorOptions = [...new Set([
        ...applyOtherFilters("vendor_name").map((r: any) => (r.vendor_name || "").trim() || "-"),
        ...applyOtherFiltersBudget("vendor_name").map((r: any) => (r.vendor_name || "").trim() || "-"),
      ])].sort((a, b) => {
        if (a === "-") return 1;
        if (b === "-") return -1;
        return a.localeCompare(b);
      });
      const categoriaOptions = [...new Set([
        ...applyOtherFilters("categoria").map((r: any) => (r.categoria || "").trim()),
        ...applyOtherFiltersBudget("categoria").map((r: any) => (r.categoria || "").trim()),
      ].filter(Boolean))].sort();

      res.json({ sucursal_numaris: sucursalOptions, vendor_name: vendorOptions, categoria: categoriaOptions });
    } catch (error) {
      console.error("Error fetching compras-gastos filter options:", error);
      res.status(500).json({ message: "Failed to fetch compras-gastos filter options" });
    }
  });

  function matchesVendorFilterGlobal(rowVendor: string, filter: string[]) {
    const v = (rowVendor || "").trim();
    if (filter.length === 0) return true;
    if (!v && filter.includes("-")) return true;
    return filter.includes(v);
  }

  function applyComprasGastosFilters(data: any[], query: any) {
    const sucursalFilter = query.sucursal_numaris ? (query.sucursal_numaris as string).split(",") : [];
    const vendorFilter = query.vendor_name ? (query.vendor_name as string).split("|") : [];
    const categoriaFilter = query.categoria ? (query.categoria as string).split(",") : [];
    const sucursalMode = query.sucursal_numaris_mode === "exclude" ? "exclude" : "include";
    const vendorMode = query.vendor_name_mode === "exclude" ? "exclude" : "include";
    const categoriaMode = query.categoria_mode === "exclude" ? "exclude" : "include";
    return data.filter((row: any) => {
      if (sucursalFilter.length > 0) {
        const val = (row.sucursal_numaris || "").trim();
        if (sucursalMode === "exclude") {
          if (sucursalFilter.includes(val)) return false;
        } else {
          if (!sucursalFilter.includes(val)) return false;
        }
      }
      if (vendorFilter.length > 0) {
        if (vendorMode === "exclude") {
          if (matchesVendorFilterGlobal(row.vendor_name, vendorFilter)) return false;
        } else {
          if (!matchesVendorFilterGlobal(row.vendor_name, vendorFilter)) return false;
        }
      }
      if (categoriaFilter.length > 0) {
        const val = (row.categoria || "").trim();
        if (categoriaMode === "exclude") {
          if (categoriaFilter.includes(val)) return false;
        } else {
          if (!categoriaFilter.includes(val)) return false;
        }
      }
      return true;
    });
  }

  app.get("/api/compras-gastos/totals", isAuthenticated, async (req: any, res) => {
    try {
      const { startDate, endDate, tab } = req.query;
      const dashboardFilter = tab === "gastos" ? "2" : "1";

      const start = startDate ? new Date(startDate as string) : null;
      const end = endDate ? new Date(endDate as string) : null;

      const [data, budgetData] = await Promise.all([fetchSheetData(), fetchBudgetData()]);

      let filteredData = data.filter((row: any) => {
        if (String(row.dashboard) !== dashboardFilter) return false;
        if (start || end) {
          const rowDate = parseSheetDate(row.fecha_emision);
          if (!rowDate) return false;
          if (start && rowDate < start) return false;
          if (end && rowDate > end) return false;
        }
        return true;
      });

      filteredData = applyComprasGastosFilters(filteredData, req.query);

      const subtotalSum = filteredData.reduce((sum: number, row: any) => {
        return sum + parseSubtotal(row.subtotal);
      }, 0);

      const filteredBudget = filterBudgetByRange(budgetData, dashboardFilter, start, end, req.query);
      const presupuestoSum = filteredBudget.reduce((sum: number, row: any) => {
        return sum + parseBudgetAmount(row.presupuesto);
      }, 0);

      const rowCount = filteredData.length;

      res.json({ subtotalSum, presupuestoSum, rowCount });
    } catch (error) {
      console.error("Error fetching compras-gastos data:", error);
      res.status(500).json({ message: "Failed to fetch compras-gastos data" });
    }
  });

  app.get("/api/compras-gastos/by-categoria", isAuthenticated, async (req: any, res) => {
    try {
      const { startDate, endDate, tab } = req.query;
      const dashboardFilter = tab === "gastos" ? "2" : "1";

      const start = startDate ? new Date(startDate as string) : null;
      const end = endDate ? new Date(endDate as string) : null;

      const [data, budgetData] = await Promise.all([fetchSheetData(), fetchBudgetData()]);

      let filteredData = data.filter((row: any) => {
        if (String(row.dashboard) !== dashboardFilter) return false;
        if (start || end) {
          const rowDate = parseSheetDate(row.fecha_emision);
          if (!rowDate) return false;
          if (start && rowDate < start) return false;
          if (end && rowDate > end) return false;
        }
        return true;
      });

      filteredData = applyComprasGastosFilters(filteredData, req.query);

      const categoriaMap: Record<string, number> = {};
      for (const row of filteredData) {
        const cat = (row.categoria || "Sin categoría").trim();
        if (!categoriaMap[cat]) categoriaMap[cat] = 0;
        categoriaMap[cat] += parseSubtotal(row.subtotal);
      }

      const filteredBudget = filterBudgetByRange(budgetData, dashboardFilter, start, end, req.query);
      const budgetMap: Record<string, number> = {};
      for (const row of filteredBudget) {
        const cat = (row.categoria || "").trim();
        if (!cat) continue;
        if (!budgetMap[cat]) budgetMap[cat] = 0;
        budgetMap[cat] += parseBudgetAmount(row.presupuesto);
      }

      const allCategories = new Set([...Object.keys(categoriaMap), ...Object.keys(budgetMap)]);
      const result = Array.from(allCategories).map(categoria => ({
        categoria,
        real: categoriaMap[categoria] || 0,
        presupuesto: budgetMap[categoria] || 0,
      }));

      res.json(result);
    } catch (error) {
      console.error("Error fetching compras-gastos by categoria:", error);
      res.status(500).json({ message: "Failed to fetch compras-gastos by categoria" });
    }
  });

  app.get("/api/compras-gastos/categoria-detail", isAuthenticated, async (req: any, res) => {
    try {
      const { startDate, endDate, cat, tab } = req.query;
      const dashboardFilter = tab === "gastos" ? "2" : "1";
      const categoriaFilter = (cat as string) || "Equipos GPS";
      const start = startDate ? new Date(startDate as string) : null;
      const end = endDate ? new Date(endDate as string) : null;

      const [data, budgetData] = await Promise.all([fetchSheetData(), fetchBudgetData()]);

      let filteredData = data.filter((row: any) => {
        if (String(row.dashboard) !== dashboardFilter) return false;
        if ((row.categoria || "").trim() !== categoriaFilter) return false;
        if (start || end) {
          const rowDate = parseSheetDate(row.fecha_emision);
          if (!rowDate) return false;
          if (start && rowDate < start) return false;
          if (end && rowDate > end) return false;
        }
        return true;
      });

      filteredData = applyComprasGastosFilters(filteredData, req.query);

      const vendorMap: Record<string, number> = {};
      for (const row of filteredData) {
        const vendor = (row.vendor_name || "").trim() || "-";
        if (!vendorMap[vendor]) vendorMap[vendor] = 0;
        vendorMap[vendor] += parseSubtotal(row.subtotal);
      }

      let filteredBudget = budgetData.filter((row: any) => {
        if (String(row.dashboard) !== dashboardFilter) return false;
        if ((row.categoria || "").trim() !== categoriaFilter) return false;
        if (start || end) {
          const rowDate = parseSheetDate(row.fecha);
          if (!rowDate) return false;
          if (start && rowDate < start) return false;
          if (end && rowDate > end) return false;
        }
        return true;
      });
      const sucursalF = req.query.sucursal_numaris ? (req.query.sucursal_numaris as string).split(",") : [];
      const vendorF = req.query.vendor_name ? (req.query.vendor_name as string).split("|") : [];
      const sucursalFMode = req.query.sucursal_numaris_mode === "exclude" ? "exclude" : "include";
      const vendorFMode = req.query.vendor_name_mode === "exclude" ? "exclude" : "include";
      if (sucursalF.length > 0) filteredBudget = filteredBudget.filter((r: any) => {
        const match = sucursalF.includes((r.sucursal_numaris || "").trim());
        return sucursalFMode === "exclude" ? !match : match;
      });
      if (vendorF.length > 0) filteredBudget = filteredBudget.filter((r: any) => {
        const match = matchesVendorFilterGlobal(r.vendor_name, vendorF);
        return vendorFMode === "exclude" ? !match : match;
      });

      const budgetVendorMap: Record<string, number> = {};
      for (const row of filteredBudget) {
        const vendor = (row.vendor_name || "").trim() || "-";
        if (!budgetVendorMap[vendor]) budgetVendorMap[vendor] = 0;
        budgetVendorMap[vendor] += parseBudgetAmount(row.presupuesto);
      }

      const allVendors = new Set([...Object.keys(vendorMap), ...Object.keys(budgetVendorMap)]);
      const byVendor = Array.from(allVendors).map(vendor => ({
        vendor,
        real: vendorMap[vendor] || 0,
        presupuesto: budgetVendorMap[vendor] || 0,
      })).sort((a, b) => b.real - a.real);

      const itemMap: Record<string, { quantity: number; real: number }> = {};
      for (const row of filteredData) {
        const item = (row.item_name || "").trim();
        if (!item) continue;
        if (!itemMap[item]) itemMap[item] = { quantity: 0, real: 0 };
        const qty = parseFloat(String(row.quantity || "0").replace(/[^\d.\-]/g, ""));
        itemMap[item].quantity += isNaN(qty) ? 0 : qty;
        itemMap[item].real += parseSubtotal(row.subtotal);
      }

      const byItem = Object.entries(itemMap).map(([item, data]) => ({
        item,
        quantity: data.quantity,
        real: data.real,
      })).sort((a, b) => b.real - a.real);

      res.json({ byVendor, byItem });
    } catch (error) {
      console.error("Error fetching equipos GPS detail:", error);
      res.status(500).json({ message: "Failed to fetch equipos GPS detail" });
    }
  });

  app.get("/api/compras-gastos/categoria-grouped", isAuthenticated, async (req: any, res) => {
    try {
      const { startDate, endDate, cat, tab } = req.query;
      const dashboardFilter = tab === "gastos" ? "2" : "1";
      const categoriaFilter = (cat as string) || "Equipos GPS";
      const start = startDate ? new Date(startDate as string) : null;
      const end = endDate ? new Date(endDate as string) : null;

      const [data, budgetData] = await Promise.all([fetchSheetData(), fetchBudgetData()]);

      let filteredData = data.filter((row: any) => {
        if (String(row.dashboard) !== dashboardFilter) return false;
        if ((row.categoria || "").trim() !== categoriaFilter) return false;
        if (start || end) {
          const rowDate = parseSheetDate(row.fecha_emision);
          if (!rowDate) return false;
          if (start && rowDate < start) return false;
          if (end && rowDate > end) return false;
        }
        return true;
      });

      filteredData = applyComprasGastosFilters(filteredData, req.query);

      const grouped: Record<string, Record<string, number>> = {};
      for (const row of filteredData) {
        const cuenta = (row.cuenta || "Sin Cuenta").trim();
        const vendor = (row.vendor_name || "").trim();
        if (!vendor) continue;
        if (!grouped[cuenta]) grouped[cuenta] = {};
        if (!grouped[cuenta][vendor]) grouped[cuenta][vendor] = 0;
        grouped[cuenta][vendor] += parseSubtotal(row.subtotal);
      }

      let filteredBudget = budgetData.filter((row: any) => {
        if (String(row.dashboard) !== dashboardFilter) return false;
        if ((row.categoria || "").trim() !== categoriaFilter) return false;
        if (start || end) {
          const rowDate = parseSheetDate(row.fecha);
          if (!rowDate) return false;
          if (start && rowDate < start) return false;
          if (end && rowDate > end) return false;
        }
        return true;
      });
      const sucursalF = req.query.sucursal_numaris ? (req.query.sucursal_numaris as string).split(",") : [];
      const vendorF = req.query.vendor_name ? (req.query.vendor_name as string).split("|") : [];
      const sucursalFMode = req.query.sucursal_numaris_mode === "exclude" ? "exclude" : "include";
      const vendorFMode = req.query.vendor_name_mode === "exclude" ? "exclude" : "include";
      if (sucursalF.length > 0) filteredBudget = filteredBudget.filter((r: any) => {
        const match = sucursalF.includes((r.sucursal_numaris || "").trim());
        return sucursalFMode === "exclude" ? !match : match;
      });
      if (vendorF.length > 0) filteredBudget = filteredBudget.filter((r: any) => {
        const match = matchesVendorFilterGlobal(r.vendor_name, vendorF);
        return vendorFMode === "exclude" ? !match : match;
      });

      const budgetGrouped: Record<string, Record<string, number>> = {};
      const budgetCuentaOnly: Record<string, number> = {};
      for (const row of filteredBudget) {
        const cuenta = (row.cuenta || "Sin Cuenta").trim();
        const vendor = (row.vendor_name || "").trim();
        if (!vendor) {
          if (!budgetCuentaOnly[cuenta]) budgetCuentaOnly[cuenta] = 0;
          budgetCuentaOnly[cuenta] += parseBudgetAmount(row.presupuesto);
          continue;
        }
        if (!budgetGrouped[cuenta]) budgetGrouped[cuenta] = {};
        if (!budgetGrouped[cuenta][vendor]) budgetGrouped[cuenta][vendor] = 0;
        budgetGrouped[cuenta][vendor] += parseBudgetAmount(row.presupuesto);
      }

      const allCuentas = new Set([...Object.keys(grouped), ...Object.keys(budgetGrouped), ...Object.keys(budgetCuentaOnly)]);
      const byCuenta = Array.from(allCuentas).map(cuenta => {
        const realVendors = grouped[cuenta] || {};
        const budgetVendors = budgetGrouped[cuenta] || {};
        const allVendors = new Set([...Object.keys(realVendors), ...Object.keys(budgetVendors)]);
        const vendors = Array.from(allVendors).map(vendor => ({
          vendor,
          real: realVendors[vendor] || 0,
          presupuesto: budgetVendors[vendor] || 0,
        })).sort((a, b) => b.real - a.real);
        const totalReal = vendors.reduce((s, v) => s + v.real, 0);
        const vendorPresupuesto = vendors.reduce((s, v) => s + v.presupuesto, 0);
        const cuentaOnlyPresupuesto = budgetCuentaOnly[cuenta] || 0;
        const totalPresupuesto = vendorPresupuesto + cuentaOnlyPresupuesto;
        return { cuenta, vendors, totalReal, totalPresupuesto, cuentaLevelBudget: cuentaOnlyPresupuesto > 0 };
      }).sort((a, b) => a.cuenta.localeCompare(b.cuenta));

      res.json({ byCuenta });
    } catch (error) {
      console.error("Error fetching categoria grouped:", error);
      res.status(500).json({ message: "Failed to fetch categoria grouped" });
    }
  });

  app.get("/api/compras-gastos/compras-monthly", isAuthenticated, async (req: any, res) => {
    try {
      const [data, budgetData] = await Promise.all([fetchSheetData(), fetchBudgetData()]);
      const { tab } = req.query;
      const dashboardFilter = tab === "gastos" ? "2" : "1";

      const sucursalFilter = req.query.sucursal_numaris ? (req.query.sucursal_numaris as string).split(",") : [];
      const vendorFilter = req.query.vendor_name ? (req.query.vendor_name as string).split("|") : [];
      const categoriaFilter = req.query.categoria ? (req.query.categoria as string).split(",") : [];
      const sucursalMode = req.query.sucursal_numaris_mode === "exclude" ? "exclude" : "include";
      const vendorMode = req.query.vendor_name_mode === "exclude" ? "exclude" : "include";
      const categoriaMode = req.query.categoria_mode === "exclude" ? "exclude" : "include";

      const now = new Date();
      const chartPeriod = req.query.chartPeriod as string || "13m";
      const months: { year: number; month: number; label: string }[] = [];
      if (chartPeriod === "year") {
        for (let m = 0; m < 12; m++) {
          const d = new Date(now.getFullYear(), m, 1);
          months.push({
            year: d.getFullYear(),
            month: d.getMonth(),
            label: `${d.toLocaleString("es-MX", { month: "short" })} ${d.getFullYear().toString().slice(-2)}`,
          });
        }
      } else {
        for (let i = 12; i >= 0; i--) {
          const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
          months.push({
            year: d.getFullYear(),
            month: d.getMonth(),
            label: `${d.toLocaleString("es-MX", { month: "short" })} ${d.getFullYear().toString().slice(-2)}`,
          });
        }
      }

      let realData = data.filter((row: any) => String(row.dashboard) === dashboardFilter);
      if (sucursalFilter.length > 0) realData = realData.filter((r: any) => {
        const match = sucursalFilter.includes((r.sucursal_numaris || "").trim());
        return sucursalMode === "exclude" ? !match : match;
      });
      if (vendorFilter.length > 0) realData = realData.filter((r: any) => {
        const match = matchesVendorFilterGlobal(r.vendor_name, vendorFilter);
        return vendorMode === "exclude" ? !match : match;
      });
      if (categoriaFilter.length > 0) realData = realData.filter((r: any) => {
        const match = categoriaFilter.includes((r.categoria || "").trim());
        return categoriaMode === "exclude" ? !match : match;
      });

      let budgetFiltered = budgetData.filter((row: any) => String(row.dashboard) === dashboardFilter);
      if (sucursalFilter.length > 0) budgetFiltered = budgetFiltered.filter((r: any) => {
        const match = sucursalFilter.includes((r.sucursal_numaris || "").trim());
        return sucursalMode === "exclude" ? !match : match;
      });
      if (vendorFilter.length > 0) budgetFiltered = budgetFiltered.filter((r: any) => {
        const match = matchesVendorFilterGlobal(r.vendor_name, vendorFilter);
        return vendorMode === "exclude" ? !match : match;
      });
      if (categoriaFilter.length > 0) budgetFiltered = budgetFiltered.filter((r: any) => {
        const match = categoriaFilter.includes((r.categoria || "").trim());
        return categoriaMode === "exclude" ? !match : match;
      });

      const result = months.map(m => {
        const realSum = realData.reduce((sum: number, row: any) => {
          const rowDate = parseSheetDate(row.fecha_emision);
          if (!rowDate) return sum;
          if (rowDate.getFullYear() === m.year && rowDate.getMonth() === m.month) {
            return sum + parseSubtotal(row.subtotal);
          }
          return sum;
        }, 0);

        const budgetSum = budgetFiltered.reduce((sum: number, row: any) => {
          const rowDate = parseSheetDate(row.fecha);
          if (!rowDate) return sum;
          if (rowDate.getFullYear() === m.year && rowDate.getMonth() === m.month) {
            return sum + parseBudgetAmount(row.presupuesto);
          }
          return sum;
        }, 0);

        return { month: m.label, real: realSum, presupuesto: budgetSum };
      });

      res.json(result);
    } catch (error) {
      console.error("Error fetching compras monthly:", error);
      res.status(500).json({ message: "Failed to fetch compras monthly" });
    }
  });

  app.get("/api/compras-gastos/categoria-monthly", isAuthenticated, async (req: any, res) => {
    try {
      const [data, budgetData] = await Promise.all([fetchSheetData(), fetchBudgetData()]);
      const { tab: monthlyTab } = req.query;
      const dashboardFilter = monthlyTab === "gastos" ? "2" : "1";
      const categoriaFilter = (req.query.cat as string) || "Equipos GPS";

      const sucursalFilter = req.query.sucursal_numaris ? (req.query.sucursal_numaris as string).split(",") : [];
      const vendorFilter = req.query.vendor_name ? (req.query.vendor_name as string).split("|") : [];
      const sucursalMode = req.query.sucursal_numaris_mode === "exclude" ? "exclude" : "include";
      const vendorMode = req.query.vendor_name_mode === "exclude" ? "exclude" : "include";

      const now = new Date();
      const chartPeriod = req.query.chartPeriod as string || "13m";
      const months: { year: number; month: number; label: string }[] = [];
      if (chartPeriod === "year") {
        for (let m = 0; m < 12; m++) {
          const d = new Date(now.getFullYear(), m, 1);
          months.push({
            year: d.getFullYear(),
            month: d.getMonth(),
            label: `${d.toLocaleString("es-MX", { month: "short" })} ${d.getFullYear().toString().slice(-2)}`,
          });
        }
      } else {
        for (let i = 12; i >= 0; i--) {
          const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
          months.push({
            year: d.getFullYear(),
            month: d.getMonth(),
            label: `${d.toLocaleString("es-MX", { month: "short" })} ${d.getFullYear().toString().slice(-2)}`,
          });
        }
      }

      let realData = data.filter((row: any) => {
        if (String(row.dashboard) !== dashboardFilter) return false;
        if ((row.categoria || "").trim() !== categoriaFilter) return false;
        return true;
      });
      if (sucursalFilter.length > 0) realData = realData.filter((r: any) => {
        const match = sucursalFilter.includes((r.sucursal_numaris || "").trim());
        return sucursalMode === "exclude" ? !match : match;
      });
      if (vendorFilter.length > 0) realData = realData.filter((r: any) => {
        const match = matchesVendorFilterGlobal(r.vendor_name, vendorFilter);
        return vendorMode === "exclude" ? !match : match;
      });

      let budgetFiltered = budgetData.filter((row: any) => {
        if (String(row.dashboard) !== dashboardFilter) return false;
        if ((row.categoria || "").trim() !== categoriaFilter) return false;
        return true;
      });
      if (sucursalFilter.length > 0) budgetFiltered = budgetFiltered.filter((r: any) => {
        const match = sucursalFilter.includes((r.sucursal_numaris || "").trim());
        return sucursalMode === "exclude" ? !match : match;
      });
      if (vendorFilter.length > 0) budgetFiltered = budgetFiltered.filter((r: any) => {
        const match = matchesVendorFilterGlobal(r.vendor_name || r.proveedor, vendorFilter);
        return vendorMode === "exclude" ? !match : match;
      });

      const result = months.map(m => {
        const realSum = realData.reduce((sum: number, row: any) => {
          const rowDate = parseSheetDate(row.fecha_emision);
          if (!rowDate) return sum;
          if (rowDate.getFullYear() === m.year && rowDate.getMonth() === m.month) {
            return sum + parseSubtotal(row.subtotal);
          }
          return sum;
        }, 0);

        const budgetSum = budgetFiltered.reduce((sum: number, row: any) => {
          const rowDate = parseSheetDate(row.fecha);
          if (!rowDate) return sum;
          if (rowDate.getFullYear() === m.year && rowDate.getMonth() === m.month) {
            return sum + parseBudgetAmount(row.presupuesto);
          }
          return sum;
        }, 0);

        return { month: m.label, real: realSum, presupuesto: budgetSum };
      });

      res.json(result);
    } catch (error) {
      console.error("Error fetching equipos GPS monthly:", error);
      res.status(500).json({ message: "Failed to fetch equipos GPS monthly" });
    }
  });

  function applyBillsPaidFilters(data: any[], query: any): any[] {
    const startDate = query.startDate as string | undefined;
    const endDate = query.endDate as string | undefined;
    const dashboardFilter = query.dashboard ? (query.dashboard as string).split(",") : [];
    const dashboardMode = query.dashboard_mode === "exclude" ? "exclude" : "include";
    const vendorFilter = query.vendor_name ? (query.vendor_name as string).split("|") : [];
    const vendorMode = query.vendor_name_mode === "exclude" ? "exclude" : "include";
    const categoriaFilter = query.categoria ? (query.categoria as string).split(",") : [];
    const categoriaMode = query.categoria_mode === "exclude" ? "exclude" : "include";
    const catFacturaFilter = query.cat_factura ? (query.cat_factura as string).split(",") : [];
    const catFacturaMode = query.cat_factura_mode === "exclude" ? "exclude" : "include";
    return data.filter((r: any) => {
      if (startDate && r.fecha_pago && r.fecha_pago < startDate) return false;
      if (endDate && r.fecha_pago && r.fecha_pago > endDate) return false;
      if (dashboardFilter.length > 0) {
        const val = (r.dashboard || "").trim();
        const match = dashboardFilter.includes(val);
        if (dashboardMode === "include" && !match) return false;
        if (dashboardMode === "exclude" && match) return false;
      }
      if (vendorFilter.length > 0) {
        const val = (r.vendor_name || "").trim();
        const match = vendorFilter.includes(val);
        if (vendorMode === "include" && !match) return false;
        if (vendorMode === "exclude" && match) return false;
      }
      if (categoriaFilter.length > 0) {
        const val = (r.categoria || "").trim();
        const match = categoriaFilter.includes(val);
        if (categoriaMode === "include" && !match) return false;
        if (categoriaMode === "exclude" && match) return false;
      }
      if (catFacturaFilter.length > 0) {
        const val = (r.cat_factura || "").trim();
        const match = catFacturaFilter.includes(val);
        if (catFacturaMode === "include" && !match) return false;
        if (catFacturaMode === "exclude" && match) return false;
      }
      return true;
    });
  }

  app.get("/api/compras-gastos/bills-total", isAuthenticated, async (req: any, res) => {
    try {
      const data = await fetchBillsTotalData();
      const filtered = applyBillsPaidFilters(data, req.query);

      const rows = filtered.map((r: any) => ({
        id: r.id,
        fechaEmision: r.fecha_emision || null,
        folioBill: r.folio_bill || "",
        vendorName: (r.vendor_name || "").trim(),
        sucursalNumaris: r.sucursal_numaris || "",
        subtotal: typeof r.subtotal === "number" ? r.subtotal : parseFloat(String(r.subtotal || "0").replace(/[^\d.\-]/g, "")) || 0,
        total: typeof r.total === "number" ? r.total : parseFloat(String(r.total || "0").replace(/[^\d.\-]/g, "")) || 0,
        dias: typeof r.dias === "number" ? r.dias : parseInt(String(r.dias || "0")) || 0,
        fechaPago: r.fecha_pago || null,
        dashboard: (r.dashboard || "").trim(),
        categoria: (r.categoria || "").trim(),
        catFactura: (r.cat_factura || "").trim(),
      }));

      res.json(rows);
    } catch (error) {
      console.error("Error fetching bills-total:", error);
      res.status(500).json({ message: "Failed to fetch bills-total data" });
    }
  });

  app.get("/api/compras-gastos/bills-total/filter-options", isAuthenticated, async (req: any, res) => {
    try {
      const data = await fetchBillsTotalData();
      const applyOtherFilters = (excludeField: string) => {
        const startDate = req.query.startDate as string | undefined;
        const endDate = req.query.endDate as string | undefined;
        const dashboardFilter = req.query.dashboard ? (req.query.dashboard as string).split(",") : [];
        const vendorFilter = req.query.vendor_name ? (req.query.vendor_name as string).split("|") : [];
        const categoriaFilter = req.query.categoria ? (req.query.categoria as string).split(",") : [];
        const catFacturaFilter = req.query.cat_factura ? (req.query.cat_factura as string).split(",") : [];
        return data.filter((r: any) => {
          if (startDate && r.fecha_pago && r.fecha_pago < startDate) return false;
          if (endDate && r.fecha_pago && r.fecha_pago > endDate) return false;
          if (excludeField !== "dashboard" && dashboardFilter.length > 0) {
            if (!dashboardFilter.includes((r.dashboard || "").trim())) return false;
          }
          if (excludeField !== "vendor_name" && vendorFilter.length > 0) {
            if (!vendorFilter.includes((r.vendor_name || "").trim())) return false;
          }
          if (excludeField !== "categoria" && categoriaFilter.length > 0) {
            if (!categoriaFilter.includes((r.categoria || "").trim())) return false;
          }
          if (excludeField !== "cat_factura" && catFacturaFilter.length > 0) {
            if (!catFacturaFilter.includes((r.cat_factura || "").trim())) return false;
          }
          return true;
        });
      };
      const vendors = [...new Set(applyOtherFilters("vendor_name").map((r: any) => (r.vendor_name || "").trim()).filter(Boolean))].sort();
      const catFacturas = [...new Set(applyOtherFilters("cat_factura").map((r: any) => (r.cat_factura || "").trim()).filter(Boolean))].sort();
      res.json({ vendor_name: vendors, cat_factura: catFacturas });
    } catch (error) {
      console.error("Error fetching bills-total filter options:", error);
      res.status(500).json({ message: "Failed to fetch filter options" });
    }
  });

  app.get("/api/compras-gastos/bills-open", isAuthenticated, async (req: any, res) => {
    try {
      const data = await fetchBillsOpenData();
      const startDate = req.query.startDate as string | undefined;
      const endDate = req.query.endDate as string | undefined;
      const vendorFilter = req.query.vendor_name ? (req.query.vendor_name as string).split("|") : [];
      const vendorMode = req.query.vendor_name_mode === "exclude" ? "exclude" : "include";
      const categoriaFilter = req.query.categoria ? (req.query.categoria as string).split(",") : [];
      const categoriaMode = req.query.categoria_mode === "exclude" ? "exclude" : "include";
      const dashboardFilter = req.query.dashboard ? (req.query.dashboard as string).split(",") : [];
      const dashboardMode = req.query.dashboard_mode === "exclude" ? "exclude" : "include";
      const catFacturaFilter = req.query.cat_factura ? (req.query.cat_factura as string).split(",") : [];
      const catFacturaMode = req.query.cat_factura_mode === "exclude" ? "exclude" : "include";

      const filtered = data.filter((r: any) => {
        if (startDate && r.fecha_emision && r.fecha_emision < startDate) return false;
        if (endDate && r.fecha_emision && r.fecha_emision > endDate) return false;
        if (vendorFilter.length > 0) {
          const match = vendorFilter.includes((r.vendor_name || "").trim());
          if (vendorMode === "include" && !match) return false;
          if (vendorMode === "exclude" && match) return false;
        }
        if (categoriaFilter.length > 0) {
          const match = categoriaFilter.includes((r.categoria || "").trim());
          if (categoriaMode === "include" && !match) return false;
          if (categoriaMode === "exclude" && match) return false;
        }
        if (dashboardFilter.length > 0) {
          const match = dashboardFilter.includes((r.dashboard || "").trim());
          if (dashboardMode === "include" && !match) return false;
          if (dashboardMode === "exclude" && match) return false;
        }
        if (catFacturaFilter.length > 0) {
          const match = catFacturaFilter.includes((r.cat_factura || "").trim());
          if (catFacturaMode === "include" && !match) return false;
          if (catFacturaMode === "exclude" && match) return false;
        }
        return true;
      });

      const rows = filtered.map((r: any) => ({
        id: r.id,
        fechaEmision: r.fecha_emision || null,
        folioBill: r.folio_bill || "",
        vendorName: (r.vendor_name || "").trim(),
        sucursalNumaris: r.sucursal_numaris || "",
        subtotal: typeof r.subtotal === "number" ? r.subtotal : parseFloat(String(r.subtotal || "0").replace(/[^\d.\-]/g, "")) || 0,
        total: typeof r.total === "number" ? r.total : parseFloat(String(r.total || "0").replace(/[^\d.\-]/g, "")) || 0,
        balance: typeof r.balance === "number" ? r.balance : parseFloat(String(r.balance || "0").replace(/[^\d.\-]/g, "")) || 0,
        dias: typeof r.dias === "number" ? r.dias : parseFloat(String(r.dias || "0").replace(/[^\d.\-]/g, "")) || 0,
        billStatus: (r.bill_status || "").trim(),
        dashboard: (r.dashboard || "").trim(),
        categoria: (r.categoria || "").trim(),
        catFactura: (r.cat_factura || "").trim(),
      }));

      res.json(rows);
    } catch (error) {
      console.error("Error fetching bills-open:", error);
      res.status(500).json({ message: "Failed to fetch bills-open data" });
    }
  });

  // --- Altas y Bajas (Capital Humano) ---
  let cachedAltasData: any[] | null = null;
  let altasCacheTimestamp = 0;
  let cachedBajasData: any[] | null = null;
  let bajasCacheTimestamp = 0;
  const AB_SHEET_ID = "1gSNet8Cug7w-BC-xd4LnbIPABkDZD9e5QkVENaa_VOA";

  async function fetchGoogleSheetCSV(sheetName: string): Promise<any[]> {
    const url = `https://docs.google.com/spreadsheets/d/${AB_SHEET_ID}/gviz/tq?tqx=out:csv&sheet=${encodeURIComponent(sheetName)}`;
    const response = await fetch(url);
    if (!response.ok) throw new Error(`Failed to fetch sheet ${sheetName}: ${response.statusText}`);
    const text = await response.text();
    const lines = text.split("\n");
    if (lines.length < 2) return [];
    const headers = parseCSVLine(lines[0]);
    const rows: any[] = [];
    for (let i = 1; i < lines.length; i++) {
      const line = lines[i].trim();
      if (!line) continue;
      const values = parseCSVLine(line);
      const row: any = {};
      headers.forEach((h: string, idx: number) => {
        row[h] = values[idx] || "";
      });
      rows.push(row);
    }
    return rows;
  }

  function parseCSVLine(line: string): string[] {
    const result: string[] = [];
    let current = "";
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (inQuotes) {
        if (ch === '"') {
          if (i + 1 < line.length && line[i + 1] === '"') {
            current += '"';
            i++;
          } else {
            inQuotes = false;
          }
        } else {
          current += ch;
        }
      } else {
        if (ch === '"') {
          inQuotes = true;
        } else if (ch === ',') {
          result.push(current.trim());
          current = "";
        } else {
          current += ch;
        }
      }
    }
    result.push(current.trim());
    return result;
  }

  async function fetchAltasData(): Promise<any[]> {
    const now = Date.now();
    if (cachedAltasData && (now - altasCacheTimestamp) < CACHE_TTL) {
      return cachedAltasData;
    }
    cachedAltasData = await fetchGoogleSheetCSV("altas_bi");
    altasCacheTimestamp = now;
    return cachedAltasData;
  }

  async function fetchBajasData(): Promise<any[]> {
    const now = Date.now();
    if (cachedBajasData && (now - bajasCacheTimestamp) < CACHE_TTL) {
      return cachedBajasData;
    }
    cachedBajasData = await fetchGoogleSheetCSV("bajas_bi");
    bajasCacheTimestamp = now;
    return cachedBajasData;
  }

  app.get("/api/altas-bajas/totals", isAuthenticated, async (req: any, res) => {
    try {
      const startDate = req.query.startDate as string | undefined;
      const endDate = req.query.endDate as string | undefined;

      const marca = req.query.marca as string | undefined;
      const departamento = req.query.departamento as string | undefined;
      const [altasRows, bajasRows] = await Promise.all([fetchAltasData(), fetchBajasData()]);

      let altasCount = 0;
      for (const row of altasRows) {
        const fecha = row.fecha_ingreso;
        if (!fecha) continue;
        if (startDate && fecha < startDate) continue;
        if (endDate && fecha > endDate) continue;
        if (marca && (row.marca_numaris || "").trim() !== marca) continue;
        if (departamento && (row.departamento || "").trim() !== departamento) continue;
        altasCount++;
      }

      let bajasCount = 0;
      for (const row of bajasRows) {
        const fecha = row.fecha_baja;
        if (!fecha) continue;
        if (startDate && fecha < startDate) continue;
        if (endDate && fecha > endDate) continue;
        if (marca && (row.marca_numaris || "").trim() !== marca) continue;
        if (departamento && (row.departamento || "").trim() !== departamento) continue;
        bajasCount++;
      }

      res.json({ altas: altasCount, bajas: bajasCount });
    } catch (error) {
      console.error("Error fetching altas-bajas totals:", error);
      res.status(500).json({ message: "Failed to fetch altas-bajas totals" });
    }
  });

  app.get("/api/altas-bajas/monthly", isAuthenticated, async (req: any, res) => {
    try {
      const startDate = req.query.startDate as string | undefined;
      const endDate = req.query.endDate as string | undefined;
      const marca = req.query.marca as string | undefined;
      const departamento = req.query.departamento as string | undefined;
      const [altasRows, bajasRows] = await Promise.all([fetchAltasData(), fetchBajasData()]);

      const altasMap: Record<string, number> = {};
      const bajasMap: Record<string, number> = {};

      for (const row of altasRows) {
        const fecha = row.fecha_ingreso;
        if (!fecha) continue;
        if (startDate && fecha < startDate) continue;
        if (endDate && fecha > endDate) continue;
        if (marca && (row.marca_numaris || "").trim() !== marca) continue;
        if (departamento && (row.departamento || "").trim() !== departamento) continue;
        const monthKey = fecha.substring(0, 7);
        altasMap[monthKey] = (altasMap[monthKey] || 0) + 1;
      }

      for (const row of bajasRows) {
        const fecha = row.fecha_baja;
        if (!fecha) continue;
        if (startDate && fecha < startDate) continue;
        if (endDate && fecha > endDate) continue;
        if (marca && (row.marca_numaris || "").trim() !== marca) continue;
        if (departamento && (row.departamento || "").trim() !== departamento) continue;
        const monthKey = fecha.substring(0, 7);
        bajasMap[monthKey] = (bajasMap[monthKey] || 0) + 1;
      }

      const monthLabels = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"];

      const monthly: { month: string; label: string; altas: number; bajas: number }[] = [];
      if (startDate && endDate) {
        const sYear = parseInt(startDate.substring(0, 4), 10);
        const sMonth = parseInt(startDate.substring(5, 7), 10) - 1;
        const eYear = parseInt(endDate.substring(0, 4), 10);
        const eMonth = parseInt(endDate.substring(5, 7), 10) - 1;
        let y = sYear, m = sMonth;
        while (y < eYear || (y === eYear && m <= eMonth)) {
          const key = `${y}-${String(m + 1).padStart(2, "0")}`;
          monthly.push({ month: key, label: `${monthLabels[m]} ${y}`, altas: altasMap[key] || 0, bajas: bajasMap[key] || 0 });
          m++;
          if (m > 11) { m = 0; y++; }
        }
      } else {
        const allMonths = [...new Set([...Object.keys(altasMap), ...Object.keys(bajasMap)])].sort();
        for (const month of allMonths) {
          const [y, mStr] = month.split("-");
          const mIdx = parseInt(mStr, 10) - 1;
          monthly.push({ month, label: `${monthLabels[mIdx]} ${y}`, altas: altasMap[month] || 0, bajas: bajasMap[month] || 0 });
        }
      }

      res.json(monthly);
    } catch (error) {
      console.error("Error fetching altas-bajas monthly:", error);
      res.status(500).json({ message: "Failed to fetch altas-bajas monthly" });
    }
  });

  app.get("/api/altas-bajas/detail", isAuthenticated, async (req: any, res) => {
    try {
      const startDate = req.query.startDate as string | undefined;
      const endDate = req.query.endDate as string | undefined;
      const marca = req.query.marca as string | undefined;
      const departamento = req.query.departamento as string | undefined;
      const altasRows = await fetchAltasData();

      const results: {
        noEmpleado: string;
        nombre: string;
        puesto: string;
        departamento: string;
        marcaNumaris: string;
        ubicacion: string;
        fechaIngreso: string;
        responsableTalento: string;
      }[] = [];

      for (const row of altasRows) {
        const fecha = row.fecha_ingreso;
        if (!fecha) continue;
        if (startDate && fecha < startDate) continue;
        if (endDate && fecha > endDate) continue;
        if (marca && (row.marca_numaris || "").trim() !== marca) continue;
        if (departamento && (row.departamento || "").trim() !== departamento) continue;
        results.push({
          noEmpleado: (row.no_empleado || "").trim(),
          nombre: (row.nombre || "").trim(),
          puesto: (row.puesto || "").trim(),
          departamento: (row.departamento || "Sin asignar").trim(),
          marcaNumaris: (row.marca_numaris || "Sin asignar").trim(),
          ubicacion: (row.ubicacion || "").trim(),
          fechaIngreso: fecha,
          responsableTalento: (row.responsable_talento || "").trim(),
        });
      }

      results.sort((a, b) => b.fechaIngreso.localeCompare(a.fechaIngreso));
      res.json(results);
    } catch (error) {
      console.error("Error fetching altas detail:", error);
      res.status(500).json({ message: "Failed to fetch altas detail" });
    }
  });

  app.get("/api/altas-bajas/bajas-detail", isAuthenticated, async (req: any, res) => {
    try {
      const startDate = req.query.startDate as string | undefined;
      const endDate = req.query.endDate as string | undefined;
      const marca = req.query.marca as string | undefined;
      const departamento = req.query.departamento as string | undefined;
      const bajasRows = await fetchBajasData();

      const results: {
        noEmpleado: string;
        nombre: string;
        puesto: string;
        departamento: string;
        marcaNumaris: string;
        fechaBaja: string;
        motivoBaja: string;
        antiguedadMeses: number;
      }[] = [];

      for (const row of bajasRows) {
        const fecha = row.fecha_baja;
        if (!fecha) continue;
        if (startDate && fecha < startDate) continue;
        if (endDate && fecha > endDate) continue;
        if (marca && (row.marca_numaris || "").trim() !== marca) continue;
        if (departamento && (row.departamento || "").trim() !== departamento) continue;
        results.push({
          noEmpleado: (row.no_empleado || "").trim(),
          nombre: (row.nombre || "").trim(),
          puesto: (row.puesto || "").trim(),
          departamento: (row.departamento || "Sin asignar").trim(),
          marcaNumaris: (row.marca_numaris || "Sin asignar").trim(),
          fechaBaja: fecha,
          motivoBaja: (row.motivo_baja || "Sin especificar").trim(),
          antiguedadMeses: parseInt(row.antiguedad_meses || "0", 10) || 0,
        });
      }

      results.sort((a, b) => b.fechaBaja.localeCompare(a.fechaBaja));
      res.json(results);
    } catch (error) {
      console.error("Error fetching bajas detail:", error);
      res.status(500).json({ message: "Failed to fetch bajas detail" });
    }
  });

  app.get("/api/altas-bajas/by-motivo", isAuthenticated, async (req: any, res) => {
    try {
      const startDate = req.query.startDate as string | undefined;
      const endDate = req.query.endDate as string | undefined;
      const marca = req.query.marca as string | undefined;
      const departamento = req.query.departamento as string | undefined;
      const bajasRows = await fetchBajasData();

      const motivoMap: Record<string, number> = {};
      let total = 0;

      for (const row of bajasRows) {
        const fecha = row.fecha_baja;
        if (!fecha) continue;
        if (startDate && fecha < startDate) continue;
        if (endDate && fecha > endDate) continue;
        if (marca && (row.marca_numaris || "").trim() !== marca) continue;
        if (departamento && (row.departamento || "").trim() !== departamento) continue;
        const motivo = (row.motivo_baja || "Sin especificar").trim();
        motivoMap[motivo] = (motivoMap[motivo] || 0) + 1;
        total++;
      }

      const results = Object.entries(motivoMap)
        .map(([motivo, count]) => ({
          motivo,
          count,
          percentage: total > 0 ? Math.round((count / total) * 100) : 0,
        }))
        .sort((a, b) => b.count - a.count);

      res.json(results);
    } catch (error) {
      console.error("Error fetching by-motivo:", error);
      res.status(500).json({ message: "Failed to fetch by-motivo" });
    }
  });

  app.get("/api/altas-bajas/costo-por-sector", isAuthenticated, async (req: any, res) => {
    try {
      const startDate = req.query.startDate as string | undefined;
      const endDate = req.query.endDate as string | undefined;
      const marca = req.query.marca as string | undefined;
      const departamento = req.query.departamento as string | undefined;
      const bajasRows = await fetchBajasData();

      const sectorMap: Record<string, { count: number; total: number }> = {};
      let grandTotal = 0;
      let grandCount = 0;

      for (const row of bajasRows) {
        const fecha = row.fecha_baja;
        if (!fecha) continue;
        if (startDate && fecha < startDate) continue;
        if (endDate && fecha > endDate) continue;
        if (marca && (row.marca_numaris || "").trim() !== marca) continue;
        if (departamento && (row.departamento || "").trim() !== departamento) continue;

        const sector = (row.marca_numaris || "Sin asignar").trim();
        const monto = parseFloat((row.monto_pagado || "0").replace(/[$,]/g, "")) || 0;

        if (!sectorMap[sector]) sectorMap[sector] = { count: 0, total: 0 };
        sectorMap[sector].count++;
        sectorMap[sector].total += monto;
        grandTotal += monto;
        grandCount++;
      }

      const bySector = Object.entries(sectorMap)
        .map(([sector, data]) => ({
          sector,
          count: data.count,
          costoTotal: Math.round(data.total * 100) / 100,
          costoPromedio: data.count > 0 ? Math.round((data.total / data.count) * 100) / 100 : 0,
        }))
        .sort((a, b) => b.costoTotal - a.costoTotal);

      res.json({
        bySector,
        grandTotal: Math.round(grandTotal * 100) / 100,
        grandAvg: grandCount > 0 ? Math.round((grandTotal / grandCount) * 100) / 100 : 0,
        grandCount,
      });
    } catch (error) {
      console.error("Error fetching costo-por-sector:", error);
      res.status(500).json({ message: "Failed to fetch costo-por-sector" });
    }
  });

  app.get("/api/altas-bajas/costo-mensual", isAuthenticated, async (req: any, res) => {
    try {
      const marca = req.query.marca as string | undefined;
      const departamento = req.query.departamento as string | undefined;
      const sector = req.query.sector as string | undefined;
      const bajasRows = await fetchBajasData();

      const monthlyMap: Record<string, number> = {};
      for (let m = 0; m < 12; m++) {
        const key = `2026-${String(m + 1).padStart(2, "0")}`;
        monthlyMap[key] = 0;
      }

      for (const row of bajasRows) {
        const fecha = row.fecha_baja;
        if (!fecha) continue;
        if (!fecha.startsWith("2026")) continue;
        if (marca && (row.marca_numaris || "").trim() !== marca) continue;
        if (departamento && (row.departamento || "").trim() !== departamento) continue;
        if (sector && (row.marca_numaris || "").trim() !== sector) continue;

        const monthKey = fecha.substring(0, 7);
        const monto = parseFloat((row.monto_pagado || "0").replace(/[$,]/g, "")) || 0;
        if (monthlyMap.hasOwnProperty(monthKey)) {
          monthlyMap[monthKey] += monto;
        }
      }

      const monthLabels = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"];
      const results = Object.entries(monthlyMap)
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([month, costo], i) => ({
          month,
          label: `${monthLabels[i]} 2026`,
          costo: Math.round(costo * 100) / 100,
        }));

      res.json(results);
    } catch (error) {
      console.error("Error fetching costo-mensual:", error);
      res.status(500).json({ message: "Failed to fetch costo-mensual" });
    }
  });

  app.get("/api/altas-bajas/by-antiguedad", isAuthenticated, async (req: any, res) => {
    try {
      const startDate = req.query.startDate as string | undefined;
      const endDate = req.query.endDate as string | undefined;
      const marca = req.query.marca as string | undefined;
      const departamento = req.query.departamento as string | undefined;
      const bajasRows = await fetchBajasData();

      const categoryOrder = ["0-3 meses", "3-6 meses", "6-12 meses", "12-24 meses", "24+ meses"];
      const categoryMap: Record<string, number> = {};
      categoryOrder.forEach(c => { categoryMap[c] = 0; });
      let totalMonths = 0;
      let countForAvg = 0;

      for (const row of bajasRows) {
        const fecha = row.fecha_baja;
        if (!fecha) continue;
        if (startDate && fecha < startDate) continue;
        if (endDate && fecha > endDate) continue;
        if (marca && (row.marca_numaris || "").trim() !== marca) continue;
        if (departamento && (row.departamento || "").trim() !== departamento) continue;

        const cat = (row.cat_antiguedad || "").trim();
        const meses = parseFloat(row.antiguedad_meses || "0") || 0;

        if (cat && categoryMap.hasOwnProperty(cat)) {
          categoryMap[cat]++;
        } else if (cat) {
          categoryMap[cat] = (categoryMap[cat] || 0) + 1;
        }

        if (meses > 0) {
          totalMonths += meses;
          countForAvg++;
        }
      }

      const categories = categoryOrder
        .filter(c => categoryMap[c] > 0)
        .map(c => ({ category: c, count: categoryMap[c] }));

      const extraCategories = Object.entries(categoryMap)
        .filter(([c]) => !categoryOrder.includes(c))
        .filter(([, count]) => count > 0)
        .map(([category, count]) => ({ category, count }));

      res.json({
        categories: [...categories, ...extraCategories],
        avgMonths: countForAvg > 0 ? Math.round((totalMonths / countForAvg) * 10) / 10 : 0,
        totalBajas: categories.reduce((s, c) => s + c.count, 0) + extraCategories.reduce((s, c) => s + c.count, 0),
      });
    } catch (error) {
      console.error("Error fetching by-antiguedad:", error);
      res.status(500).json({ message: "Failed to fetch by-antiguedad" });
    }
  });

  app.get("/api/altas-bajas/breakdown", isAuthenticated, async (req: any, res) => {
    try {
      const startDate = req.query.startDate as string | undefined;
      const endDate = req.query.endDate as string | undefined;

      const marcaFilter = req.query.marca as string | undefined;
      const deptoFilter = req.query.departamento as string | undefined;
      const [altasRows, bajasRows] = await Promise.all([fetchAltasData(), fetchBajasData()]);

      const marcaAltas: Record<string, number> = {};
      const marcaBajas: Record<string, number> = {};
      const deptoAltas: Record<string, number> = {};
      const deptoBajas: Record<string, number> = {};

      for (const row of altasRows) {
        const fecha = row.fecha_ingreso;
        if (!fecha) continue;
        if (startDate && fecha < startDate) continue;
        if (endDate && fecha > endDate) continue;
        const marca = (row.marca_numaris || "Sin asignar").trim();
        const depto = (row.departamento || "Sin asignar").trim();
        if (!deptoFilter || depto === deptoFilter) {
          marcaAltas[marca] = (marcaAltas[marca] || 0) + 1;
        }
        if (!marcaFilter || marca === marcaFilter) {
          deptoAltas[depto] = (deptoAltas[depto] || 0) + 1;
        }
      }

      for (const row of bajasRows) {
        const fecha = row.fecha_baja;
        if (!fecha) continue;
        if (startDate && fecha < startDate) continue;
        if (endDate && fecha > endDate) continue;
        const marca = (row.marca_numaris || "Sin asignar").trim();
        const depto = (row.departamento || "Sin asignar").trim();
        if (!deptoFilter || depto === deptoFilter) {
          marcaBajas[marca] = (marcaBajas[marca] || 0) + 1;
        }
        if (!marcaFilter || marca === marcaFilter) {
          deptoBajas[depto] = (deptoBajas[depto] || 0) + 1;
        }
      }

      const allMarcas = new Set([...Object.keys(marcaAltas), ...Object.keys(marcaBajas)]);
      const byMarca = [...allMarcas].map(marca => ({
        marca,
        altas: marcaAltas[marca] || 0,
        bajas: marcaBajas[marca] || 0,
        neto: (marcaAltas[marca] || 0) - (marcaBajas[marca] || 0),
      }));

      const allDeptos = new Set([...Object.keys(deptoAltas), ...Object.keys(deptoBajas)]);
      const byDepartamento = [...allDeptos].map(departamento => ({
        departamento,
        altas: deptoAltas[departamento] || 0,
        bajas: deptoBajas[departamento] || 0,
        neto: (deptoAltas[departamento] || 0) - (deptoBajas[departamento] || 0),
      }));

      res.json({ byMarca, byDepartamento });
    } catch (error) {
      console.error("Error fetching altas-bajas breakdown:", error);
      res.status(500).json({ message: "Failed to fetch altas-bajas breakdown" });
    }
  });

  // --- Vacantes (Capital Humano) ---
  const VACANTES_SHEET_ID = "1TGrEBT9wHfSy_z3nNKAMRbIDE-kREbKIiVN0uYFvAtE";
  let cachedVacantesData: any[] | null = null;
  let vacantesCacheTimestamp = 0;

  async function fetchVacantesSheetCSV(sheetName: string): Promise<any[]> {
    const url = `https://docs.google.com/spreadsheets/d/${VACANTES_SHEET_ID}/gviz/tq?tqx=out:csv&sheet=${encodeURIComponent(sheetName)}`;
    const response = await fetch(url);
    if (!response.ok) throw new Error(`Failed to fetch sheet ${sheetName}: ${response.statusText}`);
    const text = await response.text();
    const lines = text.split("\n");
    if (lines.length < 2) return [];
    const headers = parseCSVLine(lines[0]);
    const rows: any[] = [];
    for (let i = 1; i < lines.length; i++) {
      const line = lines[i].trim();
      if (!line) continue;
      const values = parseCSVLine(line);
      const row: any = {};
      headers.forEach((h: string, idx: number) => {
        row[h] = values[idx] || "";
      });
      rows.push(row);
    }
    return rows;
  }

  async function fetchVacantesData(): Promise<any[]> {
    const now = Date.now();
    if (cachedVacantesData && (now - vacantesCacheTimestamp) < CACHE_TTL) {
      return cachedVacantesData;
    }
    const raw = await fetchVacantesSheetCSV("bi_vacantes");
    cachedVacantesData = raw.map((r: any) => ({
      nombreVacante: r.nombre_vacante || "",
      departamento: r.departamento || "",
      reclutador: r.reclutador || "",
      numeroPosiciones: parseInt(r.numero_posiciones, 10) || 0,
      origen: r.origen || "",
      sede: r.sede || "",
      fechaSolicitud: r.fecha_solicitud || "",
      antiguedad: parseInt(r.antiguedad, 10) || 0,
      status: r.status || "",
      fuenteReclutamiento: r.fuente_reclutamiento || "",
      comentarios: r.comentarios || "",
      marcaNumaris: r.marca_numaris || "",
      etapa: r.etapa || "",
    }));
    vacantesCacheTimestamp = now;
    return cachedVacantesData;
  }

  app.get("/api/vacantes/data", isAuthenticated, async (_req: any, res) => {
    try {
      const data = await fetchVacantesData();
      res.json(data);
    } catch (error) {
      console.error("Error fetching vacantes data:", error);
      res.status(500).json({ message: "Failed to fetch vacantes data" });
    }
  });

  return httpServer;
}
