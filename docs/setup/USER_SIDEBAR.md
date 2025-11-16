# User Sidebar Implementation

## Overview

The User Sidebar provides a comprehensive view of user information from Google Cloud Identity-Aware Proxy (IAP) authentication.

## Features

### Visual Design
- **Slide-in panel**: Appears from the right side of the screen
- **Modern UI**: Gradient background with Datadog purple theme
- **Backdrop blur**: Semi-transparent overlay when sidebar is open
- **Smooth animations**: Transitions for opening/closing

### User Information Display

1. **User Avatar**
   - Large circular avatar with user initials
   - Gradient background (purple theme)
   - Displays first 2 initials from user's name

2. **Authentication Status**
   - Green indicator showing "Authenticated via IAP"
   - Real-time session status

3. **User Details**
   - **User ID**: Complete Google account identifier
   - **Email**: User's authenticated email address
   - **Name**: Display name from IAP headers

4. **Session Information**
   - Provider: Google Cloud IAP
   - Status: Active/Inactive indicator

## Implementation

### Components

**UserSidebar.tsx**
- Main sidebar component
- Props:
  - `user`: User information object
  - `isOpen`: Boolean to control visibility
  - `onClose`: Function to close sidebar

**Modified App.tsx**
- Added sidebar state management
- Integrated sidebar into main layout
- Made user profile avatar clickable to open sidebar

### User Flow

1. User authenticates via Google Cloud IAP
2. IAP headers are extracted by backend (`/api/user` endpoint)
3. Frontend fetches user info on mount
4. User avatar appears in top-right corner of app
5. Clicking avatar opens detailed sidebar
6. Clicking outside or close button closes sidebar

## Usage

### Opening the Sidebar

Click the user avatar in the top-right corner of the application:

```tsx
{user && (
  <button onClick={() => setIsSidebarOpen(true)}>
    <UserProfileCompact user={user} />
  </button>
)}
```

### Closing the Sidebar

- Click the X button in sidebar header
- Click outside the sidebar (on the overlay)
- Press ESC key (future enhancement)

## Technical Details

### State Management

```typescript
// Sidebar state
const [isSidebarOpen, setIsSidebarOpen] = useState(false);

// User info from IAP
const [user, setUser] = useState<{ 
  id?: string; 
  name?: string; 
  email?: string 
} | null>(null);
```

### Styling

- **Positioning**: Fixed, right-aligned
- **Width**: 320px (80 Tailwind units)
- **Z-index**: 50 (sidebar), 40 (overlay)
- **Colors**: Datadog purple accent, navy background
- **Transitions**: 300ms ease-in-out

### Accessibility

- ARIA labels for buttons
- Keyboard navigation support
- Screen reader friendly
- Focus management

## IAP Headers Used

The backend extracts these headers:
- `x-goog-authenticated-user-email`
- `x-goog-authenticated-user-id`

See [IAP_USER_TRACKING.md](./IAP_USER_TRACKING.md) for more details.

## Integration with Datadog RUM

User information is automatically sent to Datadog RUM:

```typescript
setRumUser({
  id: data.user.id,
  name: data.user.name,
  email: data.user.email
});
```

This enables:
- User-specific session tracking
- Error attribution to specific users
- User journey analysis
- Support debugging by user

## Future Enhancements

- [ ] User preferences/settings
- [ ] Recent activity history
- [ ] Session management (logout button)
- [ ] User role/permissions display
- [ ] Keyboard shortcuts (ESC to close)
- [ ] Animations for opening/closing
- [ ] User avatar upload/customization
- [ ] Dark/light mode toggle

## Testing

### Local Testing

1. Start the application:
   ```bash
   npm run dev:all
   ```

2. Navigate to `http://localhost:5173`

3. User info will show as "unauthenticated" locally

### Production Testing

1. Deploy to Cloud Run with IAP enabled
2. Access the application through IAP
3. User info will be populated from IAP headers

### Test Script

```bash
# Test IAP headers locally (simulated)
./scripts/test-iap-headers.sh
```

## Troubleshooting

### Sidebar Not Opening

1. Check that user object is populated:
   ```javascript
   console.log('User:', user);
   ```

2. Verify IAP headers are present (production only):
   ```bash
   curl https://your-app.run.app/api/user
   ```

3. Check browser console for errors

### User Info Not Displaying

1. Verify backend `/api/user` endpoint is working:
   ```bash
   curl http://localhost:3002/api/user
   ```

2. Check that IAP is properly configured in Cloud Run

3. Review backend logs for IAP header extraction errors

### Styling Issues

1. Ensure Tailwind classes are properly applied
2. Check z-index stacking context
3. Verify viewport width supports sidebar (min 320px)

## Related Documentation

- [IAP User Tracking](./IAP_USER_TRACKING.md)
- [Datadog RUM Setup](./DATADOG_RUM_SETUP.md)
- [Component Architecture](../architecture/SYSTEM_ARCHITECTURE.md)

## References

- [Google Cloud IAP Documentation](https://cloud.google.com/iap/docs)
- [Datadog RUM User Context](https://docs.datadoghq.com/real_user_monitoring/browser/modifying_data_and_context/)
- [React Hooks Guide](https://react.dev/reference/react)

