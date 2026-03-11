import type { ReactNode } from "react";
import { Link, useRoute } from "wouter";
import { Card, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useQuery } from "@tanstack/react-query";
import { AppHeader } from "@/components/app-header";
import { 
  ArrowLeft,
  ArrowRight,
  Banknote,
  BanknoteArrowUp,
  BarChart3,
  LayoutList,
  DollarSign,
  ShoppingCart,
  Receipt,
  Package,
  Megaphone,
  Users,
  Monitor,
  PieChart,
  LayoutDashboard,
  Wrench,
  Keyboard,
  TrendingUp,
  Van,
  FileUser,
  UserRound,
  Target
} from "lucide-react";
import ventasEstadisticaPreview from "@assets/image_1770740897884.png";
import ventasSetupPreview from "@assets/image_1772843900938.png";
import capitalHumanoVacantesPreview from "@assets/image_1771257396004.png";
import comprasGastosPreview from "@assets/image_1771963436285.png";
import monitoreoReactivoPreview from "@assets/image_1772840754575.png";
import altasBajasPreview from "@assets/image_1773099019166.png";

function formatLastVisited(isoTimestamp: string): string | null {
  const visited = new Date(isoTimestamp).getTime();
  if (!isFinite(visited)) return null;
  const now = Date.now();
  const diffMs = now - visited;
  if (diffMs < 0) return "Visitado hace un momento";
  const diffHours = diffMs / (1000 * 60 * 60);
  const diffDays = diffMs / (1000 * 60 * 60 * 24);

  if (diffHours < 1) return "Visitado hace un momento";
  if (diffHours < 24) {
    const h = Math.floor(diffHours);
    return `Visitado hace ${h} hora${h === 1 ? "" : "s"}`;
  }
  if (diffDays <= 7) {
    const d = Math.floor(diffDays);
    return `Visitado hace ${d} día${d === 1 ? "" : "s"}`;
  }
  const date = new Date(isoTimestamp);
  const day = date.getDate();
  const month = date.toLocaleDateString("es-MX", { month: "short" });
  return `Visitado el ${day} ${month}`;
}

interface Dashboard {
  id: string;
  moduleId: string;
  name: string;
  description: string | null;
  icon: string | null;
  order: string | null;
  embedUrl: string | null;
}

const dashboardPreviewImages: Record<string, string> = {
  "revenue": ventasEstadisticaPreview,
  "ventas-setup": ventasSetupPreview,
  "vacantes-headcount": capitalHumanoVacantesPreview,
  "compras-gastos": comprasGastosPreview,
  "monitoreo-reactivo": monitoreoReactivoPreview,
  "altas-bajas": altasBajasPreview,
};

const moduleInfo: Record<string, { title: string; icon: ReactNode; accentColor: string }> = {
  ventas: {
    title: "Ventas",
    icon: <BarChart3 className="h-6 w-6 text-white" />,
    accentColor: "bg-primary"
  },
  operaciones: {
    title: "Operaciones",
    icon: <Wrench className="h-6 w-6 text-white" />,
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
    title: "Monitoreo",
    icon: <Monitor className="h-6 w-6 text-white" />,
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
    icon: <Keyboard className="h-6 w-6 text-white" />,
    accentColor: "bg-secondary"
  },
  bi: {
    title: "BI",
    icon: <PieChart className="h-6 w-6 text-white" />,
    accentColor: "bg-primary"
  }
};

const dashboardIcons: Record<string, ReactNode> = {
  Banknote: <Banknote className="h-5 w-5 text-white" />,
  BanknoteArrowUp: <BanknoteArrowUp className="h-5 w-5 text-white" />,
  BarChart3: <BarChart3 className="h-5 w-5 text-white" />,
  LayoutList: <LayoutList className="h-5 w-5 text-white" />,
  DollarSign: <DollarSign className="h-5 w-5 text-white" />,
  TrendingUp: <TrendingUp className="h-5 w-5 text-white" />,
  LayoutDashboard: <LayoutDashboard className="h-5 w-5 text-white" />,
  Monitor: <Monitor className="h-5 w-5 text-white" />,
  Van: <Van className="h-5 w-5 text-white" />,
  FileUser: <FileUser className="h-5 w-5 text-white" />,
  UserRound: <UserRound className="h-5 w-5 text-white" />,
  Target: <Target className="h-5 w-5 text-white" />,
};

interface DashboardCardProps {
  dashboard: Dashboard;
  accentColor: string;
  moduleId: string;
  lastVisited?: string | null;
}

