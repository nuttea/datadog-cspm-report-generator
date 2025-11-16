# System Architecture

This document provides a comprehensive overview of the Datadog CSPM Report Generator system architecture.

---

## 📐 High-Level Architecture

```mermaid
graph TB
    subgraph "Client Layer"
        UI[React Frontend<br/>Vite + TypeScript + TailwindCSS]
    end
    
    subgraph "Application Layer"
        ALB[Google Cloud<br/>Application Load Balancer]
        FE[Frontend Service<br/>Cloud Run - Nginx]
        BE[Backend API<br/>Cloud Run - Node.js/Express]
    end
    
    subgraph "External Services"
        DD[Datadog API<br/>CSPM/Posture Management]
        AI[Google Gemini AI<br/>Content Enrichment]
    end
    
    subgraph "Client Storage"
        LS[localStorage<br/>Cache for AI Enrichments]
    end
    
    User((User)) -->|HTTPS| ALB
    ALB -->|Route /*.html, /*.js, /*.css| FE
    ALB -->|Route /api/*| BE
    UI -->|REST API Calls| BE
    BE -->|Proxy Requests| DD
    UI -->|Direct API Calls| AI
    UI <-->|Read/Write Cache| LS
    FE -->|Serve Static Assets| UI

    classDef external fill:#f9f,stroke:#333,stroke-width:2px
    classDef internal fill:#bbf,stroke:#333,stroke-width:2px
    classDef storage fill:#bfb,stroke:#333,stroke-width:2px
    
    class DD,AI external
    class UI,FE,BE,ALB internal
    class LS storage
```

---

## 🔄 Data Flow Architecture

```mermaid
sequenceDiagram
    participant U as User
    participant FE as Frontend (React)
    participant LS as localStorage
    participant BE as Backend API
    participant DD as Datadog API
    participant AI as Gemini AI

    Note over U,AI: Step 1: Fetch CSPM Findings
    U->>FE: Click "Fetch Findings"
    FE->>BE: POST /api/findings/count
    BE->>DD: GET /api/v2/posture_management/findings (page 1)
    DD-->>BE: Total count + first page
    BE-->>FE: { totalCount: N }
    FE->>BE: POST /api/findings (with limit)
    BE->>DD: GET /api/v2/posture_management/findings (all pages)
    DD-->>BE: All findings data
    BE-->>FE: { data: [...findings] }
    FE->>FE: Display findings table

    Note over U,AI: Step 2: Generate AI-Enriched Report
    U->>FE: Click "Generate Report"
    
    loop For each unique rule_id
        FE->>LS: Check cache for rule_id
        alt Cache Hit
            LS-->>FE: Return cached enrichment
        else Cache Miss
            FE->>AI: POST /generate-content (rule details)
            AI-->>FE: AI-enriched explanation/remediation
            FE->>LS: Save enrichment to cache
        end
    end
    
    FE->>FE: Compile final report (Markdown)
    FE->>FE: Render Markdown to HTML (sanitized)
    FE->>U: Display report

    Note over U,AI: Step 3: Export to PDF
    U->>FE: Click "Download PDF"
    FE->>FE: Generate PDF using jsPDF
    FE->>U: Download PDF file
```

---

## ☁️ Cloud Run Deployment Architecture

