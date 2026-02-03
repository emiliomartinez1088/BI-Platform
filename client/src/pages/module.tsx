import type { ReactNode } from "react";
import { Link, useRoute } from "wouter";
import { Card, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useQuery } from "@tanstack/react-query";
import { 
  ArrowLeft,
  ArrowRight,
  BarChart3,
  DollarSign,
  TrendingUp,
  Settings,
  ShoppingCart,
  Receipt,
  Package,
  Megaphone,
  Users,
  Monitor,
  PieChart,
  LayoutDashboard
} from "lucide-react";
import logoNumaris from "@assets/logo-numaris_1769724061569.png";

interface Dashboard {
  id: string;
  moduleId: string;
  name: string;
  description: string | null;
  icon: string | null;
  order: string | null;
}

const moduleInfo: Record<string, { title: string; icon: ReactNode; accentColor: string }> = {
  ventas: {
    title: "Ventas",
    icon: <TrendingUp className="h-6 w-6 text-white" />,
    accentColor: "bg-primary"
  },
  operaciones: {
    title: "Operaciones",
    icon: <Settings className="h-6 w-6 text-white" />,
    accentColor: "bg-secondary"
  },
  compras: {
    title: "Compras",
    icon: <ShoppingCart className="h-6 w-6 text-white" />,
    accentColor: "bg-primary"
  },
  cobranza: {
    title: "Cobranza",
    icon: <Receipt className="h-6 w-6 text-white" />,
    accentColor: "bg-secondary"
  },
  almacen: {
    title: "Almacén",
    icon: <Package className="h-6 w-6 text-white" />,
    accentColor: "bg-primary"
  },
  finanzas: {
    title: "Finanzas",
    icon: <DollarSign className="h-6 w-6 text-white" />,
    accentColor: "bg-secondary"
  },
  cmi: {
    title: "CMI",
    icon: <BarChart3 className="h-6 w-6 text-white" />,
    accentColor: "bg-primary"
  },
  marketing: {
    title: "Marketing",
    icon: <Megaphone className="h-6 w-6 text-white" />,
    accentColor: "bg-secondary"
  },
  "capital-humano": {
    title: "Capital Humano",
    icon: <Users className="h-6 w-6 text-white" />,
    accentColor: "bg-primary"
  },
  sistemas: {
    title: "Sistemas",
    icon: <Monitor className="h-6 w-6 text-white" />,
    accentColor: "bg-secondary"
  },
  bi: {
    title: "BI",
    icon: <PieChart className="h-6 w-6 text-white" />,
    accentColor: "bg-primary"
  }
};

const dashboardIcons: Record<string, ReactNode> = {
  BarChart3: <BarChart3 className="h-5 w-5 text-white" />,
  DollarSign: <DollarSign className="h-5 w-5 text-white" />,
  TrendingUp: <TrendingUp className="h-5 w-5 text-white" />,
  LayoutDashboard: <LayoutDashboard className="h-5 w-5 text-white" />,
};

interface DashboardCardProps {
  dashboard: Dashboard;
  accentColor: string;
  moduleId: string;
}

