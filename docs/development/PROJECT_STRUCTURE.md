# Project Structure

**Date:** November 15, 2025  
**Status:** Production Ready

---

## Overview

This document describes the organized project structure that follows industry best practices for React/TypeScript applications.

---

## Directory Structure

```
datadog-cspm-report-generator/
├── src/                          # Source code
│   ├── components/               # React components
│   │   ├── ErrorBoundary.tsx     # Error boundary wrapper
│   │   ├── ErrorDisplay.tsx      # Error message display
│   │   ├── FindingsTable.tsx     # Findings table component
│   │   ├── ReportDisplay.tsx     # Markdown report renderer
│   │   ├── icons.tsx             # SVG icon components
│   │   └── index.ts              # Components barrel export
│   ├── config/                   # Configuration files
│   │   ├── constants.ts          # Application constants
│   │   └── index.ts              # Config barrel export
│   ├── services/                 # Business logic services
│   │   ├── ai.ts                 # AI/Gemini service
│   │   ├── api.ts                # API service
│   │   ├── cache.ts              # LocalStorage cache service
│   │   ├── pdf.ts                # PDF generation service
│   │   └── index.ts              # Services barrel export
│   ├── types/                    # TypeScript types
│   │   ├── errors.ts             # Error types and classes
│   │   ├── types.ts              # Application types
│   │   ├── vite-env.d.ts         # Vite environment types
│   │   └── index.ts              # Types barrel export
│   ├── App.tsx                   # Main application component
│   └── index.tsx                 # Application entry point
├── server/                       # Backend Node.js server
│   └── index.js                  # Express API server
├── docs/                         # Documentation
│   ├── architecture/             # Architecture docs
│   ├── changelog/                # Version history
│   ├── deployment/               # Deployment guides
│   ├── development/              # Development guides
│   ├── getting-started/          # Quick start guides
│   ├── testing/                  # Testing documentation
│   ├── troubleshooting/          # Troubleshooting guides
│   └── index.md                  # Documentation homepage
├── cloudbuild-backend.yaml       # Backend Cloud Build config
├── cloudbuild-frontend.yaml      # Frontend Cloud Build config
├── deploy-cloud-run.sh           # Deployment script
├── Dockerfile.backend            # Backend Dockerfile
├── Dockerfile.frontend           # Frontend Dockerfile
├── index.html                    # HTML entry point
├── nginx.conf                    # Nginx configuration
├── package.json                  # Node.js dependencies
├── tsconfig.json                 # TypeScript configuration
├── vite.config.ts                # Vite configuration
└── README.md                     # Project documentation
```

---

## Core Directories

### 📁 `src/`

Main source code directory following standard React project structure.

#### `src/components/`

**Purpose:** React UI components

**Files:**
- `ErrorBoundary.tsx` - Catches and handles React errors
- `ErrorDisplay.tsx` - Displays user-friendly error messages
- `FindingsTable.tsx` - Interactive table for security findings
- `ReportDisplay.tsx` - Renders Markdown reports with styling
- `icons.tsx` - SVG icon components (CheckIcon, ExclamationIcon, etc.)
- `index.ts` - Barrel export for clean imports

**Import Example:**
```typescript
import { ErrorBoundary, FindingsTable, ReportDisplay } from '@components';
```

#### `src/config/`

**Purpose:** Application configuration and constants

**Files:**
- `constants.ts` - All application constants (API config, UI config, cache config, etc.)
- `index.ts` - Barrel export

**Contains:**
- `REGIONS` - Datadog region endpoints
- `API_CONFIG` - API settings (limits, timeouts, retries)
- `UI_CONFIG` - UI settings (delays, dimensions)
- `CACHE_CONFIG` - Cache settings
- `PDF_CONFIG` - PDF generation settings
- `ERROR_MESSAGES` - Standardized error messages
- `LOADING_MESSAGES` - Loading state messages
- `FEATURES` - Feature flags

**Import Example:**
```typescript
import { REGIONS, API_CONFIG, ERROR_MESSAGES } from '@config';
```

#### `src/services/`

**Purpose:** Business logic and external service integrations

**Files:**
- `ai.ts` - Google Gemini AI integration
  - `generateRuleEnrichment()` - Generate rule explanations
  - `generateExecutiveSummary()` - Generate report summary
  - `generateNextSteps()` - Generate recommendations

