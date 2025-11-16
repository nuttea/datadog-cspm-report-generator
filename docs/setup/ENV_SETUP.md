# Environment Variables Setup

Create a `.env` file in the root directory with the following variables:

```bash
# Datadog API Keys (for backend server - OPTIONAL)
# Backend will use these as default keys
# Get your keys from: https://app.datadoghq.com/organization-settings/
DD_API_KEY=your_datadog_api_key_here
DD_APP_KEY=your_datadog_application_key_here

# Google Gemini API Key (for AI report generation - REQUIRED)
# Get your key from: https://aistudio.google.com/app/apikey
GEMINI_API_KEY=your_gemini_api_key_here

# Backend Server Configuration
BACKEND_PORT=3002
FRONTEND_URL=http://localhost:3001

# Node Environment
NODE_ENV=development
```

## Quick Setup

```bash
# Copy example to .env
cat << EOF > .env
DD_API_KEY=your_datadog_api_key_here
DD_APP_KEY=your_datadog_application_key_here
GEMINI_API_KEY=your_gemini_api_key_here
BACKEND_PORT=3002
FRONTEND_URL=http://localhost:3001
NODE_ENV=development
EOF

# Replace with your actual keys
nano .env  # or use your preferred editor
```

## Key Details

###  Datadog API Keys (Optional for Backend)

- **DD_API_KEY**: Your Datadog API key
- **DD_APP_KEY**: Your Datadog Application key with `security_monitoring_findings_read` scope

**If NOT provided:**
- Users must enter their own API keys in the frontend
- Backend will not have default keys

**If provided:**
- Backend uses these as default keys
- Users can optionally override with their own keys

### Google Gemini API Key (Required)

- **GEMINI_API_KEY**: Required for AI report generation
- Get from: https://aistudio.google.com/app/apikey

### Backend Configuration

- **BACKEND_PORT**: Port for backend API server (default: 3002)
- **FRONTEND_URL**: Frontend URL for CORS configuration (default: http://localhost:3001)
- **NODE_ENV**: Environment mode (development/production)

## Security Notes

- ⚠️ Never commit `.env` file to Git
- ⚠️ `.env` is already in `.gitignore`
- ⚠️ Use different keys for development and production
- ⚠️ Rotate keys regularly
- ✅ Backend keys are NOT exposed to browser
- ✅ API calls go through backend proxy

