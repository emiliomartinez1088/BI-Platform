import type { ReactNode } from "react";
import { Link } from "wouter";
import { Card, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/hooks/use-auth";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { 
  TrendingUp, 
  Settings, 
  ShoppingCart, 
  Receipt, 
  Package,
  ArrowRight,
  DollarSign,
  BarChart3,
  Megaphone,
  Users,
  Monitor,
  PieChart,
  LogOut,
  ShieldCheck
} from "lucide-react";
import logoNumaris from "@assets/logo-numaris_1769724061569.png";

interface ModuleCardProps {
  title: string;
  description: string;
  icon: ReactNode;
  href: string;
  accentColor: string;
}

function ModuleCard({ title, description, icon, href, accentColor }: ModuleCardProps) {
  return (
    <Link href={href} data-testid={`card-module-${title.toLowerCase().replace(/\s+/g, '-')}`}>
      <Card className="group cursor-pointer h-full shadow-sm hover:shadow-md border border-transparent hover:border-[#3274BA] transition-all duration-200">
        <CardHeader className="p-6 space-y-4">
          <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-md ${accentColor}`}>
            {icon}
          </div>
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <CardTitle className="text-base font-semibold tracking-tight">{title}</CardTitle>
              <ArrowRight className="h-4 w-4 text-muted-foreground opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-200" />
            </div>
            <CardDescription className="text-sm leading-relaxed">
              {description}
            </CardDescription>
          </div>
        </CardHeader>
      </Card>
    </Link>
  );
}

const allModules = [
  {
    id: "ventas",
    title: "Ventas",
    description: "Clientes, facturación y estadística de ventas",
    icon: <TrendingUp className="h-5 w-5 text-white" />,
    href: "/ventas",
    accentColor: "bg-primary"
  },
  {
    id: "operaciones",
    title: "Operaciones",
    description: "Control de procesos operativos y productividad",
    icon: <Settings className="h-5 w-5 text-white" />,
    href: "/operaciones",
    accentColor: "bg-secondary"
  },
  {
    id: "compras",
    title: "Compras",
    description: "Gestión de proveedores y órdenes de compra",
    icon: <ShoppingCart className="h-5 w-5 text-white" />,
    href: "/compras",
    accentColor: "bg-primary"
  },
  {
    id: "cobranza",
    title: "Cobranza",
    description: "Seguimiento de pagos y cuentas por cobrar",
    icon: <Receipt className="h-5 w-5 text-white" />,
    href: "/cobranza",
    accentColor: "bg-secondary"
  },
  {
    id: "almacen",
    title: "Almacén",
    description: "Inventario y control de existencias",
    icon: <Package className="h-5 w-5 text-white" />,
    href: "/almacen",
    accentColor: "bg-primary"
  },
  {
    id: "finanzas",
    title: "Finanzas",
    description: "Análisis financiero y control presupuestal",
    icon: <DollarSign className="h-5 w-5 text-white" />,
    href: "/finanzas",
    accentColor: "bg-secondary"
  },
  {
    id: "cmi",
    title: "CMI",
    description: "Cuadro de Mando Integral y métricas estratégicas",
    icon: <BarChart3 className="h-5 w-5 text-white" />,
    href: "/cmi",
    accentColor: "bg-primary"
  },
  {
    id: "marketing",
    title: "Marketing",
    description: "Campañas, análisis de mercado y ROI publicitario",
    icon: <Megaphone className="h-5 w-5 text-white" />,
    href: "/marketing",
    accentColor: "bg-secondary"
  },
  {
    id: "capital-humano",
    title: "Capital Humano",
    description: "Gestión de personal, nómina y desarrollo organizacional",
    icon: <Users className="h-5 w-5 text-white" />,
    href: "/capital-humano",
    accentColor: "bg-primary"
  },
  {
    id: "sistemas",
    title: "Sistemas",
    description: "Infraestructura tecnológica y soporte técnico",
    icon: <Monitor className="h-5 w-5 text-white" />,
    href: "/sistemas",
    accentColor: "bg-secondary"
  },
  {
    id: "bi",
    title: "BI",
    description: "Reportes avanzados y análisis de datos empresariales",
    icon: <PieChart className="h-5 w-5 text-white" />,
    href: "/bi",
    accentColor: "bg-primary"
  }
];

interface UserPermissions {
  role: string;
  isAdmin: boolean;
  adminExists: boolean;
  modules: string[];
}

export default function Home() {
  const { user, isLoading: authLoading } = useAuth();
  const { toast } = useToast();

  const { data: permissions, isLoading: permissionsLoading } = useQuery<UserPermissions>({
    queryKey: ["/api/user/permissions"],
    enabled: !!user,
  });

  const setupAdminMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/admin/setup-first-admin");
      return res.json();
    },
    onSuccess: () => {
      toast({
        title: "Configuración completada",
        description: "Ahora eres administrador con acceso a todos los módulos.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/user/permissions"] });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const isLoading = authLoading || permissionsLoading;

  const visibleModules = permissions?.isAdmin 
    ? allModules 
    : allModules.filter(m => permissions?.modules.includes(m.id));

  const getUserInitials = () => {
    if (!user) return "";
    const first = user.firstName?.[0] || "";
    const last = user.lastName?.[0] || "";
    return (first + last).toUpperCase() || user.email?.[0]?.toUpperCase() || "U";
  };

  const getUserName = () => {
    if (!user) return "";
    if (user.firstName || user.lastName) {
      return `${user.firstName || ""} ${user.lastName || ""}`.trim();
    }
    return user.email || "Usuario";
  };

  const showSetupAdmin = permissions && !permissions.isAdmin && !permissions.adminExists && permissions.modules.length === 0;

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <header className="sticky top-0 z-50 border-b bg-white dark:bg-card">
        <div className="max-w-6xl mx-auto px-6 lg:px-8">
          <div className="flex h-16 items-center justify-between gap-4">
            <div className="flex items-center">
              <img 
                src={logoNumaris} 
                alt="Numaris" 
                className="h-8 w-auto"
                data-testid="img-logo"
              />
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
                      {permissions?.role === "admin" ? "Administrador" : "Usuario"}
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
      <main className="flex-1">
        <div className="max-w-6xl mx-auto px-6 lg:px-8 py-8 lg:py-12">
          <div className="max-w-2xl mb-8 lg:mb-10">
            <h1 
              className="sm:text-4xl lg:text-5xl font-semibold tracking-tight text-foreground mb-4 lg:mb-6 text-[40px]" 
              data-testid="text-page-heading"
            >Business Intelligence</h1>
            <p 
              className="lg:text-xl text-muted-foreground text-[16px]" 
              data-testid="text-page-description"
            >Selecciona un módulo para acceder a la información y análisis de cada área de la empresa.</p>
          </div>

          {isLoading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 lg:gap-5">
              {[...Array(6)].map((_, i) => (
                <Card key={i} className="h-40">
                  <CardHeader className="p-6 space-y-4">
                    <Skeleton className="h-11 w-11 rounded-md" />
                    <div className="space-y-2">
                      <Skeleton className="h-5 w-24" />
                      <Skeleton className="h-4 w-full" />
                    </div>
                  </CardHeader>
                </Card>
              ))}
            </div>
          ) : showSetupAdmin ? (
            <Card className="max-w-md mx-auto">
              <CardHeader className="text-center space-y-4">
                <div className="mx-auto h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center">
                  <ShieldCheck className="h-6 w-6 text-primary" />
                </div>
                <CardTitle>Configuración Inicial</CardTitle>
                <CardDescription>
                  Eres el primer usuario. Haz clic para configurarte como administrador y obtener acceso a todos los módulos.
                </CardDescription>
                <Button 
                  onClick={() => setupAdminMutation.mutate()}
                  disabled={setupAdminMutation.isPending}
                  data-testid="button-setup-admin"
                >
                  {setupAdminMutation.isPending ? "Configurando..." : "Configurar como Administrador"}
                </Button>
              </CardHeader>
            </Card>
          ) : visibleModules.length === 0 ? (
            <Card className="max-w-md mx-auto">
              <CardHeader className="text-center space-y-4">
                <CardTitle>Sin acceso a módulos</CardTitle>
                <CardDescription>
                  No tienes permisos asignados para ningún módulo. Contacta a un administrador para obtener acceso.
                </CardDescription>
              </CardHeader>
            </Card>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 lg:gap-5">
              {visibleModules.map((module) => (
                <ModuleCard
                  key={module.id}
                  title={module.title}
                  description={module.description}
                  icon={module.icon}
                  href={module.href}
                  accentColor={module.accentColor}
                />
              ))}
            </div>
          )}
        </div>
      </main>
      <footer className="border-t bg-white dark:bg-card">
        <div className="max-w-6xl mx-auto px-6 lg:px-8 py-3">
          <p className="text-xs text-muted-foreground text-center" data-testid="text-footer">© 2026 Numaris. Todos los derechos reservados.</p>
        </div>
      </footer>
    </div>
  );
}
