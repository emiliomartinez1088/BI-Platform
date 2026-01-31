import { useState, useEffect } from "react";
import { Link } from "wouter";
import { useAuth } from "@/hooks/use-auth";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { ArrowLeft, Save, Users, ShieldCheck, UserPlus } from "lucide-react";
import { Input } from "@/components/ui/input";
import logoNumaris from "@assets/logo-numaris_1769724061569.png";

const allModules = [
  { id: "ventas", name: "Ventas" },
  { id: "operaciones", name: "Operaciones" },
  { id: "compras", name: "Compras" },
  { id: "cobranza", name: "Cobranza" },
  { id: "almacen", name: "Almacén" },
  { id: "finanzas", name: "Finanzas" },
  { id: "cmi", name: "CMI" },
  { id: "marketing", name: "Marketing" },
  { id: "capital-humano", name: "Capital Humano" },
  { id: "sistemas", name: "Sistemas" },
  { id: "bi", name: "BI" },
];

interface UserWithPermissions {
  id: string;
  email: string | null;
  firstName: string | null;
  lastName: string | null;
  profileImageUrl: string | null;
  role: string;
  isActive: boolean;
  modules: string[];
}

function CreateUserDialog({ onSuccess }: { onSuccess: () => void }) {
  const [email, setEmail] = useState("");
  const [selectedModules, setSelectedModules] = useState<string[]>([]);
  const [selectedRole, setSelectedRole] = useState("user");
  const [open, setOpen] = useState(false);
  const { toast } = useToast();

  const createMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/admin/users", {
        email,
        modules: selectedModules,
        role: selectedRole,
      });
      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.message || "Error al crear usuario");
      }
      return res.json();
    },
    onSuccess: () => {
      toast({
        title: "Usuario creado",
        description: `El usuario ${email} ha sido agregado exitosamente.`,
      });
      setOpen(false);
      setEmail("");
      setSelectedModules([]);
      setSelectedRole("user");
      onSuccess();
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const toggleModule = (moduleId: string) => {
    setSelectedModules(prev => 
      prev.includes(moduleId)
        ? prev.filter(m => m !== moduleId)
        : [...prev, moduleId]
    );
  };

  const selectAll = () => {
    setSelectedModules(allModules.map(m => m.id));
  };

  const deselectAll = () => {
    setSelectedModules([]);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button data-testid="button-add-user">
          <UserPlus className="h-4 w-4 mr-2" />
          Agregar usuario
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Agregar nuevo usuario</DialogTitle>
          <DialogDescription>
            Crea un usuario con su correo electrónico y asigna sus permisos.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 py-4">
          <div className="space-y-2">
            <label className="text-sm font-medium">Correo electrónico</label>
            <Input
              type="email"
              placeholder="usuario@ejemplo.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              data-testid="input-user-email"
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">Rol</label>
            <Select value={selectedRole} onValueChange={setSelectedRole}>
              <SelectTrigger data-testid="select-new-user-role">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="user">Usuario</SelectItem>
                <SelectItem value="admin">Administrador</SelectItem>
              </SelectContent>
            </Select>
            {selectedRole === "admin" && (
              <p className="text-xs text-muted-foreground">
                Los administradores tienen acceso a todos los módulos.
              </p>
            )}
          </div>

          {selectedRole !== "admin" && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-sm font-medium">Módulos permitidos</label>
                <div className="flex gap-2">
                  <Button variant="ghost" size="sm" onClick={selectAll} className="text-xs h-7">
                    Todos
                  </Button>
                  <Button variant="ghost" size="sm" onClick={deselectAll} className="text-xs h-7">
                    Ninguno
                  </Button>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2 max-h-48 overflow-y-auto">
                {allModules.map((module) => (
                  <label
                    key={module.id}
                    className="flex items-center gap-2 p-2 rounded-md hover:bg-muted cursor-pointer"
                  >
                    <Checkbox
                      checked={selectedModules.includes(module.id)}
                      onCheckedChange={() => toggleModule(module.id)}
                      data-testid={`checkbox-new-module-${module.id}`}
                    />
                    <span className="text-sm">{module.name}</span>
                  </label>
                ))}
              </div>
            </div>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>
            Cancelar
          </Button>
          <Button 
            onClick={() => createMutation.mutate()} 
            disabled={createMutation.isPending || !email}
            data-testid="button-create-user"
          >
            {createMutation.isPending ? (
              "Creando..."
            ) : (
              <>
                <UserPlus className="h-4 w-4 mr-2" />
                Crear usuario
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function UserEditDialog({ user, onSave }: { user: UserWithPermissions; onSave: () => void }) {
  const [selectedModules, setSelectedModules] = useState<string[]>(user.modules);
  const [selectedRole, setSelectedRole] = useState(user.role);
  const [open, setOpen] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    setSelectedModules(user.modules);
    setSelectedRole(user.role);
  }, [user]);

  const updateMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", `/api/admin/users/${user.id}/permissions`, {
        modules: selectedModules,
        role: selectedRole,
      });
      return res.json();
    },
    onSuccess: () => {
      toast({
        title: "Permisos actualizados",
        description: `Los permisos de ${user.firstName || user.email} han sido guardados.`,
      });
      setOpen(false);
      onSave();
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const toggleModule = (moduleId: string) => {
    setSelectedModules(prev => 
      prev.includes(moduleId)
        ? prev.filter(m => m !== moduleId)
        : [...prev, moduleId]
    );
  };

  const selectAll = () => {
    setSelectedModules(allModules.map(m => m.id));
  };

  const deselectAll = () => {
    setSelectedModules([]);
  };

  const getUserName = () => {
    if (user.firstName || user.lastName) {
      return `${user.firstName || ""} ${user.lastName || ""}`.trim();
    }
    return user.email || "Usuario";
  };

  const getInitials = () => {
    const first = user.firstName?.[0] || "";
    const last = user.lastName?.[0] || "";
    return (first + last).toUpperCase() || user.email?.[0]?.toUpperCase() || "U";
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" data-testid={`button-edit-user-${user.id}`}>
          Editar permisos
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Editar permisos</DialogTitle>
          <DialogDescription>
            Configura el rol y los módulos accesibles para {getUserName()}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 py-4">
          <div className="flex items-center gap-3">
            <Avatar className="h-10 w-10">
              <AvatarImage src={user.profileImageUrl || ""} />
              <AvatarFallback className="bg-[#013668] text-white">
                {getInitials()}
              </AvatarFallback>
            </Avatar>
            <div>
              <p className="font-medium">{getUserName()}</p>
              <p className="text-sm text-muted-foreground">{user.email}</p>
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">Rol</label>
            <Select value={selectedRole} onValueChange={setSelectedRole}>
              <SelectTrigger data-testid="select-role">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="user">Usuario</SelectItem>
                <SelectItem value="admin">Administrador</SelectItem>
              </SelectContent>
            </Select>
            {selectedRole === "admin" && (
              <p className="text-xs text-muted-foreground">
                Los administradores tienen acceso a todos los módulos y pueden gestionar usuarios.
              </p>
            )}
          </div>

          {selectedRole !== "admin" && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-sm font-medium">Módulos permitidos</label>
                <div className="flex gap-2">
                  <Button variant="ghost" size="sm" onClick={selectAll} className="text-xs h-7">
                    Todos
                  </Button>
                  <Button variant="ghost" size="sm" onClick={deselectAll} className="text-xs h-7">
                    Ninguno
                  </Button>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2 max-h-48 overflow-y-auto">
                {allModules.map((module) => (
                  <label
                    key={module.id}
                    className="flex items-center gap-2 p-2 rounded-md hover:bg-muted cursor-pointer"
                  >
                    <Checkbox
                      checked={selectedModules.includes(module.id)}
                      onCheckedChange={() => toggleModule(module.id)}
                      data-testid={`checkbox-module-${module.id}`}
                    />
                    <span className="text-sm">{module.name}</span>
                  </label>
                ))}
              </div>
            </div>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>
            Cancelar
          </Button>
          <Button 
            onClick={() => updateMutation.mutate()} 
            disabled={updateMutation.isPending}
            data-testid="button-save-permissions"
          >
            {updateMutation.isPending ? (
              "Guardando..."
            ) : (
              <>
                <Save className="h-4 w-4 mr-2" />
                Guardar
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export default function Admin() {
  const { user, isLoading: authLoading } = useAuth();
  const { toast } = useToast();

  const { data: permissions } = useQuery<{ isAdmin: boolean }>({
    queryKey: ["/api/user/permissions"],
    enabled: !!user,
  });

  const { data: users, isLoading: usersLoading, refetch } = useQuery<UserWithPermissions[]>({
    queryKey: ["/api/admin/users"],
    enabled: !!user && permissions?.isAdmin,
  });

  const isLoading = authLoading || usersLoading;

  if (!permissions?.isAdmin) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Card className="max-w-md">
          <CardHeader className="text-center">
            <CardTitle>Acceso denegado</CardTitle>
            <CardDescription>
              No tienes permisos de administrador para acceder a esta página.
            </CardDescription>
            <Link href="/">
              <Button className="mt-4">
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
              <img 
                src={logoNumaris} 
                alt="Numaris" 
                className="h-8 w-auto"
              />
              <Badge variant="secondary" className="hidden sm:flex">
                <ShieldCheck className="h-3 w-3 mr-1" />
                Admin
              </Badge>
            </div>
            <Link href="/">
              <Button variant="outline" size="sm" data-testid="button-back-home">
                <ArrowLeft className="h-4 w-4 mr-2" />
                Volver
              </Button>
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1">
        <div className="max-w-6xl mx-auto px-6 lg:px-8 py-8 lg:py-12">
          <div className="mb-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="text-2xl lg:text-3xl font-semibold tracking-tight mb-2" data-testid="text-admin-title">
                Administración de Usuarios
              </h1>
              <p className="text-muted-foreground">
                Gestiona los permisos y roles de cada usuario del sistema.
              </p>
            </div>
            <CreateUserDialog onSuccess={() => refetch()} />
          </div>

          {isLoading ? (
            <div className="space-y-4">
              {[...Array(3)].map((_, i) => (
                <Card key={i}>
                  <CardContent className="p-6">
                    <div className="flex items-center gap-4">
                      <Skeleton className="h-12 w-12 rounded-full" />
                      <div className="flex-1 space-y-2">
                        <Skeleton className="h-5 w-40" />
                        <Skeleton className="h-4 w-60" />
                      </div>
                      <Skeleton className="h-9 w-32" />
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : users && users.length > 0 ? (
            <div className="space-y-4">
              {users.map((u) => {
                const userName = u.firstName || u.lastName 
                  ? `${u.firstName || ""} ${u.lastName || ""}`.trim()
                  : u.email || "Usuario";
                const initials = ((u.firstName?.[0] || "") + (u.lastName?.[0] || "")).toUpperCase() || u.email?.[0]?.toUpperCase() || "U";

                return (
                  <Card key={u.id} data-testid={`card-user-${u.id}`}>
                    <CardContent className="p-6">
                      <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                        <Avatar className="h-12 w-12">
                          <AvatarImage src={u.profileImageUrl || ""} />
                          <AvatarFallback className="bg-[#013668] text-white">
                            {initials}
                          </AvatarFallback>
                        </Avatar>
                        
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <p className="font-medium" data-testid={`text-user-name-${u.id}`}>{userName}</p>
                            <Badge variant={u.role === "admin" ? "default" : "secondary"}>
                              {u.role === "admin" ? "Admin" : "Usuario"}
                            </Badge>
                          </div>
                          <p className="text-sm text-muted-foreground truncate" data-testid={`text-user-email-${u.id}`}>
                            {u.email}
                          </p>
                          {u.role !== "admin" && u.modules.length > 0 && (
                            <div className="flex flex-wrap gap-1 mt-2">
                              {u.modules.slice(0, 5).map(moduleId => {
                                const moduleName = allModules.find(m => m.id === moduleId)?.name || moduleId;
                                return (
                                  <Badge key={moduleId} variant="outline" className="text-xs">
                                    {moduleName}
                                  </Badge>
                                );
                              })}
                              {u.modules.length > 5 && (
                                <Badge variant="outline" className="text-xs">
                                  +{u.modules.length - 5} más
                                </Badge>
                              )}
                            </div>
                          )}
                        </div>

                        <UserEditDialog user={u} onSave={() => refetch()} />
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          ) : (
            <Card>
              <CardHeader className="text-center">
                <Users className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                <CardTitle>No hay usuarios</CardTitle>
                <CardDescription>
                  Aún no hay usuarios registrados en el sistema.
                </CardDescription>
              </CardHeader>
            </Card>
          )}
        </div>
      </main>

      <footer className="border-t bg-white dark:bg-card">
        <div className="max-w-6xl mx-auto px-6 lg:px-8 py-3">
          <p className="text-xs text-muted-foreground text-center">
            © 2026 Numaris. Todos los derechos reservados.
          </p>
        </div>
      </footer>
    </div>
  );
}
