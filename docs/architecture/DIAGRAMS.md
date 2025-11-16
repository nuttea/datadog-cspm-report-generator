# Architecture Diagrams

Comprehensive visual documentation of the Datadog CSPM Report Generator architecture.

**Note:** These diagrams use Mermaid syntax and can be viewed directly in GitHub, GitLab, or any Markdown viewer that supports Mermaid.

---

## 1. System Architecture

High-level overview of the system components and their relationships.

```mermaid
graph TB
    subgraph "Client Browser"
        UI[React Frontend<br/>Vite + TypeScript]
        Cache[localStorage<br/>Cache]
    end
    
    subgraph "Backend Service<br/>(Node.js/Express)"
        API[REST API<br/>Port 3002]
        RateLimit[Rate Limiter<br/>50 req/15min]
        Validation[Input Validation<br/>Zod]
        Security[Security Headers<br/>Helmet]
    end
    
    subgraph "External Services"
        Datadog[Datadog API<br/>CSPM/KSPM]
        Gemini[Google Gemini AI<br/>Report Generation]
    end
    
    UI -->|API Requests| API
    API --> RateLimit
    RateLimit --> Validation
    Validation --> Security
    Security -->|Proxy Request| Datadog
    UI -->|AI Enrichment| Gemini
    UI <-->|Cache R/W| Cache
    
    style UI fill:#0ea5e9
    style API fill:#f97316
    style Datadog fill:#632ca6
    style Gemini fill:#4285f4
```

---

## 2. Data Flow Diagram

Shows how data flows through the system during report generation.

```mermaid
sequenceDiagram
    participant User
    participant Frontend
    participant Cache
    participant Backend
    participant Datadog
    participant Gemini

    User->>Frontend: Click "Fetch Findings"
    Frontend->>Backend: POST /api/findings/count
    Backend->>Datadog: GET findings count
    Datadog-->>Backend: Total count
    Backend-->>Frontend: Count response
    
    Frontend->>Backend: POST /api/findings (limit=1000)
    Backend->>Datadog: GET findings
    Datadog-->>Backend: Findings data
    Backend-->>Frontend: Findings array
    
    Frontend->>User: Display findings table
    
    User->>Frontend: Click "Generate Report"
    
    loop For each unique rule
        Frontend->>Cache: Check cache for rule enrichment
        alt Cache Hit
            Cache-->>Frontend: Cached enrichment
        else Cache Miss
            Frontend->>Gemini: Request AI enrichment
            Gemini-->>Frontend: Enriched content
            Frontend->>Cache: Store enrichment
        end
    end
    
    Frontend->>Frontend: Generate markdown report
    Frontend->>User: Display report
    
    User->>Frontend: Click "Download PDF"
    Frontend->>Frontend: Convert to PDF
    Frontend->>User: Download PDF file
```

---

## 3. Component Architecture

Frontend component hierarchy and interactions.

```mermaid
graph TD
    subgraph "React Application"
        App[App.tsx<br/>Main Component<br/>523 lines]
        
        subgraph "Components"
            ErrorBoundary[ErrorBoundary<br/>Error Catching]
            ErrorDisplay[ErrorDisplay<br/>Error UI]
            FindingsTableVirt[FindingsTableVirtualized<br/>react-window]
            ReportDisplay[ReportDisplay<br/>Markdown + DOMPurify]
            Icons[Icons<br/>SVG Components]
        end
        
        subgraph "Services"
            API[api.ts<br/>Backend Calls]
            Cache[cache.ts<br/>localStorage]
            AI[ai.ts<br/>Gemini Integration]
            PDF[pdf.ts<br/>jsPDF]
        end
        
        subgraph "Types & Config"
            Types[types.ts<br/>Interfaces]
            Errors[errors.ts<br/>Error Classes]
            Config[constants.ts<br/>Configuration]
        end
    end
    
    App --> ErrorBoundary
    ErrorBoundary --> ErrorDisplay
    App --> FindingsTableVirt
    App --> ReportDisplay
    App --> Icons
    
    App --> API
    App --> Cache
    App --> AI
    App --> PDF
    
    App --> Types
    App --> Errors
    App --> Config
    
    style App fill:#0ea5e9
    style API fill:#f97316
    style Cache fill:#10b981
    style AI fill:#4285f4
```

---

## 4. Deployment Architecture (Cloud Run)

Production deployment on Google Cloud Platform.

