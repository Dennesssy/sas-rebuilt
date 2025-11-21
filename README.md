# SAS Rebuilt - Architecture & Deployment Guide

This is the rebuilt Senior Agent Success (SAS) application with a modular backend and a Vite frontend. The project is organized for straightforward development and deployment, but a few integrations and production hardening items remain intentionally unimplemented (see the TODOs below).

## Improvements and Current Status

The README below documents improvements that are implemented, partially implemented, or still TODO. Where the code has partial or TODO items, that is flagged so you can prioritize what to finish before production.

### Frontend
- Implemented: Form submission to backend with structured success & error handling
- Implemented: Loading states and basic success/error toasts
- Implemented: `Vite` env files for dev/production configuration
- Implemented: DOMPurify for input sanitization
- Implemented: Touch-enabled signature canvas
- Implemented: JWT role-based UI rendering (RBAC-aware frontend)
- Partial / TODO: Accessibility (ARIA, keyboard navigation), full test coverage, and some UI polish

### Backend
- Implemented: Modular Express routes (auth, leads) and a middleware stack (CORS, JSON body parsing, rate limiting, global error handler)
- Implemented: Input validation on the `POST /api/leads/capture` endpoint
- Implemented: Basic JWT helpers (createToken, verifyToken) and role middleware
- Partial: Security hardening (helmet for headers, structured logging, and robust environment validation are recommended but not present in all files)
- TODO: Persistent lead storage (Grist integration – the `leads` route currently returns a mock/console log). Add Grist or a database to persist leads for real deployments.
- TODO: Session store (Redis) if cookie-based sessions are desired and CSRF protections if cookies are used for auth
- TODO: Structured logging and a proper logging library (pino/winston) instead of `console.log`

### Housekeeping
- Note: There are two lead route files in `backend/src/routes` (`lead.routes.js` and `leads.js`). Only `leads.js` is mounted in `server.js`; `lead.routes.js` is leftover and can be removed or consolidated into `leads.js` to avoid confusion.
- Tests: No unit / integration tests are included for the server or frontend. Add Jest (backend) and react-testing-library (frontend) and configure CI to run tests.

## Project Structure

```
sas-rebuilt/
├── frontend/                 # React Vite application
│   ├── src/
│   │   ├── components/      # React components
│   │   │   ├── RegistrationForm.jsx    # Main form with all fixes
│   │   │   └── SignatureCanvas.jsx     # Touch-enabled signature
│   │   ├── store/           # Zustand stores
│   │   │   ├── formStore.js            # Form state management
│   │   │   └── authStore.js            # Auth + RBAC logic
│   │   ├── services/        # API clients
│   │   │   └── api.js                  # Error-handling HTTP client
│   │   └── App.jsx
│   ├── .env.development      # Dev API URL
│   ├── .env.production       # Prod API URL
│   ├── vite.config.js
│   └── package.json
│
└── backend/                  # Express.js server
    ├── src/
    │   ├── middleware/      # Middleware functions
    │   │   ├── errorHandler.js         # Global error handling
    │   │   └── auth.js                 # JWT + RBAC middleware
    │   ├── routes/          # API routes
    │   │   ├── auth.js                 # /api/auth/* routes
    │   │   └── leads.js                # /api/leads/* routes
    │   └── server.js        # Express app setup
    ├── .env.example         # Environment template
    └── package.json
```

## Installation

### Backend Setup
```bash
cd sas-rebuilt/backend
npm install
cp .env.example .env
npm run dev
```

Backend runs on `http://localhost:3001`

### Frontend Setup
```bash
cd sas-rebuilt/frontend
npm install
npm run dev
```

Frontend runs on `http://localhost:5173`

## Key Features

### 1. Form Submission with Error Handling
```javascript
// Frontend properly handles response
const response = await apiClient.captureLead({
  email, firstName, lastName, phone, signature, ...
});

if (response.success) {
  // Show success message
  setSuccess();
} else {
  // Show error message
  setError(response.error);
}
```

### 2. Environment-Based Configuration
```javascript
// Uses VITE_API_URL from .env files
const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001';
```

### 3. Input Sanitization (XSS Prevention)
```javascript
const sanitized = DOMPurify.sanitize(input, { ALLOWED_TAGS: [] });
```

### 4. Touch-Enabled Signature Canvas
```javascript
// Works with both mouse and touch events
canvas.addEventListener('touchstart', handleTouchStart);
canvas.addEventListener('mousemove', handleMouseMove);
```

### 5. RBAC with JWT
```javascript
// Frontend decodes JWT and checks roles
const decoded = decodeJWT(token);
const canAccess = hasRole('admin'); // Role-based checks

// Backend enforces authorization
app.use('/api/admin', requireRole(['admin']));
```

