# BI Dashboard - Business Intelligence

## Overview

This is a Business Intelligence (BI) dashboard application designed for corporate management. The system provides a modular interface for managing different business areas including Sales (Ventas), Operations (Operaciones), Purchasing (Compras), Collections (Cobranza), Warehouse (Almacén), Finance (Finanzas), CMI, Marketing, Human Capital (Capital Humano), IT (Sistemas), and BI. The application follows a full-stack TypeScript architecture with a React frontend and Express backend.

## User Preferences

- Preferred communication style: Simple, everyday language (Spanish)
- Design: Corporate, clean, professional, Stripe-inspired typography with Inter font
- Brand colors: #f3f6fc background, #3274BA primary, #013668 secondary

## Recent Changes

### Authentication & Permissions System (January 2026)
- Implemented Replit Auth integration for user login (Google, GitHub, email/password)
- Created PostgreSQL database tables for users, sessions, user_roles, and module_permissions
- Built role-based access control: admins see all modules, users see only permitted modules
- Added admin panel for managing user permissions
- First user can self-promote to admin role
- Database-level single-admin constraint using partial unique index (atomic race condition protection)
- Fail-fast startup validation for database constraints
- **Add user by email feature**: Admins can pre-create users with permissions before they log in
  - Creates "pending" user with id prefix `pending-`
  - When user logs in with matching email, permissions are automatically transferred
  - Uses atomic transactions for data integrity
  - Email uniqueness enforced via database index on LOWER(email)
  - Handles edge cases: multiple pending users, module deduplication
- **Hierarchical dashboard permissions** (January 2026):
  - Each module can have multiple dashboards (e.g., Ventas has "Estadística de Ventas" and "Revenue")
  - Dashboard permissions are separate from module permissions
  - Users need module access to see it in home, then dashboard access within module
  - Admin panel shows collapsible modules with nested dashboard checkboxes
  - Database tables: `dashboards` and `dashboard_permissions`
- **Removed self-service admin setup** (February 2026):
  - The "Configurar como Administrador" feature was removed
  - Only manual database assignment of admin role is supported
  - Users without permissions see "Sin acceso a módulos" message
- **3-role system** (February 2026):
  - **Colaborador** (previously "user"): Access only to assigned modules and dashboards
  - **Dirección**: Automatic access to all modules and dashboards, no admin panel access
  - **Administrador**: Full access including admin panel for user management
  - Old "user" role values are normalized to "colaborador" in backend responses
  - Database migrated: existing "user" roles changed to "colaborador"
- **Compras y Gastos data source migration** (February 2026):
  - Migrated from Google Sheets CSV to Supabase tables (`compras_numaris` and `compras_presupuesto`)
  - Backend fetches data via Supabase client with pagination (1000 rows per page)
  - 5-minute server-side cache maintained for performance
  - Parsing helpers updated to handle native Supabase types (DATE, NUMERIC) alongside string fallbacks
  - Category "Rastreo Satelital y Telemática" renamed to "Costo Recurrente" in both data and frontend
- **Ventas filter rename: Empresa Numaris → Marca Numaris** (March 2026):
  - Supabase column `marca_numaris` replaces `empresa_numaris` in all backend queries and frontend state
  - Fixed options: "Servicios Financieros y Flotas", "Distribución y Última Milla", "Administración de Activos", "Sin asignar"
  - Backend `applyMarcaFilter` queries `marca_numaris` column; all route handlers updated
  - Frontend filter, invoice table column, and unassigned clients table column renamed
- **Ventas Cliente and Subcategoría filters** (March 2026):
  - Added `company_name` (Cliente) and `subcategoria` (Subcategoría) as multi-select filters
  - Second filter row below existing 4 filters with dynamic options from filter-options API
  - Backend: `applyCompanyNameFilter` (numaris-only) and `applySubcategoriaFilter` (shared) applied across all revenue endpoints
  - Filter-options returns `company_name` (numaris-only) and `subcategoria` (shared) with cross-filtering
  - Frontend: Filters/FilterModes interfaces extended, appendFilterParams sends params, Limpiar clears all
- **Ventas Team Comercial filter** (March 2026):
  - Added `team_comercial` multi-select filter, visible only on Nuevos Negocios subpage
  - Backend: `applyTeamComercialFilter` applied across all revenue endpoints including `revenue_cuota` queries; `team_comercial` is a shared field in filter-options (fetched from both tables)
  - Nuevos Negocios subpage now shows 4-column filter grid (matching Numaris layout) with Team Comercial in place of Unidad de Negocio
  - Postventa subpage keeps 3 visible filters in 4-column grid (empty 4th slot)