function DashboardPreview({ dashboard, accentColor }: { dashboard: Dashboard; accentColor: string }) {
  const previewImage = dashboardPreviewImages[dashboard.id];

  if (previewImage) {
    return (
      <div className="relative w-full h-44 overflow-hidden bg-muted">
        <img
          src={previewImage}
          alt={`Preview de ${dashboard.name}`}
          className="w-full h-full object-cover object-top"
          loading="lazy"
        />
      </div>
    );
  }

  const bgClass = accentColor === "bg-primary" ? "from-[#3274BA]/10 to-[#93bae6]/20" : "from-[#013668]/10 to-[#93bae6]/20";
  const barClass = accentColor === "bg-primary" ? "bg-[#3274BA]" : "bg-[#013668]";
  const barLightClass = "bg-[#93bae6]";
  const previewIcon = dashboard.icon && dashboardIcons[dashboard.icon]
    ? dashboardIcons[dashboard.icon]
    : <LayoutDashboard className="h-5 w-5 text-white" />;

  return (
    <div className={`relative w-full h-44 bg-gradient-to-br ${bgClass} overflow-hidden`}>
      <div className="absolute inset-0 p-4 flex flex-col gap-3">
        <div className="flex items-center gap-2">
          <div className={`h-2 w-2 rounded-full ${barClass} opacity-60`} />
          <div className={`h-1.5 w-16 rounded-full ${barLightClass} opacity-40`} />
          <div className={`h-1.5 w-10 rounded-full ${barLightClass} opacity-30`} />
        </div>
        <div className="flex gap-2 flex-1">
          {[45, 70, 55, 85, 40, 65, 50].map((h, i) => (
            <div key={i} className="flex flex-col justify-end flex-1 items-center">
              <div className={`w-full rounded-sm ${barClass}`} style={{ height: `${h}%`, opacity: 0.3 + (i * 0.05) }} />
            </div>
          ))}
        </div>
        <div className="flex gap-2">
          <div className={`h-1.5 flex-1 rounded-full ${barLightClass} opacity-25`} />
          <div className={`h-1.5 flex-1 rounded-full ${barLightClass} opacity-20`} />
          <div className={`h-1.5 flex-1 rounded-full ${barLightClass} opacity-15`} />
        </div>
      </div>
      <div className="absolute inset-0 flex items-center justify-center">
        <div className={`${accentColor} text-white p-3 rounded-lg opacity-20`}>
          {previewIcon}
        </div>
      </div>
    </div>
  );
}

function DashboardCard({ dashboard, accentColor, moduleId, lastVisited }: DashboardCardProps) {
  const icon = dashboard.icon && dashboardIcons[dashboard.icon] 
    ? dashboardIcons[dashboard.icon] 
    : <LayoutDashboard className="h-5 w-5 text-white" />;

  return (
    <Link href={`/${moduleId}/${dashboard.id}`}>
      <Card 
        className="group cursor-pointer h-full shadow-sm hover:shadow-md border border-transparent hover:border-[#3274BA] transition-all duration-200 overflow-hidden"
        data-testid={`card-dashboard-${dashboard.id}`}
      >
        <DashboardPreview dashboard={dashboard} accentColor={accentColor} />
        <div className="p-4 space-y-2">
          <div className="flex items-center gap-3">
            <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-md ${accentColor}`}>
              {icon}
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between gap-2">
                <CardTitle className="text-base font-semibold tracking-tight truncate">{dashboard.name}</CardTitle>
                <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-200" />
              </div>
            </div>
          </div>
          {lastVisited && formatLastVisited(lastVisited) && (
            <p className="text-xs text-muted-foreground pl-12" data-testid={`text-last-visited-${dashboard.id}`}>
              {formatLastVisited(lastVisited)}
            </p>
          )}
        </div>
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

  const { data: lastVisits } = useQuery<Record<string, string>>({
    queryKey: ["/api/activity/last-visits"],
    queryFn: async () => {
      const res = await fetch("/api/activity/last-visits", { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch last visits");
      return res.json();
    },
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
      <AppHeader showBackButton backHref="/home" />
      
      <main className="flex-1">
        <div className="w-full px-6 lg:px-8 py-8 lg:py-12">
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
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 lg:gap-5">
              {[...Array(3)].map((_, i) => (
                <Card key={i} className="overflow-hidden">
                  <Skeleton className="h-40 w-full rounded-none" />
                  <div className="p-4 space-y-2">
                    <div className="flex items-center gap-3">
                      <Skeleton className="h-9 w-9 rounded-md" />
                      <Skeleton className="h-5 w-32" />
                    </div>
                    <Skeleton className="h-4 w-full ml-12" />
                  </div>
                </Card>
              ))}
            </div>
          ) : dashboards && dashboards.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 lg:gap-5">
              {dashboards.map((dashboard) => (
                <DashboardCard
                  key={dashboard.id}
                  dashboard={dashboard}
                  accentColor={module.accentColor}
                  moduleId={moduleId}
                  lastVisited={lastVisits?.[dashboard.id] || null}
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
        <div className="w-full px-6 lg:px-8 py-3">
          <p className="text-xs text-muted-foreground text-center" data-testid="text-footer">
            © 2026 Numaris. Todos los derechos reservados.
          </p>
        </div>
      </footer>
    </div>
  );
}
