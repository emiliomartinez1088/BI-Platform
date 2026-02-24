import { Link } from "wouter";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/hooks/use-auth";
import { useQuery } from "@tanstack/react-query";
import { LogOut, ShieldCheck, ArrowLeft, Home } from "lucide-react";
import logoNumaris from "@assets/logo-numaris_1769724061569.png";

interface AppHeaderProps {
  showBackButton?: boolean;
  backHref?: string;
  showHomeButton?: boolean;
}

interface UserPermissions {
  role: string;
  modules: string[];
  isAdmin: boolean;
}

export function AppHeader({ showBackButton = false, backHref = "/", showHomeButton = false }: AppHeaderProps) {
  const { user, isLoading: authLoading } = useAuth();

  const { data: permissions, isLoading: permissionsLoading } = useQuery<UserPermissions>({
    queryKey: ["/api/user/permissions"],
    enabled: !!user,
  });

  const isLoading = authLoading || permissionsLoading;

  const getUserName = () => {
    if (user?.firstName && user?.lastName) {
      return `${user.firstName} ${user.lastName}`;
    }
    return user?.email || "Usuario";
  };

  const getUserInitials = () => {
    if (user?.firstName && user?.lastName) {
      return `${user.firstName[0]}${user.lastName[0]}`.toUpperCase();
    }
    if (user?.email) {
      return user.email[0].toUpperCase();
    }
    return "U";
  };

  return (
    <header className="sticky top-0 z-50 border-b bg-white dark:bg-card">
      <div className="w-full px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            {showBackButton && backHref && (
              <Link href={backHref}>
                <Button variant="ghost" size="icon" data-testid="button-back">
                  <ArrowLeft className="h-5 w-5" />
                </Button>
              </Link>
            )}
            {showHomeButton && (
              <Link href="/">
                <Button variant="ghost" size="icon" data-testid="button-home">
                  <Home className="h-5 w-5" />
                </Button>
              </Link>
            )}
            <Link href="/">
              <img 
                src={logoNumaris} 
                alt="Numaris" 
                className="h-8 w-auto cursor-pointer"
                data-testid="img-logo"
              />
            </Link>
          </div>
          <div className="flex items-center gap-4" data-testid="user-info">
            {isLoading ? (
              <div className="flex items-center gap-3">
                <Skeleton className="h-9 w-9 rounded-full" />
              </div>
            ) : (
              <>
                {permissions?.isAdmin && (
                  <Link href="/admin">
                    <Button variant="outline" size="sm" data-testid="button-admin">
                      <ShieldCheck className="h-4 w-4 mr-2" />
                      Admin
                    </Button>
                  </Link>
                )}
                <div className="text-right hidden sm:block font-sans">
                  <p className="text-sm font-medium text-[#1d1d1d]" data-testid="text-user-name">
                    {getUserName()}
                  </p>
                  <p className="text-xs text-muted-foreground" data-testid="text-user-role">
                    {permissions?.role === "admin" ? "Administrador" : permissions?.role === "direccion" ? "Dirección" : "Colaborador"}
                  </p>
                </div>
                <Avatar className="h-9 w-9" data-testid="avatar-user">
                  <AvatarImage src={user?.profileImageUrl || ""} alt={getUserName()} />
                  <AvatarFallback className="bg-[#013668] text-white text-sm">
                    {getUserInitials()}
                  </AvatarFallback>
                </Avatar>
                <a href="/api/logout">
                  <Button variant="ghost" size="icon" data-testid="button-logout">
                    <LogOut className="h-4 w-4" />
                  </Button>
                </a>
              </>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
