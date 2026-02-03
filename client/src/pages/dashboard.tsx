import { useState } from "react";
import { Link, useRoute } from "wouter";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, LayoutDashboard, DollarSign, Package, Calendar } from "lucide-react";
import logoNumaris from "@assets/logo-numaris_1769724061569.png";

interface Dashboard {
  id: string;
  moduleId: string;
  name: string;
  description: string | null;
  icon: string | null;
  order: string | null;
}

interface RevenueTotals {
  montoTotal: number;
  setupTotal: number;
}

function formatCurrency(value: number): string {
  return new Intl.NumberFormat('es-MX', {
    style: 'currency',
    currency: 'MXN',
    minimumFractionDigits: 2,
  }).format(value);
}

function formatNumber(value: number): string {
  return new Intl.NumberFormat('es-MX').format(value);
}

type PeriodType = "all" | "this_month" | "last_month" | "this_year" | "last_year" | "jan_2025" | "feb_2025";

function getDateRange(period: PeriodType): { startDate?: string; endDate?: string } {
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth();

  switch (period) {
    case "this_month": {
      const start = new Date(year, month, 1);
      const end = new Date(year, month + 1, 0);
      return {
        startDate: start.toISOString().split('T')[0],
        endDate: end.toISOString().split('T')[0],
      };
    }
    case "last_month": {
      const start = new Date(year, month - 1, 1);
      const end = new Date(year, month, 0);
      return {
        startDate: start.toISOString().split('T')[0],
        endDate: end.toISOString().split('T')[0],
      };
    }
    case "this_year": {
      const start = new Date(year, 0, 1);
      const end = new Date(year, 11, 31);
      return {
        startDate: start.toISOString().split('T')[0],
        endDate: end.toISOString().split('T')[0],
      };
    }
    case "last_year": {
      const start = new Date(year - 1, 0, 1);
      const end = new Date(year - 1, 11, 31);
      return {
        startDate: start.toISOString().split('T')[0],
        endDate: end.toISOString().split('T')[0],
      };
    }
    case "jan_2025": {
      return {
        startDate: "2025-01-01",
        endDate: "2025-01-31",
      };
    }
    case "feb_2025": {
      return {
        startDate: "2025-02-01",
        endDate: "2025-02-28",
      };
    }
    default:
      return {};
  }
}

const periodLabels: Record<PeriodType, string> = {
  all: "Todo el tiempo",
  this_month: "Este mes",
  last_month: "Mes pasado",
  this_year: "Este año",
  last_year: "Año pasado",
  jan_2025: "Enero 2025",
  feb_2025: "Febrero 2025",
};