```mermaid
graph TB
    subgraph "Internet"
        Users[End Users]
    end
    
    subgraph "Google Cloud Platform"
        subgraph "Networking"
            ALB[Application Load Balancer<br/>HTTPS Load Balancer]
            SSL[SSL Certificate<br/>*.platform-engineering-demo.dev]
        end
        
        subgraph "Compute - Cloud Run"
            subgraph "Frontend Service"
                FE1[Container Instance 1<br/>Nginx + Static Assets]
                FE2[Container Instance 2<br/>Nginx + Static Assets]
                FE3[Container Instance N<br/>Auto-scaling]
            end
            
            subgraph "Backend Service"
                BE1[Container Instance 1<br/>Node.js/Express API]
                BE2[Container Instance 2<br/>Node.js/Express API]
                BE3[Container Instance N<br/>Auto-scaling]
            end
        end
        
        subgraph "Container Registry"
            GCR[Google Artifact Registry<br/>Docker Images]
        end
        
        subgraph "CI/CD"
            CB[Cloud Build<br/>Automated Builds]
        end
        
        subgraph "IAM & Security"
            IAM[IAM Policies<br/>Service Accounts]
            SM[Secret Manager<br/>API Keys]
        end
    end
    
    subgraph "External APIs"
        DD[Datadog API]
        GEM[Gemini AI API]
    end
    
    Users -->|HTTPS Request| SSL
    SSL --> ALB
    ALB -->|/api/*| BE1
    ALB -->|/api/*| BE2
    ALB -->|/api/*| BE3
    ALB -->|Static Assets| FE1
    ALB -->|Static Assets| FE2
    ALB -->|Static Assets| FE3
    
    CB -->|Build & Push| GCR
    GCR -->|Pull Image| FE1
    GCR -->|Pull Image| BE1
    
    BE1 -->|Fetch Findings| DD
    BE2 -->|Fetch Findings| DD
    BE3 -->|Fetch Findings| DD
    
    FE1 -->|AI Enrichment| GEM
    FE2 -->|AI Enrichment| GEM
    FE3 -->|AI Enrichment| GEM
    
    IAM -.->|Authorize| BE1
    IAM -.->|Authorize| FE1
    SM -.->|Load Secrets| BE1
    
    classDef external fill:#f96,stroke:#333,stroke-width:2px
    classDef compute fill:#6cf,stroke:#333,stroke-width:2px
    classDef security fill:#fc6,stroke:#333,stroke-width:2px
    classDef registry fill:#9f6,stroke:#333,stroke-width:2px
    
    class DD,GEM external
    class FE1,FE2,FE3,BE1,BE2,BE3 compute
    class IAM,SM,SSL security
    class GCR,CB registry
```

---

## 🏗️ Component Architecture (Frontend)

```mermaid
graph TB
    subgraph "React Application"
        subgraph "Main Component"
            APP[App.tsx<br/>Main Application Logic]
        end
        
        subgraph "UI Components"
            FT[FindingsTableVirtualized.tsx<br/>Virtual Scrolling Table]
            RD[ReportDisplay.tsx<br/>Markdown Renderer]
            IC[icons.tsx<br/>SVG Icon Components]
            EB[ErrorBoundary.tsx<br/>Error Handling]
            ED[ErrorDisplay.tsx<br/>Error Messages]
        end
        
        subgraph "Services"
            API[api.ts<br/>Backend API Calls]
            AI_SVC[ai.ts<br/>Gemini AI Integration]
            PDF[pdf.ts<br/>PDF Generation]
            CACHE[cache.ts<br/>localStorage Management]
        end
        
        subgraph "Configuration"
            TYPES[types.ts<br/>TypeScript Interfaces]
            CONST[constants.ts<br/>App Constants]
            ERR[errors.ts<br/>Custom Error Classes]
        end
        
        subgraph "State Management"
            STATE[React useState<br/>Component State]
            MEMO[useMemo/useCallback<br/>Performance Optimization]
        end
    end
    
    APP --> FT
    APP --> RD
    APP --> EB
    APP --> ED
    APP --> API
    APP --> AI_SVC
    APP --> PDF
    APP --> CACHE
    APP --> STATE
    APP --> MEMO
    
    FT --> IC
    RD --> IC
    ED --> IC
    
    API --> TYPES
    AI_SVC --> TYPES
    PDF --> TYPES
    CACHE --> TYPES
    
    API --> CONST
    AI_SVC --> CONST
    PDF --> CONST
    
    API --> ERR
    AI_SVC --> ERR
    PDF --> ERR
    
    EB --> ED
    
    classDef component fill:#6cf,stroke:#333,stroke-width:2px
    classDef service fill:#9f6,stroke:#333,stroke-width:2px
    classDef config fill:#fc6,stroke:#333,stroke-width:2px
    classDef state fill:#f9f,stroke:#333,stroke-width:2px
    
    class APP,FT,RD,IC,EB,ED component
    class API,AI_SVC,PDF,CACHE service
    class TYPES,CONST,ERR config
    class STATE,MEMO state
```

---

## 🔐 Security Architecture

