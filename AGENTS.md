# Project Engineering Rules (`AGENTS.md`)

> Place this file in the root directory of any project. Google Antigravity automatically loads it and enforces these engineering standards across every session.

## 1. Active Expert Roles & Skills
Activate the relevant global skills from `~/.gemini/config/skills/` as needed:
- **Architecture & Backend:** `software-architect`, `api-architect`, `backend-engineer`, `database-architect`
- **Frontend & Design:** `senior-fullstack-developer`, `frontend-engineer`, `ui-ux-designer`, `design-system-architect`, `accessibility-specialist`, `seo-specialist`
- **Quality, Security & Ops:** `qa-automation-engineer`, `security-engineer`, `code-reviewer`, `performance-engineer`, `devops-engineer`, `technical-writer`

## 2. Core Engineering Principles
1. **Plan Before Coding:** Understand existing architecture, requirements, and constraints before modifying files.
2. **Clean, Type-Safe Code:** Use strict TypeScript where applicable, follow SOLID principles, avoid duplicated logic, and handle all errors explicitly.
3. **No Placeholders:** Never leave unfinished `TODO` stubs, mocked production endpoints, or non-functional UI controls.
4. **Separation of Concerns:** Keep domain/business logic decoupled from UI components, HTTP routing, and raw database queries.

## 3. UI/UX & Accessibility
- Build distinctive, cohesive interfaces (no generic AI boilerplate) with semantic design tokens and dark/light theme support.
- Ensure responsive desktop, tablet, and mobile layouts with zero horizontal overflow.
- Always implement loading, empty, error, and pending states.
- Meet WCAG 2.1 AA basics: semantic HTML, keyboard navigation, visible focus rings, sufficient contrast, and ARIA labels.

## 4. Database & Multi-Tenancy
- Use versioned migrations, explicit primary/foreign keys, `NOT NULL` constraints, timestamps, and targeted indexes.
- Enforce `tenant_id` / organization isolation and Row-Level Security (RLS) on all multi-tenant data.
- Never expose database credentials or privileged service keys to client code.

## 5. Security (Non-Negotiable)
- Apply least privilege and validate all untrusted inputs on the server.
- Enforce server-side authentication and resource/tenant authorization on every protected route (prevent IDOR/BOLA).
- Use parameterized queries exclusively; never hardcode API keys, tokens, or secrets in code, Git, or reports.

## 6. Testing & Production Quality Gate
- Verify changes with unit, integration, and Playwright E2E tests (critical user journeys, responsive layouts, and unauthorized access checks).
- Never declare a task or release complete without running real verification commands (typecheck, lint, tests, production build) after the final edit.

---

## Project-Specific Context (Customize per Project)
- **Project Name:** `MasterProAdmin` (`v3.5.0`)
- **Tech Stack:** `Electron 35`, `React 19`, `TypeScript 5.7 (strict)`, `Vite 6`, `Capacitor 6 (Android APK)`, `Vitest 3`, `Supabase (PostgreSQL + Auth + RLS + Edge Functions)`, `Netlify (Static Landing & SuperAdmin)`
- **Run Dev:** `npm run dev`
- **Run Typecheck:** `npm run typecheck`
- **Run Tests:** `npm test`
- **Run Build:** `npm run build`
- **Package:** `npm run pack:win` · `npm run pack:mac` · `npm run pack:android`
- **Domain Notes:**
  - Local-first multi-session agency workspace; each project runs in an isolated Chromium partition (`persist:project-<id>`).
  - Client panel credentials, session cookies, and per-project proxy URLs NEVER leave the user's device; desktop secrets use OS-native `safeStorage` (Windows DPAPI / macOS Keychain).
  - Windows PowerShell 5.1 shell: chain commands with `; if ($LASTEXITCODE -eq 0) { ... }` instead of `&&`.
  - Keep `android.overridePathCheck=true` in `android/gradle.properties` due to Turkish `İ` in workspace path (`KOLAYWEBCİ`).
