# Voyage Backend (Node.js + Express)

This backend now demonstrates the full set of concepts you asked for:

- Express middleware lifecycle (app-level, router-level, third-party, error middleware)
- Request-response flow and blocking vs non-blocking routes
- Body parsing (`express.json`, `express.urlencoded`)
- SSR views using **EJS** and **Handlebars**
- MongoDB Atlas integration using **Mongoose** (schemas, models, CRUD)
- Security: **bcrypt**, **JWT**, **Passport local strategy**
- Sessions and cookies via `express-session`
- Real-time bidirectional communication with **Socket.IO**
- HTTP module routes + static pages served with file streams

## Architecture

- `src/server.js`: HTTP server, static stream routes, Mongo connect, Socket.IO bootstrap
- `src/app.js`: Express app config, middleware chain, API routes, SSR views, centralized error handling
- `src/config/database.js`: MongoDB connection + health metadata
- `src/config/passport.js`: Passport local strategy and session serialization
- `src/models/User.js`: Mongoose user model
- `src/models/Submission.js`: Mongoose submission model
- `src/controllers/submissionController.js`: CRUD handlers (Mongo)
- `src/routes/*.js`: auth, forms, CRUD, session-auth, views
- `src/realtime/socket.js`: Socket.IO event handlers
- `src/views/`: EJS/HBS templates
- `data/*.json`: file-based fallback persistence
- `static-pages/*.html`: streamed via HTTP module (`/legal/privacy`, `/legal/terms`)

## Setup

From repo root:

```bash
npm install
npm install --prefix backend
```

Set environment variables in `backend/.env`:

- `PORT=5000`
- `JWT_SECRET=...`
- `SESSION_SECRET=...`
- `MONGODB_URI=mongodb+srv://voyage:1234567890@cluster0.20pd6nu.mongodb.net/?appName=Cluster0`
- `MONGODB_DB=voyage`
- `CORS_ORIGIN=http://localhost:3000`
- `SMTP_HOST=smtp.gmail.com`
- `SMTP_PORT=587`
- `SMTP_SECURE=false`
- `SMTP_USER=your-email@gmail.com`
- `SMTP_PASS=your-app-password`
- `SMTP_FROM=Voyage <your-email@gmail.com>`
- `NOTIFY_ADMIN_EMAIL=dhingrmanthan78@gmail.com`

## Run

Backend only:

```bash
npm --prefix backend run dev
```

Frontend + backend together (from repo root):

```bash
npm run dev
```

## Concept Coverage Map

### 1) Express and middleware

- **App-level middleware**: `requestLifecycle`, `morgan`, parsers, CORS, session, passport init/session
- **Router-level middleware**: `submissionsCrudRouter.use(...)`
- **Third-party middleware**: `cors`, `cookie-parser`, `morgan`, `express-session`, `passport`
- **Error middleware**: `errorHandler` in `src/middleware/errorHandler.js`
- **Blocking/non-blocking**:
  - `GET /api/demo/non-blocking`
  - `GET /api/demo/blocking` (intentional CPU blocking demo)

### 2) SSR vs CSR + template engines

- **CSR**: your React frontend
- **SSR**:
  - EJS route: `GET /views/ejs/dashboard`
  - Handlebars routes: `GET /views/hbs/profile`, `GET /views/hbs`

### 3) Database + Mongoose CRUD

- MongoDB Atlas connection in `src/config/database.js`
- Models:
  - `UserModel`
  - `SubmissionModel`
- CRUD endpoints:
  - `POST /api/submissions-crud`
  - `GET /api/submissions-crud`
  - `GET /api/submissions-crud/:id`
  - `PUT /api/submissions-crud/:id`
  - `DELETE /api/submissions-crud/:id`

### 4) Authentication and security

- Password hashing: `bcryptjs`
- Token auth: JWT (`/api/auth/register`, `/api/auth/login`, `/api/auth/me`)
- Passport local strategy + session auth:
  - `POST /api/session-auth/login`
  - `POST /api/session-auth/logout`
  - `GET /api/session-auth/me`

### 5) Sessions and cookies

- `express-session` configured in `src/app.js`
- Cookie settings: `httpOnly`, `sameSite`, `maxAge`
- Session store: MongoStore when Mongo URI is available

### 6) Real-time communication (Socket.IO)

- Server initialized in `src/realtime/socket.js`
- Events:
  - `server:welcome`
  - `chat:join`
  - `chat:message`
  - `chat:event` broadcasts

## Existing form endpoints

- `POST /api/forms/contact`
- `POST /api/forms/booking`
- `POST /api/forms/visa-application`
- `GET /api/forms/submissions` (JWT protected)

These continue to save data in `data/submissions.json` as a fallback/persistent local store.
Each submission now also includes `emailNotifications` metadata in Mongo/file payload
so you can track admin/user mail delivery success or failure.

