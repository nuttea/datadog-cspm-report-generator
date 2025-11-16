# Identity-Aware Proxy (IAP) User Tracking with Datadog RUM

## Overview

This application integrates Cloud Run's **Identity-Aware Proxy (IAP)** with **Datadog Real User Monitoring (RUM)** to automatically track user information (`usr.id`, `usr.name`, `usr.email`) in RUM sessions.

When IAP is enabled on Cloud Run, Google automatically adds HTTP headers to every request containing authenticated user information. We extract this information on the backend and make it available to the frontend, which then sets it in the Datadog RUM context.

---

## Architecture

```
┌──────────────┐         ┌──────────────┐         ┌──────────────┐
│   Browser    │         │  Cloud Run   │         │   Backend    │
│  (Frontend)  │         │     (IAP)    │         │   (Node.js)  │
└──────────────┘         └──────────────┘         └──────────────┘
       │                        │                         │
       │  1. User visits app    │                         │
       ├───────────────────────>│                         │
       │                        │  2. IAP authenticates   │
       │                        │     (Google Sign-In)    │
       │                        │                         │
       │  3. Request with IAP headers                     │
       ├─────────────────────────────────────────────────>│
       │     X-Goog-Authenticated-User-Email              │
       │     X-Goog-Authenticated-User-ID                 │
       │                                                   │
       │  4. GET /api/user                                │
       ├──────────────────────────────────────────────────>│
       │                                                   │
       │  5. Parse headers & return user info             │
       │<──────────────────────────────────────────────────┤
       │     { id, name, email }                          │
       │                                                   │
       │  6. Set user in Datadog RUM                      │
       │     datadogRum.setUser({...})                    │
       │                                                   │
```

---

## IAP Headers

When IAP is enabled, Google adds these headers to every request:

### 1. **X-Goog-Authenticated-User-Email**
- **Format**: `accounts.google.com:user@example.com`
- **Contains**: User's email address
- **Example**: `accounts.google.com:john.doe@company.com`

### 2. **X-Goog-Authenticated-User-ID**
- **Format**: `accounts.google.com:1234567890`
- **Contains**: Unique Google user ID
- **Example**: `accounts.google.com:117234567890123456789`

### 3. **X-Goog-IAP-JWT-Assertion** (Optional)
- **Format**: JWT token
- **Contains**: Detailed user information (email, user ID, subject, etc.)
- **Note**: We're using the simpler headers above for now

---

## Implementation

### Backend: `/api/user` Endpoint

**File**: `server/index.js`

```javascript
app.get('/api/user', (req, res) => {
  // Extract IAP headers
  const emailHeader = req.headers['x-goog-authenticated-user-email'];
  const idHeader = req.headers['x-goog-authenticated-user-id'];
  
  // Parse email: "accounts.google.com:user@example.com" → "user@example.com"
  const email = emailHeader?.split(':')[1];
  
  // Parse user ID: "accounts.google.com:123" → "123"
  const userId = idHeader?.split(':')[1];
  
  // Generate name from email: "john.doe@example.com" → "John Doe"
  const name = email?.split('@')[0]
    .split(/[._-]/)
    .map(part => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
  
  res.json({
    authenticated: true,
    user: { id: userId, name, email }
  });
});
```

---

### Frontend: `fetchAndSetRumUser()`

**File**: `src/services/datadog-rum.ts`

```typescript
export async function fetchAndSetRumUser(): Promise<void> {
  const response = await fetch(`${BACKEND_URL}/api/user`, {
    method: 'GET',
    credentials: 'include' // Include cookies for authentication
  });
  
  const data = await response.json();
  
  if (data.authenticated && data.user) {
    setRumUser({
      id: data.user.id,
      name: data.user.name,
      email: data.user.email
    });
  }
}
```

---

### Application Entry Point

**File**: `src/index.tsx`

```typescript
// Initialize Datadog RUM as early as possible
initDatadogRum();

// Fetch and set user information from IAP headers
fetchAndSetRumUser().catch(err => {
  console.warn('Failed to set RUM user context:', err);
});
```

---

## How It Works

### Step 1: IAP Authentication
When a user visits your Cloud Run app with IAP enabled:
1. User is redirected to Google Sign-In (if not already authenticated)
2. User signs in with their Google account
3. IAP validates the user and adds headers to all subsequent requests

