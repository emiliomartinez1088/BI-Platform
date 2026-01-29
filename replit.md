# BI Dashboard - Business Intelligence

## Overview

This is a Business Intelligence (BI) dashboard application designed for corporate management. The system provides a modular interface for managing different business areas including Sales (Ventas), Operations (Operaciones), Purchasing (Compras), Collections (Cobranza), and Warehouse (Almacén). The application follows a full-stack TypeScript architecture with a React frontend and Express backend.

## User Preferences

Preferred communication style: Simple, everyday language.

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
- Reusable UI components in `client/src/components/ui/`
- Custom hooks in `client/src/hooks/`
- Utility functions and query client configuration in `client/src/lib/`

### Backend Architecture
- **Framework**: Express 5 running on Node.js
- **Language**: TypeScript with ESM modules
- **API Pattern**: RESTful API with routes prefixed by `/api`
- **Development**: TSX for TypeScript execution without compilation step

The backend structure includes:
- `server/index.ts`: Application entry point and middleware configuration
- `server/routes.ts`: API route definitions
- `server/storage.ts`: Data access layer with storage interface pattern
- `server/vite.ts`: Vite dev server integration for development
- `server/static.ts`: Static file serving for production

### Data Storage
- **ORM**: Drizzle ORM with PostgreSQL dialect
- **Schema**: Defined in `shared/schema.ts` using Drizzle's schema builder
- **Validation**: Zod schemas generated from Drizzle schemas via drizzle-zod
- **Migrations**: Managed via `drizzle-kit push` command
- **Current Implementation**: In-memory storage (`MemStorage`) as default, ready for PostgreSQL integration

The storage layer uses an interface pattern (`IStorage`) allowing easy swapping between in-memory and database implementations.

### Shared Code
The `shared/` directory contains code used by both frontend and backend:
- Database schema definitions
- TypeScript types inferred from schemas
- Zod validation schemas

### Build Process
- Development: Vite dev server with Express backend integration
- Production: Custom build script (`script/build.ts`) using esbuild for server bundling and Vite for client bundling
- Output: Compiled to `dist/` directory with client assets in `dist/public/`

## External Dependencies

### Database
- **PostgreSQL**: Primary database (requires `DATABASE_URL` environment variable)
- **connect-pg-simple**: PostgreSQL session store for Express sessions

### UI Framework
- **Radix UI**: Accessible, unstyled component primitives (accordion, dialog, dropdown, tabs, etc.)
- **Tailwind CSS**: Utility-first CSS framework
- **class-variance-authority**: Component variant management
- **Lucide React**: Icon library
- **Embla Carousel**: Carousel component
- **cmdk**: Command menu component
- **vaul**: Drawer component
- **react-day-picker**: Date picker component
- **Recharts**: Charting library

### Data & Validation
- **Drizzle ORM**: Type-safe SQL ORM
- **Zod**: Schema validation
- **React Hook Form**: Form handling with `@hookform/resolvers`

### Development Tools
- **Vite**: Frontend build tool and dev server
- **TSX**: TypeScript execution for Node.js
- **esbuild**: Fast JavaScript/TypeScript bundler for production builds
- **Replit plugins**: Development banner and runtime error overlay for Replit environment

### Additional Libraries
- **TanStack React Query**: Async state management
- **date-fns**: Date utility library
- **nanoid**: Unique ID generation