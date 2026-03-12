import { useState, useEffect, useRef, useCallback, Fragment } from "react";
import { Link, useRoute } from "wouter";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { MultiSelect, type FilterMode } from "@/components/ui/multi-select";
import { useQuery } from "@tanstack/react-query";
import { AppHeader } from "@/components/app-header";
import { ArrowLeft, LayoutDashboard, DollarSign, Package, Calendar, TrendingUp, Target, Building2, UserPlus, ShieldCheck, RotateCcw, ArrowUp, ArrowDown, ShoppingCart, Receipt, MapPin, Wrench, Box, Truck, Satellite, Monitor, Users, CircleDot, Server, Briefcase, X, ChevronDown, ChevronLeft, ChevronRight, ChevronsDownUp, ChevronsUpDown, Info, Download, File, FileSpreadsheet, CalendarClock, Loader2, type LucideIcon } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, LabelList, ComposedChart, Line, ReferenceLine, ScatterChart, Scatter, ZAxis } from "recharts";
import iconTecnocontrol from "@assets/icono-tecnocontrol_1773095215869.png";
import iconEasytrack from "@assets/icono-easytrack_1773095248621.png";
import iconTraffilog from "@assets/Traffilog-icono-color_1773095267951.png";
import iconSfleet from "@assets/icono-sfleet-claro_1773095285491.png";

const MARCA_ICONS: Record<string, string> = {
  "Servicios Financieros y Flotas": iconTecnocontrol,
  "Distribución y Última Milla": iconEasytrack,
  "Transporte Pesado y Pasajeros": iconTraffilog,
  "Administración de Activos": iconSfleet,
};

interface FilterOptions {
  sector: string[];
  unidad_negocio: string[];
  responsable: string[];
  marca_numaris: string[];
  sub_sector: string[];
  subcategoria: string[];
  company_name: string[];
  team_comercial: string[];
}

interface Filters {
  sector: string[];
  unidad_negocio: string[];
  responsable: string[];
  marca_numaris: string[];
  company_name: string[];
  subcategoria: string[];
  team_comercial: string[];
}

interface FilterModes {
  sector: FilterMode;
  unidad_negocio: FilterMode;
  responsable: FilterMode;
  marca_numaris: FilterMode;
  company_name: FilterMode;
  subcategoria: FilterMode;
  team_comercial: FilterMode;
}

const defaultFilterModes: FilterModes = {
  sector: "include",
  unidad_negocio: "include",
  responsable: "include",
  marca_numaris: "include",
  company_name: "include",
  subcategoria: "include",
  team_comercial: "include",
};

interface Dashboard {
  id: string;
  moduleId: string;
  name: string;
  description: string | null;
  icon: string | null;
  order: string | null;
  embedUrl: string | null;
}

interface RevenueTotals {
  montoTotal: number;
  setupTotal: number;
  cuotasMonto: number;
  cuotasSetup: number;
  montoPercent: number | null;
  setupPercent: number | null;
}

interface ClientData {
  company_name: string;
  total_quantity: number;
  sub_total: number;
}

interface InvoiceData {
  fecha_emision: string;
  invoice_number: string;
  company_name: string;
  marca_numaris: string;
  total_quantity: number;
  sub_total: number;
  unidad_negocio: string;
  responsable: string;
}

interface UnassignedClientData {
  company_name: string;
  unidad_negocio: string;
  responsable: string;
  marca_numaris: string;
  sector: string;
  total_quantity: number;
  sub_total: number;
}

interface ResponsableData {
  responsable: string;
  setupFacturado: number;
  setupCuota: number;
  setupAvance: number | null;
  montoFacturado: number;
  montoCuota: number;
  montoAvance: number | null;
}

interface SectorData {
  sector: string;
  setupFacturado: number;
  setupCuota: number;
  setupAvance: number | null;
  montoFacturado: number;
  montoCuota: number;
  montoAvance: number | null;
}

interface SubSectorData {
  subSector: string;
  setupFacturado: number;
  setupCuota: number;
  setupAvance: number | null;
  montoFacturado: number;
  montoCuota: number;
  montoAvance: number | null;
}

interface CategoriaData {
  categoria: string;
  setupFacturado: number;
  setupCuota: number;
  setupAvance: number | null;
  montoFacturado: number;
  montoCuota: number;
  montoAvance: number | null;
}

interface MonthlyData {
  month: string;
  setupFacturado: number;
  setupCuota: number;
  montoFacturado: number;
  montoCuota: number;
}

type SetupSortKey = 'responsable' | 'setupFacturado' | 'setupCuota' | 'setupAvance';
type MontoSortKey = 'responsable' | 'montoFacturado' | 'montoCuota' | 'montoAvance';
type SectorSetupSortKey = 'sector' | 'setupFacturado' | 'setupCuota' | 'setupAvance';
type SectorMontoSortKey = 'sector' | 'montoFacturado' | 'montoCuota' | 'montoAvance';
type SubSectorSetupSortKey = 'subSector' | 'setupFacturado' | 'setupCuota' | 'setupAvance';
type SubSectorMontoSortKey = 'subSector' | 'montoFacturado' | 'montoCuota' | 'montoAvance';
type CategoriaSetupSortKey = 'categoria' | 'setupFacturado' | 'setupCuota' | 'setupAvance';
type CategoriaMontoSortKey = 'categoria' | 'montoFacturado' | 'montoCuota' | 'montoAvance';
type ClientSortKey = 'company_name' | 'total_quantity' | 'sub_total';
type InvoiceSortKey = 'fecha_emision' | 'invoice_number' | 'company_name' | 'marca_numaris' | 'total_quantity' | 'sub_total' | 'unidad_negocio' | 'responsable';
type UnassignedSortKey = 'company_name' | 'unidad_negocio' | 'responsable' | 'marca_numaris' | 'sector' | 'total_quantity' | 'sub_total';
type SortDir = 'asc' | 'desc';

function sortResponsable<T extends SetupSortKey | MontoSortKey>(
  data: ResponsableData[],
  key: T,
  dir: SortDir
): ResponsableData[] {
  return data.slice().sort((a, b) => {
    const aVal = a[key as keyof ResponsableData];
    const bVal = b[key as keyof ResponsableData];
    if (aVal == null && bVal == null) return 0;
    if (aVal == null) return 1;
    if (bVal == null) return -1;
    if (typeof aVal === 'string' && typeof bVal === 'string') {
      return dir === 'asc' ? aVal.localeCompare(bVal) : bVal.localeCompare(aVal);
    }
    return dir === 'asc' ? (aVal as number) - (bVal as number) : (bVal as number) - (aVal as number);
  });
}

function sortSector<T extends SectorSetupSortKey | SectorMontoSortKey>(
  data: SectorData[],
  key: T,
  dir: SortDir
): SectorData[] {
  return data.slice().sort((a, b) => {
    const aVal = a[key as keyof SectorData];
    const bVal = b[key as keyof SectorData];
    if (aVal == null && bVal == null) return 0;
    if (aVal == null) return 1;
    if (bVal == null) return -1;
    if (typeof aVal === 'string' && typeof bVal === 'string') {
      return dir === 'asc' ? aVal.localeCompare(bVal) : bVal.localeCompare(aVal);
    }
    return dir === 'asc' ? (aVal as number) - (bVal as number) : (bVal as number) - (aVal as number);
  });
}

function sortSubSector<T extends SubSectorSetupSortKey | SubSectorMontoSortKey>(
  data: SubSectorData[],
  key: T,
  dir: SortDir
): SubSectorData[] {
  return data.slice().sort((a, b) => {
    const aVal = a[key as keyof SubSectorData];
    const bVal = b[key as keyof SubSectorData];
    if (aVal == null && bVal == null) return 0;
    if (aVal == null) return 1;
    if (bVal == null) return -1;
    if (typeof aVal === 'string' && typeof bVal === 'string') {
      return dir === 'asc' ? aVal.localeCompare(bVal) : bVal.localeCompare(aVal);
    }
    return dir === 'asc' ? (aVal as number) - (bVal as number) : (bVal as number) - (aVal as number);
  });
}

function sortCategoria<T extends CategoriaSetupSortKey | CategoriaMontoSortKey>(
  data: CategoriaData[],
  key: T,
  dir: SortDir
): CategoriaData[] {
  return data.slice().sort((a, b) => {
    const aVal = a[key as keyof CategoriaData];
    const bVal = b[key as keyof CategoriaData];
    if (aVal == null && bVal == null) return 0;
    if (aVal == null) return 1;
    if (bVal == null) return -1;
    if (typeof aVal === 'string' && typeof bVal === 'string') {
      return dir === 'asc' ? aVal.localeCompare(bVal) : bVal.localeCompare(aVal);
    }
    return dir === 'asc' ? (aVal as number) - (bVal as number) : (bVal as number) - (aVal as number);
  });
}

function sortClients(
  data: ClientData[],
  key: ClientSortKey,
  dir: SortDir
): ClientData[] {
  return data.slice().sort((a, b) => {
    const aVal = a[key];
    const bVal = b[key];
    if (aVal == null && bVal == null) return 0;
    if (aVal == null) return 1;
    if (bVal == null) return -1;
    if (typeof aVal === 'string' && typeof bVal === 'string') {
      return dir === 'asc' ? aVal.localeCompare(bVal) : bVal.localeCompare(aVal);
    }
    return dir === 'asc' ? (aVal as number) - (bVal as number) : (bVal as number) - (aVal as number);
  });
}

function sortInvoices(
  data: InvoiceData[],
  key: InvoiceSortKey,
  dir: SortDir
): InvoiceData[] {
  return data.slice().sort((a, b) => {
    const aVal = a[key];
    const bVal = b[key];
    if (aVal == null && bVal == null) return 0;
    if (aVal == null) return 1;
    if (bVal == null) return -1;
    if (key === 'total_quantity' || key === 'sub_total') {
      return dir === 'asc' ? (Number(aVal) || 0) - (Number(bVal) || 0) : (Number(bVal) || 0) - (Number(aVal) || 0);
    }
    const aStr = String(aVal);
    const bStr = String(bVal);
    return dir === 'asc' ? aStr.localeCompare(bStr) : bStr.localeCompare(aStr);
  });
}

function sortUnassigned(
  data: UnassignedClientData[],
  key: UnassignedSortKey,
  dir: SortDir
): UnassignedClientData[] {
  return data.slice().sort((a, b) => {
    const aVal = a[key];
    const bVal = b[key];
    if (aVal == null && bVal == null) return 0;
    if (aVal == null) return 1;
    if (bVal == null) return -1;
    if (key === 'total_quantity' || key === 'sub_total') {
      return dir === 'asc' ? (Number(aVal) || 0) - (Number(bVal) || 0) : (Number(bVal) || 0) - (Number(aVal) || 0);
    }
    const aStr = String(aVal);
    const bStr = String(bVal);
    return dir === 'asc' ? aStr.localeCompare(bStr) : bStr.localeCompare(aStr);
  });
}

function exportInvoicesToCSV(data: InvoiceData[]) {
  const headers = ["Fecha Emisión", "No. Factura", "Cliente", "Unidad de Negocio", "Responsable", "Cantidad", "Subtotal"];
  const escapeCSV = (val: string) => {
    if (val.includes(",") || val.includes('"') || val.includes("\n")) {
      return `"${val.replace(/"/g, '""')}"`;
    }
    return val;
  };
  const rows = data.map(row => [
    row.fecha_emision ? new Date(row.fecha_emision + "T00:00:00").toLocaleDateString("es-MX", { day: "2-digit", month: "2-digit", year: "numeric" }) : "",
    row.invoice_number || "",
    row.company_name || "",
    row.unidad_negocio || "",
    row.responsable || "",
    String(Number(row.total_quantity) || 0),
    String(Number(row.sub_total) || 0),
  ].map(escapeCSV).join(","));

  const csv = "\uFEFF" + [headers.join(","), ...rows].join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  const today = new Date().toISOString().slice(0, 10);
  a.href = url;
  a.download = `ventas_factura_${today}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

async function exportInvoicesToExcel(data: InvoiceData[]) {
  const XLSX = await import("xlsx");
  const headers = ["Fecha Emisión", "No. Factura", "Cliente", "Unidad de Negocio", "Responsable", "Cantidad", "Subtotal"];
  const rows = data.map(row => [
    row.fecha_emision ? new Date(row.fecha_emision + "T00:00:00").toLocaleDateString("es-MX", { day: "2-digit", month: "2-digit", year: "numeric" }) : "",
    row.invoice_number || "",
    row.company_name || "",
    row.unidad_negocio || "",
    row.responsable || "",
    Number(row.total_quantity) || 0,
    Number(row.sub_total) || 0,
  ]);
  const ws = XLSX.utils.aoa_to_sheet([headers, ...rows]);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Ventas Factura");
  const today = new Date().toISOString().slice(0, 10);
  XLSX.writeFile(wb, `ventas_factura_${today}.xlsx`);
}

function exportBillsTotalToCSV(data: { fechaEmision: string | null; folioBill: string; vendorName: string; sucursalNumaris: string; dias: number; total: number; fechaPago: string | null }[]) {
  const headers = ["Fecha Emisión", "Folio", "Proveedor", "Sucursal", "Días", "Total", "Fecha Pago"];
  const escapeCSV = (val: string) => {
    if (val.includes(",") || val.includes('"') || val.includes("\n")) {
      return `"${val.replace(/"/g, '""')}"`;
    }
    return val;
  };
  const rows = data.map(row => [
    row.fechaEmision ? new Date(row.fechaEmision + "T00:00:00").toLocaleDateString("es-MX", { day: "2-digit", month: "2-digit", year: "numeric" }) : "",
    escapeCSV(row.folioBill || ""),
    escapeCSV(row.vendorName || ""),
    escapeCSV(row.sucursalNumaris || ""),
    String(row.dias),
    String(row.total || 0),
    row.fechaPago ? new Date(row.fechaPago + "T00:00:00").toLocaleDateString("es-MX", { day: "2-digit", month: "2-digit", year: "numeric" }) : "",
  ]);
  const csv = [headers.join(","), ...rows.map(r => r.join(","))].join("\n");
  const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  const today = new Date().toISOString().slice(0, 10);
  a.download = `dias_credito_pagadas_${today}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

async function exportBillsTotalToExcel(data: { fechaEmision: string | null; folioBill: string; vendorName: string; sucursalNumaris: string; dias: number; total: number; fechaPago: string | null }[]) {
  const XLSX = await import("xlsx");
  const headers = ["Fecha Emisión", "Folio", "Proveedor", "Sucursal", "Días", "Total", "Fecha Pago"];
  const rows = data.map(row => [
    row.fechaEmision ? new Date(row.fechaEmision + "T00:00:00").toLocaleDateString("es-MX", { day: "2-digit", month: "2-digit", year: "numeric" }) : "",
    row.folioBill || "",
    row.vendorName || "",
    row.sucursalNumaris || "",
    row.dias,
    row.total || 0,
    row.fechaPago ? new Date(row.fechaPago + "T00:00:00").toLocaleDateString("es-MX", { day: "2-digit", month: "2-digit", year: "numeric" }) : "",
  ]);
  const ws = XLSX.utils.aoa_to_sheet([headers, ...rows]);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Días Crédito Pagadas");
  const today = new Date().toISOString().slice(0, 10);
  XLSX.writeFile(wb, `dias_credito_pagadas_${today}.xlsx`);
}

function formatCurrency(value: number): string {
  return new Intl.NumberFormat('es-MX', {
    style: 'currency',
    currency: 'MXN',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(Math.round(value));
}

function formatNumber(value: number): string {
  return new Intl.NumberFormat('es-MX', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(Math.round(value));
}

type PeriodType = "this_cuatrimestre" | "ytd" | "this_month" | "last_month" | "custom";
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

function getCuatrimestreInfo(date: Date): { number: number; startMonth: number; endMonth: number; label: string } {
  const m = date.getMonth();
  const shortMonths = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"];
  if (m <= 3) {
    return { number: 1, startMonth: 0, endMonth: 3, label: `C1 (${shortMonths[0]}–${shortMonths[3]})` };
  } else if (m <= 7) {
    return { number: 2, startMonth: 4, endMonth: 7, label: `C2 (${shortMonths[4]}–${shortMonths[7]})` };
  } else {
    return { number: 3, startMonth: 8, endMonth: 11, label: `C3 (${shortMonths[8]}–${shortMonths[11]})` };
  }
}

function getPeriodOptions(): { id: PeriodType; label: string }[] {
  const now = new Date();
  const thisMonth = months[now.getMonth()].label;
  const thisYear = now.getFullYear();
  const cuatrimestre = getCuatrimestreInfo(now);
  
  return [
    { id: "this_cuatrimestre" as PeriodType, label: cuatrimestre.label },
    { id: "ytd" as PeriodType, label: `YTD ${thisYear}` },
    { id: "this_month" as PeriodType, label: `${thisMonth} ${thisYear}` },
  ];
}

const dashboardPages = [
  { id: "numaris" as DashboardPage, name: "Numaris", icon: Building2 },
  { id: "nuevos-negocios" as DashboardPage, name: "Nuevos Negocios", icon: UserPlus },
  { id: "postventa" as DashboardPage, name: "Postventa", icon: ShieldCheck },
];

function formatLocalDate(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function getDateRange(period: PeriodType): { startDate?: string; endDate?: string } {
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth();

  switch (period) {
    case "this_cuatrimestre": {
      const cuatri = getCuatrimestreInfo(now);
      const start = new Date(year, cuatri.startMonth, 1);
      const end = new Date(year, cuatri.endMonth + 1, 0);
      return {
        startDate: formatLocalDate(start),
        endDate: formatLocalDate(end),
      };
    }
    case "ytd": {
      const start = new Date(year, 0, 1);
      const end = new Date(year, month + 1, 0);
      return {
        startDate: formatLocalDate(start),
        endDate: formatLocalDate(end),
      };
    }
    case "this_month": {
      const start = new Date(year, month, 1);
      const end = new Date(year, month + 1, 0);
      return {
        startDate: formatLocalDate(start),
        endDate: formatLocalDate(end),
      };
    }
    case "last_month": {
      const start = new Date(year, month - 1, 1);
      const end = new Date(year, month, 0);
      return {
        startDate: formatLocalDate(start),
        endDate: formatLocalDate(end),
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
    startDate: formatLocalDate(start),
    endDate: formatLocalDate(end),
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

const monthShortLabels = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"];

function MonthGridSelector({
  popoverOpen,
  setPopoverOpen,
  customStartMonth,
  customStartYear,
  customEndMonth,
  customEndYear,
  setCustomStartMonth,
  setCustomStartYear,
  setCustomEndMonth,
  setCustomEndYear,
  period,
  setPeriod,
  activeClassName,
  inactiveClassName,
  triggerVariant = "ghost",
  testIdPrefix = "",
  accentColor = "#00244f",
}: {
  popoverOpen: boolean;
  setPopoverOpen: (open: boolean) => void;
  customStartMonth: number;
  customStartYear: number;
  customEndMonth: number;
  customEndYear: number;
  setCustomStartMonth: (m: number) => void;
  setCustomStartYear: (y: number) => void;
  setCustomEndMonth: (m: number) => void;
  setCustomEndYear: (y: number) => void;
  period: string;
  setPeriod: (p: any) => void;
  activeClassName: string;
  inactiveClassName: string;
  triggerVariant?: "ghost" | "outline";
  testIdPrefix?: string;
  accentColor?: string;
}) {
  const [gridYear, setGridYear] = useState(customStartYear);
  const [selectionState, setSelectionState] = useState<"idle" | "start_selected">("idle");
  const [tempStart, setTempStart] = useState<{ month: number; year: number } | null>(null);

  useEffect(() => {
    if (popoverOpen) {
      setGridYear(customStartYear);
      setSelectionState("idle");
      setTempStart(null);
    }
  }, [popoverOpen, customStartYear]);

  const applySelection = (sm: number, sy: number, em: number, ey: number) => {
    setCustomStartMonth(sm);
    setCustomStartYear(sy);
    setCustomEndMonth(em);
    setCustomEndYear(ey);
    setPeriod("custom");
    setSelectionState("idle");
    setTempStart(null);
    setPopoverOpen(false);
  };

  const handleMonthClick = (monthIndex: number) => {
    if (selectionState === "idle") {
      setTempStart({ month: monthIndex, year: gridYear });
      setSelectionState("start_selected");
    } else if (selectionState === "start_selected" && tempStart) {
      const startVal = tempStart.year * 12 + tempStart.month;
      const endVal = gridYear * 12 + monthIndex;

      if (startVal === endVal) {
        applySelection(monthIndex, gridYear, monthIndex, gridYear);
      } else if (endVal > startVal) {
        applySelection(tempStart.month, tempStart.year, monthIndex, gridYear);
      } else {
        applySelection(monthIndex, gridYear, tempStart.month, tempStart.year);
      }
    }
  };

  const getMonthState = (monthIndex: number) => {
    const val = gridYear * 12 + monthIndex;

    if (selectionState === "start_selected" && tempStart) {
      const startVal = tempStart.year * 12 + tempStart.month;
      if (val === startVal) return "start";
      return "none";
    }

    if (period === "custom") {
      const startVal = customStartYear * 12 + customStartMonth;
      const endVal = customEndYear * 12 + customEndMonth;
      if (val === startVal && val === endVal) return "single";
      if (val === startVal) return "start";
      if (val === endVal) return "end";
      if (val > startVal && val < endVal) return "in_range";
    }

    return "none";
  };

  const handleClear = () => {
    setSelectionState("idle");
    setTempStart(null);
  };

  return (
    <Popover open={popoverOpen} onOpenChange={setPopoverOpen}>
      <PopoverTrigger asChild>
        <Button
          variant={triggerVariant}
          size="sm"
          className={`gap-1.5 ${period === "custom" ? activeClassName : inactiveClassName}`}
          data-testid={`${testIdPrefix}period-custom`}
        >
          <Calendar className="h-3.5 w-3.5" />
          {period === "custom"
            ? formatMonthRange(customStartMonth, customStartYear, customEndMonth, customEndYear)
            : "Personalizado"
          }
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-[280px] p-0" align="end">
        <div className="p-3">
          <div className="flex items-center justify-between mb-3">
            <Button
              variant="ghost"
              size="icon"
              className="h-7 w-7"
              style={{ color: accentColor }}
              onClick={() => setGridYear(gridYear - 1)}
              data-testid={`${testIdPrefix}month-grid-prev-year`}
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <span className="text-sm font-semibold" style={{ color: accentColor }} data-testid={`${testIdPrefix}month-grid-year`}>{gridYear}</span>
            <Button
              variant="ghost"
              size="icon"
              className="h-7 w-7"
              style={{ color: accentColor }}
              onClick={() => setGridYear(gridYear + 1)}
              data-testid={`${testIdPrefix}month-grid-next-year`}
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>

          <div className="mb-2 px-1">
            <span className="text-xs" style={{ color: `${accentColor}99` }}>Selecciona un mes o un rango de meses</span>
          </div>

          <div className="grid grid-cols-3 gap-1">
            {monthShortLabels.map((label, idx) => {
              const state = getMonthState(idx);
              const isSelected = state === "single" || state === "start" || state === "end";
              const isInRange = state === "in_range";

              return (
                <button
                  key={idx}
                  className={`h-8 text-xs font-medium rounded-md transition-colors cursor-pointer ${isSelected ? "text-white" : ""}`}
                  style={
                    isSelected
                      ? { backgroundColor: accentColor, color: "white" }
                      : isInRange
                      ? { backgroundColor: `${accentColor}1A`, color: accentColor }
                      : { color: `${accentColor}CC` }
                  }
                  onMouseEnter={(e) => { if (!isSelected && !isInRange) e.currentTarget.style.backgroundColor = `${accentColor}14`; }}
                  onMouseLeave={(e) => { if (!isSelected && !isInRange) e.currentTarget.style.backgroundColor = ""; }}
                  onClick={() => handleMonthClick(idx)}
                  data-testid={`${testIdPrefix}month-grid-${idx}`}
                >
                  {label}
                </button>
              );
            })}
          </div>

          {period === "custom" && selectionState === "idle" && (
            <div className="mt-2 pt-2 px-1" style={{ borderTop: `1px solid ${accentColor}1A` }}>
              <span className="text-xs" style={{ color: `${accentColor}99` }}>
                {formatMonthRange(customStartMonth, customStartYear, customEndMonth, customEndYear)}
              </span>
            </div>
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}

interface RevenueSetupDashboardProps {
  dashboardName: string;
}

const MARCA_NUMARIS_OPTIONS = ["Servicios Financieros y Flotas", "Distribución y Última Milla", "Administración de Activos", "Sin asignar"];
const UNIDAD_NEGOCIO_OPTIONS = ["Nuevos Negocios", "Postventa"];
const SECTOR_OPTIONS = ["Transporte Pesado", "Logística y Distribución", "Movilidad", "Servicios Financieros", "Integradores de Servicio", "Sin asignar"];

const defaultFilters: Filters = {
  sector: [],
  unidad_negocio: [],
  responsable: [],
  marca_numaris: [],
  company_name: [],
  subcategoria: [],
  team_comercial: [],
};

function RevenueSetupDashboard({ dashboardName }: RevenueSetupDashboardProps) {
  const now = new Date();
  const [period, setPeriod] = useState<PeriodType>("this_cuatrimestre");
  const [activePage, setActivePageState] = useState<DashboardPage>(() => {
    const params = new URLSearchParams(window.location.search);
    const tab = params.get("tab");
    if (tab === "nuevos-negocios" || tab === "postventa") return tab;
    return "numaris";
  });
  const setActivePage = (page: DashboardPage) => {
    setActivePageState(page);
    const url = new URL(window.location.href);
    if (page === "numaris") {
      url.searchParams.delete("tab");
    } else {
      url.searchParams.set("tab", page);
    }
    window.history.replaceState({}, "", url.toString());
  };
  const [filters, setFilters] = useState<Filters>(defaultFilters);
  const [filterModes, setFilterModes] = useState<FilterModes>({ ...defaultFilterModes });
  const [debouncedFilters, setDebouncedFilters] = useState<Filters>(defaultFilters);
  const [debouncedFilterModes, setDebouncedFilterModes] = useState<FilterModes>({ ...defaultFilterModes });
  const debounceTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const effectiveFilterModes: FilterModes = {
    marca_numaris: filters.marca_numaris.length > 0 ? filterModes.marca_numaris : "include",
    unidad_negocio: filters.unidad_negocio.length > 0 ? filterModes.unidad_negocio : "include",
    sector: filters.sector.length > 0 ? filterModes.sector : "include",
    responsable: filters.responsable.length > 0 ? filterModes.responsable : "include",
    company_name: filters.company_name.length > 0 ? filterModes.company_name : "include",
    subcategoria: filters.subcategoria.length > 0 ? filterModes.subcategoria : "include",
    team_comercial: filters.team_comercial.length > 0 ? filterModes.team_comercial : "include",
  };

  useEffect(() => {
    if (debounceTimer.current) clearTimeout(debounceTimer.current);
    debounceTimer.current = setTimeout(() => {
      setDebouncedFilters(filters);
      setDebouncedFilterModes(effectiveFilterModes);
    }, 400);
    return () => { if (debounceTimer.current) clearTimeout(debounceTimer.current); };
  }, [filters, effectiveFilterModes.marca_numaris, effectiveFilterModes.unidad_negocio, effectiveFilterModes.sector, effectiveFilterModes.responsable]);

  const [customStartMonth, setCustomStartMonth] = useState<number>(now.getMonth());
  const [customStartYear, setCustomStartYear] = useState<number>(now.getFullYear());
  const [customEndMonth, setCustomEndMonth] = useState<number>(now.getMonth());
  const [customEndYear, setCustomEndYear] = useState<number>(now.getFullYear());
  const [popoverOpen, setPopoverOpen] = useState(false);
  const [setupSort, setSetupSort] = useState<{ key: SetupSortKey; dir: SortDir }>({ key: 'setupFacturado', dir: 'desc' });
  const [montoSort, setMontoSort] = useState<{ key: MontoSortKey; dir: SortDir }>({ key: 'montoFacturado', dir: 'desc' });
  const [sectorSetupSort, setSectorSetupSort] = useState<{ key: SectorSetupSortKey; dir: SortDir }>({ key: 'setupFacturado', dir: 'desc' });
  const [sectorMontoSort, setSectorMontoSort] = useState<{ key: SectorMontoSortKey; dir: SortDir }>({ key: 'montoFacturado', dir: 'desc' });
  const [subSectorSetupSort, setSubSectorSetupSort] = useState<{ key: SubSectorSetupSortKey; dir: SortDir }>({ key: 'setupFacturado', dir: 'desc' });
  const [subSectorMontoSort, setSubSectorMontoSort] = useState<{ key: SubSectorMontoSortKey; dir: SortDir }>({ key: 'montoFacturado', dir: 'desc' });
  const [categoriaSetupSort, setCategoriaSetupSort] = useState<{ key: CategoriaSetupSortKey; dir: SortDir }>({ key: 'categoria', dir: 'asc' });
  const [categoriaMontoSort, setCategoriaMontoSort] = useState<{ key: CategoriaMontoSortKey; dir: SortDir }>({ key: 'categoria', dir: 'asc' });
  const [clientSort, setClientSort] = useState<{ key: ClientSortKey; dir: SortDir }>({ key: 'total_quantity', dir: 'desc' });
  const [invoiceSort, setInvoiceSort] = useState<{ key: InvoiceSortKey; dir: SortDir }>({ key: 'fecha_emision', dir: 'desc' });
  const [unassignedSort, setUnassignedSort] = useState<{ key: UnassignedSortKey; dir: SortDir }>({ key: 'sub_total', dir: 'desc' });
  const [selectedClient, setSelectedClient] = useState<string | null>(null);
  const [revenueChartPeriod, setRevenueChartPeriod] = useState<"cuatrimestre" | "year" | "13m">("cuatrimestre");
  
  const customRange = getMonthDateRange(customStartMonth, customStartYear, customEndMonth, customEndYear);
  const dateRange = period === "custom" 
    ? customRange
    : getDateRange(period);

  const effectiveUnidadNegocio = activePage === "nuevos-negocios"
    ? ["Nuevos Negocios"]
    : activePage === "postventa"
    ? ["Postventa"]
    : debouncedFilters.unidad_negocio;

  const appendFilterParams = (params: URLSearchParams, includeDate = true) => {
    if (includeDate && dateRange.startDate) params.set("startDate", dateRange.startDate);
    if (includeDate && dateRange.endDate) params.set("endDate", dateRange.endDate);
    if (debouncedFilters.marca_numaris.length > 0) {
      params.set("marca_numaris", debouncedFilters.marca_numaris.join(","));
      if (debouncedFilterModes.marca_numaris === "exclude") params.set("marca_numaris_mode", "exclude");
    }
    if (effectiveUnidadNegocio.length > 0) {
      params.set("unidad_negocio", effectiveUnidadNegocio.join(","));
      if (debouncedFilterModes.unidad_negocio === "exclude" && activePage === "numaris") params.set("unidad_negocio_mode", "exclude");
    }
    if (debouncedFilters.sector.length > 0) {
      params.set("sector", debouncedFilters.sector.join(","));
      if (debouncedFilterModes.sector === "exclude") params.set("sector_mode", "exclude");
    }
    if (debouncedFilters.responsable.length > 0) {
      params.set("responsable", debouncedFilters.responsable.join(","));
      if (debouncedFilterModes.responsable === "exclude") params.set("responsable_mode", "exclude");
    }
    if (debouncedFilters.company_name.length > 0) {
      params.set("company_name", debouncedFilters.company_name.join(","));
      if (debouncedFilterModes.company_name === "exclude") params.set("company_name_mode", "exclude");
    }
    if (debouncedFilters.subcategoria.length > 0) {
      params.set("subcategoria", debouncedFilters.subcategoria.join(","));
      if (debouncedFilterModes.subcategoria === "exclude") params.set("subcategoria_mode", "exclude");
    }
    if (debouncedFilters.team_comercial.length > 0) {
      params.set("team_comercial", debouncedFilters.team_comercial.join(","));
      if (debouncedFilterModes.team_comercial === "exclude") params.set("team_comercial_mode", "exclude");
    }
  };

  const filterQueryParams = new URLSearchParams();
  appendFilterParams(filterQueryParams);
  const filterQueryString = filterQueryParams.toString();

  const filtersInitialized = useRef(false);

  const { data: allFilterOptions } = useQuery<FilterOptions>({
    queryKey: ["/api/revenue/filter-options-baseline"],
    queryFn: async () => {
      const res = await fetch("/api/revenue/filter-options", { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch filter options");
      return res.json();
    },
    staleTime: 5 * 60 * 1000,
  });

  const { data: filterOptions } = useQuery<FilterOptions>({
    queryKey: ["/api/revenue/filter-options", debouncedFilters, debouncedFilterModes, dateRange, activePage],
    queryFn: async () => {
      const url = filterQueryString ? `/api/revenue/filter-options?${filterQueryString}` : "/api/revenue/filter-options";
      const res = await fetch(url, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch filter options");
      return res.json();
    },
    staleTime: 2 * 60 * 1000,
  });

  useEffect(() => {
    if (allFilterOptions && !filtersInitialized.current) {
      filtersInitialized.current = true;
    }
  }, [allFilterOptions]);

  const queryParams = new URLSearchParams();
  appendFilterParams(queryParams);
  const queryString = queryParams.toString();

  const { data: totals, isLoading } = useQuery<RevenueTotals>({
    queryKey: ["/api/revenue/totals", period, debouncedFilters, debouncedFilterModes, customStartMonth, customStartYear, customEndMonth, customEndYear, activePage],
    queryFn: async () => {
      const url = queryString ? `/api/revenue/totals?${queryString}` : "/api/revenue/totals";
      const res = await fetch(url, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch revenue totals");
      return res.json();
    },
  });

  const { data: byResponsable, isLoading: isLoadingResponsable } = useQuery<ResponsableData[]>({
    queryKey: ["/api/revenue/by-responsable", period, debouncedFilters, debouncedFilterModes, customStartMonth, customStartYear, customEndMonth, customEndYear, activePage],
    queryFn: async () => {
      const url = queryString ? `/api/revenue/by-responsable?${queryString}` : "/api/revenue/by-responsable";
      const res = await fetch(url, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch by responsable");
      return res.json();
    },
  });

  const { data: bySector, isLoading: isLoadingSector } = useQuery<SectorData[]>({
    queryKey: ["/api/revenue/by-sector", period, debouncedFilters, debouncedFilterModes, customStartMonth, customStartYear, customEndMonth, customEndYear, activePage],
    queryFn: async () => {
      const url = queryString ? `/api/revenue/by-sector?${queryString}` : "/api/revenue/by-sector";
      const res = await fetch(url, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch by sector");
      return res.json();
    },
  });

  const { data: bySubSector, isLoading: isLoadingSubSector } = useQuery<SubSectorData[]>({
    queryKey: ["/api/revenue/by-sub-sector", period, debouncedFilters, debouncedFilterModes, customStartMonth, customStartYear, customEndMonth, customEndYear, activePage],
    queryFn: async () => {
      const url = queryString ? `/api/revenue/by-sub-sector?${queryString}` : "/api/revenue/by-sub-sector";
      const res = await fetch(url, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch by sub-sector");
      return res.json();
    },
  });

  const { data: byCategoria, isLoading: isLoadingCategoria } = useQuery<CategoriaData[]>({
    queryKey: ["/api/revenue/by-categoria", period, debouncedFilters, debouncedFilterModes, customStartMonth, customStartYear, customEndMonth, customEndYear, activePage],
    queryFn: async () => {
      const url = queryString ? `/api/revenue/by-categoria?${queryString}` : "/api/revenue/by-categoria";
      const res = await fetch(url, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch by categoria");
      return res.json();
    },
  });

  const monthlyFilterParams = new URLSearchParams();
  appendFilterParams(monthlyFilterParams, false);
  monthlyFilterParams.set("chartPeriod", revenueChartPeriod);
  const monthlyQueryString = monthlyFilterParams.toString();

  const { data: monthlyData, isLoading: isLoadingMonthly } = useQuery<MonthlyData[]>({
    queryKey: ["/api/revenue/monthly", debouncedFilters, debouncedFilterModes, revenueChartPeriod, activePage],
    queryFn: async () => {
      const url = `/api/revenue/monthly?${monthlyQueryString}`;
      const res = await fetch(url, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch monthly data");
      return res.json();
    },
  });

  const { data: clients, isLoading: isLoadingClients } = useQuery<ClientData[]>({
    queryKey: ["/api/revenue/clients", period, debouncedFilters, debouncedFilterModes, customStartMonth, customStartYear, customEndMonth, customEndYear, activePage],
    queryFn: async () => {
      const url = queryString ? `/api/revenue/clients?${queryString}` : "/api/revenue/clients";
      const res = await fetch(url, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch clients");
      return res.json();
    },
  });

  const invoiceQueryParams = new URLSearchParams(queryString);
  if (selectedClient) invoiceQueryParams.set("company_name", selectedClient);
  const invoiceQueryString = invoiceQueryParams.toString();

  const { data: invoices, isLoading: isLoadingInvoices } = useQuery<InvoiceData[]>({
    queryKey: ["/api/revenue/invoices", period, debouncedFilters, debouncedFilterModes, customStartMonth, customStartYear, customEndMonth, customEndYear, activePage, selectedClient],
    queryFn: async () => {
      const url = invoiceQueryString ? `/api/revenue/invoices?${invoiceQueryString}` : "/api/revenue/invoices";
      const res = await fetch(url, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch invoices");
      return res.json();
    },
  });

  const unassignedQueryParams = new URLSearchParams();
  appendFilterParams(unassignedQueryParams);
  const unassignedQueryString = unassignedQueryParams.toString();

  const { data: unassignedClients, isLoading: isLoadingUnassigned } = useQuery<UnassignedClientData[]>({
    queryKey: ["/api/revenue/unassigned-clients", period, debouncedFilters.sector, debouncedFilters.marca_numaris, debouncedFilterModes, effectiveUnidadNegocio, customStartMonth, customStartYear, customEndMonth, customEndYear, activePage],
    queryFn: async () => {
      const url = unassignedQueryString ? `/api/revenue/unassigned-clients?${unassignedQueryString}` : "/api/revenue/unassigned-clients";
      const res = await fetch(url, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch unassigned clients");
      return res.json();
    },
    enabled: activePage === "nuevos-negocios",
  });

  const handleFilterChange = (key: keyof Filters, values: string[]) => {
    setFilters(prev => ({ ...prev, [key]: values }));
  };

  const handleFilterModeChange = (key: keyof FilterModes, mode: FilterMode) => {
    setFilterModes(prev => ({ ...prev, [key]: mode }));
    if (filters[key].length > 0) {
      setFilters(prev => ({ ...prev, [key]: [] }));
    }
  };

  const hasActiveFilters = filters.marca_numaris.length > 0 ||
    filters.unidad_negocio.length > 0 ||
    filters.sector.length > 0 ||
    filters.responsable.length > 0 ||
    filters.company_name.length > 0 ||
    filters.subcategoria.length > 0 ||
    filters.team_comercial.length > 0 ||
    filterModes.marca_numaris === "exclude" ||
    filterModes.unidad_negocio === "exclude" ||
    filterModes.sector === "exclude" ||
    filterModes.responsable === "exclude" ||
    filterModes.company_name === "exclude" ||
    filterModes.subcategoria === "exclude" ||
    filterModes.team_comercial === "exclude";

  const clearAllFilters = () => {
    setFilters({ ...defaultFilters });
    setFilterModes({ ...defaultFilterModes });
    setDebouncedFilters({ ...defaultFilters });
    setDebouncedFilterModes({ ...defaultFilterModes });
    if (debounceTimer.current) clearTimeout(debounceTimer.current);
  };

  const isSubPage = activePage === "nuevos-negocios" || activePage === "postventa";
  const pageLabel = activePage === "nuevos-negocios" ? "Nuevos Negocios" : activePage === "postventa" ? "Postventa" : "Numaris";

  const renderFilterRow = (suffix: string) => (
    <div className="space-y-3">
      <div className="flex flex-col md:flex-row gap-3">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 flex-1">
          <MultiSelect
            options={MARCA_NUMARIS_OPTIONS}
            allOptions={MARCA_NUMARIS_OPTIONS}
            selected={filters.marca_numaris}
            onChange={(values) => handleFilterChange("marca_numaris", values)}
            placeholder="Marca Numaris"
            searchPlaceholder="Buscar marca..."
            className="text-[#013668] !border-[#013668]/30 hover:bg-[#013668]/10 hover:text-[#013668] [&_span]:text-[#013668]/70 [&_.lucide-chevrons-up-down]:text-[#013668]/60"
            data-testid={`filter-marca-numaris-${suffix}`}
            filterMode={filterModes.marca_numaris}
            onFilterModeChange={(mode) => handleFilterModeChange("marca_numaris", mode)}
          />
          {!isSubPage && (
            <MultiSelect
              options={UNIDAD_NEGOCIO_OPTIONS}
              allOptions={UNIDAD_NEGOCIO_OPTIONS}
              selected={filters.unidad_negocio}
              onChange={(values) => handleFilterChange("unidad_negocio", values)}
              placeholder="Unidad de Negocio"
              searchPlaceholder="Buscar unidad..."
              className="text-[#013668] !border-[#013668]/30 hover:bg-[#013668]/10 hover:text-[#013668] [&_span]:text-[#013668]/70 [&_.lucide-chevrons-up-down]:text-[#013668]/60"
              data-testid={`filter-unidad-negocio-${suffix}`}
              filterMode={filterModes.unidad_negocio}
              onFilterModeChange={(mode) => handleFilterModeChange("unidad_negocio", mode)}
            />
          )}
          {isSubPage && (
            <MultiSelect
              options={filterOptions?.company_name || []}
              allOptions={allFilterOptions?.company_name || []}
              selected={filters.company_name}
              onChange={(values) => handleFilterChange("company_name", values)}
              placeholder="Cliente"
              searchPlaceholder="Buscar cliente..."
              popoverClassName="max-w-[400px]"
              className="text-[#013668] !border-[#013668]/30 hover:bg-[#013668]/10 hover:text-[#013668] [&_span]:text-[#013668]/70 [&_.lucide-chevrons-up-down]:text-[#013668]/60"
              data-testid={`filter-company-name-sub-${suffix}`}
              filterMode={filterModes.company_name}
              onFilterModeChange={(mode) => handleFilterModeChange("company_name", mode)}
            />
          )}
          {activePage === "nuevos-negocios" && (
            <MultiSelect
              options={filterOptions?.team_comercial || []}
              allOptions={allFilterOptions?.team_comercial || []}
              selected={filters.team_comercial}
              onChange={(values) => handleFilterChange("team_comercial", values)}
              placeholder="Team Comercial"
              searchPlaceholder="Buscar team..."
              className="text-[#013668] !border-[#013668]/30 hover:bg-[#013668]/10 hover:text-[#013668] [&_span]:text-[#013668]/70 [&_.lucide-chevrons-up-down]:text-[#013668]/60"
              data-testid={`filter-team-comercial-${suffix}`}
              filterMode={filterModes.team_comercial}
              onFilterModeChange={(mode) => handleFilterModeChange("team_comercial", mode)}
            />
          )}
          {activePage === "postventa" && (
            <MultiSelect
              options={SECTOR_OPTIONS}
              allOptions={SECTOR_OPTIONS}
              selected={filters.sector}
              onChange={(values) => handleFilterChange("sector", values)}
              placeholder="Sector"
              searchPlaceholder="Buscar sector..."
              popoverClassName="max-w-[300px]"
              className="text-[#013668] !border-[#013668]/30 hover:bg-[#013668]/10 hover:text-[#013668] [&_span]:text-[#013668]/70 [&_.lucide-chevrons-up-down]:text-[#013668]/60"
              data-testid={`filter-sector-pv-${suffix}`}
              filterMode={filterModes.sector}
              onFilterModeChange={(mode) => handleFilterModeChange("sector", mode)}
            />
          )}
          {!isSubPage && (
            <MultiSelect
              options={filterOptions?.company_name || []}
              allOptions={allFilterOptions?.company_name || []}
              selected={filters.company_name}
              onChange={(values) => handleFilterChange("company_name", values)}
              placeholder="Cliente"
              searchPlaceholder="Buscar cliente..."
              popoverClassName="max-w-[400px]"
              className="text-[#013668] !border-[#013668]/30 hover:bg-[#013668]/10 hover:text-[#013668] [&_span]:text-[#013668]/70 [&_.lucide-chevrons-up-down]:text-[#013668]/60"
              data-testid={`filter-company-name-${suffix}`}
              filterMode={filterModes.company_name}
              onFilterModeChange={(mode) => handleFilterModeChange("company_name", mode)}
            />
          )}
          <MultiSelect
            options={filterOptions?.responsable || []}
            allOptions={allFilterOptions?.responsable || []}
            selected={filters.responsable}
            onChange={(values) => handleFilterChange("responsable", values)}
            placeholder="Responsable"
            searchPlaceholder="Buscar responsable..."
            className="text-[#013668] !border-[#013668]/30 hover:bg-[#013668]/10 hover:text-[#013668] [&_span]:text-[#013668]/70 [&_.lucide-chevrons-up-down]:text-[#013668]/60"
            data-testid={`filter-responsable-${suffix}`}
            filterMode={filterModes.responsable}
            onFilterModeChange={(mode) => handleFilterModeChange("responsable", mode)}
          />
        </div>
        <Button
          variant="ghost"
          size="sm"
          onClick={clearAllFilters}
          disabled={!hasActiveFilters}
          className="gap-1.5 text-muted-foreground hover:text-foreground shrink-0"
          data-testid={`button-clear-filters-${suffix}`}
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Limpiar
        </Button>
      </div>
      {activePage !== "postventa" && (
        <div className="flex flex-col md:flex-row gap-3">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 flex-1">
            <MultiSelect
              options={SECTOR_OPTIONS}
              allOptions={SECTOR_OPTIONS}
              selected={filters.sector}
              onChange={(values) => handleFilterChange("sector", values)}
              placeholder="Sector"
              searchPlaceholder="Buscar sector..."
              popoverClassName="max-w-[300px]"
              className="text-[#013668] !border-[#013668]/30 hover:bg-[#013668]/10 hover:text-[#013668] [&_span]:text-[#013668]/70 [&_.lucide-chevrons-up-down]:text-[#013668]/60"
              data-testid={`filter-sector-${suffix}`}
              filterMode={filterModes.sector}
              onFilterModeChange={(mode) => handleFilterModeChange("sector", mode)}
            />
            <MultiSelect
              options={filterOptions?.subcategoria || []}
              allOptions={allFilterOptions?.subcategoria || []}
              selected={filters.subcategoria}
              onChange={(values) => handleFilterChange("subcategoria", values)}
              placeholder="Categoría"
              searchPlaceholder="Buscar categoría..."
              className="text-[#013668] !border-[#013668]/30 hover:bg-[#013668]/10 hover:text-[#013668] [&_span]:text-[#013668]/70 [&_.lucide-chevrons-up-down]:text-[#013668]/60"
              data-testid={`filter-subcategoria-${suffix}`}
              filterMode={filterModes.subcategoria}
              onFilterModeChange={(mode) => handleFilterModeChange("subcategoria", mode)}
            />
          </div>
        </div>
      )}
    </div>
  );

  const renderPageContent = () => {
        return (
          <div className="space-y-6">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
              <h1 
                className="text-3xl lg:text-4xl tracking-tight text-[#013668]"
                style={{ fontFamily: "'Inter', sans-serif" }}
                data-testid="text-dashboard-title"
              >
                Ventas Setup <span className="font-bold">{pageLabel}</span>
              </h1>
              
              <div className="flex items-center gap-2">
                {getPeriodOptions().map((opt) => (
                  <Button
                    key={opt.id}
                    variant="outline"
                    size="sm"
                    onClick={() => setPeriod(opt.id)}
                    className={period === opt.id ? "bg-[#013668] text-white border-[#013668] hover:bg-[#013668]/90 hover:text-white" : ""}
                    data-testid={`period-${opt.id}`}
                  >
                    {opt.label}
                  </Button>
                ))}
                
                <MonthGridSelector
                  popoverOpen={popoverOpen}
                  setPopoverOpen={setPopoverOpen}
                  customStartMonth={customStartMonth}
                  customStartYear={customStartYear}
                  customEndMonth={customEndMonth}
                  customEndYear={customEndYear}
                  setCustomStartMonth={setCustomStartMonth}
                  setCustomStartYear={setCustomStartYear}
                  setCustomEndMonth={setCustomEndMonth}
                  setCustomEndYear={setCustomEndYear}
                  period={period}
                  setPeriod={setPeriod}
                  activeClassName="bg-[#013668] text-white border-[#013668] hover:bg-[#013668]/90 hover:text-white"
                  inactiveClassName=""
                  triggerVariant="outline"
                  testIdPrefix="rev-"
                  accentColor="#013668"
                />
              </div>
            </div>

            {renderFilterRow("top")}

            {isLoading ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <Card>
                  <CardContent className="p-6">
                    <Skeleton className="h-4 w-32 mb-4" />
                    <Skeleton className="h-10 w-48 mb-6" />
                    <Skeleton className="h-3 w-full mb-4" />
                    <Skeleton className="h-4 w-40" />
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="p-6">
                    <Skeleton className="h-4 w-32 mb-4" />
                    <Skeleton className="h-10 w-48 mb-6" />
                    <Skeleton className="h-3 w-full mb-4" />
                    <Skeleton className="h-4 w-40" />
                  </CardContent>
                </Card>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <Card data-testid="card-setup-total">
                  <CardContent className="p-3">
                    <p className="text-xl font-bold text-[#013668] mb-2" data-testid="label-setup-total">Setup</p>

                    <div className="flex items-end justify-between gap-4 mb-3">
                      <div>
                        <p className="text-xs text-muted-foreground mb-0.5">Facturado</p>
                        <p className="text-3xl font-bold tracking-tight text-foreground" data-testid="text-setup-total">
                          {formatNumber(totals?.setupTotal || 0)}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-xs text-muted-foreground mb-0.5">Cuota</p>
                        <p className="text-xl font-semibold text-muted-foreground" data-testid="text-setup-cuota">
                          {formatNumber(totals?.cuotasSetup || 0)}
                        </p>
                      </div>
                    </div>

                    <div className="space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-medium text-muted-foreground">Avance</span>
                        <span className={`text-sm font-bold ${totals?.setupPercent == null ? 'text-muted-foreground' : totals.setupPercent >= 100 ? 'text-green-600' : totals.setupPercent >= 75 ? 'text-yellow-600' : 'text-red-500'}`} data-testid="text-setup-percent">
                          {totals?.setupPercent == null ? '-' : `${totals.setupPercent.toFixed(1)}%`}
                        </span>
                      </div>
                      <div className="h-3 w-full rounded-full bg-muted overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-500 ${totals?.setupPercent == null ? 'bg-muted' : totals.setupPercent >= 100 ? 'bg-green-500' : totals.setupPercent >= 75 ? 'bg-yellow-500' : 'bg-red-400'}`}
                          style={{ width: `${totals?.setupPercent == null ? 0 : Math.min(totals.setupPercent, 100)}%` }}
                          data-testid="bar-setup-progress"
                        />
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card data-testid="card-monto-total">
                  <CardContent className="p-3">
                    <p className="text-xl font-bold text-[#013668] mb-2" data-testid="label-monto-total">Monto Total</p>

                    <div className="flex items-end justify-between gap-4 mb-3">
                      <div>
                        <p className="text-xs text-muted-foreground mb-0.5">Facturado</p>
                        <p className="text-3xl font-bold tracking-tight text-foreground" data-testid="text-monto-total">
                          {formatCurrency(totals?.montoTotal || 0)}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-xs text-muted-foreground mb-0.5">Cuota</p>
                        <p className="text-xl font-semibold text-muted-foreground" data-testid="text-monto-cuota">
                          {formatCurrency(totals?.cuotasMonto || 0)}
                        </p>
                      </div>
                    </div>

                    <div className="space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-medium text-muted-foreground">Avance</span>
                        <span className={`text-sm font-bold ${totals?.montoPercent == null ? 'text-muted-foreground' : totals.montoPercent >= 100 ? 'text-green-600' : totals.montoPercent >= 75 ? 'text-yellow-600' : 'text-red-500'}`} data-testid="text-monto-percent">
                          {totals?.montoPercent == null ? '-' : `${totals.montoPercent.toFixed(1)}%`}
                        </span>
                      </div>
                      <div className="h-3 w-full rounded-full bg-muted overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-500 ${totals?.montoPercent == null ? 'bg-muted' : totals.montoPercent >= 100 ? 'bg-green-500' : totals.montoPercent >= 75 ? 'bg-yellow-500' : 'bg-red-400'}`}
                          style={{ width: `${totals?.montoPercent == null ? 0 : Math.min(totals.montoPercent, 100)}%` }}
                          data-testid="bar-monto-progress"
                        />
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
            )}

            {activePage !== "numaris" && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Card data-testid="card-table-setup">
                <CardContent className="p-4">
                  <p className="text-xl font-bold text-[#013668] mb-2">Ventas Responsable - Setup</p>
                  {isLoadingResponsable ? (
                    <div className="space-y-2">
                      <Skeleton className="h-6 w-full" />
                      <Skeleton className="h-5 w-full" />
                      <Skeleton className="h-5 w-full" />
                    </div>
                  ) : (
                    <div className="overflow-y-auto thin-scrollbar" style={{ height: '384px' }}>
                      <table className="w-full text-xs">
                        <thead className="sticky top-0 bg-card z-10">
                          <tr className="border-b">
                            {([
                              { key: 'responsable' as SetupSortKey, label: 'Responsable', align: 'text-left pr-3' },
                              { key: 'setupFacturado' as SetupSortKey, label: 'Facturado', align: 'text-right px-1.5' },
                              { key: 'setupCuota' as SetupSortKey, label: 'Cuota', align: 'text-right px-1.5' },
                              { key: 'setupAvance' as SetupSortKey, label: 'Avance', align: 'text-right pl-1.5' },
                            ]).map(col => (
                              <th
                                key={col.key}
                                className={`${col.align} py-1.5 font-semibold text-muted-foreground cursor-pointer select-none hover:text-foreground transition-colors`}
                                onClick={() => setSetupSort(prev => ({ key: col.key, dir: prev.key === col.key && prev.dir === 'desc' ? 'asc' : 'desc' }))}
                                data-testid={`th-setup-${col.key}`}
                              >
                                <span className="inline-flex items-center gap-1">
                                  {col.label}
                                  {setupSort.key === col.key && (setupSort.dir === 'desc' ? <ArrowDown className="h-3 w-3" /> : <ArrowUp className="h-3 w-3" />)}
                                </span>
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {sortResponsable(byResponsable || [], setupSort.key, setupSort.dir)
                            .map((row, idx) => (
                            <tr key={idx} className="border-b" data-testid={`row-setup-responsable-${idx}`}>
                              <td className="py-1.5 pr-3 font-medium truncate max-w-[140px]">{row.responsable}</td>
                              <td className="py-1.5 px-1.5 text-right tabular-nums">{formatNumber(row.setupFacturado)}</td>
                              <td className="py-1.5 px-1.5 text-right tabular-nums text-muted-foreground">{formatNumber(row.setupCuota)}</td>
                              <td className="py-1.5 pl-1.5 text-right">
                                <span className={`font-bold tabular-nums ${row.setupAvance == null ? 'text-muted-foreground' : row.setupAvance >= 100 ? 'text-green-600' : row.setupAvance >= 75 ? 'text-yellow-600' : 'text-red-500'}`}>
                                  {row.setupAvance == null ? '-' : `${row.setupAvance.toFixed(1)}%`}
                                </span>
                              </td>
                            </tr>
                          ))}
                          {(!byResponsable || byResponsable.length === 0) && (
                            <tr>
                              <td colSpan={4} className="py-4 text-center text-muted-foreground">Sin datos para el periodo seleccionado</td>
                            </tr>
                          )}
                        </tbody>
                        {byResponsable && byResponsable.length > 0 && (() => {
                          const totalFacturado = byResponsable.reduce((s: number, r: any) => s + r.setupFacturado, 0);
                          const totalCuota = byResponsable.reduce((s: number, r: any) => s + r.setupCuota, 0);
                          const totalAvance = totalCuota > 0 ? (totalFacturado / totalCuota) * 100 : null;
                          return (
                            <tfoot className="sticky bottom-0 bg-card border-t-2" data-testid="row-setup-totals">
                              <tr className="font-bold">
                                <td className="py-2 pr-3 text-[#013668]">Total</td>
                                <td className="py-2 px-1.5 text-right tabular-nums">{formatNumber(totalFacturado)}</td>
                                <td className="py-2 px-1.5 text-right tabular-nums text-muted-foreground">{formatNumber(totalCuota)}</td>
                                <td className="py-2 pl-1.5 text-right">
                                  <span className={`tabular-nums ${totalAvance == null ? 'text-muted-foreground' : totalAvance >= 100 ? 'text-green-600' : totalAvance >= 75 ? 'text-yellow-600' : 'text-red-500'}`}>
                                    {totalAvance == null ? '-' : `${totalAvance.toFixed(1)}%`}
                                  </span>
                                </td>
                              </tr>
                            </tfoot>
                          );
                        })()}
                      </table>
                    </div>
                  )}
                </CardContent>
              </Card>

              <Card data-testid="card-table-monto">
                <CardContent className="p-4">
                  <p className="text-xl font-bold text-[#013668] mb-2">Ventas Responsable - Monto Total</p>
                  {isLoadingResponsable ? (
                    <div className="space-y-2">
                      <Skeleton className="h-6 w-full" />
                      <Skeleton className="h-5 w-full" />
                      <Skeleton className="h-5 w-full" />
                    </div>
                  ) : (
                    <div className="overflow-y-auto thin-scrollbar" style={{ height: '384px' }}>
                      <table className="w-full text-xs">
                        <thead className="sticky top-0 bg-card z-10">
                          <tr className="border-b">
                            {([
                              { key: 'responsable' as MontoSortKey, label: 'Responsable', align: 'text-left pr-3' },
                              { key: 'montoFacturado' as MontoSortKey, label: 'Facturado', align: 'text-right px-1.5' },
                              { key: 'montoCuota' as MontoSortKey, label: 'Cuota', align: 'text-right px-1.5' },
                              { key: 'montoAvance' as MontoSortKey, label: 'Avance', align: 'text-right pl-1.5' },
                            ]).map(col => (
                              <th
                                key={col.key}
                                className={`${col.align} py-1.5 font-semibold text-muted-foreground cursor-pointer select-none hover:text-foreground transition-colors`}
                                onClick={() => setMontoSort(prev => ({ key: col.key, dir: prev.key === col.key && prev.dir === 'desc' ? 'asc' : 'desc' }))}
                                data-testid={`th-monto-${col.key}`}
                              >
                                <span className="inline-flex items-center gap-1">
                                  {col.label}
                                  {montoSort.key === col.key && (montoSort.dir === 'desc' ? <ArrowDown className="h-3 w-3" /> : <ArrowUp className="h-3 w-3" />)}
                                </span>
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {sortResponsable(byResponsable || [], montoSort.key, montoSort.dir)
                            .map((row, idx) => (
                            <tr key={idx} className="border-b" data-testid={`row-monto-responsable-${idx}`}>
                              <td className="py-1.5 pr-3 font-medium truncate max-w-[140px]">{row.responsable}</td>
                              <td className="py-1.5 px-1.5 text-right tabular-nums">{formatCurrency(row.montoFacturado)}</td>
                              <td className="py-1.5 px-1.5 text-right tabular-nums text-muted-foreground">{formatCurrency(row.montoCuota)}</td>
                              <td className="py-1.5 pl-1.5 text-right">
                                <span className={`font-bold tabular-nums ${row.montoAvance == null ? 'text-muted-foreground' : row.montoAvance >= 100 ? 'text-green-600' : row.montoAvance >= 75 ? 'text-yellow-600' : 'text-red-500'}`}>
                                  {row.montoAvance == null ? '-' : `${row.montoAvance.toFixed(1)}%`}
                                </span>
                              </td>
                            </tr>
                          ))}
                          {(!byResponsable || byResponsable.length === 0) && (
                            <tr>
                              <td colSpan={4} className="py-4 text-center text-muted-foreground">Sin datos para el periodo seleccionado</td>
                            </tr>
                          )}
                        </tbody>
                        {byResponsable && byResponsable.length > 0 && (() => {
                          const totalFacturado = byResponsable.reduce((s: number, r: any) => s + r.montoFacturado, 0);
                          const totalCuota = byResponsable.reduce((s: number, r: any) => s + r.montoCuota, 0);
                          const totalAvance = totalCuota > 0 ? (totalFacturado / totalCuota) * 100 : null;
                          return (
                            <tfoot className="sticky bottom-0 bg-card border-t-2" data-testid="row-monto-totals">
                              <tr className="font-bold">
                                <td className="py-2 pr-3 text-[#013668]">Total</td>
                                <td className="py-2 px-1.5 text-right tabular-nums">{formatCurrency(totalFacturado)}</td>
                                <td className="py-2 px-1.5 text-right tabular-nums text-muted-foreground">{formatCurrency(totalCuota)}</td>
                                <td className="py-2 pl-1.5 text-right">
                                  <span className={`tabular-nums ${totalAvance == null ? 'text-muted-foreground' : totalAvance >= 100 ? 'text-green-600' : totalAvance >= 75 ? 'text-yellow-600' : 'text-red-500'}`}>
                                    {totalAvance == null ? '-' : `${totalAvance.toFixed(1)}%`}
                                  </span>
                                </td>
                              </tr>
                            </tfoot>
                          );
                        })()}
                      </table>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
            )}

            <Card data-testid="card-chart-setup">
              <CardContent className="p-4">
                <div className="flex items-center gap-2 mb-3 flex-wrap">
                  <p className="text-xl font-bold text-[#013668]">{filters.company_name.length > 0 ? "Facturado - Setup" : "Facturado vs Cuota - Setup"}</p>
                  <div className="inline-flex rounded-md border border-[#e5edf9] overflow-visible ml-auto" data-testid="toggle-setup-chart-period">
                    <button
                      onClick={() => setRevenueChartPeriod("cuatrimestre")}
                      className={`px-3 py-1 text-xs font-medium transition-colors ${revenueChartPeriod === "cuatrimestre" ? "bg-[#013668] text-white" : "text-[#013668] hover:bg-[#e5edf9]"}`}
                      style={{ borderRadius: '5px 0 0 5px' }}
                      data-testid="button-setup-chart-cuatrimestre"
                    >
                      Por cuatrimestre ({new Date().getFullYear()})
                    </button>
                    <button
                      onClick={() => setRevenueChartPeriod("year")}
                      className={`px-3 py-1 text-xs font-medium transition-colors ${revenueChartPeriod === "year" ? "bg-[#013668] text-white" : "text-[#013668] hover:bg-[#e5edf9]"}`}
                      data-testid="button-setup-chart-year"
                    >
                      Este Año ({new Date().getFullYear()})
                    </button>
                    <button
                      onClick={() => setRevenueChartPeriod("13m")}
                      className={`px-3 py-1 text-xs font-medium transition-colors ${revenueChartPeriod === "13m" ? "bg-[#013668] text-white" : "text-[#013668] hover:bg-[#e5edf9]"}`}
                      style={{ borderRadius: '0 5px 5px 0' }}
                      data-testid="button-setup-chart-13m"
                    >
                      Últimos 13 meses
                    </button>
                  </div>
                </div>
                {isLoadingMonthly ? (
                  <Skeleton className="h-[240px] w-full" />
                ) : (
                  <ResponsiveContainer width="100%" height={240}>
                    <BarChart data={monthlyData || []} margin={{ top: 20, right: 10, left: 0, bottom: 5 }} barCategoryGap="20%">
                      <CartesianGrid strokeDasharray="3 3" stroke="#e5edf9" vertical={false} />
                      <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#6b7280', fontFamily: 'Inter' }} axisLine={{ stroke: '#e5edf9' }} tickLine={false} />
                      <YAxis tick={{ fontSize: 11, fill: '#6b7280', fontFamily: 'Inter' }} axisLine={false} tickLine={false} tickFormatter={(v) => v >= 1000 ? `${(v / 1000).toFixed(0)}k` : v} />
                      <Tooltip
                        formatter={(value: number) => formatNumber(value)}
                        contentStyle={{ borderRadius: '8px', border: '1px solid #e5edf9', boxShadow: '0 4px 12px rgba(0,0,0,0.08)', fontFamily: 'Inter', fontSize: 12 }}
                        cursor={{ fill: 'rgba(50,116,186,0.06)' }}
                      />
                      <Legend verticalAlign="bottom" align="center" iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 12, fontFamily: 'Inter', paddingTop: 8, color: '#374151' }} />
                      <Bar dataKey="setupFacturado" name="Facturado" fill="#0059b2" radius={[4, 4, 0, 0]} animationDuration={800}>
                        <LabelList dataKey="setupFacturado" position="top" formatter={(v: number) => formatNumber(v)} style={{ fontSize: 11, fill: '#0059b2', fontFamily: 'Inter', fontWeight: 600 }} />
                      </Bar>
                      {filters.company_name.length === 0 && (
                        <Bar dataKey="setupCuota" name="Cuota" fill="#013668" radius={[4, 4, 0, 0]} animationDuration={800}>
                          <LabelList dataKey="setupCuota" position="top" formatter={(v: number) => formatNumber(v)} style={{ fontSize: 11, fill: '#013668', fontFamily: 'Inter', fontWeight: 600 }} />
                        </Bar>
                      )}
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </CardContent>
            </Card>

            <Card data-testid="card-chart-monto">
              <CardContent className="p-4">
                <div className="flex items-center gap-2 mb-3 flex-wrap">
                  <p className="text-xl font-bold text-[#013668]">{filters.company_name.length > 0 ? "Facturado - Monto Total" : "Facturado vs Cuota - Monto Total"}</p>
                  <div className="inline-flex rounded-md border border-[#e5edf9] overflow-visible ml-auto" data-testid="toggle-monto-chart-period">
                    <button
                      onClick={() => setRevenueChartPeriod("cuatrimestre")}
                      className={`px-3 py-1 text-xs font-medium transition-colors ${revenueChartPeriod === "cuatrimestre" ? "bg-[#013668] text-white" : "text-[#013668] hover:bg-[#e5edf9]"}`}
                      style={{ borderRadius: '5px 0 0 5px' }}
                      data-testid="button-monto-chart-cuatrimestre"
                    >
                      Por cuatrimestre ({new Date().getFullYear()})
                    </button>
                    <button
                      onClick={() => setRevenueChartPeriod("year")}
                      className={`px-3 py-1 text-xs font-medium transition-colors ${revenueChartPeriod === "year" ? "bg-[#013668] text-white" : "text-[#013668] hover:bg-[#e5edf9]"}`}
                      data-testid="button-monto-chart-year"
                    >
                      Este Año ({new Date().getFullYear()})
                    </button>
                    <button
                      onClick={() => setRevenueChartPeriod("13m")}
                      className={`px-3 py-1 text-xs font-medium transition-colors ${revenueChartPeriod === "13m" ? "bg-[#013668] text-white" : "text-[#013668] hover:bg-[#e5edf9]"}`}
                      style={{ borderRadius: '0 5px 5px 0' }}
                      data-testid="button-monto-chart-13m"
                    >
                      Últimos 13 meses
                    </button>
                  </div>
                </div>
                {isLoadingMonthly ? (
                  <Skeleton className="h-[240px] w-full" />
                ) : (
                  <ResponsiveContainer width="100%" height={240}>
                    <BarChart data={monthlyData || []} margin={{ top: 20, right: 10, left: 0, bottom: 5 }} barCategoryGap="20%">
                      <CartesianGrid strokeDasharray="3 3" stroke="#e5edf9" vertical={false} />
                      <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#6b7280', fontFamily: 'Inter' }} axisLine={{ stroke: '#e5edf9' }} tickLine={false} />
                      <YAxis tick={{ fontSize: 11, fill: '#6b7280', fontFamily: 'Inter' }} axisLine={false} tickLine={false} tickFormatter={(v) => v >= 1000000 ? `$${(v / 1000000).toFixed(1)}M` : v >= 1000 ? `$${(v / 1000).toFixed(0)}k` : `$${v}`} />
                      <Tooltip
                        formatter={(value: number) => formatCurrency(value)}
                        contentStyle={{ borderRadius: '8px', border: '1px solid #e5edf9', boxShadow: '0 4px 12px rgba(0,0,0,0.08)', fontFamily: 'Inter', fontSize: 12 }}
                        cursor={{ fill: 'rgba(50,116,186,0.06)' }}
                      />
                      <Legend verticalAlign="bottom" align="center" iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 12, fontFamily: 'Inter', paddingTop: 8, color: '#374151' }} />
                      <Bar dataKey="montoFacturado" name="Facturado" fill="#0059b2" radius={[4, 4, 0, 0]} animationDuration={800}>
                        <LabelList dataKey="montoFacturado" position="top" formatter={(v: number) => `$${v >= 1000000 ? `${(v / 1000000).toFixed(1)}M` : v >= 1000 ? `${(v / 1000).toFixed(0)}k` : v}`} style={{ fontSize: 11, fill: '#0059b2', fontFamily: 'Inter', fontWeight: 600 }} />
                      </Bar>
                      {filters.company_name.length === 0 && (
                        <Bar dataKey="montoCuota" name="Cuota" fill="#013668" radius={[4, 4, 0, 0]} animationDuration={800}>
                          <LabelList dataKey="montoCuota" position="top" formatter={(v: number) => `$${v >= 1000000 ? `${(v / 1000000).toFixed(1)}M` : v >= 1000 ? `${(v / 1000).toFixed(0)}k` : v}`} style={{ fontSize: 11, fill: '#013668', fontFamily: 'Inter', fontWeight: 600 }} />
                        </Bar>
                      )}
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </CardContent>
            </Card>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Card data-testid="card-sector-setup">
                <CardContent className="p-4">
                  <p className="text-xl font-bold text-[#013668] mb-2">Ventas Sector - Setup</p>
                  {isLoadingSector ? (
                    <div className="space-y-2">
                      <Skeleton className="h-6 w-full" />
                      <Skeleton className="h-5 w-full" />
                      <Skeleton className="h-5 w-full" />
                    </div>
                  ) : (
                    <>
                      <div className="overflow-y-auto thin-scrollbar" style={{ height: '250px' }}>
                        <table className="w-full text-xs">
                          <thead className="sticky top-0 bg-card z-10">
                            <tr className="border-b">
                              {([
                                { key: 'sector' as SectorSetupSortKey, label: 'Sector', align: 'text-left pr-3' },
                                { key: 'setupFacturado' as SectorSetupSortKey, label: 'Facturado', align: 'text-right px-1.5' },
                                { key: 'setupCuota' as SectorSetupSortKey, label: 'Cuota', align: 'text-right px-1.5' },
                                { key: 'setupAvance' as SectorSetupSortKey, label: 'Avance', align: 'text-right pl-1.5' },
                              ]).map(col => (
                                <th
                                  key={col.key}
                                  className={`${col.align} py-1.5 font-semibold text-muted-foreground cursor-pointer select-none hover:text-foreground transition-colors`}
                                  onClick={() => setSectorSetupSort(prev => ({ key: col.key, dir: prev.key === col.key && prev.dir === 'desc' ? 'asc' : 'desc' }))}
                                  data-testid={`th-sector-setup-${col.key}`}
                                >
                                  <span className="inline-flex items-center gap-1">
                                    {col.label}
                                    {sectorSetupSort.key === col.key && (sectorSetupSort.dir === 'desc' ? <ArrowDown className="h-3 w-3" /> : <ArrowUp className="h-3 w-3" />)}
                                  </span>
                                </th>
                              ))}
                            </tr>
                          </thead>
                          <tbody>
                            {sortSector(bySector || [], sectorSetupSort.key, sectorSetupSort.dir)
                              .map((row, idx) => (
                              <tr key={idx} className="border-b" data-testid={`row-sector-setup-${idx}`}>
                                <td className="py-1.5 pr-3 font-medium truncate max-w-[140px]">{row.sector}</td>
                                <td className="py-1.5 px-1.5 text-right tabular-nums">{formatNumber(row.setupFacturado)}</td>
                                <td className="py-1.5 px-1.5 text-right tabular-nums text-muted-foreground">{formatNumber(row.setupCuota)}</td>
                                <td className="py-1.5 pl-1.5 text-right">
                                  <span className={`font-bold tabular-nums ${row.setupAvance == null ? 'text-muted-foreground' : row.setupAvance >= 100 ? 'text-green-600' : row.setupAvance >= 75 ? 'text-yellow-600' : 'text-red-500'}`}>
                                    {row.setupAvance == null ? '-' : `${row.setupAvance.toFixed(1)}%`}
                                  </span>
                                </td>
                              </tr>
                            ))}
                            {(!bySector || bySector.length === 0) && (
                              <tr>
                                <td colSpan={4} className="py-4 text-center text-muted-foreground">Sin datos para el periodo seleccionado</td>
                              </tr>
                            )}
                          </tbody>
                          {bySector && bySector.length > 0 && (() => {
                            const totalFacturado = bySector.reduce((s: number, r: any) => s + r.setupFacturado, 0);
                            const totalCuota = bySector.reduce((s: number, r: any) => s + r.setupCuota, 0);
                            const totalAvance = totalCuota > 0 ? (totalFacturado / totalCuota) * 100 : null;
                            return (
                              <tfoot className="sticky bottom-0 bg-card border-t-2" data-testid="row-sector-setup-totals">
                                <tr className="font-bold">
                                  <td className="py-2 pr-3 text-[#013668]">Total</td>
                                  <td className="py-2 px-1.5 text-right tabular-nums">{formatNumber(totalFacturado)}</td>
                                  <td className="py-2 px-1.5 text-right tabular-nums text-muted-foreground">{formatNumber(totalCuota)}</td>
                                  <td className="py-2 pl-1.5 text-right">
                                    <span className={`tabular-nums ${totalAvance == null ? 'text-muted-foreground' : totalAvance >= 100 ? 'text-green-600' : totalAvance >= 75 ? 'text-yellow-600' : 'text-red-500'}`}>
                                      {totalAvance == null ? '-' : `${totalAvance.toFixed(1)}%`}
                                    </span>
                                  </td>
                                </tr>
                              </tfoot>
                            );
                          })()}
                        </table>
                      </div>
                      {bySector && bySector.length > 0 && (() => {
                        const sorted = [...bySector].sort((a, b) => (b.setupAvance ?? 0) - (a.setupAvance ?? 0));
                        const chartHeight = Math.max(200, sorted.length * 36 + 40);
                        return (
                          <div className="mt-4 pt-4 border-t">
                            <ResponsiveContainer width="100%" height={chartHeight}>
                              <BarChart data={sorted} layout="vertical" margin={{ top: 5, right: 60, left: 10, bottom: 5 }}>
                                <CartesianGrid strokeDasharray="3 3" stroke="#e5edf9" horizontal={false} />
                                <XAxis type="number" tick={{ fontSize: 11, fill: '#6b7280', fontFamily: 'Inter' }} axisLine={{ stroke: '#e5edf9' }} tickLine={false} tickFormatter={(v) => `${v}%`} />
                                <YAxis type="category" dataKey="sector" tick={{ fontSize: 11, fill: '#374151', fontFamily: 'Inter' }} axisLine={false} tickLine={false} width={120} />
                                <Tooltip
                                  formatter={(value: number) => [`${value.toFixed(1)}%`, 'Avance']}
                                  contentStyle={{ borderRadius: '8px', border: '1px solid #e5edf9', boxShadow: '0 4px 12px rgba(0,0,0,0.08)', fontFamily: 'Inter', fontSize: 12 }}
                                  cursor={{ fill: 'rgba(50,116,186,0.06)' }}
                                />
                                <Bar dataKey="setupAvance" name="Avance" fill="#013668" radius={[0, 4, 4, 0]} animationDuration={800} barSize={20}>
                                  <LabelList dataKey="setupAvance" position="right" formatter={(v: number | null) => v == null ? '-' : `${v.toFixed(1)}%`} style={{ fontSize: 11, fill: '#013668', fontFamily: 'Inter', fontWeight: 600 }} />
                                </Bar>
                              </BarChart>
                            </ResponsiveContainer>
                          </div>
                        );
                      })()}
                    </>
                  )}
                </CardContent>
              </Card>

              <Card data-testid="card-sector-monto">
                <CardContent className="p-4">
                  <p className="text-xl font-bold text-[#013668] mb-2">Ventas Sector - Monto Total</p>
                  {isLoadingSector ? (
                    <div className="space-y-2">
                      <Skeleton className="h-6 w-full" />
                      <Skeleton className="h-5 w-full" />
                      <Skeleton className="h-5 w-full" />
                    </div>
                  ) : (
                    <>
                      <div className="overflow-y-auto thin-scrollbar" style={{ height: '250px' }}>
                        <table className="w-full text-xs">
                          <thead className="sticky top-0 bg-card z-10">
                            <tr className="border-b">
                              {([
                                { key: 'sector' as SectorMontoSortKey, label: 'Sector', align: 'text-left pr-3' },
                                { key: 'montoFacturado' as SectorMontoSortKey, label: 'Facturado', align: 'text-right px-1.5' },
                                { key: 'montoCuota' as SectorMontoSortKey, label: 'Cuota', align: 'text-right px-1.5' },
                                { key: 'montoAvance' as SectorMontoSortKey, label: 'Avance', align: 'text-right pl-1.5' },
                              ]).map(col => (
                                <th
                                  key={col.key}
                                  className={`${col.align} py-1.5 font-semibold text-muted-foreground cursor-pointer select-none hover:text-foreground transition-colors`}
                                  onClick={() => setSectorMontoSort(prev => ({ key: col.key, dir: prev.key === col.key && prev.dir === 'desc' ? 'asc' : 'desc' }))}
                                  data-testid={`th-sector-monto-${col.key}`}
                                >
                                  <span className="inline-flex items-center gap-1">
                                    {col.label}
                                    {sectorMontoSort.key === col.key && (sectorMontoSort.dir === 'desc' ? <ArrowDown className="h-3 w-3" /> : <ArrowUp className="h-3 w-3" />)}
                                  </span>
                                </th>
                              ))}
                            </tr>
                          </thead>
                          <tbody>
                            {sortSector(bySector || [], sectorMontoSort.key, sectorMontoSort.dir)
                              .map((row, idx) => (
                              <tr key={idx} className="border-b" data-testid={`row-sector-monto-${idx}`}>
                                <td className="py-1.5 pr-3 font-medium truncate max-w-[140px]">{row.sector}</td>
                                <td className="py-1.5 px-1.5 text-right tabular-nums">{formatCurrency(row.montoFacturado)}</td>
                                <td className="py-1.5 px-1.5 text-right tabular-nums text-muted-foreground">{formatCurrency(row.montoCuota)}</td>
                                <td className="py-1.5 pl-1.5 text-right">
                                  <span className={`font-bold tabular-nums ${row.montoAvance == null ? 'text-muted-foreground' : row.montoAvance >= 100 ? 'text-green-600' : row.montoAvance >= 75 ? 'text-yellow-600' : 'text-red-500'}`}>
                                    {row.montoAvance == null ? '-' : `${row.montoAvance.toFixed(1)}%`}
                                  </span>
                                </td>
                              </tr>
                            ))}
                            {(!bySector || bySector.length === 0) && (
                              <tr>
                                <td colSpan={4} className="py-4 text-center text-muted-foreground">Sin datos para el periodo seleccionado</td>
                              </tr>
                            )}
                          </tbody>
                          {bySector && bySector.length > 0 && (() => {
                            const totalFacturado = bySector.reduce((s: number, r: any) => s + r.montoFacturado, 0);
                            const totalCuota = bySector.reduce((s: number, r: any) => s + r.montoCuota, 0);
                            const totalAvance = totalCuota > 0 ? (totalFacturado / totalCuota) * 100 : null;
                            return (
                              <tfoot className="sticky bottom-0 bg-card border-t-2" data-testid="row-sector-monto-totals">
                                <tr className="font-bold">
                                  <td className="py-2 pr-3 text-[#013668]">Total</td>
                                  <td className="py-2 px-1.5 text-right tabular-nums">{formatCurrency(totalFacturado)}</td>
                                  <td className="py-2 px-1.5 text-right tabular-nums text-muted-foreground">{formatCurrency(totalCuota)}</td>
                                  <td className="py-2 pl-1.5 text-right">
                                    <span className={`tabular-nums ${totalAvance == null ? 'text-muted-foreground' : totalAvance >= 100 ? 'text-green-600' : totalAvance >= 75 ? 'text-yellow-600' : 'text-red-500'}`}>
                                      {totalAvance == null ? '-' : `${totalAvance.toFixed(1)}%`}
                                    </span>
                                  </td>
                                </tr>
                              </tfoot>
                            );
                          })()}
                        </table>
                      </div>
                      {bySector && bySector.length > 0 && (() => {
                        const sorted = [...bySector].sort((a, b) => (b.montoAvance ?? 0) - (a.montoAvance ?? 0));
                        const chartHeight = Math.max(200, sorted.length * 36 + 40);
                        return (
                          <div className="mt-4 pt-4 border-t">
                            <ResponsiveContainer width="100%" height={chartHeight}>
                              <BarChart data={sorted} layout="vertical" margin={{ top: 5, right: 60, left: 10, bottom: 5 }}>
                                <CartesianGrid strokeDasharray="3 3" stroke="#e5edf9" horizontal={false} />
                                <XAxis type="number" tick={{ fontSize: 11, fill: '#6b7280', fontFamily: 'Inter' }} axisLine={{ stroke: '#e5edf9' }} tickLine={false} tickFormatter={(v) => `${v}%`} />
                                <YAxis type="category" dataKey="sector" tick={{ fontSize: 11, fill: '#374151', fontFamily: 'Inter' }} axisLine={false} tickLine={false} width={120} />
                                <Tooltip
                                  formatter={(value: number) => [`${value.toFixed(1)}%`, 'Avance']}
                                  contentStyle={{ borderRadius: '8px', border: '1px solid #e5edf9', boxShadow: '0 4px 12px rgba(0,0,0,0.08)', fontFamily: 'Inter', fontSize: 12 }}
                                  cursor={{ fill: 'rgba(50,116,186,0.06)' }}
                                />
                                <Bar dataKey="montoAvance" name="Avance" fill="#013668" radius={[0, 4, 4, 0]} animationDuration={800} barSize={20}>
                                  <LabelList dataKey="montoAvance" position="right" formatter={(v: number | null) => v == null ? '-' : `${v.toFixed(1)}%`} style={{ fontSize: 11, fill: '#013668', fontFamily: 'Inter', fontWeight: 600 }} />
                                </Bar>
                              </BarChart>
                            </ResponsiveContainer>
                          </div>
                        );
                      })()}
                    </>
                  )}
                </CardContent>
              </Card>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Card data-testid="card-sub-sector-setup">
                <CardContent className="p-4">
                  <p className="text-xl font-bold text-[#013668] mb-2">Ventas Sub-Sector - Setup</p>
                  {isLoadingSubSector ? (
                    <div className="space-y-2">
                      <Skeleton className="h-6 w-full" />
                      <Skeleton className="h-5 w-full" />
                      <Skeleton className="h-5 w-full" />
                    </div>
                  ) : (
                    <>
                      <div className="overflow-y-auto thin-scrollbar" style={{ height: '384px' }}>
                        <table className="w-full text-xs">
                          <thead className="sticky top-0 bg-card z-10">
                            <tr className="border-b">
                              {([
                                { key: 'subSector' as SubSectorSetupSortKey, label: 'Sub-Sector', align: 'text-left pr-3' },
                                { key: 'setupFacturado' as SubSectorSetupSortKey, label: 'Facturado', align: 'text-right px-1.5' },
                                { key: 'setupCuota' as SubSectorSetupSortKey, label: 'Cuota', align: 'text-right px-1.5' },
                                { key: 'setupAvance' as SubSectorSetupSortKey, label: 'Avance', align: 'text-right pl-1.5' },
                              ]).map(col => (
                                <th
                                  key={col.key}
                                  className={`${col.align} py-1.5 font-semibold text-muted-foreground cursor-pointer select-none hover:text-foreground transition-colors`}
                                  onClick={() => setSubSectorSetupSort(prev => ({ key: col.key, dir: prev.key === col.key && prev.dir === 'desc' ? 'asc' : 'desc' }))}
                                  data-testid={`th-sub-sector-setup-${col.key}`}
                                >
                                  <span className="inline-flex items-center gap-1">
                                    {col.label}
                                    {subSectorSetupSort.key === col.key && (subSectorSetupSort.dir === 'desc' ? <ArrowDown className="h-3 w-3" /> : <ArrowUp className="h-3 w-3" />)}
                                  </span>
                                </th>
                              ))}
                            </tr>
                          </thead>
                          <tbody>
                            {sortSubSector(bySubSector || [], subSectorSetupSort.key, subSectorSetupSort.dir)
                              .map((row, idx) => (
                              <tr key={idx} className="border-b" data-testid={`row-sub-sector-setup-${idx}`}>
                                <td className="py-1.5 pr-3 font-medium truncate max-w-[140px]">{row.subSector}</td>
                                <td className="py-1.5 px-1.5 text-right tabular-nums">{formatNumber(row.setupFacturado)}</td>
                                <td className="py-1.5 px-1.5 text-right tabular-nums text-muted-foreground">{formatNumber(row.setupCuota)}</td>
                                <td className="py-1.5 pl-1.5 text-right">
                                  <span className={`font-bold tabular-nums ${row.setupAvance == null ? 'text-muted-foreground' : row.setupAvance >= 100 ? 'text-green-600' : row.setupAvance >= 75 ? 'text-yellow-600' : 'text-red-500'}`}>
                                    {row.setupAvance == null ? '-' : `${row.setupAvance.toFixed(1)}%`}
                                  </span>
                                </td>
                              </tr>
                            ))}
                            {(!bySubSector || bySubSector.length === 0) && (
                              <tr>
                                <td colSpan={4} className="py-4 text-center text-muted-foreground">Sin datos para el periodo seleccionado</td>
                              </tr>
                            )}
                          </tbody>
                          {bySubSector && bySubSector.length > 0 && (() => {
                            const totalFacturado = bySubSector.reduce((s: number, r: any) => s + r.setupFacturado, 0);
                            const totalCuota = bySubSector.reduce((s: number, r: any) => s + r.setupCuota, 0);
                            const totalAvance = totalCuota > 0 ? (totalFacturado / totalCuota) * 100 : null;
                            return (
                              <tfoot className="sticky bottom-0 bg-card border-t-2" data-testid="row-sub-sector-setup-totals">
                                <tr className="font-bold">
                                  <td className="py-2 pr-3 text-[#013668]">Total</td>
                                  <td className="py-2 px-1.5 text-right tabular-nums">{formatNumber(totalFacturado)}</td>
                                  <td className="py-2 px-1.5 text-right tabular-nums text-muted-foreground">{formatNumber(totalCuota)}</td>
                                  <td className="py-2 pl-1.5 text-right">
                                    <span className={`tabular-nums ${totalAvance == null ? 'text-muted-foreground' : totalAvance >= 100 ? 'text-green-600' : totalAvance >= 75 ? 'text-yellow-600' : 'text-red-500'}`}>
                                      {totalAvance == null ? '-' : `${totalAvance.toFixed(1)}%`}
                                    </span>
                                  </td>
                                </tr>
                              </tfoot>
                            );
                          })()}
                        </table>
                      </div>
                    </>
                  )}
                </CardContent>
              </Card>

              <Card data-testid="card-sub-sector-monto">
                <CardContent className="p-4">
                  <p className="text-xl font-bold text-[#013668] mb-2">Ventas Sub-Sector - Monto Total</p>
                  {isLoadingSubSector ? (
                    <div className="space-y-2">
                      <Skeleton className="h-6 w-full" />
                      <Skeleton className="h-5 w-full" />
                      <Skeleton className="h-5 w-full" />
                    </div>
                  ) : (
                    <>
                      <div className="overflow-y-auto thin-scrollbar" style={{ height: '384px' }}>
                        <table className="w-full text-xs">
                          <thead className="sticky top-0 bg-card z-10">
                            <tr className="border-b">
                              {([
                                { key: 'subSector' as SubSectorMontoSortKey, label: 'Sub-Sector', align: 'text-left pr-3' },
                                { key: 'montoFacturado' as SubSectorMontoSortKey, label: 'Facturado', align: 'text-right px-1.5' },
                                { key: 'montoCuota' as SubSectorMontoSortKey, label: 'Cuota', align: 'text-right px-1.5' },
                                { key: 'montoAvance' as SubSectorMontoSortKey, label: 'Avance', align: 'text-right pl-1.5' },
                              ]).map(col => (
                                <th
                                  key={col.key}
                                  className={`${col.align} py-1.5 font-semibold text-muted-foreground cursor-pointer select-none hover:text-foreground transition-colors`}
                                  onClick={() => setSubSectorMontoSort(prev => ({ key: col.key, dir: prev.key === col.key && prev.dir === 'desc' ? 'asc' : 'desc' }))}
                                  data-testid={`th-sub-sector-monto-${col.key}`}
                                >
                                  <span className="inline-flex items-center gap-1">
                                    {col.label}
                                    {subSectorMontoSort.key === col.key && (subSectorMontoSort.dir === 'desc' ? <ArrowDown className="h-3 w-3" /> : <ArrowUp className="h-3 w-3" />)}
                                  </span>
                                </th>
                              ))}
                            </tr>
                          </thead>
                          <tbody>
                            {sortSubSector(bySubSector || [], subSectorMontoSort.key, subSectorMontoSort.dir)
                              .map((row, idx) => (
                              <tr key={idx} className="border-b" data-testid={`row-sub-sector-monto-${idx}`}>
                                <td className="py-1.5 pr-3 font-medium truncate max-w-[140px]">{row.subSector}</td>
                                <td className="py-1.5 px-1.5 text-right tabular-nums">{formatCurrency(row.montoFacturado)}</td>
                                <td className="py-1.5 px-1.5 text-right tabular-nums text-muted-foreground">{formatCurrency(row.montoCuota)}</td>
                                <td className="py-1.5 pl-1.5 text-right">
                                  <span className={`font-bold tabular-nums ${row.montoAvance == null ? 'text-muted-foreground' : row.montoAvance >= 100 ? 'text-green-600' : row.montoAvance >= 75 ? 'text-yellow-600' : 'text-red-500'}`}>
                                    {row.montoAvance == null ? '-' : `${row.montoAvance.toFixed(1)}%`}
                                  </span>
                                </td>
                              </tr>
                            ))}
                            {(!bySubSector || bySubSector.length === 0) && (
                              <tr>
                                <td colSpan={4} className="py-4 text-center text-muted-foreground">Sin datos para el periodo seleccionado</td>
                              </tr>
                            )}
                          </tbody>
                          {bySubSector && bySubSector.length > 0 && (() => {
                            const totalFacturado = bySubSector.reduce((s: number, r: any) => s + r.montoFacturado, 0);
                            const totalCuota = bySubSector.reduce((s: number, r: any) => s + r.montoCuota, 0);
                            const totalAvance = totalCuota > 0 ? (totalFacturado / totalCuota) * 100 : null;
                            return (
                              <tfoot className="sticky bottom-0 bg-card border-t-2" data-testid="row-sub-sector-monto-totals">
                                <tr className="font-bold">
                                  <td className="py-2 pr-3 text-[#013668]">Total</td>
                                  <td className="py-2 px-1.5 text-right tabular-nums">{formatCurrency(totalFacturado)}</td>
                                  <td className="py-2 px-1.5 text-right tabular-nums text-muted-foreground">{formatCurrency(totalCuota)}</td>
                                  <td className="py-2 pl-1.5 text-right">
                                    <span className={`tabular-nums ${totalAvance == null ? 'text-muted-foreground' : totalAvance >= 100 ? 'text-green-600' : totalAvance >= 75 ? 'text-yellow-600' : 'text-red-500'}`}>
                                      {totalAvance == null ? '-' : `${totalAvance.toFixed(1)}%`}
                                    </span>
                                  </td>
                                </tr>
                              </tfoot>
                            );
                          })()}
                        </table>
                      </div>
                    </>
                  )}
                </CardContent>
              </Card>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Card data-testid="card-categoria-setup">
                <CardContent className="p-4">
                  <p className="text-xl font-bold text-[#013668] mb-2">Ventas Categoría - Setup</p>
                  {isLoadingCategoria ? (
                    <div className="space-y-2">
                      <Skeleton className="h-6 w-full" />
                      <Skeleton className="h-5 w-full" />
                      <Skeleton className="h-5 w-full" />
                    </div>
                  ) : (
                    <>
                      <div className="overflow-y-auto thin-scrollbar" style={{ height: '280px' }}>
                        <table className="w-full text-xs">
                          <thead className="sticky top-0 bg-card z-10">
                            <tr className="border-b">
                              {([
                                { key: 'categoria' as CategoriaSetupSortKey, label: 'Categoría', align: 'text-left pr-3' },
                                { key: 'setupFacturado' as CategoriaSetupSortKey, label: 'Facturado', align: 'text-right px-1.5' },
                                { key: 'setupCuota' as CategoriaSetupSortKey, label: 'Cuota', align: 'text-right px-1.5' },
                                { key: 'setupAvance' as CategoriaSetupSortKey, label: 'Avance', align: 'text-right pl-1.5' },
                              ]).map(col => (
                                <th
                                  key={col.key}
                                  className={`${col.align} py-1.5 font-semibold text-muted-foreground cursor-pointer select-none hover:text-foreground transition-colors`}
                                  onClick={() => setCategoriaSetupSort(prev => ({ key: col.key, dir: prev.key === col.key && prev.dir === 'desc' ? 'asc' : 'desc' }))}
                                  data-testid={`th-categoria-setup-${col.key}`}
                                >
                                  <span className="inline-flex items-center gap-1">
                                    {col.label}
                                    {categoriaSetupSort.key === col.key && (categoriaSetupSort.dir === 'desc' ? <ArrowDown className="h-3 w-3" /> : <ArrowUp className="h-3 w-3" />)}
                                  </span>
                                </th>
                              ))}
                            </tr>
                          </thead>
                          <tbody>
                            {sortCategoria(byCategoria || [], categoriaSetupSort.key, categoriaSetupSort.dir)
                              .map((row, idx) => (
                              <tr key={idx} className="border-b" data-testid={`row-categoria-setup-${idx}`}>
                                <td className="py-1.5 pr-3 font-medium truncate max-w-[140px]">{row.categoria}</td>
                                <td className="py-1.5 px-1.5 text-right tabular-nums">{formatNumber(row.setupFacturado)}</td>
                                <td className="py-1.5 px-1.5 text-right tabular-nums text-muted-foreground">{formatNumber(row.setupCuota)}</td>
                                <td className="py-1.5 pl-1.5 text-right">
                                  <span className={`font-bold tabular-nums ${row.setupAvance == null ? 'text-muted-foreground' : row.setupAvance >= 100 ? 'text-green-600' : row.setupAvance >= 75 ? 'text-yellow-600' : 'text-red-500'}`}>
                                    {row.setupAvance == null ? '-' : `${row.setupAvance.toFixed(1)}%`}
                                  </span>
                                </td>
                              </tr>
                            ))}
                            {(!byCategoria || byCategoria.length === 0) && (
                              <tr>
                                <td colSpan={4} className="py-4 text-center text-muted-foreground">Sin datos para el periodo seleccionado</td>
                              </tr>
                            )}
                          </tbody>
                          {byCategoria && byCategoria.length > 0 && (() => {
                            const totalFacturado = byCategoria.reduce((s: number, r: any) => s + r.setupFacturado, 0);
                            const totalCuota = byCategoria.reduce((s: number, r: any) => s + r.setupCuota, 0);
                            const totalAvance = totalCuota > 0 ? (totalFacturado / totalCuota) * 100 : null;
                            return (
                              <tfoot className="sticky bottom-0 bg-card border-t-2" data-testid="row-categoria-setup-totals">
                                <tr className="font-bold">
                                  <td className="py-2 pr-3 text-[#013668]">Total</td>
                                  <td className="py-2 px-1.5 text-right tabular-nums">{formatNumber(totalFacturado)}</td>
                                  <td className="py-2 px-1.5 text-right tabular-nums text-muted-foreground">{formatNumber(totalCuota)}</td>
                                  <td className="py-2 pl-1.5 text-right">
                                    <span className={`tabular-nums ${totalAvance == null ? 'text-muted-foreground' : totalAvance >= 100 ? 'text-green-600' : totalAvance >= 75 ? 'text-yellow-600' : 'text-red-500'}`}>
                                      {totalAvance == null ? '-' : `${totalAvance.toFixed(1)}%`}
                                    </span>
                                  </td>
                                </tr>
                              </tfoot>
                            );
                          })()}
                        </table>
                      </div>
                    </>
                  )}
                </CardContent>
              </Card>

              <Card data-testid="card-categoria-monto">
                <CardContent className="p-4">
                  <p className="text-xl font-bold text-[#013668] mb-2">Ventas Categoría - Monto Total</p>
                  {isLoadingCategoria ? (
                    <div className="space-y-2">
                      <Skeleton className="h-6 w-full" />
                      <Skeleton className="h-5 w-full" />
                      <Skeleton className="h-5 w-full" />
                    </div>
                  ) : (
                    <>
                      <div className="overflow-y-auto thin-scrollbar" style={{ height: '280px' }}>
                        <table className="w-full text-xs">
                          <thead className="sticky top-0 bg-card z-10">
                            <tr className="border-b">
                              {([
                                { key: 'categoria' as CategoriaMontoSortKey, label: 'Categoría', align: 'text-left pr-3' },
                                { key: 'montoFacturado' as CategoriaMontoSortKey, label: 'Facturado', align: 'text-right px-1.5' },
                                { key: 'montoCuota' as CategoriaMontoSortKey, label: 'Cuota', align: 'text-right px-1.5' },
                                { key: 'montoAvance' as CategoriaMontoSortKey, label: 'Avance', align: 'text-right pl-1.5' },
                              ]).map(col => (
                                <th
                                  key={col.key}
                                  className={`${col.align} py-1.5 font-semibold text-muted-foreground cursor-pointer select-none hover:text-foreground transition-colors`}
                                  onClick={() => setCategoriaMontoSort(prev => ({ key: col.key, dir: prev.key === col.key && prev.dir === 'desc' ? 'asc' : 'desc' }))}
                                  data-testid={`th-categoria-monto-${col.key}`}
                                >
                                  <span className="inline-flex items-center gap-1">
                                    {col.label}
                                    {categoriaMontoSort.key === col.key && (categoriaMontoSort.dir === 'desc' ? <ArrowDown className="h-3 w-3" /> : <ArrowUp className="h-3 w-3" />)}
                                  </span>
                                </th>
                              ))}
                            </tr>
                          </thead>
                          <tbody>
                            {sortCategoria(byCategoria || [], categoriaMontoSort.key, categoriaMontoSort.dir)
                              .map((row, idx) => (
                              <tr key={idx} className="border-b" data-testid={`row-categoria-monto-${idx}`}>
                                <td className="py-1.5 pr-3 font-medium truncate max-w-[140px]">{row.categoria}</td>
                                <td className="py-1.5 px-1.5 text-right tabular-nums">{formatCurrency(row.montoFacturado)}</td>
                                <td className="py-1.5 px-1.5 text-right tabular-nums text-muted-foreground">{formatCurrency(row.montoCuota)}</td>
                                <td className="py-1.5 pl-1.5 text-right">
                                  <span className={`font-bold tabular-nums ${row.montoAvance == null ? 'text-muted-foreground' : row.montoAvance >= 100 ? 'text-green-600' : row.montoAvance >= 75 ? 'text-yellow-600' : 'text-red-500'}`}>
                                    {row.montoAvance == null ? '-' : `${row.montoAvance.toFixed(1)}%`}
                                  </span>
                                </td>
                              </tr>
                            ))}
                            {(!byCategoria || byCategoria.length === 0) && (
                              <tr>
                                <td colSpan={4} className="py-4 text-center text-muted-foreground">Sin datos para el periodo seleccionado</td>
                              </tr>
                            )}
                          </tbody>
                          {byCategoria && byCategoria.length > 0 && (() => {
                            const totalFacturado = byCategoria.reduce((s: number, r: any) => s + r.montoFacturado, 0);
                            const totalCuota = byCategoria.reduce((s: number, r: any) => s + r.montoCuota, 0);
                            const totalAvance = totalCuota > 0 ? (totalFacturado / totalCuota) * 100 : null;
                            return (
                              <tfoot className="sticky bottom-0 bg-card border-t-2" data-testid="row-categoria-monto-totals">
                                <tr className="font-bold">
                                  <td className="py-2 pr-3 text-[#013668]">Total</td>
                                  <td className="py-2 px-1.5 text-right tabular-nums">{formatCurrency(totalFacturado)}</td>
                                  <td className="py-2 px-1.5 text-right tabular-nums text-muted-foreground">{formatCurrency(totalCuota)}</td>
                                  <td className="py-2 pl-1.5 text-right">
                                    <span className={`tabular-nums ${totalAvance == null ? 'text-muted-foreground' : totalAvance >= 100 ? 'text-green-600' : totalAvance >= 75 ? 'text-yellow-600' : 'text-red-500'}`}>
                                      {totalAvance == null ? '-' : `${totalAvance.toFixed(1)}%`}
                                    </span>
                                  </td>
                                </tr>
                              </tfoot>
                            );
                          })()}
                        </table>
                      </div>
                    </>
                  )}
                </CardContent>
              </Card>
            </div>

            {renderFilterRow("bottom")}

            <div className="grid grid-cols-[minmax(0,1.3fr)_minmax(0,2.5fr)] gap-6">
              <Card data-testid="card-ventas-cliente">
                <CardContent className="p-4">
                  <p className="text-xl font-bold text-[#013668] mb-2">Ventas Cliente</p>
                  {isLoadingClients ? (
                    <div className="space-y-2">
                      <Skeleton className="h-6 w-full" />
                      <Skeleton className="h-5 w-full" />
                      <Skeleton className="h-5 w-full" />
                      <Skeleton className="h-5 w-full" />
                    </div>
                  ) : (
                    <div className="overflow-y-auto thin-scrollbar" style={{ height: '500px' }}>
                      <table className="w-full text-xs">
                        <thead className="sticky top-0 bg-card z-10">
                          <tr className="border-b">
                            {([
                              { key: 'company_name' as ClientSortKey, label: 'Cliente', align: 'text-left pr-3' },
                              { key: 'total_quantity' as ClientSortKey, label: 'Cantidad', align: 'text-right px-1.5' },
                              { key: 'sub_total' as ClientSortKey, label: 'Subtotal', align: 'text-right pl-1.5' },
                            ]).map(col => (
                              <th
                                key={col.key}
                                className={`${col.align} py-1.5 font-semibold text-muted-foreground cursor-pointer select-none hover:text-foreground transition-colors`}
                                onClick={() => setClientSort(prev => ({ key: col.key, dir: prev.key === col.key && prev.dir === 'desc' ? 'asc' : 'desc' }))}
                                data-testid={`th-client-${col.key}`}
                              >
                                <span className="inline-flex items-center gap-1">
                                  {col.label}
                                  {clientSort.key === col.key && (clientSort.dir === 'desc' ? <ArrowDown className="h-3 w-3" /> : <ArrowUp className="h-3 w-3" />)}
                                </span>
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {sortClients(clients || [], clientSort.key, clientSort.dir).map((row, idx) => (
                            <tr
                              key={idx}
                              className={`border-b cursor-pointer transition-colors ${selectedClient === row.company_name ? 'bg-[#e5edf9]' : 'hover:bg-muted/50'}`}
                              onClick={() => setSelectedClient(prev => prev === row.company_name ? null : row.company_name)}
                              data-testid={`row-client-${idx}`}
                            >
                              <td className="py-1.5 pr-3 font-medium truncate max-w-[180px]" title={row.company_name}>{row.company_name}</td>
                              <td className="py-1.5 px-1.5 text-right tabular-nums">{formatNumber(row.total_quantity)}</td>
                              <td className="py-1.5 pl-1.5 text-right tabular-nums">{formatCurrency(row.sub_total)}</td>
                            </tr>
                          ))}
                          {(!clients || clients.length === 0) && (
                            <tr>
                              <td colSpan={3} className="py-4 text-center text-muted-foreground">Sin datos para el periodo seleccionado</td>
                            </tr>
                          )}
                        </tbody>
                        {clients && clients.length > 0 && (() => {
                          const totalQuantity = clients.reduce((s, r) => s + r.total_quantity, 0);
                          const totalSubTotal = clients.reduce((s, r) => s + r.sub_total, 0);
                          return (
                            <tfoot className="sticky bottom-0 bg-card border-t-2" data-testid="row-client-totals">
                              <tr className="font-bold">
                                <td className="py-2 pr-3 text-[#013668]">Total</td>
                                <td className="py-2 px-1.5 text-right tabular-nums">{formatNumber(totalQuantity)}</td>
                                <td className="py-2 pl-1.5 text-right tabular-nums">{formatCurrency(totalSubTotal)}</td>
                              </tr>
                            </tfoot>
                          );
                        })()}
                      </table>
                    </div>
                  )}
                </CardContent>
              </Card>

              <Card data-testid="card-ventas-factura">
                <CardContent className="p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <p className="text-xl font-bold text-[#013668]">Ventas Factura</p>
                    {selectedClient && (
                      <span className="inline-flex items-center gap-1 text-xs bg-[#e5edf9] text-[#013668] px-2 py-0.5 rounded-full">
                        {selectedClient}
                        <button
                          onClick={() => setSelectedClient(null)}
                          className="ml-1 hover:text-red-500 transition-colors"
                          data-testid="button-clear-client-filter"
                        >
                          ×
                        </button>
                      </span>
                    )}
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <button
                          disabled={!invoices || invoices.length === 0}
                          className="ml-auto inline-flex items-center justify-center p-1.5 rounded-md border border-[#e5edf9] text-[#013668] hover:bg-[#e5edf9] transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
                          title="Exportar"
                          data-testid="button-export-invoices"
                        >
                          <Download className="h-4 w-4" />
                        </button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={() => exportInvoicesToCSV(sortInvoices(invoices || [], invoiceSort.key, invoiceSort.dir))} className="hover:!bg-[#013668] hover:!text-white focus:!bg-[#013668] focus:!text-white" data-testid="button-export-invoices-csv">
                          <File className="h-4 w-4" />
                          CSV
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => exportInvoicesToExcel(sortInvoices(invoices || [], invoiceSort.key, invoiceSort.dir))} className="hover:!bg-[#013668] hover:!text-white focus:!bg-[#013668] focus:!text-white" data-testid="button-export-invoices-excel">
                          <FileSpreadsheet className="h-4 w-4" />
                          Excel
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                  {isLoadingInvoices ? (
                    <div className="space-y-2">
                      <Skeleton className="h-6 w-full" />
                      <Skeleton className="h-5 w-full" />
                      <Skeleton className="h-5 w-full" />
                      <Skeleton className="h-5 w-full" />
                      <Skeleton className="h-5 w-full" />
                    </div>
                  ) : (
                    <div className="overflow-y-auto thin-scrollbar" style={{ height: '500px' }}>
                      <table className="w-full text-xs">
                        <thead className="sticky top-0 bg-card z-10">
                          <tr className="border-b">
                            {([
                              { key: 'fecha_emision' as InvoiceSortKey, label: 'Fecha Emisión', align: 'text-left pr-3' },
                              { key: 'invoice_number' as InvoiceSortKey, label: 'No. Factura', align: 'text-left px-1.5' },
                              { key: 'company_name' as InvoiceSortKey, label: 'Cliente', align: 'text-left px-1.5' },
                              { key: 'unidad_negocio' as InvoiceSortKey, label: 'Unidad de Negocio', align: 'text-left px-1.5' },
                              { key: 'responsable' as InvoiceSortKey, label: 'Responsable', align: 'text-left px-1.5' },
                              { key: 'total_quantity' as InvoiceSortKey, label: 'Cantidad', align: 'text-right px-1.5' },
                              { key: 'sub_total' as InvoiceSortKey, label: 'Subtotal', align: 'text-right pl-1.5' },
                            ]).map(col => (
                              <th
                                key={col.key}
                                className={`${col.align} py-1.5 font-semibold text-muted-foreground cursor-pointer select-none hover:text-foreground transition-colors`}
                                onClick={() => setInvoiceSort(prev => ({ key: col.key, dir: prev.key === col.key && prev.dir === 'desc' ? 'asc' : 'desc' }))}
                                data-testid={`th-invoice-${col.key}`}
                              >
                                <span className="inline-flex items-center gap-1">
                                  {col.label}
                                  {invoiceSort.key === col.key && (invoiceSort.dir === 'desc' ? <ArrowDown className="h-3 w-3" /> : <ArrowUp className="h-3 w-3" />)}
                                </span>
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {sortInvoices(invoices || [], invoiceSort.key, invoiceSort.dir).map((row, idx) => (
                            <tr key={idx} className="border-b" data-testid={`row-invoice-${idx}`}>
                              <td className="py-1.5 pr-3 font-medium whitespace-nowrap">
                                {row.fecha_emision ? new Date(row.fecha_emision + 'T00:00:00').toLocaleDateString('es-MX', { day: '2-digit', month: '2-digit', year: 'numeric' }) : '-'}
                              </td>
                              <td className="py-1.5 px-1.5 whitespace-nowrap">{row.invoice_number || '-'}</td>
                              <td className="py-1.5 px-1.5 truncate max-w-[140px]">{row.company_name || '-'}</td>
                              <td className="py-1.5 px-1.5 truncate max-w-[140px]">{row.unidad_negocio || '-'}</td>
                              <td className="py-1.5 px-1.5 truncate max-w-[140px]">{row.responsable || '-'}</td>
                              <td className="py-1.5 px-1.5 text-right tabular-nums">{formatNumber(Number(row.total_quantity) || 0)}</td>
                              <td className="py-1.5 pl-1.5 text-right tabular-nums">{formatCurrency(Number(row.sub_total) || 0)}</td>
                            </tr>
                          ))}
                          {(!invoices || invoices.length === 0) && (
                            <tr>
                              <td colSpan={7} className="py-4 text-center text-muted-foreground">Sin datos para el periodo seleccionado</td>
                            </tr>
                          )}
                        </tbody>
                        {invoices && invoices.length > 0 && (() => {
                          const totalQuantity = selectedClient
                            ? invoices.reduce((s, r) => s + (Number(r.total_quantity) || 0), 0)
                            : (clients || []).reduce((s, r) => s + r.total_quantity, 0);
                          const totalSubTotal = selectedClient
                            ? invoices.reduce((s, r) => s + (Number(r.sub_total) || 0), 0)
                            : (clients || []).reduce((s, r) => s + r.sub_total, 0);
                          return (
                            <tfoot className="sticky bottom-0 bg-card border-t-2" data-testid="row-invoice-totals">
                              <tr className="font-bold">
                                <td className="py-2 pr-3 text-[#013668]">Total</td>
                                <td className="py-2 px-1.5"></td>
                                <td className="py-2 px-1.5"></td>
                                <td className="py-2 px-1.5"></td>
                                <td className="py-2 px-1.5"></td>
                                <td className="py-2 px-1.5 text-right tabular-nums">{formatNumber(totalQuantity)}</td>
                                <td className="py-2 pl-1.5 text-right tabular-nums">{formatCurrency(totalSubTotal)}</td>
                              </tr>
                            </tfoot>
                          );
                        })()}
                      </table>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>

            {activePage === "nuevos-negocios" && (
              <Card data-testid="card-clientes-sin-asignar">
                <CardContent className="p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <p className="text-xl font-bold text-[#013668]">Clientes Sin Asignar</p>
                    <Popover>
                      <PopoverTrigger asChild>
                        <button className="inline-flex items-center" data-testid="icon-info-clientes-sin-asignar">
                          <Info className="h-4 w-4 text-muted-foreground cursor-pointer" />
                        </button>
                      </PopoverTrigger>
                      <PopoverContent side="right" className="max-w-xs text-sm p-3">
                        <p>Clientes sin Ejecutivo Comercial asignado y/o sin Sector válido en Zoho CRM</p>
                      </PopoverContent>
                    </Popover>
                  </div>
                  {isLoadingUnassigned ? (
                    <div className="space-y-2">
                      <Skeleton className="h-6 w-full" />
                      <Skeleton className="h-5 w-full" />
                      <Skeleton className="h-5 w-full" />
                      <Skeleton className="h-5 w-full" />
                      <Skeleton className="h-5 w-full" />
                    </div>
                  ) : (
                    <div className="overflow-y-auto thin-scrollbar" style={{ height: '500px' }}>
                      <table className="w-full text-xs">
                        <thead className="sticky top-0 bg-card z-10">
                          <tr className="border-b">
                            {([
                              { key: 'company_name' as UnassignedSortKey, label: 'Cliente', align: 'text-left pr-3' },
                              { key: 'unidad_negocio' as UnassignedSortKey, label: 'Unidad de Negocio', align: 'text-left px-1.5' },
                              { key: 'responsable' as UnassignedSortKey, label: 'Responsable', align: 'text-left px-1.5' },
                              { key: 'marca_numaris' as UnassignedSortKey, label: 'Marca Numaris', align: 'text-left px-1.5' },
                              { key: 'sector' as UnassignedSortKey, label: 'Sector', align: 'text-left px-1.5' },
                              { key: 'total_quantity' as UnassignedSortKey, label: 'Cantidad', align: 'text-right px-1.5' },
                              { key: 'sub_total' as UnassignedSortKey, label: 'Subtotal', align: 'text-right pl-1.5' },
                            ]).map(col => (
                              <th
                                key={col.key}
                                className={`${col.align} py-1.5 font-semibold text-muted-foreground cursor-pointer select-none hover:text-foreground transition-colors`}
                                onClick={() => setUnassignedSort(prev => ({ key: col.key, dir: prev.key === col.key && prev.dir === 'desc' ? 'asc' : 'desc' }))}
                                data-testid={`th-unassigned-${col.key}`}
                              >
                                <span className="inline-flex items-center gap-1">
                                  {col.label}
                                  {unassignedSort.key === col.key && (unassignedSort.dir === 'desc' ? <ArrowDown className="h-3 w-3" /> : <ArrowUp className="h-3 w-3" />)}
                                </span>
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {sortUnassigned(unassignedClients || [], unassignedSort.key, unassignedSort.dir).map((row, idx) => (
                            <tr key={idx} className="border-b" data-testid={`row-unassigned-${idx}`}>
                              <td className="py-1.5 pr-3 font-medium truncate max-w-[180px]" title={row.company_name}>{row.company_name}</td>
                              <td className="py-1.5 px-1.5 truncate max-w-[140px]">{row.unidad_negocio || '-'}</td>
                              <td className="py-1.5 px-1.5 truncate max-w-[140px] text-muted-foreground italic">{row.responsable || 'Sin asignar'}</td>
                              <td className="py-1.5 px-1.5 truncate max-w-[140px]">{row.marca_numaris || '-'}</td>
                              <td className="py-1.5 px-1.5 truncate max-w-[140px]">{row.sector || '-'}</td>
                              <td className="py-1.5 px-1.5 text-right tabular-nums">{formatNumber(Number(row.total_quantity) || 0)}</td>
                              <td className="py-1.5 pl-1.5 text-right tabular-nums">{formatCurrency(Number(row.sub_total) || 0)}</td>
                            </tr>
                          ))}
                          {(!unassignedClients || unassignedClients.length === 0) && (
                            <tr>
                              <td colSpan={7} className="py-4 text-center text-muted-foreground">Sin datos para el periodo seleccionado</td>
                            </tr>
                          )}
                        </tbody>
                        {unassignedClients && unassignedClients.length > 0 && (() => {
                          const totalQuantity = unassignedClients.reduce((s, r) => s + (Number(r.total_quantity) || 0), 0);
                          const totalSubTotal = unassignedClients.reduce((s, r) => s + (Number(r.sub_total) || 0), 0);
                          return (
                            <tfoot className="sticky bottom-0 bg-card border-t-2" data-testid="row-unassigned-totals">
                              <tr className="font-bold">
                                <td className="py-2 pr-3 text-[#013668]">Total</td>
                                <td className="py-2 px-1.5"></td>
                                <td className="py-2 px-1.5"></td>
                                <td className="py-2 px-1.5"></td>
                                <td className="py-2 px-1.5"></td>
                                <td className="py-2 px-1.5 text-right tabular-nums">{formatNumber(totalQuantity)}</td>
                                <td className="py-2 pl-1.5 text-right tabular-nums">{formatCurrency(totalSubTotal)}</td>
                              </tr>
                            </tfoot>
                          );
                        })()}
                      </table>
                    </div>
                  )}
                </CardContent>
              </Card>
            )}
          </div>
        );
  };

  return (
    <div className="flex flex-col md:flex-row flex-1 min-h-0 overflow-hidden">
      <aside className="w-56 shrink-0 border-r bg-white dark:bg-card hidden md:flex flex-col h-full overflow-y-auto">
        <nav className="p-4 space-y-1">
          {dashboardPages.map((page) => {
            const Icon = page.icon;
            const isActive = activePage === page.id;
            return (
              <Button
                key={page.id}
                onClick={() => setActivePage(page.id)}
                data-testid={`nav-${page.id}`}
                variant="ghost"
                className={`w-full justify-start gap-3 text-[#1d1d1d] ${isActive ? "bg-muted font-semibold" : ""}`}
              >
                <Icon className="h-4 w-4 text-[#1d1d1d]" />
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
                variant="ghost"
                size="sm"
                className={`gap-2 shrink-0 text-[#1d1d1d] ${isActive ? "bg-muted font-semibold" : ""}`}
              >
                <Icon className="h-4 w-4 text-[#1d1d1d]" />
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

type ComprasGastosTab = "compras" | "gastos" | "dias-credito";
type ComprasGastosPeriod = "this_month" | "last_month" | "ytd" | "year_2026" | "custom";

function getComprasGastosPeriodOptions(): { id: ComprasGastosPeriod; label: string }[] {
  const now = new Date();
  const thisYear = now.getFullYear();
  const thisMonthLabel = months[now.getMonth()].label;
  const lastMonth = now.getMonth() === 0 ? 11 : now.getMonth() - 1;
  const lastMonthYear = now.getMonth() === 0 ? thisYear - 1 : thisYear;
  const lastMonthLabel = months[lastMonth].label;
  return [
    { id: "this_month", label: `${thisMonthLabel} ${thisYear}` },
    { id: "last_month", label: `${lastMonthLabel} ${lastMonthYear}` },
    { id: "ytd", label: `YTD ${thisYear}` },
    { id: "year_2026", label: `Año ${thisYear}` },
  ];
}

interface ComprasGastosTotals {
  subtotalSum: number;
  presupuestoSum: number;
  rowCount: number;
}

interface ComprasGastosCategoria {
  categoria: string;
  real: number;
  presupuesto: number;
}

const CATEGORIA_ORDER_COMPRAS: { key: string; label: string; tipo: string; icon: LucideIcon }[] = [
  { key: "Equipos GPS", label: "Equipos GPS", tipo: "Activo", icon: MapPin },
  { key: "Material Instalación", label: "Material Instalación", tipo: "Activo", icon: Wrench },
  { key: "Material Consumible", label: "Material Consumible", tipo: "Costo", icon: Box },
  { key: "Paquetería Proveedor", label: "Paquetería Proveedor", tipo: "Costo", icon: Truck },
  { key: "Costo Recurrente", label: "Costo Recurrente", tipo: "Costo", icon: Satellite },
];

const CATEGORIA_ORDER_GASTOS: { key: string; label: string; icon: LucideIcon }[] = [
  { key: "Equipo de Computo y Mobiliario de Oficina", label: "Equipo de Cómputo y Mobiliario", icon: Monitor },
  { key: "Gastos de Recursos Humanos", label: "Gastos de Recursos Humanos", icon: Users },
  { key: "Gastos de Logistica", label: "Gastos de Logística", icon: Truck },
  { key: "Gastos de Sistemas", label: "Gastos de Sistemas", icon: Server },
  { key: "Gastos de Oficina", label: "Gastos de Oficina", icon: Briefcase },
];

const comprasGastosPages = [
  { id: "compras" as ComprasGastosTab, name: "Compras", icon: ShoppingCart },
  { id: "gastos" as ComprasGastosTab, name: "Gastos", icon: Receipt },
  { id: "dias-credito" as ComprasGastosTab, name: "Días de Crédito", icon: CalendarClock },
];


const DC_COMPRAS_CATEGORIAS = [
  "Equipos GPS",
  "Material Consumible",
  "Paquetería Proveedor",
  "Costo Recurrente",
];

const DC_GASTOS_CATEGORIAS = [
  "Equipo de Computo y Mobiliario de Oficina",
  "Gastos de Recursos Humanos",
  "Gastos de Logistica",
  "Gastos de Sistemas",
  "Gastos de Oficina",
];

const FIXED_DC_CATEGORIAS = [...DC_COMPRAS_CATEGORIAS, ...DC_GASTOS_CATEGORIAS];

const DC_CAT_LABELS: Record<string, string> = {
  "Equipo de Computo y Mobiliario de Oficina": "Equipo de Computo y Mobiliario",
};

const DC_TARGET = 55;


interface ComprasGastosFilterOptions {
  sucursal_numaris: string[];
  vendor_name: string[];
  categoria: string[];
}

interface ComprasGastosFilters {
  sucursal_numaris: string[];
  vendor_name: string[];
  categoria: string[];
}

const FIXED_SUCURSALES = ["Cuernavaca", "Guadalajara", "Sfleet", "Traffilog"];
const FIXED_SUCURSALES_GASTOS = ["Cuernavaca", "Guadalajara", "Sfleet", "Servicios Compartidos", "Traffilog"];
const FIXED_CATEGORIAS_MAP: { key: string; label: string }[] = [
  { key: "Equipos GPS", label: "Equipos GPS" },
  { key: "Material Instalación", label: "Material Instalación" },
  { key: "Material Consumible", label: "Material Consumible" },
  { key: "Paquetería Proveedor", label: "Paquetería Proveedor" },
  { key: "Costo Recurrente", label: "Costo Recurrente" },
];
const FIXED_CATEGORIAS_KEYS = FIXED_CATEGORIAS_MAP.map(c => c.key);
const FIXED_CATEGORIAS_LABELS = FIXED_CATEGORIAS_MAP.map(c => c.label);
const categoriasKeyToLabel = Object.fromEntries(FIXED_CATEGORIAS_MAP.map(c => [c.key, c.label]));
const categoriasLabelToKey = Object.fromEntries(FIXED_CATEGORIAS_MAP.map(c => [c.label, c.key]));

const FIXED_CATEGORIAS_GASTOS_MAP: { key: string; label: string }[] = [
  { key: "Equipo de Computo y Mobiliario de Oficina", label: "Equipo de Cómputo y Mobiliario" },
  { key: "Gastos de Recursos Humanos", label: "Gastos de Recursos Humanos" },
  { key: "Gastos de Logistica", label: "Gastos de Logística" },
  { key: "Gastos de Sistemas", label: "Gastos de Sistemas" },
  { key: "Gastos de Oficina", label: "Gastos de Oficina" },
];
const FIXED_CATEGORIAS_GASTOS_KEYS = FIXED_CATEGORIAS_GASTOS_MAP.map(c => c.key);
const FIXED_CATEGORIAS_GASTOS_LABELS = FIXED_CATEGORIAS_GASTOS_MAP.map(c => c.label);
const categoriasGastosKeyToLabel = Object.fromEntries(FIXED_CATEGORIAS_GASTOS_MAP.map(c => [c.key, c.label]));
const categoriasGastosLabelToKey = Object.fromEntries(FIXED_CATEGORIAS_GASTOS_MAP.map(c => [c.label, c.key]));

const defaultComprasGastosFilters: ComprasGastosFilters = {
  sucursal_numaris: [],
  vendor_name: [],
  categoria: [],
};

type CgFilterModes = {
  sucursal_numaris: "include" | "exclude";
  vendor_name: "include" | "exclude";
  categoria: "include" | "exclude";
};

const defaultCgFilterModes: CgFilterModes = {
  sucursal_numaris: "include",
  vendor_name: "include",
  categoria: "include",
};

function ComprasGastosDashboard({ dashboardName }: { dashboardName: string }) {
  const now = new Date();
  const initialTab = (() => {
    const params = new URLSearchParams(window.location.search);
    const t = params.get("tab");
    return t === "gastos" ? "gastos" : t === "dias-credito" ? "dias-credito" : "compras";
  })();
  const [activeTab, setActiveTab] = useState<ComprasGastosTab>(initialTab);
  const handleSetActiveTab = (tab: ComprasGastosTab) => {
    setActiveTab(tab);
    const url = new URL(window.location.href);
    url.searchParams.set("tab", tab);
    window.history.replaceState({}, "", url.toString());
  };
  const [period, setPeriod] = useState<ComprasGastosPeriod>("this_month");
  const [customStartMonth, setCustomStartMonth] = useState<number>(0);
  const [customStartYear, setCustomStartYear] = useState<number>(now.getFullYear());
  const [customEndMonth, setCustomEndMonth] = useState<number>(0);
  const [customEndYear, setCustomEndYear] = useState<number>(now.getFullYear());
  const [popoverOpen, setPopoverOpen] = useState(false);
  const [comprasFilters, setComprasFilters] = useState<ComprasGastosFilters>(defaultComprasGastosFilters);
  const [gastosFilters, setGastosFilters] = useState<ComprasGastosFilters>(defaultComprasGastosFilters);
  const cgFilters = activeTab === 'compras' ? comprasFilters : gastosFilters;
  const setCgFilters = activeTab === 'compras' ? setComprasFilters : setGastosFilters;
  const [comprasFilterModes, setComprasFilterModes] = useState<CgFilterModes>({ ...defaultCgFilterModes });
  const [gastosFilterModes, setGastosFilterModes] = useState<CgFilterModes>({ ...defaultCgFilterModes });
  const cgFilterModes = activeTab === 'compras' ? comprasFilterModes : gastosFilterModes;
  const setCgFilterModes = activeTab === 'compras' ? setComprasFilterModes : setGastosFilterModes;

  const [debouncedCgFilters, setDebouncedCgFilters] = useState<ComprasGastosFilters>(defaultComprasGastosFilters);
  const [debouncedCgFilterModes, setDebouncedCgFilterModes] = useState<CgFilterModes>({ ...defaultCgFilterModes });
  const cgDebounceTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const effectiveCgFilterModes: CgFilterModes = {
    sucursal_numaris: cgFilters.sucursal_numaris.length > 0 ? cgFilterModes.sucursal_numaris : "include",
    vendor_name: cgFilters.vendor_name.length > 0 ? cgFilterModes.vendor_name : "include",
    categoria: cgFilters.categoria.length > 0 ? cgFilterModes.categoria : "include",
  };

  useEffect(() => {
    if (cgDebounceTimer.current) clearTimeout(cgDebounceTimer.current);
    cgDebounceTimer.current = setTimeout(() => {
      setDebouncedCgFilters(cgFilters);
      setDebouncedCgFilterModes(effectiveCgFilterModes);
    }, 400);
    return () => { if (cgDebounceTimer.current) clearTimeout(cgDebounceTimer.current); };
  }, [cgFilters, effectiveCgFilterModes.sucursal_numaris, effectiveCgFilterModes.vendor_name, effectiveCgFilterModes.categoria]);

  type GpsVendorSortKey = 'vendor' | 'real' | 'presupuesto' | 'cumpl';
  type GpsItemSortKey = 'item' | 'quantity' | 'real';
  const [gpsVendorSort, setGpsVendorSort] = useState<{ key: GpsVendorSortKey; dir: 'asc' | 'desc' }>({ key: 'real', dir: 'desc' });
  const [gpsItemSort, setGpsItemSort] = useState<{ key: GpsItemSortKey; dir: 'asc' | 'desc' }>({ key: 'real', dir: 'desc' });
  const [selectedGpsVendors, setSelectedGpsVendors] = useState<string[]>([]);
  const [gpsChartPeriod, setGpsChartPeriod] = useState<"13m" | "year">("13m");
  const [comprasChartPeriod, setComprasChartPeriod] = useState<"13m" | "year">("13m");
  const [btChartPeriod, setBtChartPeriod] = useState<"13m" | "year">("13m");

  const customRange = getMonthDateRange(customStartMonth, customStartYear, customEndMonth, customEndYear);
  const dateRange = period === "custom"
    ? customRange
    : period === "year_2026"
    ? { startDate: `${now.getFullYear()}-01-01`, endDate: `${now.getFullYear()}-12-31` }
    : getDateRange(period);

  const queryParams = new URLSearchParams();
  if (dateRange.startDate) queryParams.set("startDate", dateRange.startDate);
  if (dateRange.endDate) queryParams.set("endDate", dateRange.endDate);
  queryParams.set("tab", activeTab);
  if (debouncedCgFilters.sucursal_numaris.length > 0) {
    queryParams.set("sucursal_numaris", debouncedCgFilters.sucursal_numaris.join(","));
    if (debouncedCgFilterModes.sucursal_numaris === "exclude") queryParams.set("sucursal_numaris_mode", "exclude");
  }
  if (debouncedCgFilters.vendor_name.length > 0) {
    queryParams.set("vendor_name", debouncedCgFilters.vendor_name.join("|"));
    if (debouncedCgFilterModes.vendor_name === "exclude") queryParams.set("vendor_name_mode", "exclude");
  }
  if (debouncedCgFilters.categoria.length > 0) {
    queryParams.set("categoria", debouncedCgFilters.categoria.join(","));
    if (debouncedCgFilterModes.categoria === "exclude") queryParams.set("categoria_mode", "exclude");
  }
  const queryString = queryParams.toString();

  const filterQueryParams = new URLSearchParams();
  if (dateRange.startDate) filterQueryParams.set("startDate", dateRange.startDate);
  if (dateRange.endDate) filterQueryParams.set("endDate", dateRange.endDate);
  filterQueryParams.set("tab", activeTab);
  if (debouncedCgFilters.sucursal_numaris.length > 0) {
    filterQueryParams.set("sucursal_numaris", debouncedCgFilters.sucursal_numaris.join(","));
    if (debouncedCgFilterModes.sucursal_numaris === "exclude") filterQueryParams.set("sucursal_numaris_mode", "exclude");
  }
  if (debouncedCgFilters.vendor_name.length > 0) {
    filterQueryParams.set("vendor_name", debouncedCgFilters.vendor_name.join("|"));
    if (debouncedCgFilterModes.vendor_name === "exclude") filterQueryParams.set("vendor_name_mode", "exclude");
  }
  if (debouncedCgFilters.categoria.length > 0) {
    filterQueryParams.set("categoria", debouncedCgFilters.categoria.join(","));
    if (debouncedCgFilterModes.categoria === "exclude") filterQueryParams.set("categoria_mode", "exclude");
  }
  const filterQueryString = filterQueryParams.toString();

  const comprasBaselineParams = new URLSearchParams();
  if (dateRange.startDate) comprasBaselineParams.set("startDate", dateRange.startDate);
  if (dateRange.endDate) comprasBaselineParams.set("endDate", dateRange.endDate);
  comprasBaselineParams.set("tab", "compras");

  const gastosBaselineParams = new URLSearchParams();
  if (dateRange.startDate) gastosBaselineParams.set("startDate", dateRange.startDate);
  if (dateRange.endDate) gastosBaselineParams.set("endDate", dateRange.endDate);
  gastosBaselineParams.set("tab", "gastos");

  const { data: comprasBaselineOptions } = useQuery<ComprasGastosFilterOptions>({
    queryKey: ["/api/compras-gastos/filter-options-baseline", "compras", dateRange],
    queryFn: async () => {
      const res = await fetch(`/api/compras-gastos/filter-options?${comprasBaselineParams.toString()}`, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch filter options");
      return res.json();
    },
    staleTime: 5 * 60 * 1000,
  });

  const { data: gastosBaselineOptions } = useQuery<ComprasGastosFilterOptions>({
    queryKey: ["/api/compras-gastos/filter-options-baseline", "gastos", dateRange],
    queryFn: async () => {
      const res = await fetch(`/api/compras-gastos/filter-options?${gastosBaselineParams.toString()}`, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch filter options");
      return res.json();
    },
    staleTime: 5 * 60 * 1000,
  });

  const allCgFilterOptions = activeTab === 'gastos' ? gastosBaselineOptions : comprasBaselineOptions;

  const { data: cgFilterOptions } = useQuery<ComprasGastosFilterOptions>({
    queryKey: ["/api/compras-gastos/filter-options", debouncedCgFilters, debouncedCgFilterModes, activeTab, dateRange],
    queryFn: async () => {
      const url = filterQueryString ? `/api/compras-gastos/filter-options?${filterQueryString}` : "/api/compras-gastos/filter-options";
      const res = await fetch(url, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch filter options");
      return res.json();
    },
    staleTime: 2 * 60 * 1000,
  });

  const activeSucursales = activeTab === 'gastos' ? FIXED_SUCURSALES_GASTOS : FIXED_SUCURSALES;

  const handleCgFilterChange = (key: keyof ComprasGastosFilters, values: string[]) => {
    setCgFilters(prev => ({ ...prev, [key]: values }));
  };

  const handleCgFilterModeChange = (key: keyof ComprasGastosFilters, mode: "include" | "exclude") => {
    setCgFilterModes(prev => ({ ...prev, [key]: mode }));
    setCgFilters(prev => ({ ...prev, [key]: [] }));
  };

  const hasCgActiveFilters =
    cgFilters.sucursal_numaris.length > 0 ||
    cgFilters.vendor_name.length > 0 ||
    cgFilters.categoria.length > 0 ||
    cgFilterModes.sucursal_numaris === "exclude" ||
    cgFilterModes.vendor_name === "exclude" ||
    cgFilterModes.categoria === "exclude";

  const clearCgFilters = () => {
    setCgFilters({ ...defaultComprasGastosFilters });
    setCgFilterModes({ ...defaultCgFilterModes });
    setDebouncedCgFilters({ ...defaultComprasGastosFilters });
    setDebouncedCgFilterModes({ ...defaultCgFilterModes });
    if (cgDebounceTimer.current) clearTimeout(cgDebounceTimer.current);
  };

  interface BillTotalRow {
    id: number;
    fechaEmision: string | null;
    folioBill: string;
    vendorName: string;
    sucursalNumaris: string;
    subtotal: number;
    total: number;
    dias: number;
    fechaPago: string | null;
    dashboard: string;
    categoria: string;
    catFactura: string;
  }

  interface BillOpenRow {
    id: number;
    fechaEmision: string | null;
    folioBill: string;
    vendorName: string;
    sucursalNumaris: string;
    subtotal: number;
    total: number;
    balance: number;
    dias: number;
    billStatus: string;
    dashboard: string;
    categoria: string;
    catFactura: string;
  }

  const FIXED_BT_DASHBOARD = ["Compras", "Gastos", "Otros"];
  const BT_COMPRAS_CATEGORIAS = ["Equipos GPS", "Material Instalación", "Material Consumible", "Paquetería Proveedor", "Costo Recurrente"];
  const BT_GASTOS_CATEGORIAS = ["Equipo de Computo y Mobiliario de Oficina", "Gastos de Recursos Humanos", "Gastos de Logistica", "Gastos de Sistemas", "Gastos de Oficina"];
  const BT_OTROS_CATEGORIAS = ["Otros"];
  const ALL_BT_CATEGORIAS = [...BT_COMPRAS_CATEGORIAS, ...BT_GASTOS_CATEGORIAS, ...BT_OTROS_CATEGORIAS];

  const [btDashboardFilter, setBtDashboardFilter] = useState<string[]>([]);
  const [btVendorFilter, setBtVendorFilter] = useState<string[]>([]);
  const [btCategoriaFilter, setBtCategoriaFilter] = useState<string[]>([]);
  const [btCatFacturaFilter, setBtCatFacturaFilter] = useState<string[]>([]);

  const [btFilterModes, setBtFilterModes] = useState<{
    dashboard: FilterMode;
    vendor_name: FilterMode;
    categoria: FilterMode;
    cat_factura: FilterMode;
  }>({ dashboard: "include", vendor_name: "include", categoria: "include", cat_factura: "include" });

  const handleBtFilterModeChange = (key: keyof typeof btFilterModes, mode: FilterMode) => {
    setBtFilterModes(prev => ({ ...prev, [key]: mode }));
  };

  const btAvailableCategorias = (() => {
    if (btDashboardFilter.length === 0) return ALL_BT_CATEGORIAS;
    return [
      ...(btDashboardFilter.includes("Compras") ? BT_COMPRAS_CATEGORIAS : []),
      ...(btDashboardFilter.includes("Gastos") ? BT_GASTOS_CATEGORIAS : []),
      ...(btDashboardFilter.includes("Otros") ? BT_OTROS_CATEGORIAS : []),
    ];
  })();

  const hasBtActiveFilters = btDashboardFilter.length > 0 || btVendorFilter.length > 0 || btCategoriaFilter.length > 0 || btCatFacturaFilter.length > 0 ||
    btFilterModes.dashboard === "exclude" || btFilterModes.vendor_name === "exclude" || btFilterModes.categoria === "exclude" || btFilterModes.cat_factura === "exclude";
  const clearBtFilters = () => {
    setBtDashboardFilter([]);
    setBtVendorFilter([]);
    setBtCategoriaFilter([]);
    setBtCatFacturaFilter([]);
    setBtFilterModes({ dashboard: "include", vendor_name: "include", categoria: "include", cat_factura: "include" });
  };

  const btQueryParams = new URLSearchParams();
  if (dateRange.startDate) btQueryParams.set("startDate", dateRange.startDate);
  if (dateRange.endDate) btQueryParams.set("endDate", dateRange.endDate);
  if (btDashboardFilter.length > 0) {
    btQueryParams.set("dashboard", btDashboardFilter.join(","));
    if (btFilterModes.dashboard === "exclude") btQueryParams.set("dashboard_mode", "exclude");
  }
  if (btVendorFilter.length > 0) {
    btQueryParams.set("vendor_name", btVendorFilter.join("|"));
    if (btFilterModes.vendor_name === "exclude") btQueryParams.set("vendor_name_mode", "exclude");
  }
  if (btCategoriaFilter.length > 0) {
    btQueryParams.set("categoria", btCategoriaFilter.join(","));
    if (btFilterModes.categoria === "exclude") btQueryParams.set("categoria_mode", "exclude");
  }
  if (btCatFacturaFilter.length > 0) {
    btQueryParams.set("cat_factura", btCatFacturaFilter.join(","));
    if (btFilterModes.cat_factura === "exclude") btQueryParams.set("cat_factura_mode", "exclude");
  }
  const btQs = btQueryParams.toString();

  const btQsNoCat = (() => {
    const p = new URLSearchParams(btQueryParams);
    p.delete("categoria");
    p.delete("categoria_mode");
    return p.toString();
  })();
  const btQsNoVendor = (() => {
    const p = new URLSearchParams(btQueryParams);
    p.delete("vendor_name");
    p.delete("vendor_name_mode");
    return p.toString();
  })();
  const btQsNoDates = (() => {
    const p = new URLSearchParams(btQueryParams);
    p.delete("startDate");
    p.delete("endDate");
    return p.toString();
  })();

  const { data: btFilterOptions } = useQuery<{ vendor_name: string[]; cat_factura: string[] }>({
    queryKey: ["/api/compras-gastos/bills-total/filter-options", btQs],
    queryFn: async () => {
      const url = `/api/compras-gastos/bills-total/filter-options${btQs ? "?" + btQs : ""}`;
      const res = await fetch(url, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch bt filter options");
      return res.json();
    },
    enabled: activeTab === "dias-credito",
  });

  const { data: billsTotal, isLoading: isLoadingBillsTotal } = useQuery<BillTotalRow[]>({
    queryKey: ["/api/compras-gastos/bills-total", btQs],
    queryFn: async () => {
      const url = `/api/compras-gastos/bills-total${btQs ? "?" + btQs : ""}`;
      const res = await fetch(url, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch bills-total");
      return res.json();
    },
    enabled: activeTab === "dias-credito",
  });

  const btQsChart = (() => {
    const p = new URLSearchParams(btQueryParams);
    p.delete("startDate");
    p.delete("endDate");
    return p.toString();
  })();

  const { data: billsTotalChart, isLoading: isLoadingBillsTotalChart } = useQuery<BillTotalRow[]>({
    queryKey: ["/api/compras-gastos/bills-total", btQsChart, "chart"],
    queryFn: async () => {
      const url = `/api/compras-gastos/bills-total${btQsChart ? "?" + btQsChart : ""}`;
      const res = await fetch(url, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch bills-total-chart");
      return res.json();
    },
    enabled: activeTab === "dias-credito",
  });

  const { data: billsTotalNoCat } = useQuery<BillTotalRow[]>({
    queryKey: ["/api/compras-gastos/bills-total", btQsNoCat, "no-cat"],
    queryFn: async () => {
      const url = `/api/compras-gastos/bills-total${btQsNoCat ? "?" + btQsNoCat : ""}`;
      const res = await fetch(url, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch bills-total-no-cat");
      return res.json();
    },
    enabled: activeTab === "dias-credito" && btCategoriaFilter.length > 0,
  });

  const { data: billsTotalNoVendor } = useQuery<BillTotalRow[]>({
    queryKey: ["/api/compras-gastos/bills-total", btQsNoVendor, "no-vendor"],
    queryFn: async () => {
      const url = `/api/compras-gastos/bills-total${btQsNoVendor ? "?" + btQsNoVendor : ""}`;
      const res = await fetch(url, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch bills-total-no-vendor");
      return res.json();
    },
    enabled: activeTab === "dias-credito" && btVendorFilter.length > 0,
  });

  const { data: billsOpen, isLoading: isLoadingBillsOpen } = useQuery<BillOpenRow[]>({
    queryKey: ["/api/compras-gastos/bills-open", btQsNoDates],
    queryFn: async () => {
      const url = `/api/compras-gastos/bills-open${btQsNoDates ? "?" + btQsNoDates : ""}`;
      const res = await fetch(url, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch bills-open");
      return res.json();
    },
    enabled: activeTab === "dias-credito",
  });

  type BoFacturaSortKey = 'folioBill' | 'vendorName' | 'categoria' | 'dashboard' | 'fechaEmision' | 'dias' | 'billStatus' | 'balance';
  const [boFacturaSort, setBoFacturaSort] = useState<{ key: BoFacturaSortKey; dir: 'asc' | 'desc' }>({ key: 'fechaEmision', dir: 'desc' });
  const [selectedAgingBucket, setSelectedAgingBucket] = useState<number | null>(null);

  type BtVendorSortKey = 'vendor' | 'dias' | 'total' | 'count';
  const [btVendorSort, setBtVendorSort] = useState<{ key: BtVendorSortKey; dir: 'asc' | 'desc' }>({ key: 'total', dir: 'desc' });

  type BtCategoriaSortKey = 'categoria' | 'dias' | 'total' | 'count' | '_order';
  const [btCategoriaSort, setBtCategoriaSort] = useState<{ key: BtCategoriaSortKey; dir: 'asc' | 'desc' }>({ key: '_order', dir: 'asc' });

  type BtFacturaSortKey = 'folioBill' | 'vendorName' | 'categoria' | 'dashboard' | 'fechaEmision' | 'fechaPago' | 'dias' | 'total';
  const [btFacturaSort, setBtFacturaSort] = useState<{ key: BtFacturaSortKey; dir: 'asc' | 'desc' }>({ key: 'fechaPago', dir: 'desc' });
  const [selectedQuadrant, setSelectedQuadrant] = useState<number | null>(null);

  const lastMonthLabel = (() => {
    const lm = now.getMonth() === 0 ? 11 : now.getMonth() - 1;
    const lmYear = now.getMonth() === 0 ? now.getFullYear() - 1 : now.getFullYear();
    const monthNames = ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"];
    return `${monthNames[lm]} ${lmYear}`;
  })();

  const { data: totals, isLoading } = useQuery<ComprasGastosTotals>({
    queryKey: ["/api/compras-gastos/totals", activeTab, period, debouncedCgFilters, debouncedCgFilterModes, customStartMonth, customStartYear, customEndMonth, customEndYear],
    queryFn: async () => {
      const url = `/api/compras-gastos/totals?${queryString}`;
      const res = await fetch(url, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch compras-gastos totals");
      return res.json();
    },
  });

  const { data: categoriaData, isLoading: isLoadingCategorias } = useQuery<ComprasGastosCategoria[]>({
    queryKey: ["/api/compras-gastos/by-categoria", activeTab, period, debouncedCgFilters, debouncedCgFilterModes, customStartMonth, customStartYear, customEndMonth, customEndYear],
    queryFn: async () => {
      const url = `/api/compras-gastos/by-categoria?${queryString}`;
      const res = await fetch(url, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch compras-gastos by categoria");
      return res.json();
    },
  });

  const equiposGpsQueryString = new URLSearchParams();
  equiposGpsQueryString.set("cat", "Equipos GPS");
  if (dateRange.startDate) equiposGpsQueryString.set("startDate", dateRange.startDate);
  if (dateRange.endDate) equiposGpsQueryString.set("endDate", dateRange.endDate);
  if (debouncedCgFilters.sucursal_numaris.length > 0) {
    equiposGpsQueryString.set("sucursal_numaris", debouncedCgFilters.sucursal_numaris.join(","));
    if (debouncedCgFilterModes.sucursal_numaris === "exclude") equiposGpsQueryString.set("sucursal_numaris_mode", "exclude");
  }
  if (debouncedCgFilters.vendor_name.length > 0) {
    equiposGpsQueryString.set("vendor_name", debouncedCgFilters.vendor_name.join("|"));
    if (debouncedCgFilterModes.vendor_name === "exclude") equiposGpsQueryString.set("vendor_name_mode", "exclude");
  }

  const { data: equiposGpsDetail, isLoading: isLoadingEquiposDetail } = useQuery<{ byVendor: { vendor: string; real: number; presupuesto: number }[]; byItem: { item: string; quantity: number; real: number }[] }>({
    queryKey: ["/api/compras-gastos/categoria-detail", "Equipos GPS", period, debouncedCgFilters, debouncedCgFilterModes, customStartMonth, customStartYear, customEndMonth, customEndYear],
    queryFn: async () => {
      const res = await fetch(`/api/compras-gastos/categoria-detail?${equiposGpsQueryString.toString()}`, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch equipos GPS detail");
      return res.json();
    },
    enabled: activeTab === "compras",
  });

  const equiposGpsFilteredQs = new URLSearchParams(equiposGpsQueryString.toString());
  if (selectedGpsVendors.length > 0) equiposGpsFilteredQs.set("vendor_name", selectedGpsVendors.join("|"));
  const { data: equiposGpsFiltered, isLoading: isLoadingEquiposFiltered } = useQuery<{ byVendor: { vendor: string; real: number; presupuesto: number }[]; byItem: { item: string; quantity: number; real: number }[] }>({
    queryKey: ["/api/compras-gastos/categoria-detail", "Equipos GPS", period, debouncedCgFilters, debouncedCgFilterModes, customStartMonth, customStartYear, customEndMonth, customEndYear, selectedGpsVendors],
    queryFn: async () => {
      const res = await fetch(`/api/compras-gastos/categoria-detail?${equiposGpsFilteredQs.toString()}`, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch equipos GPS filtered");
      return res.json();
    },
    enabled: activeTab === "compras" && selectedGpsVendors.length > 0,
  });
  const gpsItemsData = selectedGpsVendors.length > 0 ? equiposGpsFiltered : equiposGpsDetail;
  const isLoadingGpsItems = selectedGpsVendors.length > 0 ? isLoadingEquiposFiltered : isLoadingEquiposDetail;

  const equiposGpsMonthlyQs = new URLSearchParams();
  equiposGpsMonthlyQs.set("cat", "Equipos GPS");
  if (debouncedCgFilters.sucursal_numaris.length > 0) {
    equiposGpsMonthlyQs.set("sucursal_numaris", debouncedCgFilters.sucursal_numaris.join(","));
    if (debouncedCgFilterModes.sucursal_numaris === "exclude") equiposGpsMonthlyQs.set("sucursal_numaris_mode", "exclude");
  }
  const gpsMonthlyVendorFilter = selectedGpsVendors.length > 0 ? selectedGpsVendors : debouncedCgFilters.vendor_name;
  if (gpsMonthlyVendorFilter.length > 0) equiposGpsMonthlyQs.set("vendor_name", gpsMonthlyVendorFilter.join("|"));
  equiposGpsMonthlyQs.set("chartPeriod", gpsChartPeriod);

  const { data: equiposGpsMonthly, isLoading: isLoadingEquiposMonthly } = useQuery<{ month: string; real: number; presupuesto: number }[]>({
    queryKey: ["/api/compras-gastos/categoria-monthly", "Equipos GPS", debouncedCgFilters, debouncedCgFilterModes, selectedGpsVendors, gpsChartPeriod],
    queryFn: async () => {
      const res = await fetch(`/api/compras-gastos/categoria-monthly?${equiposGpsMonthlyQs.toString()}`, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch equipos GPS monthly");
      return res.json();
    },
    enabled: activeTab === "compras",
  });

  const [selectedMiVendors, setSelectedMiVendors] = useState<string[]>([]);
  const [miChartPeriod, setMiChartPeriod] = useState<"13m" | "year">("13m");
  type MiVendorSortKey = 'vendor' | 'real' | 'presupuesto' | 'cumpl';
  type MiItemSortKey = 'item' | 'quantity' | 'real';
  const [miVendorSort, setMiVendorSort] = useState<{ key: MiVendorSortKey; dir: 'asc' | 'desc' }>({ key: 'real', dir: 'desc' });
  const [miItemSort, setMiItemSort] = useState<{ key: MiItemSortKey; dir: 'asc' | 'desc' }>({ key: 'real', dir: 'desc' });

  const miQueryString = new URLSearchParams();
  miQueryString.set("cat", "Material Instalación");
  if (dateRange.startDate) miQueryString.set("startDate", dateRange.startDate);
  if (dateRange.endDate) miQueryString.set("endDate", dateRange.endDate);
  if (debouncedCgFilters.sucursal_numaris.length > 0) {
    miQueryString.set("sucursal_numaris", debouncedCgFilters.sucursal_numaris.join(","));
    if (debouncedCgFilterModes.sucursal_numaris === "exclude") miQueryString.set("sucursal_numaris_mode", "exclude");
  }
  if (debouncedCgFilters.vendor_name.length > 0) {
    miQueryString.set("vendor_name", debouncedCgFilters.vendor_name.join("|"));
    if (debouncedCgFilterModes.vendor_name === "exclude") miQueryString.set("vendor_name_mode", "exclude");
  }

  const { data: miDetail, isLoading: isLoadingMiDetail } = useQuery<{ byVendor: { vendor: string; real: number; presupuesto: number }[]; byItem: { item: string; quantity: number; real: number }[] }>({
    queryKey: ["/api/compras-gastos/categoria-detail", "Material Instalación", period, debouncedCgFilters, debouncedCgFilterModes, customStartMonth, customStartYear, customEndMonth, customEndYear],
    queryFn: async () => {
      const res = await fetch(`/api/compras-gastos/categoria-detail?${miQueryString.toString()}`, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch material instalación detail");
      return res.json();
    },
    enabled: activeTab === "compras",
  });

  const miFilteredQs = new URLSearchParams(miQueryString.toString());
  if (selectedMiVendors.length > 0) miFilteredQs.set("vendor_name", selectedMiVendors.join("|"));
  const { data: miFiltered, isLoading: isLoadingMiFiltered } = useQuery<{ byVendor: { vendor: string; real: number; presupuesto: number }[]; byItem: { item: string; quantity: number; real: number }[] }>({
    queryKey: ["/api/compras-gastos/categoria-detail", "Material Instalación", period, debouncedCgFilters, debouncedCgFilterModes, customStartMonth, customStartYear, customEndMonth, customEndYear, selectedMiVendors],
    queryFn: async () => {
      const res = await fetch(`/api/compras-gastos/categoria-detail?${miFilteredQs.toString()}`, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch material instalación filtered");
      return res.json();
    },
    enabled: activeTab === "compras" && selectedMiVendors.length > 0,
  });
  const miItemsData = selectedMiVendors.length > 0 ? miFiltered : miDetail;
  const isLoadingMiItems = selectedMiVendors.length > 0 ? isLoadingMiFiltered : isLoadingMiDetail;

  const miMonthlyQs = new URLSearchParams();
  miMonthlyQs.set("cat", "Material Instalación");
  if (debouncedCgFilters.sucursal_numaris.length > 0) {
    miMonthlyQs.set("sucursal_numaris", debouncedCgFilters.sucursal_numaris.join(","));
    if (debouncedCgFilterModes.sucursal_numaris === "exclude") miMonthlyQs.set("sucursal_numaris_mode", "exclude");
  }
  const miMonthlyVendorFilter = selectedMiVendors.length > 0 ? selectedMiVendors : debouncedCgFilters.vendor_name;
  if (miMonthlyVendorFilter.length > 0) miMonthlyQs.set("vendor_name", miMonthlyVendorFilter.join("|"));
  miMonthlyQs.set("chartPeriod", miChartPeriod);

  const { data: miMonthly, isLoading: isLoadingMiMonthly } = useQuery<{ month: string; real: number; presupuesto: number }[]>({
    queryKey: ["/api/compras-gastos/categoria-monthly", "Material Instalación", debouncedCgFilters, debouncedCgFilterModes, selectedMiVendors, miChartPeriod],
    queryFn: async () => {
      const res = await fetch(`/api/compras-gastos/categoria-monthly?${miMonthlyQs.toString()}`, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch material instalación monthly");
      return res.json();
    },
    enabled: activeTab === "compras",
  });

  const [selectedMatVendors, setSelectedMatVendors] = useState<string[]>([]);
  const [matChartPeriod, setMatChartPeriod] = useState<"13m" | "year">("13m");
  type MatVendorSortKey = 'vendor' | 'real' | 'presupuesto' | 'cumpl';
  type MatItemSortKey = 'item' | 'quantity' | 'real';
  const [matVendorSort, setMatVendorSort] = useState<{ key: MatVendorSortKey; dir: 'asc' | 'desc' }>({ key: 'real', dir: 'desc' });
  const [matItemSort, setMatItemSort] = useState<{ key: MatItemSortKey; dir: 'asc' | 'desc' }>({ key: 'real', dir: 'desc' });

  const matQueryString = new URLSearchParams();
  matQueryString.set("cat", "Material Consumible");
  if (dateRange.startDate) matQueryString.set("startDate", dateRange.startDate);
  if (dateRange.endDate) matQueryString.set("endDate", dateRange.endDate);
  if (debouncedCgFilters.sucursal_numaris.length > 0) {
    matQueryString.set("sucursal_numaris", debouncedCgFilters.sucursal_numaris.join(","));
    if (debouncedCgFilterModes.sucursal_numaris === "exclude") matQueryString.set("sucursal_numaris_mode", "exclude");
  }
  if (debouncedCgFilters.vendor_name.length > 0) {
    matQueryString.set("vendor_name", debouncedCgFilters.vendor_name.join("|"));
    if (debouncedCgFilterModes.vendor_name === "exclude") matQueryString.set("vendor_name_mode", "exclude");
  }

  const { data: matDetail, isLoading: isLoadingMatDetail } = useQuery<{ byVendor: { vendor: string; real: number; presupuesto: number }[]; byItem: { item: string; quantity: number; real: number }[] }>({
    queryKey: ["/api/compras-gastos/categoria-detail", "Material Consumible", period, debouncedCgFilters, debouncedCgFilterModes, customStartMonth, customStartYear, customEndMonth, customEndYear],
    queryFn: async () => {
      const res = await fetch(`/api/compras-gastos/categoria-detail?${matQueryString.toString()}`, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch material detail");
      return res.json();
    },
    enabled: activeTab === "compras",
  });

  const matFilteredQs = new URLSearchParams(matQueryString.toString());
  if (selectedMatVendors.length > 0) matFilteredQs.set("vendor_name", selectedMatVendors.join("|"));
  const { data: matFiltered, isLoading: isLoadingMatFiltered } = useQuery<{ byVendor: { vendor: string; real: number; presupuesto: number }[]; byItem: { item: string; quantity: number; real: number }[] }>({
    queryKey: ["/api/compras-gastos/categoria-detail", "Material Consumible", period, debouncedCgFilters, debouncedCgFilterModes, customStartMonth, customStartYear, customEndMonth, customEndYear, selectedMatVendors],
    queryFn: async () => {
      const res = await fetch(`/api/compras-gastos/categoria-detail?${matFilteredQs.toString()}`, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch material filtered");
      return res.json();
    },
    enabled: activeTab === "compras" && selectedMatVendors.length > 0,
  });
  const matItemsData = selectedMatVendors.length > 0 ? matFiltered : matDetail;
  const isLoadingMatItems = selectedMatVendors.length > 0 ? isLoadingMatFiltered : isLoadingMatDetail;

  const matMonthlyQs = new URLSearchParams();
  matMonthlyQs.set("cat", "Material Consumible");
  if (debouncedCgFilters.sucursal_numaris.length > 0) {
    matMonthlyQs.set("sucursal_numaris", debouncedCgFilters.sucursal_numaris.join(","));
    if (debouncedCgFilterModes.sucursal_numaris === "exclude") matMonthlyQs.set("sucursal_numaris_mode", "exclude");
  }
  const matMonthlyVendorFilter = selectedMatVendors.length > 0 ? selectedMatVendors : debouncedCgFilters.vendor_name;
  if (matMonthlyVendorFilter.length > 0) matMonthlyQs.set("vendor_name", matMonthlyVendorFilter.join("|"));
  matMonthlyQs.set("chartPeriod", matChartPeriod);

  const { data: matMonthly, isLoading: isLoadingMatMonthly } = useQuery<{ month: string; real: number; presupuesto: number }[]>({
    queryKey: ["/api/compras-gastos/categoria-monthly", "Material Consumible", debouncedCgFilters, debouncedCgFilterModes, selectedMatVendors, matChartPeriod],
    queryFn: async () => {
      const res = await fetch(`/api/compras-gastos/categoria-monthly?${matMonthlyQs.toString()}`, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch material monthly");
      return res.json();
    },
    enabled: activeTab === "compras",
  });

  const [rstChartPeriod, setRstChartPeriod] = useState<"13m" | "year">("13m");
  const [rstExpandedCuentas, setRstExpandedCuentas] = useState<Set<string>>(new Set());
  const rstInitialExpanded = useRef(false);
  const [selectedRstVendors, setSelectedRstVendors] = useState<string[]>([]);

  const rstQueryString = new URLSearchParams();
  rstQueryString.set("cat", "Costo Recurrente");
  if (dateRange.startDate) rstQueryString.set("startDate", dateRange.startDate);
  if (dateRange.endDate) rstQueryString.set("endDate", dateRange.endDate);
  if (debouncedCgFilters.sucursal_numaris.length > 0) {
    rstQueryString.set("sucursal_numaris", debouncedCgFilters.sucursal_numaris.join(","));
    if (debouncedCgFilterModes.sucursal_numaris === "exclude") rstQueryString.set("sucursal_numaris_mode", "exclude");
  }
  if (debouncedCgFilters.vendor_name.length > 0) {
    rstQueryString.set("vendor_name", debouncedCgFilters.vendor_name.join("|"));
    if (debouncedCgFilterModes.vendor_name === "exclude") rstQueryString.set("vendor_name_mode", "exclude");
  }

  type RstGroupedData = { byCuenta: { cuenta: string; vendors: { vendor: string; real: number; presupuesto: number }[]; totalReal: number; totalPresupuesto: number }[] };
  const { data: rstGrouped, isLoading: isLoadingRstGrouped } = useQuery<RstGroupedData>({
    queryKey: ["/api/compras-gastos/categoria-grouped", "Costo Recurrente", period, debouncedCgFilters, debouncedCgFilterModes, customStartMonth, customStartYear, customEndMonth, customEndYear],
    queryFn: async () => {
      const res = await fetch(`/api/compras-gastos/categoria-grouped?${rstQueryString.toString()}`, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch rastreo satelital grouped");
      return res.json();
    },
    enabled: activeTab === "compras",
  });

  useEffect(() => {
    if (rstGrouped?.byCuenta && !rstInitialExpanded.current) {
      rstInitialExpanded.current = true;
      setRstExpandedCuentas(new Set(rstGrouped.byCuenta.map(c => c.cuenta)));
    }
  }, [rstGrouped]);

  const rstMonthlyQs = new URLSearchParams();
  rstMonthlyQs.set("cat", "Costo Recurrente");
  if (debouncedCgFilters.sucursal_numaris.length > 0) {
    rstMonthlyQs.set("sucursal_numaris", debouncedCgFilters.sucursal_numaris.join(","));
    if (debouncedCgFilterModes.sucursal_numaris === "exclude") rstMonthlyQs.set("sucursal_numaris_mode", "exclude");
  }
  const rstMonthlyVendorFilter = selectedRstVendors.length > 0 ? selectedRstVendors : debouncedCgFilters.vendor_name;
  if (rstMonthlyVendorFilter.length > 0) rstMonthlyQs.set("vendor_name", rstMonthlyVendorFilter.join("|"));
  rstMonthlyQs.set("chartPeriod", rstChartPeriod);

  const { data: rstMonthly, isLoading: isLoadingRstMonthly } = useQuery<{ month: string; real: number; presupuesto: number }[]>({
    queryKey: ["/api/compras-gastos/categoria-monthly", "Costo Recurrente", debouncedCgFilters, debouncedCgFilterModes, selectedRstVendors, rstChartPeriod],
    queryFn: async () => {
      const res = await fetch(`/api/compras-gastos/categoria-monthly?${rstMonthlyQs.toString()}`, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch rastreo satelital monthly");
      return res.json();
    },
    enabled: activeTab === "compras",
  });

  const [ecmoChartPeriod, setEcmoChartPeriod] = useState<"13m" | "year">("13m");
  const [ecmoExpandedCuentas, setEcmoExpandedCuentas] = useState<Set<string>>(new Set());
  const [selectedEcmoVendors, setSelectedEcmoVendors] = useState<string[]>([]);

  const ecmoQueryString = new URLSearchParams();
  ecmoQueryString.set("cat", "Equipo de Computo y Mobiliario de Oficina");
  ecmoQueryString.set("tab", "gastos");
  if (dateRange.startDate) ecmoQueryString.set("startDate", dateRange.startDate);
  if (dateRange.endDate) ecmoQueryString.set("endDate", dateRange.endDate);
  if (debouncedCgFilters.sucursal_numaris.length > 0) {
    ecmoQueryString.set("sucursal_numaris", debouncedCgFilters.sucursal_numaris.join(","));
    if (debouncedCgFilterModes.sucursal_numaris === "exclude") ecmoQueryString.set("sucursal_numaris_mode", "exclude");
  }
  if (debouncedCgFilters.vendor_name.length > 0) {
    ecmoQueryString.set("vendor_name", debouncedCgFilters.vendor_name.join("|"));
    if (debouncedCgFilterModes.vendor_name === "exclude") ecmoQueryString.set("vendor_name_mode", "exclude");
  }

  type EcmoGroupedData = { byCuenta: { cuenta: string; vendors: { vendor: string; real: number; presupuesto: number }[]; totalReal: number; totalPresupuesto: number }[] };
  const { data: ecmoGrouped, isLoading: isLoadingEcmoGrouped } = useQuery<EcmoGroupedData>({
    queryKey: ["/api/compras-gastos/categoria-grouped", "Equipo de Computo y Mobiliario de Oficina", "gastos", period, debouncedCgFilters, debouncedCgFilterModes, customStartMonth, customStartYear, customEndMonth, customEndYear],
    queryFn: async () => {
      const res = await fetch(`/api/compras-gastos/categoria-grouped?${ecmoQueryString.toString()}`, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch equipo computo grouped");
      return res.json();
    },
    enabled: activeTab === "gastos",
  });

  useEffect(() => {
    if (ecmoGrouped?.byCuenta) {
      setEcmoExpandedCuentas(new Set(ecmoGrouped.byCuenta.map(c => c.cuenta)));
    }
  }, [ecmoGrouped]);

  const ecmoMonthlyQs = new URLSearchParams();
  ecmoMonthlyQs.set("cat", "Equipo de Computo y Mobiliario de Oficina");
  ecmoMonthlyQs.set("tab", "gastos");
  if (debouncedCgFilters.sucursal_numaris.length > 0) {
    ecmoMonthlyQs.set("sucursal_numaris", debouncedCgFilters.sucursal_numaris.join(","));
    if (debouncedCgFilterModes.sucursal_numaris === "exclude") ecmoMonthlyQs.set("sucursal_numaris_mode", "exclude");
  }
  const ecmoMonthlyVendorFilter = selectedEcmoVendors.length > 0 ? selectedEcmoVendors : debouncedCgFilters.vendor_name;
  if (ecmoMonthlyVendorFilter.length > 0) ecmoMonthlyQs.set("vendor_name", ecmoMonthlyVendorFilter.join("|"));
  ecmoMonthlyQs.set("chartPeriod", ecmoChartPeriod);

  const { data: ecmoMonthly, isLoading: isLoadingEcmoMonthly } = useQuery<{ month: string; real: number; presupuesto: number }[]>({
    queryKey: ["/api/compras-gastos/categoria-monthly", "Equipo de Computo y Mobiliario de Oficina", "gastos", debouncedCgFilters, debouncedCgFilterModes, selectedEcmoVendors, ecmoChartPeriod],
    queryFn: async () => {
      const res = await fetch(`/api/compras-gastos/categoria-monthly?${ecmoMonthlyQs.toString()}`, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch equipo computo monthly");
      return res.json();
    },
    enabled: activeTab === "gastos",
  });

  type EcmoItemSortKey = 'item' | 'quantity' | 'real';
  const [ecmoItemSort, setEcmoItemSort] = useState<{ key: EcmoItemSortKey; dir: 'asc' | 'desc' }>({ key: 'real', dir: 'desc' });

  const ecmoDetailQs = new URLSearchParams();
  ecmoDetailQs.set("cat", "Equipo de Computo y Mobiliario de Oficina");
  ecmoDetailQs.set("tab", "gastos");
  if (dateRange.startDate) ecmoDetailQs.set("startDate", dateRange.startDate);
  if (dateRange.endDate) ecmoDetailQs.set("endDate", dateRange.endDate);
  if (debouncedCgFilters.sucursal_numaris.length > 0) {
    ecmoDetailQs.set("sucursal_numaris", debouncedCgFilters.sucursal_numaris.join(","));
    if (debouncedCgFilterModes.sucursal_numaris === "exclude") ecmoDetailQs.set("sucursal_numaris_mode", "exclude");
  }
  if (debouncedCgFilters.vendor_name.length > 0) {
    ecmoDetailQs.set("vendor_name", debouncedCgFilters.vendor_name.join("|"));
    if (debouncedCgFilterModes.vendor_name === "exclude") ecmoDetailQs.set("vendor_name_mode", "exclude");
  }

  const { data: ecmoDetail, isLoading: isLoadingEcmoDetail } = useQuery<{ byVendor: { vendor: string; real: number; presupuesto: number }[]; byItem: { item: string; quantity: number; real: number }[] }>({
    queryKey: ["/api/compras-gastos/categoria-detail", "Equipo de Computo y Mobiliario de Oficina", "gastos", period, debouncedCgFilters, debouncedCgFilterModes, customStartMonth, customStartYear, customEndMonth, customEndYear],
    queryFn: async () => {
      const res = await fetch(`/api/compras-gastos/categoria-detail?${ecmoDetailQs.toString()}`, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch ecmo detail");
      return res.json();
    },
    enabled: activeTab === "gastos",
  });

  const ecmoFilteredQs = new URLSearchParams();
  ecmoFilteredQs.set("cat", "Equipo de Computo y Mobiliario de Oficina");
  ecmoFilteredQs.set("tab", "gastos");
  if (dateRange.startDate) ecmoFilteredQs.set("startDate", dateRange.startDate);
  if (dateRange.endDate) ecmoFilteredQs.set("endDate", dateRange.endDate);
  if (debouncedCgFilters.sucursal_numaris.length > 0) {
    ecmoFilteredQs.set("sucursal_numaris", debouncedCgFilters.sucursal_numaris.join(","));
    if (debouncedCgFilterModes.sucursal_numaris === "exclude") ecmoFilteredQs.set("sucursal_numaris_mode", "exclude");
  }
  if (selectedEcmoVendors.length > 0) ecmoFilteredQs.set("vendor_name", selectedEcmoVendors.join("|"));
  else if (debouncedCgFilters.vendor_name.length > 0) {
    ecmoFilteredQs.set("vendor_name", debouncedCgFilters.vendor_name.join("|"));
    if (debouncedCgFilterModes.vendor_name === "exclude") ecmoFilteredQs.set("vendor_name_mode", "exclude");
  }

  const { data: ecmoFiltered, isLoading: isLoadingEcmoFiltered } = useQuery<{ byVendor: { vendor: string; real: number; presupuesto: number }[]; byItem: { item: string; quantity: number; real: number }[] }>({
    queryKey: ["/api/compras-gastos/categoria-detail", "Equipo de Computo y Mobiliario de Oficina", "gastos", period, debouncedCgFilters, debouncedCgFilterModes, customStartMonth, customStartYear, customEndMonth, customEndYear, selectedEcmoVendors],
    queryFn: async () => {
      const res = await fetch(`/api/compras-gastos/categoria-detail?${ecmoFilteredQs.toString()}`, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch ecmo filtered");
      return res.json();
    },
    enabled: activeTab === "gastos" && selectedEcmoVendors.length > 0,
  });

  const ecmoItemsData = selectedEcmoVendors.length > 0 ? ecmoFiltered : ecmoDetail;
  const isLoadingEcmoItems = selectedEcmoVendors.length > 0 ? isLoadingEcmoFiltered : isLoadingEcmoDetail;

  const [grhChartPeriod, setGrhChartPeriod] = useState<"13m" | "year">("13m");
  const [grhExpandedCuentas, setGrhExpandedCuentas] = useState<Set<string>>(new Set());
  const [selectedGrhVendors, setSelectedGrhVendors] = useState<string[]>([]);

  const grhQueryString = new URLSearchParams();
  grhQueryString.set("cat", "Gastos de Recursos Humanos");
  grhQueryString.set("tab", "gastos");
  if (dateRange.startDate) grhQueryString.set("startDate", dateRange.startDate);
  if (dateRange.endDate) grhQueryString.set("endDate", dateRange.endDate);
  if (debouncedCgFilters.sucursal_numaris.length > 0) {
    grhQueryString.set("sucursal_numaris", debouncedCgFilters.sucursal_numaris.join(","));
    if (debouncedCgFilterModes.sucursal_numaris === "exclude") grhQueryString.set("sucursal_numaris_mode", "exclude");
  }
  if (debouncedCgFilters.vendor_name.length > 0) {
    grhQueryString.set("vendor_name", debouncedCgFilters.vendor_name.join("|"));
    if (debouncedCgFilterModes.vendor_name === "exclude") grhQueryString.set("vendor_name_mode", "exclude");
  }

  const { data: grhGrouped, isLoading: isLoadingGrhGrouped } = useQuery<EcmoGroupedData>({
    queryKey: ["/api/compras-gastos/categoria-grouped", "Gastos de Recursos Humanos", "gastos", period, debouncedCgFilters, debouncedCgFilterModes, customStartMonth, customStartYear, customEndMonth, customEndYear],
    queryFn: async () => {
      const res = await fetch(`/api/compras-gastos/categoria-grouped?${grhQueryString.toString()}`, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch grh grouped");
      return res.json();
    },
    enabled: activeTab === "gastos",
  });

  useEffect(() => {
    if (grhGrouped?.byCuenta) {
      setGrhExpandedCuentas(new Set(grhGrouped.byCuenta.map(c => c.cuenta)));
    }
  }, [grhGrouped]);

  const grhMonthlyQs = new URLSearchParams();
  grhMonthlyQs.set("cat", "Gastos de Recursos Humanos");
  grhMonthlyQs.set("tab", "gastos");
  if (debouncedCgFilters.sucursal_numaris.length > 0) {
    grhMonthlyQs.set("sucursal_numaris", debouncedCgFilters.sucursal_numaris.join(","));
    if (debouncedCgFilterModes.sucursal_numaris === "exclude") grhMonthlyQs.set("sucursal_numaris_mode", "exclude");
  }
  const grhMonthlyVendorFilter = selectedGrhVendors.length > 0 ? selectedGrhVendors : debouncedCgFilters.vendor_name;
  if (grhMonthlyVendorFilter.length > 0) grhMonthlyQs.set("vendor_name", grhMonthlyVendorFilter.join("|"));
  grhMonthlyQs.set("chartPeriod", grhChartPeriod);

  const { data: grhMonthly, isLoading: isLoadingGrhMonthly } = useQuery<{ month: string; real: number; presupuesto: number }[]>({
    queryKey: ["/api/compras-gastos/categoria-monthly", "Gastos de Recursos Humanos", "gastos", debouncedCgFilters, debouncedCgFilterModes, selectedGrhVendors, grhChartPeriod],
    queryFn: async () => {
      const res = await fetch(`/api/compras-gastos/categoria-monthly?${grhMonthlyQs.toString()}`, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch grh monthly");
      return res.json();
    },
    enabled: activeTab === "gastos",
  });

  const [glChartPeriod, setGlChartPeriod] = useState<"13m" | "year">("13m");
  const [selectedGlVendors, setSelectedGlVendors] = useState<string[]>([]);
  type GlItemSortKey = 'item' | 'quantity' | 'real';
  const [glItemSort, setGlItemSort] = useState<{ key: GlItemSortKey; dir: 'asc' | 'desc' }>({ key: 'real', dir: 'desc' });

  const glQueryString = new URLSearchParams();
  glQueryString.set("cat", "Gastos de Logistica");
  glQueryString.set("tab", "gastos");
  if (dateRange.startDate) glQueryString.set("startDate", dateRange.startDate);
  if (dateRange.endDate) glQueryString.set("endDate", dateRange.endDate);
  if (debouncedCgFilters.sucursal_numaris.length > 0) {
    glQueryString.set("sucursal_numaris", debouncedCgFilters.sucursal_numaris.join(","));
    if (debouncedCgFilterModes.sucursal_numaris === "exclude") glQueryString.set("sucursal_numaris_mode", "exclude");
  }
  if (debouncedCgFilters.vendor_name.length > 0) {
    glQueryString.set("vendor_name", debouncedCgFilters.vendor_name.join("|"));
    if (debouncedCgFilterModes.vendor_name === "exclude") glQueryString.set("vendor_name_mode", "exclude");
  }

  const { data: glDetail, isLoading: isLoadingGlDetail } = useQuery<{ byVendor: { vendor: string; real: number; presupuesto: number }[]; byItem: { item: string; quantity: number; real: number }[] }>({
    queryKey: ["/api/compras-gastos/categoria-detail", "Gastos de Logistica", "gastos", period, debouncedCgFilters, debouncedCgFilterModes, customStartMonth, customStartYear, customEndMonth, customEndYear],
    queryFn: async () => {
      const res = await fetch(`/api/compras-gastos/categoria-detail?${glQueryString.toString()}`, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch gl detail");
      return res.json();
    },
    enabled: activeTab === "gastos",
  });

  const glFilteredQs = new URLSearchParams();
  glFilteredQs.set("cat", "Gastos de Logistica");
  glFilteredQs.set("tab", "gastos");
  if (dateRange.startDate) glFilteredQs.set("startDate", dateRange.startDate);
  if (dateRange.endDate) glFilteredQs.set("endDate", dateRange.endDate);
  if (debouncedCgFilters.sucursal_numaris.length > 0) {
    glFilteredQs.set("sucursal_numaris", debouncedCgFilters.sucursal_numaris.join(","));
    if (debouncedCgFilterModes.sucursal_numaris === "exclude") glFilteredQs.set("sucursal_numaris_mode", "exclude");
  }
  if (selectedGlVendors.length > 0) glFilteredQs.set("vendor_name", selectedGlVendors.join("|"));
  else if (debouncedCgFilters.vendor_name.length > 0) {
    glFilteredQs.set("vendor_name", debouncedCgFilters.vendor_name.join("|"));
    if (debouncedCgFilterModes.vendor_name === "exclude") glFilteredQs.set("vendor_name_mode", "exclude");
  }

  const { data: glFiltered, isLoading: isLoadingGlFiltered } = useQuery<{ byVendor: { vendor: string; real: number; presupuesto: number }[]; byItem: { item: string; quantity: number; real: number }[] }>({
    queryKey: ["/api/compras-gastos/categoria-detail", "Gastos de Logistica", "gastos", period, debouncedCgFilters, debouncedCgFilterModes, customStartMonth, customStartYear, customEndMonth, customEndYear, selectedGlVendors],
    queryFn: async () => {
      const res = await fetch(`/api/compras-gastos/categoria-detail?${glFilteredQs.toString()}`, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch gl filtered");
      return res.json();
    },
    enabled: activeTab === "gastos" && selectedGlVendors.length > 0,
  });

  const glItemsData = selectedGlVendors.length > 0 ? glFiltered : glDetail;
  const isLoadingGlItems = selectedGlVendors.length > 0 ? isLoadingGlFiltered : isLoadingGlDetail;

  const glMonthlyQs = new URLSearchParams();
  glMonthlyQs.set("cat", "Gastos de Logistica");
  glMonthlyQs.set("tab", "gastos");
  if (debouncedCgFilters.sucursal_numaris.length > 0) {
    glMonthlyQs.set("sucursal_numaris", debouncedCgFilters.sucursal_numaris.join(","));
    if (debouncedCgFilterModes.sucursal_numaris === "exclude") glMonthlyQs.set("sucursal_numaris_mode", "exclude");
  }
  const glMonthlyVendorFilter = selectedGlVendors.length > 0 ? selectedGlVendors : debouncedCgFilters.vendor_name;
  if (glMonthlyVendorFilter.length > 0) glMonthlyQs.set("vendor_name", glMonthlyVendorFilter.join("|"));
  glMonthlyQs.set("chartPeriod", glChartPeriod);

  const { data: glMonthly, isLoading: isLoadingGlMonthly } = useQuery<{ month: string; real: number; presupuesto: number }[]>({
    queryKey: ["/api/compras-gastos/categoria-monthly", "Gastos de Logistica", "gastos", debouncedCgFilters, debouncedCgFilterModes, selectedGlVendors, glChartPeriod],
    queryFn: async () => {
      const res = await fetch(`/api/compras-gastos/categoria-monthly?${glMonthlyQs.toString()}`, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch gl monthly");
      return res.json();
    },
    enabled: activeTab === "gastos",
  });

  const [gsChartPeriod, setGsChartPeriod] = useState<"13m" | "year">("13m");
  const [gsExpandedCuentas, setGsExpandedCuentas] = useState<Set<string>>(new Set());
  const [selectedGsVendors, setSelectedGsVendors] = useState<string[]>([]);

  const gsQueryString = new URLSearchParams();
  gsQueryString.set("cat", "Gastos de Sistemas");
  gsQueryString.set("tab", "gastos");
  if (dateRange.startDate) gsQueryString.set("startDate", dateRange.startDate);
  if (dateRange.endDate) gsQueryString.set("endDate", dateRange.endDate);
  if (debouncedCgFilters.sucursal_numaris.length > 0) {
    gsQueryString.set("sucursal_numaris", debouncedCgFilters.sucursal_numaris.join(","));
    if (debouncedCgFilterModes.sucursal_numaris === "exclude") gsQueryString.set("sucursal_numaris_mode", "exclude");
  }
  if (debouncedCgFilters.vendor_name.length > 0) {
    gsQueryString.set("vendor_name", debouncedCgFilters.vendor_name.join("|"));
    if (debouncedCgFilterModes.vendor_name === "exclude") gsQueryString.set("vendor_name_mode", "exclude");
  }

  const { data: gsGrouped, isLoading: isLoadingGsGrouped } = useQuery<EcmoGroupedData>({
    queryKey: ["/api/compras-gastos/categoria-grouped", "Gastos de Sistemas", "gastos", period, debouncedCgFilters, debouncedCgFilterModes, customStartMonth, customStartYear, customEndMonth, customEndYear],
    queryFn: async () => {
      const res = await fetch(`/api/compras-gastos/categoria-grouped?${gsQueryString.toString()}`, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch gs grouped");
      return res.json();
    },
    enabled: activeTab === "gastos",
  });

  useEffect(() => {
    if (gsGrouped?.byCuenta) {
      setGsExpandedCuentas(new Set(gsGrouped.byCuenta.map(c => c.cuenta)));
    }
  }, [gsGrouped]);

  const gsMonthlyQs = new URLSearchParams();
  gsMonthlyQs.set("cat", "Gastos de Sistemas");
  gsMonthlyQs.set("tab", "gastos");
  if (debouncedCgFilters.sucursal_numaris.length > 0) {
    gsMonthlyQs.set("sucursal_numaris", debouncedCgFilters.sucursal_numaris.join(","));
    if (debouncedCgFilterModes.sucursal_numaris === "exclude") gsMonthlyQs.set("sucursal_numaris_mode", "exclude");
  }
  const gsMonthlyVendorFilter = selectedGsVendors.length > 0 ? selectedGsVendors : debouncedCgFilters.vendor_name;
  if (gsMonthlyVendorFilter.length > 0) gsMonthlyQs.set("vendor_name", gsMonthlyVendorFilter.join("|"));
  gsMonthlyQs.set("chartPeriod", gsChartPeriod);

  const { data: gsMonthly, isLoading: isLoadingGsMonthly } = useQuery<{ month: string; real: number; presupuesto: number }[]>({
    queryKey: ["/api/compras-gastos/categoria-monthly", "Gastos de Sistemas", "gastos", debouncedCgFilters, debouncedCgFilterModes, selectedGsVendors, gsChartPeriod],
    queryFn: async () => {
      const res = await fetch(`/api/compras-gastos/categoria-monthly?${gsMonthlyQs.toString()}`, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch gs monthly");
      return res.json();
    },
    enabled: activeTab === "gastos",
  });

  const [goChartPeriod, setGoChartPeriod] = useState<"13m" | "year">("13m");
  const [goExpandedCuentas, setGoExpandedCuentas] = useState<Set<string>>(new Set());
  const [selectedGoVendors, setSelectedGoVendors] = useState<string[]>([]);

  const goQueryString = new URLSearchParams();
  goQueryString.set("cat", "Gastos de Oficina");
  goQueryString.set("tab", "gastos");
  if (dateRange.startDate) goQueryString.set("startDate", dateRange.startDate);
  if (dateRange.endDate) goQueryString.set("endDate", dateRange.endDate);
  if (debouncedCgFilters.sucursal_numaris.length > 0) {
    goQueryString.set("sucursal_numaris", debouncedCgFilters.sucursal_numaris.join(","));
    if (debouncedCgFilterModes.sucursal_numaris === "exclude") goQueryString.set("sucursal_numaris_mode", "exclude");
  }
  if (debouncedCgFilters.vendor_name.length > 0) {
    goQueryString.set("vendor_name", debouncedCgFilters.vendor_name.join("|"));
    if (debouncedCgFilterModes.vendor_name === "exclude") goQueryString.set("vendor_name_mode", "exclude");
  }

  const { data: goGrouped, isLoading: isLoadingGoGrouped } = useQuery<EcmoGroupedData>({
    queryKey: ["/api/compras-gastos/categoria-grouped", "Gastos de Oficina", "gastos", period, debouncedCgFilters, debouncedCgFilterModes, customStartMonth, customStartYear, customEndMonth, customEndYear],
    queryFn: async () => {
      const res = await fetch(`/api/compras-gastos/categoria-grouped?${goQueryString.toString()}`, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch go grouped");
      return res.json();
    },
    enabled: activeTab === "gastos",
  });

  useEffect(() => {
    if (goGrouped?.byCuenta) {
      setGoExpandedCuentas(new Set(goGrouped.byCuenta.map(c => c.cuenta)));
    }
  }, [goGrouped]);

  const goMonthlyQs = new URLSearchParams();
  goMonthlyQs.set("cat", "Gastos de Oficina");
  goMonthlyQs.set("tab", "gastos");
  if (debouncedCgFilters.sucursal_numaris.length > 0) {
    goMonthlyQs.set("sucursal_numaris", debouncedCgFilters.sucursal_numaris.join(","));
    if (debouncedCgFilterModes.sucursal_numaris === "exclude") goMonthlyQs.set("sucursal_numaris_mode", "exclude");
  }
  const goMonthlyVendorFilter = selectedGoVendors.length > 0 ? selectedGoVendors : debouncedCgFilters.vendor_name;
  if (goMonthlyVendorFilter.length > 0) goMonthlyQs.set("vendor_name", goMonthlyVendorFilter.join("|"));
  goMonthlyQs.set("chartPeriod", goChartPeriod);

  const { data: goMonthly, isLoading: isLoadingGoMonthly } = useQuery<{ month: string; real: number; presupuesto: number }[]>({
    queryKey: ["/api/compras-gastos/categoria-monthly", "Gastos de Oficina", "gastos", debouncedCgFilters, debouncedCgFilterModes, selectedGoVendors, goChartPeriod],
    queryFn: async () => {
      const res = await fetch(`/api/compras-gastos/categoria-monthly?${goMonthlyQs.toString()}`, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch go monthly");
      return res.json();
    },
    enabled: activeTab === "gastos",
  });

  const [selectedPaqVendors, setSelectedPaqVendors] = useState<string[]>([]);
  const [paqChartPeriod, setPaqChartPeriod] = useState<"13m" | "year">("13m");
  type PaqVendorSortKey = 'vendor' | 'real' | 'presupuesto' | 'cumpl';
  type PaqItemSortKey = 'item' | 'quantity' | 'real';
  const [paqVendorSort, setPaqVendorSort] = useState<{ key: PaqVendorSortKey; dir: 'asc' | 'desc' }>({ key: 'real', dir: 'desc' });
  const [paqItemSort, setPaqItemSort] = useState<{ key: PaqItemSortKey; dir: 'asc' | 'desc' }>({ key: 'real', dir: 'desc' });

  const paqQueryString = new URLSearchParams();
  paqQueryString.set("cat", "Paquetería Proveedor");
  if (dateRange.startDate) paqQueryString.set("startDate", dateRange.startDate);
  if (dateRange.endDate) paqQueryString.set("endDate", dateRange.endDate);
  if (debouncedCgFilters.sucursal_numaris.length > 0) {
    paqQueryString.set("sucursal_numaris", debouncedCgFilters.sucursal_numaris.join(","));
    if (debouncedCgFilterModes.sucursal_numaris === "exclude") paqQueryString.set("sucursal_numaris_mode", "exclude");
  }
  if (debouncedCgFilters.vendor_name.length > 0) {
    paqQueryString.set("vendor_name", debouncedCgFilters.vendor_name.join("|"));
    if (debouncedCgFilterModes.vendor_name === "exclude") paqQueryString.set("vendor_name_mode", "exclude");
  }

  const { data: paqDetail, isLoading: isLoadingPaqDetail } = useQuery<{ byVendor: { vendor: string; real: number; presupuesto: number }[]; byItem: { item: string; quantity: number; real: number }[] }>({
    queryKey: ["/api/compras-gastos/categoria-detail", "Paquetería Proveedor", period, debouncedCgFilters, debouncedCgFilterModes, customStartMonth, customStartYear, customEndMonth, customEndYear],
    queryFn: async () => {
      const res = await fetch(`/api/compras-gastos/categoria-detail?${paqQueryString.toString()}`, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch paqueteria detail");
      return res.json();
    },
    enabled: activeTab === "compras",
  });

  const paqFilteredQs = new URLSearchParams(paqQueryString.toString());
  if (selectedPaqVendors.length > 0) paqFilteredQs.set("vendor_name", selectedPaqVendors.join("|"));
  const { data: paqFiltered, isLoading: isLoadingPaqFiltered } = useQuery<{ byVendor: { vendor: string; real: number; presupuesto: number }[]; byItem: { item: string; quantity: number; real: number }[] }>({
    queryKey: ["/api/compras-gastos/categoria-detail", "Paquetería Proveedor", period, debouncedCgFilters, debouncedCgFilterModes, customStartMonth, customStartYear, customEndMonth, customEndYear, selectedPaqVendors],
    queryFn: async () => {
      const res = await fetch(`/api/compras-gastos/categoria-detail?${paqFilteredQs.toString()}`, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch paqueteria filtered");
      return res.json();
    },
    enabled: activeTab === "compras" && selectedPaqVendors.length > 0,
  });
  const paqItemsData = selectedPaqVendors.length > 0 ? paqFiltered : paqDetail;
  const isLoadingPaqItems = selectedPaqVendors.length > 0 ? isLoadingPaqFiltered : isLoadingPaqDetail;

  const paqMonthlyQs = new URLSearchParams();
  paqMonthlyQs.set("cat", "Paquetería Proveedor");
  if (debouncedCgFilters.sucursal_numaris.length > 0) {
    paqMonthlyQs.set("sucursal_numaris", debouncedCgFilters.sucursal_numaris.join(","));
    if (debouncedCgFilterModes.sucursal_numaris === "exclude") paqMonthlyQs.set("sucursal_numaris_mode", "exclude");
  }
  const paqMonthlyVendorFilter = selectedPaqVendors.length > 0 ? selectedPaqVendors : debouncedCgFilters.vendor_name;
  if (paqMonthlyVendorFilter.length > 0) paqMonthlyQs.set("vendor_name", paqMonthlyVendorFilter.join("|"));
  paqMonthlyQs.set("chartPeriod", paqChartPeriod);

  const { data: paqMonthly, isLoading: isLoadingPaqMonthly } = useQuery<{ month: string; real: number; presupuesto: number }[]>({
    queryKey: ["/api/compras-gastos/categoria-monthly", "Paquetería Proveedor", debouncedCgFilters, debouncedCgFilterModes, selectedPaqVendors, paqChartPeriod],
    queryFn: async () => {
      const res = await fetch(`/api/compras-gastos/categoria-monthly?${paqMonthlyQs.toString()}`, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch paqueteria monthly");
      return res.json();
    },
    enabled: activeTab === "compras",
  });

  const comprasMonthlyQs = new URLSearchParams();
  comprasMonthlyQs.set("tab", activeTab);
  if (debouncedCgFilters.sucursal_numaris.length > 0) {
    comprasMonthlyQs.set("sucursal_numaris", debouncedCgFilters.sucursal_numaris.join(","));
    if (debouncedCgFilterModes.sucursal_numaris === "exclude") comprasMonthlyQs.set("sucursal_numaris_mode", "exclude");
  }
  if (debouncedCgFilters.vendor_name.length > 0) {
    comprasMonthlyQs.set("vendor_name", debouncedCgFilters.vendor_name.join("|"));
    if (debouncedCgFilterModes.vendor_name === "exclude") comprasMonthlyQs.set("vendor_name_mode", "exclude");
  }
  if (debouncedCgFilters.categoria.length > 0) {
    comprasMonthlyQs.set("categoria", debouncedCgFilters.categoria.join(","));
    if (debouncedCgFilterModes.categoria === "exclude") comprasMonthlyQs.set("categoria_mode", "exclude");
  }
  comprasMonthlyQs.set("chartPeriod", comprasChartPeriod);

  const { data: comprasMonthly, isLoading: isLoadingComprasMonthly } = useQuery<{ month: string; real: number; presupuesto: number }[]>({
    queryKey: ["/api/compras-gastos/compras-monthly", activeTab, debouncedCgFilters, debouncedCgFilterModes, comprasChartPeriod],
    queryFn: async () => {
      const res = await fetch(`/api/compras-gastos/compras-monthly?${comprasMonthlyQs.toString()}`, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch compras monthly");
      return res.json();
    },
  });

  const tabLabel = activeTab === "compras" ? "Compras" : "Gastos";
  const TabIcon = activeTab === "compras" ? ShoppingCart : Receipt;
  const pageTitle = activeTab === "compras"
    ? <>{tabLabel} <span className="font-bold">Numaris</span></>
    : <>{tabLabel} <span className="font-bold">Numaris</span></>;

  const renderPageContent = () => {
    if (activeTab === "dias-credito") {
      const rows = billsTotal || [];
      const avgDias = rows.length > 0 ? parseFloat((rows.reduce((s, r) => s + r.dias, 0) / rows.length).toFixed(1)) : 0;
      const totalMonto = rows.reduce((s, r) => s + r.total, 0);
      const totalFacturas = rows.length;

      const vendorSourceRows = (btVendorFilter.length > 0 ? billsTotalNoVendor : null) || rows;
      const vendorMap = new Map<string, { count: number; totalMonto: number; totalDias: number }>();
      vendorSourceRows.forEach(r => {
        const v = r.vendorName || "Sin proveedor";
        const entry = vendorMap.get(v) || { count: 0, totalMonto: 0, totalDias: 0 };
        entry.count++;
        entry.totalMonto += r.total;
        entry.totalDias += r.dias;
        vendorMap.set(v, entry);
      });
      const vendorRows = Array.from(vendorMap.entries()).map(([vendor, d]) => ({
        vendor,
        count: d.count,
        total: d.totalMonto,
        dias: parseFloat((d.totalDias / d.count).toFixed(1)),
      }));
      const sortedVendors = [...vendorRows].sort((a, b) => {
        const av = a[btVendorSort.key as keyof typeof a];
        const bv = b[btVendorSort.key as keyof typeof b];
        if (typeof av === "number" && typeof bv === "number") return btVendorSort.dir === "asc" ? av - bv : bv - av;
        return btVendorSort.dir === "asc" ? String(av).localeCompare(String(bv)) : String(bv).localeCompare(String(av));
      });

      return (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <h1
              className="text-3xl lg:text-4xl tracking-tight text-[#00244f]"
              style={{ fontFamily: "'Inter', sans-serif" }}
              data-testid="text-bt-title"
            >
              Días de <span className="font-bold">Crédito</span>
            </h1>

            <div className="flex items-center gap-2">
              {getComprasGastosPeriodOptions().filter(opt => opt.id !== "year_2026").map((opt) => (
                <Button
                  key={opt.id}
                  variant="ghost"
                  size="sm"
                  onClick={() => setPeriod(opt.id)}
                  className={period === opt.id ? "bg-[#00244f] text-white !border-[#00244f] hover:bg-[#00244f]/90 hover:text-white" : "text-[#00244f] !border-[#00244f]/30 hover:bg-[#00244f]/10 hover:text-[#00244f]"}
                  data-testid={`period-bt-${opt.id}`}
                >
                  {opt.label}
                </Button>
              ))}

              <MonthGridSelector
                popoverOpen={popoverOpen}
                setPopoverOpen={setPopoverOpen}
                customStartMonth={customStartMonth}
                customStartYear={customStartYear}
                customEndMonth={customEndMonth}
                customEndYear={customEndYear}
                setCustomStartMonth={setCustomStartMonth}
                setCustomStartYear={setCustomStartYear}
                setCustomEndMonth={setCustomEndMonth}
                setCustomEndYear={setCustomEndYear}
                period={period}
                setPeriod={setPeriod}
                activeClassName="bg-[#00244f] text-white !border-[#00244f] hover:bg-[#00244f]/90 hover:text-white"
                inactiveClassName="text-[#00244f] !border-[#00244f]/30 hover:bg-[#00244f]/10 hover:text-[#00244f]"
                testIdPrefix="bt-"
                accentColor="#00244f"
              />
            </div>
          </div>

          <div className="flex items-center gap-2">
            <MultiSelect
              options={FIXED_BT_DASHBOARD}
              allOptions={FIXED_BT_DASHBOARD}
              selected={btDashboardFilter}
              onChange={setBtDashboardFilter}
              placeholder="Tipo"
              searchPlaceholder="Buscar..."
              filterMode={btFilterModes.dashboard}
              onFilterModeChange={(mode) => handleBtFilterModeChange("dashboard", mode)}
              className="text-[#00244f] !border-[#00244f]/30 hover:bg-[#00244f]/10 hover:text-[#00244f] [&_span]:text-[#00244f]/70 [&_.lucide-chevrons-up-down]:text-[#00244f]/60"
              data-testid="filter-bt-dashboard"
            />
            <MultiSelect
              options={btFilterOptions?.vendor_name || []}
              allOptions={btFilterOptions?.vendor_name || []}
              selected={btVendorFilter}
              onChange={setBtVendorFilter}
              placeholder="Proveedor"
              searchPlaceholder="Buscar proveedor..."
              filterMode={btFilterModes.vendor_name}
              onFilterModeChange={(mode) => handleBtFilterModeChange("vendor_name", mode)}
              className="text-[#00244f] !border-[#00244f]/30 hover:bg-[#00244f]/10 hover:text-[#00244f] [&_span]:text-[#00244f]/70 [&_.lucide-chevrons-up-down]:text-[#00244f]/60"
              data-testid="filter-bt-vendor"
            />
            <MultiSelect
              options={btAvailableCategorias}
              allOptions={ALL_BT_CATEGORIAS}
              selected={btCategoriaFilter}
              onChange={setBtCategoriaFilter}
              placeholder="Categoría"
              searchPlaceholder="Buscar categoría..."
              filterMode={btFilterModes.categoria}
              onFilterModeChange={(mode) => handleBtFilterModeChange("categoria", mode)}
              className="text-[#00244f] !border-[#00244f]/30 hover:bg-[#00244f]/10 hover:text-[#00244f] [&_span]:text-[#00244f]/70 [&_.lucide-chevrons-up-down]:text-[#00244f]/60"
              data-testid="filter-bt-categoria"
            />
            <MultiSelect
              options={[...( btFilterOptions?.cat_factura || [])].sort((a, b) => {
                const order = ["< $10k", "$10k – $50k", "$50k – $200k", "> $200k"];
                return (order.indexOf(a) === -1 ? 99 : order.indexOf(a)) - (order.indexOf(b) === -1 ? 99 : order.indexOf(b));
              })}
              allOptions={[...(btFilterOptions?.cat_factura || [])].sort((a, b) => {
                const order = ["< $10k", "$10k – $50k", "$50k – $200k", "> $200k"];
                return (order.indexOf(a) === -1 ? 99 : order.indexOf(a)) - (order.indexOf(b) === -1 ? 99 : order.indexOf(b));
              })}
              selected={btCatFacturaFilter}
              onChange={setBtCatFacturaFilter}
              placeholder="Cat. Factura"
              searchPlaceholder="Buscar..."
              filterMode={btFilterModes.cat_factura}
              onFilterModeChange={(mode) => handleBtFilterModeChange("cat_factura", mode)}
              className="text-[#00244f] !border-[#00244f]/30 hover:bg-[#00244f]/10 hover:text-[#00244f] [&_span]:text-[#00244f]/70 [&_.lucide-chevrons-up-down]:text-[#00244f]/60"
              data-testid="filter-bt-cat-factura"
            />
            <Button
              variant="ghost"
              size="sm"
              onClick={clearBtFilters}
              disabled={!hasBtActiveFilters}
              className="gap-1.5 text-[#00244f]/60 hover:text-[#00244f] shrink-0"
              data-testid="button-clear-bt-filters"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Limpiar
            </Button>
          </div>

          <Card data-testid="kpi-bt-container">
            <CardContent className="p-5">
              {isLoadingBillsTotal ? (
                <div className="grid grid-cols-3 gap-4">
                  <Skeleton className="h-16 w-full" />
                  <Skeleton className="h-16 w-full" />
                  <Skeleton className="h-16 w-full" />
                </div>
              ) : (
                <div className="grid grid-cols-3 divide-x divide-[#e5edf9]">
                  {(() => {
                    const gt55Count = rows.filter(r => r.dias > DC_TARGET).length;
                    const gt55Pct = totalFacturas > 0 ? parseFloat((gt55Count / totalFacturas * 100).toFixed(1)) : 0;
                    return (
                      <div className="pr-5" data-testid="kpi-bt-facturas">
                        <p className="text-xl font-bold text-[#00244f]/60 mb-2">Facturas Pagadas</p>
                        <p className="text-3xl font-bold text-[#00244f]" data-testid="text-bt-total-facturas">{totalFacturas.toLocaleString("es-MX")}</p>
                        <p className="text-xs font-medium text-[#00244f]/40 mt-1.5" data-testid="text-bt-gt55-info">
                          {gt55Count} facturas ({Math.round(gt55Pct)}%) pagadas en más de {DC_TARGET} días
                        </p>
                      </div>
                    );
                  })()}
                  <div className="px-5" data-testid="kpi-bt-total">
                    <p className="text-xl font-bold text-[#00244f]/60 mb-2">Total Pagado</p>
                    <p className="text-3xl font-bold text-[#00244f]" data-testid="text-bt-total-monto">{formatCurrency(totalMonto)}</p>
                  </div>
                  {(() => {
                    const btBarPct = Math.min((avgDias / DC_TARGET) * 100, 100);
                    const btBarColor = avgDias >= DC_TARGET ? "bg-green-500" : avgDias >= 40 ? "bg-yellow-500" : "bg-red-500";
                    const btTextColor = avgDias >= DC_TARGET ? "text-green-600" : avgDias >= 40 ? "text-yellow-600" : "text-red-500";
                    const btBarBg = avgDias >= DC_TARGET ? "bg-green-100" : avgDias >= 40 ? "bg-yellow-100" : "bg-red-100";
                    return (
                      <div className="pl-5" data-testid="kpi-bt-dias">
                        <p className="text-xl font-bold text-[#00244f]/60 mb-2">Días Promedio</p>
                        <p className={`text-3xl font-bold ${btTextColor}`} data-testid="text-bt-avg-dias">
                          {avgDias.toFixed(1)} <span className="text-lg font-semibold text-[#00244f]/60">días</span>
                        </p>
                        <div className="flex items-center gap-3 mt-2">
                          <div className={`flex-1 h-2.5 rounded-full overflow-hidden ${btBarBg}`}>
                            <div
                              className={`h-full rounded-full transition-all duration-500 ${btBarColor}`}
                              style={{ width: `${btBarPct}%` }}
                              data-testid="progress-bt-dias"
                            />
                          </div>
                          <span className="text-xs font-medium text-[#00244f]/40 whitespace-nowrap" data-testid="text-bt-dias-target">Objetivo: {DC_TARGET}</span>
                        </div>
                      </div>
                    );
                  })()}
                </div>
              )}
            </CardContent>
          </Card>

          {(() => {
            const catSourceRows = (btCategoriaFilter.length > 0 ? billsTotalNoCat : null) || rows;
            const categoriaMap = new Map<string, { count: number; totalMonto: number; totalDias: number }>();
            catSourceRows.forEach(r => {
              const c = r.categoria || "Sin categoría";
              const entry = categoriaMap.get(c) || { count: 0, totalMonto: 0, totalDias: 0 };
              entry.count++;
              entry.totalMonto += r.total;
              entry.totalDias += r.dias;
              categoriaMap.set(c, entry);
            });
            const btCategoriaOrder = new Map(ALL_BT_CATEGORIAS.map((c, i) => [c, i]));
            const categoriaRows = Array.from(categoriaMap.entries()).map(([categoria, d]) => ({
              categoria,
              count: d.count,
              total: d.totalMonto,
              dias: parseFloat((d.totalDias / d.count).toFixed(1)),
              _order: btCategoriaOrder.get(categoria) ?? 999,
            }));
            const sortedCategorias = [...categoriaRows].sort((a, b) => {
              const key = btCategoriaSort.key as keyof typeof a;
              const av = a[key];
              const bv = b[key];
              if (typeof av === "number" && typeof bv === "number") return btCategoriaSort.dir === "asc" ? av - bv : bv - av;
              return btCategoriaSort.dir === "asc" ? String(av).localeCompare(String(bv)) : String(bv).localeCompare(String(av));
            });

            const handleCategoriaRowClick = (categoria: string, e: React.MouseEvent) => {
              const isCtrl = e.ctrlKey || e.metaKey;
              if (isCtrl && btFilterModes.categoria === "include") {
                const already = btCategoriaFilter.includes(categoria);
                if (already) {
                  const next = btCategoriaFilter.filter(c => c !== categoria);
                  setBtCategoriaFilter(next);
                } else {
                  setBtCategoriaFilter([...btCategoriaFilter, categoria]);
                }
              } else {
                if (btCategoriaFilter.length === 1 && btCategoriaFilter[0] === categoria && btFilterModes.categoria === "include") {
                  setBtCategoriaFilter([]);
                } else {
                  setBtCategoriaFilter([categoria]);
                  setBtFilterModes(prev => ({ ...prev, categoria: "include" }));
                }
              }
            };

            const handleVendorRowClick = (vendor: string, e: React.MouseEvent) => {
              const isCtrl = e.ctrlKey || e.metaKey;
              if (isCtrl && btFilterModes.vendor_name === "include") {
                const already = btVendorFilter.includes(vendor);
                if (already) {
                  const next = btVendorFilter.filter(v => v !== vendor);
                  setBtVendorFilter(next);
                } else {
                  setBtVendorFilter([...btVendorFilter, vendor]);
                }
              } else {
                if (btVendorFilter.length === 1 && btVendorFilter[0] === vendor && btFilterModes.vendor_name === "include") {
                  setBtVendorFilter([]);
                } else {
                  setBtVendorFilter([vendor]);
                  setBtFilterModes(prev => ({ ...prev, vendor_name: "include" }));
                }
              }
            };

            return (
              <div className="grid grid-cols-1 lg:grid-cols-[2fr_3fr] gap-4">
                <Card data-testid="table-bt-categoria">
                  <CardContent className="p-4">
                    <p className="text-xl font-bold text-[#00244f] mb-2">Días Promedio - Categoría</p>
                    {isLoadingBillsTotal ? (
                      <div className="space-y-2">
                        <Skeleton className="h-6 w-full" />
                        <Skeleton className="h-5 w-full" />
                        <Skeleton className="h-5 w-full" />
                      </div>
                    ) : (
                      <div className="overflow-y-auto thin-scrollbar" style={{ height: '384px' }}>
                        <table className="w-full text-xs">
                          <thead className="sticky top-0 bg-card z-10">
                            <tr className="border-b">
                              {([
                                { key: 'categoria' as BtCategoriaSortKey, label: 'Categoría', align: 'text-left pr-3' },
                                { key: 'dias' as BtCategoriaSortKey, label: 'Días Promedio', align: 'text-center px-1.5' },
                                { key: 'count' as BtCategoriaSortKey, label: 'Facturas', align: 'text-center px-1.5' },
                                { key: 'total' as BtCategoriaSortKey, label: 'Total', align: 'text-right pl-1.5' },
                              ]).map(col => (
                                <th
                                  key={col.key}
                                  className={`${col.align} py-1.5 font-semibold text-muted-foreground cursor-pointer select-none hover:text-foreground transition-colors`}
                                  onClick={() => setBtCategoriaSort(prev => ({ key: col.key, dir: prev.key === col.key && prev.dir === 'desc' ? 'asc' : 'desc' }))}
                                  data-testid={`th-bt-cat-${col.key}`}
                                >
                                  <span className="inline-flex items-center gap-1">
                                    {col.label}
                                    {btCategoriaSort.key === col.key && (btCategoriaSort.dir === 'desc' ? <ArrowDown className="h-3 w-3" /> : <ArrowUp className="h-3 w-3" />)}
                                  </span>
                                </th>
                              ))}
                            </tr>
                          </thead>
                          <tbody>
                            {sortedCategorias.map(row => {
                              const isActive = btCategoriaFilter.includes(row.categoria) && btFilterModes.categoria === "include";
                              const diasColor = row.dias >= DC_TARGET ? "text-green-600" : row.dias >= 40 ? "text-yellow-600" : "text-red-500";
                              return (
                                <tr
                                  key={row.categoria}
                                  className={`border-b last:border-0 cursor-pointer transition-colors ${isActive ? "bg-[#e5edf9]" : "hover:bg-[#f3f6fc]"}`}
                                  onClick={(e) => handleCategoriaRowClick(row.categoria, e)}
                                  data-testid={`row-bt-cat-${row.categoria}`}
                                >
                                  <td className="py-1.5 pr-3 font-medium truncate max-w-[180px]">{row.categoria}</td>
                                  <td className={`py-1.5 px-1.5 text-center tabular-nums font-bold ${diasColor}`}>{row.dias.toFixed(1)}</td>
                                  <td className="py-1.5 px-1.5 text-center tabular-nums">{row.count}</td>
                                  <td className="py-1.5 pl-1.5 text-right tabular-nums">{formatCurrency(row.total)}</td>
                                </tr>
                              );
                            })}
                            {sortedCategorias.length === 0 && (
                              <tr><td colSpan={4} className="py-4 text-center text-muted-foreground">Sin datos</td></tr>
                            )}
                          </tbody>
                          <tfoot className="sticky bottom-0 bg-card border-t-2">
                            <tr className="font-bold">
                              <td className="py-2 pr-3 text-[#00244f]">Total</td>
                              <td className={`py-2 px-1.5 text-center tabular-nums ${avgDias >= DC_TARGET ? "text-green-600" : avgDias >= 40 ? "text-yellow-600" : "text-red-500"}`}>{avgDias.toFixed(1)}</td>
                              <td className="py-2 px-1.5 text-center tabular-nums">{totalFacturas}</td>
                              <td className="py-2 pl-1.5 text-right tabular-nums">{formatCurrency(totalMonto)}</td>
                            </tr>
                          </tfoot>
                        </table>
                      </div>
                    )}
                  </CardContent>
                </Card>

                <Card data-testid="table-bt-vendor">
                  <CardContent className="p-4">
                    <p className="text-xl font-bold text-[#00244f] mb-2">Días Promedio - Proveedor</p>
                    {isLoadingBillsTotal ? (
                      <div className="space-y-2">
                        <Skeleton className="h-6 w-full" />
                        <Skeleton className="h-5 w-full" />
                        <Skeleton className="h-5 w-full" />
                      </div>
                    ) : (
                      <div className="overflow-y-auto thin-scrollbar" style={{ height: '384px' }}>
                        <table className="w-full text-xs">
                          <thead className="sticky top-0 bg-card z-10">
                            <tr className="border-b">
                              {([
                                { key: 'vendor' as BtVendorSortKey, label: 'Proveedor', align: 'text-left pr-3' },
                                { key: 'dias' as BtVendorSortKey, label: 'Días Promedio', align: 'text-center px-1.5' },
                                { key: 'count' as BtVendorSortKey, label: 'Facturas', align: 'text-center px-1.5' },
                                { key: 'total' as BtVendorSortKey, label: 'Total', align: 'text-right pl-1.5' },
                              ]).map(col => (
                                <th
                                  key={col.key}
                                  className={`${col.align} py-1.5 font-semibold text-muted-foreground cursor-pointer select-none hover:text-foreground transition-colors`}
                                  onClick={() => setBtVendorSort(prev => ({ key: col.key, dir: prev.key === col.key && prev.dir === 'desc' ? 'asc' : 'desc' }))}
                                  data-testid={`th-bt-vendor-${col.key}`}
                                >
                                  <span className="inline-flex items-center gap-1">
                                    {col.label}
                                    {btVendorSort.key === col.key && (btVendorSort.dir === 'desc' ? <ArrowDown className="h-3 w-3" /> : <ArrowUp className="h-3 w-3" />)}
                                  </span>
                                </th>
                              ))}
                            </tr>
                          </thead>
                          <tbody>
                            {sortedVendors.map(row => {
                              const isActive = btVendorFilter.includes(row.vendor) && btFilterModes.vendor_name === "include";
                              const diasColor = row.dias >= DC_TARGET ? "text-green-600" : row.dias >= 40 ? "text-yellow-600" : "text-red-500";
                              return (
                                <tr
                                  key={row.vendor}
                                  className={`border-b last:border-0 cursor-pointer transition-colors ${isActive ? "bg-[#e5edf9]" : "hover:bg-[#f3f6fc]"}`}
                                  onClick={(e) => handleVendorRowClick(row.vendor, e)}
                                  data-testid={`row-bt-vendor-${row.vendor}`}
                                >
                                  <td className="py-1.5 pr-3 font-medium truncate max-w-[180px]">{row.vendor}</td>
                                  <td className={`py-1.5 px-1.5 text-center tabular-nums font-bold ${diasColor}`}>{row.dias.toFixed(1)}</td>
                                  <td className="py-1.5 px-1.5 text-center tabular-nums">{row.count}</td>
                                  <td className="py-1.5 pl-1.5 text-right tabular-nums">{formatCurrency(row.total)}</td>
                                </tr>
                              );
                            })}
                            {sortedVendors.length === 0 && (
                              <tr><td colSpan={4} className="py-4 text-center text-muted-foreground">Sin datos</td></tr>
                            )}
                          </tbody>
                          <tfoot className="sticky bottom-0 bg-card border-t-2">
                            <tr className="font-bold">
                              <td className="py-2 pr-3 text-[#00244f]">Total ({sortedVendors.length})</td>
                              <td className={`py-2 px-1.5 text-center tabular-nums ${avgDias >= DC_TARGET ? "text-green-600" : avgDias >= 40 ? "text-yellow-600" : "text-red-500"}`}>{avgDias.toFixed(1)}</td>
                              <td className="py-2 px-1.5 text-center tabular-nums">{totalFacturas}</td>
                              <td className="py-2 pl-1.5 text-right tabular-nums">{formatCurrency(totalMonto)}</td>
                            </tr>
                          </tfoot>
                        </table>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </div>
            );
          })()}

          <Card data-testid="chart-bt-trend">
            <CardContent className="p-4">
              <div className="flex items-center gap-2 mb-3 flex-wrap">
                <p className="text-xl font-bold text-[#00244f]">Total Pagado y Días Promedio</p>
                <div className="inline-flex rounded-md border border-[#e5edf9] overflow-visible ml-auto" data-testid="toggle-bt-chart-period">
                  <button
                    onClick={() => setBtChartPeriod("13m")}
                    className={`px-3 py-1 text-xs font-medium transition-colors ${btChartPeriod === "13m" ? "bg-[#00244f] text-white" : "text-[#00244f] hover:bg-[#e5edf9]"}`}
                    style={{ borderRadius: '5px 0 0 5px' }}
                    data-testid="button-bt-chart-13m"
                  >
                    Últimos 13 meses
                  </button>
                  <button
                    onClick={() => setBtChartPeriod("year")}
                    className={`px-3 py-1 text-xs font-medium transition-colors ${btChartPeriod === "year" ? "bg-[#00244f] text-white" : "text-[#00244f] hover:bg-[#e5edf9]"}`}
                    style={{ borderRadius: '0 5px 5px 0' }}
                    data-testid="button-bt-chart-year"
                  >
                    Este Año ({new Date().getFullYear()})
                  </button>
                </div>
              </div>
              {isLoadingBillsTotalChart ? (
                <Skeleton className="h-[280px] w-full" />
              ) : (() => {
                const monthMap = new Map<string, { totalPagado: number; sumDias: number; count: number; label: string }>();
                const r = billsTotalChart || [];
                const monthNames = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
                const now = new Date();

                const generateMonthSlots = (startDate: Date, count: number) => {
                  const slots: { sortKey: string; label: string }[] = [];
                  for (let i = 0; i < count; i++) {
                    const d = new Date(startDate.getFullYear(), startDate.getMonth() + i, 1);
                    const sortKey = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
                    const label = `${monthNames[d.getMonth()]} ${String(d.getFullYear()).slice(2)}`;
                    slots.push({ sortKey, label });
                  }
                  return slots;
                };

                r.forEach(row => {
                  if (!row.fechaPago) return;
                  const d = new Date(row.fechaPago + "T00:00:00");
                  const label = `${monthNames[d.getMonth()]} ${String(d.getFullYear()).slice(2)}`;
                  const sortKey = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
                  const entry = monthMap.get(sortKey) || { totalPagado: 0, sumDias: 0, count: 0, label };
                  entry.totalPagado += row.total;
                  entry.sumDias += row.dias;
                  entry.count++;
                  monthMap.set(sortKey, entry);
                });

                let slots: { sortKey: string; label: string }[];
                if (btChartPeriod === "13m") {
                  const start = new Date(now.getFullYear(), now.getMonth() - 12, 1);
                  slots = generateMonthSlots(start, 13);
                } else {
                  const start = new Date(now.getFullYear(), 0, 1);
                  slots = generateMonthSlots(start, now.getMonth() + 1);
                }

                const chartData = slots.map(s => {
                  const v = monthMap.get(s.sortKey);
                  return {
                    sortKey: s.sortKey,
                    month: s.label,
                    totalPagado: v ? v.totalPagado : 0,
                    diasPromedio: v && v.count > 0 ? Math.max(0, parseFloat((v.sumDias / v.count).toFixed(1))) : 0,
                  };
                });

                if (chartData.length === 0) {
                  return <div className="h-[280px] flex items-center justify-center text-muted-foreground">Sin datos</div>;
                }

                return (
                  <ResponsiveContainer width="100%" height={280}>
                    <ComposedChart data={chartData} margin={{ top: 20, right: 10, left: 0, bottom: 5 }} barCategoryGap="20%">
                      <CartesianGrid strokeDasharray="3 3" stroke="#e5edf9" vertical={false} />
                      <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#6b7280', fontFamily: 'Inter' }} axisLine={{ stroke: '#e5edf9' }} tickLine={false} />
                      <YAxis yAxisId="left" tick={{ fontSize: 11, fill: '#6b7280', fontFamily: 'Inter' }} axisLine={false} tickLine={false} tickFormatter={(v) => v >= 1000000 ? `$${(v / 1000000).toFixed(1)}M` : v >= 1000 ? `$${(v / 1000).toFixed(0)}k` : `$${v}`} />
                      <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 11, fill: '#6b7280', fontFamily: 'Inter' }} axisLine={false} tickLine={false} tickFormatter={(v) => `${v}d`} domain={[0, 'auto']} />
                      <Tooltip
                        formatter={(value: number, name: string) => {
                          if (name === "Total Pagado") return formatCurrency(value);
                          return `${value.toFixed(1)} días`;
                        }}
                        contentStyle={{ borderRadius: '8px', border: '1px solid #e5edf9', boxShadow: '0 4px 12px rgba(0,0,0,0.08)', fontFamily: 'Inter', fontSize: 12 }}
                        cursor={{ fill: 'rgba(50,116,186,0.06)' }}
                      />
                      <Legend verticalAlign="bottom" align="center" iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 12, fontFamily: 'Inter', paddingTop: 8, color: '#374151' }} />
                      <Bar yAxisId="left" dataKey="totalPagado" name="Total Pagado" fill="#00244f" radius={[4, 4, 0, 0]} animationDuration={800}>
                        <LabelList dataKey="totalPagado" position="top" formatter={(v: number) => `$${v >= 1000000 ? `${(v / 1000000).toFixed(1)}M` : v >= 1000 ? `${(v / 1000).toFixed(0)}k` : v}`} style={{ fontSize: 11, fill: '#00244f', fontFamily: 'Inter', fontWeight: 600 }} />
                      </Bar>
                      <Line yAxisId="right" type="monotone" dataKey="diasPromedio" name="Días Promedio" stroke="#6b7280" strokeWidth={2} dot={{ r: 4, fill: '#6b7280', stroke: '#fff', strokeWidth: 2 }} activeDot={{ r: 6 }} animationDuration={800}>
                        <LabelList dataKey="diasPromedio" position="top" content={(props: any) => {
                          const { x, y, value } = props;
                          if (value == null) return null;
                          const text = Number(value).toFixed(1);
                          const textW = text.length * 6.5 + 8;
                          const textH = 16;
                          return (
                            <g>
                              <rect x={x - textW / 2} y={y - textH - 4} width={textW} height={textH} rx={3} fill="white" opacity={0.85} />
                              <text x={x} y={y - 7} textAnchor="middle" fontSize={11} fill="#6b7280" fontFamily="Inter" fontWeight={600}>{text}</text>
                            </g>
                          );
                        }} />
                      </Line>
                    </ComposedChart>
                  </ResponsiveContainer>
                );
              })()}
            </CardContent>
          </Card>

          <div className="grid grid-cols-2 gap-6">
            <Card data-testid="chart-bt-scatter-vendor">
              <CardContent className="p-4">
                <p className="text-xl font-bold text-[#00244f] mb-2">Total Pagado y Días Promedio - Proveedor</p>
                {isLoadingBillsTotal ? (
                  <Skeleton className="h-[340px] w-full" />
                ) : (() => {
                  const scatterData = vendorRows.map(v => ({
                    vendor: v.vendor,
                    diasPromedio: Math.max(0, v.dias),
                    totalPagado: v.total,
                  }));
                  if (scatterData.length === 0) {
                    return <div className="h-[340px] flex items-center justify-center text-muted-foreground">Sin datos</div>;
                  }
                  const scatterAvgDias = scatterData.length > 0 ? scatterData.reduce((s, d) => s + d.diasPromedio, 0) / scatterData.length : 0;
                  const scatterAvgTotal = scatterData.length > 0 ? scatterData.reduce((s, d) => s + d.totalPagado, 0) / scatterData.length : 0;
                  return (
                    <ResponsiveContainer width="100%" height={340}>
                      <ScatterChart margin={{ top: 10, right: 10, left: 0, bottom: 5 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#e5edf9" />
                        <XAxis
                          type="number"
                          dataKey="diasPromedio"
                          name="Días Promedio"
                          domain={[0, 'auto']}
                          tick={{ fontSize: 11, fill: '#6b7280', fontFamily: 'Inter' }}
                          axisLine={{ stroke: '#e5edf9' }}
                          tickLine={false}
                          label={{ value: 'Días Promedio', position: 'insideBottom', offset: -2, fontSize: 11, fill: '#6b7280', fontFamily: 'Inter' }}
                        />
                        <YAxis
                          type="number"
                          dataKey="totalPagado"
                          name="Total Pagado"
                          tick={{ fontSize: 11, fill: '#6b7280', fontFamily: 'Inter' }}
                          axisLine={{ stroke: '#e5edf9' }}
                          tickLine={false}
                          tickFormatter={(v: number) => v >= 1000000 ? `$${(v / 1000000).toFixed(1)}M` : v >= 1000 ? `$${(v / 1000).toFixed(0)}k` : `$${v}`}
                        />
                        <ZAxis range={[60, 60]} />
                        <ReferenceLine x={scatterAvgDias} yAxisId={0} stroke="#9ca3af" strokeDasharray="6 4" strokeWidth={1} />
                        <ReferenceLine y={scatterAvgTotal} yAxisId={0} stroke="#9ca3af" strokeDasharray="6 4" strokeWidth={1} />
                        <Tooltip
                          content={({ active, payload }) => {
                            if (!active || !payload || payload.length === 0) return null;
                            const d = payload[0].payload;
                            return (
                              <div className="rounded-lg border border-[#e5edf9] bg-white px-3 py-2 shadow-md" style={{ fontFamily: 'Inter', fontSize: 12 }}>
                                <p className="font-semibold text-[#00244f] mb-1">{d.vendor}</p>
                                <p className="text-[#6b7280]">Días Promedio: <span className="font-medium text-[#00244f]">{d.diasPromedio.toFixed(1)}</span></p>
                                <p className="text-[#6b7280]">Total Pagado: <span className="font-medium text-[#00244f]">{formatCurrency(d.totalPagado)}</span></p>
                              </div>
                            );
                          }}
                          cursor={{ strokeDasharray: '3 3' }}
                        />
                        <Scatter data={scatterData} fill="#00244f" fillOpacity={0.7} />
                      </ScatterChart>
                    </ResponsiveContainer>
                  );
                })()}
              </CardContent>
            </Card>
            <Card data-testid="table-bt-quadrants">
              <CardContent className="p-4">
                <p className="text-xl font-bold text-[#00244f] mb-2">Cuadrantes - Proveedor</p>
                {isLoadingBillsTotal ? (
                  <div className="space-y-2">
                    <Skeleton className="h-6 w-full" />
                    <Skeleton className="h-5 w-full" />
                    <Skeleton className="h-5 w-full" />
                    <Skeleton className="h-5 w-full" />
                  </div>
                ) : (() => {
                  const qData = vendorRows.map(v => ({
                    vendor: v.vendor,
                    dias: Math.max(0, v.dias),
                    total: v.total,
                  }));
                  const qAvgDias = qData.length > 0 ? qData.reduce((s, d) => s + d.dias, 0) / qData.length : 0;
                  const qAvgTotal = qData.length > 0 ? qData.reduce((s, d) => s + d.total, 0) / qData.length : 0;
                  const quadrants = [
                    { id: 1, label: "Monto alto, pago rápido", vendors: qData.filter(d => d.dias < qAvgDias && d.total >= qAvgTotal) },
                    { id: 2, label: "Monto alto, pago lento", vendors: qData.filter(d => d.dias >= qAvgDias && d.total >= qAvgTotal) },
                    { id: 3, label: "Monto bajo, pago lento", vendors: qData.filter(d => d.dias >= qAvgDias && d.total < qAvgTotal) },
                    { id: 4, label: "Monto bajo, pago rápido", vendors: qData.filter(d => d.dias < qAvgDias && d.total < qAvgTotal) },
                  ];
                  const filteredVendors = selectedQuadrant != null
                    ? (quadrants.find(q => q.id === selectedQuadrant)?.vendors || [])
                    : qData;
                  const sortedFilteredVendors = [...filteredVendors].sort((a, b) => b.total - a.total);
                  return (
                    <div>
                      <p className="text-xs font-medium text-[#00244f]/40 mb-3" data-testid="text-quadrant-avg">
                        Corte: {qAvgDias.toFixed(1)} días / {formatCurrency(qAvgTotal)}
                      </p>
                      <div className="grid grid-cols-2 gap-2 mb-3">
                        {quadrants.map(q => {
                          const isActive = selectedQuadrant === q.id;
                          return (
                            <button
                              key={q.id}
                              className={`px-2.5 py-1.5 rounded-lg text-left transition-colors ${isActive ? "bg-[#00244f] text-white" : "bg-[#f3f6fc] text-[#00244f] hover:bg-[#e5edf9]"}`}
                              onClick={() => setSelectedQuadrant(prev => prev === q.id ? null : q.id)}
                              data-testid={`btn-quadrant-${q.id}`}
                            >
                              <div className="flex items-center justify-between gap-2">
                                <p className={`text-xs font-medium ${isActive ? "text-white/90" : "text-[#00244f]/60"}`}>Q{q.id}: {q.label}</p>
                                <p className={`text-sm font-bold tabular-nums shrink-0 ${isActive ? "text-white" : "text-[#00244f]"}`} data-testid={`text-quadrant-count-${q.id}`}>{q.vendors.length}</p>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                      <div className="overflow-y-auto thin-scrollbar" style={{ maxHeight: '220px' }}>
                        <table className="w-full text-[11px]">
                          <thead className="sticky top-0 bg-card z-10">
                            <tr className="border-b">
                              <th className="text-left py-1.5 pr-3 font-semibold text-muted-foreground">Proveedor</th>
                              <th className="text-center py-1.5 px-1.5 font-semibold text-muted-foreground">Días</th>
                              <th className="text-right py-1.5 pl-1.5 font-semibold text-muted-foreground">Total</th>
                            </tr>
                          </thead>
                          <tbody>
                            {sortedFilteredVendors.map(v => (
                              <tr key={v.vendor} className="border-b last:border-0 hover:bg-[#f3f6fc] transition-colors" data-testid={`row-quadrant-vendor-${v.vendor}`}>
                                <td className="py-1.5 pr-3 font-medium text-[#00244f]/70 truncate max-w-[160px]">{v.vendor}</td>
                                <td className="py-1.5 px-1.5 text-center tabular-nums text-[#00244f]/70">{v.dias.toFixed(0)}</td>
                                <td className="py-1.5 pl-1.5 text-right tabular-nums text-[#00244f]/70">{formatCurrency(v.total)}</td>
                              </tr>
                            ))}
                            {sortedFilteredVendors.length === 0 && (
                              <tr><td colSpan={3} className="py-4 text-center text-muted-foreground">Sin proveedores</td></tr>
                            )}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  );
                })()}
              </CardContent>
            </Card>
          </div>

          <Card data-testid="table-bt-factura">
            <CardContent className="p-4">
              <p className="text-xl font-bold text-[#00244f] mb-2">Facturas Pagadas</p>
              {isLoadingBillsTotal ? (
                <div className="space-y-2">
                  <Skeleton className="h-6 w-full" />
                  <Skeleton className="h-5 w-full" />
                  <Skeleton className="h-5 w-full" />
                </div>
              ) : (() => {
                const facturaRows = rows;
                const sortedFacturas = [...facturaRows].sort((a, b) => {
                  const key = btFacturaSort.key;
                  const av = a[key as keyof BillTotalRow];
                  const bv = b[key as keyof BillTotalRow];
                  if (av == null && bv == null) return 0;
                  if (av == null) return 1;
                  if (bv == null) return -1;
                  if (typeof av === "number" && typeof bv === "number") return btFacturaSort.dir === "asc" ? av - bv : bv - av;
                  return btFacturaSort.dir === "asc" ? String(av).localeCompare(String(bv)) : String(bv).localeCompare(String(av));
                });
                const ftAvgDias = facturaRows.length > 0 ? parseFloat((facturaRows.reduce((s, r) => s + r.dias, 0) / facturaRows.length).toFixed(1)) : 0;
                const ftTotalMonto = facturaRows.reduce((s, r) => s + r.total, 0);

                return (
                  <div className="overflow-y-auto thin-scrollbar" style={{ height: '340px' }}>
                    <table className="w-full text-xs">
                      <thead className="sticky top-0 bg-card z-10">
                        <tr className="border-b">
                          {([
                            { key: 'folioBill' as BtFacturaSortKey, label: 'Folio', align: 'text-left pr-3' },
                            { key: 'vendorName' as BtFacturaSortKey, label: 'Proveedor', align: 'text-left pr-3' },
                            { key: 'categoria' as BtFacturaSortKey, label: 'Categoría', align: 'text-left pr-3' },
                            { key: 'dashboard' as BtFacturaSortKey, label: 'Tipo', align: 'text-left pr-3' },
                            { key: 'fechaEmision' as BtFacturaSortKey, label: 'Fecha Emisión', align: 'text-center px-1.5' },
                            { key: 'fechaPago' as BtFacturaSortKey, label: 'Fecha Pago', align: 'text-center px-1.5' },
                            { key: 'dias' as BtFacturaSortKey, label: 'Días', align: 'text-center px-1.5' },
                            { key: 'total' as BtFacturaSortKey, label: 'Total', align: 'text-right pl-1.5' },
                          ]).map(col => (
                            <th
                              key={col.key}
                              className={`${col.align} py-1.5 font-semibold text-muted-foreground cursor-pointer select-none hover:text-foreground transition-colors`}
                              onClick={() => setBtFacturaSort(prev => ({ key: col.key, dir: prev.key === col.key && prev.dir === 'desc' ? 'asc' : 'desc' }))}
                              data-testid={`th-bt-factura-${col.key}`}
                            >
                              <span className="inline-flex items-center gap-1">
                                {col.label}
                                {btFacturaSort.key === col.key && (btFacturaSort.dir === 'desc' ? <ArrowDown className="h-3 w-3" /> : <ArrowUp className="h-3 w-3" />)}
                              </span>
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {sortedFacturas.map((row, idx) => {
                          const diasColor = row.dias >= DC_TARGET ? "text-green-600" : row.dias >= 40 ? "text-yellow-600" : "text-red-500";
                          return (
                            <tr
                              key={`${row.folioBill}-${idx}`}
                              className="border-b last:border-0 hover:bg-[#f3f6fc] transition-colors"
                              data-testid={`row-bt-factura-${idx}`}
                            >
                              <td className="py-1.5 pr-3 font-medium">{row.folioBill}</td>
                              <td className="py-1.5 pr-3 truncate max-w-[200px]">{row.vendorName}</td>
                              <td className="py-1.5 pr-3 truncate max-w-[160px]">{row.categoria}</td>
                              <td className="py-1.5 pr-3 truncate max-w-[100px]">{row.dashboard}</td>
                              <td className="py-1.5 px-1.5 text-center tabular-nums">{row.fechaEmision ? new Date(row.fechaEmision + "T00:00:00").toLocaleDateString("es-MX", { day: "2-digit", month: "short", year: "numeric" }) : "—"}</td>
                              <td className="py-1.5 px-1.5 text-center tabular-nums">{row.fechaPago ? new Date(row.fechaPago + "T00:00:00").toLocaleDateString("es-MX", { day: "2-digit", month: "short", year: "numeric" }) : "—"}</td>
                              <td className={`py-1.5 px-1.5 text-center tabular-nums font-bold ${diasColor}`}>{row.dias.toFixed(1)}</td>
                              <td className="py-1.5 pl-1.5 text-right tabular-nums">{formatCurrency(row.total)}</td>
                            </tr>
                          );
                        })}
                        {sortedFacturas.length === 0 && (
                          <tr><td colSpan={8} className="py-4 text-center text-muted-foreground">Sin datos</td></tr>
                        )}
                      </tbody>
                      <tfoot className="sticky bottom-0 bg-card border-t-2">
                        <tr className="font-bold">
                          <td className="py-2 pr-3 text-[#00244f]">Total ({facturaRows.length})</td>
                          <td className="py-2 pr-3"></td>
                          <td className="py-2 pr-3"></td>
                          <td className="py-2 pr-3"></td>
                          <td className="py-2 px-1.5"></td>
                          <td className="py-2 px-1.5"></td>
                          <td className={`py-2 px-1.5 text-center tabular-nums ${ftAvgDias >= DC_TARGET ? "text-green-600" : ftAvgDias >= 40 ? "text-yellow-600" : "text-red-500"}`}>{ftAvgDias.toFixed(1)}</td>
                          <td className="py-2 pl-1.5 text-right tabular-nums">{formatCurrency(ftTotalMonto)}</td>
                        </tr>
                      </tfoot>
                    </table>
                  </div>
                );
              })()}
            </CardContent>
          </Card>

          <Card data-testid="kpi-bo-container">
            <CardContent className="p-5">
              {isLoadingBillsOpen ? (
                <div className="grid grid-cols-2 gap-4">
                  <Skeleton className="h-16 w-full" />
                  <Skeleton className="h-16 w-full" />
                </div>
              ) : (() => {
                const openRows = billsOpen || [];
                const openBalance = openRows.reduce((s, r) => s + r.balance, 0);
                return (
                  <div className="grid grid-cols-2 divide-x divide-[#e5edf9]">
                    <div className="pr-5" data-testid="kpi-bo-facturas">
                      <p className="text-xl font-bold text-[#00244f]/60 mb-2">Facturas Pendientes</p>
                      <p className="text-3xl font-bold text-[#00244f]" data-testid="text-bo-total-facturas">{openRows.length.toLocaleString("es-MX")}</p>
                    </div>
                    <div className="pl-5" data-testid="kpi-bo-total">
                      <p className="text-xl font-bold text-[#00244f]/60 mb-2">Importe Pendiente</p>
                      <p className="text-3xl font-bold text-[#00244f]" data-testid="text-bo-total-monto">{formatCurrency(openBalance)}</p>
                    </div>
                  </div>
                );
              })()}
            </CardContent>
          </Card>

          <Card data-testid="aging-bo-container">
            <CardContent className="p-5">
              {isLoadingBillsOpen ? (
                <div className="grid grid-cols-4 gap-4">
                  <Skeleton className="h-16 w-full" />
                  <Skeleton className="h-16 w-full" />
                  <Skeleton className="h-16 w-full" />
                  <Skeleton className="h-16 w-full" />
                </div>
              ) : (() => {
                const openRows = billsOpen || [];
                const buckets = [
                  { label: "0 – 15 días", min: 0, max: 15 },
                  { label: "16 – 30 días", min: 16, max: 30 },
                  { label: "31 – 59 días", min: 31, max: 59 },
                  { label: "60+ días", min: 60, max: Infinity },
                ];
                const bucketData = buckets.map(b => {
                  const rows = openRows.filter(r => r.dias >= b.min && r.dias <= b.max);
                  return { ...b, count: rows.length, total: rows.reduce((s, r) => s + r.balance, 0) };
                });
                return (
                  <div>
                    <p className="text-xl font-bold text-[#00244f] mb-3">Antigüedad de Facturas</p>
                    <div className="grid grid-cols-4 divide-x divide-[#e5edf9]">
                      {bucketData.map((b, i) => (
                        <div
                          key={b.label}
                          className={`cursor-pointer rounded-md transition-colors ${i === 0 ? "pr-4" : i === bucketData.length - 1 ? "pl-4" : "px-4"} ${selectedAgingBucket === i ? "bg-[#3274BA]/10" : "hover:bg-[#f3f6fc]"}`}
                          onClick={() => setSelectedAgingBucket(prev => prev === i ? null : i)}
                          data-testid={`aging-bucket-${i}`}
                        >
                          <p className="text-xs font-semibold mb-1 text-[#00244f]/60">{b.label}</p>
                          <p className="text-lg font-bold text-[#00244f]">{formatCurrency(b.total)}</p>
                          <p className="text-xs text-muted-foreground">{b.count} {b.count === 1 ? "factura" : "facturas"}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })()}
            </CardContent>
          </Card>

          <Card data-testid="table-bo-factura">
            <CardContent className="p-4">
              <p className="text-xl font-bold text-[#00244f] mb-2">Facturas Pendientes</p>
              {isLoadingBillsOpen ? (
                <div className="space-y-2">
                  <Skeleton className="h-6 w-full" />
                  <Skeleton className="h-5 w-full" />
                  <Skeleton className="h-5 w-full" />
                </div>
              ) : (() => {
                const allOpenRows = billsOpen || [];
                const agingRanges = [{ min: 0, max: 15 }, { min: 16, max: 30 }, { min: 31, max: 59 }, { min: 60, max: Infinity }];
                const openRows = selectedAgingBucket !== null
                  ? allOpenRows.filter(r => r.dias >= agingRanges[selectedAgingBucket].min && r.dias <= agingRanges[selectedAgingBucket].max)
                  : allOpenRows;
                const sortedOpen = [...openRows].sort((a, b) => {
                  const key = boFacturaSort.key;
                  const av = a[key as keyof BillOpenRow];
                  const bv = b[key as keyof BillOpenRow];
                  if (av == null && bv == null) return 0;
                  if (av == null) return 1;
                  if (bv == null) return -1;
                  if (typeof av === "number" && typeof bv === "number") return boFacturaSort.dir === "asc" ? av - bv : bv - av;
                  return boFacturaSort.dir === "asc" ? String(av).localeCompare(String(bv)) : String(bv).localeCompare(String(av));
                });
                const openTotalMonto = openRows.reduce((s, r) => s + r.total, 0);

                return (
                  <div className="overflow-y-auto thin-scrollbar" style={{ height: '340px' }}>
                    <table className="w-full text-xs">
                      <thead className="sticky top-0 bg-card z-10">
                        <tr className="border-b">
                          {([
                            { key: 'folioBill' as BoFacturaSortKey, label: 'Folio', align: 'text-left pr-3' },
                            { key: 'vendorName' as BoFacturaSortKey, label: 'Proveedor', align: 'text-left pr-3' },
                            { key: 'categoria' as BoFacturaSortKey, label: 'Categoría', align: 'text-left pr-3' },
                            { key: 'dashboard' as BoFacturaSortKey, label: 'Tipo', align: 'text-left pr-3' },
                            { key: 'billStatus' as BoFacturaSortKey, label: 'Status', align: 'text-center px-1.5' },
                            { key: 'fechaEmision' as BoFacturaSortKey, label: 'Fecha Emisión', align: 'text-center px-1.5' },
                            { key: 'dias' as BoFacturaSortKey, label: 'Días', align: 'text-center px-1.5' },
                            { key: 'balance' as BoFacturaSortKey, label: 'Pendiente', align: 'text-right pl-1.5' },
                          ]).map(col => (
                            <th
                              key={col.key}
                              className={`${col.align} py-1.5 font-semibold text-muted-foreground cursor-pointer select-none hover:text-foreground transition-colors`}
                              onClick={() => setBoFacturaSort(prev => ({ key: col.key, dir: prev.key === col.key && prev.dir === 'desc' ? 'asc' : 'desc' }))}
                              data-testid={`th-bo-factura-${col.key}`}
                            >
                              <span className="inline-flex items-center gap-1">
                                {col.label}
                                {boFacturaSort.key === col.key && (boFacturaSort.dir === 'desc' ? <ArrowDown className="h-3 w-3" /> : <ArrowUp className="h-3 w-3" />)}
                              </span>
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {sortedOpen.map((row, idx) => (
                          <tr
                            key={`${row.folioBill}-${idx}`}
                            className="border-b last:border-0 hover:bg-[#f3f6fc] transition-colors"
                            data-testid={`row-bo-factura-${idx}`}
                          >
                            <td className="py-1.5 pr-3 font-medium">{row.folioBill}</td>
                            <td className="py-1.5 pr-3 truncate max-w-[200px]">{row.vendorName}</td>
                            <td className="py-1.5 pr-3 truncate max-w-[160px]">{row.categoria}</td>
                            <td className="py-1.5 pr-3 truncate max-w-[100px]">{row.dashboard}</td>
                            <td className="py-1.5 px-1.5 text-center">
                              <span className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-semibold leading-tight ${row.billStatus === "Overdue" ? "bg-red-100 text-red-700" : "bg-yellow-100 text-yellow-700"}`}>{row.billStatus || "—"}</span>
                            </td>
                            <td className="py-1.5 px-1.5 text-center tabular-nums">{row.fechaEmision ? new Date(row.fechaEmision + "T00:00:00").toLocaleDateString("es-MX", { day: "2-digit", month: "short", year: "numeric" }) : "—"}</td>
                            <td className="py-1.5 px-1.5 text-center tabular-nums font-bold text-[#00244f]">{row.dias.toFixed(1)}</td>
                            <td className="py-1.5 pl-1.5 text-right tabular-nums">{formatCurrency(row.balance)}</td>
                          </tr>
                        ))}
                        {sortedOpen.length === 0 && (
                          <tr><td colSpan={8} className="py-4 text-center text-muted-foreground">Sin datos</td></tr>
                        )}
                      </tbody>
                      <tfoot className="sticky bottom-0 bg-card border-t-2">
                        <tr className="font-bold">
                          <td className="py-2 pr-3 text-[#00244f]">Total ({openRows.length})</td>
                          <td className="py-2 pr-3"></td>
                          <td className="py-2 pr-3"></td>
                          <td className="py-2 pr-3"></td>
                          <td className="py-2 px-1.5"></td>
                          <td className="py-2 px-1.5"></td>
                          <td className="py-2 px-1.5"></td>
                          <td className="py-2 pl-1.5 text-right tabular-nums">{formatCurrency(openRows.reduce((s, r) => s + r.balance, 0))}</td>
                        </tr>
                      </tfoot>
                    </table>
                  </div>
                );
              })()}
            </CardContent>
          </Card>
        </div>
      );
    }

    return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <h1
          className="text-3xl lg:text-4xl tracking-tight text-[#00244f]"
          style={{ fontFamily: "'Inter', sans-serif" }}
          data-testid="text-dashboard-title"
        >
          {pageTitle}
        </h1>

        <div className="flex items-center gap-2">
          {getComprasGastosPeriodOptions().map((opt) => (
            <Button
              key={opt.id}
              variant="ghost"
              size="sm"
              onClick={() => setPeriod(opt.id)}
              className={period === opt.id ? "bg-[#00244f] text-white !border-[#00244f] hover:bg-[#00244f]/90 hover:text-white" : "text-[#00244f] !border-[#00244f]/30 hover:bg-[#00244f]/10 hover:text-[#00244f]"}
              data-testid={`period-${opt.id}`}
            >
              {opt.label}
            </Button>
          ))}

          <MonthGridSelector
            popoverOpen={popoverOpen}
            setPopoverOpen={setPopoverOpen}
            customStartMonth={customStartMonth}
            customStartYear={customStartYear}
            customEndMonth={customEndMonth}
            customEndYear={customEndYear}
            setCustomStartMonth={setCustomStartMonth}
            setCustomStartYear={setCustomStartYear}
            setCustomEndMonth={setCustomEndMonth}
            setCustomEndYear={setCustomEndYear}
            period={period}
            setPeriod={setPeriod}
            activeClassName="bg-[#00244f] text-white !border-[#00244f] hover:bg-[#00244f]/90 hover:text-white"
            inactiveClassName="text-[#00244f] !border-[#00244f]/30 hover:bg-[#00244f]/10 hover:text-[#00244f]"
            testIdPrefix="cg-"
            accentColor="#00244f"
          />
        </div>
      </div>

      <div className="flex flex-col md:flex-row gap-3">
        <div className="grid grid-cols-2 md:grid-cols-3 gap-3 flex-1">
          <MultiSelect
            options={activeSucursales}
            allOptions={activeSucursales}
            selected={cgFilters.sucursal_numaris}
            onChange={(values) => handleCgFilterChange("sucursal_numaris", values)}
            placeholder="Sucursal"
            searchPlaceholder="Buscar sucursal..."
            className="text-[#00244f] !border-[#00244f]/30 hover:bg-[#00244f]/10 hover:text-[#00244f] [&_span]:text-[#00244f]/70 [&_.lucide-chevrons-up-down]:text-[#00244f]/60"
            data-testid="filter-cg-sucursal"
            filterMode={cgFilterModes.sucursal_numaris}
            onFilterModeChange={(mode) => handleCgFilterModeChange("sucursal_numaris", mode)}
          />

          <MultiSelect
            options={cgFilterOptions?.vendor_name || []}
            allOptions={allCgFilterOptions?.vendor_name || []}
            selected={cgFilters.vendor_name}
            onChange={(values) => handleCgFilterChange("vendor_name", values)}
            placeholder="Proveedor"
            searchPlaceholder="Buscar proveedor..."
            className="text-[#00244f] !border-[#00244f]/30 hover:bg-[#00244f]/10 hover:text-[#00244f] [&_span]:text-[#00244f]/70 [&_.lucide-chevrons-up-down]:text-[#00244f]/60"
            data-testid="filter-cg-vendor"
            filterMode={cgFilterModes.vendor_name}
            onFilterModeChange={(mode) => handleCgFilterModeChange("vendor_name", mode)}
          />

          <MultiSelect
            options={activeTab === 'gastos' ? FIXED_CATEGORIAS_GASTOS_LABELS : FIXED_CATEGORIAS_LABELS}
            allOptions={activeTab === 'gastos' ? FIXED_CATEGORIAS_GASTOS_LABELS : FIXED_CATEGORIAS_LABELS}
            selected={cgFilters.categoria.map(k => (activeTab === 'gastos' ? categoriasGastosKeyToLabel : categoriasKeyToLabel)[k] || k)}
            onChange={(labels) => {
              const toKey = activeTab === 'gastos' ? categoriasGastosLabelToKey : categoriasLabelToKey;
              handleCgFilterChange("categoria", labels.map(l => toKey[l] || l));
            }}
            placeholder="Categoría"
            searchPlaceholder="Buscar categoría..."
            className="text-[#00244f] !border-[#00244f]/30 hover:bg-[#00244f]/10 hover:text-[#00244f] [&_span]:text-[#00244f]/70 [&_.lucide-chevrons-up-down]:text-[#00244f]/60"
            data-testid="filter-cg-categoria"
            filterMode={cgFilterModes.categoria}
            onFilterModeChange={(mode) => handleCgFilterModeChange("categoria", mode)}
          />
        </div>

        <Button
          variant="ghost"
          size="sm"
          onClick={clearCgFilters}
          disabled={!hasCgActiveFilters}
          className="gap-1.5 text-[#00244f]/60 hover:text-[#00244f] shrink-0"
          data-testid="button-clear-cg-filters"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Limpiar
        </Button>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Skeleton className="h-28 w-full" />
          <Skeleton className="h-28 w-full" />
          <Skeleton className="h-28 w-full" />
        </div>
      ) : (() => {
        const real = totals?.subtotalSum ?? 0;
        const presupuesto = totals?.presupuestoSum ?? 0;
        const cumplimiento = presupuesto > 0 ? (real / presupuesto) * 100 : null;
        function getKpiCumplimientoClass(value: number): string {
          if (value >= 0 && value <= 100) return "text-green-600";
          if (value > 100 && value <= 115) return "text-yellow-600";
          return "text-red-500";
        }
        return (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4" data-testid="kpi-container">
            <Card data-testid="kpi-real">
              <CardContent className="p-5">
                <p className="text-xl font-bold text-[#00244f]/60 mb-2">Real</p>
                <p className="text-3xl font-bold text-[#00244f]">
                  {formatCurrency(real)}
                </p>
              </CardContent>
            </Card>
            <Card data-testid="kpi-presupuesto">
              <CardContent className="p-5">
                <p className="text-xl font-bold text-[#00244f]/60 mb-2">Presupuesto</p>
                <p className="text-3xl font-bold text-[#00244f]">
                  {presupuesto > 0 ? formatCurrency(presupuesto) : "—"}
                </p>
              </CardContent>
            </Card>
            <Card data-testid="kpi-cumplimiento">
              <CardContent className="p-5">
                <p className="text-xl font-bold text-[#00244f]/60 mb-2">% Cumplimiento</p>
                {cumplimiento !== null ? (
                  <p className={`text-3xl font-bold ${getKpiCumplimientoClass(cumplimiento)}`}>
                    {cumplimiento.toFixed(1)}%
                  </p>
                ) : (
                  <p className="text-3xl font-bold text-[#00244f]">—</p>
                )}
              </CardContent>
            </Card>
          </div>
        );
      })()}

      {isLoadingCategorias ? (
        <Skeleton className="h-64 w-full" />
      ) : (() => {
        const catMap = new Map<string, { real: number; presupuesto: number }>();
        for (const c of categoriaData || []) {
          catMap.set(c.categoria, { real: c.real, presupuesto: c.presupuesto });
        }
        const currentCategoriaOrder = activeTab === "compras" ? CATEGORIA_ORDER_COMPRAS : CATEGORIA_ORDER_GASTOS;
        const orderedRows = currentCategoriaOrder.map(cat => {
          const data = catMap.get(cat.key) ?? { real: 0, presupuesto: 0 };
          const cumplimiento = data.presupuesto > 0 ? (data.real / data.presupuesto) * 100 : null;
          return {
            key: cat.key,
            label: cat.label,
            tipo: 'tipo' in cat ? (cat as any).tipo as string : undefined,
            icon: cat.icon,
            real: data.real,
            presupuesto: data.presupuesto > 0 ? data.presupuesto : null as number | null,
            cumplimiento,
          };
        });
        const totalReal = orderedRows.reduce((s, r) => s + r.real, 0);
        const totalPresupuesto = orderedRows.reduce((s, r) => s + (r.presupuesto ?? 0), 0);
        const totalCumplimiento = totalPresupuesto > 0 ? (totalReal / totalPresupuesto) * 100 : null;

        function getCumplimientoClasses(value: number): { text: string; bg: string; bar: string } {
          if (value >= 0 && value <= 100) return { text: "text-green-600", bg: "bg-green-100", bar: "bg-green-500" };
          if (value > 100 && value <= 115) return { text: "text-yellow-600", bg: "bg-yellow-100", bar: "bg-yellow-500" };
          return { text: "text-red-500", bg: "bg-red-100", bar: "bg-red-400" };
        }

        return (
          <Card data-testid="table-categorias">
          <CardContent className="p-2 overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b-2 border-[#e5edf9]">
                  <th className="text-left pl-[3.25rem] pr-4 py-2 text-[#00244f]/60 text-base font-semibold">Categoría</th>
                  <th className="text-center px-4 py-2 text-[#00244f]/60 text-base font-semibold">Real</th>
                  <th className="text-center px-4 py-2 text-[#00244f]/60 text-base font-semibold">Presupuesto</th>
                  <th className="text-center px-4 py-2 text-[#00244f]/60 text-base font-semibold w-56">% Cumplimiento</th>
                </tr>
              </thead>
              <tbody>
                {orderedRows.map((row) => {
                  const Icon = row.icon;
                  const colors = row.cumplimiento !== null ? getCumplimientoClasses(row.cumplimiento) : null;
                  return (
                    <tr key={row.key} className="border-b border-[#e5edf9]">
                      <td className="px-4 py-2.5">
                        <div className="flex items-center gap-3">
                          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-[#00244f]/10">
                            <Icon className="h-3.5 w-3.5 text-[#00244f]/60" />
                          </div>
                          <span className="text-[#00244f] font-medium text-base inline-flex items-center whitespace-nowrap">
                            <span className={row.tipo ? "inline-block w-[200px]" : ""}>{row.label}</span>
                            {row.tipo && <span className="text-[#00244f]/50">{row.tipo}</span>}
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-2.5 text-center text-[#00244f] text-base font-medium">{formatCurrency(row.real)}</td>
                      <td className="px-4 py-2.5 text-center text-[#00244f] text-base font-medium">{row.presupuesto !== null ? formatCurrency(row.presupuesto) : "—"}</td>
                      <td className="px-4 py-2.5">
                        {row.cumplimiento !== null && colors ? (
                          <div className="flex items-center justify-center gap-3">
                            <div className={`w-24 h-2 rounded-full overflow-hidden ${colors.bg}`}>
                              <div
                                className={`h-full rounded-full ${colors.bar}`}
                                style={{ width: `${Math.min(row.cumplimiento, 100)}%` }}
                              />
                            </div>
                            <span className={`text-base font-semibold w-16 text-right ${colors.text}`}>
                              {row.cumplimiento.toFixed(1)}%
                            </span>
                          </div>
                        ) : (
                          <span className="text-[#00244f]/40 text-base text-center block">—</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
                <tr className="border-t-2 border-[#00244f]">
                  <td className="px-4 py-2.5">
                    <div className="flex items-center gap-3">
                      <div className="w-7" />
                      <span className="text-[#00244f] font-bold text-base">Total</span>
                    </div>
                  </td>
                  <td className="px-4 py-2.5 text-center text-[#00244f] text-base font-bold">{formatCurrency(totalReal)}</td>
                  <td className="px-4 py-2.5 text-center text-[#00244f] text-base font-bold">{totalPresupuesto > 0 ? formatCurrency(totalPresupuesto) : "—"}</td>
                  <td className="px-4 py-2.5">
                    {(() => {
                      const totalColors = totalCumplimiento !== null ? getCumplimientoClasses(totalCumplimiento) : null;
                      return totalCumplimiento !== null && totalColors ? (
                        <div className="flex items-center justify-center gap-3">
                          <div className={`w-24 h-2 rounded-full overflow-hidden ${totalColors.bg}`}>
                            <div
                              className={`h-full rounded-full ${totalColors.bar}`}
                              style={{ width: `${Math.min(totalCumplimiento, 100)}%` }}
                            />
                          </div>
                          <span className={`text-base font-bold w-16 text-right ${totalColors.text}`}>
                            {totalCumplimiento.toFixed(1)}%
                          </span>
                        </div>
                      ) : (
                        <span className="text-[#00244f]/40 text-base text-right block">—</span>
                      );
                    })()}
                  </td>
                </tr>
              </tbody>
            </table>
          </CardContent>
          </Card>
        );
      })()}

      <Card data-testid={`chart-${activeTab}-monthly`}>
        <CardContent className="p-4">
          <div className="flex items-center gap-2 mb-3 flex-wrap">
            <p className="text-xl font-bold text-[#00244f]">Real vs Presupuesto</p>
            <div className="inline-flex rounded-md border border-[#e5edf9] overflow-visible ml-auto" data-testid="toggle-compras-chart-period">
              <button
                onClick={() => setComprasChartPeriod("13m")}
                className={`px-3 py-1 text-xs font-medium transition-colors ${comprasChartPeriod === "13m" ? "bg-[#00244f] text-white" : "text-[#00244f] hover:bg-[#e5edf9]"}`}
                style={{ borderRadius: '5px 0 0 5px' }}
                data-testid="button-compras-chart-13m"
              >
                Últimos 13 meses
              </button>
              <button
                onClick={() => setComprasChartPeriod("year")}
                className={`px-3 py-1 text-xs font-medium transition-colors ${comprasChartPeriod === "year" ? "bg-[#00244f] text-white" : "text-[#00244f] hover:bg-[#e5edf9]"}`}
                style={{ borderRadius: '0 5px 5px 0' }}
                data-testid="button-compras-chart-year"
              >
                Este Año ({new Date().getFullYear()})
              </button>
            </div>
          </div>
          {isLoadingComprasMonthly ? (
            <Skeleton className="h-[240px] w-full" />
          ) : (
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={comprasMonthly || []} margin={{ top: 20, right: 10, left: 0, bottom: 5 }} barCategoryGap="20%">
                <CartesianGrid strokeDasharray="3 3" stroke="#e5edf9" vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#6b7280', fontFamily: 'Inter' }} axisLine={{ stroke: '#e5edf9' }} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#6b7280', fontFamily: 'Inter' }} axisLine={false} tickLine={false} tickFormatter={(v) => v >= 1000000 ? `$${(v / 1000000).toFixed(1)}M` : v >= 1000 ? `$${(v / 1000).toFixed(0)}k` : `$${v}`} />
                <Tooltip
                  formatter={(value: number) => formatCurrency(value)}
                  contentStyle={{ borderRadius: '8px', border: '1px solid #e5edf9', boxShadow: '0 4px 12px rgba(0,0,0,0.08)', fontFamily: 'Inter', fontSize: 12 }}
                  cursor={{ fill: 'rgba(50,116,186,0.06)' }}
                />
                <Legend verticalAlign="bottom" align="center" iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 12, fontFamily: 'Inter', paddingTop: 8, color: '#374151' }} />
                <Bar dataKey="real" name="Real" fill="#00244f" radius={[4, 4, 0, 0]} animationDuration={800}>
                  <LabelList dataKey="real" position="top" formatter={(v: number) => `$${v >= 1000000 ? `${(v / 1000000).toFixed(1)}M` : v >= 1000 ? `${(v / 1000).toFixed(0)}k` : v}`} style={{ fontSize: 11, fill: '#00244f', fontFamily: 'Inter', fontWeight: 600 }} />
                </Bar>
                <Bar dataKey="presupuesto" name="Presupuesto" fill="#6b7280" radius={[4, 4, 0, 0]} animationDuration={800}>
                  <LabelList dataKey="presupuesto" position="top" formatter={(v: number) => `$${v >= 1000000 ? `${(v / 1000000).toFixed(1)}M` : v >= 1000 ? `${(v / 1000).toFixed(0)}k` : v}`} style={{ fontSize: 11, fill: '#6b7280', fontFamily: 'Inter', fontWeight: 600 }} />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          )}
        </CardContent>
      </Card>

      {activeTab === "compras" && (
        <>
          <div className="grid grid-cols-1 md:grid-cols-[3fr_2fr] gap-6">
            <Card data-testid="table-equipos-vendor">
              <CardContent className="p-4">
                <p className="text-xl font-bold text-[#00244f] mb-2">Compras - Equipos GPS</p>
                {isLoadingEquiposDetail ? (
                  <div className="space-y-2">
                    <Skeleton className="h-6 w-full" />
                    <Skeleton className="h-5 w-full" />
                    <Skeleton className="h-5 w-full" />
                  </div>
                ) : (
                  <div className="overflow-y-auto thin-scrollbar" style={{ height: '384px' }}>
                    <table className="w-full text-xs">
                      <thead className="sticky top-0 bg-card z-10">
                        <tr className="border-b">
                          {([
                            { key: 'vendor' as GpsVendorSortKey, label: 'Proveedor', align: 'text-left pr-3' },
                            { key: 'real' as GpsVendorSortKey, label: 'Real', align: 'text-right px-1.5' },
                            { key: 'presupuesto' as GpsVendorSortKey, label: 'Presupuesto', align: 'text-right px-1.5' },
                            { key: 'cumpl' as GpsVendorSortKey, label: '% Cumpl.', align: 'text-right pl-1.5' },
                          ]).map(col => (
                            <th
                              key={col.key}
                              className={`${col.align} py-1.5 font-semibold text-muted-foreground cursor-pointer select-none hover:text-foreground transition-colors`}
                              onClick={() => setGpsVendorSort(prev => ({ key: col.key, dir: prev.key === col.key && prev.dir === 'desc' ? 'asc' : 'desc' }))}
                              data-testid={`th-gps-vendor-${col.key}`}
                            >
                              <span className="inline-flex items-center gap-1">
                                {col.label}
                                {gpsVendorSort.key === col.key && (gpsVendorSort.dir === 'desc' ? <ArrowDown className="h-3 w-3" /> : <ArrowUp className="h-3 w-3" />)}
                              </span>
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {(() => {
                          const vendorRows = (equiposGpsDetail?.byVendor || []).map(r => ({
                            ...r,
                            cumpl: r.presupuesto > 0 ? (r.real / r.presupuesto) * 100 : null as number | null,
                          }));
                          const sorted = [...vendorRows].sort((a, b) => {
                            const dir = gpsVendorSort.dir === 'asc' ? 1 : -1;
                            if (gpsVendorSort.key === 'vendor') return dir * a.vendor.localeCompare(b.vendor);
                            if (gpsVendorSort.key === 'cumpl') return dir * ((a.cumpl ?? -1) - (b.cumpl ?? -1));
                            return dir * ((a[gpsVendorSort.key] ?? 0) - (b[gpsVendorSort.key] ?? 0));
                          });
                          return sorted.map((row, idx) => (
                            <tr
                              key={idx}
                              className={`border-b last:border-0 cursor-pointer transition-colors ${selectedGpsVendors.includes(row.vendor) ? 'bg-[#e5edf9]' : 'hover:bg-[#f3f6fc]'}`}
                              onClick={(e) => {
                                if (e.ctrlKey || e.metaKey) {
                                  setSelectedGpsVendors(prev => prev.includes(row.vendor) ? prev.filter(v => v !== row.vendor) : [...prev, row.vendor]);
                                } else {
                                  setSelectedGpsVendors(prev => prev.length === 1 && prev[0] === row.vendor ? [] : [row.vendor]);
                                }
                              }}
                              data-testid={`row-gps-vendor-${idx}`}
                            >
                              <td className="py-1.5 pr-3 font-medium truncate max-w-[180px]">{row.vendor}</td>
                              <td className="py-1.5 px-1.5 text-right tabular-nums">{formatCurrency(row.real)}</td>
                              <td className="py-1.5 px-1.5 text-right tabular-nums text-muted-foreground">{row.presupuesto > 0 ? formatCurrency(row.presupuesto) : "—"}</td>
                              <td className="py-1.5 pl-1.5 text-right">
                                <span className={`font-bold tabular-nums ${row.cumpl == null ? 'text-muted-foreground' : row.cumpl <= 100 ? 'text-green-600' : row.cumpl <= 115 ? 'text-yellow-600' : 'text-red-500'}`}>
                                  {row.cumpl == null ? '—' : `${row.cumpl.toFixed(1)}%`}
                                </span>
                              </td>
                            </tr>
                          ));
                        })()}
                        {(!equiposGpsDetail?.byVendor || equiposGpsDetail.byVendor.length === 0) && (
                          <tr>
                            <td colSpan={4} className="py-4 text-center text-muted-foreground">Sin datos para el periodo seleccionado</td>
                          </tr>
                        )}
                      </tbody>
                      {equiposGpsDetail?.byVendor && equiposGpsDetail.byVendor.length > 0 && (() => {
                        const totalReal = equiposGpsDetail.byVendor.reduce((s, r) => s + r.real, 0);
                        const totalPres = equiposGpsDetail.byVendor.reduce((s, r) => s + r.presupuesto, 0);
                        const totalCumpl = totalPres > 0 ? (totalReal / totalPres) * 100 : null;
                        return (
                          <tfoot className="sticky bottom-0 bg-card border-t-2" data-testid="row-gps-vendor-totals">
                            <tr className="font-bold">
                              <td className="py-2 pr-3 text-[#00244f]">Total</td>
                              <td className="py-2 px-1.5 text-right tabular-nums">{formatCurrency(totalReal)}</td>
                              <td className="py-2 px-1.5 text-right tabular-nums text-muted-foreground">{totalPres > 0 ? formatCurrency(totalPres) : "—"}</td>
                              <td className="py-2 pl-1.5 text-right">
                                <span className={`tabular-nums ${totalCumpl == null ? 'text-muted-foreground' : totalCumpl <= 100 ? 'text-green-600' : totalCumpl <= 115 ? 'text-yellow-600' : 'text-red-500'}`}>
                                  {totalCumpl == null ? '—' : `${totalCumpl.toFixed(1)}%`}
                                </span>
                              </td>
                            </tr>
                          </tfoot>
                        );
                      })()}
                    </table>
                  </div>
                )}
              </CardContent>
            </Card>

            <Card data-testid="table-equipos-items">
              <CardContent className="p-4">
                <div className="flex items-center gap-2 mb-2 flex-wrap">
                  <p className="text-xl font-bold text-[#00244f]">Items - Equipos GPS</p>
                  {selectedGpsVendors.map(v => (
                    <span key={v} className="inline-flex items-center gap-1 bg-[#e5edf9] text-[#00244f] text-xs font-medium px-2 py-0.5 rounded-md" data-testid={`badge-gps-vendor-filter-${v}`}>
                      {v}
                      <button onClick={() => setSelectedGpsVendors(prev => prev.filter(x => x !== v))} className="ml-0.5 hover:text-red-500 transition-colors" data-testid={`button-clear-gps-vendor-${v}`}><X className="h-3 w-3" /></button>
                    </span>
                  ))}
                  {selectedGpsVendors.length > 1 && (
                    <button onClick={() => setSelectedGpsVendors([])} className="text-xs text-muted-foreground hover:text-red-500 transition-colors" data-testid="button-clear-all-gps-vendors">Limpiar</button>
                  )}
                </div>
                {isLoadingGpsItems ? (
                  <div className="space-y-2">
                    <Skeleton className="h-6 w-full" />
                    <Skeleton className="h-5 w-full" />
                    <Skeleton className="h-5 w-full" />
                  </div>
                ) : (
                  <div className="overflow-y-auto thin-scrollbar" style={{ height: '384px' }}>
                    <table className="w-full text-xs">
                      <thead className="sticky top-0 bg-card z-10">
                        <tr className="border-b">
                          {([
                            { key: 'item' as GpsItemSortKey, label: 'Item', align: 'text-left pr-3' },
                            { key: 'quantity' as GpsItemSortKey, label: 'Cantidad', align: 'text-right px-1.5' },
                            { key: 'real' as GpsItemSortKey, label: 'Real', align: 'text-right pl-1.5' },
                          ]).map(col => (
                            <th
                              key={col.key}
                              className={`${col.align} py-1.5 font-semibold text-muted-foreground cursor-pointer select-none hover:text-foreground transition-colors`}
                              onClick={() => setGpsItemSort(prev => ({ key: col.key, dir: prev.key === col.key && prev.dir === 'desc' ? 'asc' : 'desc' }))}
                              data-testid={`th-gps-item-${col.key}`}
                            >
                              <span className="inline-flex items-center gap-1">
                                {col.label}
                                {gpsItemSort.key === col.key && (gpsItemSort.dir === 'desc' ? <ArrowDown className="h-3 w-3" /> : <ArrowUp className="h-3 w-3" />)}
                              </span>
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {(() => {
                          const itemRows = gpsItemsData?.byItem || [];
                          const sorted = [...itemRows].sort((a, b) => {
                            const dir = gpsItemSort.dir === 'asc' ? 1 : -1;
                            if (gpsItemSort.key === 'item') return dir * a.item.localeCompare(b.item);
                            return dir * (a[gpsItemSort.key] - b[gpsItemSort.key]);
                          });
                          return sorted.map((row, idx) => (
                            <tr key={idx} className="border-b last:border-0" data-testid={`row-gps-item-${idx}`}>
                              <td className="py-1.5 pr-3 font-medium truncate max-w-[180px]">{row.item}</td>
                              <td className="py-1.5 px-1.5 text-right tabular-nums">{row.quantity.toLocaleString("es-MX")}</td>
                              <td className="py-1.5 pl-1.5 text-right tabular-nums">{formatCurrency(row.real)}</td>
                            </tr>
                          ));
                        })()}
                        {(!gpsItemsData?.byItem || gpsItemsData.byItem.length === 0) && (
                          <tr>
                            <td colSpan={3} className="py-4 text-center text-muted-foreground">Sin datos para el periodo seleccionado</td>
                          </tr>
                        )}
                      </tbody>
                      {gpsItemsData?.byItem && gpsItemsData.byItem.length > 0 && (() => {
                        const totalQty = gpsItemsData.byItem.reduce((s, r) => s + r.quantity, 0);
                        const totalReal = gpsItemsData.byItem.reduce((s, r) => s + r.real, 0);
                        return (
                          <tfoot className="sticky bottom-0 bg-card border-t-2" data-testid="row-gps-item-totals">
                            <tr className="font-bold">
                              <td className="py-2 pr-3 text-[#00244f]">Total</td>
                              <td className="py-2 px-1.5 text-right tabular-nums">{totalQty.toLocaleString("es-MX")}</td>
                              <td className="py-2 pl-1.5 text-right tabular-nums">{formatCurrency(totalReal)}</td>
                            </tr>
                          </tfoot>
                        );
                      })()}
                    </table>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          <Card data-testid="chart-equipos-gps">
            <CardContent className="p-4">
              <div className="flex items-center gap-2 mb-3 flex-wrap">
                <p className="text-xl font-bold text-[#00244f]">Real vs Presupuesto - Equipos GPS</p>
                <div className="inline-flex rounded-md border border-[#e5edf9] overflow-visible ml-auto" data-testid="toggle-gps-chart-period">
                  <button
                    onClick={() => setGpsChartPeriod("13m")}
                    className={`px-3 py-1 text-xs font-medium transition-colors ${gpsChartPeriod === "13m" ? "bg-[#00244f] text-white" : "text-[#00244f] hover:bg-[#e5edf9]"}`}
                    style={{ borderRadius: '5px 0 0 5px' }}
                    data-testid="button-gps-chart-13m"
                  >
                    Últimos 13 meses
                  </button>
                  <button
                    onClick={() => setGpsChartPeriod("year")}
                    className={`px-3 py-1 text-xs font-medium transition-colors ${gpsChartPeriod === "year" ? "bg-[#00244f] text-white" : "text-[#00244f] hover:bg-[#e5edf9]"}`}
                    style={{ borderRadius: '0 5px 5px 0' }}
                    data-testid="button-gps-chart-year"
                  >
                    Este Año ({new Date().getFullYear()})
                  </button>
                </div>
              </div>
              <div className="flex items-center gap-2 mb-2 flex-wrap">
                {selectedGpsVendors.map(v => (
                  <span key={v} className="inline-flex items-center gap-1 bg-[#e5edf9] text-[#00244f] text-xs font-medium px-2 py-0.5 rounded-md" data-testid={`badge-gps-chart-vendor-${v}`}>
                    {v}
                    <button onClick={() => setSelectedGpsVendors(prev => prev.filter(x => x !== v))} className="ml-0.5 hover:text-red-500 transition-colors"><X className="h-3 w-3" /></button>
                  </span>
                ))}
                {selectedGpsVendors.length > 1 && (
                  <button onClick={() => setSelectedGpsVendors([])} className="text-xs text-muted-foreground hover:text-red-500 transition-colors">Limpiar</button>
                )}
              </div>
              {isLoadingEquiposMonthly ? (
                <Skeleton className="h-[240px] w-full" />
              ) : (
                <ResponsiveContainer width="100%" height={240}>
                  <BarChart data={equiposGpsMonthly || []} margin={{ top: 20, right: 10, left: 0, bottom: 5 }} barCategoryGap="20%">
                    <CartesianGrid strokeDasharray="3 3" stroke="#e5edf9" vertical={false} />
                    <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#6b7280', fontFamily: 'Inter' }} axisLine={{ stroke: '#e5edf9' }} tickLine={false} />
                    <YAxis tick={{ fontSize: 11, fill: '#6b7280', fontFamily: 'Inter' }} axisLine={false} tickLine={false} tickFormatter={(v) => v >= 1000000 ? `$${(v / 1000000).toFixed(1)}M` : v >= 1000 ? `$${(v / 1000).toFixed(0)}k` : `$${v}`} />
                    <Tooltip
                      formatter={(value: number) => formatCurrency(value)}
                      contentStyle={{ borderRadius: '8px', border: '1px solid #e5edf9', boxShadow: '0 4px 12px rgba(0,0,0,0.08)', fontFamily: 'Inter', fontSize: 12 }}
                      cursor={{ fill: 'rgba(50,116,186,0.06)' }}
                    />
                    <Legend verticalAlign="bottom" align="center" iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 12, fontFamily: 'Inter', paddingTop: 8, color: '#374151' }} />
                    <Bar dataKey="real" name="Real" fill="#00244f" radius={[4, 4, 0, 0]} animationDuration={800}>
                      <LabelList dataKey="real" position="top" formatter={(v: number) => `$${v >= 1000000 ? `${(v / 1000000).toFixed(1)}M` : v >= 1000 ? `${(v / 1000).toFixed(0)}k` : v}`} style={{ fontSize: 11, fill: '#00244f', fontFamily: 'Inter', fontWeight: 600 }} />
                    </Bar>
                    <Bar dataKey="presupuesto" name="Presupuesto" fill="#6b7280" radius={[4, 4, 0, 0]} animationDuration={800}>
                      <LabelList dataKey="presupuesto" position="top" formatter={(v: number) => `$${v >= 1000000 ? `${(v / 1000000).toFixed(1)}M` : v >= 1000 ? `${(v / 1000).toFixed(0)}k` : v}`} style={{ fontSize: 11, fill: '#6b7280', fontFamily: 'Inter', fontWeight: 600 }} />
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>
        </>
      )}

      {activeTab === "compras" && (
        <>
          <div className="grid grid-cols-1 md:grid-cols-[3fr_2fr] gap-6">
            <Card data-testid="table-mi-vendor">
              <CardContent className="p-4">
                <p className="text-xl font-bold text-[#00244f] mb-2">Compras - Material Instalación</p>
                {isLoadingMiDetail ? (
                  <div className="space-y-2">
                    <Skeleton className="h-6 w-full" />
                    <Skeleton className="h-5 w-full" />
                    <Skeleton className="h-5 w-full" />
                  </div>
                ) : (
                  <div className="overflow-y-auto thin-scrollbar" style={{ height: '384px' }}>
                    <table className="w-full text-xs">
                      <thead className="sticky top-0 bg-card z-10">
                        <tr className="border-b">
                          {([
                            { key: 'vendor' as MiVendorSortKey, label: 'Proveedor', align: 'text-left pr-3' },
                            { key: 'real' as MiVendorSortKey, label: 'Real', align: 'text-right px-1.5' },
                            { key: 'presupuesto' as MiVendorSortKey, label: 'Presupuesto', align: 'text-right px-1.5' },
                            { key: 'cumpl' as MiVendorSortKey, label: '% Cumpl.', align: 'text-right pl-1.5' },
                          ]).map(col => (
                            <th
                              key={col.key}
                              className={`${col.align} py-1.5 font-semibold text-muted-foreground cursor-pointer select-none hover:text-foreground transition-colors`}
                              onClick={() => setMiVendorSort(prev => ({ key: col.key, dir: prev.key === col.key && prev.dir === 'desc' ? 'asc' : 'desc' }))}
                              data-testid={`th-mi-vendor-${col.key}`}
                            >
                              <span className="inline-flex items-center gap-1">
                                {col.label}
                                {miVendorSort.key === col.key && (miVendorSort.dir === 'desc' ? <ArrowDown className="h-3 w-3" /> : <ArrowUp className="h-3 w-3" />)}
                              </span>
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {(() => {
                          const vendorRows = (miDetail?.byVendor || []).map(r => ({
                            ...r,
                            cumpl: r.presupuesto > 0 ? (r.real / r.presupuesto) * 100 : null as number | null,
                          }));
                          const sorted = [...vendorRows].sort((a, b) => {
                            const dir = miVendorSort.dir === 'asc' ? 1 : -1;
                            if (miVendorSort.key === 'vendor') return dir * a.vendor.localeCompare(b.vendor);
                            if (miVendorSort.key === 'cumpl') return dir * ((a.cumpl ?? -1) - (b.cumpl ?? -1));
                            return dir * ((a[miVendorSort.key] ?? 0) - (b[miVendorSort.key] ?? 0));
                          });
                          return sorted.map((row, idx) => (
                            <tr
                              key={idx}
                              className={`border-b last:border-0 cursor-pointer transition-colors ${selectedMiVendors.includes(row.vendor) ? 'bg-[#e5edf9]' : 'hover:bg-[#f3f6fc]'}`}
                              onClick={(e) => {
                                if (e.ctrlKey || e.metaKey) {
                                  setSelectedMiVendors(prev => prev.includes(row.vendor) ? prev.filter(v => v !== row.vendor) : [...prev, row.vendor]);
                                } else {
                                  setSelectedMiVendors(prev => prev.length === 1 && prev[0] === row.vendor ? [] : [row.vendor]);
                                }
                              }}
                              data-testid={`row-mi-vendor-${idx}`}
                            >
                              <td className="py-1.5 pr-3 font-medium truncate max-w-[180px]">{row.vendor}</td>
                              <td className="py-1.5 px-1.5 text-right tabular-nums">{formatCurrency(row.real)}</td>
                              <td className="py-1.5 px-1.5 text-right tabular-nums text-muted-foreground">{row.presupuesto > 0 ? formatCurrency(row.presupuesto) : "—"}</td>
                              <td className="py-1.5 pl-1.5 text-right">
                                <span className={`font-bold tabular-nums ${row.cumpl == null ? 'text-muted-foreground' : row.cumpl <= 100 ? 'text-green-600' : row.cumpl <= 115 ? 'text-yellow-600' : 'text-red-500'}`}>
                                  {row.cumpl == null ? '—' : `${row.cumpl.toFixed(1)}%`}
                                </span>
                              </td>
                            </tr>
                          ));
                        })()}
                        {(!miDetail?.byVendor || miDetail.byVendor.length === 0) && (
                          <tr>
                            <td colSpan={4} className="py-4 text-center text-muted-foreground">Sin datos para el periodo seleccionado</td>
                          </tr>
                        )}
                      </tbody>
                      {miDetail?.byVendor && miDetail.byVendor.length > 0 && (() => {
                        const totalReal = miDetail.byVendor.reduce((s, r) => s + r.real, 0);
                        const totalPres = miDetail.byVendor.reduce((s, r) => s + r.presupuesto, 0);
                        const totalCumpl = totalPres > 0 ? (totalReal / totalPres) * 100 : null;
                        return (
                          <tfoot className="sticky bottom-0 bg-card border-t-2" data-testid="row-mi-vendor-totals">
                            <tr className="font-bold">
                              <td className="py-2 pr-3 text-[#00244f]">Total</td>
                              <td className="py-2 px-1.5 text-right tabular-nums">{formatCurrency(totalReal)}</td>
                              <td className="py-2 px-1.5 text-right tabular-nums text-muted-foreground">{totalPres > 0 ? formatCurrency(totalPres) : "—"}</td>
                              <td className="py-2 pl-1.5 text-right">
                                <span className={`tabular-nums ${totalCumpl == null ? 'text-muted-foreground' : totalCumpl <= 100 ? 'text-green-600' : totalCumpl <= 115 ? 'text-yellow-600' : 'text-red-500'}`}>
                                  {totalCumpl == null ? '—' : `${totalCumpl.toFixed(1)}%`}
                                </span>
                              </td>
                            </tr>
                          </tfoot>
                        );
                      })()}
                    </table>
                  </div>
                )}
              </CardContent>
            </Card>

            <Card data-testid="table-mi-items">
              <CardContent className="p-4">
                <div className="flex items-center gap-2 mb-2 flex-wrap">
                  <p className="text-xl font-bold text-[#00244f]">Items - Material Instalación</p>
                  {selectedMiVendors.map(v => (
                    <span key={v} className="inline-flex items-center gap-1 bg-[#e5edf9] text-[#00244f] text-xs font-medium px-2 py-0.5 rounded-md" data-testid={`badge-mi-vendor-filter-${v}`}>
                      {v}
                      <button onClick={() => setSelectedMiVendors(prev => prev.filter(x => x !== v))} className="ml-0.5 hover:text-red-500 transition-colors" data-testid={`button-clear-mi-vendor-${v}`}><X className="h-3 w-3" /></button>
                    </span>
                  ))}
                  {selectedMiVendors.length > 1 && (
                    <button onClick={() => setSelectedMiVendors([])} className="text-xs text-muted-foreground hover:text-red-500 transition-colors" data-testid="button-clear-all-mi-vendors">Limpiar</button>
                  )}
                </div>
                {isLoadingMiItems ? (
                  <div className="space-y-2">
                    <Skeleton className="h-6 w-full" />
                    <Skeleton className="h-5 w-full" />
                    <Skeleton className="h-5 w-full" />
                  </div>
                ) : (
                  <div className="overflow-y-auto thin-scrollbar" style={{ height: '384px' }}>
                    <table className="w-full text-xs">
                      <thead className="sticky top-0 bg-card z-10">
                        <tr className="border-b">
                          {([
                            { key: 'item' as MiItemSortKey, label: 'Item', align: 'text-left pr-3' },
                            { key: 'quantity' as MiItemSortKey, label: 'Cantidad', align: 'text-right px-1.5' },
                            { key: 'real' as MiItemSortKey, label: 'Real', align: 'text-right pl-1.5' },
                          ]).map(col => (
                            <th
                              key={col.key}
                              className={`${col.align} py-1.5 font-semibold text-muted-foreground cursor-pointer select-none hover:text-foreground transition-colors`}
                              onClick={() => setMiItemSort(prev => ({ key: col.key, dir: prev.key === col.key && prev.dir === 'desc' ? 'asc' : 'desc' }))}
                              data-testid={`th-mi-item-${col.key}`}
                            >
                              <span className="inline-flex items-center gap-1">
                                {col.label}
                                {miItemSort.key === col.key && (miItemSort.dir === 'desc' ? <ArrowDown className="h-3 w-3" /> : <ArrowUp className="h-3 w-3" />)}
                              </span>
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {(() => {
                          const itemRows = miItemsData?.byItem || [];
                          const sorted = [...itemRows].sort((a, b) => {
                            const dir = miItemSort.dir === 'asc' ? 1 : -1;
                            if (miItemSort.key === 'item') return dir * a.item.localeCompare(b.item);
                            return dir * (a[miItemSort.key] - b[miItemSort.key]);
                          });
                          return sorted.map((row, idx) => (
                            <tr key={idx} className="border-b last:border-0" data-testid={`row-mi-item-${idx}`}>
                              <td className="py-1.5 pr-3 font-medium truncate max-w-[180px]">{row.item}</td>
                              <td className="py-1.5 px-1.5 text-right tabular-nums">{row.quantity.toLocaleString("es-MX")}</td>
                              <td className="py-1.5 pl-1.5 text-right tabular-nums">{formatCurrency(row.real)}</td>
                            </tr>
                          ));
                        })()}
                        {(!miItemsData?.byItem || miItemsData.byItem.length === 0) && (
                          <tr>
                            <td colSpan={3} className="py-4 text-center text-muted-foreground">Sin datos para el periodo seleccionado</td>
                          </tr>
                        )}
                      </tbody>
                      {miItemsData?.byItem && miItemsData.byItem.length > 0 && (() => {
                        const totalQty = miItemsData.byItem.reduce((s, r) => s + r.quantity, 0);
                        const totalReal = miItemsData.byItem.reduce((s, r) => s + r.real, 0);
                        return (
                          <tfoot className="sticky bottom-0 bg-card border-t-2" data-testid="row-mi-item-totals">
                            <tr className="font-bold">
                              <td className="py-2 pr-3 text-[#00244f]">Total</td>
                              <td className="py-2 px-1.5 text-right tabular-nums">{totalQty.toLocaleString("es-MX")}</td>
                              <td className="py-2 pl-1.5 text-right tabular-nums">{formatCurrency(totalReal)}</td>
                            </tr>
                          </tfoot>
                        );
                      })()}
                    </table>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          <Card data-testid="chart-mi-monthly">
            <CardContent className="p-4">
              <div className="flex items-center gap-2 mb-3 flex-wrap">
                <p className="text-xl font-bold text-[#00244f]">Real vs Presupuesto - Material Instalación</p>
                <div className="inline-flex rounded-md border border-[#e5edf9] overflow-visible ml-auto" data-testid="toggle-mi-chart-period">
                  <button
                    onClick={() => setMiChartPeriod("13m")}
                    className={`px-3 py-1 text-xs font-medium transition-colors ${miChartPeriod === "13m" ? "bg-[#00244f] text-white" : "text-[#00244f] hover:bg-[#e5edf9]"}`}
                    style={{ borderRadius: '5px 0 0 5px' }}
                    data-testid="button-mi-chart-13m"
                  >
                    Últimos 13 meses
                  </button>
                  <button
                    onClick={() => setMiChartPeriod("year")}
                    className={`px-3 py-1 text-xs font-medium transition-colors ${miChartPeriod === "year" ? "bg-[#00244f] text-white" : "text-[#00244f] hover:bg-[#e5edf9]"}`}
                    style={{ borderRadius: '0 5px 5px 0' }}
                    data-testid="button-mi-chart-year"
                  >
                    Este Año ({new Date().getFullYear()})
                  </button>
                </div>
              </div>
              <div className="flex items-center gap-2 mb-2 flex-wrap">
                {selectedMiVendors.map(v => (
                  <span key={v} className="inline-flex items-center gap-1 bg-[#e5edf9] text-[#00244f] text-xs font-medium px-2 py-0.5 rounded-md" data-testid={`badge-mi-chart-vendor-${v}`}>
                    {v}
                    <button onClick={() => setSelectedMiVendors(prev => prev.filter(x => x !== v))} className="ml-0.5 hover:text-red-500 transition-colors"><X className="h-3 w-3" /></button>
                  </span>
                ))}
                {selectedMiVendors.length > 1 && (
                  <button onClick={() => setSelectedMiVendors([])} className="text-xs text-muted-foreground hover:text-red-500 transition-colors">Limpiar</button>
                )}
              </div>
              {isLoadingMiMonthly ? (
                <Skeleton className="h-[240px] w-full" />
              ) : (
                <ResponsiveContainer width="100%" height={240}>
                  <BarChart data={miMonthly || []} margin={{ top: 20, right: 10, left: 0, bottom: 5 }} barCategoryGap="20%">
                    <CartesianGrid strokeDasharray="3 3" stroke="#e5edf9" vertical={false} />
                    <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#6b7280', fontFamily: 'Inter' }} axisLine={{ stroke: '#e5edf9' }} tickLine={false} />
                    <YAxis tick={{ fontSize: 11, fill: '#6b7280', fontFamily: 'Inter' }} axisLine={false} tickLine={false} tickFormatter={(v) => v >= 1000000 ? `$${(v / 1000000).toFixed(1)}M` : v >= 1000 ? `$${(v / 1000).toFixed(0)}k` : `$${v}`} />
                    <Tooltip
                      formatter={(value: number) => formatCurrency(value)}
                      contentStyle={{ borderRadius: '8px', border: '1px solid #e5edf9', boxShadow: '0 4px 12px rgba(0,0,0,0.08)', fontFamily: 'Inter', fontSize: 12 }}
                      cursor={{ fill: 'rgba(50,116,186,0.06)' }}
                    />
                    <Legend verticalAlign="bottom" align="center" iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 12, fontFamily: 'Inter', paddingTop: 8, color: '#374151' }} />
                    <Bar dataKey="real" name="Real" fill="#00244f" radius={[4, 4, 0, 0]} animationDuration={800}>
                      <LabelList dataKey="real" position="top" formatter={(v: number) => `$${v >= 1000000 ? `${(v / 1000000).toFixed(1)}M` : v >= 1000 ? `${(v / 1000).toFixed(0)}k` : v}`} style={{ fontSize: 11, fill: '#00244f', fontFamily: 'Inter', fontWeight: 600 }} />
                    </Bar>
                    <Bar dataKey="presupuesto" name="Presupuesto" fill="#6b7280" radius={[4, 4, 0, 0]} animationDuration={800}>
                      <LabelList dataKey="presupuesto" position="top" formatter={(v: number) => `$${v >= 1000000 ? `${(v / 1000000).toFixed(1)}M` : v >= 1000 ? `${(v / 1000).toFixed(0)}k` : v}`} style={{ fontSize: 11, fill: '#6b7280', fontFamily: 'Inter', fontWeight: 600 }} />
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>
        </>
      )}

      {activeTab === "compras" && (
        <>
          <div className="grid grid-cols-1 md:grid-cols-[3fr_2fr] gap-6">
            <Card data-testid="table-mat-vendor">
              <CardContent className="p-4">
                <p className="text-xl font-bold text-[#00244f] mb-2">Compras - Material Consumible</p>
                {isLoadingMatDetail ? (
                  <div className="space-y-2">
                    <Skeleton className="h-6 w-full" />
                    <Skeleton className="h-5 w-full" />
                    <Skeleton className="h-5 w-full" />
                  </div>
                ) : (
                  <div className="overflow-y-auto thin-scrollbar" style={{ height: '384px' }}>
                    <table className="w-full text-xs">
                      <thead className="sticky top-0 bg-card z-10">
                        <tr className="border-b">
                          {([
                            { key: 'vendor' as MatVendorSortKey, label: 'Proveedor', align: 'text-left pr-3' },
                            { key: 'real' as MatVendorSortKey, label: 'Real', align: 'text-right px-1.5' },
                            { key: 'presupuesto' as MatVendorSortKey, label: 'Presupuesto', align: 'text-right px-1.5' },
                            { key: 'cumpl' as MatVendorSortKey, label: '% Cumpl.', align: 'text-right pl-1.5' },
                          ]).map(col => (
                            <th
                              key={col.key}
                              className={`${col.align} py-1.5 font-semibold text-muted-foreground cursor-pointer select-none hover:text-foreground transition-colors`}
                              onClick={() => setMatVendorSort(prev => ({ key: col.key, dir: prev.key === col.key && prev.dir === 'desc' ? 'asc' : 'desc' }))}
                              data-testid={`th-mat-vendor-${col.key}`}
                            >
                              <span className="inline-flex items-center gap-1">
                                {col.label}
                                {matVendorSort.key === col.key && (matVendorSort.dir === 'desc' ? <ArrowDown className="h-3 w-3" /> : <ArrowUp className="h-3 w-3" />)}
                              </span>
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {(() => {
                          const vendorRows = (matDetail?.byVendor || []).map(r => ({
                            ...r,
                            cumpl: r.presupuesto > 0 ? (r.real / r.presupuesto) * 100 : null as number | null,
                          }));
                          const sorted = [...vendorRows].sort((a, b) => {
                            const dir = matVendorSort.dir === 'asc' ? 1 : -1;
                            if (matVendorSort.key === 'vendor') return dir * a.vendor.localeCompare(b.vendor);
                            if (matVendorSort.key === 'cumpl') return dir * ((a.cumpl ?? -1) - (b.cumpl ?? -1));
                            return dir * ((a[matVendorSort.key] ?? 0) - (b[matVendorSort.key] ?? 0));
                          });
                          return sorted.map((row, idx) => (
                            <tr
                              key={idx}
                              className={`border-b last:border-0 cursor-pointer transition-colors ${selectedMatVendors.includes(row.vendor) ? 'bg-[#e5edf9]' : 'hover:bg-[#f3f6fc]'}`}
                              onClick={(e) => {
                                if (e.ctrlKey || e.metaKey) {
                                  setSelectedMatVendors(prev => prev.includes(row.vendor) ? prev.filter(v => v !== row.vendor) : [...prev, row.vendor]);
                                } else {
                                  setSelectedMatVendors(prev => prev.length === 1 && prev[0] === row.vendor ? [] : [row.vendor]);
                                }
                              }}
                              data-testid={`row-mat-vendor-${idx}`}
                            >
                              <td className="py-1.5 pr-3 font-medium truncate max-w-[180px]">{row.vendor}</td>
                              <td className="py-1.5 px-1.5 text-right tabular-nums">{formatCurrency(row.real)}</td>
                              <td className="py-1.5 px-1.5 text-right tabular-nums text-muted-foreground">{row.presupuesto > 0 ? formatCurrency(row.presupuesto) : "—"}</td>
                              <td className="py-1.5 pl-1.5 text-right">
                                <span className={`font-bold tabular-nums ${row.cumpl == null ? 'text-muted-foreground' : row.cumpl <= 100 ? 'text-green-600' : row.cumpl <= 115 ? 'text-yellow-600' : 'text-red-500'}`}>
                                  {row.cumpl == null ? '—' : `${row.cumpl.toFixed(1)}%`}
                                </span>
                              </td>
                            </tr>
                          ));
                        })()}
                        {(!matDetail?.byVendor || matDetail.byVendor.length === 0) && (
                          <tr>
                            <td colSpan={4} className="py-4 text-center text-muted-foreground">Sin datos para el periodo seleccionado</td>
                          </tr>
                        )}
                      </tbody>
                      {matDetail?.byVendor && matDetail.byVendor.length > 0 && (() => {
                        const totalReal = matDetail.byVendor.reduce((s, r) => s + r.real, 0);
                        const totalPres = matDetail.byVendor.reduce((s, r) => s + r.presupuesto, 0);
                        const totalCumpl = totalPres > 0 ? (totalReal / totalPres) * 100 : null;
                        return (
                          <tfoot className="sticky bottom-0 bg-card border-t-2" data-testid="row-mat-vendor-totals">
                            <tr className="font-bold">
                              <td className="py-2 pr-3 text-[#00244f]">Total</td>
                              <td className="py-2 px-1.5 text-right tabular-nums">{formatCurrency(totalReal)}</td>
                              <td className="py-2 px-1.5 text-right tabular-nums text-muted-foreground">{totalPres > 0 ? formatCurrency(totalPres) : "—"}</td>
                              <td className="py-2 pl-1.5 text-right">
                                <span className={`tabular-nums ${totalCumpl == null ? 'text-muted-foreground' : totalCumpl <= 100 ? 'text-green-600' : totalCumpl <= 115 ? 'text-yellow-600' : 'text-red-500'}`}>
                                  {totalCumpl == null ? '—' : `${totalCumpl.toFixed(1)}%`}
                                </span>
                              </td>
                            </tr>
                          </tfoot>
                        );
                      })()}
                    </table>
                  </div>
                )}
              </CardContent>
            </Card>

            <Card data-testid="table-mat-items">
              <CardContent className="p-4">
                <div className="flex items-center gap-2 mb-2 flex-wrap">
                  <p className="text-xl font-bold text-[#00244f]">Items - Material Consumible</p>
                  {selectedMatVendors.map(v => (
                    <span key={v} className="inline-flex items-center gap-1 bg-[#e5edf9] text-[#00244f] text-xs font-medium px-2 py-0.5 rounded-md" data-testid={`badge-mat-vendor-filter-${v}`}>
                      {v}
                      <button onClick={() => setSelectedMatVendors(prev => prev.filter(x => x !== v))} className="ml-0.5 hover:text-red-500 transition-colors" data-testid={`button-clear-mat-vendor-${v}`}><X className="h-3 w-3" /></button>
                    </span>
                  ))}
                  {selectedMatVendors.length > 1 && (
                    <button onClick={() => setSelectedMatVendors([])} className="text-xs text-muted-foreground hover:text-red-500 transition-colors" data-testid="button-clear-all-mat-vendors">Limpiar</button>
                  )}
                </div>
                {isLoadingMatItems ? (
                  <div className="space-y-2">
                    <Skeleton className="h-6 w-full" />
                    <Skeleton className="h-5 w-full" />
                    <Skeleton className="h-5 w-full" />
                  </div>
                ) : (
                  <div className="overflow-y-auto thin-scrollbar" style={{ height: '384px' }}>
                    <table className="w-full text-xs">
                      <thead className="sticky top-0 bg-card z-10">
                        <tr className="border-b">
                          {([
                            { key: 'item' as MatItemSortKey, label: 'Item', align: 'text-left pr-3' },
                            { key: 'quantity' as MatItemSortKey, label: 'Cantidad', align: 'text-right px-1.5' },
                            { key: 'real' as MatItemSortKey, label: 'Real', align: 'text-right pl-1.5' },
                          ]).map(col => (
                            <th
                              key={col.key}
                              className={`${col.align} py-1.5 font-semibold text-muted-foreground cursor-pointer select-none hover:text-foreground transition-colors`}
                              onClick={() => setMatItemSort(prev => ({ key: col.key, dir: prev.key === col.key && prev.dir === 'desc' ? 'asc' : 'desc' }))}
                              data-testid={`th-mat-item-${col.key}`}
                            >
                              <span className="inline-flex items-center gap-1">
                                {col.label}
                                {matItemSort.key === col.key && (matItemSort.dir === 'desc' ? <ArrowDown className="h-3 w-3" /> : <ArrowUp className="h-3 w-3" />)}
                              </span>
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {(() => {
                          const itemRows = matItemsData?.byItem || [];
                          const sorted = [...itemRows].sort((a, b) => {
                            const dir = matItemSort.dir === 'asc' ? 1 : -1;
                            if (matItemSort.key === 'item') return dir * a.item.localeCompare(b.item);
                            return dir * (a[matItemSort.key] - b[matItemSort.key]);
                          });
                          return sorted.map((row, idx) => (
                            <tr key={idx} className="border-b last:border-0" data-testid={`row-mat-item-${idx}`}>
                              <td className="py-1.5 pr-3 font-medium truncate max-w-[180px]">{row.item}</td>
                              <td className="py-1.5 px-1.5 text-right tabular-nums">{row.quantity.toLocaleString("es-MX")}</td>
                              <td className="py-1.5 pl-1.5 text-right tabular-nums">{formatCurrency(row.real)}</td>
                            </tr>
                          ));
                        })()}
                        {(!matItemsData?.byItem || matItemsData.byItem.length === 0) && (
                          <tr>
                            <td colSpan={3} className="py-4 text-center text-muted-foreground">Sin datos para el periodo seleccionado</td>
                          </tr>
                        )}
                      </tbody>
                      {matItemsData?.byItem && matItemsData.byItem.length > 0 && (() => {
                        const totalQty = matItemsData.byItem.reduce((s, r) => s + r.quantity, 0);
                        const totalReal = matItemsData.byItem.reduce((s, r) => s + r.real, 0);
                        return (
                          <tfoot className="sticky bottom-0 bg-card border-t-2" data-testid="row-mat-item-totals">
                            <tr className="font-bold">
                              <td className="py-2 pr-3 text-[#00244f]">Total</td>
                              <td className="py-2 px-1.5 text-right tabular-nums">{totalQty.toLocaleString("es-MX")}</td>
                              <td className="py-2 pl-1.5 text-right tabular-nums">{formatCurrency(totalReal)}</td>
                            </tr>
                          </tfoot>
                        );
                      })()}
                    </table>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          <Card data-testid="chart-mat-monthly">
            <CardContent className="p-4">
              <div className="flex items-center gap-2 mb-3 flex-wrap">
                <p className="text-xl font-bold text-[#00244f]">Real vs Presupuesto - Material Consumible</p>
                <div className="inline-flex rounded-md border border-[#e5edf9] overflow-visible ml-auto" data-testid="toggle-mat-chart-period">
                  <button
                    onClick={() => setMatChartPeriod("13m")}
                    className={`px-3 py-1 text-xs font-medium transition-colors ${matChartPeriod === "13m" ? "bg-[#00244f] text-white" : "text-[#00244f] hover:bg-[#e5edf9]"}`}
                    style={{ borderRadius: '5px 0 0 5px' }}
                    data-testid="button-mat-chart-13m"
                  >
                    Últimos 13 meses
                  </button>
                  <button
                    onClick={() => setMatChartPeriod("year")}
                    className={`px-3 py-1 text-xs font-medium transition-colors ${matChartPeriod === "year" ? "bg-[#00244f] text-white" : "text-[#00244f] hover:bg-[#e5edf9]"}`}
                    style={{ borderRadius: '0 5px 5px 0' }}
                    data-testid="button-mat-chart-year"
                  >
                    Este Año ({new Date().getFullYear()})
                  </button>
                </div>
              </div>
              <div className="flex items-center gap-2 mb-2 flex-wrap">
                {selectedMatVendors.map(v => (
                  <span key={v} className="inline-flex items-center gap-1 bg-[#e5edf9] text-[#00244f] text-xs font-medium px-2 py-0.5 rounded-md" data-testid={`badge-mat-chart-vendor-${v}`}>
                    {v}
                    <button onClick={() => setSelectedMatVendors(prev => prev.filter(x => x !== v))} className="ml-0.5 hover:text-red-500 transition-colors"><X className="h-3 w-3" /></button>
                  </span>
                ))}
                {selectedMatVendors.length > 1 && (
                  <button onClick={() => setSelectedMatVendors([])} className="text-xs text-muted-foreground hover:text-red-500 transition-colors">Limpiar</button>
                )}
              </div>
              {isLoadingMatMonthly ? (
                <Skeleton className="h-[240px] w-full" />
              ) : (
                <ResponsiveContainer width="100%" height={240}>
                  <BarChart data={matMonthly || []} margin={{ top: 20, right: 10, left: 0, bottom: 5 }} barCategoryGap="20%">
                    <CartesianGrid strokeDasharray="3 3" stroke="#e5edf9" vertical={false} />
                    <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#6b7280', fontFamily: 'Inter' }} axisLine={{ stroke: '#e5edf9' }} tickLine={false} />
                    <YAxis tick={{ fontSize: 11, fill: '#6b7280', fontFamily: 'Inter' }} axisLine={false} tickLine={false} tickFormatter={(v) => v >= 1000000 ? `$${(v / 1000000).toFixed(1)}M` : v >= 1000 ? `$${(v / 1000).toFixed(0)}k` : `$${v}`} />
                    <Tooltip
                      formatter={(value: number) => formatCurrency(value)}
                      contentStyle={{ borderRadius: '8px', border: '1px solid #e5edf9', boxShadow: '0 4px 12px rgba(0,0,0,0.08)', fontFamily: 'Inter', fontSize: 12 }}
                      cursor={{ fill: 'rgba(50,116,186,0.06)' }}
                    />
                    <Legend verticalAlign="bottom" align="center" iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 12, fontFamily: 'Inter', paddingTop: 8, color: '#374151' }} />
                    <Bar dataKey="real" name="Real" fill="#00244f" radius={[4, 4, 0, 0]} animationDuration={800}>
                      <LabelList dataKey="real" position="top" formatter={(v: number) => `$${v >= 1000000 ? `${(v / 1000000).toFixed(1)}M` : v >= 1000 ? `${(v / 1000).toFixed(0)}k` : v}`} style={{ fontSize: 11, fill: '#00244f', fontFamily: 'Inter', fontWeight: 600 }} />
                    </Bar>
                    <Bar dataKey="presupuesto" name="Presupuesto" fill="#6b7280" radius={[4, 4, 0, 0]} animationDuration={800}>
                      <LabelList dataKey="presupuesto" position="top" formatter={(v: number) => `$${v >= 1000000 ? `${(v / 1000000).toFixed(1)}M` : v >= 1000 ? `${(v / 1000).toFixed(0)}k` : v}`} style={{ fontSize: 11, fill: '#6b7280', fontFamily: 'Inter', fontWeight: 600 }} />
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>
        </>
      )}

      {activeTab === "compras" && (
        <>
          <div className="grid grid-cols-1 md:grid-cols-[3fr_2fr] gap-6">
            <Card data-testid="table-paq-vendor">
              <CardContent className="p-4">
                <p className="text-xl font-bold text-[#00244f] mb-2">Compras - Paquetería Proveedor</p>
                {isLoadingPaqDetail ? (
                  <div className="space-y-2">
                    <Skeleton className="h-6 w-full" />
                    <Skeleton className="h-5 w-full" />
                    <Skeleton className="h-5 w-full" />
                  </div>
                ) : (
                  <div className="overflow-y-auto thin-scrollbar" style={{ height: '200px' }}>
                    <table className="w-full text-xs">
                      <thead className="sticky top-0 bg-card z-10">
                        <tr className="border-b">
                          {([
                            { key: 'vendor' as PaqVendorSortKey, label: 'Proveedor', align: 'text-left pr-3' },
                            { key: 'real' as PaqVendorSortKey, label: 'Real', align: 'text-right px-1.5' },
                            { key: 'presupuesto' as PaqVendorSortKey, label: 'Presupuesto', align: 'text-right px-1.5' },
                            { key: 'cumpl' as PaqVendorSortKey, label: '% Cumpl.', align: 'text-right pl-1.5' },
                          ]).map(col => (
                            <th
                              key={col.key}
                              className={`${col.align} py-1.5 font-semibold text-muted-foreground cursor-pointer select-none hover:text-foreground transition-colors`}
                              onClick={() => setPaqVendorSort(prev => ({ key: col.key, dir: prev.key === col.key && prev.dir === 'desc' ? 'asc' : 'desc' }))}
                              data-testid={`th-paq-vendor-${col.key}`}
                            >
                              <span className="inline-flex items-center gap-1">
                                {col.label}
                                {paqVendorSort.key === col.key && (paqVendorSort.dir === 'desc' ? <ArrowDown className="h-3 w-3" /> : <ArrowUp className="h-3 w-3" />)}
                              </span>
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {(() => {
                          const vendorRows = (paqDetail?.byVendor || []).map(r => ({
                            ...r,
                            cumpl: r.presupuesto > 0 ? (r.real / r.presupuesto) * 100 : null as number | null,
                          }));
                          const sorted = [...vendorRows].sort((a, b) => {
                            const dir = paqVendorSort.dir === 'asc' ? 1 : -1;
                            if (paqVendorSort.key === 'vendor') return dir * a.vendor.localeCompare(b.vendor);
                            if (paqVendorSort.key === 'cumpl') return dir * ((a.cumpl ?? -1) - (b.cumpl ?? -1));
                            return dir * ((a[paqVendorSort.key] ?? 0) - (b[paqVendorSort.key] ?? 0));
                          });
                          return sorted.map((row, idx) => (
                            <tr
                              key={idx}
                              className={`border-b last:border-0 cursor-pointer transition-colors ${selectedPaqVendors.includes(row.vendor) ? 'bg-[#e5edf9]' : 'hover:bg-[#f3f6fc]'}`}
                              onClick={(e) => {
                                if (e.ctrlKey || e.metaKey) {
                                  setSelectedPaqVendors(prev => prev.includes(row.vendor) ? prev.filter(v => v !== row.vendor) : [...prev, row.vendor]);
                                } else {
                                  setSelectedPaqVendors(prev => prev.length === 1 && prev[0] === row.vendor ? [] : [row.vendor]);
                                }
                              }}
                              data-testid={`row-paq-vendor-${idx}`}
                            >
                              <td className="py-1.5 pr-3 font-medium truncate max-w-[180px]">{row.vendor}</td>
                              <td className="py-1.5 px-1.5 text-right tabular-nums">{formatCurrency(row.real)}</td>
                              <td className="py-1.5 px-1.5 text-right tabular-nums text-muted-foreground">{row.presupuesto > 0 ? formatCurrency(row.presupuesto) : "—"}</td>
                              <td className="py-1.5 pl-1.5 text-right">
                                <span className={`font-bold tabular-nums ${row.cumpl == null ? 'text-muted-foreground' : row.cumpl <= 100 ? 'text-green-600' : row.cumpl <= 115 ? 'text-yellow-600' : 'text-red-500'}`}>
                                  {row.cumpl == null ? '—' : `${row.cumpl.toFixed(1)}%`}
                                </span>
                              </td>
                            </tr>
                          ));
                        })()}
                        {(!paqDetail?.byVendor || paqDetail.byVendor.length === 0) && (
                          <tr>
                            <td colSpan={4} className="py-4 text-center text-muted-foreground">Sin datos para el periodo seleccionado</td>
                          </tr>
                        )}
                      </tbody>
                      {paqDetail?.byVendor && paqDetail.byVendor.length > 0 && (() => {
                        const totalReal = paqDetail.byVendor.reduce((s, r) => s + r.real, 0);
                        const totalPres = paqDetail.byVendor.reduce((s, r) => s + r.presupuesto, 0);
                        const totalCumpl = totalPres > 0 ? (totalReal / totalPres) * 100 : null;
                        return (
                          <tfoot className="sticky bottom-0 bg-card border-t-2" data-testid="row-paq-vendor-totals">
                            <tr className="font-bold">
                              <td className="py-2 pr-3 text-[#00244f]">Total</td>
                              <td className="py-2 px-1.5 text-right tabular-nums">{formatCurrency(totalReal)}</td>
                              <td className="py-2 px-1.5 text-right tabular-nums text-muted-foreground">{totalPres > 0 ? formatCurrency(totalPres) : "—"}</td>
                              <td className="py-2 pl-1.5 text-right">
                                <span className={`tabular-nums ${totalCumpl == null ? 'text-muted-foreground' : totalCumpl <= 100 ? 'text-green-600' : totalCumpl <= 115 ? 'text-yellow-600' : 'text-red-500'}`}>
                                  {totalCumpl == null ? '—' : `${totalCumpl.toFixed(1)}%`}
                                </span>
                              </td>
                            </tr>
                          </tfoot>
                        );
                      })()}
                    </table>
                  </div>
                )}
              </CardContent>
            </Card>

            <Card data-testid="table-paq-items">
              <CardContent className="p-4">
                <div className="flex items-center gap-2 mb-2 flex-wrap">
                  <p className="text-xl font-bold text-[#00244f]">Items - Paquetería Proveedor</p>
                  {selectedPaqVendors.map(v => (
                    <span key={v} className="inline-flex items-center gap-1 bg-[#e5edf9] text-[#00244f] text-xs font-medium px-2 py-0.5 rounded-md" data-testid={`badge-paq-vendor-filter-${v}`}>
                      {v}
                      <button onClick={() => setSelectedPaqVendors(prev => prev.filter(x => x !== v))} className="ml-0.5 hover:text-red-500 transition-colors" data-testid={`button-clear-paq-vendor-${v}`}><X className="h-3 w-3" /></button>
                    </span>
                  ))}
                  {selectedPaqVendors.length > 1 && (
                    <button onClick={() => setSelectedPaqVendors([])} className="text-xs text-muted-foreground hover:text-red-500 transition-colors" data-testid="button-clear-all-paq-vendors">Limpiar</button>
                  )}
                </div>
                {isLoadingPaqItems ? (
                  <div className="space-y-2">
                    <Skeleton className="h-6 w-full" />
                    <Skeleton className="h-5 w-full" />
                    <Skeleton className="h-5 w-full" />
                  </div>
                ) : (
                  <div className="overflow-y-auto thin-scrollbar" style={{ height: '200px' }}>
                    <table className="w-full text-xs">
                      <thead className="sticky top-0 bg-card z-10">
                        <tr className="border-b">
                          {([
                            { key: 'item' as PaqItemSortKey, label: 'Item', align: 'text-left pr-3' },
                            { key: 'quantity' as PaqItemSortKey, label: 'Cantidad', align: 'text-right px-1.5' },
                            { key: 'real' as PaqItemSortKey, label: 'Real', align: 'text-right pl-1.5' },
                          ]).map(col => (
                            <th
                              key={col.key}
                              className={`${col.align} py-1.5 font-semibold text-muted-foreground cursor-pointer select-none hover:text-foreground transition-colors`}
                              onClick={() => setPaqItemSort(prev => ({ key: col.key, dir: prev.key === col.key && prev.dir === 'desc' ? 'asc' : 'desc' }))}
                              data-testid={`th-paq-item-${col.key}`}
                            >
                              <span className="inline-flex items-center gap-1">
                                {col.label}
                                {paqItemSort.key === col.key && (paqItemSort.dir === 'desc' ? <ArrowDown className="h-3 w-3" /> : <ArrowUp className="h-3 w-3" />)}
                              </span>
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {(() => {
                          const itemRows = paqItemsData?.byItem || [];
                          const sorted = [...itemRows].sort((a, b) => {
                            const dir = paqItemSort.dir === 'asc' ? 1 : -1;
                            if (paqItemSort.key === 'item') return dir * a.item.localeCompare(b.item);
                            return dir * (a[paqItemSort.key] - b[paqItemSort.key]);
                          });
                          return sorted.map((row, idx) => (
                            <tr key={idx} className="border-b last:border-0" data-testid={`row-paq-item-${idx}`}>
                              <td className="py-1.5 pr-3 font-medium truncate max-w-[180px]">{row.item}</td>
                              <td className="py-1.5 px-1.5 text-right tabular-nums">{row.quantity.toLocaleString("es-MX")}</td>
                              <td className="py-1.5 pl-1.5 text-right tabular-nums">{formatCurrency(row.real)}</td>
                            </tr>
                          ));
                        })()}
                        {(!paqItemsData?.byItem || paqItemsData.byItem.length === 0) && (
                          <tr>
                            <td colSpan={3} className="py-4 text-center text-muted-foreground">Sin datos para el periodo seleccionado</td>
                          </tr>
                        )}
                      </tbody>
                      {paqItemsData?.byItem && paqItemsData.byItem.length > 0 && (() => {
                        const totalQty = paqItemsData.byItem.reduce((s, r) => s + r.quantity, 0);
                        const totalReal = paqItemsData.byItem.reduce((s, r) => s + r.real, 0);
                        return (
                          <tfoot className="sticky bottom-0 bg-card border-t-2" data-testid="row-paq-item-totals">
                            <tr className="font-bold">
                              <td className="py-2 pr-3 text-[#00244f]">Total</td>
                              <td className="py-2 px-1.5 text-right tabular-nums">{totalQty.toLocaleString("es-MX")}</td>
                              <td className="py-2 pl-1.5 text-right tabular-nums">{formatCurrency(totalReal)}</td>
                            </tr>
                          </tfoot>
                        );
                      })()}
                    </table>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          <Card data-testid="chart-paq-monthly">
            <CardContent className="p-4">
              <div className="flex items-center gap-2 mb-3 flex-wrap">
                <p className="text-xl font-bold text-[#00244f]">Real vs Presupuesto - Paquetería Proveedor</p>
                <div className="inline-flex rounded-md border border-[#e5edf9] overflow-visible ml-auto" data-testid="toggle-paq-chart-period">
                  <button
                    onClick={() => setPaqChartPeriod("13m")}
                    className={`px-3 py-1 text-xs font-medium transition-colors ${paqChartPeriod === "13m" ? "bg-[#00244f] text-white" : "text-[#00244f] hover:bg-[#e5edf9]"}`}
                    style={{ borderRadius: '5px 0 0 5px' }}
                    data-testid="button-paq-chart-13m"
                  >
                    Últimos 13 meses
                  </button>
                  <button
                    onClick={() => setPaqChartPeriod("year")}
                    className={`px-3 py-1 text-xs font-medium transition-colors ${paqChartPeriod === "year" ? "bg-[#00244f] text-white" : "text-[#00244f] hover:bg-[#e5edf9]"}`}
                    style={{ borderRadius: '0 5px 5px 0' }}
                    data-testid="button-paq-chart-year"
                  >
                    Este Año ({new Date().getFullYear()})
                  </button>
                </div>
              </div>
              <div className="flex items-center gap-2 mb-2 flex-wrap">
                {selectedPaqVendors.map(v => (
                  <span key={v} className="inline-flex items-center gap-1 bg-[#e5edf9] text-[#00244f] text-xs font-medium px-2 py-0.5 rounded-md" data-testid={`badge-paq-chart-vendor-${v}`}>
                    {v}
                    <button onClick={() => setSelectedPaqVendors(prev => prev.filter(x => x !== v))} className="ml-0.5 hover:text-red-500 transition-colors"><X className="h-3 w-3" /></button>
                  </span>
                ))}
                {selectedPaqVendors.length > 1 && (
                  <button onClick={() => setSelectedPaqVendors([])} className="text-xs text-muted-foreground hover:text-red-500 transition-colors">Limpiar</button>
                )}
              </div>
              {isLoadingPaqMonthly ? (
                <Skeleton className="h-[240px] w-full" />
              ) : (
                <ResponsiveContainer width="100%" height={240}>
                  <BarChart data={paqMonthly || []} margin={{ top: 20, right: 10, left: 0, bottom: 5 }} barCategoryGap="20%">
                    <CartesianGrid strokeDasharray="3 3" stroke="#e5edf9" vertical={false} />
                    <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#6b7280', fontFamily: 'Inter' }} axisLine={{ stroke: '#e5edf9' }} tickLine={false} />
                    <YAxis tick={{ fontSize: 11, fill: '#6b7280', fontFamily: 'Inter' }} axisLine={false} tickLine={false} tickFormatter={(v) => v >= 1000000 ? `$${(v / 1000000).toFixed(1)}M` : v >= 1000 ? `$${(v / 1000).toFixed(0)}k` : `$${v}`} />
                    <Tooltip
                      formatter={(value: number) => formatCurrency(value)}
                      contentStyle={{ borderRadius: '8px', border: '1px solid #e5edf9', boxShadow: '0 4px 12px rgba(0,0,0,0.08)', fontFamily: 'Inter', fontSize: 12 }}
                      cursor={{ fill: 'rgba(50,116,186,0.06)' }}
                    />
                    <Legend verticalAlign="bottom" align="center" iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 12, fontFamily: 'Inter', paddingTop: 8, color: '#374151' }} />
                    <Bar dataKey="real" name="Real" fill="#00244f" radius={[4, 4, 0, 0]} animationDuration={800}>
                      <LabelList dataKey="real" position="top" formatter={(v: number) => `$${v >= 1000000 ? `${(v / 1000000).toFixed(1)}M` : v >= 1000 ? `${(v / 1000).toFixed(0)}k` : v}`} style={{ fontSize: 11, fill: '#00244f', fontFamily: 'Inter', fontWeight: 600 }} />
                    </Bar>
                    <Bar dataKey="presupuesto" name="Presupuesto" fill="#6b7280" radius={[4, 4, 0, 0]} animationDuration={800}>
                      <LabelList dataKey="presupuesto" position="top" formatter={(v: number) => `$${v >= 1000000 ? `${(v / 1000000).toFixed(1)}M` : v >= 1000 ? `${(v / 1000).toFixed(0)}k` : v}`} style={{ fontSize: 11, fill: '#6b7280', fontFamily: 'Inter', fontWeight: 600 }} />
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>
        </>
      )}

      {activeTab === "compras" && (
        <>
          <Card data-testid="table-rst-grouped">
            <CardContent className="p-4">
              <div className="flex items-center gap-2 mb-2 flex-wrap">
                <p className="text-xl font-bold text-[#00244f]">Compras - Costo Recurrente</p>
                {rstGrouped?.byCuenta && rstGrouped.byCuenta.length > 0 && (
                  <div className="inline-flex items-center gap-1 ml-auto">
                    <button
                      onClick={() => setRstExpandedCuentas(new Set(rstGrouped.byCuenta.map(c => c.cuenta)))}
                      className="p-1 rounded-md text-[#00244f]/60 hover:text-[#00244f] hover:bg-[#e5edf9] transition-colors"
                      title="Expandir todas"
                      data-testid="button-rst-expand-all"
                    >
                      <ChevronsUpDown className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => setRstExpandedCuentas(new Set())}
                      className="p-1 rounded-md text-[#00244f]/60 hover:text-[#00244f] hover:bg-[#e5edf9] transition-colors"
                      title="Contraer todas"
                      data-testid="button-rst-collapse-all"
                    >
                      <ChevronsDownUp className="h-4 w-4" />
                    </button>
                  </div>
                )}
              </div>
              {isLoadingRstGrouped ? (
                <div className="space-y-2">
                  <Skeleton className="h-6 w-full" />
                  <Skeleton className="h-5 w-full" />
                  <Skeleton className="h-5 w-full" />
                  <Skeleton className="h-5 w-full" />
                </div>
              ) : (
                <div className="overflow-y-auto thin-scrollbar" style={{ height: '480px' }}>
                  <table className="w-full text-xs">
                    <thead className="sticky top-0 bg-card z-10">
                      <tr className="border-b">
                        <th className="text-left pr-3 py-1.5 font-semibold text-muted-foreground">Cuenta / Proveedor</th>
                        <th className="text-right px-1.5 py-1.5 font-semibold text-muted-foreground">Real</th>
                        <th className="text-right px-1.5 py-1.5 font-semibold text-muted-foreground">Presupuesto</th>
                        <th className="text-right pl-1.5 py-1.5 font-semibold text-muted-foreground">% Cumpl.</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(() => {
                        const cuentas = rstGrouped?.byCuenta || [];
                        if (cuentas.length === 0) {
                          return (
                            <tr>
                              <td colSpan={4} className="py-4 text-center text-muted-foreground">Sin datos para el periodo seleccionado</td>
                            </tr>
                          );
                        }
                        return cuentas.map((cta, cIdx) => {
                          const isExpanded = rstExpandedCuentas.has(cta.cuenta);
                          const ctaCumpl = cta.totalPresupuesto > 0 ? (cta.totalReal / cta.totalPresupuesto) * 100 : null;
                          return (
                            <Fragment key={`cuenta-${cIdx}`}>
                              <tr
                                className="border-b cursor-pointer hover:bg-[#f3f6fc] transition-colors bg-[#f8fafd]"
                                onClick={() => setRstExpandedCuentas(prev => {
                                  const next = new Set(prev);
                                  if (next.has(cta.cuenta)) next.delete(cta.cuenta);
                                  else next.add(cta.cuenta);
                                  return next;
                                })}
                                data-testid={`row-rst-cuenta-${cIdx}`}
                              >
                                <td className="py-2 pr-3 font-bold text-[#00244f]">
                                  <span className="inline-flex items-center gap-1">
                                    {isExpanded ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronRight className="h-3.5 w-3.5" />}
                                    {cta.cuenta}
                                  </span>
                                </td>
                                <td className="py-2 px-1.5 text-right tabular-nums font-bold">{formatCurrency(cta.totalReal)}</td>
                                <td className="py-2 px-1.5 text-right tabular-nums font-bold text-muted-foreground">{cta.totalPresupuesto > 0 ? formatCurrency(cta.totalPresupuesto) : "—"}</td>
                                <td className="py-2 pl-1.5 text-right">
                                  <span className={`font-bold tabular-nums ${ctaCumpl == null ? 'text-muted-foreground' : ctaCumpl <= 100 ? 'text-green-600' : ctaCumpl <= 115 ? 'text-yellow-600' : 'text-red-500'}`}>
                                    {ctaCumpl == null ? '—' : `${ctaCumpl.toFixed(1)}%`}
                                  </span>
                                </td>
                              </tr>
                              {isExpanded && cta.vendors.map((v, vIdx) => {
                                const vCumpl = v.presupuesto > 0 ? (v.real / v.presupuesto) * 100 : null;
                                const isVendorSelected = selectedRstVendors.includes(v.vendor);
                                return (
                                  <tr
                                    key={`vendor-${cIdx}-${vIdx}`}
                                    className={`border-b last:border-0 cursor-pointer transition-colors ${isVendorSelected ? 'bg-[#e5edf9]' : 'hover:bg-[#f3f6fc]'}`}
                                    onClick={(e) => {
                                      if (e.ctrlKey || e.metaKey) {
                                        setSelectedRstVendors(prev => prev.includes(v.vendor) ? prev.filter(x => x !== v.vendor) : [...prev, v.vendor]);
                                      } else {
                                        setSelectedRstVendors(prev => prev.length === 1 && prev[0] === v.vendor ? [] : [v.vendor]);
                                      }
                                    }}
                                    data-testid={`row-rst-vendor-${cIdx}-${vIdx}`}
                                  >
                                    <td className="py-1.5 pr-3 font-medium truncate max-w-[260px] pl-6">{v.vendor}</td>
                                    <td className="py-1.5 px-1.5 text-right tabular-nums">{formatCurrency(v.real)}</td>
                                    <td className="py-1.5 px-1.5 text-right tabular-nums text-muted-foreground">{v.presupuesto > 0 ? formatCurrency(v.presupuesto) : "—"}</td>
                                    <td className="py-1.5 pl-1.5 text-right">
                                      <span className={`font-bold tabular-nums ${vCumpl == null ? 'text-muted-foreground' : vCumpl <= 100 ? 'text-green-600' : vCumpl <= 115 ? 'text-yellow-600' : 'text-red-500'}`}>
                                        {vCumpl == null ? '—' : `${vCumpl.toFixed(1)}%`}
                                      </span>
                                    </td>
                                  </tr>
                                );
                              })}
                            </Fragment>
                          );
                        });
                      })()}
                    </tbody>
                    {rstGrouped?.byCuenta && rstGrouped.byCuenta.length > 0 && (() => {
                      const totalReal = rstGrouped.byCuenta.reduce((s, c) => s + c.totalReal, 0);
                      const totalPres = rstGrouped.byCuenta.reduce((s, c) => s + c.totalPresupuesto, 0);
                      const totalCumpl = totalPres > 0 ? (totalReal / totalPres) * 100 : null;
                      return (
                        <tfoot className="sticky bottom-0 bg-card border-t-2" data-testid="row-rst-grouped-totals">
                          <tr className="font-bold">
                            <td className="py-2 pr-3 text-[#00244f]">Total General</td>
                            <td className="py-2 px-1.5 text-right tabular-nums">{formatCurrency(totalReal)}</td>
                            <td className="py-2 px-1.5 text-right tabular-nums text-muted-foreground">{totalPres > 0 ? formatCurrency(totalPres) : "—"}</td>
                            <td className="py-2 pl-1.5 text-right">
                              <span className={`tabular-nums ${totalCumpl == null ? 'text-muted-foreground' : totalCumpl <= 100 ? 'text-green-600' : totalCumpl <= 115 ? 'text-yellow-600' : 'text-red-500'}`}>
                                {totalCumpl == null ? '—' : `${totalCumpl.toFixed(1)}%`}
                              </span>
                            </td>
                          </tr>
                        </tfoot>
                      );
                    })()}
                  </table>
                </div>
              )}
            </CardContent>
          </Card>

          <Card data-testid="chart-rst-monthly">
            <CardContent className="p-4">
              <div className="flex items-center gap-2 mb-3 flex-wrap">
                <p className="text-xl font-bold text-[#00244f]">Real vs Presupuesto - Costo Recurrente</p>
                {selectedRstVendors.length > 0 && (
                  <div className="flex items-center gap-1 flex-wrap">
                    {selectedRstVendors.map(v => (
                      <span key={v} className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full bg-[#e5edf9] text-[#00244f] text-xs font-medium" data-testid={`badge-rst-vendor-${v}`}>
                        {v}
                        <button onClick={() => setSelectedRstVendors(prev => prev.filter(x => x !== v))} className="ml-0.5 hover:text-red-500 transition-colors" data-testid={`button-clear-rst-vendor-${v}`}><X className="h-3 w-3" /></button>
                      </span>
                    ))}
                    {selectedRstVendors.length > 1 && (
                      <button onClick={() => setSelectedRstVendors([])} className="text-xs text-muted-foreground hover:text-red-500 transition-colors" data-testid="button-clear-all-rst-vendors">Limpiar</button>
                    )}
                  </div>
                )}
                <div className="inline-flex rounded-md border border-[#e5edf9] overflow-visible ml-auto" data-testid="toggle-rst-chart-period">
                  <button
                    onClick={() => setRstChartPeriod("13m")}
                    className={`px-3 py-1 text-xs font-medium transition-colors ${rstChartPeriod === "13m" ? "bg-[#00244f] text-white" : "text-[#00244f] hover:bg-[#e5edf9]"}`}
                    style={{ borderRadius: '5px 0 0 5px' }}
                    data-testid="button-rst-chart-13m"
                  >
                    Últimos 13 meses
                  </button>
                  <button
                    onClick={() => setRstChartPeriod("year")}
                    className={`px-3 py-1 text-xs font-medium transition-colors ${rstChartPeriod === "year" ? "bg-[#00244f] text-white" : "text-[#00244f] hover:bg-[#e5edf9]"}`}
                    style={{ borderRadius: '0 5px 5px 0' }}
                    data-testid="button-rst-chart-year"
                  >
                    Este Año ({new Date().getFullYear()})
                  </button>
                </div>
              </div>
              {isLoadingRstMonthly ? (
                <Skeleton className="h-[240px] w-full" />
              ) : (
                <ResponsiveContainer width="100%" height={240}>
                  <BarChart data={rstMonthly || []} margin={{ top: 20, right: 10, left: 0, bottom: 5 }} barCategoryGap="20%">
                    <CartesianGrid strokeDasharray="3 3" stroke="#e5edf9" vertical={false} />
                    <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#6b7280', fontFamily: 'Inter' }} axisLine={{ stroke: '#e5edf9' }} tickLine={false} />
                    <YAxis tick={{ fontSize: 11, fill: '#6b7280', fontFamily: 'Inter' }} axisLine={false} tickLine={false} tickFormatter={(v) => v >= 1000000 ? `$${(v / 1000000).toFixed(1)}M` : v >= 1000 ? `$${(v / 1000).toFixed(0)}k` : `$${v}`} />
                    <Tooltip
                      formatter={(value: number) => formatCurrency(value)}
                      contentStyle={{ borderRadius: '8px', border: '1px solid #e5edf9', boxShadow: '0 4px 12px rgba(0,0,0,0.08)', fontFamily: 'Inter', fontSize: 12 }}
                      cursor={{ fill: 'rgba(50,116,186,0.06)' }}
                    />
                    <Legend verticalAlign="bottom" align="center" iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 12, fontFamily: 'Inter', paddingTop: 8, color: '#374151' }} />
                    <Bar dataKey="real" name="Real" fill="#00244f" radius={[4, 4, 0, 0]} animationDuration={800}>
                      <LabelList dataKey="real" position="top" formatter={(v: number) => `$${v >= 1000000 ? `${(v / 1000000).toFixed(1)}M` : v >= 1000 ? `${(v / 1000).toFixed(0)}k` : v}`} style={{ fontSize: 11, fill: '#00244f', fontFamily: 'Inter', fontWeight: 600 }} />
                    </Bar>
                    <Bar dataKey="presupuesto" name="Presupuesto" fill="#6b7280" radius={[4, 4, 0, 0]} animationDuration={800}>
                      <LabelList dataKey="presupuesto" position="top" formatter={(v: number) => `$${v >= 1000000 ? `${(v / 1000000).toFixed(1)}M` : v >= 1000 ? `${(v / 1000).toFixed(0)}k` : v}`} style={{ fontSize: 11, fill: '#6b7280', fontFamily: 'Inter', fontWeight: 600 }} />
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>
        </>
      )}

      {activeTab === "gastos" && (
        <>
          <div className="grid grid-cols-1 md:grid-cols-[3fr_2fr] gap-6">
            <Card data-testid="table-ecmo-grouped">
              <CardContent className="p-4">
                <div className="flex items-center gap-2 mb-2 flex-wrap">
                  <p className="text-xl font-bold text-[#00244f]">Gastos - Equipo de Cómputo y Mobiliario</p>
                  {ecmoGrouped?.byCuenta && ecmoGrouped.byCuenta.length > 0 && (
                    <div className="inline-flex items-center gap-1 ml-auto">
                      <button
                        onClick={() => setEcmoExpandedCuentas(new Set(ecmoGrouped.byCuenta.map(c => c.cuenta)))}
                        className="p-1 rounded-md text-[#00244f]/60 hover:text-[#00244f] hover:bg-[#e5edf9] transition-colors"
                        title="Expandir todas"
                        data-testid="button-ecmo-expand-all"
                      >
                        <ChevronsUpDown className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => setEcmoExpandedCuentas(new Set())}
                        className="p-1 rounded-md text-[#00244f]/60 hover:text-[#00244f] hover:bg-[#e5edf9] transition-colors"
                        title="Contraer todas"
                        data-testid="button-ecmo-collapse-all"
                      >
                        <ChevronsDownUp className="h-4 w-4" />
                      </button>
                    </div>
                  )}
                </div>
                {isLoadingEcmoGrouped ? (
                  <div className="space-y-2">
                    <Skeleton className="h-6 w-full" />
                    <Skeleton className="h-5 w-full" />
                    <Skeleton className="h-5 w-full" />
                    <Skeleton className="h-5 w-full" />
                  </div>
                ) : (
                  <div className="overflow-y-auto thin-scrollbar" style={{ height: '200px' }}>
                    <table className="w-full text-xs">
                      <thead className="sticky top-0 bg-card z-10">
                        <tr className="border-b">
                          <th className="text-left pr-3 py-1.5 font-semibold text-muted-foreground">Cuenta / Proveedor</th>
                          <th className="text-right px-1.5 py-1.5 font-semibold text-muted-foreground">Real</th>
                          <th className="text-right px-1.5 py-1.5 font-semibold text-muted-foreground">Presupuesto</th>
                          <th className="text-right pl-1.5 py-1.5 font-semibold text-muted-foreground">% Cumpl.</th>
                        </tr>
                      </thead>
                      <tbody>
                        {(() => {
                          const cuentas = ecmoGrouped?.byCuenta || [];
                          if (cuentas.length === 0) {
                            return (
                              <tr>
                                <td colSpan={4} className="py-4 text-center text-muted-foreground">Sin datos para el periodo seleccionado</td>
                              </tr>
                            );
                          }
                          return cuentas.map((cta, cIdx) => {
                            const isExpanded = ecmoExpandedCuentas.has(cta.cuenta);
                            const ctaCumpl = cta.totalPresupuesto > 0 ? (cta.totalReal / cta.totalPresupuesto) * 100 : null;
                            return (
                              <Fragment key={`ecmo-cuenta-${cIdx}`}>
                                <tr
                                  className="border-b cursor-pointer hover:bg-[#f3f6fc] transition-colors bg-[#f8fafd]"
                                  onClick={() => setEcmoExpandedCuentas(prev => {
                                    const next = new Set(prev);
                                    if (next.has(cta.cuenta)) next.delete(cta.cuenta);
                                    else next.add(cta.cuenta);
                                    return next;
                                  })}
                                  data-testid={`row-ecmo-cuenta-${cIdx}`}
                                >
                                  <td className="py-2 pr-3 font-bold text-[#00244f]">
                                    <span className="inline-flex items-center gap-1">
                                      {isExpanded ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronRight className="h-3.5 w-3.5" />}
                                      {cta.cuenta}
                                    </span>
                                  </td>
                                  <td className="py-2 px-1.5 text-right tabular-nums font-bold">{formatCurrency(cta.totalReal)}</td>
                                  <td className="py-2 px-1.5 text-right tabular-nums font-bold text-muted-foreground">{cta.totalPresupuesto > 0 ? formatCurrency(cta.totalPresupuesto) : "—"}</td>
                                  <td className="py-2 pl-1.5 text-right">
                                    <span className={`font-bold tabular-nums ${ctaCumpl == null ? 'text-muted-foreground' : ctaCumpl <= 100 ? 'text-green-600' : ctaCumpl <= 115 ? 'text-yellow-600' : 'text-red-500'}`}>
                                      {ctaCumpl == null ? '—' : `${ctaCumpl.toFixed(1)}%`}
                                    </span>
                                  </td>
                                </tr>
                                {isExpanded && cta.vendors.map((v, vIdx) => {
                                  const vCumpl = v.presupuesto > 0 ? (v.real / v.presupuesto) * 100 : null;
                                  const isVendorSelected = selectedEcmoVendors.includes(v.vendor);
                                  return (
                                    <tr
                                      key={`ecmo-vendor-${cIdx}-${vIdx}`}
                                      className={`border-b last:border-0 cursor-pointer transition-colors ${isVendorSelected ? 'bg-[#e5edf9]' : 'hover:bg-[#f3f6fc]'}`}
                                      onClick={(e) => {
                                        if (e.ctrlKey || e.metaKey) {
                                          setSelectedEcmoVendors(prev => prev.includes(v.vendor) ? prev.filter(x => x !== v.vendor) : [...prev, v.vendor]);
                                        } else {
                                          setSelectedEcmoVendors(prev => prev.length === 1 && prev[0] === v.vendor ? [] : [v.vendor]);
                                        }
                                      }}
                                      data-testid={`row-ecmo-vendor-${cIdx}-${vIdx}`}
                                    >
                                      <td className="py-1.5 pr-3 font-medium truncate max-w-[260px] pl-6">{v.vendor}</td>
                                      <td className="py-1.5 px-1.5 text-right tabular-nums">{formatCurrency(v.real)}</td>
                                      <td className="py-1.5 px-1.5 text-right tabular-nums text-muted-foreground">{v.presupuesto > 0 ? formatCurrency(v.presupuesto) : "—"}</td>
                                      <td className="py-1.5 pl-1.5 text-right">
                                        <span className={`font-bold tabular-nums ${vCumpl == null ? 'text-muted-foreground' : vCumpl <= 100 ? 'text-green-600' : vCumpl <= 115 ? 'text-yellow-600' : 'text-red-500'}`}>
                                          {vCumpl == null ? '—' : `${vCumpl.toFixed(1)}%`}
                                        </span>
                                      </td>
                                    </tr>
                                  );
                                })}
                              </Fragment>
                            );
                          });
                        })()}
                      </tbody>
                      {ecmoGrouped?.byCuenta && ecmoGrouped.byCuenta.length > 0 && (() => {
                        const totalReal = ecmoGrouped.byCuenta.reduce((s, c) => s + c.totalReal, 0);
                        const totalPres = ecmoGrouped.byCuenta.reduce((s, c) => s + c.totalPresupuesto, 0);
                        const totalCumpl = totalPres > 0 ? (totalReal / totalPres) * 100 : null;
                        return (
                          <tfoot className="sticky bottom-0 bg-card border-t-2" data-testid="row-ecmo-grouped-totals">
                            <tr className="font-bold">
                              <td className="py-2 pr-3 text-[#00244f]">Total General</td>
                              <td className="py-2 px-1.5 text-right tabular-nums">{formatCurrency(totalReal)}</td>
                              <td className="py-2 px-1.5 text-right tabular-nums text-muted-foreground">{totalPres > 0 ? formatCurrency(totalPres) : "—"}</td>
                              <td className="py-2 pl-1.5 text-right">
                                <span className={`tabular-nums ${totalCumpl == null ? 'text-muted-foreground' : totalCumpl <= 100 ? 'text-green-600' : totalCumpl <= 115 ? 'text-yellow-600' : 'text-red-500'}`}>
                                  {totalCumpl == null ? '—' : `${totalCumpl.toFixed(1)}%`}
                                </span>
                              </td>
                            </tr>
                          </tfoot>
                        );
                      })()}
                    </table>
                  </div>
                )}
              </CardContent>
            </Card>

            <Card data-testid="table-ecmo-items">
              <CardContent className="p-4">
                <div className="flex items-center gap-2 mb-2 flex-wrap">
                  <p className="text-xl font-bold text-[#00244f]">Items - Equipo de Cómputo y Mobiliario</p>
                  {selectedEcmoVendors.map(v => (
                    <span key={v} className="inline-flex items-center gap-1 bg-[#e5edf9] text-[#00244f] text-xs font-medium px-2 py-0.5 rounded-md" data-testid={`badge-ecmo-item-vendor-${v}`}>
                      {v}
                      <button onClick={() => setSelectedEcmoVendors(prev => prev.filter(x => x !== v))} className="ml-0.5 hover:text-red-500 transition-colors" data-testid={`button-clear-ecmo-item-vendor-${v}`}><X className="h-3 w-3" /></button>
                    </span>
                  ))}
                  {selectedEcmoVendors.length > 1 && (
                    <button onClick={() => setSelectedEcmoVendors([])} className="text-xs text-muted-foreground hover:text-red-500 transition-colors" data-testid="button-clear-all-ecmo-item-vendors">Limpiar</button>
                  )}
                </div>
                {isLoadingEcmoItems ? (
                  <div className="space-y-2">
                    <Skeleton className="h-6 w-full" />
                    <Skeleton className="h-5 w-full" />
                    <Skeleton className="h-5 w-full" />
                  </div>
                ) : (
                  <div className="overflow-y-auto thin-scrollbar" style={{ height: '200px' }}>
                    <table className="w-full text-xs">
                      <thead className="sticky top-0 bg-card z-10">
                        <tr className="border-b">
                          {([
                            { key: 'item' as EcmoItemSortKey, label: 'Item', align: 'text-left pr-3' },
                            { key: 'quantity' as EcmoItemSortKey, label: 'Cantidad', align: 'text-right px-1.5' },
                            { key: 'real' as EcmoItemSortKey, label: 'Real', align: 'text-right pl-1.5' },
                          ]).map(col => (
                            <th
                              key={col.key}
                              className={`${col.align} py-1.5 font-semibold text-muted-foreground cursor-pointer select-none hover:text-foreground transition-colors`}
                              onClick={() => setEcmoItemSort(prev => ({ key: col.key, dir: prev.key === col.key && prev.dir === 'desc' ? 'asc' : 'desc' }))}
                              data-testid={`th-ecmo-item-${col.key}`}
                            >
                              <span className="inline-flex items-center gap-1">
                                {col.label}
                                {ecmoItemSort.key === col.key && (ecmoItemSort.dir === 'desc' ? <ArrowDown className="h-3 w-3" /> : <ArrowUp className="h-3 w-3" />)}
                              </span>
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {(() => {
                          const itemRows = ecmoItemsData?.byItem || [];
                          const sorted = [...itemRows].sort((a, b) => {
                            const dir = ecmoItemSort.dir === 'asc' ? 1 : -1;
                            if (ecmoItemSort.key === 'item') return dir * a.item.localeCompare(b.item);
                            return dir * (a[ecmoItemSort.key] - b[ecmoItemSort.key]);
                          });
                          return sorted.map((row, idx) => (
                            <tr key={idx} className="border-b last:border-0" data-testid={`row-ecmo-item-${idx}`}>
                              <td className="py-1.5 pr-3 font-medium truncate max-w-[180px]">{row.item}</td>
                              <td className="py-1.5 px-1.5 text-right tabular-nums">{row.quantity.toLocaleString("es-MX")}</td>
                              <td className="py-1.5 pl-1.5 text-right tabular-nums">{formatCurrency(row.real)}</td>
                            </tr>
                          ));
                        })()}
                        {(!ecmoItemsData?.byItem || ecmoItemsData.byItem.length === 0) && (
                          <tr>
                            <td colSpan={3} className="py-4 text-center text-muted-foreground">Sin datos para el periodo seleccionado</td>
                          </tr>
                        )}
                      </tbody>
                      {ecmoItemsData?.byItem && ecmoItemsData.byItem.length > 0 && (() => {
                        const totalQty = ecmoItemsData.byItem.reduce((s, r) => s + r.quantity, 0);
                        const totalReal = ecmoItemsData.byItem.reduce((s, r) => s + r.real, 0);
                        return (
                          <tfoot className="sticky bottom-0 bg-card border-t-2" data-testid="row-ecmo-item-totals">
                            <tr className="font-bold">
                              <td className="py-2 pr-3 text-[#00244f]">Total</td>
                              <td className="py-2 px-1.5 text-right tabular-nums">{totalQty.toLocaleString("es-MX")}</td>
                              <td className="py-2 pl-1.5 text-right tabular-nums">{formatCurrency(totalReal)}</td>
                            </tr>
                          </tfoot>
                        );
                      })()}
                    </table>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          <Card data-testid="chart-ecmo-monthly">
            <CardContent className="p-4">
              <div className="flex items-center gap-2 mb-3 flex-wrap">
                <p className="text-xl font-bold text-[#00244f]">Real vs Presupuesto - Equipo de Cómputo y Mobiliario</p>
                {selectedEcmoVendors.length > 0 && (
                  <div className="flex items-center gap-1 flex-wrap">
                    {selectedEcmoVendors.map(v => (
                      <span key={v} className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full bg-[#e5edf9] text-[#00244f] text-xs font-medium" data-testid={`badge-ecmo-vendor-${v}`}>
                        {v}
                        <button onClick={() => setSelectedEcmoVendors(prev => prev.filter(x => x !== v))} className="ml-0.5 hover:text-red-500 transition-colors" data-testid={`button-clear-ecmo-vendor-${v}`}><X className="h-3 w-3" /></button>
                      </span>
                    ))}
                    {selectedEcmoVendors.length > 1 && (
                      <button onClick={() => setSelectedEcmoVendors([])} className="text-xs text-muted-foreground hover:text-red-500 transition-colors" data-testid="button-clear-all-ecmo-vendors">Limpiar</button>
                    )}
                  </div>
                )}
                <div className="inline-flex rounded-md border border-[#e5edf9] overflow-visible ml-auto" data-testid="toggle-ecmo-chart-period">
                  <button
                    onClick={() => setEcmoChartPeriod("13m")}
                    className={`px-3 py-1 text-xs font-medium transition-colors ${ecmoChartPeriod === "13m" ? "bg-[#00244f] text-white" : "text-[#00244f] hover:bg-[#e5edf9]"}`}
                    style={{ borderRadius: '5px 0 0 5px' }}
                    data-testid="button-ecmo-chart-13m"
                  >
                    Últimos 13 meses
                  </button>
                  <button
                    onClick={() => setEcmoChartPeriod("year")}
                    className={`px-3 py-1 text-xs font-medium transition-colors ${ecmoChartPeriod === "year" ? "bg-[#00244f] text-white" : "text-[#00244f] hover:bg-[#e5edf9]"}`}
                    style={{ borderRadius: '0 5px 5px 0' }}
                    data-testid="button-ecmo-chart-year"
                  >
                    Este Año ({new Date().getFullYear()})
                  </button>
                </div>
              </div>
              {isLoadingEcmoMonthly ? (
                <Skeleton className="h-[240px] w-full" />
              ) : (
                <ResponsiveContainer width="100%" height={240}>
                  <BarChart data={ecmoMonthly || []} margin={{ top: 20, right: 10, left: 0, bottom: 5 }} barCategoryGap="20%">
                    <CartesianGrid strokeDasharray="3 3" stroke="#e5edf9" vertical={false} />
                    <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#6b7280', fontFamily: 'Inter' }} axisLine={{ stroke: '#e5edf9' }} tickLine={false} />
                    <YAxis tick={{ fontSize: 11, fill: '#6b7280', fontFamily: 'Inter' }} axisLine={false} tickLine={false} tickFormatter={(v) => v >= 1000000 ? `$${(v / 1000000).toFixed(1)}M` : v >= 1000 ? `$${(v / 1000).toFixed(0)}k` : `$${v}`} />
                    <Tooltip
                      formatter={(value: number) => formatCurrency(value)}
                      contentStyle={{ borderRadius: '8px', border: '1px solid #e5edf9', boxShadow: '0 4px 12px rgba(0,0,0,0.08)', fontFamily: 'Inter', fontSize: 12 }}
                      cursor={{ fill: 'rgba(50,116,186,0.06)' }}
                    />
                    <Legend verticalAlign="bottom" align="center" iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 12, fontFamily: 'Inter', paddingTop: 8, color: '#374151' }} />
                    <Bar dataKey="real" name="Real" fill="#00244f" radius={[4, 4, 0, 0]} animationDuration={800}>
                      <LabelList dataKey="real" position="top" formatter={(v: number) => `$${v >= 1000000 ? `${(v / 1000000).toFixed(1)}M` : v >= 1000 ? `${(v / 1000).toFixed(0)}k` : v}`} style={{ fontSize: 11, fill: '#00244f', fontFamily: 'Inter', fontWeight: 600 }} />
                    </Bar>
                    <Bar dataKey="presupuesto" name="Presupuesto" fill="#6b7280" radius={[4, 4, 0, 0]} animationDuration={800}>
                      <LabelList dataKey="presupuesto" position="top" formatter={(v: number) => `$${v >= 1000000 ? `${(v / 1000000).toFixed(1)}M` : v >= 1000 ? `${(v / 1000).toFixed(0)}k` : v}`} style={{ fontSize: 11, fill: '#6b7280', fontFamily: 'Inter', fontWeight: 600 }} />
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>

          <Card data-testid="table-grh-grouped">
            <CardContent className="p-4">
              <div className="flex items-center gap-2 mb-2 flex-wrap">
                <p className="text-xl font-bold text-[#00244f]">Gastos de Recursos Humanos</p>
                {grhGrouped?.byCuenta && grhGrouped.byCuenta.length > 0 && (
                  <div className="inline-flex items-center gap-1 ml-auto">
                    <button
                      onClick={() => setGrhExpandedCuentas(new Set(grhGrouped.byCuenta.map(c => c.cuenta)))}
                      className="p-1 rounded-md text-[#00244f]/60 hover:text-[#00244f] hover:bg-[#e5edf9] transition-colors"
                      title="Expandir todas"
                      data-testid="button-grh-expand-all"
                    >
                      <ChevronsUpDown className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => setGrhExpandedCuentas(new Set())}
                      className="p-1 rounded-md text-[#00244f]/60 hover:text-[#00244f] hover:bg-[#e5edf9] transition-colors"
                      title="Contraer todas"
                      data-testid="button-grh-collapse-all"
                    >
                      <ChevronsDownUp className="h-4 w-4" />
                    </button>
                  </div>
                )}
              </div>
              {isLoadingGrhGrouped ? (
                <div className="space-y-2">
                  <Skeleton className="h-6 w-full" />
                  <Skeleton className="h-5 w-full" />
                  <Skeleton className="h-5 w-full" />
                  <Skeleton className="h-5 w-full" />
                </div>
              ) : (
                <div className="overflow-y-auto thin-scrollbar" style={{ height: '480px' }}>
                  <table className="w-full text-xs">
                    <thead className="sticky top-0 bg-card z-10">
                      <tr className="border-b">
                        <th className="text-left pr-3 py-1.5 font-semibold text-muted-foreground">Cuenta / Proveedor</th>
                        <th className="text-right px-1.5 py-1.5 font-semibold text-muted-foreground">Real</th>
                        <th className="text-right px-1.5 py-1.5 font-semibold text-muted-foreground">Presupuesto</th>
                        <th className="text-right pl-1.5 py-1.5 font-semibold text-muted-foreground">% Cumpl.</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(() => {
                        const cuentas = grhGrouped?.byCuenta || [];
                        if (cuentas.length === 0) {
                          return (
                            <tr>
                              <td colSpan={4} className="py-4 text-center text-muted-foreground">Sin datos para el periodo seleccionado</td>
                            </tr>
                          );
                        }
                        return cuentas.map((cta, cIdx) => {
                          const isExpanded = grhExpandedCuentas.has(cta.cuenta);
                          const ctaCumpl = cta.totalPresupuesto > 0 ? (cta.totalReal / cta.totalPresupuesto) * 100 : null;
                          return (
                            <Fragment key={`grh-cuenta-${cIdx}`}>
                              <tr
                                className="border-b cursor-pointer hover:bg-[#f3f6fc] transition-colors bg-[#f8fafd]"
                                onClick={() => setGrhExpandedCuentas(prev => {
                                  const next = new Set(prev);
                                  if (next.has(cta.cuenta)) next.delete(cta.cuenta);
                                  else next.add(cta.cuenta);
                                  return next;
                                })}
                                data-testid={`row-grh-cuenta-${cIdx}`}
                              >
                                <td className="py-2 pr-3 font-bold text-[#00244f]">
                                  <span className="inline-flex items-center gap-1">
                                    {isExpanded ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronRight className="h-3.5 w-3.5" />}
                                    {cta.cuenta}
                                  </span>
                                </td>
                                <td className="py-2 px-1.5 text-right tabular-nums font-bold">{formatCurrency(cta.totalReal)}</td>
                                <td className="py-2 px-1.5 text-right tabular-nums font-bold text-muted-foreground">{cta.totalPresupuesto > 0 ? formatCurrency(cta.totalPresupuesto) : "—"}</td>
                                <td className="py-2 pl-1.5 text-right">
                                  <span className={`font-bold tabular-nums ${ctaCumpl == null ? 'text-muted-foreground' : ctaCumpl <= 100 ? 'text-green-600' : ctaCumpl <= 115 ? 'text-yellow-600' : 'text-red-500'}`}>
                                    {ctaCumpl == null ? '—' : `${ctaCumpl.toFixed(1)}%`}
                                  </span>
                                </td>
                              </tr>
                              {isExpanded && cta.vendors.map((v, vIdx) => {
                                const vCumpl = v.presupuesto > 0 ? (v.real / v.presupuesto) * 100 : null;
                                const isVendorSelected = selectedGrhVendors.includes(v.vendor);
                                return (
                                  <tr
                                    key={`grh-vendor-${cIdx}-${vIdx}`}
                                    className={`border-b last:border-0 cursor-pointer transition-colors ${isVendorSelected ? 'bg-[#e5edf9]' : 'hover:bg-[#f3f6fc]'}`}
                                    onClick={(e) => {
                                      if (e.ctrlKey || e.metaKey) {
                                        setSelectedGrhVendors(prev => prev.includes(v.vendor) ? prev.filter(x => x !== v.vendor) : [...prev, v.vendor]);
                                      } else {
                                        setSelectedGrhVendors(prev => prev.length === 1 && prev[0] === v.vendor ? [] : [v.vendor]);
                                      }
                                    }}
                                    data-testid={`row-grh-vendor-${cIdx}-${vIdx}`}
                                  >
                                    <td className="py-1.5 pr-3 font-medium truncate max-w-[260px] pl-6">{v.vendor}</td>
                                    <td className="py-1.5 px-1.5 text-right tabular-nums">{formatCurrency(v.real)}</td>
                                    <td className="py-1.5 px-1.5 text-right tabular-nums text-muted-foreground">{v.presupuesto > 0 ? formatCurrency(v.presupuesto) : "—"}</td>
                                    <td className="py-1.5 pl-1.5 text-right">
                                      <span className={`font-bold tabular-nums ${vCumpl == null ? 'text-muted-foreground' : vCumpl <= 100 ? 'text-green-600' : vCumpl <= 115 ? 'text-yellow-600' : 'text-red-500'}`}>
                                        {vCumpl == null ? '—' : `${vCumpl.toFixed(1)}%`}
                                      </span>
                                    </td>
                                  </tr>
                                );
                              })}
                            </Fragment>
                          );
                        });
                      })()}
                    </tbody>
                    {grhGrouped?.byCuenta && grhGrouped.byCuenta.length > 0 && (() => {
                      const totalReal = grhGrouped.byCuenta.reduce((s, c) => s + c.totalReal, 0);
                      const totalPres = grhGrouped.byCuenta.reduce((s, c) => s + c.totalPresupuesto, 0);
                      const totalCumpl = totalPres > 0 ? (totalReal / totalPres) * 100 : null;
                      return (
                        <tfoot className="sticky bottom-0 bg-card border-t-2" data-testid="row-grh-grouped-totals">
                          <tr className="font-bold">
                            <td className="py-2 pr-3 text-[#00244f]">Total General</td>
                            <td className="py-2 px-1.5 text-right tabular-nums">{formatCurrency(totalReal)}</td>
                            <td className="py-2 px-1.5 text-right tabular-nums text-muted-foreground">{totalPres > 0 ? formatCurrency(totalPres) : "—"}</td>
                            <td className="py-2 pl-1.5 text-right">
                              <span className={`tabular-nums ${totalCumpl == null ? 'text-muted-foreground' : totalCumpl <= 100 ? 'text-green-600' : totalCumpl <= 115 ? 'text-yellow-600' : 'text-red-500'}`}>
                                {totalCumpl == null ? '—' : `${totalCumpl.toFixed(1)}%`}
                              </span>
                            </td>
                          </tr>
                        </tfoot>
                      );
                    })()}
                  </table>
                </div>
              )}
            </CardContent>
          </Card>

          <Card data-testid="chart-grh-monthly">
            <CardContent className="p-4">
              <div className="flex items-center gap-2 mb-3 flex-wrap">
                <p className="text-xl font-bold text-[#00244f]">Real vs Presupuesto - Gastos de Recursos Humanos</p>
                {selectedGrhVendors.length > 0 && (
                  <div className="flex items-center gap-1 flex-wrap">
                    {selectedGrhVendors.map(v => (
                      <span key={v} className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full bg-[#e5edf9] text-[#00244f] text-xs font-medium" data-testid={`badge-grh-vendor-${v}`}>
                        {v}
                        <button onClick={() => setSelectedGrhVendors(prev => prev.filter(x => x !== v))} className="ml-0.5 hover:text-red-500 transition-colors" data-testid={`button-clear-grh-vendor-${v}`}><X className="h-3 w-3" /></button>
                      </span>
                    ))}
                    {selectedGrhVendors.length > 1 && (
                      <button onClick={() => setSelectedGrhVendors([])} className="text-xs text-muted-foreground hover:text-red-500 transition-colors" data-testid="button-clear-all-grh-vendors">Limpiar</button>
                    )}
                  </div>
                )}
                <div className="inline-flex rounded-md border border-[#e5edf9] overflow-visible ml-auto" data-testid="toggle-grh-chart-period">
                  <button
                    onClick={() => setGrhChartPeriod("13m")}
                    className={`px-3 py-1 text-xs font-medium transition-colors ${grhChartPeriod === "13m" ? "bg-[#00244f] text-white" : "text-[#00244f] hover:bg-[#e5edf9]"}`}
                    style={{ borderRadius: '5px 0 0 5px' }}
                    data-testid="button-grh-chart-13m"
                  >
                    Últimos 13 meses
                  </button>
                  <button
                    onClick={() => setGrhChartPeriod("year")}
                    className={`px-3 py-1 text-xs font-medium transition-colors ${grhChartPeriod === "year" ? "bg-[#00244f] text-white" : "text-[#00244f] hover:bg-[#e5edf9]"}`}
                    style={{ borderRadius: '0 5px 5px 0' }}
                    data-testid="button-grh-chart-year"
                  >
                    Este Año ({new Date().getFullYear()})
                  </button>
                </div>
              </div>
              {isLoadingGrhMonthly ? (
                <Skeleton className="h-[240px] w-full" />
              ) : (
                <ResponsiveContainer width="100%" height={240}>
                  <BarChart data={grhMonthly || []} margin={{ top: 20, right: 10, left: 0, bottom: 5 }} barCategoryGap="20%">
                    <CartesianGrid strokeDasharray="3 3" stroke="#e5edf9" vertical={false} />
                    <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#6b7280', fontFamily: 'Inter' }} axisLine={{ stroke: '#e5edf9' }} tickLine={false} />
                    <YAxis tick={{ fontSize: 11, fill: '#6b7280', fontFamily: 'Inter' }} axisLine={false} tickLine={false} tickFormatter={(v) => v >= 1000000 ? `$${(v / 1000000).toFixed(1)}M` : v >= 1000 ? `$${(v / 1000).toFixed(0)}k` : `$${v}`} />
                    <Tooltip
                      formatter={(value: number) => formatCurrency(value)}
                      contentStyle={{ borderRadius: '8px', border: '1px solid #e5edf9', boxShadow: '0 4px 12px rgba(0,0,0,0.08)', fontFamily: 'Inter', fontSize: 12 }}
                      cursor={{ fill: 'rgba(50,116,186,0.06)' }}
                    />
                    <Legend verticalAlign="bottom" align="center" iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 12, fontFamily: 'Inter', paddingTop: 8, color: '#374151' }} />
                    <Bar dataKey="real" name="Real" fill="#00244f" radius={[4, 4, 0, 0]} animationDuration={800}>
                      <LabelList dataKey="real" position="top" formatter={(v: number) => `$${v >= 1000000 ? `${(v / 1000000).toFixed(1)}M` : v >= 1000 ? `${(v / 1000).toFixed(0)}k` : v}`} style={{ fontSize: 11, fill: '#00244f', fontFamily: 'Inter', fontWeight: 600 }} />
                    </Bar>
                    <Bar dataKey="presupuesto" name="Presupuesto" fill="#6b7280" radius={[4, 4, 0, 0]} animationDuration={800}>
                      <LabelList dataKey="presupuesto" position="top" formatter={(v: number) => `$${v >= 1000000 ? `${(v / 1000000).toFixed(1)}M` : v >= 1000 ? `${(v / 1000).toFixed(0)}k` : v}`} style={{ fontSize: 11, fill: '#6b7280', fontFamily: 'Inter', fontWeight: 600 }} />
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>

          <div className="grid grid-cols-1 md:grid-cols-[3fr_2fr] gap-6">
            <Card data-testid="table-gl-vendors">
              <CardContent className="p-4">
                <p className="text-xl font-bold text-[#00244f] mb-2">Gastos de Logística</p>
                {isLoadingGlDetail ? (
                  <div className="space-y-2"><Skeleton className="h-6 w-full" /><Skeleton className="h-5 w-full" /><Skeleton className="h-5 w-full" /><Skeleton className="h-5 w-full" /></div>
                ) : (
                  <div className="overflow-y-auto thin-scrollbar" style={{ height: '200px' }}>
                    <table className="w-full text-xs">
                      <thead className="sticky top-0 bg-card z-10">
                        <tr className="border-b">
                          <th className="text-left pr-3 py-1.5 font-semibold text-muted-foreground">Proveedor</th>
                          <th className="text-right px-1.5 py-1.5 font-semibold text-muted-foreground">Real</th>
                          <th className="text-right px-1.5 py-1.5 font-semibold text-muted-foreground">Presupuesto</th>
                          <th className="text-right pl-1.5 py-1.5 font-semibold text-muted-foreground">% Cumpl.</th>
                        </tr>
                      </thead>
                      <tbody>
                        {(() => {
                          const vendors = glDetail?.byVendor || [];
                          if (vendors.length === 0) return (<tr><td colSpan={4} className="py-4 text-center text-muted-foreground">Sin datos para el periodo seleccionado</td></tr>);
                          return vendors.map((v, vIdx) => {
                            const vCumpl = v.presupuesto > 0 ? (v.real / v.presupuesto) * 100 : null;
                            const isVendorSelected = selectedGlVendors.includes(v.vendor);
                            return (
                              <tr key={`gl-v-${vIdx}`} className={`border-b last:border-0 cursor-pointer transition-colors ${isVendorSelected ? 'bg-[#e5edf9]' : 'hover:bg-[#f3f6fc]'}`} onClick={(e) => { if (e.ctrlKey || e.metaKey) { setSelectedGlVendors(prev => prev.includes(v.vendor) ? prev.filter(x => x !== v.vendor) : [...prev, v.vendor]); } else { setSelectedGlVendors(prev => prev.length === 1 && prev[0] === v.vendor ? [] : [v.vendor]); } }} data-testid={`row-gl-vendor-${vIdx}`}>
                                <td className="py-1.5 pr-3 font-medium truncate max-w-[260px]">{v.vendor}</td>
                                <td className="py-1.5 px-1.5 text-right tabular-nums">{formatCurrency(v.real)}</td>
                                <td className="py-1.5 px-1.5 text-right tabular-nums text-muted-foreground">{v.presupuesto > 0 ? formatCurrency(v.presupuesto) : "—"}</td>
                                <td className="py-1.5 pl-1.5 text-right"><span className={`font-bold tabular-nums ${vCumpl == null ? 'text-muted-foreground' : vCumpl <= 100 ? 'text-green-600' : vCumpl <= 115 ? 'text-yellow-600' : 'text-red-500'}`}>{vCumpl == null ? '—' : `${vCumpl.toFixed(1)}%`}</span></td>
                              </tr>
                            );
                          });
                        })()}
                      </tbody>
                      {glDetail?.byVendor && glDetail.byVendor.length > 0 && (() => {
                        const totalReal = glDetail.byVendor.reduce((s, v) => s + v.real, 0);
                        const totalPres = glDetail.byVendor.reduce((s, v) => s + v.presupuesto, 0);
                        const totalCumpl = totalPres > 0 ? (totalReal / totalPres) * 100 : null;
                        return (
                          <tfoot className="sticky bottom-0 bg-card border-t-2" data-testid="row-gl-vendor-totals">
                            <tr className="font-bold">
                              <td className="py-2 pr-3 text-[#00244f]">Total General</td>
                              <td className="py-2 px-1.5 text-right tabular-nums">{formatCurrency(totalReal)}</td>
                              <td className="py-2 px-1.5 text-right tabular-nums text-muted-foreground">{totalPres > 0 ? formatCurrency(totalPres) : "—"}</td>
                              <td className="py-2 pl-1.5 text-right"><span className={`tabular-nums ${totalCumpl == null ? 'text-muted-foreground' : totalCumpl <= 100 ? 'text-green-600' : totalCumpl <= 115 ? 'text-yellow-600' : 'text-red-500'}`}>{totalCumpl == null ? '—' : `${totalCumpl.toFixed(1)}%`}</span></td>
                            </tr>
                          </tfoot>
                        );
                      })()}
                    </table>
                  </div>
                )}
              </CardContent>
            </Card>

            <Card data-testid="table-gl-items">
              <CardContent className="p-4">
                <div className="flex items-center gap-2 mb-2 flex-wrap">
                  <p className="text-xl font-bold text-[#00244f]">Items - Logística</p>
                  {selectedGlVendors.map(v => (
                    <span key={v} className="inline-flex items-center gap-1 bg-[#e5edf9] text-[#00244f] text-xs font-medium px-2 py-0.5 rounded-md" data-testid={`badge-gl-item-vendor-${v}`}>
                      {v}
                      <button onClick={() => setSelectedGlVendors(prev => prev.filter(x => x !== v))} className="ml-0.5 hover:text-red-500 transition-colors" data-testid={`button-clear-gl-item-vendor-${v}`}><X className="h-3 w-3" /></button>
                    </span>
                  ))}
                  {selectedGlVendors.length > 1 && (
                    <button onClick={() => setSelectedGlVendors([])} className="text-xs text-muted-foreground hover:text-red-500 transition-colors" data-testid="button-clear-all-gl-item-vendors">Limpiar</button>
                  )}
                </div>
                {isLoadingGlItems ? (
                  <div className="space-y-2">
                    <Skeleton className="h-6 w-full" />
                    <Skeleton className="h-5 w-full" />
                    <Skeleton className="h-5 w-full" />
                  </div>
                ) : (
                  <div className="overflow-y-auto thin-scrollbar" style={{ height: '200px' }}>
                    <table className="w-full text-xs">
                      <thead className="sticky top-0 bg-card z-10">
                        <tr className="border-b">
                          {([
                            { key: 'item' as GlItemSortKey, label: 'Item', align: 'text-left pr-3' },
                            { key: 'quantity' as GlItemSortKey, label: 'Cantidad', align: 'text-right px-1.5' },
                            { key: 'real' as GlItemSortKey, label: 'Real', align: 'text-right pl-1.5' },
                          ]).map(col => (
                            <th
                              key={col.key}
                              className={`${col.align} py-1.5 font-semibold text-muted-foreground cursor-pointer select-none hover:text-foreground transition-colors`}
                              onClick={() => setGlItemSort(prev => ({ key: col.key, dir: prev.key === col.key && prev.dir === 'desc' ? 'asc' : 'desc' }))}
                              data-testid={`th-gl-item-${col.key}`}
                            >
                              <span className="inline-flex items-center gap-1">
                                {col.label}
                                {glItemSort.key === col.key && (glItemSort.dir === 'desc' ? <ArrowDown className="h-3 w-3" /> : <ArrowUp className="h-3 w-3" />)}
                              </span>
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {(() => {
                          const itemRows = glItemsData?.byItem || [];
                          const sorted = [...itemRows].sort((a, b) => {
                            const dir = glItemSort.dir === 'asc' ? 1 : -1;
                            if (glItemSort.key === 'item') return dir * a.item.localeCompare(b.item);
                            return dir * (a[glItemSort.key] - b[glItemSort.key]);
                          });
                          return sorted.map((row, idx) => (
                            <tr key={idx} className="border-b last:border-0" data-testid={`row-gl-item-${idx}`}>
                              <td className="py-1.5 pr-3 font-medium truncate max-w-[180px]">{row.item}</td>
                              <td className="py-1.5 px-1.5 text-right tabular-nums">{row.quantity.toLocaleString("es-MX")}</td>
                              <td className="py-1.5 pl-1.5 text-right tabular-nums">{formatCurrency(row.real)}</td>
                            </tr>
                          ));
                        })()}
                        {(!glItemsData?.byItem || glItemsData.byItem.length === 0) && (
                          <tr>
                            <td colSpan={3} className="py-4 text-center text-muted-foreground">Sin datos para el periodo seleccionado</td>
                          </tr>
                        )}
                      </tbody>
                      {glItemsData?.byItem && glItemsData.byItem.length > 0 && (() => {
                        const totalQty = glItemsData.byItem.reduce((s, r) => s + r.quantity, 0);
                        const totalReal = glItemsData.byItem.reduce((s, r) => s + r.real, 0);
                        return (
                          <tfoot className="sticky bottom-0 bg-card border-t-2" data-testid="row-gl-item-totals">
                            <tr className="font-bold">
                              <td className="py-2 pr-3 text-[#00244f]">Total</td>
                              <td className="py-2 px-1.5 text-right tabular-nums">{totalQty.toLocaleString("es-MX")}</td>
                              <td className="py-2 pl-1.5 text-right tabular-nums">{formatCurrency(totalReal)}</td>
                            </tr>
                          </tfoot>
                        );
                      })()}
                    </table>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          <Card data-testid="chart-gl-monthly">
            <CardContent className="p-4">
              <div className="flex items-center gap-2 mb-3 flex-wrap">
                <p className="text-xl font-bold text-[#00244f]">Real vs Presupuesto - Gastos de Logística</p>
                {selectedGlVendors.length > 0 && (
                  <div className="flex items-center gap-1 flex-wrap">
                    {selectedGlVendors.map(v => (<span key={v} className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full bg-[#e5edf9] text-[#00244f] text-xs font-medium" data-testid={`badge-gl-vendor-${v}`}>{v}<button onClick={() => setSelectedGlVendors(prev => prev.filter(x => x !== v))} className="ml-0.5 hover:text-red-500 transition-colors" data-testid={`button-clear-gl-vendor-${v}`}><X className="h-3 w-3" /></button></span>))}
                    {selectedGlVendors.length > 1 && (<button onClick={() => setSelectedGlVendors([])} className="text-xs text-muted-foreground hover:text-red-500 transition-colors" data-testid="button-clear-all-gl-vendors">Limpiar</button>)}
                  </div>
                )}
                <div className="inline-flex rounded-md border border-[#e5edf9] overflow-visible ml-auto" data-testid="toggle-gl-chart-period">
                  <button onClick={() => setGlChartPeriod("13m")} className={`px-3 py-1 text-xs font-medium transition-colors ${glChartPeriod === "13m" ? "bg-[#00244f] text-white" : "text-[#00244f] hover:bg-[#e5edf9]"}`} style={{ borderRadius: '5px 0 0 5px' }} data-testid="button-gl-chart-13m">Últimos 13 meses</button>
                  <button onClick={() => setGlChartPeriod("year")} className={`px-3 py-1 text-xs font-medium transition-colors ${glChartPeriod === "year" ? "bg-[#00244f] text-white" : "text-[#00244f] hover:bg-[#e5edf9]"}`} style={{ borderRadius: '0 5px 5px 0' }} data-testid="button-gl-chart-year">Este Año ({new Date().getFullYear()})</button>
                </div>
              </div>
              {isLoadingGlMonthly ? (<Skeleton className="h-[240px] w-full" />) : (
                <ResponsiveContainer width="100%" height={240}>
                  <BarChart data={glMonthly || []} margin={{ top: 20, right: 10, left: 0, bottom: 5 }} barCategoryGap="20%">
                    <CartesianGrid strokeDasharray="3 3" stroke="#e5edf9" vertical={false} />
                    <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#6b7280', fontFamily: 'Inter' }} axisLine={{ stroke: '#e5edf9' }} tickLine={false} />
                    <YAxis tick={{ fontSize: 11, fill: '#6b7280', fontFamily: 'Inter' }} axisLine={false} tickLine={false} tickFormatter={(v) => v >= 1000000 ? `$${(v / 1000000).toFixed(1)}M` : v >= 1000 ? `$${(v / 1000).toFixed(0)}k` : `$${v}`} />
                    <Tooltip formatter={(value: number) => formatCurrency(value)} contentStyle={{ borderRadius: '8px', border: '1px solid #e5edf9', boxShadow: '0 4px 12px rgba(0,0,0,0.08)', fontFamily: 'Inter', fontSize: 12 }} cursor={{ fill: 'rgba(50,116,186,0.06)' }} />
                    <Legend verticalAlign="bottom" align="center" iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 12, fontFamily: 'Inter', paddingTop: 8, color: '#374151' }} />
                    <Bar dataKey="real" name="Real" fill="#00244f" radius={[4, 4, 0, 0]} animationDuration={800}><LabelList dataKey="real" position="top" formatter={(v: number) => `$${v >= 1000000 ? `${(v / 1000000).toFixed(1)}M` : v >= 1000 ? `${(v / 1000).toFixed(0)}k` : v}`} style={{ fontSize: 11, fill: '#00244f', fontFamily: 'Inter', fontWeight: 600 }} /></Bar>
                    <Bar dataKey="presupuesto" name="Presupuesto" fill="#6b7280" radius={[4, 4, 0, 0]} animationDuration={800}><LabelList dataKey="presupuesto" position="top" formatter={(v: number) => `$${v >= 1000000 ? `${(v / 1000000).toFixed(1)}M` : v >= 1000 ? `${(v / 1000).toFixed(0)}k` : v}`} style={{ fontSize: 11, fill: '#6b7280', fontFamily: 'Inter', fontWeight: 600 }} /></Bar>
                  </BarChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>

          <Card data-testid="table-gs-grouped">
            <CardContent className="p-4">
              <div className="flex items-center gap-2 mb-2 flex-wrap">
                <p className="text-xl font-bold text-[#00244f]">Gastos de Sistemas</p>
                {gsGrouped?.byCuenta && gsGrouped.byCuenta.length > 0 && (
                  <div className="inline-flex items-center gap-1 ml-auto">
                    <button onClick={() => setGsExpandedCuentas(new Set(gsGrouped.byCuenta.map(c => c.cuenta)))} className="p-1 rounded-md text-[#00244f]/60 hover:text-[#00244f] hover:bg-[#e5edf9] transition-colors" title="Expandir todas" data-testid="button-gs-expand-all"><ChevronsUpDown className="h-4 w-4" /></button>
                    <button onClick={() => setGsExpandedCuentas(new Set())} className="p-1 rounded-md text-[#00244f]/60 hover:text-[#00244f] hover:bg-[#e5edf9] transition-colors" title="Contraer todas" data-testid="button-gs-collapse-all"><ChevronsDownUp className="h-4 w-4" /></button>
                  </div>
                )}
              </div>
              {isLoadingGsGrouped ? (
                <div className="space-y-2"><Skeleton className="h-6 w-full" /><Skeleton className="h-5 w-full" /><Skeleton className="h-5 w-full" /><Skeleton className="h-5 w-full" /></div>
              ) : (
                <div className="overflow-y-auto thin-scrollbar" style={{ height: '480px' }}>
                  <table className="w-full text-xs">
                    <thead className="sticky top-0 bg-card z-10">
                      <tr className="border-b">
                        <th className="text-left pr-3 py-1.5 font-semibold text-muted-foreground">Cuenta / Proveedor</th>
                        <th className="text-right px-1.5 py-1.5 font-semibold text-muted-foreground">Real</th>
                        <th className="text-right px-1.5 py-1.5 font-semibold text-muted-foreground">Presupuesto</th>
                        <th className="text-right pl-1.5 py-1.5 font-semibold text-muted-foreground">% Cumpl.</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(() => {
                        const cuentas = gsGrouped?.byCuenta || [];
                        if (cuentas.length === 0) return (<tr><td colSpan={4} className="py-4 text-center text-muted-foreground">Sin datos para el periodo seleccionado</td></tr>);
                        return cuentas.map((cta, cIdx) => {
                          const isExpanded = gsExpandedCuentas.has(cta.cuenta);
                          const ctaCumpl = cta.totalPresupuesto > 0 ? (cta.totalReal / cta.totalPresupuesto) * 100 : null;
                          return (
                            <Fragment key={`gs-cuenta-${cIdx}`}>
                              <tr className="border-b cursor-pointer hover:bg-[#f3f6fc] transition-colors bg-[#f8fafd]" onClick={() => setGsExpandedCuentas(prev => { const next = new Set(prev); if (next.has(cta.cuenta)) next.delete(cta.cuenta); else next.add(cta.cuenta); return next; })} data-testid={`row-gs-cuenta-${cIdx}`}>
                                <td className="py-2 pr-3 font-bold text-[#00244f]"><span className="inline-flex items-center gap-1">{isExpanded ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronRight className="h-3.5 w-3.5" />}{cta.cuenta}</span></td>
                                <td className="py-2 px-1.5 text-right tabular-nums font-bold">{formatCurrency(cta.totalReal)}</td>
                                <td className="py-2 px-1.5 text-right tabular-nums font-bold text-muted-foreground">{cta.totalPresupuesto > 0 ? formatCurrency(cta.totalPresupuesto) : "—"}</td>
                                <td className="py-2 pl-1.5 text-right"><span className={`font-bold tabular-nums ${ctaCumpl == null ? 'text-muted-foreground' : ctaCumpl <= 100 ? 'text-green-600' : ctaCumpl <= 115 ? 'text-yellow-600' : 'text-red-500'}`}>{ctaCumpl == null ? '—' : `${ctaCumpl.toFixed(1)}%`}</span></td>
                              </tr>
                              {isExpanded && cta.vendors.map((v, vIdx) => {
                                const vCumpl = v.presupuesto > 0 ? (v.real / v.presupuesto) * 100 : null;
                                const isVendorSelected = selectedGsVendors.includes(v.vendor);
                                return (
                                  <tr key={`gs-vendor-${cIdx}-${vIdx}`} className={`border-b last:border-0 cursor-pointer transition-colors ${isVendorSelected ? 'bg-[#e5edf9]' : 'hover:bg-[#f3f6fc]'}`} onClick={(e) => { if (e.ctrlKey || e.metaKey) { setSelectedGsVendors(prev => prev.includes(v.vendor) ? prev.filter(x => x !== v.vendor) : [...prev, v.vendor]); } else { setSelectedGsVendors(prev => prev.length === 1 && prev[0] === v.vendor ? [] : [v.vendor]); } }} data-testid={`row-gs-vendor-${cIdx}-${vIdx}`}>
                                    <td className="py-1.5 pr-3 font-medium truncate max-w-[260px] pl-6">{v.vendor}</td>
                                    <td className="py-1.5 px-1.5 text-right tabular-nums">{formatCurrency(v.real)}</td>
                                    <td className="py-1.5 px-1.5 text-right tabular-nums text-muted-foreground">{v.presupuesto > 0 ? formatCurrency(v.presupuesto) : "—"}</td>
                                    <td className="py-1.5 pl-1.5 text-right"><span className={`font-bold tabular-nums ${vCumpl == null ? 'text-muted-foreground' : vCumpl <= 100 ? 'text-green-600' : vCumpl <= 115 ? 'text-yellow-600' : 'text-red-500'}`}>{vCumpl == null ? '—' : `${vCumpl.toFixed(1)}%`}</span></td>
                                  </tr>
                                );
                              })}
                            </Fragment>
                          );
                        });
                      })()}
                    </tbody>
                    {gsGrouped?.byCuenta && gsGrouped.byCuenta.length > 0 && (() => {
                      const totalReal = gsGrouped.byCuenta.reduce((s, c) => s + c.totalReal, 0);
                      const totalPres = gsGrouped.byCuenta.reduce((s, c) => s + c.totalPresupuesto, 0);
                      const totalCumpl = totalPres > 0 ? (totalReal / totalPres) * 100 : null;
                      return (
                        <tfoot className="sticky bottom-0 bg-card border-t-2" data-testid="row-gs-grouped-totals">
                          <tr className="font-bold">
                            <td className="py-2 pr-3 text-[#00244f]">Total General</td>
                            <td className="py-2 px-1.5 text-right tabular-nums">{formatCurrency(totalReal)}</td>
                            <td className="py-2 px-1.5 text-right tabular-nums text-muted-foreground">{totalPres > 0 ? formatCurrency(totalPres) : "—"}</td>
                            <td className="py-2 pl-1.5 text-right"><span className={`tabular-nums ${totalCumpl == null ? 'text-muted-foreground' : totalCumpl <= 100 ? 'text-green-600' : totalCumpl <= 115 ? 'text-yellow-600' : 'text-red-500'}`}>{totalCumpl == null ? '—' : `${totalCumpl.toFixed(1)}%`}</span></td>
                          </tr>
                        </tfoot>
                      );
                    })()}
                  </table>
                </div>
              )}
            </CardContent>
          </Card>

          <Card data-testid="chart-gs-monthly">
            <CardContent className="p-4">
              <div className="flex items-center gap-2 mb-3 flex-wrap">
                <p className="text-xl font-bold text-[#00244f]">Real vs Presupuesto - Gastos de Sistemas</p>
                {selectedGsVendors.length > 0 && (
                  <div className="flex items-center gap-1 flex-wrap">
                    {selectedGsVendors.map(v => (<span key={v} className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full bg-[#e5edf9] text-[#00244f] text-xs font-medium" data-testid={`badge-gs-vendor-${v}`}>{v}<button onClick={() => setSelectedGsVendors(prev => prev.filter(x => x !== v))} className="ml-0.5 hover:text-red-500 transition-colors" data-testid={`button-clear-gs-vendor-${v}`}><X className="h-3 w-3" /></button></span>))}
                    {selectedGsVendors.length > 1 && (<button onClick={() => setSelectedGsVendors([])} className="text-xs text-muted-foreground hover:text-red-500 transition-colors" data-testid="button-clear-all-gs-vendors">Limpiar</button>)}
                  </div>
                )}
                <div className="inline-flex rounded-md border border-[#e5edf9] overflow-visible ml-auto" data-testid="toggle-gs-chart-period">
                  <button onClick={() => setGsChartPeriod("13m")} className={`px-3 py-1 text-xs font-medium transition-colors ${gsChartPeriod === "13m" ? "bg-[#00244f] text-white" : "text-[#00244f] hover:bg-[#e5edf9]"}`} style={{ borderRadius: '5px 0 0 5px' }} data-testid="button-gs-chart-13m">Últimos 13 meses</button>
                  <button onClick={() => setGsChartPeriod("year")} className={`px-3 py-1 text-xs font-medium transition-colors ${gsChartPeriod === "year" ? "bg-[#00244f] text-white" : "text-[#00244f] hover:bg-[#e5edf9]"}`} style={{ borderRadius: '0 5px 5px 0' }} data-testid="button-gs-chart-year">Este Año ({new Date().getFullYear()})</button>
                </div>
              </div>
              {isLoadingGsMonthly ? (<Skeleton className="h-[240px] w-full" />) : (
                <ResponsiveContainer width="100%" height={240}>
                  <BarChart data={gsMonthly || []} margin={{ top: 20, right: 10, left: 0, bottom: 5 }} barCategoryGap="20%">
                    <CartesianGrid strokeDasharray="3 3" stroke="#e5edf9" vertical={false} />
                    <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#6b7280', fontFamily: 'Inter' }} axisLine={{ stroke: '#e5edf9' }} tickLine={false} />
                    <YAxis tick={{ fontSize: 11, fill: '#6b7280', fontFamily: 'Inter' }} axisLine={false} tickLine={false} tickFormatter={(v) => v >= 1000000 ? `$${(v / 1000000).toFixed(1)}M` : v >= 1000 ? `$${(v / 1000).toFixed(0)}k` : `$${v}`} />
                    <Tooltip formatter={(value: number) => formatCurrency(value)} contentStyle={{ borderRadius: '8px', border: '1px solid #e5edf9', boxShadow: '0 4px 12px rgba(0,0,0,0.08)', fontFamily: 'Inter', fontSize: 12 }} cursor={{ fill: 'rgba(50,116,186,0.06)' }} />
                    <Legend verticalAlign="bottom" align="center" iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 12, fontFamily: 'Inter', paddingTop: 8, color: '#374151' }} />
                    <Bar dataKey="real" name="Real" fill="#00244f" radius={[4, 4, 0, 0]} animationDuration={800}><LabelList dataKey="real" position="top" formatter={(v: number) => `$${v >= 1000000 ? `${(v / 1000000).toFixed(1)}M` : v >= 1000 ? `${(v / 1000).toFixed(0)}k` : v}`} style={{ fontSize: 11, fill: '#00244f', fontFamily: 'Inter', fontWeight: 600 }} /></Bar>
                    <Bar dataKey="presupuesto" name="Presupuesto" fill="#6b7280" radius={[4, 4, 0, 0]} animationDuration={800}><LabelList dataKey="presupuesto" position="top" formatter={(v: number) => `$${v >= 1000000 ? `${(v / 1000000).toFixed(1)}M` : v >= 1000 ? `${(v / 1000).toFixed(0)}k` : v}`} style={{ fontSize: 11, fill: '#6b7280', fontFamily: 'Inter', fontWeight: 600 }} /></Bar>
                  </BarChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>

          <Card data-testid="table-go-grouped">
            <CardContent className="p-4">
              <div className="flex items-center gap-2 mb-2 flex-wrap">
                <p className="text-xl font-bold text-[#00244f]">Gastos de Oficina</p>
                {goGrouped?.byCuenta && goGrouped.byCuenta.length > 0 && (
                  <div className="inline-flex items-center gap-1 ml-auto">
                    <button onClick={() => setGoExpandedCuentas(new Set(goGrouped.byCuenta.map(c => c.cuenta)))} className="p-1 rounded-md text-[#00244f]/60 hover:text-[#00244f] hover:bg-[#e5edf9] transition-colors" title="Expandir todas" data-testid="button-go-expand-all"><ChevronsUpDown className="h-4 w-4" /></button>
                    <button onClick={() => setGoExpandedCuentas(new Set())} className="p-1 rounded-md text-[#00244f]/60 hover:text-[#00244f] hover:bg-[#e5edf9] transition-colors" title="Contraer todas" data-testid="button-go-collapse-all"><ChevronsDownUp className="h-4 w-4" /></button>
                  </div>
                )}
              </div>
              {isLoadingGoGrouped ? (
                <div className="space-y-2"><Skeleton className="h-6 w-full" /><Skeleton className="h-5 w-full" /><Skeleton className="h-5 w-full" /><Skeleton className="h-5 w-full" /></div>
              ) : (
                <div className="overflow-y-auto thin-scrollbar" style={{ height: '480px' }}>
                  <table className="w-full text-xs">
                    <thead className="sticky top-0 bg-card z-10">
                      <tr className="border-b">
                        <th className="text-left pr-3 py-1.5 font-semibold text-muted-foreground">Cuenta / Proveedor</th>
                        <th className="text-right px-1.5 py-1.5 font-semibold text-muted-foreground">Real</th>
                        <th className="text-right px-1.5 py-1.5 font-semibold text-muted-foreground">Presupuesto</th>
                        <th className="text-right pl-1.5 py-1.5 font-semibold text-muted-foreground">% Cumpl.</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(() => {
                        const cuentas = goGrouped?.byCuenta || [];
                        if (cuentas.length === 0) return (<tr><td colSpan={4} className="py-4 text-center text-muted-foreground">Sin datos para el periodo seleccionado</td></tr>);
                        return cuentas.map((cta, cIdx) => {
                          const isExpanded = goExpandedCuentas.has(cta.cuenta);
                          const ctaCumpl = cta.totalPresupuesto > 0 ? (cta.totalReal / cta.totalPresupuesto) * 100 : null;
                          return (
                            <Fragment key={`go-cuenta-${cIdx}`}>
                              <tr className="border-b cursor-pointer hover:bg-[#f3f6fc] transition-colors bg-[#f8fafd]" onClick={() => setGoExpandedCuentas(prev => { const next = new Set(prev); if (next.has(cta.cuenta)) next.delete(cta.cuenta); else next.add(cta.cuenta); return next; })} data-testid={`row-go-cuenta-${cIdx}`}>
                                <td className="py-2 pr-3 font-bold text-[#00244f]"><span className="inline-flex items-center gap-1">{isExpanded ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronRight className="h-3.5 w-3.5" />}{cta.cuenta}</span></td>
                                <td className="py-2 px-1.5 text-right tabular-nums font-bold">{formatCurrency(cta.totalReal)}</td>
                                <td className="py-2 px-1.5 text-right tabular-nums font-bold text-muted-foreground">{cta.totalPresupuesto > 0 ? formatCurrency(cta.totalPresupuesto) : "—"}</td>
                                <td className="py-2 pl-1.5 text-right"><span className={`font-bold tabular-nums ${ctaCumpl == null ? 'text-muted-foreground' : ctaCumpl <= 100 ? 'text-green-600' : ctaCumpl <= 115 ? 'text-yellow-600' : 'text-red-500'}`}>{ctaCumpl == null ? '—' : `${ctaCumpl.toFixed(1)}%`}</span></td>
                              </tr>
                              {isExpanded && cta.vendors.map((v, vIdx) => {
                                const vCumpl = v.presupuesto > 0 ? (v.real / v.presupuesto) * 100 : null;
                                const isVendorSelected = selectedGoVendors.includes(v.vendor);
                                return (
                                  <tr key={`go-vendor-${cIdx}-${vIdx}`} className={`border-b last:border-0 cursor-pointer transition-colors ${isVendorSelected ? 'bg-[#e5edf9]' : 'hover:bg-[#f3f6fc]'}`} onClick={(e) => { if (e.ctrlKey || e.metaKey) { setSelectedGoVendors(prev => prev.includes(v.vendor) ? prev.filter(x => x !== v.vendor) : [...prev, v.vendor]); } else { setSelectedGoVendors(prev => prev.length === 1 && prev[0] === v.vendor ? [] : [v.vendor]); } }} data-testid={`row-go-vendor-${cIdx}-${vIdx}`}>
                                    <td className="py-1.5 pr-3 font-medium truncate max-w-[260px] pl-6">{v.vendor}</td>
                                    <td className="py-1.5 px-1.5 text-right tabular-nums">{formatCurrency(v.real)}</td>
                                    <td className="py-1.5 px-1.5 text-right tabular-nums text-muted-foreground">{v.presupuesto > 0 ? formatCurrency(v.presupuesto) : "—"}</td>
                                    <td className="py-1.5 pl-1.5 text-right"><span className={`font-bold tabular-nums ${vCumpl == null ? 'text-muted-foreground' : vCumpl <= 100 ? 'text-green-600' : vCumpl <= 115 ? 'text-yellow-600' : 'text-red-500'}`}>{vCumpl == null ? '—' : `${vCumpl.toFixed(1)}%`}</span></td>
                                  </tr>
                                );
                              })}
                            </Fragment>
                          );
                        });
                      })()}
                    </tbody>
                    {goGrouped?.byCuenta && goGrouped.byCuenta.length > 0 && (() => {
                      const totalReal = goGrouped.byCuenta.reduce((s, c) => s + c.totalReal, 0);
                      const totalPres = goGrouped.byCuenta.reduce((s, c) => s + c.totalPresupuesto, 0);
                      const totalCumpl = totalPres > 0 ? (totalReal / totalPres) * 100 : null;
                      return (
                        <tfoot className="sticky bottom-0 bg-card border-t-2" data-testid="row-go-grouped-totals">
                          <tr className="font-bold">
                            <td className="py-2 pr-3 text-[#00244f]">Total General</td>
                            <td className="py-2 px-1.5 text-right tabular-nums">{formatCurrency(totalReal)}</td>
                            <td className="py-2 px-1.5 text-right tabular-nums text-muted-foreground">{totalPres > 0 ? formatCurrency(totalPres) : "—"}</td>
                            <td className="py-2 pl-1.5 text-right"><span className={`tabular-nums ${totalCumpl == null ? 'text-muted-foreground' : totalCumpl <= 100 ? 'text-green-600' : totalCumpl <= 115 ? 'text-yellow-600' : 'text-red-500'}`}>{totalCumpl == null ? '—' : `${totalCumpl.toFixed(1)}%`}</span></td>
                          </tr>
                        </tfoot>
                      );
                    })()}
                  </table>
                </div>
              )}
            </CardContent>
          </Card>

          <Card data-testid="chart-go-monthly">
            <CardContent className="p-4">
              <div className="flex items-center gap-2 mb-3 flex-wrap">
                <p className="text-xl font-bold text-[#00244f]">Real vs Presupuesto - Gastos de Oficina</p>
                {selectedGoVendors.length > 0 && (
                  <div className="flex items-center gap-1 flex-wrap">
                    {selectedGoVendors.map(v => (<span key={v} className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full bg-[#e5edf9] text-[#00244f] text-xs font-medium" data-testid={`badge-go-vendor-${v}`}>{v}<button onClick={() => setSelectedGoVendors(prev => prev.filter(x => x !== v))} className="ml-0.5 hover:text-red-500 transition-colors" data-testid={`button-clear-go-vendor-${v}`}><X className="h-3 w-3" /></button></span>))}
                    {selectedGoVendors.length > 1 && (<button onClick={() => setSelectedGoVendors([])} className="text-xs text-muted-foreground hover:text-red-500 transition-colors" data-testid="button-clear-all-go-vendors">Limpiar</button>)}
                  </div>
                )}
                <div className="inline-flex rounded-md border border-[#e5edf9] overflow-visible ml-auto" data-testid="toggle-go-chart-period">
                  <button onClick={() => setGoChartPeriod("13m")} className={`px-3 py-1 text-xs font-medium transition-colors ${goChartPeriod === "13m" ? "bg-[#00244f] text-white" : "text-[#00244f] hover:bg-[#e5edf9]"}`} style={{ borderRadius: '5px 0 0 5px' }} data-testid="button-go-chart-13m">Últimos 13 meses</button>
                  <button onClick={() => setGoChartPeriod("year")} className={`px-3 py-1 text-xs font-medium transition-colors ${goChartPeriod === "year" ? "bg-[#00244f] text-white" : "text-[#00244f] hover:bg-[#e5edf9]"}`} style={{ borderRadius: '0 5px 5px 0' }} data-testid="button-go-chart-year">Este Año ({new Date().getFullYear()})</button>
                </div>
              </div>
              {isLoadingGoMonthly ? (<Skeleton className="h-[240px] w-full" />) : (
                <ResponsiveContainer width="100%" height={240}>
                  <BarChart data={goMonthly || []} margin={{ top: 20, right: 10, left: 0, bottom: 5 }} barCategoryGap="20%">
                    <CartesianGrid strokeDasharray="3 3" stroke="#e5edf9" vertical={false} />
                    <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#6b7280', fontFamily: 'Inter' }} axisLine={{ stroke: '#e5edf9' }} tickLine={false} />
                    <YAxis tick={{ fontSize: 11, fill: '#6b7280', fontFamily: 'Inter' }} axisLine={false} tickLine={false} tickFormatter={(v) => v >= 1000000 ? `$${(v / 1000000).toFixed(1)}M` : v >= 1000 ? `$${(v / 1000).toFixed(0)}k` : `$${v}`} />
                    <Tooltip formatter={(value: number) => formatCurrency(value)} contentStyle={{ borderRadius: '8px', border: '1px solid #e5edf9', boxShadow: '0 4px 12px rgba(0,0,0,0.08)', fontFamily: 'Inter', fontSize: 12 }} cursor={{ fill: 'rgba(50,116,186,0.06)' }} />
                    <Legend verticalAlign="bottom" align="center" iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 12, fontFamily: 'Inter', paddingTop: 8, color: '#374151' }} />
                    <Bar dataKey="real" name="Real" fill="#00244f" radius={[4, 4, 0, 0]} animationDuration={800}><LabelList dataKey="real" position="top" formatter={(v: number) => `$${v >= 1000000 ? `${(v / 1000000).toFixed(1)}M` : v >= 1000 ? `${(v / 1000).toFixed(0)}k` : v}`} style={{ fontSize: 11, fill: '#00244f', fontFamily: 'Inter', fontWeight: 600 }} /></Bar>
                    <Bar dataKey="presupuesto" name="Presupuesto" fill="#6b7280" radius={[4, 4, 0, 0]} animationDuration={800}><LabelList dataKey="presupuesto" position="top" formatter={(v: number) => `$${v >= 1000000 ? `${(v / 1000000).toFixed(1)}M` : v >= 1000 ? `${(v / 1000).toFixed(0)}k` : v}`} style={{ fontSize: 11, fill: '#6b7280', fontFamily: 'Inter', fontWeight: 600 }} /></Bar>
                  </BarChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>
        </>
      )}
    </div>
    );
  };

  return (
    <div className="flex flex-col md:flex-row flex-1 min-h-0 overflow-hidden">
      <aside className="w-56 shrink-0 border-r bg-white dark:bg-card hidden md:flex flex-col h-full overflow-y-auto">
        <nav className="p-4 space-y-1">
          {comprasGastosPages.map((page) => {
            const Icon = page.icon;
            const isActive = activeTab === page.id;
            return (
              <Button
                key={page.id}
                onClick={() => { handleSetActiveTab(page.id); setCgFilters(defaultComprasGastosFilters); }}
                data-testid={`nav-${page.id}`}
                variant="ghost"
                className={`w-full justify-start gap-3 text-[#1d1d1d] ${isActive ? "bg-muted font-semibold" : ""}`}
              >
                <Icon className="h-4 w-4 text-[#1d1d1d]" />
                {page.name}
              </Button>
            );
          })}
        </nav>
      </aside>
      <div className="md:hidden border-b bg-white dark:bg-card">
        <div className="flex gap-1 p-2 overflow-x-auto">
          {comprasGastosPages.map((page) => {
            const Icon = page.icon;
            const isActive = activeTab === page.id;
            return (
              <Button
                key={page.id}
                onClick={() => { handleSetActiveTab(page.id); setCgFilters(defaultComprasGastosFilters); }}
                data-testid={`nav-mobile-${page.id}`}
                variant="ghost"
                size="sm"
                className={`gap-2 shrink-0 text-[#1d1d1d] ${isActive ? "bg-muted font-semibold" : ""}`}
              >
                <Icon className="h-4 w-4 text-[#1d1d1d]" />
                {page.name}
              </Button>
            );
          })}
        </div>
      </div>
      <div className="flex-1 p-6 overflow-auto min-w-0 bg-[#f5f5f7]">
        {renderPageContent()}
      </div>
    </div>
  );
}

interface VacanteRow {
  nombreVacante: string;
  departamento: string;
  reclutador: string;
  numeroPosiciones: number;
  origen: string;
  sede: string;
  fechaSolicitud: string;
  antiguedad: number;
  status: string;
  fuenteReclutamiento: string;
  comentarios: string;
  marcaNumaris: string;
  etapa: string;
}

function VacantesDashboard({ dashboardName }: { dashboardName: string }) {
  type VacanteSortKey = 'nombreVacante' | 'departamento' | 'reclutador' | 'numeroPosiciones' | 'origen' | 'status' | 'antiguedad' | 'etapa' | 'sede';
  const [sortConfig, setSortConfig] = useState<{ key: VacanteSortKey; dir: 'asc' | 'desc' }>({ key: 'antiguedad', dir: 'desc' });
  const [filterStatus, setFilterStatus] = useState<string>("all");
  const [filterDepto, setFilterDepto] = useState<string>("all");
  const [filterMarca, setFilterMarca] = useState<string>("all");

  const { data: vacantes, isLoading } = useQuery<VacanteRow[]>({
    queryKey: ["/api/vacantes/data"],
  });

  const rows = vacantes || [];

  const statusValues = [...new Set(rows.map(r => r.status))].filter(Boolean).sort();
  const deptoValues = [...new Set(rows.map(r => r.departamento))].filter(Boolean).sort();
  const marcaValues = [...new Set(rows.map(r => r.marcaNumaris))].filter(Boolean).sort();

  const filtered = rows.filter(r => {
    if (filterStatus !== "all" && r.status !== filterStatus) return false;
    if (filterDepto !== "all" && r.departamento !== filterDepto) return false;
    if (filterMarca !== "all" && r.marcaNumaris !== filterMarca) return false;
    return true;
  });

  const sorted = [...filtered].sort((a, b) => {
    const av = a[sortConfig.key];
    const bv = b[sortConfig.key];
    if (av == null && bv == null) return 0;
    if (av == null) return 1;
    if (bv == null) return -1;
    if (typeof av === "number" && typeof bv === "number") return sortConfig.dir === "asc" ? av - bv : bv - av;
    return sortConfig.dir === "asc" ? String(av).localeCompare(String(bv)) : String(bv).localeCompare(String(av));
  });

  const abiertas = rows.filter(r => r.numeroPosiciones > 0 && r.status !== "Cubierto" && r.status !== "Cancelada");
  const cubiertas = rows.filter(r => r.status === "Cubierto");
  const canceladas = rows.filter(r => r.status === "Cancelada");
  const promedioAntiguedad = abiertas.length > 0
    ? Math.round(abiertas.reduce((s, r) => s + r.antiguedad, 0) / abiertas.length)
    : 0;

  const etapaCounts: Record<string, number> = {};
  rows.forEach(r => {
    if (r.etapa) etapaCounts[r.etapa] = (etapaCounts[r.etapa] || 0) + 1;
  });
  const etapas = Object.entries(etapaCounts).sort((a, b) => {
    const numA = parseInt(a[0]) || 99;
    const numB = parseInt(b[0]) || 99;
    return numA - numB;
  });

  const origenCounts: Record<string, number> = {};
  abiertas.forEach(r => {
    if (r.origen) origenCounts[r.origen] = (origenCounts[r.origen] || 0) + 1;
  });

  const statusColor = (s: string) => {
    switch (s) {
      case "Cubierto": return "bg-emerald-100 text-emerald-700";
      case "Cancelada": return "bg-red-100 text-red-700";
      case "Publicación": return "bg-blue-100 text-blue-700";
      case "Filtro de cvs": return "bg-yellow-100 text-yellow-700";
      default: return "bg-gray-100 text-gray-700";
    }
  };

  return (
    <div className="flex-1 p-6 overflow-auto min-w-0" style={{ background: '#c6d9f1' }}>
      <div className="space-y-6 max-w-[1600px] mx-auto">
        <h1
          className="text-3xl lg:text-4xl tracking-tight text-[#1f4c85]"
          style={{ fontFamily: "'Inter', sans-serif" }}
          data-testid="text-vacantes-title"
        >
          Vacantes <span className="font-bold">Numaris</span>
        </h1>

        {isLoading ? (
          <div className="grid grid-cols-4 gap-4">
            <Skeleton className="h-24 w-full" />
            <Skeleton className="h-24 w-full" />
            <Skeleton className="h-24 w-full" />
            <Skeleton className="h-24 w-full" />
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <Card data-testid="kpi-vacantes-abiertas">
                <CardContent className="p-5">
                  <p className="text-sm font-semibold text-[#1f4c85]/60 mb-1">Vacantes Abiertas</p>
                  <p className="text-3xl font-bold text-[#1f4c85]" data-testid="text-vacantes-abiertas">{abiertas.reduce((s, r) => s + r.numeroPosiciones, 0)}</p>
                  <p className="text-xs text-muted-foreground mt-1">{abiertas.length} {abiertas.length === 1 ? "posición" : "posiciones"} activas</p>
                </CardContent>
              </Card>
              <Card data-testid="kpi-vacantes-cubiertas">
                <CardContent className="p-5">
                  <p className="text-sm font-semibold text-[#1f4c85]/60 mb-1">Cubiertas</p>
                  <p className="text-3xl font-bold text-emerald-600" data-testid="text-vacantes-cubiertas">{cubiertas.length}</p>
                  <p className="text-xs text-muted-foreground mt-1">posiciones cubiertas</p>
                </CardContent>
              </Card>
              <Card data-testid="kpi-vacantes-canceladas">
                <CardContent className="p-5">
                  <p className="text-sm font-semibold text-[#1f4c85]/60 mb-1">Canceladas</p>
                  <p className="text-3xl font-bold text-red-500" data-testid="text-vacantes-canceladas">{canceladas.length}</p>
                  <p className="text-xs text-muted-foreground mt-1">posiciones canceladas</p>
                </CardContent>
              </Card>
              <Card data-testid="kpi-vacantes-antiguedad">
                <CardContent className="p-5">
                  <p className="text-sm font-semibold text-[#1f4c85]/60 mb-1">Antigüedad Promedio</p>
                  <p className="text-3xl font-bold text-[#1f4c85]" data-testid="text-vacantes-antiguedad">{promedioAntiguedad}</p>
                  <p className="text-xs text-muted-foreground mt-1">días (vacantes abiertas)</p>
                </CardContent>
              </Card>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Card data-testid="card-vacantes-etapa">
                <CardContent className="p-5">
                  <p className="text-lg font-bold text-[#1f4c85] mb-3">Por Etapa</p>
                  <div className="space-y-2">
                    {etapas.map(([etapa, count]) => (
                      <div key={etapa} className="flex items-center justify-between">
                        <span className="text-sm text-[#1f4c85]/80 truncate mr-2">{etapa}</span>
                        <span className="text-sm font-bold text-[#1f4c85] tabular-nums">{count}</span>
                      </div>
                    ))}
                    {etapas.length === 0 && <p className="text-sm text-muted-foreground">Sin datos</p>}
                  </div>
                </CardContent>
              </Card>
              <Card data-testid="card-vacantes-origen">
                <CardContent className="p-5">
                  <p className="text-lg font-bold text-[#1f4c85] mb-3">Abiertas por Origen</p>
                  <div className="space-y-2">
                    {Object.entries(origenCounts).sort((a, b) => b[1] - a[1]).map(([origen, count]) => (
                      <div key={origen} className="flex items-center justify-between">
                        <span className="text-sm text-[#1f4c85]/80 truncate mr-2">{origen}</span>
                        <span className="text-sm font-bold text-[#1f4c85] tabular-nums">{count}</span>
                      </div>
                    ))}
                    {Object.keys(origenCounts).length === 0 && <p className="text-sm text-muted-foreground">Sin datos</p>}
                  </div>
                </CardContent>
              </Card>
            </div>

            <Card data-testid="card-vacantes-filters">
              <CardContent className="p-4">
                <div className="flex flex-wrap gap-3">
                  <div className="flex flex-col gap-1">
                    <label className="text-xs font-semibold text-[#1f4c85]/60">Status</label>
                    <select
                      className="text-xs border rounded-md px-2 py-1.5 bg-white text-[#1f4c85]"
                      value={filterStatus}
                      onChange={e => setFilterStatus(e.target.value)}
                      data-testid="select-vacantes-status"
                    >
                      <option value="all">Todos</option>
                      {statusValues.map(s => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className="text-xs font-semibold text-[#1f4c85]/60">Departamento</label>
                    <select
                      className="text-xs border rounded-md px-2 py-1.5 bg-white text-[#1f4c85]"
                      value={filterDepto}
                      onChange={e => setFilterDepto(e.target.value)}
                      data-testid="select-vacantes-depto"
                    >
                      <option value="all">Todos</option>
                      {deptoValues.map(s => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className="text-xs font-semibold text-[#1f4c85]/60">Marca</label>
                    <select
                      className="text-xs border rounded-md px-2 py-1.5 bg-white text-[#1f4c85]"
                      value={filterMarca}
                      onChange={e => setFilterMarca(e.target.value)}
                      data-testid="select-vacantes-marca"
                    >
                      <option value="all">Todas</option>
                      {marcaValues.map(s => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card data-testid="table-vacantes-detail">
              <CardContent className="p-4">
                <p className="text-lg font-bold text-[#1f4c85] mb-2">Detalle de Vacantes</p>
                <div className="overflow-y-auto thin-scrollbar" style={{ height: '380px' }}>
                  <table className="w-full text-xs">
                    <thead className="sticky top-0 bg-card z-10">
                      <tr className="border-b">
                        {([
                          { key: 'nombreVacante' as VacanteSortKey, label: 'Vacante', align: 'text-left pr-3' },
                          { key: 'departamento' as VacanteSortKey, label: 'Departamento', align: 'text-left pr-3' },
                          { key: 'reclutador' as VacanteSortKey, label: 'Reclutador', align: 'text-left pr-3' },
                          { key: 'numeroPosiciones' as VacanteSortKey, label: 'Posiciones', align: 'text-center px-1.5' },
                          { key: 'origen' as VacanteSortKey, label: 'Origen', align: 'text-left pr-3' },
                          { key: 'sede' as VacanteSortKey, label: 'Sede', align: 'text-left pr-3' },
                          { key: 'status' as VacanteSortKey, label: 'Status', align: 'text-center px-1.5' },
                          { key: 'antiguedad' as VacanteSortKey, label: 'Antigüedad', align: 'text-center px-1.5' },
                          { key: 'etapa' as VacanteSortKey, label: 'Etapa', align: 'text-left pr-3' },
                        ]).map(col => (
                          <th
                            key={col.key}
                            className={`${col.align} py-1.5 font-semibold text-muted-foreground cursor-pointer select-none hover:text-foreground transition-colors`}
                            onClick={() => setSortConfig(prev => ({ key: col.key, dir: prev.key === col.key && prev.dir === 'desc' ? 'asc' : 'desc' }))}
                            data-testid={`th-vacantes-${col.key}`}
                          >
                            <span className="inline-flex items-center gap-1">
                              {col.label}
                              {sortConfig.key === col.key && (sortConfig.dir === 'desc' ? <ArrowDown className="h-3 w-3" /> : <ArrowUp className="h-3 w-3" />)}
                            </span>
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {sorted.map((row, idx) => (
                        <tr
                          key={`${row.nombreVacante}-${idx}`}
                          className="border-b last:border-0 hover:bg-[#c6d9f1]/30 transition-colors"
                          data-testid={`row-vacante-${idx}`}
                        >
                          <td className="py-1.5 pr-3 font-medium max-w-[220px] truncate">{row.nombreVacante}</td>
                          <td className="py-1.5 pr-3">{row.departamento}</td>
                          <td className="py-1.5 pr-3">{row.reclutador}</td>
                          <td className="py-1.5 px-1.5 text-center tabular-nums font-bold">{row.numeroPosiciones}</td>
                          <td className="py-1.5 pr-3">{row.origen}</td>
                          <td className="py-1.5 pr-3 truncate max-w-[160px]">{row.sede}</td>
                          <td className="py-1.5 px-1.5 text-center">
                            <span className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-semibold leading-tight ${statusColor(row.status)}`}>{row.status}</span>
                          </td>
                          <td className="py-1.5 px-1.5 text-center tabular-nums font-bold text-[#1f4c85]">{row.antiguedad} días</td>
                          <td className="py-1.5 pr-3 text-xs truncate max-w-[140px]">{row.etapa}</td>
                        </tr>
                      ))}
                      {sorted.length === 0 && (
                        <tr><td colSpan={9} className="py-4 text-center text-muted-foreground">Sin datos</td></tr>
                      )}
                    </tbody>
                    <tfoot className="sticky bottom-0 bg-card border-t-2">
                      <tr className="font-bold">
                        <td className="py-2 pr-3 text-[#1f4c85]">Total ({sorted.length})</td>
                        <td className="py-2 pr-3" colSpan={2}></td>
                        <td className="py-2 px-1.5 text-center tabular-nums">{sorted.reduce((s, r) => s + r.numeroPosiciones, 0)}</td>
                        <td className="py-2 pr-3" colSpan={5}></td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              </CardContent>
            </Card>
          </>
        )}
      </div>
    </div>
  );
}

function AltasBajasDashboard({ dashboardName }: { dashboardName: string }) {
  const now = new Date();
  const [period, setPeriod] = useState<ComprasGastosPeriod>("this_month");
  const [customStartMonth, setCustomStartMonth] = useState<number>(0);
  const [customStartYear, setCustomStartYear] = useState<number>(now.getFullYear());
  const [customEndMonth, setCustomEndMonth] = useState<number>(0);
  const [customEndYear, setCustomEndYear] = useState<number>(now.getFullYear());
  const [popoverOpen, setPopoverOpen] = useState(false);
  const [marcaSort, setMarcaSort] = useState<{ key: string; dir: 'asc' | 'desc' }>({ key: 'altas', dir: 'desc' });
  const [deptoSort, setDeptoSort] = useState<{ key: string; dir: 'asc' | 'desc' }>({ key: 'altas', dir: 'desc' });
  const [selectedMarca, setSelectedMarca] = useState<string | null>(null);
  const [selectedDepto, setSelectedDepto] = useState<string | null>(null);
  const [selectedMotivo, setSelectedMotivo] = useState<string | null>(null);

  const customRange = getMonthDateRange(customStartMonth, customStartYear, customEndMonth, customEndYear);
  const dateRange = period === "custom"
    ? customRange
    : period === "year_2026"
    ? { startDate: `${now.getFullYear()}-01-01`, endDate: `${now.getFullYear()}-12-31` }
    : getDateRange(period);

  const baseParams = new URLSearchParams();
  if (dateRange.startDate) baseParams.set("startDate", dateRange.startDate);
  if (dateRange.endDate) baseParams.set("endDate", dateRange.endDate);

  const totalsParams = new URLSearchParams(baseParams);
  if (selectedMarca) totalsParams.set("marca", selectedMarca);
  if (selectedDepto) totalsParams.set("departamento", selectedDepto);

  const { data: totals, isLoading } = useQuery<{ altas: number; bajas: number }>({
    queryKey: ["/api/altas-bajas/totals", dateRange.startDate, dateRange.endDate, selectedMarca, selectedDepto],
    queryFn: async () => {
      const res = await fetch(`/api/altas-bajas/totals?${totalsParams.toString()}`, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch");
      return res.json();
    },
  });

  const breakdownParams = new URLSearchParams(baseParams);
  if (selectedMarca) breakdownParams.set("marca", selectedMarca);
  if (selectedDepto) breakdownParams.set("departamento", selectedDepto);

  const monthlyParams = new URLSearchParams();
  monthlyParams.set("startDate", "2026-01-01");
  monthlyParams.set("endDate", "2026-12-31");
  if (selectedMarca) monthlyParams.set("marca", selectedMarca);
  if (selectedDepto) monthlyParams.set("departamento", selectedDepto);

  const { data: monthlyData, isLoading: monthlyLoading } = useQuery<{ month: string; label: string; altas: number; bajas: number }[]>({
    queryKey: ["/api/altas-bajas/monthly", "2026-01-01", "2026-12-31", selectedMarca, selectedDepto],
    queryFn: async () => {
      const res = await fetch(`/api/altas-bajas/monthly?${monthlyParams.toString()}`, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch");
      return res.json();
    },
  });

  const detailParams = new URLSearchParams(baseParams);
  if (selectedMarca) detailParams.set("marca", selectedMarca);
  if (selectedDepto) detailParams.set("departamento", selectedDepto);

  type AltaDetail = { noEmpleado: string; nombre: string; puesto: string; departamento: string; marcaNumaris: string; ubicacion: string; fechaIngreso: string; responsableTalento: string };
  const { data: altasDetail, isLoading: detailLoading } = useQuery<AltaDetail[]>({
    queryKey: ["/api/altas-bajas/detail", dateRange.startDate, dateRange.endDate, selectedMarca, selectedDepto],
    queryFn: async () => {
      const res = await fetch(`/api/altas-bajas/detail?${detailParams.toString()}`, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch");
      return res.json();
    },
  });

  const bajasDetailParams = new URLSearchParams(baseParams);
  if (selectedMarca) bajasDetailParams.set("marca", selectedMarca);
  if (selectedDepto) bajasDetailParams.set("departamento", selectedDepto);

  type BajaDetail = { noEmpleado: string; nombre: string; puesto: string; departamento: string; marcaNumaris: string; fechaBaja: string; motivoBaja: string; antiguedadMeses: number };
  const { data: bajasDetail, isLoading: bajasDetailLoading } = useQuery<BajaDetail[]>({
    queryKey: ["/api/altas-bajas/bajas-detail", dateRange.startDate, dateRange.endDate, selectedMarca, selectedDepto],
    queryFn: async () => {
      const res = await fetch(`/api/altas-bajas/bajas-detail?${bajasDetailParams.toString()}`, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch");
      return res.json();
    },
  });

  type MotivoRow = { motivo: string; count: number; percentage: number };
  const { data: motivoData, isLoading: motivoLoading } = useQuery<MotivoRow[]>({
    queryKey: ["/api/altas-bajas/by-motivo", dateRange.startDate, dateRange.endDate, selectedMarca, selectedDepto],
    queryFn: async () => {
      const res = await fetch(`/api/altas-bajas/by-motivo?${bajasDetailParams.toString()}`, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch");
      return res.json();
    },
  });

  type AntiguedadData = { categories: { category: string; count: number }[]; avgMonths: number; totalBajas: number };
  const { data: antiguedadData, isLoading: antiguedadLoading } = useQuery<AntiguedadData>({
    queryKey: ["/api/altas-bajas/by-antiguedad", dateRange.startDate, dateRange.endDate, selectedMarca, selectedDepto],
    queryFn: async () => {
      const res = await fetch(`/api/altas-bajas/by-antiguedad?${bajasDetailParams.toString()}`, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch");
      return res.json();
    },
  });

  type CostoSectorData = {
    bySector: { sector: string; count: number; costoTotal: number; costoPromedio: number }[];
    grandTotal: number;
    grandAvg: number;
    grandCount: number;
  };
  const costoSectorParams = new URLSearchParams();
  if (dateRange.startDate) costoSectorParams.set("startDate", dateRange.startDate);
  if (dateRange.endDate) costoSectorParams.set("endDate", dateRange.endDate);
  if (selectedDepto) costoSectorParams.set("departamento", selectedDepto);
  const { data: costoData, isLoading: costoLoading } = useQuery<CostoSectorData>({
    queryKey: ["/api/altas-bajas/costo-por-sector", dateRange.startDate, dateRange.endDate, selectedDepto],
    queryFn: async () => {
      const res = await fetch(`/api/altas-bajas/costo-por-sector?${costoSectorParams.toString()}`, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch");
      return res.json();
    },
  });

  type CostoMensualRow = { month: string; label: string; costo: number };
  const costoMensualParams = new URLSearchParams();
  if (selectedMarca) costoMensualParams.set("marca", selectedMarca);
  if (selectedDepto) costoMensualParams.set("departamento", selectedDepto);
  const { data: costoMensualData, isLoading: costoMensualLoading } = useQuery<CostoMensualRow[]>({
    queryKey: ["/api/altas-bajas/costo-mensual", selectedMarca, selectedDepto],
    queryFn: async () => {
      const res = await fetch(`/api/altas-bajas/costo-mensual?${costoMensualParams.toString()}`, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch");
      return res.json();
    },
  });

  const formatMXN = (value: number) => new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN', minimumFractionDigits: 0, maximumFractionDigits: 0 }).format(value);
  const formatMXNShort = (value: number) => {
    if (value >= 1000000) return `$${(value / 1000000).toFixed(1)}M`;
    if (value >= 1000) return `$${(value / 1000).toFixed(0)}k`;
    return `$${value.toFixed(0)}`;
  };

  const { data: breakdown, isLoading: breakdownLoading } = useQuery<{
    byMarca: { marca: string; altas: number; bajas: number; neto: number }[];
    byDepartamento: { departamento: string; altas: number; bajas: number; neto: number }[];
  }>({
    queryKey: ["/api/altas-bajas/breakdown", dateRange.startDate, dateRange.endDate, selectedMarca, selectedDepto],
    queryFn: async () => {
      const res = await fetch(`/api/altas-bajas/breakdown?${breakdownParams.toString()}`, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch");
      return res.json();
    },
  });

  const toggleSort = (current: { key: string; dir: 'asc' | 'desc' }, col: string, setter: (v: { key: string; dir: 'asc' | 'desc' }) => void) => {
    if (current.key === col) setter({ key: col, dir: current.dir === 'asc' ? 'desc' : 'asc' });
    else setter({ key: col, dir: col === 'altas' || col === 'bajas' || col === 'neto' ? 'desc' : 'asc' });
  };

  const sortRows = <T extends Record<string, any>>(rows: T[], sort: { key: string; dir: 'asc' | 'desc' }): T[] => {
    return [...rows].sort((a, b) => {
      const av = a[sort.key]; const bv = b[sort.key];
      if (typeof av === 'number' && typeof bv === 'number') return sort.dir === 'asc' ? av - bv : bv - av;
      return sort.dir === 'asc' ? String(av).localeCompare(String(bv)) : String(bv).localeCompare(String(av));
    });
  };

  const sortedMarca = breakdown ? sortRows(breakdown.byMarca, marcaSort) : [];
  const sortedDepto = breakdown ? sortRows(breakdown.byDepartamento, deptoSort) : [];

  const SortIcon = ({ sortState, col }: { sortState: { key: string; dir: 'asc' | 'desc' }; col: string }) => {
    if (sortState.key !== col) return <ChevronsUpDown className="h-3 w-3 ml-1 opacity-40" />;
    return sortState.dir === 'asc' ? <ChevronDown className="h-3 w-3 ml-1 rotate-180" /> : <ChevronDown className="h-3 w-3 ml-1" />;
  };

  return (
    <div className="flex-1 p-6 overflow-auto min-w-0" style={{ background: 'linear-gradient(90deg, #f3f6fc, #f0f4fb, #ecf1fb, #e9effa, #e5edf9)' }}>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h1
            className="text-3xl lg:text-4xl tracking-tight text-[#245fa5]"
            style={{ fontFamily: "'Inter', sans-serif" }}
            data-testid="text-ab-title"
          >
            Altas y Bajas <span className="font-bold">Numaris</span>
          </h1>

          <div className="flex items-center gap-2">
            {getComprasGastosPeriodOptions().filter(opt => opt.id !== "last_month" && opt.id !== "year_2026").map((opt) => (
              <Button
                key={opt.id}
                variant="ghost"
                size="sm"
                onClick={() => setPeriod(opt.id)}
                className={period === opt.id ? "bg-[#245fa5] text-white !border-[#245fa5] hover:bg-[#245fa5]/90 hover:text-white" : "text-[#245fa5] !border-[#245fa5]/30 hover:bg-[#245fa5]/10 hover:text-[#245fa5]"}
                data-testid={`period-ab-${opt.id}`}
              >
                {opt.label}
              </Button>
            ))}

            <MonthGridSelector
              popoverOpen={popoverOpen}
              setPopoverOpen={setPopoverOpen}
              customStartMonth={customStartMonth}
              customStartYear={customStartYear}
              customEndMonth={customEndMonth}
              customEndYear={customEndYear}
              setCustomStartMonth={setCustomStartMonth}
              setCustomStartYear={setCustomStartYear}
              setCustomEndMonth={setCustomEndMonth}
              setCustomEndYear={setCustomEndYear}
              period={period}
              setPeriod={setPeriod}
              activeClassName="bg-[#245fa5] text-white !border-[#245fa5] hover:bg-[#245fa5]/90 hover:text-white"
              inactiveClassName="text-[#245fa5] !border-[#245fa5]/30 hover:bg-[#245fa5]/10 hover:text-[#245fa5]"
              testIdPrefix="ab-"
              accentColor="#245fa5"
            />
          </div>
        </div>

        <div className="flex items-center gap-8 bg-white/80 rounded-xl px-6 py-4 shadow-sm" data-testid="stat-bar-altas-bajas">
          {isLoading ? (
            <div className="flex items-center gap-8 w-full">
              <Skeleton className="h-8 w-24" />
              <Skeleton className="h-8 w-24" />
              <Skeleton className="h-8 w-24" />
            </div>
          ) : (
            <>
              <div className="flex items-center gap-2.5">
                <UserPlus className="h-4.5 w-4.5" style={{ color: '#245fa5' }} />
                <span className="text-sm text-muted-foreground">Altas</span>
                <span className="text-2xl font-bold" style={{ color: '#245fa5' }} data-testid="text-altas-value">{totals?.altas ?? 0}</span>
              </div>
              <div className="w-px h-8 bg-gray-200" />
              <div className="flex items-center gap-2.5">
                <ArrowDown className="h-4.5 w-4.5" style={{ color: '#c0392b' }} />
                <span className="text-sm text-muted-foreground">Bajas</span>
                <span className="text-2xl font-bold" style={{ color: '#c0392b' }} data-testid="text-bajas-value">{totals?.bajas ?? 0}</span>
              </div>
              <div className="w-px h-8 bg-gray-200" />
              <div className="flex items-center gap-2.5">
                <span className="text-sm text-muted-foreground">Variación</span>
                <span className="text-2xl font-bold" style={{ color: (totals?.altas ?? 0) - (totals?.bajas ?? 0) >= 0 ? '#27ae60' : '#c0392b' }} data-testid="text-neto-value">
                  {((totals?.altas ?? 0) - (totals?.bajas ?? 0)) > 0 ? '+' : ''}{(totals?.altas ?? 0) - (totals?.bajas ?? 0)}
                </span>
              </div>
            </>
          )}
        </div>

        <div className="grid grid-cols-2 gap-6">
          <Card className="border-0 shadow-sm" data-testid="card-by-marca">
            <CardContent className="p-4">
              {breakdownLoading ? (
                <div className="space-y-2">{[1,2,3].map(i => <Skeleton key={i} className="h-8 w-full" />)}</div>
              ) : (
                <div className="overflow-auto thin-scrollbar" style={{ height: 300 }}>
                  <table className="w-full text-sm" data-testid="table-by-marca">
                    <thead>
                      <tr className="border-b text-left">
                        <th className="py-2 pr-2 font-medium text-muted-foreground cursor-pointer select-none" onClick={() => toggleSort(marcaSort, 'marca', setMarcaSort)}>
                          <span className="inline-flex items-center">Sector Numaris<SortIcon sortState={marcaSort} col="marca" /></span>
                        </th>
                        <th className="py-2 px-2 font-medium text-muted-foreground cursor-pointer select-none text-center" onClick={() => toggleSort(marcaSort, 'altas', setMarcaSort)}>
                          <span className="inline-flex items-center justify-center">Altas<SortIcon sortState={marcaSort} col="altas" /></span>
                        </th>
                        <th className="py-2 px-2 font-medium text-muted-foreground cursor-pointer select-none text-center" onClick={() => toggleSort(marcaSort, 'bajas', setMarcaSort)}>
                          <span className="inline-flex items-center justify-center">Bajas<SortIcon sortState={marcaSort} col="bajas" /></span>
                        </th>
                        <th className="py-2 pl-2 font-medium text-muted-foreground cursor-pointer select-none text-center" onClick={() => toggleSort(marcaSort, 'neto', setMarcaSort)}>
                          <span className="inline-flex items-center justify-center">Variación<SortIcon sortState={marcaSort} col="neto" /></span>
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {sortedMarca.map((row, i) => (
                        <tr
                          key={row.marca}
                          className={`cursor-pointer transition-colors ${selectedMarca === row.marca ? "bg-[#245fa5]/10" : i % 2 === 0 ? "bg-white/50 hover:bg-[#245fa5]/5" : "hover:bg-[#245fa5]/5"}`}
                          onClick={() => setSelectedMarca(selectedMarca === row.marca ? null : row.marca)}
                          data-testid={`row-marca-${row.marca}`}
                        >
                          <td className="py-2 pr-2 font-medium">
                            <span className="inline-flex items-center gap-2">
                              {MARCA_ICONS[row.marca] && <img src={MARCA_ICONS[row.marca]} alt="" className="h-5 w-5 object-contain" />}
                              {row.marca}
                            </span>
                          </td>
                          <td className="py-2 px-2 text-center" style={{ color: '#245fa5' }}>{row.altas}</td>
                          <td className="py-2 px-2 text-center" style={{ color: '#c0392b' }}>{row.bajas}</td>
                          <td className="py-2 pl-2 text-center font-semibold" style={{ color: row.neto > 0 ? '#27ae60' : row.neto < 0 ? '#c0392b' : '#727272' }}>
                            {row.neto > 0 ? `+${row.neto}` : row.neto}
                          </td>
                        </tr>
                      ))}
                      {sortedMarca.length === 0 && (
                        <tr><td colSpan={4} className="py-4 text-center text-muted-foreground">Sin datos</td></tr>
                      )}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="border-0 shadow-sm" data-testid="card-by-departamento">
            <CardContent className="p-4">
              {breakdownLoading ? (
                <div className="space-y-2">{[1,2,3].map(i => <Skeleton key={i} className="h-8 w-full" />)}</div>
              ) : (
                <div className="overflow-auto thin-scrollbar" style={{ height: 300 }}>
                  <table className="w-full text-sm" data-testid="table-by-departamento">
                    <thead>
                      <tr className="border-b text-left">
                        <th className="py-2 pr-2 font-medium text-muted-foreground cursor-pointer select-none" onClick={() => toggleSort(deptoSort, 'departamento', setDeptoSort)}>
                          <span className="inline-flex items-center">Departamento<SortIcon sortState={deptoSort} col="departamento" /></span>
                        </th>
                        <th className="py-2 px-2 font-medium text-muted-foreground cursor-pointer select-none text-center" onClick={() => toggleSort(deptoSort, 'altas', setDeptoSort)}>
                          <span className="inline-flex items-center justify-center">Altas<SortIcon sortState={deptoSort} col="altas" /></span>
                        </th>
                        <th className="py-2 px-2 font-medium text-muted-foreground cursor-pointer select-none text-center" onClick={() => toggleSort(deptoSort, 'bajas', setDeptoSort)}>
                          <span className="inline-flex items-center justify-center">Bajas<SortIcon sortState={deptoSort} col="bajas" /></span>
                        </th>
                        <th className="py-2 pl-2 font-medium text-muted-foreground cursor-pointer select-none text-center" onClick={() => toggleSort(deptoSort, 'neto', setDeptoSort)}>
                          <span className="inline-flex items-center justify-center">Variación<SortIcon sortState={deptoSort} col="neto" /></span>
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {sortedDepto.map((row, i) => (
                        <tr
                          key={row.departamento}
                          className={`cursor-pointer transition-colors ${selectedDepto === row.departamento ? "bg-[#245fa5]/10" : i % 2 === 0 ? "bg-white/50 hover:bg-[#245fa5]/5" : "hover:bg-[#245fa5]/5"}`}
                          onClick={() => setSelectedDepto(selectedDepto === row.departamento ? null : row.departamento)}
                          data-testid={`row-depto-${row.departamento}`}
                        >
                          <td className="py-2 pr-2 font-medium">{row.departamento}</td>
                          <td className="py-2 px-2 text-center" style={{ color: '#245fa5' }}>{row.altas}</td>
                          <td className="py-2 px-2 text-center" style={{ color: '#c0392b' }}>{row.bajas}</td>
                          <td className="py-2 pl-2 text-center font-semibold" style={{ color: row.neto > 0 ? '#27ae60' : row.neto < 0 ? '#c0392b' : '#727272' }}>
                            {row.neto > 0 ? `+${row.neto}` : row.neto}
                          </td>
                        </tr>
                      ))}
                      {sortedDepto.length === 0 && (
                        <tr><td colSpan={4} className="py-4 text-center text-muted-foreground">Sin datos</td></tr>
                      )}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        <Card className="border-0 shadow-sm" data-testid="card-monthly-chart">
          <CardContent className="p-6">
            <h3 className="text-sm font-semibold text-[#00244f] mb-4">Altas y Bajas por Mes</h3>
            {monthlyLoading ? (
              <Skeleton className="h-[200px] w-full" />
            ) : monthlyData && monthlyData.length > 0 ? (
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={monthlyData} margin={{ top: 20, right: 20, left: 0, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" vertical={false} />
                  <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#727272' }} axisLine={{ stroke: '#e5e7eb' }} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: '#727272' }} axisLine={false} tickLine={false} allowDecimals={false} />
                  <Tooltip
                    contentStyle={{ borderRadius: 8, border: '1px solid #e5e7eb', boxShadow: '0 2px 8px rgba(0,0,0,0.08)' }}
                    formatter={(value: number, name: string) => [value, name === 'altas' ? 'Altas' : 'Bajas']}
                    labelStyle={{ fontWeight: 600, color: '#00244f' }}
                  />
                  <Bar dataKey="altas" name="altas" fill="#245fa5" radius={[4, 4, 0, 0]} barSize={24}>
                    <LabelList dataKey="altas" position="top" style={{ fontSize: 10, fill: '#245fa5', fontWeight: 600 }} formatter={(v: number) => v > 0 ? v : ''} />
                  </Bar>
                  <Bar dataKey="bajas" name="bajas" fill="#c0392b" radius={[4, 4, 0, 0]} barSize={24}>
                    <LabelList dataKey="bajas" position="top" style={{ fontSize: 10, fill: '#c0392b', fontWeight: 600 }} formatter={(v: number) => v > 0 ? v : ''} />
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-[200px] flex items-center justify-center text-sm text-muted-foreground">Sin datos</div>
            )}
          </CardContent>
        </Card>

        <Card className="border-0 shadow-sm" data-testid="card-altas-detail">
          <CardContent className="px-5 py-4">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-semibold text-[#00244f]">Detalle de Altas</h3>
              {altasDetail && <span className="text-xs text-muted-foreground">{altasDetail.length} registro{altasDetail.length !== 1 ? 's' : ''}</span>}
            </div>
            {detailLoading ? (
              <div className="space-y-1.5">{[1,2,3,4,5].map(i => <Skeleton key={i} className="h-6 w-full" />)}</div>
            ) : altasDetail && altasDetail.length > 0 ? (
              <div className="overflow-auto thin-scrollbar" style={{ height: 350 }}>
                <table className="w-full text-xs" data-testid="table-altas-detail">
                  <thead className="sticky top-0 bg-white z-10">
                    <tr className="border-b">
                      <th className="py-1.5 pr-2 font-medium text-muted-foreground whitespace-nowrap text-left">Fecha</th>
                      <th className="py-1.5 px-2 font-medium text-muted-foreground text-left">Nombre</th>
                      <th className="py-1.5 px-2 font-medium text-muted-foreground text-left">Puesto</th>
                      <th className="py-1.5 px-2 font-medium text-muted-foreground text-left">Departamento</th>
                      <th className="py-1.5 px-2 font-medium text-muted-foreground whitespace-nowrap text-left">Sector Numaris</th>
                      <th className="py-1.5 px-2 font-medium text-muted-foreground text-left">Ubicación</th>
                      <th className="py-1.5 pl-2 font-medium text-muted-foreground whitespace-nowrap text-left">Responsable Talento</th>
                    </tr>
                  </thead>
                  <tbody>
                    {altasDetail.map((row, i) => (
                      <tr key={`${row.nombre}-${i}`} className={i % 2 === 0 ? "bg-white/50" : ""} data-testid={`row-alta-${i}`}>
                        <td className="py-1 pr-2 whitespace-nowrap">{row.fechaIngreso}</td>
                        <td className="py-1 px-2 font-medium">{row.nombre}</td>
                        <td className="py-1 px-2 text-muted-foreground">{row.puesto}</td>
                        <td className="py-1 px-2">{row.departamento}</td>
                        <td className="py-1 px-2 whitespace-nowrap">{row.marcaNumaris}</td>
                        <td className="py-1 px-2">{row.ubicacion}</td>
                        <td className="py-1 pl-2">{row.responsableTalento}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="py-6 text-center text-xs text-muted-foreground">Sin altas para el periodo seleccionado</div>
            )}
          </CardContent>
        </Card>

        <Card className="border-0 shadow-sm" style={{ height: 310 }} data-testid="card-antiguedad">
          <CardContent className="p-6 h-full">
            <h3 className="text-sm font-semibold text-[#00244f] mb-4">Análisis por Antigüedad de Bajas</h3>
            {antiguedadLoading ? (
              <div className="space-y-2">{[1,2,3].map(i => <Skeleton key={i} className="h-8 w-full" />)}</div>
            ) : antiguedadData && antiguedadData.categories.length > 0 ? (
              <div className="flex items-start" style={{ height: 'calc(310px - 76px)' }}>
                <div style={{ width: '65%', height: '100%' }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={antiguedadData.categories} layout="vertical" margin={{ left: 10, right: 30, top: 5, bottom: 5 }}>
                      <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                      <XAxis type="number" tick={{ fontSize: 11 }} allowDecimals={false} />
                      <YAxis type="category" dataKey="category" tick={{ fontSize: 11 }} width={90} />
                      <Tooltip formatter={(value: number) => [value, "Bajas"]} />
                      <Bar dataKey="count" fill="#727272" radius={[0, 4, 4, 0]} barSize={24}>
                        <LabelList dataKey="count" position="right" style={{ fontSize: 11, fontWeight: 600, fill: '#727272' }} />
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
                <div className="flex items-start justify-center gap-8 flex-1 pt-1">
                  <div className="flex flex-col items-center gap-2">
                    <span className="text-xs text-muted-foreground">Total Bajas</span>
                    <span className="text-3xl font-bold" style={{ color: '#c0392b' }}>{antiguedadData.totalBajas}</span>
                    <span className="text-xs text-muted-foreground">en el periodo</span>
                  </div>
                  <div className="w-px h-16 bg-gray-200" />
                  <div className="flex flex-col items-center gap-2">
                    <span className="text-xs text-muted-foreground">Antigüedad Promedio</span>
                    <span className="text-3xl font-bold text-[#727272]">{antiguedadData.avgMonths}</span>
                    <span className="text-xs text-muted-foreground">meses</span>
                  </div>
                </div>
              </div>
            ) : (
              <div className="py-6 text-center text-xs text-muted-foreground">Sin datos de antigüedad</div>
            )}
          </CardContent>
        </Card>

        <Card className="border-0 shadow-sm" style={{ height: 310 }} data-testid="card-costo-sector">
          <CardContent className="p-6 h-full">
            <h3 className="text-sm font-semibold text-[#00244f] mb-4">Costo de Bajas por Sector Numaris</h3>
            {costoLoading ? (
              <div className="space-y-2">{[1,2,3].map(i => <Skeleton key={i} className="h-8 w-full" />)}</div>
            ) : costoData && costoData.bySector.length > 0 ? (
              <div className="flex items-start">
                <div style={{ width: '65%' }}>
                  <table className="w-full text-sm" data-testid="table-costo-sector">
                    <thead>
                      <tr className="border-b text-left">
                        <th className="py-2 pr-2 font-medium text-muted-foreground">Sector Numaris</th>
                        <th className="py-2 px-2 font-medium text-muted-foreground text-center">Bajas</th>
                        <th className="py-2 px-2 font-medium text-muted-foreground text-right">Costo Total</th>
                        <th className="py-2 pl-2 font-medium text-muted-foreground text-right">Costo Promedio</th>
                      </tr>
                    </thead>
                    <tbody>
                      {costoData.bySector.map((row, i) => (
                        <tr
                          key={row.sector}
                          className={`cursor-pointer transition-colors hover:bg-blue-50/80 ${selectedMarca === row.sector ? "bg-blue-100/60" : i % 2 === 0 ? "bg-white/50" : ""}`}
                          onClick={() => setSelectedMarca(selectedMarca === row.sector ? null : row.sector)}
                          data-testid={`row-costo-${row.sector}`}
                        >
                          <td className="py-2 pr-2 font-medium">
                            <span className="inline-flex items-center gap-2">
                              {MARCA_ICONS[row.sector] && <img src={MARCA_ICONS[row.sector]} alt="" className="h-5 w-5 object-contain" />}
                              {row.sector}
                            </span>
                          </td>
                          <td className="py-2 px-2 text-center" style={{ color: '#c0392b' }}>{row.count}</td>
                          <td className="py-2 px-2 text-right font-medium">{formatMXN(row.costoTotal)}</td>
                          <td className="py-2 pl-2 text-right text-muted-foreground">{formatMXN(row.costoPromedio)}</td>
                        </tr>
                      ))}
                      <tr className="border-t font-semibold">
                        <td className="py-2 pr-2">Total</td>
                        <td className="py-2 px-2 text-center" style={{ color: '#c0392b' }}>{costoData.grandCount}</td>
                        <td className="py-2 px-2 text-right">{formatMXN(costoData.grandTotal)}</td>
                        <td className="py-2 pl-2 text-right text-muted-foreground">{formatMXN(costoData.grandAvg)}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
                <div className="flex items-start justify-center gap-8 flex-1 pt-1">
                  {(() => {
                    const sectorMatch = selectedMarca ? costoData.bySector.find(s => s.sector === selectedMarca) : null;
                    const displayTotal = sectorMatch ? sectorMatch.costoTotal : costoData.grandTotal;
                    const displayAvg = sectorMatch ? sectorMatch.costoPromedio : costoData.grandAvg;
                    return (
                      <>
                        <div className="flex flex-col items-center gap-2">
                          <span className="text-xs text-muted-foreground">Costo Total</span>
                          <span className="text-2xl font-bold" style={{ color: '#c0392b' }}>{formatMXN(displayTotal)}</span>
                          <span className="text-xs text-muted-foreground">en el periodo</span>
                        </div>
                        <div className="w-px h-16 bg-gray-200" />
                        <div className="flex flex-col items-center gap-2">
                          <span className="text-xs text-muted-foreground">Costo Promedio</span>
                          <span className="text-2xl font-bold text-[#727272]">{formatMXN(displayAvg)}</span>
                          <span className="text-xs text-muted-foreground">por baja</span>
                        </div>
                      </>
                    );
                  })()}
                </div>
              </div>
            ) : (
              <div className="py-6 text-center text-xs text-muted-foreground">Sin datos de costo</div>
            )}
          </CardContent>
        </Card>

        <Card className="border-0 shadow-sm" data-testid="card-costo-mensual">
          <CardContent className="p-6">
            <h3 className="text-sm font-semibold text-[#00244f] mb-4">Costo de Bajas por Mes</h3>
            {costoMensualLoading ? (
              <Skeleton className="h-[200px] w-full" />
            ) : costoMensualData && costoMensualData.length > 0 ? (
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={costoMensualData} margin={{ left: 10, right: 10, top: 20, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="label" tick={{ fontSize: 11 }} tickFormatter={(v: string) => v.split(' ')[0]} />
                  <YAxis tick={{ fontSize: 10 }} tickFormatter={(v: number) => formatMXNShort(v)} width={50} />
                  <Tooltip formatter={(value: number) => [formatMXN(value), "Costo"]} />
                  <Bar dataKey="costo" fill="#727272" radius={[4, 4, 0, 0]} barSize={28}>
                    <LabelList dataKey="costo" position="top" style={{ fontSize: 10, fontWeight: 600, fill: '#727272' }} formatter={(v: number) => v > 0 ? formatMXNShort(v) : ''} />
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="py-6 text-center text-xs text-muted-foreground">Sin datos de costo mensual</div>
            )}
          </CardContent>
        </Card>

        <div className="flex items-center gap-6 bg-white/80 rounded-xl px-6 py-3 shadow-sm flex-wrap" data-testid="stat-bar-motivo">
          <span className="text-sm font-semibold text-[#00244f] mr-1">Motivo de Baja</span>
          {motivoLoading ? (
            <Skeleton className="h-5 w-48" />
          ) : motivoData && motivoData.length > 0 ? (
            <>
              {motivoData.map((row, i) => (
                <div
                  key={row.motivo}
                  className={`flex items-center gap-1.5 cursor-pointer rounded-md px-2 py-1 transition-colors ${selectedMotivo === row.motivo ? 'bg-[#c0392b]/10' : 'hover:bg-[#c0392b]/5'}`}
                  onClick={() => setSelectedMotivo(selectedMotivo === row.motivo ? null : row.motivo)}
                  data-testid={`stat-motivo-${row.motivo}`}
                >
                  {i > 0 && <div className="w-px h-5 bg-gray-200 mr-1.5" />}
                  <span className="text-sm text-muted-foreground">{row.motivo}</span>
                  <span className="text-sm font-bold" style={{ color: '#c0392b' }}>{row.count}</span>
                  <span className="text-xs text-muted-foreground">({row.percentage}%)</span>
                </div>
              ))}
            </>
          ) : (
            <span className="text-xs text-muted-foreground">Sin datos</span>
          )}
        </div>

        <Card className="border-0 shadow-sm" data-testid="card-bajas-detail">
          <CardContent className="px-5 py-4">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-semibold text-[#00244f]">Detalle de Bajas</h3>
              {bajasDetail && (
                <span className="text-xs text-muted-foreground">
                  {selectedMotivo
                    ? `${bajasDetail.filter(r => r.motivoBaja === selectedMotivo).length} de ${bajasDetail.length} registros`
                    : `${bajasDetail.length} registro${bajasDetail.length !== 1 ? 's' : ''}`
                  }
                </span>
              )}
            </div>
            {bajasDetailLoading ? (
              <div className="space-y-1.5">{[1,2,3,4,5].map(i => <Skeleton key={i} className="h-6 w-full" />)}</div>
            ) : bajasDetail && bajasDetail.length > 0 ? (
              <div className="overflow-auto thin-scrollbar" style={{ height: 350 }}>
                <table className="w-full text-xs" data-testid="table-bajas-detail">
                  <thead className="sticky top-0 bg-white z-10">
                    <tr className="border-b">
                      <th className="py-1.5 pr-2 font-medium text-muted-foreground whitespace-nowrap text-left">Fecha</th>
                      <th className="py-1.5 px-2 font-medium text-muted-foreground text-left">Nombre</th>
                      <th className="py-1.5 px-2 font-medium text-muted-foreground text-left">Puesto</th>
                      <th className="py-1.5 px-2 font-medium text-muted-foreground text-left">Departamento</th>
                      <th className="py-1.5 px-2 font-medium text-muted-foreground whitespace-nowrap text-left">Sector Numaris</th>
                      <th className="py-1.5 px-2 font-medium text-muted-foreground text-left">Motivo</th>
                      <th className="py-1.5 pl-2 font-medium text-muted-foreground whitespace-nowrap text-left">Antig. (meses)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(selectedMotivo ? bajasDetail.filter(r => r.motivoBaja === selectedMotivo) : bajasDetail).map((row, i) => (
                      <tr key={`${row.nombre}-${i}`} className={i % 2 === 0 ? "bg-white/50" : ""} data-testid={`row-baja-${i}`}>
                        <td className="py-1 pr-2 whitespace-nowrap">{row.fechaBaja}</td>
                        <td className="py-1 px-2 font-medium">{row.nombre}</td>
                        <td className="py-1 px-2 text-muted-foreground">{row.puesto}</td>
                        <td className="py-1 px-2">{row.departamento}</td>
                        <td className="py-1 px-2 whitespace-nowrap">{row.marcaNumaris}</td>
                        <td className="py-1 px-2">{row.motivoBaja}</td>
                        <td className="py-1 pl-2">{row.antiguedadMeses}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="py-6 text-center text-xs text-muted-foreground">Sin bajas para el periodo seleccionado</div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const [, params] = useRoute("/:moduleId/:dashboardId");
  const moduleId = params?.moduleId || "";
  const dashboardId = params?.dashboardId || "";
  const trackedRef = useRef<string>("");

  const { data: dashboard, isLoading } = useQuery<Dashboard>({
    queryKey: [`/api/dashboards/${dashboardId}`],
    enabled: !!dashboardId,
  });

  useEffect(() => {
    if (dashboardId && dashboardId !== trackedRef.current) {
      trackedRef.current = dashboardId;
      fetch("/api/activity/dashboard-view", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ dashboardId, moduleId }),
      }).catch(() => {});
    }
  }, [dashboardId, moduleId]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex flex-col">
        <header className="sticky top-0 z-50 border-b bg-white dark:bg-card">
          <div className="w-full px-6 lg:px-8">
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

  if (dashboard.embedUrl) {
    return (
      <div className="h-screen flex flex-col bg-[#f5f5f7] dark:bg-background overflow-hidden">
        <AppHeader showBackButton backHref={`/${moduleId}`} />
        <main className="flex-1 min-h-0">
          <iframe
            src={dashboard.embedUrl}
            className="w-full h-full border-0"
            title={dashboard.name}
            allow="fullscreen"
            data-testid="iframe-embed-dashboard"
          />
        </main>
      </div>
    );
  }

  const isRevenueSetup = dashboardId === "ventas-setup";
  const isComprasGastos = dashboardId === "compras-gastos";
  const isAltasBajas = dashboardId === "altas-bajas";
  const isVacantes = dashboardId === "vacantes";

  if (isVacantes) {
    return (
      <div className="h-screen flex flex-col overflow-hidden" style={{ background: '#c6d9f1' }}>
        <AppHeader showBackButton backHref={`/${moduleId}`} />

        <main className="flex-1 flex min-h-0 overflow-hidden">
          <VacantesDashboard dashboardName={dashboard.name} />
        </main>

        <footer className="shrink-0 border-t border-[#1f4c85]/20 bg-[#c6d9f1]">
          <div className="px-6 lg:px-8 py-3">
            <p className="text-xs text-[#1f4c85]/50 text-center" data-testid="text-footer">
              © 2026 Numaris. Todos los derechos reservados.
            </p>
          </div>
        </footer>
      </div>
    );
  }

  if (isRevenueSetup) {
    return (
      <div className="h-screen flex flex-col bg-[#f5f5f7] dark:bg-background overflow-hidden">
        <AppHeader showBackButton backHref={`/${moduleId}`} />

        <main className="flex-1 flex min-h-0 overflow-hidden">
          <RevenueSetupDashboard dashboardName={dashboard.name} />
        </main>

        <footer className="shrink-0 border-t bg-white dark:bg-card">
          <div className="px-6 lg:px-8 py-3">
            <p className="text-xs text-muted-foreground text-center" data-testid="text-footer">
              © 2026 Numaris. Todos los derechos reservados.
            </p>
          </div>
        </footer>
      </div>
    );
  }

  if (isComprasGastos) {
    return (
      <div className="h-screen flex flex-col bg-[#f5f5f7] dark:bg-background overflow-hidden">
        <AppHeader showBackButton backHref={`/${moduleId}`} />

        <main className="flex-1 flex min-h-0 overflow-hidden">
          <ComprasGastosDashboard dashboardName={dashboard.name} />
        </main>

        <footer className="shrink-0 border-t bg-white dark:bg-card">
          <div className="px-6 lg:px-8 py-3">
            <p className="text-xs text-muted-foreground text-center" data-testid="text-footer">
              © 2026 Numaris. Todos los derechos reservados.
            </p>
          </div>
        </footer>
      </div>
    );
  }

  if (isAltasBajas) {
    return (
      <div className="h-screen flex flex-col overflow-hidden" style={{ background: 'linear-gradient(90deg, #f3f6fc, #f0f4fb, #ecf1fb, #e9effa, #e5edf9)' }}>
        <AppHeader showBackButton backHref={`/${moduleId}`} />

        <main className="flex-1 flex min-h-0 overflow-hidden">
          <AltasBajasDashboard dashboardName={dashboard.name} />
        </main>

        <footer className="shrink-0 border-t bg-white/50">
          <div className="px-6 lg:px-8 py-3">
            <p className="text-xs text-[#245fa5]/50 text-center" data-testid="text-footer">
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
        <div className="w-full px-6 lg:px-8 py-8 lg:py-12">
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
        <div className="w-full px-6 lg:px-8 py-3">
          <p className="text-xs text-muted-foreground text-center" data-testid="text-footer">
            © 2026 Numaris. Todos los derechos reservados.
          </p>
        </div>
      </footer>
    </div>
  );
}
