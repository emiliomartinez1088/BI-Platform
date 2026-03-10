# BI Dashboard - Business Intelligence

## Overview

This is a Business Intelligence (BI) dashboard application designed for corporate management. The system provides a modular interface for managing various business areas including Sales, Operations, Purchasing, Collections, Warehouse, Finance, CMI, Marketing, Human Capital, IT, and BI. The application aims to offer comprehensive insights and management tools across these departments, contributing to informed decision-making and overall business growth. It is built as a full-stack TypeScript application with a React frontend and an Express backend.

## User Preferences

- Preferred communication style: Simple, everyday language (Spanish)
- Design: Corporate, clean, professional, Stripe-inspired typography with Inter font
- Brand colors: #f3f6fc background, #3274BA primary, #013668 secondary

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript
- **Routing**: Wouter
- **State Management**: TanStack React Query
- **Styling**: Tailwind CSS with CSS custom properties
- **UI Components**: shadcn/ui (built on Radix UI)
- **Build Tool**: Vite

The frontend follows a component-based architecture with dedicated pages for landing, authenticated home, and admin functions. Reusable UI components and custom hooks are organized for modularity.

### Backend Architecture
- **Framework**: Express 5 on Node.js
- **Language**: TypeScript with ESM modules
- **API Pattern**: RESTful API (`/api` prefix)
- **Authentication**: Replit Auth (OIDC)
- **Development**: TSX for direct TypeScript execution

The backend is structured with clear separation for application entry, route definitions (including auth and permissions), database connection, and Replit Auth integration.

### Data Storage
- **ORM**: Drizzle ORM with PostgreSQL dialect
- **Schema**: Defined in `shared/schema.ts`
- **Validation**: Zod schemas for API requests
- **Migrations**: Managed via `drizzle-kit push`

### Core Features
- **Modular Dashboard**: Supports 11 distinct business modules, including custom-built dashboards for Compras y Gastos, Altas y Bajas, Ventas Setup, and Vacantes.
- **Role-Based Access Control (RBAC)**: Implements a 3-role system (Colaborador, Dirección, Administrador) with granular permissions for modules and individual dashboards.
- **User Management**: Admin panel for user creation, role assignment, and permission management, including pre-creating users by email.
- **Activity Tracking**: Logs user logins and dashboard views, displayed in the admin panel.
- **Data Source Handling**: Integrates with PostgreSQL and Google Sheets CSV, with server-side caching for performance.
- **Dynamic Filtering**: Advanced multi-select filters for various dashboards, supporting cross-filtering.
- **UI/UX**: Employs a corporate, professional design with specific brand colors and typography. Gradient backgrounds and specific color schemes are used for new dashboards like 'Altas y Bajas'.

### Database Tables
- `users`: User profiles, activity metadata
- `sessions`: Authentication sessions
- `user_roles`: User role assignments
- `module_permissions`: Module access rights
- `activity_log`: User action tracking
- `dashboards`: Dashboard definitions
- `dashboard_permissions`: Dashboard-specific access rights

### Shared Code
The `shared/` directory contains common code like database schema definitions and TypeScript types for consistency between frontend and backend.

## External Dependencies

### Database
- **PostgreSQL**: Primary data store.
- **connect-pg-simple**: PostgreSQL session store.
- **Supabase**: Used as a data source for specific modules (e.g., Compras y Gastos).

### UI/Charting
- **Radix UI**: Accessible component primitives.
- **Tailwind CSS**: Utility-first CSS framework.
- **Lucide React**: Icon library.
- **Recharts**: For data visualization and charting.

### Data Handling & Validation
- **Drizzle ORM**: Type-safe ORM for PostgreSQL.
- **Zod**: Schema validation library.
- **React Hook Form**: Form management with resolvers.

### Authentication
- **openid-client**: OIDC client for integration with Replit Auth.
- **passport**: Authentication middleware.
- **express-session**: Session management for Express.

### Development & Build Tools
- **Vite**: Frontend build tool and development server.
- **TSX**: TypeScript execution for Node.js.
- **esbuild**: Bundler for production server builds.