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
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { ArrowLeft, Save, Users, ShieldCheck, ChevronDown, ChevronRight, Trash2, Bell, Search, UserPlus } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Input } from "@/components/ui/input";
import logoNumaris from "@assets/logo-numaris_1769724061569.png";

interface Dashboard {
  id: string;
  moduleId: string;
  name: string;
  description: string | null;
  icon: string | null;
  order: string | null;
}

interface AdminNotification {
  id: string;
  type: string;
  relatedUserId: string | null;
  message: string;
  isRead: boolean;
  createdAt: string;
  userFirstName: string | null;
  userLastName: string | null;
  userEmail: string | null;
  userProfileImageUrl: string | null;
}

const allModules = [
  { id: "ventas", name: "Ventas" },
  { id: "operaciones", name: "Operaciones" },
  { id: "compras", name: "Compras" },
  { id: "cobranza", name: "Cobranza" },
  { id: "almacen", name: "Almacén" },
  { id: "finanzas", name: "Finanzas" },
  { id: "cmi", name: "Monitoreo" },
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
  dashboardIds: string[];
  lastLoginAt: string | null;
  lastDashboardId: string | null;
  lastDashboardName: string | null;
  lastDashboardVisitAt: string | null;
}


function UserEditDialog({ user, allDashboards, onSave }: { user: UserWithPermissions; allDashboards: Dashboard[]; onSave: () => void }) {
  const [selectedModules, setSelectedModules] = useState<string[]>(user.modules);
  const [selectedDashboards, setSelectedDashboards] = useState<string[]>([]);
  const [selectedRole, setSelectedRole] = useState(user.role);
  const [editFirstName, setEditFirstName] = useState(user.firstName || "");
  const [editLastName, setEditLastName] = useState(user.lastName || "");
  const [editProfileImageUrl, setEditProfileImageUrl] = useState(user.profileImageUrl || "");
  const [expandedModules, setExpandedModules] = useState<Set<string>>(new Set(allModules.map(m => m.id)));
  const [open, setOpen] = useState(false);
  const { toast } = useToast();

  const { data: userDashboardPerms, refetch: refetchDashboardPerms } = useQuery<string[]>({
    queryKey: ["/api/admin/users", user.id, "dashboard-permissions"],
    queryFn: async () => {
      const res = await fetch(`/api/admin/users/${user.id}/dashboard-permissions`, {
        credentials: "include",
      });
      if (!res.ok) return [];
      return res.json();
    },
    enabled: open,
  });

  useEffect(() => {
    setSelectedModules(user.modules);
    setSelectedRole(user.role);
    setEditFirstName(user.firstName || "");
    setEditLastName(user.lastName || "");
    setEditProfileImageUrl(user.profileImageUrl || "");
    setExpandedModules(new Set(allModules.map(m => m.id)));
  }, [user]);

  useEffect(() => {
    if (userDashboardPerms) {
      setSelectedDashboards(userDashboardPerms);
    }
  }, [userDashboardPerms]);

  const dashboardsByModule = allDashboards.reduce((acc, d) => {
    if (!acc[d.moduleId]) acc[d.moduleId] = [];
    acc[d.moduleId].push(d);
    return acc;
  }, {} as Record<string, Dashboard[]>);

  const updateMutation = useMutation({
    mutationFn: async () => {
      await apiRequest("PATCH", `/api/admin/users/${user.id}/profile`, {
        firstName: editFirstName,
        lastName: editLastName,
        profileImageUrl: editProfileImageUrl,
      });
      await apiRequest("POST", `/api/admin/users/${user.id}/permissions`, {
        modules: selectedModules,
        role: selectedRole,
      });
      await apiRequest("POST", `/api/admin/users/${user.id}/dashboard-permissions`, {
        dashboardIds: selectedDashboards,
      });
    },
    onSuccess: () => {
      toast({
        title: "Usuario actualizado",
        description: `Los datos de ${editFirstName || user.email} han sido guardados.`,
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
    setSelectedModules(prev => {
      const newModules = prev.includes(moduleId)
        ? prev.filter(m => m !== moduleId)
        : [...prev, moduleId];
      
      if (!newModules.includes(moduleId)) {
        const moduleDashboardIds = (dashboardsByModule[moduleId] || []).map(d => d.id);
        setSelectedDashboards(sd => sd.filter(id => !moduleDashboardIds.includes(id)));
      }
      
      return newModules;
    });
  };

  const toggleDashboard = (dashboardId: string) => {
    setSelectedDashboards(prev => 
      prev.includes(dashboardId)
        ? prev.filter(d => d !== dashboardId)
        : [...prev, dashboardId]
    );
  };

  const toggleExpandModule = (moduleId: string) => {
    setExpandedModules(prev => {
      const newSet = new Set(prev);
      if (newSet.has(moduleId)) {
        newSet.delete(moduleId);
      } else {
        newSet.add(moduleId);
      }
      return newSet;
    });
  };

  const selectAll = () => {
    setSelectedModules(allModules.map(m => m.id));
    setSelectedDashboards(allDashboards.map(d => d.id));
  };

  const deselectAll = () => {
    setSelectedModules([]);
    setSelectedDashboards([]);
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
    <Dialog open={open} onOpenChange={(isOpen) => {
      setOpen(isOpen);
      if (isOpen) refetchDashboardPerms();
    }}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" data-testid={`button-edit-user-${user.id}`}>
          Editar usuario
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-3xl">
        <DialogHeader>
          <DialogTitle>Editar usuario</DialogTitle>
          <DialogDescription>
            Configura el perfil, rol y permisos de {getUserName()}
          </DialogDescription>
        </DialogHeader>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <Avatar className="h-10 w-10">
                <AvatarImage src={editProfileImageUrl || ""} />
                <AvatarFallback className="bg-[#013668] text-white">
                  {getInitials()}
                </AvatarFallback>
              </Avatar>
              <div>
                <p className="font-medium text-sm">{editFirstName || editLastName ? `${editFirstName} ${editLastName}`.trim() : user.email || "Usuario"}</p>
                <p className="text-xs text-muted-foreground">{user.email}</p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-sm font-medium">Nombre</label>
                <Input
                  value={editFirstName}
                  onChange={(e) => setEditFirstName(e.target.value)}
                  placeholder="Nombre"
                  data-testid="input-edit-firstname"
                />
              </div>
              <div className="space-y-1">
                <label className="text-sm font-medium">Apellido</label>
                <Input
                  value={editLastName}
                  onChange={(e) => setEditLastName(e.target.value)}
                  placeholder="Apellido"
                  data-testid="input-edit-lastname"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-sm font-medium">Foto de perfil (URL)</label>
              <Input
                value={editProfileImageUrl}
                onChange={(e) => setEditProfileImageUrl(e.target.value)}
                placeholder="https://ejemplo.com/foto.jpg"
                data-testid="input-edit-profile-image"
              />
            </div>

            <div className="space-y-1">
              <label className="text-sm font-medium">Rol</label>
              <Select value={selectedRole} onValueChange={setSelectedRole}>
                <SelectTrigger data-testid="select-role">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="colaborador">Colaborador</SelectItem>
                  <SelectItem value="direccion">Dirección</SelectItem>
                  <SelectItem value="admin">Administrador</SelectItem>
                </SelectContent>
              </Select>
              {selectedRole === "admin" && (
                <p className="text-xs text-muted-foreground">
                  Los administradores tienen acceso a todos los módulos, dashboards y al panel de administración.
                </p>
              )}
              {selectedRole === "direccion" && (
                <p className="text-xs text-muted-foreground">
                  Dirección tiene acceso a todos los módulos y dashboards, sin acceso al panel de administración.
                </p>
              )}
            </div>
          </div>

          {selectedRole === "colaborador" && (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-sm font-medium">Módulos y Dashboards</label>
                <div className="flex gap-2">
                  <Button variant="ghost" size="sm" onClick={selectAll} className="text-xs">
                    Todos
                  </Button>
                  <Button variant="ghost" size="sm" onClick={deselectAll} className="text-xs">
                    Ninguno
                  </Button>
                </div>
              </div>
              <div className="space-y-0.5 max-h-[340px] overflow-y-auto border rounded-md p-2">
                {allModules.map((module) => {
                  const moduleDashboards = dashboardsByModule[module.id] || [];
                  const hasDashboards = moduleDashboards.length > 0;
                  const isExpanded = expandedModules.has(module.id);
                  const isModuleSelected = selectedModules.includes(module.id);

                  return (
                    <div key={module.id}>
                      <div className="flex items-center gap-2 py-1.5 px-2 rounded-md hover:bg-muted">
                        {hasDashboards ? (
                          <button
                            type="button"
                            onClick={() => toggleExpandModule(module.id)}
                            className="p-0.5 hover:bg-muted-foreground/10 rounded"
                          >
                            {isExpanded ? (
                              <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />
                            ) : (
                              <ChevronRight className="h-3.5 w-3.5 text-muted-foreground" />
                            )}
                          </button>
                        ) : (
                          <div className="w-4" />
                        )}
                        <Checkbox
                          checked={isModuleSelected}
                          onCheckedChange={() => toggleModule(module.id)}
                          data-testid={`checkbox-module-${module.id}`}
                        />
                        <span className="text-sm">{module.name}</span>
                        {hasDashboards && (
                          <Badge variant="outline" className="ml-auto">
                            {moduleDashboards.length}
                          </Badge>
                        )}
                      </div>
                      {hasDashboards && isExpanded && isModuleSelected && (
                        <div className="ml-8 space-y-0.5 border-l-2 border-muted pl-3">
                          {moduleDashboards.map((dashboard) => (
                            <label
                              key={dashboard.id}
                              className="flex items-center gap-2 py-1 px-2 rounded-md hover:bg-muted cursor-pointer"
                            >
                              <Checkbox
                                checked={selectedDashboards.includes(dashboard.id)}
                                onCheckedChange={() => toggleDashboard(dashboard.id)}
                                data-testid={`checkbox-dashboard-${dashboard.id}`}
                              />
                              <span className="text-sm">{dashboard.name}</span>
                            </label>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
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

function CreateUserDialog({ allDashboards, onSuccess }: { allDashboards: Dashboard[]; onSuccess: () => void }) {
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [profileImageUrl, setProfileImageUrl] = useState("");
  const [selectedModules, setSelectedModules] = useState<string[]>([]);
  const [selectedDashboards, setSelectedDashboards] = useState<string[]>([]);
  const [selectedRole, setSelectedRole] = useState("colaborador");
  const [expandedModules, setExpandedModules] = useState<Set<string>>(new Set(allModules.map(m => m.id)));
  const { toast } = useToast();

  const dashboardsByModule = allDashboards.reduce((acc, d) => {
    if (!acc[d.moduleId]) acc[d.moduleId] = [];
    acc[d.moduleId].push(d);
    return acc;
  }, {} as Record<string, Dashboard[]>);

  const createMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/admin/users", {
        email,
        firstName,
        lastName,
        profileImageUrl,
        modules: selectedModules,
        dashboardIds: selectedDashboards,
        role: selectedRole,
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.message || "Error al crear usuario");
      }
      return res.json();
    },
    onSuccess: () => {
      toast({
        title: "Usuario creado",
        description: `${firstName || email} ha sido agregado al sistema.`,
      });
      setOpen(false);
      resetFields();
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

  const resetFields = () => {
    setEmail("");
    setFirstName("");
    setLastName("");
    setProfileImageUrl("");
    setSelectedModules([]);
    setSelectedDashboards([]);
    setSelectedRole("colaborador");
    setExpandedModules(new Set(allModules.map(m => m.id)));
  };

  const toggleModule = (moduleId: string) => {
    setSelectedModules(prev => {
      const newModules = prev.includes(moduleId)
        ? prev.filter(m => m !== moduleId)
        : [...prev, moduleId];
      if (!newModules.includes(moduleId)) {
        const moduleDashboardIds = (dashboardsByModule[moduleId] || []).map(d => d.id);
        setSelectedDashboards(sd => sd.filter(id => !moduleDashboardIds.includes(id)));
      }
      return newModules;
    });
  };

  const toggleDashboard = (dashboardId: string) => {
    setSelectedDashboards(prev =>
      prev.includes(dashboardId)
        ? prev.filter(d => d !== dashboardId)
        : [...prev, dashboardId]
    );
  };

  const toggleExpandModule = (moduleId: string) => {
    setExpandedModules(prev => {
      const newSet = new Set(prev);
      if (newSet.has(moduleId)) {
        newSet.delete(moduleId);
      } else {
        newSet.add(moduleId);
      }
      return newSet;
    });
  };

  const selectAll = () => {
    setSelectedModules(allModules.map(m => m.id));
    setSelectedDashboards(allDashboards.map(d => d.id));
  };

  const deselectAll = () => {
    setSelectedModules([]);
    setSelectedDashboards([]);
  };

  const getInitials = () => {
    const first = firstName?.[0] || "";
    const last = lastName?.[0] || "";
    return (first + last).toUpperCase() || email?.[0]?.toUpperCase() || "U";
  };

  return (
    <Dialog open={open} onOpenChange={(isOpen) => {
      setOpen(isOpen);
      if (!isOpen) resetFields();
    }}>
      <DialogTrigger asChild>
        <Button size="sm" data-testid="button-add-user">
          <UserPlus className="h-4 w-4 mr-2" />
          Agregar usuario
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-3xl">
        <DialogHeader>
          <DialogTitle>Agregar usuario</DialogTitle>
          <DialogDescription>
            Crea un nuevo usuario con permisos preconfigurados. Cuando inicie sesión con este correo, los permisos se aplicarán automáticamente.
          </DialogDescription>
        </DialogHeader>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <Avatar className="h-10 w-10">
                <AvatarImage src={profileImageUrl || ""} />
                <AvatarFallback className="bg-[#013668] text-white">
                  {getInitials()}
                </AvatarFallback>
              </Avatar>
              <div>
                <p className="font-medium text-sm">{firstName || lastName ? `${firstName} ${lastName}`.trim() : email || "Nuevo usuario"}</p>
                <p className="text-xs text-muted-foreground">{email || "correo@ejemplo.com"}</p>
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-sm font-medium">Correo electrónico *</label>
              <Input
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="usuario@numaris.com"
                type="email"
                data-testid="input-create-email"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-sm font-medium">Nombre</label>
                <Input
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  placeholder="Nombre"
                  data-testid="input-create-firstname"
                />
              </div>
              <div className="space-y-1">
                <label className="text-sm font-medium">Apellido</label>
                <Input
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  placeholder="Apellido"
                  data-testid="input-create-lastname"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-sm font-medium">Foto de perfil (URL)</label>
              <Input
                value={profileImageUrl}
                onChange={(e) => setProfileImageUrl(e.target.value)}
                placeholder="https://ejemplo.com/foto.jpg"
                data-testid="input-create-profile-image"
              />
            </div>

            <div className="space-y-1">
              <label className="text-sm font-medium">Rol</label>
              <Select value={selectedRole} onValueChange={setSelectedRole}>
                <SelectTrigger data-testid="select-create-role">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="colaborador">Colaborador</SelectItem>
                  <SelectItem value="direccion">Dirección</SelectItem>
                  <SelectItem value="admin">Administrador</SelectItem>
                </SelectContent>
              </Select>
              {selectedRole === "admin" && (
                <p className="text-xs text-muted-foreground">
                  Los administradores tienen acceso a todos los módulos, dashboards y al panel de administración.
                </p>
              )}
              {selectedRole === "direccion" && (
                <p className="text-xs text-muted-foreground">
                  Dirección tiene acceso a todos los módulos y dashboards, sin acceso al panel de administración.
                </p>
              )}
            </div>
          </div>

          {selectedRole === "colaborador" && (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-sm font-medium">Módulos y Dashboards</label>
                <div className="flex gap-2">
                  <Button variant="ghost" size="sm" onClick={selectAll} className="text-xs">
                    Todos
                  </Button>
                  <Button variant="ghost" size="sm" onClick={deselectAll} className="text-xs">
                    Ninguno
                  </Button>
                </div>
              </div>
              <div className="space-y-0.5 max-h-[340px] overflow-y-auto border rounded-md p-2">
                {allModules.map((module) => {
                  const moduleDashboards = dashboardsByModule[module.id] || [];
                  const hasDashboards = moduleDashboards.length > 0;
                  const isExpanded = expandedModules.has(module.id);
                  const isModuleSelected = selectedModules.includes(module.id);

                  return (
                    <div key={module.id}>
                      <div className="flex items-center gap-2 py-1.5 px-2 rounded-md hover:bg-muted">
                        {hasDashboards ? (
                          <button
                            type="button"
                            onClick={() => toggleExpandModule(module.id)}
                            className="p-0.5 hover:bg-muted-foreground/10 rounded"
                          >
                            {isExpanded ? (
                              <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />
                            ) : (
                              <ChevronRight className="h-3.5 w-3.5 text-muted-foreground" />
                            )}
                          </button>
                        ) : (
                          <div className="w-4" />
                        )}
                        <Checkbox
                          checked={isModuleSelected}
                          onCheckedChange={() => toggleModule(module.id)}
                          data-testid={`checkbox-create-module-${module.id}`}
                        />
                        <span className="text-sm">{module.name}</span>
                        {hasDashboards && (
                          <Badge variant="outline" className="ml-auto">
                            {moduleDashboards.length}
                          </Badge>
                        )}
                      </div>
                      {hasDashboards && isExpanded && isModuleSelected && (
                        <div className="ml-8 space-y-0.5 border-l-2 border-muted pl-3">
                          {moduleDashboards.map((dashboard) => (
                            <label
                              key={dashboard.id}
                              className="flex items-center gap-2 py-1 px-2 rounded-md hover:bg-muted cursor-pointer"
                            >
                              <Checkbox
                                checked={selectedDashboards.includes(dashboard.id)}
                                onCheckedChange={() => toggleDashboard(dashboard.id)}
                                data-testid={`checkbox-create-dashboard-${dashboard.id}`}
                              />
                              <span className="text-sm">{dashboard.name}</span>
                            </label>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => { setOpen(false); resetFields(); }}>
            Cancelar
          </Button>
          <Button
            onClick={() => createMutation.mutate()}
            disabled={!email.trim() || createMutation.isPending}
            data-testid="button-create-user-submit"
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

function DeleteUserDialog({ user, currentUserId, onSuccess }: { 
  user: UserWithPermissions; 
  currentUserId: string;
  onSuccess: () => void;
}) {
  const [open, setOpen] = useState(false);
  const { toast } = useToast();

  const isSelf = user.id === currentUserId;

  const deleteMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("DELETE", `/api/admin/users/${user.id}`);
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.message || "Error al eliminar usuario");
      }
      return res.json();
    },
    onSuccess: () => {
      toast({
        title: "Usuario eliminado",
        description: `${user.email} ha sido eliminado del sistema.`,
      });
      setOpen(false);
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

  const userName = user.firstName || user.lastName 
    ? `${user.firstName || ""} ${user.lastName || ""}`.trim()
    : user.email || "Usuario";

  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <AlertDialogTrigger asChild>
        <Button 
          variant="ghost" 
          size="icon"
          disabled={isSelf}
          className="text-muted-foreground hover:text-destructive"
          data-testid={`button-delete-user-${user.id}`}
          title={isSelf ? "No puedes eliminarte a ti mismo" : "Eliminar usuario"}
        >
          <Trash2 className="h-4 w-4" />
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>¿Eliminar usuario?</AlertDialogTitle>
          <AlertDialogDescription>
            Esta acción eliminará permanentemente a <strong>{userName}</strong> ({user.email}) 
            del sistema, incluyendo todos sus permisos. Esta acción no se puede deshacer.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancelar</AlertDialogCancel>
          <AlertDialogAction
            onClick={(e) => {
              e.preventDefault();
              deleteMutation.mutate();
            }}
            disabled={deleteMutation.isPending}
            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            data-testid="button-confirm-delete-user"
          >
            {deleteMutation.isPending ? "Eliminando..." : "Eliminar"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

function NotificationsDropdown() {
  const { data, refetch } = useQuery<{ notifications: AdminNotification[]; unreadCount: number }>({
    queryKey: ["/api/admin/notifications"],
  });

  const markReadMutation = useMutation({
    mutationFn: async (notificationId: string) => {
      const res = await apiRequest("POST", `/api/admin/notifications/${notificationId}/read`);
      if (!res.ok) throw new Error("Failed to mark as read");
      return res.json();
    },
    onSuccess: () => {
      refetch();
    },
  });

  const markAllReadMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/admin/notifications/mark-all-read");
      if (!res.ok) throw new Error("Failed to mark all as read");
      return res.json();
    },
    onSuccess: () => {
      refetch();
    },
  });

  const notifications = data?.notifications || [];
  const unreadCount = data?.unreadCount || 0;

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return "Ahora";
    if (diffMins < 60) return `Hace ${diffMins} min`;
    if (diffHours < 24) return `Hace ${diffHours}h`;
    if (diffDays < 7) return `Hace ${diffDays}d`;
    return date.toLocaleDateString("es-MX", { day: "numeric", month: "short" });
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className="relative" data-testid="button-notifications">
          <Bell className="h-5 w-5" />
          {unreadCount > 0 && (
            <span className="absolute -top-1 -right-1 h-5 w-5 rounded-full bg-primary text-[10px] font-medium text-primary-foreground flex items-center justify-center">
              {unreadCount > 9 ? "9+" : unreadCount}
            </span>
          )}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-80">
        <DropdownMenuLabel className="flex items-center justify-between">
          <span>Notificaciones</span>
          {unreadCount > 0 && (
            <Button 
              variant="ghost" 
              size="sm" 
              className="h-auto py-1 px-2 text-xs"
              onClick={() => markAllReadMutation.mutate()}
              disabled={markAllReadMutation.isPending}
              data-testid="button-mark-all-read"
            >
              Marcar todas leídas
            </Button>
          )}
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        {notifications.length === 0 ? (
          <div className="p-4 text-center text-sm text-muted-foreground">
            No hay notificaciones
          </div>
        ) : (
          <div className="max-h-80 overflow-y-auto">
            {notifications.slice(0, 10).map((notification) => (
              <DropdownMenuItem 
                key={notification.id}
                className={`flex items-start gap-3 p-3 cursor-pointer ${!notification.isRead ? 'bg-muted/50' : ''}`}
                onClick={() => {
                  if (!notification.isRead) {
                    markReadMutation.mutate(notification.id);
                  }
                }}
                data-testid={`notification-${notification.id}`}
              >
                <div className={`mt-1 h-2 w-2 rounded-full shrink-0 ${notification.isRead ? 'bg-transparent' : 'bg-primary'}`} />
                <Avatar className="h-8 w-8 shrink-0">
                  <AvatarImage src={notification.userProfileImageUrl || ""} />
                  <AvatarFallback className="bg-[#013668] text-white text-xs">
                    {((notification.userFirstName?.[0] || "") + (notification.userLastName?.[0] || "")).toUpperCase() || 
                     notification.userEmail?.[0]?.toUpperCase() || "U"}
                  </AvatarFallback>
                </Avatar>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">
                    {notification.userFirstName || notification.userLastName
                      ? `${notification.userFirstName || ""} ${notification.userLastName || ""}`.trim()
                      : notification.userEmail || "Nuevo usuario"}
                  </p>
                  <p className="text-xs text-muted-foreground truncate">
                    {notification.userEmail}
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">
                    {formatDate(notification.createdAt)}
                  </p>
                </div>
              </DropdownMenuItem>
            ))}
          </div>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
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

  const { data: allDashboards = [] } = useQuery<Dashboard[]>({
    queryKey: ["/api/admin/dashboards"],
    enabled: !!user && permissions?.isAdmin,
  });

  const [searchQuery, setSearchQuery] = useState("");
  const [moduleFilter, setModuleFilter] = useState("");
  const [dashboardFilter, setDashboardFilter] = useState("");
  const [collapsedSections, setCollapsedSections] = useState<Record<string, boolean>>({});
  const isLoading = authLoading || usersLoading;

  const toggleSection = (role: string) => {
    setCollapsedSections(prev => ({ ...prev, [role]: !prev[role] }));
  };

  const filteredUsers = users?.filter((u) => {
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      const fullName = `${u.firstName || ""} ${u.lastName || ""}`.toLowerCase();
      const email = (u.email || "").toLowerCase();
      if (!fullName.includes(query) && !email.includes(query)) return false;
    }
    if (moduleFilter) {
      if (u.role === "admin" || u.role === "direccion") return true;
      if (!u.modules.includes(moduleFilter)) return false;
    }
    if (dashboardFilter) {
      if (u.role === "admin" || u.role === "direccion") return true;
      if (!u.dashboardIds.includes(dashboardFilter)) return false;
    }
    return true;
  });

  const sortByLastActivity = (a: any, b: any) => {
    const actA = a.lastDashboardVisitAt ? new Date(a.lastDashboardVisitAt).getTime() : a.lastLoginAt ? new Date(a.lastLoginAt).getTime() : 0;
    const actB = b.lastDashboardVisitAt ? new Date(b.lastDashboardVisitAt).getTime() : b.lastLoginAt ? new Date(b.lastLoginAt).getTime() : 0;
    return actB - actA;
  };

  const roleGroups = [
    { key: "colaborador", label: "Colaboradores", color: "#767676", users: (filteredUsers || []).filter(u => u.role === "colaborador").sort(sortByLastActivity) },
    { key: "direccion", label: "Dirección", color: "#013668", users: (filteredUsers || []).filter(u => u.role === "direccion").sort(sortByLastActivity) },
    { key: "admin", label: "Administradores", color: "#3274BA", users: (filteredUsers || []).filter(u => u.role === "admin").sort(sortByLastActivity) },
  ];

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
        <div className="w-full px-6 lg:px-8">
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
            <div className="flex items-center gap-2">
              <NotificationsDropdown />
              <Link href="/">
                <Button variant="outline" size="sm" data-testid="button-back-home">
                  <ArrowLeft className="h-4 w-4 mr-2" />
                  Volver
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </header>

      <main className="flex-1">
        <div className="w-full px-6 lg:px-8 py-8 lg:py-12">
          <div className="mb-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="text-2xl lg:text-3xl font-semibold tracking-tight mb-2" data-testid="text-admin-title">
                Administración de Usuarios
              </h1>
              <p className="text-muted-foreground">
                Gestiona los permisos y roles de cada usuario del sistema.
              </p>
            </div>
            <CreateUserDialog allDashboards={allDashboards} onSuccess={() => refetch()} />
          </div>

          <div className="mb-6 flex flex-col sm:flex-row sm:items-center gap-3">
            <div className="relative max-w-xs flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Buscar por nombre o correo..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9"
                data-testid="input-search-users"
              />
            </div>
            <Select value={moduleFilter || "all"} onValueChange={(v) => { setModuleFilter(v === "all" ? "" : v); setDashboardFilter(""); }}>
              <SelectTrigger className="w-full sm:w-[200px]" data-testid="select-filter-module">
                <SelectValue placeholder="Todos los módulos" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos los módulos</SelectItem>
                {allModules.map(m => (
                  <SelectItem key={m.id} value={m.id}>{m.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={dashboardFilter || "all"} onValueChange={(v) => setDashboardFilter(v === "all" ? "" : v)}>
              <SelectTrigger className="w-full sm:w-[240px]" data-testid="select-filter-dashboard">
                <SelectValue placeholder="Todos los dashboards" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos los dashboards</SelectItem>
                {(moduleFilter ? allDashboards.filter(d => d.moduleId === moduleFilter) : allDashboards).map(d => (
                  <SelectItem key={d.id} value={d.id}>{d.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            {!isLoading && users && (
              <p className="text-sm text-muted-foreground ml-auto whitespace-nowrap" data-testid="text-user-count">
                {(searchQuery.trim() || moduleFilter || dashboardFilter)
                  ? `${filteredUsers?.length || 0} de ${users.length} usuarios`
                  : `${users.length} usuarios`}
              </p>
            )}
          </div>

          {isLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {[...Array(4)].map((_, i) => (
                <Card key={i}>
                  <CardContent className="p-4">
                    <div className="flex items-center gap-3">
                      <Skeleton className="h-10 w-10 rounded-full" />
                      <div className="flex-1 space-y-2">
                        <Skeleton className="h-4 w-32" />
                        <Skeleton className="h-3 w-44" />
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : filteredUsers && filteredUsers.length > 0 ? (
            <div className="space-y-6">
              {roleGroups.filter(g => g.users.length > 0).map((group) => (
                <div key={group.key} data-testid={`section-role-${group.key}`}>
                  <button
                    className="flex items-center gap-3 w-full text-left mb-3 group"
                    onClick={() => toggleSection(group.key)}
                    data-testid={`btn-toggle-${group.key}`}
                  >
                    {collapsedSections[group.key] ? (
                      <ChevronRight className="h-4 w-4 text-muted-foreground" />
                    ) : (
                      <ChevronDown className="h-4 w-4 text-muted-foreground" />
                    )}
                    <span className="text-sm font-semibold" style={{ color: group.color }}>{group.label}</span>
                    <span className="text-xs font-medium px-2 py-0.5 rounded-full text-white" style={{ backgroundColor: group.color }}>
                      {group.users.length}
                    </span>
                  </button>
                  {!collapsedSections[group.key] && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {group.users.map((u) => {
                        const userName = u.firstName || u.lastName 
                          ? `${u.firstName || ""} ${u.lastName || ""}`.trim()
                          : u.email || "Usuario";
                        const initials = ((u.firstName?.[0] || "") + (u.lastName?.[0] || "")).toUpperCase() || u.email?.[0]?.toUpperCase() || "U";

                        const lastActivity = u.lastDashboardVisitAt ? new Date(u.lastDashboardVisitAt) : u.lastLoginAt ? new Date(u.lastLoginAt) : null;
                        const isRecentlyActive = lastActivity ? (Date.now() - lastActivity.getTime()) < 86400000 : false;
                        const formatRelativeTime = (date: Date) => {
                          const diffMs = Date.now() - date.getTime();
                          const diffMins = Math.floor(diffMs / 60000);
                          const diffHours = Math.floor(diffMs / 3600000);
                          const diffDays = Math.floor(diffMs / 86400000);
                          if (diffMins < 1) return "Ahora";
                          if (diffMins < 60) return `Hace ${diffMins} min`;
                          if (diffHours < 24) return `Hace ${diffHours}h`;
                          if (diffDays < 30) return `Hace ${diffDays}d`;
                          return date.toLocaleDateString("es-MX", { day: "numeric", month: "short" });
                        };

                        return (
                          <Card key={u.id} data-testid={`card-user-${u.id}`}>
                            <CardContent className="p-4">
                              <div className="flex items-start gap-3">
                                <Avatar className="h-10 w-10 shrink-0">
                                  <AvatarImage src={u.profileImageUrl || ""} />
                                  <AvatarFallback className="bg-[#013668] text-white text-sm">
                                    {initials}
                                  </AvatarFallback>
                                </Avatar>
                                
                                <div className="flex-1 min-w-0">
                                  <div className="flex items-center gap-2 flex-wrap">
                                    <p className="font-medium text-sm" data-testid={`text-user-name-${u.id}`}>{userName}</p>
                                  </div>
                                  <p className="text-xs text-muted-foreground truncate" data-testid={`text-user-email-${u.id}`}>
                                    {u.email}
                                  </p>
                                  <div className="flex items-center gap-2 mt-1 flex-wrap">
                                    {lastActivity ? (
                                      <>
                                        <span className={`inline-flex items-center gap-1 text-xs ${isRecentlyActive ? "text-green-600" : "text-muted-foreground"}`} data-testid={`text-user-status-${u.id}`}>
                                          <span className={`h-1.5 w-1.5 rounded-full ${isRecentlyActive ? "bg-green-500" : "bg-gray-400"}`} />
                                          {isRecentlyActive ? "Activo" : "Inactivo"}
                                        </span>
                                        <span className="text-xs text-muted-foreground" data-testid={`text-user-last-login-${u.id}`}>
                                          · {formatRelativeTime(lastActivity)}
                                        </span>
                                        {u.lastDashboardName && (
                                          <span className="text-xs text-muted-foreground" data-testid={`text-user-last-dashboard-${u.id}`}>
                                            · {u.lastDashboardName}
                                          </span>
                                        )}
                                      </>
                                    ) : (
                                      <span className="text-xs text-muted-foreground" data-testid={`text-user-status-${u.id}`}>
                                        Sin actividad
                                      </span>
                                    )}
                                  </div>
                                  {u.role === "colaborador" && u.dashboardIds.length > 0 && (
                                    <div className="flex flex-wrap gap-1 mt-1.5">
                                      {u.dashboardIds.slice(0, 5).map(dashId => {
                                        const dashName = allDashboards.find(d => d.id === dashId)?.name || dashId;
                                        return (
                                          <Badge key={dashId} variant="outline" data-testid={`badge-dashboard-${dashId}`}>
                                            {dashName}
                                          </Badge>
                                        );
                                      })}
                                      {u.dashboardIds.length > 5 && (
                                        <Badge variant="outline">
                                          +{u.dashboardIds.length - 5}
                                        </Badge>
                                      )}
                                    </div>
                                  )}
                                </div>

                                <div className="flex items-center gap-1 shrink-0">
                                  <UserEditDialog user={u} allDashboards={allDashboards} onSave={() => refetch()} />
                                  <DeleteUserDialog user={u} currentUserId={user?.id || ""} onSuccess={() => refetch()} />
                                </div>
                              </div>
                            </CardContent>
                          </Card>
                        );
                      })}
                    </div>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <Card>
              <CardHeader className="text-center">
                <Search className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                <CardTitle>{searchQuery ? "Sin resultados" : "No hay usuarios"}</CardTitle>
                <CardDescription>
                  {searchQuery
                    ? `No se encontraron usuarios para "${searchQuery}".`
                    : "Aún no hay usuarios registrados en el sistema."}
                </CardDescription>
              </CardHeader>
            </Card>
          )}
        </div>
      </main>

      <footer className="border-t bg-white dark:bg-card">
        <div className="w-full px-6 lg:px-8 py-3">
          <p className="text-xs text-muted-foreground text-center">
            © 2026 Numaris. Todos los derechos reservados.
          </p>
        </div>
      </footer>
    </div>
  );
}
