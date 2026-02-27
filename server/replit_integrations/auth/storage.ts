import { users, type User, type UpsertUser } from "@shared/models/auth";
import { userRoles, modulePermissions, dashboardPermissions, adminNotifications, activityLog } from "@shared/schema";
import { db } from "../../db";
import { eq, and, like } from "drizzle-orm";

// Interface for auth storage operations
// (IMPORTANT) These user operations are mandatory for Replit Auth.
export interface IAuthStorage {
  getUser(id: string): Promise<User | undefined>;
  upsertUser(user: UpsertUser): Promise<User>;
}

class AuthStorage implements IAuthStorage {
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async upsertUser(userData: UpsertUser): Promise<User> {
    const normalizedEmail = userData.email?.toLowerCase().trim();
    
    // Check if user already exists (to determine if this is a new user)
    let isNewUser = true;
    if (userData.id) {
      const existingUser = await db.select().from(users).where(eq(users.id, userData.id));
      isNewUser = existingUser.length === 0;
    }
    
    const user = await db.transaction(async (tx) => {
      let pendingRoles: typeof userRoles.$inferSelect[] = [];
      let pendingPermissions: typeof modulePermissions.$inferSelect[] = [];
      let pendingDashboardPerms: typeof dashboardPermissions.$inferSelect[] = [];
      let hadPendingUser = false;
      
      // First, check for pending users with this email and collect their permissions BEFORE deleting
      if (normalizedEmail) {
        const pendingUsers = await tx
          .select()
          .from(users)
          .where(and(
            eq(users.email, normalizedEmail),
            like(users.id, 'pending-%')
          ));
        
        if (pendingUsers.length > 1) {
          console.warn(`Multiple pending users found for email ${normalizedEmail}. Using most recent.`);
        }
        
        if (pendingUsers.length > 0) {
          hadPendingUser = true;
          const pendingUser = pendingUsers[pendingUsers.length - 1];
          
          // Collect roles and permissions from pending user
          pendingRoles = await tx
            .select()
            .from(userRoles)
            .where(eq(userRoles.userId, pendingUser.id));
          
          pendingPermissions = await tx
            .select()
            .from(modulePermissions)
            .where(eq(modulePermissions.userId, pendingUser.id));

          pendingDashboardPerms = await tx
            .select()
            .from(dashboardPermissions)
            .where(eq(dashboardPermissions.userId, pendingUser.id));
          
          // Delete all pending users with this email (to avoid unique constraint violation)
          for (const pu of pendingUsers) {
            await tx.delete(dashboardPermissions).where(eq(dashboardPermissions.userId, pu.id));
            await tx.delete(modulePermissions).where(eq(modulePermissions.userId, pu.id));
            await tx.delete(userRoles).where(eq(userRoles.userId, pu.id));
            await tx.delete(users).where(eq(users.id, pu.id));
          }
        }
      }
      
      // Now upsert the real user (no email conflict since pending users are deleted)
      // On subsequent logins (conflict), only update email and updatedAt.
      // firstName, lastName, profileImageUrl are preserved so admin edits persist.
      const [user] = await tx
        .insert(users)
        .values({ ...userData, email: normalizedEmail, lastLoginAt: new Date() })
        .onConflictDoUpdate({
          target: users.id,
          set: {
            email: normalizedEmail,
            lastLoginAt: new Date(),
            updatedAt: new Date(),
          },
        })
        .returning();
      
      // Transfer permissions from deleted pending user to the real user
      if (pendingRoles.length > 0) {
        const role = pendingRoles[0];
        await tx.insert(userRoles).values({
          userId: user.id,
          role: role.role,
          isActive: role.isActive,
        }).onConflictDoUpdate({
          target: userRoles.userId,
          set: { role: role.role, isActive: role.isActive, updatedAt: new Date() },
        });
      }
      
      if (pendingPermissions.length > 0) {
        await tx.delete(modulePermissions).where(eq(modulePermissions.userId, user.id));
        const seenModules = new Set<string>();
        for (const p of pendingPermissions) {
          if (!seenModules.has(p.moduleId)) {
            seenModules.add(p.moduleId);
            await tx.insert(modulePermissions).values({
              userId: user.id,
              moduleId: p.moduleId,
            });
          }
        }
      }

      if (pendingDashboardPerms.length > 0) {
        await tx.delete(dashboardPermissions).where(eq(dashboardPermissions.userId, user.id));
        const seenDashboards = new Set<string>();
        for (const p of pendingDashboardPerms) {
          if (!seenDashboards.has(p.dashboardId)) {
            seenDashboards.add(p.dashboardId);
            await tx.insert(dashboardPermissions).values({
              userId: user.id,
              dashboardId: p.dashboardId,
            });
          }
        }
      }

      const ADMIN_EMAIL = "ivan.tellez@numaris.com";
      if (normalizedEmail === ADMIN_EMAIL) {
        const existingRole = await tx
          .select()
          .from(userRoles)
          .where(eq(userRoles.userId, user.id));
        if (existingRole.length === 0) {
          await tx.insert(userRoles).values({
            userId: user.id,
            role: "admin",
            isActive: true,
          });
          console.log(`Auto-assigned admin role to ${ADMIN_EMAIL}`);
        } else if (existingRole[0].role !== "admin") {
          await tx.update(userRoles)
            .set({ role: "admin", updatedAt: new Date() })
            .where(eq(userRoles.userId, user.id));
          console.log(`Promoted ${ADMIN_EMAIL} to admin`);
        }
      }
      
      return { user, hadPendingUser };
    });
    
    // Create notification for new users (not previously registered and not pre-added by admin)
    if (isNewUser && !user.hadPendingUser) {
      // Check if notification already exists for this user to avoid duplicates
      const existingNotification = await db
        .select()
        .from(adminNotifications)
        .where(and(
          eq(adminNotifications.type, "new_user"),
          eq(adminNotifications.relatedUserId, user.user.id)
        ))
        .limit(1);
      
      if (existingNotification.length === 0) {
        const userName = userData.firstName || userData.lastName 
          ? `${userData.firstName || ""} ${userData.lastName || ""}`.trim()
          : normalizedEmail || "Usuario desconocido";
        
        await db.insert(adminNotifications).values({
          type: "new_user",
          relatedUserId: user.user.id,
          message: `Nuevo usuario: ${userName} (${normalizedEmail})`,
          isRead: false,
        });
      }
    }
    
    try {
      await db.insert(activityLog).values({
        userId: user.user.id,
        action: "login",
      });
    } catch (e) {
      console.error("Failed to log login activity:", e);
    }

    return user.user;
  }
}

export const authStorage = new AuthStorage();
