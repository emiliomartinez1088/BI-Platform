import type { ReactNode } from "react";
import { Link } from "wouter";
import { Card, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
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
  PieChart
} from "lucide-react";
import logoNumaris from "@assets/logo-numaris_1769724061569.png";

const sampleUser = {
  name: "Iván Téllez",
  role: "Data Analyst",
  initials: "IT"
};

interface ModuleCardProps {
  title: string;
  description: string;
  icon: ReactNode;
  href: string;
  accentColor: string;
}

function ModuleCard({ title, description, icon, href, accentColor }: ModuleCardProps) {
  return (
    <Link href={href} data-testid={`card-module-${title.toLowerCase()}`}>
      <Card className="group hover-elevate active-elevate-2 cursor-pointer h-full shadow-sm hover:shadow-md border border-transparent hover:border-[#3274BA] transition-all duration-200">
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

const modules = [
  {
    title: "Ventas",
    description: "Gestión de pedidos, clientes y facturación comercial",
    icon: <TrendingUp className="h-5 w-5 text-white" />,
    href: "/ventas",
    accentColor: "bg-primary"
  },
  {
    title: "Operaciones",
    description: "Control de procesos operativos y productividad",
    icon: <Settings className="h-5 w-5 text-white" />,
    href: "/operaciones",
    accentColor: "bg-secondary"
  },
  {
    title: "Compras",
    description: "Gestión de proveedores y órdenes de compra",
    icon: <ShoppingCart className="h-5 w-5 text-white" />,
    href: "/compras",
    accentColor: "bg-primary"
  },
  {
    title: "Cobranza",
    description: "Seguimiento de pagos y cuentas por cobrar",
    icon: <Receipt className="h-5 w-5 text-white" />,
    href: "/cobranza",
    accentColor: "bg-secondary"
  },
  {
    title: "Almacén",
    description: "Inventario y control de existencias",
    icon: <Package className="h-5 w-5 text-white" />,
    href: "/almacen",
    accentColor: "bg-primary"
  },
  {
    title: "Finanzas",
    description: "Análisis financiero y control presupuestal",
    icon: <DollarSign className="h-5 w-5 text-white" />,
    href: "/finanzas",
    accentColor: "bg-secondary"
  },
  {
    title: "CMI",
    description: "Cuadro de Mando Integral y métricas estratégicas",
    icon: <BarChart3 className="h-5 w-5 text-white" />,
    href: "/cmi",
    accentColor: "bg-primary"
  },
  {
    title: "Marketing",
    description: "Campañas, análisis de mercado y ROI publicitario",
    icon: <Megaphone className="h-5 w-5 text-white" />,
    href: "/marketing",
    accentColor: "bg-secondary"
  },
  {
    title: "Capital Humano",
    description: "Gestión de personal, nómina y desarrollo organizacional",
    icon: <Users className="h-5 w-5 text-white" />,
    href: "/capital-humano",
    accentColor: "bg-primary"
  },
  {
    title: "Sistemas",
    description: "Infraestructura tecnológica y soporte técnico",
    icon: <Monitor className="h-5 w-5 text-white" />,
    href: "/sistemas",
    accentColor: "bg-secondary"
  },
  {
    title: "BI",
    description: "Reportes avanzados y análisis de datos empresariales",
    icon: <PieChart className="h-5 w-5 text-white" />,
    href: "/bi",
    accentColor: "bg-primary"
  }
];

export default function Home() {
  return (
    <div className="min-h-screen bg-background flex flex-col">
      <header className="sticky top-0 z-50 border-b bg-white dark:bg-card">
        <div className="max-w-6xl mx-auto px-6 lg:px-8">
          <div className="flex h-16 items-center justify-between">
            <div className="flex items-center">
              <img 
                src={logoNumaris} 
                alt="Numaris" 
                className="h-8 w-auto"
                data-testid="img-logo"
              />
            </div>
            <div className="flex items-center gap-3" data-testid="user-info">
              <div className="text-right hidden sm:block font-sans">
                <p className="text-sm font-medium text-[#1d1d1d]" data-testid="text-user-name">
                  {sampleUser.name}
                </p>
                <p className="text-xs text-[#1d1d1d]" data-testid="text-user-role">
                  {sampleUser.role}
                </p>
              </div>
              <Avatar className="h-9 w-9" data-testid="avatar-user">
                <AvatarImage src="" alt={sampleUser.name} />
                <AvatarFallback className="bg-[#013668] text-white text-sm">
                  {sampleUser.initials}
                </AvatarFallback>
              </Avatar>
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

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 lg:gap-5">
            {modules.map((module) => (
              <ModuleCard
                key={module.title}
                title={module.title}
                description={module.description}
                icon={module.icon}
                href={module.href}
                accentColor={module.accentColor}
              />
            ))}
          </div>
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
