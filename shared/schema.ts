import { sql } from "drizzle-orm";
import { pgTable, varchar, boolean, timestamp, uniqueIndex, index, serial } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export * from "./models/auth";

export const modulePermissions = pgTable("module_permissions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull(),
  moduleId: varchar("module_id").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => [
  uniqueIndex("module_permissions_user_module_idx").on(table.userId, table.moduleId),
]);

export const userRoles = pgTable("user_roles", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().unique(),
  role: varchar("role").notNull().default("colaborador"),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => [
  index("user_roles_role_idx").on(table.role),
]);

export const dashboards = pgTable("dashboards", {
  id: varchar("id").primaryKey(),
  moduleId: varchar("module_id").notNull(),
  name: varchar("name").notNull(),
  description: varchar("description"),
  icon: varchar("icon"),
  order: varchar("display_order").default("0"),
  embedUrl: varchar("embed_url"),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => [
  index("dashboards_module_idx").on(table.moduleId),
]);

export const dashboardPermissions = pgTable("dashboard_permissions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull(),
  dashboardId: varchar("dashboard_id").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => [
  uniqueIndex("dashboard_permissions_user_dashboard_idx").on(table.userId, table.dashboardId),
]);

export const adminNotifications = pgTable("admin_notifications", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  type: varchar("type").notNull().default("new_user"),
  relatedUserId: varchar("related_user_id"),
  message: varchar("message").notNull(),
  isRead: boolean("is_read").notNull().default(false),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => [
  index("admin_notifications_is_read_idx").on(table.isRead),
  index("admin_notifications_created_at_idx").on(table.createdAt),
]);

export const activityLog = pgTable("activity_log", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id").notNull(),
  action: varchar("action").notNull(),
  dashboardId: varchar("dashboard_id"),
  moduleId: varchar("module_id"),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => [
  index("activity_log_user_idx").on(table.userId),
  index("activity_log_action_idx").on(table.action),
  index("activity_log_created_at_idx").on(table.createdAt),
]);

export const insertModulePermissionSchema = createInsertSchema(modulePermissions).omit({
  id: true,
  createdAt: true,
});

export const insertUserRoleSchema = createInsertSchema(userRoles).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertDashboardSchema = createInsertSchema(dashboards).omit({
  createdAt: true,
});

export const insertDashboardPermissionSchema = createInsertSchema(dashboardPermissions).omit({
  id: true,
  createdAt: true,
});

export const insertAdminNotificationSchema = createInsertSchema(adminNotifications).omit({
  id: true,
  createdAt: true,
});

export type InsertModulePermission = z.infer<typeof insertModulePermissionSchema>;
export type ModulePermission = typeof modulePermissions.$inferSelect;
export type InsertUserRole = z.infer<typeof insertUserRoleSchema>;
export type UserRole = typeof userRoles.$inferSelect;
export type Dashboard = typeof dashboards.$inferSelect;
export type InsertDashboard = z.infer<typeof insertDashboardSchema>;
export type DashboardPermission = typeof dashboardPermissions.$inferSelect;
export type InsertDashboardPermission = z.infer<typeof insertDashboardPermissionSchema>;
export type AdminNotification = typeof adminNotifications.$inferSelect;
export type InsertAdminNotification = z.infer<typeof insertAdminNotificationSchema>;
export type ActivityLog = typeof activityLog.$inferSelect;