- **Ventas filter layout per subpage** (March 2026):
  - Nuevos Negocios Row 1: Marca Numaris, Cliente, Team Comercial, Responsable; Row 2: Sector, Categoría
  - Postventa: Single row only: Marca Numaris, Cliente, Sector, Responsable (no second row)
  - Numaris (main): Row 1: Marca Numaris, Unidad de Negocio, Cliente, Responsable; Row 2: Sector, Categoría
- **Dashboard card last-visited timestamps** (March 2026):
  - Module page dashboard cards show "Visitado hace..." text based on user's last visit
  - Backend endpoint `GET /api/activity/last-visits` queries `activity_log` for max `created_at` per dashboard
  - Formatting: <1h → "hace un momento", 1-24h → "hace X horas", 1-7d → "hace X días", >7d → "el DD mmm"
  - Guards for invalid/future timestamps
- **User activity tracking** (February 2026):
  - `lastLoginAt` and `lastDashboardId` fields added to `users` table
  - `activity_log` table tracks login and dashboard_view events (userId, action, dashboardId, moduleId, timestamp)
  - Login flow sets `lastLoginAt` on both first and subsequent logins
  - Dashboard page sends fire-and-forget POST to `/api/activity/dashboard-view` on load
  - Admin panel shows per-user: active/inactive indicator (24h threshold), relative last login time, last dashboard visited
  - Admin panel filters: module filter, dashboard filter (contextual to module), search, and dynamic user counter
  - "Agregar usuario" (CreateUserDialog) re-added to admin panel with full profile fields (email, name, photo, role, modules, dashboards)
- **Removed "Días Crédito" tab from Compras module** (March 2026):
  - Deleted the `dias-credito` tab (Compras module had 4 tabs, now has 3: Compras, Gastos, Días de Crédito)
  - Removed backend: 4 API routes (`dias-credito/totals`, `by-categoria`, `by-vendor`, `filter-options`), `bills-open` route, `fetchCreditoData`/`fetchBillsOpenData` cache functions, `applyDiasCreditoFilters` helper
  - Removed frontend: DcFilters/DcFilterModes interfaces, all dc-prefixed state/queries, BillOpenRow interface, billsOpen query, export functions (CSV/Excel for bills-open), render block (~500 lines)
  - Kept: `dias-credito-total` tab ("Días de Crédito"), `DC_TARGET` constant, bills-total routes and data