```mermaid
graph TB
    subgraph "Security Layers"
        subgraph "Network Security"
            HTTPS[HTTPS/TLS<br/>Encrypted Transport]
            CORS[CORS Policy<br/>Restricted Origins]
            RL[Rate Limiting<br/>DDoS Protection]
        end
        
        subgraph "Application Security"
            VAL[Input Validation<br/>Zod Schemas]
            SAN[HTML Sanitization<br/>DOMPurify]
            HEL[Security Headers<br/>Helmet.js]
        end
        
        subgraph "Authentication & Authorization"
            API_KEY[API Key Management<br/>Backend Only]
            IAM_AUTH[IAM Authentication<br/>Cloud Run Services]
            ENV[Environment Variables<br/>.env Files]
        end
        
        subgraph "Data Security"
            LOCAL[Client-side Cache<br/>localStorage (non-sensitive)]
            PROXY[API Proxy<br/>No Direct Datadog Access]
            SECRETS[Secret Management<br/>Google Secret Manager]
        end
    end
    
    HTTPS --> CORS
    CORS --> RL
    RL --> VAL
    VAL --> SAN
    SAN --> HEL
    
    API_KEY --> IAM_AUTH
    IAM_AUTH --> ENV
    ENV --> SECRETS
    
    PROXY --> API_KEY
    LOCAL -.->|Non-sensitive Only| PROXY
    
    classDef network fill:#6cf,stroke:#333,stroke-width:2px
    classDef app fill:#9f6,stroke:#333,stroke-width:2px
    classDef auth fill:#fc6,stroke:#333,stroke-width:2px
    classDef data fill:#f9f,stroke:#333,stroke-width:2px
    
    class HTTPS,CORS,RL network
    class VAL,SAN,HEL app
    class API_KEY,IAM_AUTH,ENV auth
    class LOCAL,PROXY,SECRETS data
```

---

## 📊 Technology Stack

### Frontend
- **Framework:** React 19 with TypeScript
- **Build Tool:** Vite 6
- **Styling:** TailwindCSS 3
- **UI Libraries:**
  - `react-window` - Virtual scrolling
  - `marked` - Markdown parsing
  - `isomorphic-dompurify` - HTML sanitization
  - `jspdf` - PDF generation

### Backend
- **Runtime:** Node.js 20
- **Framework:** Express.js
- **Security:**
  - `helmet` - Security headers
  - `express-rate-limit` - Rate limiting
  - `cors` - CORS middleware
  - `zod` - Input validation

### Infrastructure
- **Cloud Provider:** Google Cloud Platform
- **Compute:** Cloud Run (Serverless Containers)
- **Load Balancer:** Google Cloud Application Load Balancer
- **CI/CD:** Cloud Build
- **Container Registry:** Google Artifact Registry

### External Services
- **Datadog API:** CSPM/Posture Management API
- **Gemini AI:** Google Generative AI (gemini-1.5-flash)

---

## 🔄 Request Flow Example

### Scenario: User Fetches and Generates a Report

1. **User Action:** Clicks "Fetch Findings"
2. **Frontend:** Sends `POST /api/findings/count` to backend
3. **Backend:** 
   - Validates request (Zod)
   - Applies rate limiting
   - Proxies to Datadog API
   - Returns total count
4. **Frontend:** Sends `POST /api/findings` with limit
5. **Backend:** 
   - Validates request
   - Fetches all findings from Datadog (handles pagination)
   - Returns consolidated data
6. **Frontend:** Displays findings in virtual scrolling table
7. **User Action:** Clicks "Generate Report"
8. **Frontend:**
   - Extracts unique rule IDs
   - For each rule:
     - Checks localStorage cache
     - If not cached, calls Gemini AI
     - Stores response in cache
   - Compiles Markdown report
   - Sanitizes and renders HTML
9. **User Action:** Clicks "Download PDF"
10. **Frontend:**
    - Generates PDF from rendered HTML
    - Triggers browser download

---

## 📈 Scalability Considerations

- **Auto-scaling:** Cloud Run automatically scales based on request volume
- **Stateless Design:** Both frontend and backend are stateless
- **Caching:** Client-side cache reduces AI API calls and costs
- **Rate Limiting:** Protects backend from overload
- **Virtual Scrolling:** Efficiently renders large datasets
- **Pagination Handling:** Backend handles Datadog API pagination automatically

---

## 🔧 Deployment Process

```mermaid
graph LR
    DEV[Developer] -->|git push| GH[GitHub Repository]
    GH -->|Trigger| CB[Cloud Build]
    CB -->|Build Docker Image| AR[Artifact Registry]
    CB -->|Deploy| CR1[Cloud Run<br/>Frontend]
    CB -->|Deploy| CR2[Cloud Run<br/>Backend]
    AR -->|Pull Image| CR1
    AR -->|Pull Image| CR2
    CR1 -->|Register| ALB[Application<br/>Load Balancer]
    CR2 -->|Register| ALB
    
    classDef source fill:#6cf,stroke:#333,stroke-width:2px
    classDef build fill:#9f6,stroke:#333,stroke-width:2px
    classDef deploy fill:#fc6,stroke:#333,stroke-width:2px
    
    class DEV,GH source
    class CB,AR build
    class CR1,CR2,ALB deploy
```

---

**Last Updated:** November 15, 2025