- `api.ts` - Backend API communication
  - `fetchFindingsCount()` - Get findings count
  - `fetchFindings()` - Fetch findings data
  - `getBackendUrl()` - Get backend URL

- `cache.ts` - LocalStorage caching
  - `getCachedEnrichment()` - Retrieve cached data
  - `saveEnrichment()` - Store cache data
  - `getCacheStats()` - Get cache statistics
  - `clearOldCache()` - Cleanup expired cache
  - `clearAllCache()` - Clear all cache

- `pdf.ts` - PDF generation
  - `generatePDF()` - Generate PDF from HTML

- `index.ts` - Barrel export

**Import Example:**
```typescript
import { fetchFindings, generatePDF, getCachedEnrichment } from '@services';
```

#### `src/types/`

**Purpose:** TypeScript type definitions

**Files:**
- `types.ts` - Application types and interfaces
  - `Finding` - Security finding interface
  - `EnrichedFindingData` - Enriched finding data
  - `RuleDetails` - Rule information

- `errors.ts` - Error classes
  - `AppError` - Base error class
  - `NetworkError` - Network-related errors
  - `BackendError` - Backend service errors
  - `AIError` - AI service errors
  - `ValidationError` - Input validation errors
  - `NotFoundError` - Resource not found errors

- `vite-env.d.ts` - Vite environment type declarations

- `index.ts` - Barrel export

**Import Example:**
```typescript
import { Finding, AppError, NetworkError } from '@types';
```

#### `src/App.tsx`

**Purpose:** Main application component

**Responsibilities:**
- State management
- Orchestrates services
- Handles user interactions
- Manages application flow

#### `src/index.tsx`

**Purpose:** Application entry point

**Responsibilities:**
- Renders React app
- Wraps with ErrorBoundary
- Initializes application

---

## Path Aliases

Configured in `tsconfig.json` and `vite.config.ts`:

| Alias | Path | Usage |
|-------|------|-------|
| `@/` | `./src/` | Root source directory |
| `@components/` | `./src/components/` | React components |
| `@config/` | `./src/config/` | Configuration |
| `@types/` | `./src/types/` | Type definitions |
| `@services/` | `./src/services/` | Services |
| `@utils/` | `./src/utils/` | Utilities (future) |

**Usage Examples:**
```typescript
// Instead of relative paths:
import { FindingsTable } from '../../components/FindingsTable';

// Use aliases:
import { FindingsTable } from '@components';
```

---

## Import Patterns

### ✅ Recommended Patterns

**Barrel Exports:**
```typescript
// Import multiple items from a module
import { ErrorBoundary, ErrorDisplay, FindingsTable } from '@components';
import { API_CONFIG, ERROR_MESSAGES } from '@config';
import { fetchFindings, generatePDF } from '@services';
```

**Named Imports:**
```typescript
import { Finding, AppError } from '@types';
import { REGIONS } from '@config';
```

**Default Imports:**
```typescript
import App from '@/App';
import ErrorBoundary from '@components/ErrorBoundary';
```

### ❌ Avoid

**Deep Relative Imports:**
```typescript
// Bad
import { FindingsTable } from '../../../components/FindingsTable';

// Good
import { FindingsTable } from '@components';
```

**Importing Index Files:**
```typescript
// Bad
import { ErrorBoundary } from '@components/index';

// Good
import { ErrorBoundary } from '@components';
```

---

## File Naming Conventions

### React Components
- **Pattern:** `PascalCase.tsx`
- **Examples:** `ErrorBoundary.tsx`, `FindingsTable.tsx`

### Services and Utilities
- **Pattern:** `camelCase.ts`
- **Examples:** `api.ts`, `cache.ts`, `pdf.ts`

### Types
- **Pattern:** `camelCase.ts`
- **Examples:** `types.ts`, `errors.ts`

### Configuration
- **Pattern:** `camelCase.ts`
- **Examples:** `constants.ts`, `index.ts`

### Index Files
- **Pattern:** `index.ts` (lowercase)
- **Purpose:** Barrel exports for clean imports

---

## Code Organization Principles

### 1. ✅ Separation of Concerns