```mermaid
graph TB
    subgraph "Internet"
        User[Users]
    end
    
    subgraph "Google Cloud Platform"
        subgraph "Load Balancer"
            ALB[Application Load Balancer<br/>HTTPS Termination]
        end
        
        subgraph "Cloud Run Services"
            Frontend[Frontend Service<br/>datadog-cspm-report-generator<br/>Port 8080<br/>Nginx + Static Files]
            Backend[Backend Service<br/>datadog-cspm-report-generator-api<br/>Port 3002<br/>Node.js/Express]
        end
        
        subgraph "Container Registry"
            GCR[Google Container Registry<br/>Docker Images]
        end
        
        subgraph "Secrets"
            Secrets[Secret Manager<br/>API Keys]
        end
    end
    
    subgraph "External Services"
        Datadog[Datadog API]
        Gemini[Google Gemini AI]
    end
    
    User -->|HTTPS| ALB
    ALB -->|/| Frontend
    ALB -->|/api/*| Backend
    
    Frontend -->|API Calls| Backend
    Backend -->|Fetch Secrets| Secrets
    Backend -->|CSPM Data| Datadog
    Frontend -->|AI Enrichment| Gemini
    
    GCR -.->|Deploy| Frontend
    GCR -.->|Deploy| Backend
    
    style ALB fill:#4285f4
    style Frontend fill:#0ea5e9
    style Backend fill:#f97316
    style Secrets fill:#ef4444
```

---

## 5. Security Architecture

Security layers and protections.

```mermaid
graph TD
    subgraph "Frontend Security"
        XSS[XSS Protection<br/>DOMPurify]
        CSP[Content Security Policy]
        HTTPS_F[HTTPS Only]
    end
    
    subgraph "Backend Security"
        RateLimit[Rate Limiting<br/>express-rate-limit]
        Helmet[Security Headers<br/>Helmet.js]
        Validation[Input Validation<br/>Zod Schemas]
        CORS[CORS Protection]
        BodyLimit[Body Size Limit<br/>1MB]
    end
    
    subgraph "Network Security"
        HTTPS_N[HTTPS/TLS<br/>Terminated at ALB]
        IAM[IAM Authentication<br/>Cloud Run]
    end
    
    subgraph "Data Security"
        APIKeys[API Keys<br/>Backend Only]
        Secrets[Secret Manager<br/>Encrypted Storage]
        NoLogs[No Sensitive Logging]
    end
    
    Request[Incoming Request] --> HTTPS_N
    HTTPS_N --> RateLimit
    RateLimit --> Helmet
    Helmet --> CORS
    CORS --> BodyLimit
    BodyLimit --> Validation
    Validation --> APIKeys
    
    Frontend --> XSS
    Frontend --> CSP
    Frontend --> HTTPS_F
    
    Backend --> Secrets
    Backend --> NoLogs
    
    style RateLimit fill:#ef4444
    style Validation fill:#f97316
    style APIKeys fill:#ef4444
    style XSS fill:#10b981
```

---

## 6. Caching Strategy

How caching improves performance.

```mermaid
graph LR
    subgraph "Request Flow"
        Request[AI Enrichment Request]
        CheckCache{Check<br/>localStorage}
        CacheHit[Return Cached<br/>⚡ Instant]
        CacheMiss[Call Gemini AI<br/>🔄 30-60s]
        SaveCache[Save to Cache<br/>TTL: 30 days]
        Response[Return to User]
    end
    
    Request --> CheckCache
    CheckCache -->|Hit| CacheHit
    CheckCache -->|Miss| CacheMiss
    CacheHit --> Response
    CacheMiss --> SaveCache
    SaveCache --> Response
    
    style CacheHit fill:#10b981
    style CacheMiss fill:#f97316
    style SaveCache fill:#0ea5e9
```

**Cache Performance:**
- **Cache Hit:** ~100ms ⚡
- **Cache Miss:** ~30-60s 🔄
- **Speed Improvement:** 95%+ faster on cached rules

---

## 7. CI/CD Pipeline

Automated build and deployment flow.

```mermaid
graph LR
    subgraph "Development"
        Dev[Developer]
        Git[Git Push]
    end
    
    subgraph "GitHub Actions"
        Lint[Lint & Type Check]
        Test[Run Tests<br/>Vitest + Playwright]
        Coverage[Coverage Report]
    end
    
    subgraph "Cloud Build"
        BuildF[Build Frontend<br/>Docker Image]
        BuildB[Build Backend<br/>Docker Image]
        Push[Push to GCR]
    end
    
    subgraph "Cloud Run"
        DeployF[Deploy Frontend]
        DeployB[Deploy Backend]
        Health[Health Checks]
    end
    
    Dev --> Git
    Git --> Lint
    Lint --> Test
    Test --> Coverage
    Coverage --> BuildF
    Coverage --> BuildB
    BuildF --> Push
    BuildB --> Push
    Push --> DeployF
    Push --> DeployB
    DeployF --> Health
    DeployB --> Health
    
    style Test fill:#10b981
    style Health fill:#10b981
```

---

## 8. Virtual Scrolling

