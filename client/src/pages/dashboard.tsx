import { useState } from "react";
import { Link, useRoute } from "wouter";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useQuery } from "@tanstack/react-query";
import { AppHeader } from "@/components/app-header";
import { ArrowLeft, LayoutDashboard, DollarSign, Package, Calendar, TrendingUp, Target, Building2, Briefcase, HeadphonesIcon, Filter } from "lucide-react";

interface FilterOptions {
  company_name: string[];
  unidad_negocio: string[];
  responsable: string[];
  empresa_numaris: string[];
  sector: string[];
  sub_sector: string[];
  subcategoria: string[];
}

interface Filters {
  company_name: string;
  unidad_negocio: string;
  responsable: string;
  empresa_numaris: string;
  sector: string;
  sub_sector: string;
  subcategoria: string;
}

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
  cuotasMonto: number;
  cuotasSetup: number;
  montoPercent: number;
  setupPercent: number;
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

type PeriodType = "this_month" | "last_month" | "custom";
type DashboardPage = "numaris" | "nuevos-negocios" | "postventa";

const months = [
  { value: 0, label: "Enero" },
  { value: 1, label: "Febrero" },
  { value: 2, label: "Marzo" },
  { value: 3, label: "Abril" },
  { value: 4, label: "Mayo" },
  { value: 5, label: "Junio" },
  { value: 6, label: "Julio" },
  { value: 7, label: "Agosto" },
  { value: 8, label: "Septiembre" },
  { value: 9, label: "Octubre" },
  { value: 10, label: "Noviembre" },
  { value: 11, label: "Diciembre" },
];

const currentYear = new Date().getFullYear();
const years = Array.from({ length: 5 }, (_, i) => currentYear - 2 + i);

function getPeriodOptions(): { id: PeriodType; label: string }[] {
  const now = new Date();
  const thisMonth = months[now.getMonth()].label;
  const lastMonthIndex = now.getMonth() === 0 ? 11 : now.getMonth() - 1;
  const lastMonth = months[lastMonthIndex].label;
  const thisYear = now.getFullYear();
  const lastMonthYear = now.getMonth() === 0 ? thisYear - 1 : thisYear;
  
  return [
    { id: "this_month" as PeriodType, label: `${thisMonth} ${thisYear}` },
    { id: "last_month" as PeriodType, label: `${lastMonth} ${lastMonthYear}` },
  ];
}

const dashboardPages = [
  { id: "numaris" as DashboardPage, name: "Numaris", icon: Building2 },
  { id: "nuevos-negocios" as DashboardPage, name: "Nuevos Negocios", icon: Briefcase },
  { id: "postventa" as DashboardPage, name: "Postventa", icon: HeadphonesIcon },
];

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
    case "custom":
      return {};
    default:
      return {};
  }
}

function getMonthDateRange(startMonth: number, startYear: number, endMonth: number, endYear: number): { startDate: string; endDate: string } {
  const start = new Date(startYear, startMonth, 1);
  const end = new Date(endYear, endMonth + 1, 0);
  return {
    startDate: start.toISOString().split('T')[0],
    endDate: end.toISOString().split('T')[0],
  };
}

function formatMonthRange(startMonth: number, startYear: number, endMonth: number, endYear: number): string {
  const startLabel = months[startMonth]?.label || "";
  const endLabel = months[endMonth]?.label || "";
  if (startYear === endYear && startMonth === endMonth) {
    return `${startLabel} ${startYear}`;
  }
  if (startYear === endYear) {
    return `${startLabel} - ${endLabel} ${startYear}`;
  }
  return `${startLabel} ${startYear} - ${endLabel} ${endYear}`;
}

interface RevenueSetupDashboardProps {
  dashboardName: string;
}

const defaultFilters: Filters = {
  company_name: "",
  unidad_negocio: "",
  responsable: "",
  empresa_numaris: "",
  sector: "",
  sub_sector: "",
  subcategoria: "",
};