function DashboardCard({ dashboard, accentColor, moduleId }: DashboardCardProps) {
  const icon = dashboard.icon && dashboardIcons[dashboard.icon] 
    ? dashboardIcons[dashboard.icon] 
    : <LayoutDashboard className="h-5 w-5 text-white" />;

  return (
    <Link href={`/${moduleId}/${dashboard.id}`}>
      <Card 
        className="group cursor-pointer h-full shadow-sm hover:shadow-md border border-transparent hover:border-[#3274BA] transition-all duration-200"
        data-testid={`card-dashboard-${dashboard.id}`}
      >
        <CardHeader className="p-6 space-y-4">
          <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-md ${accentColor}`}>
            {icon}
          </div>
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <CardTitle className="text-base font-semibold tracking-tight">{dashboard.name}</CardTitle>
              <ArrowRight className="h-4 w-4 text-muted-foreground opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-200" />
            </div>
            {dashboard.description && (
              <CardDescription className="text-sm leading-relaxed">
                {dashboard.description}
              </CardDescription>
            )}
          </div>
        </CardHeader>
      </Card>
    </Link>
  );
}

export default function ModulePage() {
  const [, params] = useRoute("/:moduleId");
  const moduleId = params?.moduleId || "";

  const module = moduleInfo[moduleId];

  const { data: dashboards, isLoading } = useQuery<Dashboard[]>({
    queryKey: ["/api/modules", moduleId, "dashboards"],
    queryFn: async () => {
      const res = await fetch(`/api/modules/${moduleId}/dashboards`, {
        credentials: "include",
      });
      if (!res.ok) throw new Error("Failed to fetch dashboards");
      return res.json();
    },
    enabled: !!moduleId,
  });

  if (!module) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Card className="max-w-md">
          <CardHeader className="text-center space-y-4">
            <CardTitle>Módulo no encontrado</CardTitle>
            <CardDescription>
              El módulo que buscas no existe.
            </CardDescription>
            <Link href="/home">
              <Button data-testid="button-back-home">
                <ArrowLeft className="h-4 w-4 mr-2" />
                Volver al inicio
              </Button>
            </Link>
          </CardHeader>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <header className="sticky top-0 z-50 border-b bg-white dark:bg-card">
        <div className="max-w-6xl mx-auto px-6 lg:px-8">
          <div className="flex h-16 items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <Link href="/home">
                <Button variant="ghost" size="icon" data-testid="button-back">
                  <ArrowLeft className="h-5 w-5" />
                </Button>
              </Link>
              <img 
                src={logoNumaris} 
                alt="Numaris" 
                className="h-8 w-auto"
                data-testid="img-logo"
              />
            </div>
          </div>
        </div>
      </header>
      
      <main className="flex-1">
        <div className="max-w-6xl mx-auto px-6 lg:px-8 py-8 lg:py-12">
          <div className="flex items-center gap-4 mb-8 lg:mb-10">
            <div className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-lg ${module.accentColor}`}>
              {module.icon}
            </div>
            <div>
              <h1 
                className="text-3xl lg:text-4xl font-semibold tracking-tight text-foreground" 
                data-testid="text-module-title"
              >
                {module.title}
              </h1>
              <p className="text-muted-foreground" data-testid="text-module-subtitle">
                Selecciona un dashboard para ver la información
              </p>
            </div>
          </div>

          {isLoading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 lg:gap-5">
              {[...Array(3)].map((_, i) => (
                <Card key={i} className="h-40">
                  <CardHeader className="p-6 space-y-4">
                    <Skeleton className="h-11 w-11 rounded-md" />
                    <div className="space-y-2">
                      <Skeleton className="h-5 w-32" />
                      <Skeleton className="h-4 w-full" />
                    </div>
                  </CardHeader>
                </Card>
              ))}
            </div>
          ) : dashboards && dashboards.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 lg:gap-5">
              {dashboards.map((dashboard) => (
                <DashboardCard
                  key={dashboard.id}
                  dashboard={dashboard}
                  accentColor={module.accentColor}
                  moduleId={moduleId}
                />
              ))}
            </div>
          ) : (
            <Card className="max-w-md mx-auto">
              <CardHeader className="text-center space-y-4">
                <CardTitle>Sin dashboards disponibles</CardTitle>
                <CardDescription>
                  No tienes acceso a ningún dashboard en este módulo o aún no se han configurado dashboards.
                </CardDescription>
                <Link href="/home">
                  <Button variant="outline" data-testid="button-back-home-empty">
                    <ArrowLeft className="h-4 w-4 mr-2" />
                    Volver al inicio
                  </Button>
                </Link>
              </CardHeader>
            </Card>
          )}
        </div>
      </main>

      <footer className="border-t bg-white dark:bg-card">
        <div className="max-w-6xl mx-auto px-6 lg:px-8 py-3">
          <p className="text-xs text-muted-foreground text-center" data-testid="text-footer">
            © 2026 Numaris. Todos los derechos reservados.
          </p>
        </div>
      </footer>
    </div>
  );
}