How virtual scrolling improves performance for large datasets.

```mermaid
graph TB
    subgraph "Traditional Rendering"
        AllRows[Render ALL 1000 rows]
        SlowRender[Slow initial render<br/>~5-10 seconds]
        HighMemory[High memory usage<br/>~50-100 MB]
    end
    
    subgraph "Virtual Scrolling (react-window)"
        VisibleRows[Render VISIBLE rows only<br/>~10-15 rows]
        FastRender[Fast initial render<br/>~0.5 seconds]
        LowMemory[Low memory usage<br/>~5-10 MB]
        ScrollUpdate[Update on scroll<br/>Reuse DOM nodes]
    end
    
    Findings[1000 Findings] --> AllRows
    Findings[1000 Findings] --> VisibleRows
    
    AllRows --> SlowRender
    AllRows --> HighMemory
    
    VisibleRows --> FastRender
    VisibleRows --> LowMemory
    VisibleRows --> ScrollUpdate
    
    style VisibleRows fill:#10b981
    style FastRender fill:#10b981
    style LowMemory fill:#10b981
```

---

## 9. Error Handling Flow

Comprehensive error handling strategy.

```mermaid
graph TD
    Error[Error Occurs] --> Classify{Classify Error}
    
    Classify -->|Network| NetworkError[NetworkError<br/>Connection Failed]
    Classify -->|API| BackendError[BackendError<br/>API Failure]
    Classify -->|AI| AIError[AIError<br/>Gemini Failure]
    Classify -->|Validation| ValidationError[ValidationError<br/>Invalid Input]
    Classify -->|Not Found| NotFoundError[NotFoundError<br/>Resource Missing]
    Classify -->|Unknown| AppError[AppError<br/>Generic Error]
    
    NetworkError --> Log[Log Error<br/>console.error]
    BackendError --> Log
    AIError --> Log
    ValidationError --> Log
    NotFoundError --> Log
    AppError --> Log
    
    Log --> Display{Error Boundary}
    Display --> UserMessage[Display User-Friendly Message]
    Display --> Recovery[Offer Recovery Options]
    
    UserMessage --> Retry[Retry Button]
    Recovery --> Retry
    Retry --> Clear[Clear Error State]
    
    style NetworkError fill:#ef4444
    style BackendError fill:#f97316
    style AIError fill:#eab308
    style ValidationError fill:#0ea5e9
    style UserMessage fill:#10b981
```

---

## 10. Report Generation Pipeline

Step-by-step report generation process.

```mermaid
graph TD
    Start[User Clicks<br/>Generate Report] --> Fetch[Fetch All Findings<br/>Up to 1000]
    
    Fetch --> Group[Group Findings<br/>By Rule ID]
    
    Group --> Process{For Each<br/>Unique Rule}
    
    Process --> Cache{Check Cache}
    Cache -->|Hit| UseCache[Use Cached<br/>Enrichment]
    Cache -->|Miss| CallAI[Call Gemini AI<br/>Generate Enrichment]
    
    CallAI --> SaveCache[Save to Cache<br/>30-day TTL]
    SaveCache --> UseCache
    
    UseCache --> Progress[Update Progress<br/>X of Y rules]
    Progress --> More{More Rules?}
    
    More -->|Yes| Process
    More -->|No| Generate[Generate Markdown<br/>Report]
    
    Generate --> Display[Display Report<br/>in Browser]
    Display --> Ready[Ready for<br/>PDF Export]
    
    Ready --> PDF{User Clicks<br/>Download PDF?}
    PDF -->|Yes| Convert[Convert to PDF<br/>jsPDF]
    Convert --> Download[Download File]
    
    style CallAI fill:#4285f4
    style SaveCache fill:#0ea5e9
    style UseCache fill:#10b981
    style Download fill:#f97316
```

---

## Summary

These diagrams provide a comprehensive visual reference for:

1. **System Architecture** - Overall system design
2. **Data Flow** - How data moves through the system
3. **Component Architecture** - Frontend component structure
4. **Deployment Architecture** - Cloud Run deployment
5. **Security Architecture** - Security layers and protections
6. **Caching Strategy** - Performance optimization
7. **CI/CD Pipeline** - Automated deployment
8. **Virtual Scrolling** - Performance optimization for large datasets
9. **Error Handling** - Comprehensive error management
10. **Report Generation** - End-to-end generation process

---

**Viewing Options:**

1. **GitHub/GitLab** - Mermaid diagrams render automatically
2. **VS Code** - Install "Markdown Preview Mermaid Support" extension
3. **Mermaid Live Editor** - https://mermaid.live/ (paste code to view)
4. **Export to PNG/SVG** - Use Mermaid CLI or online tools

---

**Last Updated:** November 15, 2025  
**Version:** 1.0.0

