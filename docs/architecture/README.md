# Architecture Documentation

This directory contains comprehensive architecture documentation for the Datadog CSPM Report Generator.

---

## 📚 Documentation Index

### 📐 [System Architecture](./SYSTEM_ARCHITECTURE.md)
Complete system architecture documentation including:
- **High-Level Architecture** - Overview of all system components and their relationships
- **Data Flow Architecture** - Sequence diagrams showing request/response flows
- **Cloud Run Deployment Architecture** - Infrastructure and deployment topology
- **Component Architecture** - Frontend component structure and dependencies
- **Security Architecture** - Security layers and protection mechanisms
- **Technology Stack** - Complete list of technologies used
- **Request Flow Examples** - Real-world usage scenarios
- **Scalability Considerations** - Design decisions for scale
- **Deployment Process** - CI/CD pipeline and deployment workflow

---

## 🎯 Quick Overview

### System Components

| Component | Technology | Purpose |
|-----------|-----------|---------|
| **Frontend** | React + Vite + TypeScript | User interface and client-side logic |
| **Backend API** | Node.js + Express | Secure proxy for Datadog API calls |
| **Load Balancer** | GCP Application LB | Traffic routing and SSL termination |
| **Cloud Run** | Google Cloud Run | Serverless container hosting |
| **Datadog API** | External Service | CSPM findings data source |
| **Gemini AI** | External Service | AI-powered content enrichment |

### Key Architectural Patterns

1. **Proxy Pattern**: Backend acts as a secure proxy to protect API keys
2. **Cache Pattern**: Client-side localStorage caches AI enrichment responses
3. **Stateless Services**: Both frontend and backend are fully stateless for horizontal scaling
4. **Error Boundary Pattern**: React Error Boundaries for graceful error handling
5. **Virtual Scrolling**: Efficient rendering of large datasets
6. **Multi-stage Build**: Docker images optimized for production

---

## 🔐 Security Design

The application implements multiple security layers:

### Network Security
- ✅ HTTPS/TLS encryption (terminated at ALB)
- ✅ CORS policy enforcement
- ✅ Rate limiting (50 req/15min for API endpoints)

### Application Security
- ✅ Input validation using Zod schemas
- ✅ HTML sanitization with DOMPurify
- ✅ Security headers via Helmet.js
- ✅ Custom error classes for structured error handling

### Authentication & Authorization
- ✅ API keys stored in backend only (never exposed to client)
- ✅ IAM authentication for Cloud Run services
- ✅ Environment variable management
- ✅ Google Secret Manager integration (production)

---

## 🚀 Deployment Architecture

### Multi-Service Deployment

```
Internet
   ↓
Application Load Balancer (HTTPS)
   ├─→ Frontend Service (Cloud Run)
   │   └─→ Nginx serving static React app
   │
   └─→ Backend API (Cloud Run)
       └─→ Node.js/Express proxy
           ├─→ Datadog API (external)
           └─→ Secret Manager (credentials)
```

### URL Structure
- **Frontend**: `https://datadog-cspm-report-generator.platform-engineering-demo.dev`
- **Backend API**: `https://datadog-cspm-report-generator-api.platform-engineering-demo.dev`

---

## 📊 Data Flow

### 1️⃣ Fetch Findings
```
User → Frontend → Backend API → Datadog API → Backend API → Frontend → User
```

### 2️⃣ Generate AI-Enriched Report
```
User → Frontend → localStorage (check cache)
             ↓ (if cache miss)
          Gemini AI → Frontend → localStorage (save)
                         ↓
                    Render Report → User
```

### 3️⃣ Export PDF
```
User → Frontend (jsPDF) → Browser Download
```

---

## 🔄 CI/CD Pipeline

```
Developer
   ↓ (git push)
GitHub Repository
   ↓ (trigger)
Cloud Build
   ├─→ Build Docker Images
   ├─→ Push to Artifact Registry
   └─→ Deploy to Cloud Run
       ├─→ Frontend Service
       └─→ Backend Service
```

---

## 📈 Scalability Features

| Feature | Implementation | Benefit |
|---------|---------------|---------|
| **Auto-scaling** | Cloud Run native | Handles traffic spikes automatically |
| **Stateless Design** | No server-side state | Easy horizontal scaling |
| **Client-side Cache** | localStorage | Reduces API calls and costs |
| **Virtual Scrolling** | react-window | Renders 1000+ items efficiently |
| **Rate Limiting** | express-rate-limit | Prevents API abuse |
| **Pagination Handling** | Backend aggregation | Optimizes Datadog API usage |

---

## 🛠️ Technology Decisions

### Why React + Vite?
- **Fast HMR**: Instant feedback during development
- **Modern Build**: ES modules and optimized bundling
- **TypeScript**: Type safety and better DX

### Why Cloud Run?
- **Serverless**: No infrastructure management
- **Auto-scaling**: Scales to zero when not in use
- **Cost-effective**: Pay only for actual usage
- **Container-based**: Easy to reproduce locally

### Why Backend Proxy?
- **Security**: API keys never exposed to client
- **Rate Limiting**: Centralized control
- **Validation**: Server-side input validation
- **Flexibility**: Easy to add caching, logging, etc.

### Why localStorage for Cache?
- **No Backend DB**: Simplifies architecture
- **User-specific**: Each user has their own cache
- **Fast Access**: Instant cache retrieval
- **Privacy**: Data stays on client device

---

## 📖 Additional Resources

- [API Documentation](../api/README.md) - OpenAPI specification
- [Development Guide](../development/) - Setup and development instructions
- [Security Guide](../SECURITY.md) - Security policies and procedures
- [Deployment Guide](../../deploy-cloud-run.sh) - Automated deployment script

---

## 🔍 Viewing Diagrams

All architecture diagrams are written in **Mermaid** format, which is natively supported by:

- ✅ GitHub (renders automatically in `.md` files)
- ✅ VS Code (with Mermaid extension)
- ✅ Markdown Preview Enhanced (VS Code extension)
- ✅ GitLab, Notion, and other modern documentation platforms

### VS Code Setup
1. Install the "Markdown Preview Mermaid Support" extension
2. Open any `.md` file in this directory
3. Press `Cmd+Shift+V` (Mac) or `Ctrl+Shift+V` (Windows/Linux)

---

## 📝 Updating Architecture Docs

When making significant architectural changes:

1. Update relevant Mermaid diagrams in `SYSTEM_ARCHITECTURE.md`
2. Update this README if new components are added
3. Update API documentation if endpoints change
4. Create a new dated code review document in `docs/development/`
5. Update deployment scripts if infrastructure changes

---

## 🤝 Contributing

When proposing architectural changes:

1. **Document First**: Update architecture diagrams before implementing
2. **Discuss Trade-offs**: Explain why you're choosing this approach
3. **Security Review**: Consider security implications
4. **Scalability Impact**: How does it affect scaling?
5. **Cost Analysis**: Will it increase operational costs?

---

**Last Updated:** November 15, 2025
**Architecture Version:** 1.0.0
