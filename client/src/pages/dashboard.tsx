import { Link, useRoute } from "wouter";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, LayoutDashboard } from "lucide-react";
import logoNumaris from "@assets/logo-numaris_1769724061569.png";

interface Dashboard {
  id: string;
  moduleId: string;
  name: string;
  description: string | null;
  icon: string | null;
  order: string | null;
}

export default function DashboardPage() {
  const [, params] = useRoute("/:moduleId/:dashboardId");
  const moduleId = params?.moduleId || "";
  const dashboardId = params?.dashboardId || "";

  const { data: dashboard, isLoading } = useQuery<Dashboard>({
    queryKey: ["/api/dashboards", dashboardId],
    queryFn: async () => {
      const res = await fetch(`/api/dashboards/${dashboardId}`, {
        credentials: "include",
      });
      if (!res.ok) throw new Error("Failed to fetch dashboard");
      return res.json();
    },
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
