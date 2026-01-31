import { users, type User, type UpsertUser } from "@shared/models/auth";
import { userRoles, modulePermissions } from "@shared/schema";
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
    
    return await db.transaction(async (tx) => {
      const [user] = await tx
        .insert(users)
        .values({ ...userData, email: normalizedEmail })
        .onConflictDoUpdate({
          target: users.id,
          set: {
            ...userData,
            email: normalizedEmail,
            updatedAt: new Date(),
          },
        })
        .returning();
      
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
          const pendingUser = pendingUsers[pendingUsers.length - 1];
          
          const pendingRoles = await tx
            .select()
            .from(userRoles)
            .where(eq(userRoles.userId, pendingUser.id));
          
          const pendingPermissions = await tx
            .select()
            .from(modulePermissions)
            .where(eq(modulePermissions.userId, pendingUser.id));
          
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
          
          for (const pu of pendingUsers) {
            await tx.delete(modulePermissions).where(eq(modulePermissions.userId, pu.id));
            await tx.delete(userRoles).where(eq(userRoles.userId, pu.id));
            await tx.delete(users).where(eq(users.id, pu.id));
          }
        }
      }
      
      return user;
    });
  }
}

export const authStorage = new AuthStorage();