Each directory has a specific purpose:
- **Components** = UI/presentation
- **Services** = Business logic
- **Types** = Type definitions
- **Config** = Configuration

### 2. ✅ Single Responsibility

Each file has one clear responsibility:
- `api.ts` = API communication only
- `pdf.ts` = PDF generation only
- `cache.ts` = Caching only

### 3. ✅ DRY (Don't Repeat Yourself)

- Constants defined once in `@config`
- Types defined once in `@types`
- Services reused across components

### 4. ✅ Encapsulation

- Implementation details hidden in services
- Clean public APIs exposed
- Internal functions not exported

### 5. ✅ Scalability

- Easy to add new components
- Easy to add new services
- Clear where new code belongs

---

## Adding New Code

### Adding a New Component

1. Create file in `src/components/`
   ```typescript
   // src/components/MyComponent.tsx
   export default function MyComponent() {
     return <div>My Component</div>;
   }
   ```

2. Export from `src/components/index.ts`
   ```typescript
   export { default as MyComponent } from './MyComponent';
   ```

3. Import and use
   ```typescript
   import { MyComponent } from '@components';
   ```

### Adding a New Service

1. Create file in `src/services/`
   ```typescript
   // src/services/myService.ts
   export function myFunction() {
     // implementation
   }
   ```

2. Export from `src/services/index.ts`
   ```typescript
   export * from './myService';
   ```

3. Import and use
   ```typescript
   import { myFunction } from '@services';
   ```

### Adding New Types

1. Add to `src/types/types.ts` or create new file
   ```typescript
   export interface MyType {
     id: string;
     name: string;
   }
   ```

2. Export from `src/types/index.ts`
   ```typescript
   export * from './myTypes';
   ```

3. Import and use
   ```typescript
   import { MyType } from '@types';
   ```

### Adding New Constants

1. Add to appropriate section in `src/config/constants.ts`
   ```typescript
   export const MY_CONFIG = {
     SETTING_1: 'value',
     SETTING_2: 100,
   } as const;
   ```

2. Import and use
   ```typescript
   import { MY_CONFIG } from '@config';
   ```

---

## Benefits of This Structure

### ✅ Maintainability
- Clear organization
- Easy to find code
- Easy to update code

### ✅ Scalability
- Room to grow
- Clear patterns to follow
- Easy to add features

### ✅ Testability
- Services can be tested independently
- Components can be tested in isolation
- Clear dependencies

### ✅ Developer Experience
- Clean imports
- Autocomplete works better
- Easier onboarding for new developers

### ✅ Performance
- Better tree-shaking
- Smaller bundle sizes
- Faster build times

---

## Migration from Old Structure

### Old Structure
```
/
├── App.tsx
├── components/
├── constants.ts
├── types.ts
├── errors.ts
├── db.ts
└── index.tsx
```

### New Structure
```
src/
├── App.tsx
├── index.tsx
├── components/
│   └── index.ts
├── config/
│   ├── constants.ts
│   └── index.ts
├── types/
│   ├── types.ts
│   ├── errors.ts
│   └── index.ts
└── services/
    ├── api.ts
    ├── ai.ts
    ├── cache.ts
    ├── pdf.ts
    └── index.ts
```

### Import Changes

**Before:**
```typescript
import { Finding } from './types';
import { REGIONS } from './constants';
import { ErrorBoundary } from './components/ErrorBoundary';
```

**After:**
```typescript
import { Finding } from '@types';
import { REGIONS } from '@config';
import { ErrorBoundary } from '@components';
```

---

## Best Practices

### ✅ DO

- Use barrel exports (`index.ts`)
- Use path aliases (`@components`, `@services`)
- Keep files focused and small
- Group related code together
- Document complex functions
- Use TypeScript strictly

### ❌ DON'T

- Create circular dependencies
- Mix concerns (UI + business logic in one file)
- Use relative paths for deep imports
- Export everything (only export public API)
- Create god files (files that do everything)

---

## Related Documentation

- **[Code Review](./CODE_REVIEW.md)** - Code quality guidelines
- **[Development Guide](./README.md)** - Development setup
- **[Testing Guide](../testing/README.md)** - Testing strategies

---

**Last Updated:** November 15, 2025  
**Version:** 2.0.0

