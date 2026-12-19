# MasterAdmin Design Specification

**Date:** 2026-12-19
**Status:** Approved for implementation planning
**Target Platform:** Windows Desktop (Electron)

## 1. Overview & Purpose

MasterAdmin is a single-window desktop application for managing admin panels of multiple independent web projects (built with heterogeneous technologies, each hosted at its own admin URL).

Core user goal: Add each project's admin URL once, open multiple projects simultaneously as tabs, log into each admin panel once with isolated and persistent sessions, and switch between them instantaneously without losing page state or hitting browser `X-Frame-Options` / third-party cookie restrictions.

## 2. User Experience & Interface Layout

### 2.1 Window Structure

```text
+-------------------------------------------------------------------+
|  [ Proje 1 x ]  [ Proje 2 x ]  [ Proje 3 x ]   (Open Tabs Bar)    |
+----------------+--------------------------------------------------+
| + Proje Ekle   |  [<-] [->] [Yenile] [Ana]  https://...      [↗]  |
| [Ara...]       +--------------------------------------------------+
|                |                                                  |
| ▼ Müşteriler   |         Active Project Admin Panel               |
|  ● Proje 1     |         (Electron WebContentsView)               |
|  ● Proje 2     |                                                  |
|  ○ Proje 3     |         • Isolated persist:project-<id> session  |
|                |         • Persistent cookies & localStorage      |
| ▼ Kişisel      |         • Preserved DOM state across tab switch  |
|  ○ Proje 4     |                                                  |
+----------------+--------------------------------------------------+
```

### 2.2 Core Interactions

- **Sidebar (Collapsible, default 240px wide, toggleable to 0px):**
  - Search input filters projects by name, category, or URL.
  - Projects are grouped by optional `category` (uncategorized projects appear under `"Genel"`).
  - Each project item displays: status indicator (`●` open in memory / `○` closed), color/emoji icon (or initial badge), project name, and hover actions (Edit, Delete).
  - Clicking a project opens it in a tab (or activates its existing tab if already open).
- **Tab Bar (40px height):**
  - Shows all currently open projects as tabs with icon, name, loading spinner when navigating, and close button (`×`).
  - Clicking a tab switches the active `WebContentsView` immediately without reloading.
  - Closing a tab destroys the `WebContentsView` to free RAM while preserving the project's persistent session on disk.