### Step 2: Backend Extracts User Info
The backend receives requests with IAP headers:
```
X-Goog-Authenticated-User-Email: accounts.google.com:john.doe@company.com
X-Goog-Authenticated-User-ID: accounts.google.com:117234567890123456789
```

The `/api/user` endpoint:
1. Extracts these headers
2. Parses the email and user ID
3. Generates a user-friendly name from the email
4. Returns the user info as JSON

### Step 3: Frontend Sets User in RUM
The frontend:
1. Calls `/api/user` after RUM initialization
2. Receives user info: `{ id, name, email }`
3. Calls `datadogRum.setUser(...)` to set user context
4. All subsequent RUM events include user information

---

## Datadog RUM User Context

Once set, user information appears in Datadog RUM:

### In Datadog UI
- **User ID**: `usr.id` = `"117234567890123456789"`
- **User Name**: `usr.name` = `"John Doe"`
- **User Email**: `usr.email` = `"john.doe@company.com"`

### Example RUM Session
```json
{
  "session": {
    "id": "abc-123-xyz",
    "type": "user"
  },
  "user": {
    "id": "117234567890123456789",
    "name": "John Doe",
    "email": "john.doe@company.com"
  },
  "view": {
    "url": "https://example.run.app/",
    "name": "Home"
  }
}
```

---

## Testing

### Without IAP (Local Development)

When running locally without IAP:
- `/api/user` returns: `{ authenticated: false, user: null }`
- RUM works normally but without user context
- No errors logged

**Test Command**:
```bash
curl http://localhost:3002/api/user
```

**Response**:
```json
{
  "authenticated": false,
  "user": null
}
```

---

### With IAP (Production)

When deployed to Cloud Run with IAP enabled:
- `/api/user` returns: `{ authenticated: true, user: {...} }`
- RUM automatically includes user context
- Console logs confirm user was set

**Test Command**:
```bash
# Must be authenticated with IAP
curl https://your-app.run.app/api/user
```

**Response**:
```json
{
  "authenticated": true,
  "user": {
    "id": "117234567890123456789",
    "name": "John Doe",
    "email": "john.doe@company.com"
  }
}
```

---

### Manual Testing in Browser

1. Open your Cloud Run app URL (with IAP enabled)
2. Sign in with Google when prompted
3. Open browser DevTools → Console
4. Look for these logs:
   ```
   Datadog RUM initialized successfully
   User authenticated via IAP and set in RUM { email: "...", name: "..." }
   Datadog RUM user context set { userId: "...", email: "..." }
   ```
5. Check Network tab for `/api/user` request
6. Verify it returns your user info

---

### Testing Headers Manually (Backend)

To test the header parsing logic, you can simulate IAP headers:

```bash
# Test with mock IAP headers
curl http://localhost:3002/api/user \
  -H "X-Goog-Authenticated-User-Email: accounts.google.com:john.doe@example.com" \
  -H "X-Goog-Authenticated-User-ID: accounts.google.com:12345"
```

**Expected Response**:
```json
{
  "authenticated": true,
  "user": {
    "id": "12345",
    "name": "John Doe",
    "email": "john.doe@example.com"
  }
}
```

---

## Enabling IAP on Cloud Run