### 6. State Management with Zustand
```javascript
// Form state persisted to localStorage
const { formData, updateField, loading, error } = useFormStore();

// Auth state with role checks
const { hasRole, canAccess } = useAuthStore();
```

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user
- `GET /api/auth/me` - Get current user (requires token)

### Leads
- `POST /api/leads/capture` - Submit registration form
- `GET /api/leads` - List leads (admin only)

## Environment Variables

### Frontend (.env.development, .env.production)
```
VITE_API_URL=http://localhost:3001
VITE_APP_ENV=development
```

### Backend (.env)
```
NODE_ENV=development
PORT=3001
JWT_SECRET=your-secret-key
ALLOWED_ORIGINS=http://localhost:5173,http://localhost:3000
```

## Testing

### Backend
```bash
npm test
```

Note: At the time of writing, there are no backend tests included; this command is a placeholder. See the TODOs above for adding Jest/Supertest tests.

### Frontend
```bash
npm run build
npm run preview
```

Note: Add frontend unit and integration tests (React Testing Library) and a CI job that runs builds and tests.

## Production Deployment

### Backend
1. Set `NODE_ENV=production`
2. Update `JWT_SECRET` with secure value
3. Update `ALLOWED_ORIGINS` with production domains
4. Configure database credentials (Grist, etc.)
5. Deploy to server/container

### Frontend
1. Run `npm run build`
2. Deploy `dist/` folder to CDN or web server
3. Update `VITE_API_URL` to production API endpoint

## Architecture Highlights

### Security
- Implemented: JWT token-based authentication for API endpoints
- Implemented: Rate limiting is configured on the /api/ path (configurable)
- Implemented: XSS prevention on the frontend (DOMPurify) and basic input validation on the backend
- Partial: CORS is configured per environment; validate ALLOWED_ORIGINS in deployment
- TODO: Helmet and secure HTTP headers must be added for production hardening
- TODO: If cookie-session approach is needed, add secure (Redis) session store and CSRF protections

### Performance
- Implemented: Vite for development and React 18 on the frontend
- Implemented: Lightweight state management using Zustand
- Implemented: Basic rate limiting to protect endpoints
- TODO: Add profiling, CDN, caching headers and APM if needed for scale

### Maintainability
- Implemented: Modular routes and a centralized error handler for the server
- Implemented: Environment-based configuration and Vite-based frontend builds
- TODO: Add unit and integration tests, structured logging, and CI checks

## Migration from Original HTML

The original HTML files have been converted to:
- **RegistrationForm.jsx** - Replaces index.html form
- **SignatureCanvas.jsx** - Enhanced signature with touch support
- Centralized **api.js** - Replaces hardcoded fetch calls
- Zustand stores - Replace localStorage-only persistence

## Next Steps

1. **Database Integration** - Connect to Grist/MongoDB
2. **Email Notifications** - Add nodemailer for confirmations
3. **N8N Workflows** - Activate and test workflows
4. **Dashboard Components** - Build admin dashboard
5. **Testing** - Add unit and integration tests
6. **Monitoring** - Setup logging and alerting

## Caveats & Quick Checklist Before Production

- Verify `JWT_SECRET` is set and not a default value in production
- Configure and test Grist or equivalent data persistence – the leads endpoint is currently a placeholder and must persist leads
  - Ensure `GRIST_API_KEY` and `GRIST_DOC_ID` are set when enabling persistence
- Add `helmet()` and structured logging (pino/winston) before exposing to the public internet
- Decide on cookie-based sessions vs. header JWTs; if cookie sessions are used, add Redis session store and CSRF protection
- Remove unused route files and duplicate endpoints (e.g. `lead.routes.js`) to avoid confusion
- Add tests and configure CI to run build/test/lint on each PR

## Quick Local Deploy (Development)

1. Backend
```bash
cd sas-rebuilt/backend
npm install
cp .env.example .env
npm run dev
```

2. Frontend
```bash
cd sas-rebuilt/frontend
npm install
npm run dev
```

3. Visit:
- Frontend: http://localhost:5173
- Backend: http://localhost:3001

## Quick Docker (basic):
- Build backend image and run with environment variables configured; a full production-ready Dockerfile and Compose service are recommended for production.

```bash
# Example: build and run backend
cd sas-rebuilt/backend
docker build -t sas-backend .
docker run --rm -it -p 3001:3001 -e PORT=3001 -e JWT_SECRET="your-secret" sas-backend
```

Note: This README aims to be accurate to the current `sas-rebuilt` code; double-check the TODO list and the caveats before deploying to production.

## Support

For issues or questions, refer to the documentation in the `docs/` directory.