- **Navigation Toolbar (44px height):**
  - Visible when a tab is active: Back, Forward, Reload/Stop, Home (navigate back to the project's saved admin URL), read-only current URL display, and Open in External Browser (`↗`).
- **Empty State:**
  - When no tabs are open, shows a clean welcome/empty view with a quick "+ Proje Ekle" button (or prompt to select a project from the sidebar).
- **Project Add/Edit Modal:**
  - Fields: `name` (required), `url` (required, validated `http://` or `https://`), `category` (optional string with datalist of existing categories), `color` (preset palette), `icon` (optional emoji or single character).
  - When the modal is open, the renderer signals main to temporarily hide the active `WebContentsView` so native views never obscure the HTML modal overlay.

## 3. Architecture & Modules

The application uses **Electron + Vite + React + TypeScript** with four clearly bounded modules:

### 3.1 `src/shared/types.ts`
Shared TypeScript interfaces for `Project`, `ProjectInput`, `TabState`, `ViewBounds`, and the `MasterAdminApi` IPC contract. Zero runtime dependencies.

### 3.2 `src/main/store.ts` (`ProjectStore`)
- **Responsibility:** CRUD persistence for projects in `<userData>/projects.json`.
- **Validation:** Ensures `name` is non-empty. `normalizeUrl` trims input, prepends `https://` when no scheme is provided, parses with `new URL(...)`, and rejects any protocol other than `http:` or `https:` (e.g. `javascript:`, `file:`) with a clear Turkish error message.
- **Durability:** Atomic write via temporary file + rename so crashes never corrupt `projects.json`.
- **Interface:** `list()`, `get(id)`, `create(input)`, `update(id, input)`, `remove(id)`.

### 3.3 `src/main/viewManager.ts` (`ViewManager`)
- **Responsibility:** Lifecycle, session isolation, bounds management, and navigation of per-project `WebContentsView` instances.
- **Session Isolation:** Each project uses `session.fromPartition(\`persist:project-${project.id}\`)`. Cookies, localStorage, IndexedDB, and cache are persisted on disk per project and never leak across projects.
- **Lifecycle:**
  - `openTab(project)`: Creates `WebContentsView` if not open, attaches to `BrowserWindow.contentView`, loads `project.url`, and activates it.
  - `activateTab(projectId)`: Shows target view at current bounds and hides previously active view (keeping it alive in memory).
  - `closeTab(projectId)`: Removes view from `contentView`, destroys its `webContents`, and activates an adjacent tab if available.
  - `setBounds(bounds)` & `setOverlayHidden(hidden)`: Keeps active view aligned with the renderer's viewport container and hides it while modals are open.
  - `navigate(projectId, action)`: Supports `'back' | 'forward' | 'reload' | 'stop' | 'home'`.
  - `clearSession(projectId)`: Optional cleanup when a project is permanently deleted (`session.clearStorageData()`).
- **Popup / OAuth Handling:**
  - `webContents.setWindowOpenHandler` inspects popup requests: allows same-partition child `BrowserWindow` popups for `http:`/`https:` URLs (enabling Google/GitHub/Microsoft OAuth flows inside admin panels), while blocking unsafe schemes (`javascript:`, `file:`).
- **State Events to Renderer:** Emits `tabs:updated` whenever open tabs, active tab, loading state, current URL, navigation history (`canGoBack`/`canGoForward`), page title, or load error changes.

### 3.4 `src/main/ipc.ts` & `src/main/index.ts`
- Creates the main `BrowserWindow` with `contextIsolation: true`, `nodeIntegration: false`, `sandbox: true`.
- Registers IPC handlers (`projects:*`, `tabs:*`, `view:*`, `shell:openExternal`).
- Only allows `shell.openExternal` for validated `http:`/`https:` URLs.

### 3.5 `src/preload/index.ts`
- Exposes a minimal, typed `window.masterAdmin` API via `contextBridge.exposeInMainWorld`.

### 3.6 `src/renderer/`
- `App.tsx`: Manages projects state, tab state, modal visibility, sidebar collapse, and viewport `ResizeObserver` that reports exact pixel bounds (`x, y, width, height`) to `ViewManager`.
- `components/Sidebar.tsx`: Search, grouped project list, open/closed dot indicator, edit/delete actions.
- `components/TabBar.tsx`: Open project tabs with active highlight, loading spinner, and close button.
- `components/Toolbar.tsx`: Navigation controls, URL bar, external open button.
- `components/ProjectModal.tsx`: Add/Edit project form with validation.
- `components/ErrorBanner.tsx`: Shown when the active tab reports a load error (e.g., DNS failure, connection refused, SSL error) with a "Tekrar Dene" button.

## 4. Error Handling & Edge Cases

- **Invalid URLs:** Rejected at both UI form validation and `ProjectStore` with clear Turkish error messages. Only `http://` and `https://` are allowed.
- **Failed Page Loads:** Listening to `did-fail-load` (ignoring `-3` `ERR_ABORTED` which occurs on normal redirects) records `loadError` on `TabState` and displays a retryable error overlay.
- **Window Resize / Sidebar Toggle:** `ResizeObserver` on the viewport container sends updated integer bounds via IPC so `WebContentsView` never overlaps the sidebar, tab bar, or toolbar.
- **Deleting an Open Project:** Automatically closes its tab (if open) before removing it from `ProjectStore` and clearing its partition storage.

## 5. Testing & Verification Strategy

- **Unit Tests (`vitest`):**
  - `ProjectStore`: URL normalization/validation, CRUD operations, persistence across reload, atomic write integrity.
  - `ViewManager`: Opening/activating/closing tabs, adjacent tab fallback on close, overlay hide/show, bounds clamping, using lightweight mocked `WebContentsView` factories.
- **Typecheck & Build:** `tsc --noEmit` + Vite production build for main, preload, and renderer.
- **Live Verification:** Launch Electron app, add sample projects, verify tabs open, switch without reload, modal hides view cleanly, and sessions persist across restart.