function RevenueSetupDashboard({ dashboardName }: RevenueSetupDashboardProps) {
  const now = new Date();
  const [period, setPeriod] = useState<PeriodType>("this_month");
  const [activePage, setActivePage] = useState<DashboardPage>("numaris");
  const [filters, setFilters] = useState<Filters>(defaultFilters);
  const [customStartMonth, setCustomStartMonth] = useState<number>(now.getMonth());
  const [customStartYear, setCustomStartYear] = useState<number>(now.getFullYear());
  const [customEndMonth, setCustomEndMonth] = useState<number>(now.getMonth());
  const [customEndYear, setCustomEndYear] = useState<number>(now.getFullYear());
  const [popoverOpen, setPopoverOpen] = useState(false);
  
  const customRange = getMonthDateRange(customStartMonth, customStartYear, customEndMonth, customEndYear);
  const dateRange = period === "custom" 
    ? customRange
    : getDateRange(period);

  const { data: filterOptions } = useQuery<FilterOptions>({
    queryKey: ["/api/revenue/filter-options"],
    queryFn: async () => {
      const res = await fetch("/api/revenue/filter-options", { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch filter options");
      return res.json();
    },
  });

  const queryParams = new URLSearchParams();
  if (dateRange.startDate) queryParams.set("startDate", dateRange.startDate);
  if (dateRange.endDate) queryParams.set("endDate", dateRange.endDate);
  if (filters.company_name) queryParams.set("company_name", filters.company_name);
  if (filters.unidad_negocio) queryParams.set("unidad_negocio", filters.unidad_negocio);
  if (filters.responsable) queryParams.set("responsable", filters.responsable);
  if (filters.empresa_numaris) queryParams.set("empresa_numaris", filters.empresa_numaris);
  if (filters.sector) queryParams.set("sector", filters.sector);
  if (filters.sub_sector) queryParams.set("sub_sector", filters.sub_sector);
  if (filters.subcategoria) queryParams.set("subcategoria", filters.subcategoria);
  const queryString = queryParams.toString();

  const { data: totals, isLoading } = useQuery<RevenueTotals>({
    queryKey: ["/api/revenue/totals", period, filters, customStartMonth, customStartYear, customEndMonth, customEndYear],
    queryFn: async () => {
      const url = queryString ? `/api/revenue/totals?${queryString}` : "/api/revenue/totals";
      const res = await fetch(url, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch revenue totals");
      return res.json();
    },
  });

  const handleFilterChange = (key: keyof Filters, value: string) => {
    setFilters(prev => ({ ...prev, [key]: value === "all" ? "" : value }));
  };

  const renderPageContent = () => {
    switch (activePage) {
      case "numaris":
        return (
          <div className="space-y-6">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
              <h1 
                className="text-3xl lg:text-4xl font-semibold tracking-tight text-[#013668]" 
                data-testid="text-dashboard-title"
              >
                Revenue Setup - Numaris
              </h1>
              
              <div className="flex items-center gap-2">
                {getPeriodOptions().map((opt) => (
                  <Button
                    key={opt.id}
                    variant={period === opt.id ? "default" : "outline"}
                    size="sm"
                    onClick={() => setPeriod(opt.id)}
                    data-testid={`period-${opt.id}`}
                  >
                    {opt.label}
                  </Button>
                ))}
                
                <Popover open={popoverOpen} onOpenChange={setPopoverOpen}>
                  <PopoverTrigger asChild>
                    <Button
                      variant={period === "custom" ? "default" : "outline"}
                      size="sm"
                      className="gap-1.5"
                      data-testid="period-custom"
                    >
                      <Calendar className="h-3.5 w-3.5" />
                      {period === "custom" 
                        ? formatMonthRange(customStartMonth, customStartYear, customEndMonth, customEndYear)
                        : "Personalizado"
                      }
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-4" align="end">
                    <div className="space-y-4">
                      <div className="space-y-2">
                        <span className="text-sm font-medium">Desde</span>
                        <div className="flex gap-2">
                          <Select value={customStartMonth.toString()} onValueChange={(v) => setCustomStartMonth(parseInt(v))}>
                            <SelectTrigger className="w-32" data-testid="select-start-month">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              {months.map((m) => (
                                <SelectItem key={m.value} value={m.value.toString()}>{m.label}</SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          <Select value={customStartYear.toString()} onValueChange={(v) => setCustomStartYear(parseInt(v))}>
                            <SelectTrigger className="w-24" data-testid="select-start-year">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              {years.map((y) => (
                                <SelectItem key={y} value={y.toString()}>{y}</SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                      </div>
                      <div className="space-y-2">
                        <span className="text-sm font-medium">Hasta</span>
                        <div className="flex gap-2">
                          <Select value={customEndMonth.toString()} onValueChange={(v) => setCustomEndMonth(parseInt(v))}>
                            <SelectTrigger className="w-32" data-testid="select-end-month">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              {months.map((m) => (
                                <SelectItem key={m.value} value={m.value.toString()}>{m.label}</SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          <Select value={customEndYear.toString()} onValueChange={(v) => setCustomEndYear(parseInt(v))}>
                            <SelectTrigger className="w-24" data-testid="select-end-year">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              {years.map((y) => (
                                <SelectItem key={y} value={y.toString()}>{y}</SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                      </div>
                      <Button 
                        className="w-full" 
                        size="sm"
                        onClick={() => {
                          setPeriod("custom");
                          setPopoverOpen(false);
                        }}
                        data-testid="button-apply-custom"
                      >
                        Aplicar
                      </Button>
                    </div>
                  </PopoverContent>
                </Popover>
              </div>
            </div>

            <Card>
              <CardContent className="p-4">
                <div className="flex items-center gap-2 mb-4">
                  <Filter className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm font-medium text-muted-foreground">Filtros</span>
                </div>
                <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-3">
                  <Select value={filters.company_name || "all"} onValueChange={(v) => handleFilterChange("company_name", v)}>
                    <SelectTrigger data-testid="filter-company-name">
                      <SelectValue placeholder="Empresa" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Todas las empresas</SelectItem>
                      {filterOptions?.company_name?.map((opt) => (
                        <SelectItem key={opt} value={opt}>{opt}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>

                  <Select value={filters.unidad_negocio || "all"} onValueChange={(v) => handleFilterChange("unidad_negocio", v)}>
                    <SelectTrigger data-testid="filter-unidad-negocio">
                      <SelectValue placeholder="Unidad Negocio" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Todas las unidades</SelectItem>
                      {filterOptions?.unidad_negocio?.map((opt) => (
                        <SelectItem key={opt} value={opt}>{opt}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>

                  <Select value={filters.responsable || "all"} onValueChange={(v) => handleFilterChange("responsable", v)}>
                    <SelectTrigger data-testid="filter-responsable">
                      <SelectValue placeholder="Responsable" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Todos los responsables</SelectItem>
                      {filterOptions?.responsable?.map((opt) => (
                        <SelectItem key={opt} value={opt}>{opt}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>

                  <Select value={filters.empresa_numaris || "all"} onValueChange={(v) => handleFilterChange("empresa_numaris", v)}>
                    <SelectTrigger data-testid="filter-empresa-numaris">
                      <SelectValue placeholder="Empresa Numaris" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Todas</SelectItem>
                      {filterOptions?.empresa_numaris?.map((opt) => (
                        <SelectItem key={opt} value={opt}>{opt}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>

                  <Select value={filters.sector || "all"} onValueChange={(v) => handleFilterChange("sector", v)}>
                    <SelectTrigger data-testid="filter-sector">
                      <SelectValue placeholder="Sector" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Todos los sectores</SelectItem>
                      {filterOptions?.sector?.map((opt) => (
                        <SelectItem key={opt} value={opt}>{opt}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>

                  <Select value={filters.sub_sector || "all"} onValueChange={(v) => handleFilterChange("sub_sector", v)}>
                    <SelectTrigger data-testid="filter-sub-sector">
                      <SelectValue placeholder="Sub-sector" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Todos</SelectItem>
                      {filterOptions?.sub_sector?.map((opt) => (
                        <SelectItem key={opt} value={opt}>{opt}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>

                  <Select value={filters.subcategoria || "all"} onValueChange={(v) => handleFilterChange("subcategoria", v)}>
                    <SelectTrigger data-testid="filter-subcategoria">
                      <SelectValue placeholder="Subcategoría" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Todas</SelectItem>
                      {filterOptions?.subcategoria?.map((opt) => (
                        <SelectItem key={opt} value={opt}>{opt}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </CardContent>
            </Card>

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
              <div className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <Card data-testid="card-monto-total">
                    <CardContent className="p-6">
                      <div className="flex items-center gap-4">
                        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-primary">
                          <DollarSign className="h-6 w-6 text-white" />
                        </div>
                        <div className="flex-1">
                          <p className="text-sm text-muted-foreground font-medium" data-testid="label-monto-total">Monto Total</p>
                          <p className="text-2xl lg:text-3xl font-semibold tracking-tight text-foreground" data-testid="text-monto-total">
                            {formatCurrency(totals?.montoTotal || 0)}
                          </p>
                          <div className="flex items-center gap-2 mt-2">
                            <div className="flex items-center gap-1 text-sm">
                              <Target className="h-4 w-4 text-muted-foreground" />
                              <span className="text-muted-foreground">Meta:</span>
                              <span className="font-medium">{formatCurrency(totals?.cuotasMonto || 0)}</span>
                            </div>
                          </div>
                        </div>
                        <div className="text-right">
                          <div className={`flex items-center gap-1 text-lg font-semibold ${(totals?.montoPercent || 0) >= 100 ? 'text-green-600' : (totals?.montoPercent || 0) >= 75 ? 'text-yellow-600' : 'text-red-500'}`}>
                            <TrendingUp className="h-5 w-5" />
                            <span data-testid="text-monto-percent">{totals?.montoPercent || 0}%</span>
                          </div>
                          <p className="text-xs text-muted-foreground">Avance</p>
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
                        <div className="flex-1">
                          <p className="text-sm text-muted-foreground font-medium" data-testid="label-setup-total">Setup Total</p>
                          <p className="text-2xl lg:text-3xl font-semibold tracking-tight text-foreground" data-testid="text-setup-total">
                            {formatNumber(totals?.setupTotal || 0)}
                          </p>
                          <div className="flex items-center gap-2 mt-2">
                            <div className="flex items-center gap-1 text-sm">
                              <Target className="h-4 w-4 text-muted-foreground" />
                              <span className="text-muted-foreground">Meta:</span>
                              <span className="font-medium">{formatNumber(totals?.cuotasSetup || 0)}</span>
                            </div>
                          </div>
                        </div>
                        <div className="text-right">
                          <div className={`flex items-center gap-1 text-lg font-semibold ${(totals?.setupPercent || 0) >= 100 ? 'text-green-600' : (totals?.setupPercent || 0) >= 75 ? 'text-yellow-600' : 'text-red-500'}`}>
                            <TrendingUp className="h-5 w-5" />
                            <span data-testid="text-setup-percent">{totals?.setupPercent || 0}%</span>
                          </div>
                          <p className="text-xs text-muted-foreground">Avance</p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </div>
              </div>
            )}
          </div>
        );
      case "nuevos-negocios":
        return (
          <div className="text-center py-12 text-muted-foreground">
            <Briefcase className="h-16 w-16 mx-auto mb-4 opacity-50" />
            <p className="text-lg font-medium mb-2">Nuevos Negocios</p>
            <p className="text-sm">El contenido de esta página estará disponible pronto.</p>
          </div>
        );
      case "postventa":
        return (
          <div className="text-center py-12 text-muted-foreground">
            <HeadphonesIcon className="h-16 w-16 mx-auto mb-4 opacity-50" />
            <p className="text-lg font-medium mb-2">Postventa</p>
            <p className="text-sm">El contenido de esta página estará disponible pronto.</p>
          </div>
        );
      default:
        return null;
    }
  };

  return (
    <div className="flex flex-col md:flex-row flex-1 min-h-0">
      <aside className="w-56 shrink-0 border-r bg-white dark:bg-card hidden md:block">
        <nav className="p-4 space-y-1">
          {dashboardPages.map((page) => {
            const Icon = page.icon;
            const isActive = activePage === page.id;
            return (
              <Button
                key={page.id}
                onClick={() => setActivePage(page.id)}
                data-testid={`nav-${page.id}`}
                variant={isActive ? "default" : "ghost"}
                className="w-full justify-start gap-3"
              >
                <Icon className="h-4 w-4" />
                {page.name}
              </Button>
            );
          })}
        </nav>
      </aside>
      <div className="md:hidden border-b bg-white dark:bg-card">
        <div className="flex gap-1 p-2 overflow-x-auto">
          {dashboardPages.map((page) => {
            const Icon = page.icon;
            const isActive = activePage === page.id;
            return (
              <Button
                key={page.id}
                onClick={() => setActivePage(page.id)}
                data-testid={`nav-mobile-${page.id}`}
                variant={isActive ? "default" : "ghost"}
                size="sm"
                className="gap-2 shrink-0"
              >
                <Icon className="h-4 w-4" />
                {page.name}
              </Button>
            );
          })}
        </div>
      </div>
      <div className="flex-1 p-6 overflow-auto min-w-0">
        {renderPageContent()}
      </div>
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

  const isRevenueSetup = dashboardId === "ventas-setup";

  if (isRevenueSetup) {
    return (
      <div className="min-h-screen flex flex-col bg-[#f5f5f7] dark:bg-background">
        <AppHeader showBackButton backHref={`/${moduleId}`} />

        <main className="flex-1 flex min-h-0">
          <RevenueSetupDashboard dashboardName={dashboard.name} />
        </main>

        <footer className="border-t bg-white dark:bg-card">
          <div className="px-6 lg:px-8 py-3">
            <p className="text-xs text-muted-foreground text-center" data-testid="text-footer">
              © 2026 Numaris. Todos los derechos reservados.
            </p>
          </div>
        </footer>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <AppHeader showBackButton backHref={`/${moduleId}`} />
      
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

          <Card>
            <CardContent className="p-8">
              <div className="text-center py-12 text-muted-foreground">
                <LayoutDashboard className="h-16 w-16 mx-auto mb-4 opacity-50" />
                <p className="text-lg font-medium mb-2">Dashboard en desarrollo</p>
                <p className="text-sm">El contenido de este dashboard estará disponible pronto.</p>
              </div>
            </CardContent>
          </Card>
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
