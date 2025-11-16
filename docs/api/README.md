# API Documentation

Complete OpenAPI 3.0 specification for the Datadog CSPM Report Generator backend API.

---

## 📄 Files

- **[openapi.yaml](openapi.yaml)** - Complete OpenAPI 3.0 specification

---

## 🚀 Quick Start

### View Online (Recommended)

Upload `openapi.yaml` to any of these viewers:

1. **[Swagger Editor](https://editor.swagger.io/)** - Import file to view and test
2. **[Redoc](https://redocly.github.io/redoc/)** - Beautiful documentation
3. **[Stoplight](https://stoplight.io/)** - Interactive API documentation

### View Locally with Swagger UI

```bash
# Install swagger-ui-express (if not already installed)
npm install --save-dev swagger-ui-express js-yaml

# Add to server/index.js:
import swaggerUi from 'swagger-ui-express';
import YAML from 'js-yaml';
import fs from 'fs';

const openApiSpec = YAML.load(fs.readFileSync('./docs/api/openapi.yaml', 'utf8'));
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(openApiSpec));

# Then visit: http://localhost:3002/api-docs
```

---

## 📡 API Endpoints

### Health
- `GET /health` - Health check

### Findings
- `POST /api/findings` - Fetch CSPM findings
- `POST /api/findings/count` - Get findings count

### Keys
- `POST /api/test-keys` - Test API keys

---

## 🔑 Authentication

API keys are passed in request bodies (not headers):

```json
{
  "region": "us1",
  "apiKey": "your-32-char-api-key",
  "appKey": "your-32-char-app-key"
}
```

Default keys can be configured in `.env`:
```
DD_API_KEY=your_api_key
DD_APP_KEY=your_app_key
```

---

## 🛡️ Rate Limiting

- **API Endpoints (`/api/*`):** 50 requests / 15 minutes
- **General Endpoints:** 100 requests / 15 minutes

Rate limit info in response headers:
- `RateLimit-Limit`
- `RateLimit-Remaining`
- `RateLimit-Reset`

---

## 🌍 Supported Regions

- **us1** - api.datadoghq.com (Default)
- **us3** - api.us3.datadoghq.com
- **us5** - api.us5.datadoghq.com
- **eu1** - api.datadoghq.eu
- **ap1** - api.ap1.datadoghq.com
- **gov** - api.ddog-gov.com

---

## 📊 Example Requests

### Fetch Findings (Default Keys)

```bash
curl -X POST http://localhost:3002/api/findings \
  -H "Content-Type: application/json" \
  -d '{
    "region": "us1",
    "limit": 1000
  }'
```

### Fetch Findings (Custom Keys)

```bash
curl -X POST http://localhost:3002/api/findings \
  -H "Content-Type: application/json" \
  -d '{
    "region": "us1",
    "limit": 500,
    "apiKey": "your-api-key",
    "appKey": "your-app-key"
  }'
```

### Get Findings Count

```bash
curl -X POST http://localhost:3002/api/findings/count \
  -H "Content-Type: application/json" \
  -d '{
    "region": "us1"
  }'
```

### Test API Keys

```bash
curl -X POST http://localhost:3002/api/test-keys \
  -H "Content-Type: application/json" \
  -d '{
    "region": "us1",
    "apiKey": "your-api-key",
    "appKey": "your-app-key"
  }'
```

---

## ⚠️ Error Responses

### 400 Bad Request
```json
{
  "error": "Validation error",
  "message": "Invalid request parameters",
  "details": [
    {
      "field": "region",
      "message": "Region must be one of: us1, us3, us5, eu1, ap1, gov"
    }
  ]
}
```

### 429 Too Many Requests
```json
{
  "error": "Too many API requests",
  "message": "Please slow down your requests",
  "retryAfter": "15 minutes"
}
```

---

## 🔄 Response Formats

All responses are in JSON format.

### Success Response
```json
{
  "data": [...],
  "meta": {
    "page": {
      "total_filtered_count": 1234
    }
  }
}
```

### Error Response
```json
{
  "error": "Error type",
  "message": "Human-readable message",
  "details": "Additional details (optional)"
}
```

---

## 🧪 Testing

### Using cURL

See example requests above.

### Using Postman

1. Import `openapi.yaml` into Postman
2. Set base URL to `http://localhost:3002`
3. Use the generated collection

### Using HTTPie

```bash
# Fetch findings
http POST localhost:3002/api/findings region=us1 limit:=1000

# Test keys
http POST localhost:3002/api/test-keys region=us1
```

---

## 📖 Additional Resources

- [OpenAPI Specification](https://swagger.io/specification/)
- [Datadog API Documentation](https://docs.datadoghq.com/api/)
- [Main Project README](../../README.md)

---

**Last Updated:** November 15, 2025  
**API Version:** 1.0.0