function RevenueSetupDashboard() {
  const [period, setPeriod] = useState<PeriodType>("all");
  const dateRange = getDateRange(period);

  const queryParams = new URLSearchParams();
  if (dateRange.startDate) queryParams.set("startDate", dateRange.startDate);
  if (dateRange.endDate) queryParams.set("endDate", dateRange.endDate);
  const queryString = queryParams.toString();

  const { data: totals, isLoading } = useQuery<RevenueTotals>({
    queryKey: ["/api/revenue/totals", period],
    queryFn: async () => {
      const url = queryString ? `/api/revenue/totals?${queryString}` : "/api/revenue/totals";
      const res = await fetch(url, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch revenue totals");
      return res.json();
    },
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Calendar className="h-5 w-5 text-muted-foreground" />
        <Select value={period} onValueChange={(value) => setPeriod(value as PeriodType)}>
          <SelectTrigger className="w-48" data-testid="select-period">
            <SelectValue placeholder="Selecciona periodo" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all" data-testid="option-all">Todo el tiempo</SelectItem>
            <SelectItem value="jan_2025" data-testid="option-jan-2025">Enero 2025</SelectItem>
            <SelectItem value="feb_2025" data-testid="option-feb-2025">Febrero 2025</SelectItem>
            <SelectItem value="this_month" data-testid="option-this-month">Este mes</SelectItem>
            <SelectItem value="last_month" data-testid="option-last-month">Mes pasado</SelectItem>
            <SelectItem value="this_year" data-testid="option-this-year">Este año</SelectItem>
            <SelectItem value="last_year" data-testid="option-last-year">Año pasado</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Card>
            <CardContent className="p-6">
              <Skeleton className="h-4 w-24 mb-2" />
              <Skeleton className="h-10 w-48" />
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-6">
              <Skeleton className="h-4 w-24 mb-2" />
              <Skeleton className="h-10 w-48" />
            </CardContent>
          </Card>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Card data-testid="card-monto-total">
            <CardContent className="p-6">
              <div className="flex items-center gap-4">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-primary">
                  <DollarSign className="h-6 w-6 text-white" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground font-medium" data-testid="label-monto-total">Monto Total</p>
                  <p className="text-2xl lg:text-3xl font-semibold tracking-tight text-foreground" data-testid="text-monto-total">
                    {formatCurrency(totals?.montoTotal || 0)}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card data-testid="card-setup-total">
            <CardContent className="p-6">
              <div className="flex items-center gap-4">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-secondary">
                  <Package className="h-6 w-6 text-white" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground font-medium" data-testid="label-setup-total">Setup Total</p>
                  <p className="text-2xl lg:text-3xl font-semibold tracking-tight text-foreground" data-testid="text-setup-total">
                    {formatNumber(totals?.setupTotal || 0)}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}

export default function DashboardPage() {
  const [, params] = useRoute("/:moduleId/:dashboardId");
  const moduleId = params?.moduleId || "";
  const dashboardId = params?.dashboardId || "";

  const { data: dashboard, isLoading } = useQuery<Dashboard>({
    queryKey: [`/api/dashboards/${dashboardId}`],
    enabled: !!dashboardId,
  });

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex flex-col">
        <header className="sticky top-0 z-50 border-b bg-white dark:bg-card">
          <div className="max-w-6xl mx-auto px-6 lg:px-8">
            <div className="flex h-16 items-center gap-4">
              <Skeleton className="h-9 w-9" />
              <Skeleton className="h-8 w-24" />
            </div>
          </div>
        </header>
        <main className="flex-1 p-8">
          <Skeleton className="h-10 w-64 mb-4" />
          <Skeleton className="h-6 w-96" />
        </main>
      </div>
    );
  }

  if (!dashboard) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Card className="max-w-md">
          <CardHeader className="text-center space-y-4">
            <CardTitle>Dashboard no encontrado</CardTitle>
            <CardDescription>
              El dashboard que buscas no existe o no tienes acceso.
            </CardDescription>
            <Link href={`/${moduleId}`}>
              <Button data-testid="button-back-module">
                <ArrowLeft className="h-4 w-4 mr-2" />
                Volver al módulo
              </Button>
            </Link>
          </CardHeader>
        </Card>
      </div>
    );
  }

  const renderDashboardContent = () => {
    if (dashboardId === "ventas-setup") {
      return <RevenueSetupDashboard />;
    }

    return (
      <Card>
        <CardContent className="p-8">
          <div className="text-center py-12 text-muted-foreground">
            <LayoutDashboard className="h-16 w-16 mx-auto mb-4 opacity-50" />
            <p className="text-lg font-medium mb-2">Dashboard en desarrollo</p>
            <p className="text-sm">El contenido de este dashboard estará disponible pronto.</p>
          </div>
        </CardContent>
      </Card>
    );
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <header className="sticky top-0 z-50 border-b bg-white dark:bg-card">
        <div className="max-w-6xl mx-auto px-6 lg:px-8">
          <div className="flex h-16 items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <Link href={`/${moduleId}`}>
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
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-lg bg-primary">
              <LayoutDashboard className="h-6 w-6 text-white" />
            </div>
            <div>
              <h1 
                className="text-3xl lg:text-4xl font-semibold tracking-tight text-foreground" 
                data-testid="text-dashboard-title"
              >
                {dashboard.name}
              </h1>
              {dashboard.description && (
                <p className="text-muted-foreground" data-testid="text-dashboard-description">
                  {dashboard.description}
                </p>
              )}
            </div>
          </div>

          {renderDashboardContent()}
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
