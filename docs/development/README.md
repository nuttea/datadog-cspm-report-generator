# Development Documentation

Welcome to the development documentation for the Datadog CSPM Report Generator.

---

## 📚 Documentation Index

### Code Quality & Review
- **[Code Quality Review 2025](CODE_QUALITY_REVIEW_2025.md)** - Comprehensive code analysis
  - Overall score: 9.2/10 (A)
  - Detailed category breakdowns
  - Recommendations and priorities
  
- **[Code Quality Update Summary](../../CODE_QUALITY_UPDATE_SUMMARY.md)** - Recent improvements
  - +1.2 point improvement
  - Major achievements
  - Before/after comparison

- **[Quality Quick Reference](../../QUALITY_QUICK_REFERENCE.md)** - Quick reference card
  - Score summary
  - Priority improvements
  - Quick commands

### Testing
- **[Testing Guide](TESTING_GUIDE.md)** - Complete testing documentation
  - How to write tests
  - Running tests
  - Best practices
  - Troubleshooting

- **[Testing Implementation](../../TESTING_IMPLEMENTATION_COMPLETE.md)** - Implementation details
  - Test infrastructure
  - Test coverage
  - Setup guide

- **[Testing Summary](../../TESTING_SUMMARY.md)** - Quick overview
  - Test statistics
  - Running tests
  - Key features

### Architecture
- **[Project Structure](PROJECT_STRUCTURE.md)** - Codebase organization
  - Directory structure
  - File organization
  - Module responsibilities

---

## 🎯 Quick Links

### For Developers
- [Getting Started](../getting-started/README.md)
- [Testing Guide](TESTING_GUIDE.md)
- [Code Quality Review](CODE_QUALITY_REVIEW_2025.md)

### For Reviewers
- [Quality Quick Reference](../../QUALITY_QUICK_REFERENCE.md)
- [Code Quality Update](../../CODE_QUALITY_UPDATE_SUMMARY.md)

### For DevOps
- [Deployment Guide](../deployment/README.md)
- [Cloud Run Deployment](../deployment/CLOUD_RUN_ALB_DEPLOYMENT.md)

---

## 📊 Current Status

| Metric | Value | Status |
|--------|-------|--------|
| **Overall Code Quality** | 9.2/10 (A) | ✅ Excellent |
| **Test Infrastructure** | Ready | ✅ Implemented |
| **Security Score** | 9.5/10 | ✅ Hardened |
| **Documentation** | 9.8/10 | ✅ Comprehensive |
| **Production Ready** | Yes | ✅ Approved |

---

## 🚀 Development Commands

```bash
# Start development
npm run dev:all          # Frontend + Backend
npm run dev             # Frontend only
npm run backend         # Backend only

# Testing
npm test                # Run tests (watch mode)
npm run test:run        # Run once
npm run test:coverage   # With coverage
npm run test:ui         # Web UI

# Build
npm run build           # Production build
npm run preview         # Preview build

# Code Quality
npm run build           # Type checking
```

---

## 🔧 Development Workflow

### 1. Before Starting
- [ ] Pull latest code
- [ ] Install dependencies: `npm install`
- [ ] Check environment: `.env` file exists
- [ ] Start servers: `npm run dev:all`

### 2. During Development
- [ ] Write tests for new features
- [ ] Follow TypeScript best practices
- [ ] Add error handling
- [ ] Update documentation
- [ ] Run tests: `npm test`

### 3. Before Committing
- [ ] Run tests: `npm run test:run`
- [ ] Build succeeds: `npm run build`
- [ ] Update documentation if needed
- [ ] Review code quality

### 4. Code Review Checklist
- [ ] Tests pass
- [ ] No type errors
- [ ] Error handling implemented
- [ ] Documentation updated
- [ ] Security reviewed

---

## 📈 Quality Standards

### Code Quality Requirements
- **TypeScript:** Full type safety, no `any`
- **Testing:** Unit tests for services, integration tests for features
- **Documentation:** Update relevant docs with changes
- **Security:** XSS protection, input validation, error handling
- **Performance:** Consider caching, optimization

### Testing Requirements
- **Unit Tests:** All services and utilities
- **Component Tests:** Critical UI components
- **Integration Tests:** Key user workflows
- **Coverage:** Target 80%+ for critical paths

### Documentation Requirements
- **Code Comments:** JSDoc for public functions
- **README Updates:** For new features
- **API Changes:** Document breaking changes
- **Examples:** Provide usage examples

---

## 🐛 Troubleshooting

### Common Issues

#### Tests Not Running
```bash
# Install dependencies
npm install --legacy-peer-deps

# Clear cache
rm -rf node_modules package-lock.json
npm install --legacy-peer-deps
```

#### Build Failures
```bash
# Check TypeScript errors
npm run build

# Clean build
rm -rf dist
npm run build
```

#### API Errors
```bash
# Check .env file
cat .env

# Verify backend is running
curl http://localhost:3002/health
```

---

## 📞 Resources

### Internal Documentation
- [Architecture Docs](../architecture/README.md)
- [Deployment Docs](../deployment/README.md)
- [Testing Docs](../testing/README.md)
- [Troubleshooting](../troubleshooting/README.md)

### External Resources
- [Vitest Documentation](https://vitest.dev/)
- [React Testing Library](https://testing-library.com/)
- [TypeScript Handbook](https://www.typescriptlang.org/docs/)
- [Vite Guide](https://vitejs.dev/guide/)

---

## 🎉 Achievements

✅ **Production Ready** - Code quality: A (9.2/10)  
✅ **Security Hardened** - Score: 9.5/10  
✅ **Test Infrastructure** - Ready for expansion  
✅ **Comprehensive Documentation** - 54 markdown files  
✅ **Cloud Run Deployment** - Fully configured  

---

**Last Updated:** November 15, 2025  
**Maintained By:** Development Team