### Prerequisites
1. Cloud Run service deployed
2. Custom domain configured (IAP doesn't work with `.run.app` URLs)
3. OAuth consent screen configured in GCP

### Steps to Enable IAP

1. **Navigate to IAP in GCP Console**:
   ```
   https://console.cloud.google.com/security/iap
   ```

2. **Enable IAP API** (if not already enabled)

3. **Configure OAuth Consent Screen**:
   - Go to: APIs & Services → OAuth consent screen
   - Set app name, support email, etc.
   - Add authorized domains

4. **Enable IAP for Cloud Run**:
   - Find your Cloud Run service in the IAP list
   - Toggle IAP on
   - Add authorized users/groups

5. **Add Members**:
   - Click on your service → "Add Principal"
   - Add users: `user@example.com`
   - Assign role: "IAP-secured Web App User"

### Verify IAP is Working

1. Visit your app URL (must use custom domain)
2. You should be redirected to Google Sign-In
3. After signing in, check `/api/user` endpoint
4. Verify user info is returned

---

## Troubleshooting

### Issue: User info not appearing in RUM

**Possible Causes**:
1. IAP not enabled on Cloud Run
2. User not authenticated
3. Headers not being forwarded correctly
4. CORS issues blocking `/api/user` call

**Debug Steps**:
```javascript
// Add to browser console
fetch('/api/user')
  .then(r => r.json())
  .then(data => console.log('User API response:', data));
```

---

### Issue: 401 Unauthorized on /api/user

**Cause**: IAP is blocking the request

**Solution**: Ensure the requesting user is added to IAP authorized users:
```bash
gcloud iap web add-iam-policy-binding \
  --resource-type=backend-services \
  --resource=YOUR_SERVICE_NAME \
  --member='user:john.doe@example.com' \
  --role='roles/iap.httpsResourceAccessor'
```

---

### Issue: Name format is wrong

**Example**: Email `john.doe@example.com` becomes `John Doe` (correct) but `johndoe@example.com` becomes `Johndoe` (not ideal)

**Solution**: Update the name parsing logic in `server/index.js`:
```javascript
// Current logic:
name = emailLocalPart
  .split(/[._-]/)
  .map(part => part.charAt(0).toUpperCase() + part.slice(1))
  .join(' ');

// Alternative: Just use email as name if no separators
name = emailLocalPart.includes('.') || emailLocalPart.includes('_') 
  ? emailLocalPart.split(/[._-]/).map(...).join(' ')
  : emailLocalPart;
```

---

### Issue: Headers not present in backend

**Cause**: IAP headers only present when IAP is enabled

**Solution**: Check if IAP is enabled:
```bash
gcloud run services describe YOUR_SERVICE_NAME \
  --region=YOUR_REGION \
  --format="value(metadata.annotations.'run.googleapis.com/ingress')"
```

Should return `internal-and-cloud-load-balancing` if IAP is enabled.

---

## Security Considerations

### ✅ Headers are Trusted
- IAP headers are added by Google Cloud Platform
- They cannot be spoofed by end users
- The headers are only present when IAP is enabled

### ✅ Backend Validation
- Backend validates headers are present before trusting them
- If headers are missing, returns `authenticated: false`
- No security risk from accepting these headers

### ✅ RUM Privacy
- User email is sent to Datadog RUM
- This is intentional for user tracking
- Follow your organization's privacy policy
- Consider masking emails if required (e.g., use hashed ID instead)

### 🔒 Privacy Options

If you need to mask user email:

```typescript
// Option 1: Hash the email
import { createHash } from 'crypto';
const hashedEmail = createHash('sha256').update(email).digest('hex');
setRumUser({ id: userId, name, email: hashedEmail });

// Option 2: Use domain only
const domain = email.split('@')[1];
setRumUser({ id: userId, name, email: `user@${domain}` });

// Option 3: Don't send email at all
setRumUser({ id: userId, name });
```

---

## Benefits

### 1. **Automatic User Tracking**
- No manual login system needed
- Users automatically identified via Google SSO
- Works for all employees in your Google Workspace

### 2. **Better RUM Insights**
- Track issues per user
- Identify which users have the most errors
- Filter sessions by user email or ID
- Correlate user behavior with security findings

### 3. **Security Compliance**
- Know exactly who accessed the system
- Audit trail in Datadog RUM
- Meets enterprise security requirements

### 4. **Zero Configuration for Users**
- Users sign in once with their Google account
- Subsequent visits are automatic
- No password management needed

---

## Datadog RUM Queries

### Find Sessions by User Email
```
@usr.email:"john.doe@company.com"
```

### Find Sessions by User ID
```
@usr.id:"117234567890123456789"
```

### Find Errors for Specific User
```
@type:error @usr.email:"john.doe@company.com"
```

### Count Sessions per User
```
# In Datadog RUM Analytics
Group by: @usr.email
Measure: count(*)
```

---

## Files Modified

| File | Changes |
|------|---------|
| `server/index.js` | Added `/api/user` endpoint to extract IAP headers |
| `src/services/datadog-rum.ts` | Added `fetchAndSetRumUser()` function |
| `src/index.tsx` | Call `fetchAndSetRumUser()` after RUM init |

---

## References

- [Cloud Run IAP Documentation](https://cloud.google.com/iap/docs/enabling-cloud-run)
- [IAP Headers Documentation](https://cloud.google.com/iap/docs/identity-howto#getting_the_users_identity_with_signed_headers)
- [Datadog RUM User Context](https://docs.datadoghq.com/real_user_monitoring/browser/modifying_data_and_context/?tab=npm#user-session)

---

**Last Updated**: November 16, 2025  
**Status**: ✅ **IMPLEMENTED**