- **Altas y Bajas dashboard** (March 2026):
  - New dashboard in Capital Humano module (`id: "altas-bajas"`)
  - Gradient background: `linear-gradient(90deg, #e5edf9 → #c6d9f1)`
  - Title color: `#245fa5`
  - Reuses period filter system from Compras y Gastos (`ComprasGastosPeriod`, `MonthGridSelector`), except `last_month` button removed
  - Component: `AltasBajasDashboard` in `client/src/pages/dashboard.tsx`
  - Data source: Google Sheets CSV (id: `1gSNet8Cug7w-BC-xd4LnbIPABkDZD9e5QkVENaa_VOA`, sheets: `altas_bi`, `bajas_bi`)
  - Backend: 5-min cache, `GET /api/altas-bajas/totals?startDate=&endDate=` returns `{ altas, bajas }` counts
  - Altas filtered by `fecha_ingreso`, bajas by `fecha_baja`
  - KPI cards: Altas (blue `#245fa5`), Bajas (red `#c0392b`)
  - Breakdown tables: `GET /api/altas-bajas/breakdown` returns `{ byMarca, byDepartamento }` with altas/bajas/neto per group
  - Monthly bar chart: `GET /api/altas-bajas/monthly?startDate=&endDate=&marca=` returns `[{ month, label, altas, bajas }]` with zero-filled months
  - Recharts BarChart between KPI cards and breakdown tables: blue (#245fa5) for Altas, red (#c0392b) for Bajas
  - Frontend: two sortable tables side-by-side (Por Marca Numaris, Por Departamento), clickable headers, neto colored green/red
- **Supabase pagination fix** (February 2026):
  - Removed `.order('fecha_emision')` from aggregation-only Supabase queries (totals, by-responsable, by-sector, by-sub-sector, by-categoria, clients, unassigned-clients)
  - Root cause: Supabase unstable sort on non-unique `fecha_emision` caused rows to be skipped/duplicated across paginated pages (1000-row pages), resulting in incorrect totals
  - Invoices endpoint retains `.order()` with secondary sort on `invoice_number` for stable pagination
  - Frontend date formatting changed from `toISOString().split('T')[0]` to local `formatLocalDate()` helper to prevent UTC timezone shift in non-UTC browsers

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript
- **Routing**: Wouter (lightweight routing library)
- **State Management**: TanStack React Query for server state management
- **Styling**: Tailwind CSS with CSS custom properties for theming
- **UI Components**: shadcn/ui component library built on Radix UI primitives
- **Build Tool**: Vite with hot module replacement (HMR)

The frontend follows a component-based architecture with:
- Pages located in `client/src/pages/`
  - `landing.tsx` - Landing page for unauthenticated users
  - `home.tsx` - Dashboard home with module cards (authenticated)
  - `admin.tsx` - Admin panel for user management
- Reusable UI components in `client/src/components/ui/`
- Custom hooks in `client/src/hooks/`
  - `use-auth.ts` - Authentication state hook
- Utility functions and query client configuration in `client/src/lib/`

### Backend Architecture
- **Framework**: Express 5 running on Node.js
- **Language**: TypeScript with ESM modules
- **API Pattern**: RESTful API with routes prefixed by `/api`
- **Authentication**: Replit Auth (OIDC) via `server/replit_integrations/auth/`
- **Development**: TSX for TypeScript execution without compilation step

The backend structure includes:
- `server/index.ts`: Application entry point and middleware configuration
- `server/routes.ts`: API route definitions including auth and permissions
- `server/db.ts`: PostgreSQL database connection via Drizzle ORM
- `server/replit_integrations/auth/`: Replit Auth integration
- `server/vite.ts`: Vite dev server integration for development
- `server/static.ts`: Static file serving for production

### Data Storage
- **ORM**: Drizzle ORM with PostgreSQL dialect
- **Schema**: Defined in `shared/schema.ts` using Drizzle's schema builder
- **Validation**: Zod schemas for API request validation
- **Migrations**: Managed via `drizzle-kit push` command

### Database Tables
- `users` - User profiles from Replit Auth (includes `lastLoginAt`, `lastDashboardId`)
- `sessions` - Session storage for authentication
- `user_roles` - User roles (admin/user)
- `module_permissions` - Which modules each user can access
- `activity_log` - User activity events (login, dashboard_view)

### Shared Code
The `shared/` directory contains code used by both frontend and backend:
- `schema.ts` - Database schema definitions for permissions
- `models/auth.ts` - Auth-related schemas (users, sessions)
- TypeScript types inferred from schemas

### Build Process
- Development: Vite dev server with Express backend integration
- Production: Custom build script (`script/build.ts`) using esbuild for server bundling and Vite for client bundling
- Output: Compiled to `dist/` directory with client assets in `dist/public/`

## API Endpoints

### Authentication
- `GET /api/login` - Initiate login flow
- `GET /api/logout` - Logout user
- `GET /api/callback` - OIDC callback
- `GET /api/auth/user` - Get current authenticated user

### Permissions
- `GET /api/user/permissions` - Get current user's role and accessible modules
- `GET /api/admin/users` - List all users with permissions (admin only)
- `POST /api/admin/users/:userId/permissions` - Update user permissions (admin only)
- `POST /api/admin/setup-first-admin` - Setup first user as admin

## Modules
The application has 11 business modules:
1. Ventas - Sales management
2. Operaciones - Operations control
3. Compras - Purchasing management
4. Cobranza - Collections tracking
5. Almacén - Warehouse/inventory
6. Finanzas - Finance and budgeting
7. CMI (Monitoreo) - Central de Monitoreo Reactivo (embedded iframe: monitoreo-numaris.replit.app)
8. Marketing - Campaigns and ROI
9. Capital Humano - HR and payroll
10. Sistemas - IT infrastructure
11. BI - Business Intelligence reports

## External Dependencies

### Database
- **PostgreSQL**: Primary database (requires `DATABASE_URL` environment variable)
- **connect-pg-simple**: PostgreSQL session store for Express sessions

### UI Framework
- **Radix UI**: Accessible, unstyled component primitives
- **Tailwind CSS**: Utility-first CSS framework
- **class-variance-authority**: Component variant management
- **Lucide React**: Icon library
- **Recharts**: Charting library

### Data & Validation
- **Drizzle ORM**: Type-safe SQL ORM
- **Zod**: Schema validation
- **React Hook Form**: Form handling with `@hookform/resolvers`

### Authentication
- **openid-client**: OIDC client for Replit Auth
- **passport**: Authentication middleware
- **express-session**: Session management

### Development Tools
- **Vite**: Frontend build tool and dev server
- **TSX**: TypeScript execution for Node.js
- **esbuild**: Fast JavaScript/TypeScript bundler for production builds
