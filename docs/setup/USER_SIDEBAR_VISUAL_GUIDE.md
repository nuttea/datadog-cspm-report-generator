# User Sidebar - Visual Guide

## Overview

This guide provides a visual walkthrough of the user sidebar feature, showing how it looks and behaves in the application.

## Header - Before Authentication

When a user is not authenticated (or in local development without IAP):

```
┌─────────────────────────────────────────────────────────────┐
│                                                             │
│         Datadog CSPM Report Generator                       │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

No user avatar is displayed in the header.

## Header - After Authentication

When a user is authenticated via IAP:

```
┌─────────────────────────────────────────────────────────────┐
│                                                      ╭───╮  │
│         Datadog CSPM Report Generator               │JD │  │← Clickable avatar
│                                                      ╰───╯  │
└─────────────────────────────────────────────────────────────┘
```

The user's initials appear in a circular avatar in the top-right corner.

## Hover State

When hovering over the avatar:

```
┌─────────────────────────────────────────────────────────────┐
│                                                      ╭───╮  │
│         Datadog CSPM Report Generator               │JD │  │← Slightly larger
│                                                      ╰───╯  │← with glow effect
└─────────────────────────────────────────────────────────────┘
                                                        ↑
                                                    cursor: pointer
                                                    scale: 1.05
```

## Opening the Sidebar

Click the avatar to open the sidebar:

```
┌─────────────────────────────┬────────────────────────────────┐
│                             │░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░│ ← Semi-transparent
│    Main Content Area        │░░  User Profile        [X]  ░░│   overlay
│                             │░░                           ░░│
│    [Forms and controls]     │░░       ╭────────╮          ░░│
│                             │░░       │   JD   │          ░░│
│    [Tables and data]        │░░       ╰────────╯          ░░│
│                             │░░     John Doe               ░░│
│                             │░░  john.doe@example.com     ░░│
│                             │░░                           ░░│
│                             │░░───────────────────────────░░│
│                             │░░                           ░░│
│                             │░░  ✓ Authenticated via IAP  ░░│
│                             │░░                           ░░│
│                             │░░───────────────────────────░░│
│                             │░░                           ░░│
│                             │░░  🆔 User ID                ░░│
│                             │░░  accounts.google.com:... ░░│
│                             │░░                           ░░│
│                             │░░───────────────────────────░░│
│                             │░░                           ░░│
│                             │░░  ✉️ Email                  ░░│
│                             │░░  john.doe@example.com     ░░│
│                             │░░                           ░░│
│                             │░░───────────────────────────░░│
│                             │░░                           ░░│
│                             │░░  ⚡ Session               ░░│
│                             │░░  Provider: Google Cloud   ░░│
│                             │░░  Status: Active           ░░│
│                             │░░                           ░░│
└─────────────────────────────┴────────────────────────────────┘
                               ↑
                        320px width sidebar
```

## Sidebar Components Breakdown

### 1. Header Section

```
╔═══════════════════════════════╗
║  User Profile           [X]   ║ ← Close button
╚═══════════════════════════════╝
```

- Title: "User Profile"
- Close button (X) on the right
- Border bottom with purple accent

### 2. Avatar & Identity

```
     ╭────────╮
     │   JD   │  ← Large circular avatar
     ╰────────╯     with gradient background
   
    John Doe        ← User's full name
john.doe@example.com ← User's email
```

- Avatar: 80x80px circular
- Background: Purple gradient
- Initials: First 2 letters of name
- Font: Bold for name, lighter for email

### 3. Authentication Status

```
┌───────────────────────────┐
│  ✓ Authenticated via IAP  │ ← Green checkmark
│  ● Active                  │ ← Pulsing dot
└───────────────────────────┘
```

- Green checkmark icon
- Pulsing green dot animation
- Shows authentication method

### 4. User ID Card

```
┌───────────────────────────┐
│  🆔 User ID                │
│  accounts.google.com:     │
│  1234567890123456789      │
└───────────────────────────┘
```

- Icon: ID card
- Monospace font for ID
- Word-wrap for long IDs
- Purple accent color

### 5. Email Card

```
┌───────────────────────────┐
│  ✉️ Email                  │
│  john.doe@example.com     │
└───────────────────────────┘
```

- Icon: Email envelope
- Email address with word-wrap
- Purple accent color

### 6. Session Info Card

```
┌───────────────────────────┐
│  ⚡ Session               │
│  Provider: Google Cloud   │
│  Status: Active           │
└───────────────────────────┘
```

- Icon: Lightning bolt
- Provider information
- Session status with color coding

### 7. Footer

```
┌───────────────────────────┐
│  Secured by Google Cloud  │
│  Identity-Aware Proxy     │
└───────────────────────────┘
```

- Gradient background
- Small text
- Bottom alignment

## Closing the Sidebar

### Method 1: Close Button

Click the [X] button in the header:

```
User Profile    [X]  ← Click here
                 ↑
```

### Method 2: Click Outside

Click anywhere on the semi-transparent overlay:

```
┌─────────────────────────┬─────────┐
│                         │░░░░░░░░░│
│    Click here  ← →      │░░ Side │░│
│    to close             │░░ bar  │░│
│                         │░░░░░░░░░│
└─────────────────────────┴─────────┘
```

## Animations

### Opening Animation

```
Frame 1 (0ms):     [Sidebar off-screen]
Frame 2 (100ms):   [Sliding in ───→]
Frame 3 (200ms):   [Almost visible ──→]
Frame 4 (300ms):   [Fully visible ────→]

