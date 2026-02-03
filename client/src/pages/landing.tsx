import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ShieldCheck, LayoutDashboard, Share2, ArrowRight, Shield, Zap, BarChart3 } from "lucide-react";
import logoNumaris from "@assets/logo-numaris_1769724061569.png";

export default function Landing() {
  return (
    <div className="min-h-screen bg-background flex flex-col">
      <header className="sticky top-0 z-50 border-b bg-white/80 backdrop-blur-md dark:bg-card/80">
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
            <a href="/api/login">
              <Button variant="default" data-testid="button-login-header">
                Iniciar Sesión
              </Button>
            </a>
          </div>
        </div>
      </header>
      <main className="flex-1">
        <section className="py-16 lg:py-24">
          <div className="max-w-6xl mx-auto px-6 lg:px-8">
            <div className="grid lg:grid-cols-2 gap-12 items-center">
              <div className="space-y-8">
                <div className="space-y-4">
                  <h1 
                    className="text-4xl lg:text-5xl xl:text-6xl font-semibold tracking-tight text-foreground"
                    data-testid="text-hero-title"
                  >
                    Numaris BI Platform
                  </h1>
                  <p 
                    className="text-lg lg:text-xl text-muted-foreground"
                    data-testid="text-hero-description"
                  >
                    Accede a indicadores clave, análisis avanzados y dashboards diseñados para impulsar los resultados de tu equipo.
                  </p>
                </div>
                
                <div className="flex flex-col sm:flex-row gap-4">
                  <a href="/api/login">
                    <Button size="lg" className="w-full sm:w-auto" data-testid="button-get-started">
                      Comenzar ahora
                      <ArrowRight className="ml-2 h-4 w-4" />
                    </Button>
                  </a>
                </div>

                <div className="flex items-center gap-6 text-sm text-muted-foreground">
                  <div className="flex items-center gap-2">
                    <Shield className="h-4 w-4 text-primary" />
                    <span>Acceso seguro</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Zap className="h-4 w-4 text-primary" />
                    <span>Datos, indicadores y análisis</span>
                  </div>
                </div>
              </div>

              <div className="hidden lg:block">
                <div className="relative">
                  <div className="absolute inset-0 bg-gradient-to-br from-primary/20 to-secondary/20 rounded-2xl blur-3xl" />
                  <Card className="relative border-2 shadow-xl">
                    <CardContent className="p-8">
                      <div className="space-y-6">
                        <div className="flex items-center gap-4">
                          <div className="h-12 w-12 rounded-lg bg-primary flex items-center justify-center">
                            <BarChart3 className="h-6 w-6 text-white" />
                          </div>
                          <div>
                            <p className="font-semibold">Dashboard Corporativo</p>
                            <p className="text-sm text-muted-foreground">11 módulos integrados</p>
                          </div>
                        </div>
                        <div className="grid grid-cols-3 gap-4">
                          {["Ventas", "Finanzas", "Marketing", "Compras", "Almacén", "BI"].map((module) => (
                            <div 
                              key={module}
                              className="p-3 rounded-md bg-muted/50 text-center text-sm font-medium"
                            >
                              {module}
                            </div>
                          ))}
                        </div>
                        <div className="pt-4 border-t">
                          <div className="flex items-center justify-between text-sm">
                            <span className="text-muted-foreground">Acceso personalizado</span>
                            <span className="text-primary font-medium">Por usuario</span>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </div>
              </div>
            </div>
            
            <div className="mt-16 mb-0 flex items-center justify-center">
              <p className="font-medium text-primary font-sans text-[20px]">Cambiamos todos los días, para que el cliente no tenga que hacerlo</p>
            </div>
          </div>
        </section>

        <section className="py-16 bg-[#e5edf9]">
          <div className="max-w-6xl mx-auto px-6 lg:px-8">
            <div className="text-center mb-12">
              <h2 className="text-2xl lg:text-3xl font-semibold mb-4 text-secondary">
                Todo lo que necesitas ahora en un solo lugar
              </h2>
              <p className="max-w-2xl mx-auto text-[#476985]">
                Accede a información de ventas, operaciones, finanzas y más con permisos personalizados por usuario.
              </p>
            </div>
            
            <div className="grid md:grid-cols-3 gap-6">
              <Card>
                <CardContent className="p-6 space-y-4">
                  <div className="h-10 w-10 rounded-lg bg-primary flex items-center justify-center">
                    <ShieldCheck className="h-5 w-5 text-white" />
                  </div>
                  <h3 className="font-semibold">Acceso Personalizado y Seguro</h3>
                  <p className="text-sm text-muted-foreground">
                    Cada usuario accede únicamente a la información que le corresponde, según permisos y roles definidos, garantizando mayor seguridad y control de los datos.
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="p-6 space-y-4">
                  <div className="h-10 w-10 rounded-lg bg-secondary flex items-center justify-center">
                    <LayoutDashboard className="h-5 w-5 text-white" />
                  </div>
                  <h3 className="font-semibold">Dashboards de Nueva Generación</h3>
                  <p className="text-sm text-muted-foreground">
                    Evolucionamos a una plataforma más completa, con indicadores clave de todas las áreas del negocio en un solo lugar.
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="p-6 space-y-4">
                  <div className="h-10 w-10 rounded-lg bg-primary flex items-center justify-center">
                    <Share2 className="h-5 w-5 text-white" />
                  </div>
                  <h3 className="font-semibold">Información Lista para Compartir</h3>
                  <p className="text-sm text-muted-foreground">
                    Exporta y comparte información de forma sencilla, facilitando el análisis, la colaboración y la toma de decisiones en todos los niveles.
                  </p>
                </CardContent>
              </Card>
            </div>
          </div>
        </section>
      </main>
      <footer className="border-t bg-white dark:bg-card">
        <div className="max-w-6xl mx-auto px-6 lg:px-8 py-6">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
            <img 
              src={logoNumaris} 
              alt="Numaris" 
              className="h-6 w-auto opacity-70"
            />
            <p className="text-sm text-muted-foreground">
              © 2026 Numaris. Todos los derechos reservados.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
