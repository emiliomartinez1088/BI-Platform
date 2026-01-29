import type { ReactNode } from "react";
import { Link } from "wouter";
import { Card, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { 
  TrendingUp, 
  Settings, 
  ShoppingCart, 
  Receipt, 
  Package,
  BarChart3
} from "lucide-react";

interface ModuleCardProps {
  title: string;
  description: string;
  icon: ReactNode;
  href: string;
}

function ModuleCard({ title, description, icon, href }: ModuleCardProps) {
  return (
    <Link href={href} data-testid={`card-module-${title.toLowerCase()}`}>
      <Card className="hover-elevate active-elevate-2 cursor-pointer h-full">
        <CardHeader className="flex flex-row items-start gap-4">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
            {icon}
          </div>
          <div className="flex flex-col gap-1">
            <CardTitle className="text-lg">{title}</CardTitle>
            <CardDescription className="text-sm">
              {description}
            </CardDescription>
          </div>
        </CardHeader>
      </Card>
    </Link>
  );
}

const modules = [
  {
    title: "Ventas",
    description: "Módulo de Ventas - Gestión de pedidos, clientes y facturación",
    icon: <TrendingUp className="h-6 w-6" />,
    href: "/ventas"
  },
  {
    title: "Operaciones",
    description: "Módulo de Operaciones - Control de procesos y productividad",
    icon: <Settings className="h-6 w-6" />,
    href: "/operaciones"
  },
  {
    title: "Compras",
    description: "Módulo de Compras - Gestión de proveedores y adquisiciones",
    icon: <ShoppingCart className="h-6 w-6" />,
    href: "/compras"
  },
  {
    title: "Cobranza",
    description: "Módulo de Cobranza - Seguimiento de pagos y cuentas por cobrar",
    icon: <Receipt className="h-6 w-6" />,
    href: "/cobranza"
  },
  {
    title: "Almacén",
    description: "Módulo de Almacén - Inventario y control de existencias",
    icon: <Package className="h-6 w-6" />,
    href: "/almacen"
  }
];

export default function Home() {
  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-50 border-b bg-card/95 backdrop-blur supports-[backdrop-filter]:bg-card/60">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex h-16 items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-md bg-primary text-primary-foreground">
                <BarChart3 className="h-5 w-5" />
              </div>
              <div className="flex flex-col">
                <span className="text-lg font-semibold leading-tight" data-testid="text-app-title">BI Dashboard</span>
                <span className="text-xs text-muted-foreground leading-tight">Business Intelligence</span>
              </div>
            </div>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h1 className="text-2xl font-semibold text-foreground mb-2" data-testid="text-page-heading">
            Panel Principal
          </h1>
          <p className="text-muted-foreground" data-testid="text-page-description">
            Selecciona un módulo para acceder a los indicadores y reportes del área correspondiente.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 lg:gap-6">
          {modules.map((module) => (
            <ModuleCard
              key={module.title}
              title={module.title}
              description={module.description}
              icon={module.icon}
              href={module.href}
            />
          ))}
        </div>
      </main>

      <footer className="border-t mt-auto">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <p className="text-center text-sm text-muted-foreground" data-testid="text-footer">
            Business Intelligence Dashboard - Sistema de Gestión Empresarial
          </p>
        </div>
      </footer>
    </div>
  );
}