Easing: ease-in-out
Duration: 300ms
```

### Closing Animation

```
Frame 1 (0ms):     [Fully visible]
Frame 2 (100ms):   [Sliding out ←───]
Frame 3 (200ms):   [Almost hidden ←──]
Frame 4 (300ms):   [Hidden ←────]

Easing: ease-in-out
Duration: 300ms
```

### Overlay Fade

```
Opening:  opacity: 0 → 1 (300ms)
Closing:  opacity: 1 → 0 (300ms)
```

## Color Scheme

### Background Colors

```
Sidebar Background:    Linear gradient
                      #1e293b (navy) → #0f172a (dark slate)

Card Background:      rgba(255, 255, 255, 0.05)
                      (Semi-transparent white)

Border Color:         rgba(99, 44, 166, 0.2)
                      (Datadog purple at 20% opacity)
```

### Text Colors

```
Primary Text:         #ffffff (white)
Secondary Text:       #cbd5e1 (slate-300)
Tertiary Text:        #94a3b8 (slate-400)
```

### Accent Colors

```
Purple (primary):     #632CA6 (Datadog purple)
Green (status):       #4ade80 (green-400)
```

## Responsive Behavior

### Desktop (> 1024px)

```
┌──────────────────────────┬────────────┐
│                          │            │
│     Main Content         │  Sidebar   │
│     (Full width)         │  (320px)   │
│                          │            │
└──────────────────────────┴────────────┘
```

### Tablet (768px - 1024px)

```
┌────────────────────┬────────────┐
│                    │            │
│   Main Content     │  Sidebar   │
│   (Responsive)     │  (320px)   │
│                    │            │
└────────────────────┴────────────┘
```

### Mobile (< 768px)

```
┌─────────────┐
│  Sidebar    │
│  (320px)    │
│  [Overlay]  │
│             │
│             │
│             │
│             │
└─────────────┘

Main content hidden behind overlay
```

## Accessibility Features

### Keyboard Navigation

```
Tab Order:
1. [X] Close button ───────→ Tab
2. (Sidebar content is read)
3. Outside content ←─────── Shift+Tab
```

### Screen Reader Support

```
<button aria-label="Close sidebar">
  [X]
</button>

<div role="dialog" aria-labelledby="sidebar-title">
  <h2 id="sidebar-title">User Profile</h2>
  ...
</div>
```

### Focus Indicators

```
Default State:     [X]
Focused State:     [X]  ← Purple ring
                    ↑
                focus:ring-2
                focus:ring-datadog-purple
```

## States

### Loading State

```
┌───────────────────────────┐
│  User Profile       [X]   │
├───────────────────────────┤
│                           │
│       ╭────────╮          │
│       │  ...   │  ← Loading spinner
│       ╰────────╯          │
│     Loading...            │
│                           │
└───────────────────────────┘
```

### Error State

```
┌───────────────────────────┐
│  User Profile       [X]   │
├───────────────────────────┤
│                           │
│  ⚠️ Failed to load user   │
│     information           │
│                           │
│  [Retry]                  │
│                           │
└───────────────────────────┘
```

### Empty State (No User)

```
┌───────────────────────────┐
│  User Profile       [X]   │
├───────────────────────────┤
│                           │
│  ℹ️ Not authenticated      │
│                           │
│  Please log in via IAP    │
│                           │
└───────────────────────────┘
```

## Example User Data

### Production (with IAP)

```json
{
  "authenticated": true,
  "user": {
    "id": "accounts.google.com:112345678901234567890",
    "name": "John Doe",
    "email": "john.doe@example.com"
  }
}
```

Displays as:

```
Avatar: [JD]
Name: John Doe
Email: john.doe@example.com
ID: accounts.google.com:112345678901234567890
```

### Local Development (no IAP)

```json
{
  "authenticated": false
}
```

Displays as:

```
(No avatar in header)
(Sidebar not available)
```

## Best Practices

### When to Use

✅ **Use the sidebar to**:
- View full user details
- Check authentication status
- Verify logged-in identity
- Display session information

❌ **Don't use the sidebar for**:
- User settings (future feature)
- Logout functionality (future feature)
- Profile editing (future feature)
- Navigation (use main menu)

### User Experience Tips

1. **Keep it simple**: Show only essential information
2. **Clear hierarchy**: Use card-based layout for scanability
3. **Visual feedback**: Hover effects and animations
4. **Easy to close**: Multiple ways to dismiss
5. **Accessible**: Keyboard and screen reader support

## Comparison

### Before Implementation

```
┌─────────────────────────────────────┐
│  Datadog CSPM...           [??]     │ ← Small, unclear
└─────────────────────────────────────┘
```

Problems:
- Limited space for user info
- No detailed profile view
- Unclear authentication status

### After Implementation

```
┌─────────────────────────────────────┐
│  Datadog CSPM...           [JD]  ←  │ ← Click to open
└─────────────────────────────────────┘
                                  │
                                  ↓
                        ┌─────────────────┐
                        │  User Profile   │
                        │  [Full details] │
                        └─────────────────┘
```

Benefits:
- Comprehensive user information
- Professional, modern design
- Clear authentication indicators
- Better user experience

## Related Documentation

- [User Sidebar Setup](./USER_SIDEBAR.md)
- [IAP User Tracking](./IAP_USER_TRACKING.md)
- [Implementation Changelog](../changelog/USER_SIDEBAR_ADDED.md)

## Summary

The user sidebar provides a professional, accessible way to display user authentication information from Google Cloud IAP. With its modern design, smooth animations, and comprehensive information display, it enhances the overall user experience of the application.

---

*Visual guide created: November 16, 2024*

