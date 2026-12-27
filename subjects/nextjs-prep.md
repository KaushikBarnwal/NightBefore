---
markmap:
  colorFreezeLevel: 2
  initialExpandLevel: 2
  maxWidth: 360
---

# ▲ Next.js & Full-Stack Architecture (App Router, RSC & SSR)

## 1. Meta-Framework Architecture & Router Evolution
### Why Next.js Over Plain React (SPA)
- **Client-Only SPA Limitations**:
  - Sends an almost-empty `<div id="root"></div>` HTML shell $\rightarrow$ slow First Contentful Paint (FCP) and weaker SEO crawling
  - Heavy client JS bundles cause download-parse-execute-fetch **request waterfalls** before meaningful content renders
  - Developers must manually assemble routing, SSR, code splitting, API endpoints, and image/font optimization
- **What Next.js Adds as a Full-Stack Meta-Framework**:
  - File-system routing with nested layouts, **React Server Components (RSC)**, and built-in **SSG / ISR / SSR / Streaming / PPR**
  - Automatic route-level code splitting, `next/image`, `next/font`, **Server Actions**, **Route Handlers**, and Middleware
### Pages Router vs App Router
- **Architectural Comparison Matrix**:
  | Dimension | Pages Router (Legacy) | App Router (Modern, Next 13–16) |
  | :--- | :--- | :--- |
  | **Root Folder** | `pages/` | `app/` (can coexist incrementally) |
  | **Default Component** | Client Component (hydrated on browser) | **Server Component** (0 KB client JS) |
  | **Data Fetching** | `getStaticProps` / `getServerSideProps` | `async` Server Components + `fetch` |
  | **Shared Layouts** | `_app.tsx` / manual per-page wrapper | Nested `layout.tsx` (state preserved!) |
  | **Streaming & Loading** | Manual / limited | Built-in `<Suspense>` + `loading.tsx` |
  | **Mutations / API** | `pages/api/*` | **Server Actions** + `route.ts` |
  | **Caching Model** | HTTP `Cache-Control` / `revalidate` | 4-Layer Cache + `revalidateTag` / `'use cache'` |
### Compiler & Bundler Stack
- **SWC (Speedy Web Compiler)**: Rust-based transpiler/minifier replacing Babel (~17x faster compilation)
- **Turbopack**: Rust incremental bundler replacing Webpack for fast HMR in dev and optimized production builds
- **React 19 Alignment**: Native support for RSC, `useActionState`, `useFormStatus`, `useOptimistic`, and React Compiler compatibility

## 2. App Router, File Conventions & Advanced Routing
### Special File Hierarchy & Nesting
- **Exact Auto-Generated Nesting Order**:
  - `layout.tsx` $\rightarrow$ `template.tsx` $\rightarrow$ `error.tsx` (ErrorBoundary) $\rightarrow$ `loading.tsx` (Suspense) $\rightarrow$ `not-found.tsx` $\rightarrow$ `page.tsx`
- **`layout.tsx` vs `template.tsx` *(Classic Interview Question)***:
  - **`layout.tsx`**: Persists across sibling route transitions; React state, scroll position, and effects **stay mounted** (zero re-fetch!)
  - **`template.tsx`**: Creates a **fresh DOM/component instance** on every navigation (resets state & re-runs `useEffect` — useful for page-view analytics or per-route animations)
- **`error.tsx` & `global-error.tsx` Gotchas**:
  - **`error.tsx` MUST start with `'use client'`** because React Error Boundaries require client-side lifecycle handling
  - **Sibling Layout Trap**: `error.tsx` wraps `page.tsx`, so it **cannot catch errors thrown inside its sibling `layout.tsx`**! Place `error.tsx` in the *parent* segment (or use `global-error.tsx` with its own `<html>` and `<body>` for root layout errors)
- **`loading.tsx` & `not-found.tsx`**: `loading.tsx` automatically wraps `page.tsx` in `<Suspense>`; `notFound()` triggers nearest `not-found.tsx` with HTTP `404`
### Dynamic Routes & Folder Organization
- **Dynamic Segments**:
  - `[slug]`: Single dynamic segment (`/blog/hello` $\rightarrow$ `{ slug: 'hello' }`)
  - `[...slug]`: Catch-all segments (`/docs/a/b` $\rightarrow$ `{ slug: ['a', 'b'] }`; does **not** match `/docs`)
  - `[[...slug]]`: Optional catch-all (also matches `/docs` with `{ slug: undefined }`)
- **Route Groups `(folder)`**: Groups routes for distinct layouts (`(marketing)/layout.tsx` vs `(dashboard)/layout.tsx`) **without adding URL segments**
  - **Collision Trap**: `(a)/about/page.tsx` and `(b)/about/page.tsx` resolve to the same `/about` URL and **fail the build**
- **Private Folders `_folder`**: `_components/` and `_lib/` are completely opted out of URL routing (safe colocation)
### Parallel Routes (`@slot`) & Intercepting Routes
- **Parallel Routes (`@modal`, `@analytics`)**: Render multiple independent pages/slots simultaneously inside the same `layout.tsx` with their own `loading.tsx` / `error.tsx` boundaries
  - **`default.tsx` Trap**: On a **hard refresh**, Next.js cannot recover unmatched parallel slot state from memory — without `default.tsx` returning `null` or fallback UI, it throws a **404**!
- **Intercepting Routes (`(.)`, `(..)`, `(...)`)**:
  - `(.)` same level | `(..)` one level up | `(..)(..)` two levels up | `(...)` from `app/` root
  - **Instagram-Style Modal Pattern**: Soft `<Link>` click to `/photo/42` intercepts into `@modal/(.)photo/[id]` (URL updates, feed stays mounted behind modal!); hard reload renders full `app/photo/[id]/page.tsx`
  ```jsx
  // app/layout.tsx — Parallel @modal slot stays mounted alongside main feed
  export default function RootLayout({
    children,
    modal,
  }: {
    children: React.ReactNode;
    modal: React.ReactNode;
  }) {
    // [KEY IDEA] Render @modal slot next to children; pair with app/@modal/default.tsx returning null to avoid hard-refresh 404s:
    return (
      <html>
        <body>
          {children}
          [hl]{modal}[/hl]
        </body>
      </html>
    );
  }
  ```
### Navigation Internals & `redirect()` Trap
- **`<Link>` Prefetching**: Automatically prefetches routes entering viewport — **static routes** prefetch full RSC payload; **dynamic routes** prefetch up to the nearest `loading.tsx` boundary (disable on huge lists with `prefetch={false}`)
- **`useRouter` Import Change**: Use `next/navigation` in App Router (NOT legacy `next/router`)
- **`redirect()` / `notFound()` Inside `try/catch` Trap**:
  - Internally, both functions **throw a special control-flow error** (`NEXT_REDIRECT` / `NEXT_HTTP_ERROR_FALLBACK`)
  - Calling `redirect('/home')` inside a `try/catch` **silently swallows the redirect** — always place it *after* `try/catch` or rethrow with `isRedirectError(err)`!

## 3. React Server Components (RSC), Hydration & Wire Format
### Server Components vs Client Components
- **Comparison Matrix**:
  | Capability | Server Component (Default) | Client Component (`'use client'`) |
  | :--- | :--- | :--- |
  | **Where It Executes** | Server only | Pre-rendered on Server + **Hydrated on Client** |
  | **Client JS Bundle Cost** | **0 KB** (dependencies never shipped!) | Full JS + imports shipped to browser |
  | **State & Hooks** | No (`useState`, `useEffect`, refs blocked) | Yes (full React interactivity) |
  | **Event Handlers / Browser APIs** | No (`onClick`, `window`, `localStorage`) | Yes |
  | **Direct DB / Secrets / `fs`** | Yes (safe, never leaks to browser) | No (build error or exposed secret!) |
  | **Component Function** | Can be `async` and `await` directly | Synchronous only (cannot be `async`) |
### The `'use client'` Boundary Trap & Composition Pattern
- **Module Graph Boundary**: `'use client'` does **not** mean "only this file" — **every module imported inside it** is pulled into the client JS bundle!
- **Donut / Composition Fix**: Never import a heavy Server Component *inside* a Client Component; pass it from a parent Server Component as **`children` or a prop**!
  ```jsx
  // app/page.tsx (Server Component)
  import ClientDrawer from './ClientDrawer';
  import HeavyServerStats from './HeavyServerStats';

  export default function DashboardPage() {
    // [KEY IDEA] Pass Server Component as children prop so HeavyServerStats stays 0 KB on the client bundle:
    return (
      <ClientDrawer>
        [hl]<HeavyServerStats />[/hl]
      </ClientDrawer>
    );
  }
  ```
### RSC Payload (Wire Format) & Soft Navigation
- **What Is the RSC Payload?**: A compact, line-delimited streamed representation of the rendered Server Component tree, references/placeholders for Client Components, and serialized props
- **Why Not Plain HTML on Soft Nav?**: Client navigations fetch **only the changed RSC Payload segment** and reconcile it with existing React DOM — preserving client state (`input` focus, open modals, scroll) inside shared layouts!
### Serialization & Security Boundary
- **Server $\rightarrow$ Client Prop Rules**: Props crossing the boundary must be **JSON/React-serializable** (primitives, plain objects, arrays, JSX elements, `Promise`, `Date`, `Map`/`Set` in React 19 — **no functions**, class instances, or raw DB rows with methods)
- **Preventing Secret Leaks**:
  - Add `import 'server-only'` at top of DB/auth helpers to force a **build-time crash** if accidentally imported into a Client Component
  - Use **DTOs** (pick only safe fields like `{ id, name }`, never pass full `user` object containing `passwordHash`!)
  - React `experimental_taintObjectReference` / `taintUniqueValue` as extra runtime guardrail
### Hydration Mismatch Traps & Fixes
- **Common Causes**: `Date.now()` / locale-formatted timestamps, `Math.random()`, reading `window` / `localStorage` during initial render, browser extensions mutating DOM, or invalid HTML nesting (`<p><div></div></p>`)
- **Fixes**:
  - Defer client-only values into `useEffect` (two-pass render)
  - Use `suppressHydrationWarning` on intentional leaf mismatches like timestamps only
  - Wrap browser-only widgets (maps, charts) in `next/dynamic(() => import('./Map'), { ssr: false })` inside a Client Component (`ssr: false` is **disallowed directly inside Server Components** in Next 15+!)
  - **`useSearchParams()` Build Trap**: Calling `useSearchParams()` inside a Client Component on a statically rendered page **fails `next build`** unless wrapped in a `<Suspense>` boundary!

## 4. Rendering Strategies & Partial Prerendering (PPR)
### Rendering Strategy Matrix
- **Comparison Table**:
  | Strategy | Rendered When | TTFB | SEO | Freshness | Compute Cost |
  | :--- | :--- | :--- | :--- | :--- | :--- |
  | **SSG** | Build time | Fastest (CDN) | Excellent | Static until rebuild | Lowest |
  | **ISR** | Build + background regen | Fast (CDN) | Excellent | Periodic / On-demand | Low |
  | **SSR** | Every request (server) | Medium | Excellent | Real-time | High |
  | **Streaming SSR** | Every request (chunked) | Fast shell | Excellent | Real-time | High |
  | **PPR** | Static shell + dynamic holes | Fastest (CDN) | Excellent | Mixed (best of both) | Medium |
  | **CSR** | Browser (after JS loads) | Fast empty shell | Weaker | Real-time | Client CPU |
### Static vs Dynamic Rendering Mechanics
- **Static Rendering (Default)**: Route HTML + RSC Payload generated at build time (or ISR revalidation) and served from CDN
- **Dynamic APIs (Automatic Opt-Out)**: Calling `cookies()`, `headers()`, `draftMode()`, `connection()`, accessing `searchParams` (now a **`Promise` in Next 15+!**), or uncached `fetch(..., { cache: 'no-store' })` forces per-request dynamic rendering
- **Route Segment Config**: `export const dynamic = 'force-dynamic' | 'force-static' | 'error'`, `export const revalidate = 60`
### ISR (Incremental Static Regeneration)
- **Time-Based ISR**: `export const revalidate = 60` uses **stale-while-revalidate** — the *first* request after 60s still receives the cached stale page fast while triggering a background rebuild; subsequent requests get the fresh page!
- **On-Demand ISR**: `revalidatePath('/products/[slug]', 'page')` or `revalidateTag('product-42')` triggered by CMS/Stripe webhooks for instant invalidation without waiting for TTL
### Streaming SSR & `<Suspense>`
- **Eliminating Slow-Query Blocking**: Wrap slow sections (`<Recommendations />`, `<Reviews />`) in `<Suspense fallback={<Skeleton />}>`
- Server immediately flushes the fast HTML shell (header + product title), then streams resolved `<script>` chunks swapping fallbacks seamlessly in the same HTTP response
### Partial Prerendering (PPR) & `'use cache'` (Next 15 / 16)
- **PPR Core Idea**: Pre-renders a **static shell** right up to `<Suspense>` boundaries at build time (CDN TTFB!), leaving dynamic holes (user cart, personalized greeting) to stream per request in a **single HTTP round-trip**
- **Next.js 16 Cache Components (`'use cache'`)**: Moves from implicit route-level caching magic to explicit opt-in **`'use cache'`** directive on functions/components paired with `cacheLife('hours')` and `cacheTag('posts')`
### Legacy Pages Router Equivalents & `generateStaticParams`
- **`generateStaticParams()` + `dynamicParams`** *(App Router SSG for dynamic routes)*:
  - `export const dynamicParams = false` returns `404` for unlisted slugs (like `fallback: false`)
  - `export const dynamicParams = true` (default) renders unknown slugs on-demand and caches them
- **Legacy Pages Router**: **`getStaticProps`** (SSG/ISR via `revalidate`), **`getServerSideProps`** (SSR per request)
- **`getStaticPaths` `fallback` modes**: `false` (404 unknown paths) | `true` (serves fallback shell then hydrates generated page) | `'blocking'` (SSR waits synchronously on first miss, then caches)

## 5. The 4-Layer Caching Architecture *(Top Interview Deep-Dive)*
### 4-Layer Cache Matrix
- **Complete Lifecycle Table**:
  | Cache Layer | Location | Scope & Lifetime | Purpose | Primary Invalidation |
  | :--- | :--- | :--- | :--- | :--- |
  | **1. Request Memoization** | Server (React) | **1 render pass** only | Dedupes identical `GET` `fetch` / `React.cache()` | Ends when render finishes |
  | **2. Data Cache** | Server (Disk / Redis) | Across requests & deploys | Caches raw `fetch` / DB results | `revalidateTag`, `revalidatePath`, `revalidate` |
  | **3. Full Route Cache** | Server (Disk / CDN) | Across requests until rebuild | Stores pre-rendered HTML + RSC Payload | Data Cache expiry, redeploy, `revalidatePath` |
  | **4. Router Cache** | Client Browser RAM | User session / `staleTime` | Instant back/forward & prefetched soft nav | `router.refresh()`, Server Action revalidate, reload |
### Next.js 14 $\rightarrow$ 15+ Breaking Caching Changes
- **`fetch()` Default Flipped**: In Next 14, `fetch()` was **`force-cache`** by default (caused endless stale-data surprises!). In **Next 15+**, `fetch()` is **`no-store` (uncached)** by default unless explicitly opted in!
- **Client Router Cache `staleTime`**: In Next 14, dynamic page segments were cached for 30s and static for 5m. In **Next 15+**, dynamic `page` segments default to **`staleTime: 0`** (always fetch fresh data on navigation; shared `layout`s remain cached!)
- **GET Route Handlers**: Flipped from cached-by-default (Next 14) to **uncached-by-default** (Next 15+)
### Invalidation Nuances & Server Component Anti-Pattern
- **`revalidateTag` vs `updateTag` vs `revalidatePath` vs `router.refresh()`**:
  - `revalidateTag('cart')` *(Next 16: `revalidateTag('cart', 'max')`)*: Surgical SWR invalidation for every cached fetch/route tagged `'cart'`
  - **`updateTag('cart')`** *(Next 16, Server Actions only)*: Immediate **read-your-own-writes** expiration so the user sees their own mutation right away
  - `revalidatePath('/blog')`: Purges **all** Data + Full Route Cache for that route segment
  - `router.refresh()`: Client-side only — re-fetches current route's RSC Payload from server without losing client `useState`
- **Anti-Pattern Trap (`fetch('/api/items')` in RSC)**: Calling your own Route Handler over HTTP inside a Server Component adds unnecessary serialization + network latency **and crashes `next build`** (no server is listening yet!) — import the shared DB/service function directly instead!

## 6. Data Fetching, Server Actions & Route Handlers
### Parallel Fetching vs Waterfalls
- **Sequential `await` Waterfall Trap**: Awaiting `getUser()`, then `getOrders()`, then `getNotifications()` adds latencies together ($t_1 + t_2 + t_3$)
- **Fix**: Start independent promises together with `Promise.all([...])` ($\max(t_1, t_2, t_3)$) or isolate each inside its own `<Suspense>` boundary!
- **Dynamic Request Memoization (`React.cache`)**:
  ```ts
  import { cache } from 'react';
  import 'server-only';

  // [KEY IDEA] React.cache() deduplicates DB calls across generateMetadata, layout, and page within a single render pass:
  export const getPost = [hl]cache(async (slug: string)[/hl] => {
    return db.post.findUnique({ where: { slug } });
  });
  ```
### Server Actions (`'use server'`) Internals & Security
- **Under-the-Hood Mechanics**: Next.js compiles each `'use server'` function into a **hidden HTTP `POST` endpoint** referenced by a generated action ID — supports **progressive enhancement** (`<form action={fn}>` works even before JS hydrates!)
- **Secure Production Server Action Pattern**:
  ```ts
  'use server';
  import { z } from 'zod';
  import { revalidateTag } from 'next/cache';
  import { redirect } from 'next/navigation';

  const CreatePostSchema = z.object({ title: z.string().min(3).max(120) });

  export async function createPost(_prev: unknown, formData: FormData) {
    // [KEY IDEA] Server Actions are public HTTP POST endpoints — ALWAYS re-verify auth + validate with Zod inside!
    const session = [hl]await verifySession()[/hl];
    if (!session) return { error: 'Unauthorized' };

    const parsed = [hl]CreatePostSchema.safeParse[/hl]({ title: formData.get('title') });
    if (!parsed.success) return { error: 'Invalid title' };

    const post = await db.post.create({ data: { title: parsed.data.title, authorId: session.userId } });
    revalidateTag('posts');
    // [KEY IDEA] Keep redirect() OUTSIDE try/catch because it throws NEXT_REDIRECT internally:
    [hl]redirect(`/posts/${post.slug}`);[/hl]
  }
  ```
- **Closure Encryption Gotcha**: Variables captured in an inline `'use server'` closure inside a Server Component are **encrypted & round-tripped through the client** — never close over large datasets or sensitive raw records; pass minimal IDs only!
### React 19 Form Hooks
- **`useActionState(action, initialState)`**: Manages returned error/success state + `isPending` cleanly
- **`useFormStatus()` Trap**: Returns `{ pending }` for the parent `<form>` — **MUST be called inside a child component rendered within `<form>`**, NOT in the component that renders `<form>` itself!
- **`useOptimistic()`**: Immediately reflects UI updates (likes, todo checks) while the Server Action is in flight, auto-rolling back on error
### Route Handlers (`route.ts`) vs Server Actions
- **Comparison Matrix**:
  | Dimension | Server Actions (`'use server'`) | Route Handlers (`route.ts`) |
  | :--- | :--- | :--- |
  | **HTTP Methods** | `POST` only (auto-generated) | Full REST (`GET`, `POST`, `PUT`, `PATCH`, `DELETE`) |
  | **Best For** | Form submissions & internal UI mutations | Webhooks (Stripe), public APIs, mobile clients, **SSE streams** |
  | **Progressive Enhancement** | Yes (works without JS) | No |
  | **Coexistence Rule** | Can live next to `page.tsx` | **Cannot** coexist with `page.tsx` in the same folder! |
  | **Response Types** | Serialized React/JSON + RSC revalidation | Arbitrary Web `Response` (JSON, binary PDF, streams) |

## 7. Middleware / Proxy, Auth & Security
### Request Lifecycle Order
- **Execution Pipeline**: `headers` $\rightarrow$ `redirects` $\rightarrow$ **`middleware.ts` (`proxy.ts` in Next 16, Node.js runtime by default!)** $\rightarrow$ `rewrites` $\rightarrow$ App Router / Route Handler
- **Common Uses**: A/B testing cookies, geo-redirects, multi-tenant subdomain rewrites (`acme.app.com` $\rightarrow$ `/tenants/acme`), lightweight optimistic auth redirects, CSP nonce injection
### Edge Runtime vs Node.js Runtime
- **Comparison Table**:
  | Feature | Edge Runtime | Node.js Runtime (Default) |
  | :--- | :--- | :--- |
  | **Cold Start / Latency** | Ultra-low (V8 isolates globally) | Slightly higher (serverless containers) |
  | **Node APIs (`fs`, `net`, `crypto`)** | Limited / unavailable | Full native Node.js APIs |
  | **DB Drivers (`pg`, Prisma TCP)** | Fails without HTTP/serverless driver | Full TCP connection pooling |
  | **Bundle Size Limit** | Strict (1–4 MB) | Large (50+ MB) |
### Defense-in-Depth Auth & CVE-2025-29927 Lesson
- **Why Middleware-Only Auth Is Broken**:
  - Historical **CVE-2025-29927** allowed bypassing Next.js middleware checks via a spoofed `x-middleware-subrequest` header on unpatched self-hosted instances!
  - Middleware also shouldn't run heavy DB joins on every static/prefetched request
- **Official Data Access Layer (DAL) Pattern**: Keep Middleware strictly for **optimistic UX redirects**, and perform **authoritative session + RBAC verification inside your DAL** right before every DB query or Server Action mutation!
### Env Vars, CSRF & Security Headers
- **`NEXT_PUBLIC_*` Build-Time Inlining Trap**: Variables prefixed with `NEXT_PUBLIC_` are **statically baked into the client JS bundle at `next build`** — changing them at Docker container runtime has zero effect!
- **CSRF Protection**: Server Actions automatically compare `Origin` vs `Host` (or `x-forwarded-host`) headers and reject mismatched cross-origin POSTs
- **Async Request APIs (Next 15+)**: `cookies()`, `headers()`, `params`, and `searchParams` are now **asynchronous (`await`)**!

## 8. Performance, Assets & Core Web Vitals
### `next/image`, `next/font` & `next/script`
- **`next/image`**: Automatic **WebP/AVIF** conversion, responsive `srcset`, lazy loading below the fold, and zero-CLS aspect-ratio reservation (`width`/`height` or `fill` + `sizes`!)
  - **LCP Tip**: Add `priority` *(Next 16: `preload` / `fetchPriority="high"`)* on the above-the-fold hero image so it preloads immediately instead of lazy-loading
  - **Security**: Restrict external domains strictly using `images.remotePatterns` (prevents arbitrary image proxy abuse)
- **`next/font`**: Downloads Google Fonts **at build time** and self-hosts them with `size-adjust` fallback metrics $\rightarrow$ **zero CLS** and zero external DNS/font requests
- **`next/script` Strategies**: `beforeInteractive` (critical polyfills) | `afterInteractive` (default: analytics) | `lazyOnload` (chat widgets) | `worker` (Partytown experimental)
### Bundle Optimization & Core Web Vitals
- **Bundle Trimming**:
  - `next/dynamic` splits heavy client libraries (charts, rich-text editors) into separate on-demand chunks
  - **Barrel File Trap**: Importing `{ Home }` from `lucide-react` or `@mui/icons-material` used to pull thousands of modules — configure `experimental.optimizePackageImports` (enabled by default for major icon libs!)
  - Measure real chunk weights with `@next/bundle-analyzer`
- **Core Web Vitals Mapping**:
  - **LCP** (Loading): `priority` hero image, PPR / SSG static shell, `<Suspense>` streaming, Edge CDN
  - **INP** (Responsiveness): Minimize `'use client'` JS, keep heavy transforms on Server Components, use `useTransition`
  - **CLS** (Visual Stability): Explicit `next/image` dimensions, `next/font`, Suspense skeletons matching final height

## 9. SEO, Metadata & Production Deployment
### Metadata API & Dynamic OG Images
- **Static vs Dynamic Metadata**: `export const metadata` for static pages; `export async function generateMetadata({ params })` for dynamic slugs (auto-deduped with `page.tsx` via `React.cache` / Request Memoization!)
- **File-Based SEO Routes**: `app/sitemap.ts`, `app/robots.ts`, and `app/opengraph-image.tsx` (generates PNG social preview cards dynamically on the fly using `next/og` / Satori!)
### Self-Hosting (Docker / K8s) vs Vercel
- **`output: 'standalone'`**: Traces only required files & `node_modules` into `.next/standalone/server.js` — shrinks Docker images from ~1.2 GB down to ~150 MB! (Install **`sharp`** for production `next/image` optimization)
- **Multi-Pod Split-Brain Cache Trap *(Senior Interview Classic)***:
  - Running 3+ Docker/Kubernetes pods with the default **local filesystem Data Cache** causes Pod A to revalidate ISR while Pods B & C still serve stale data!
  - **Fix**: Configure a custom shared **`cacheHandler`** backed by **Redis** (or disable ISR in favor of CDN `s-maxage` + `stale-while-revalidate`)
- **Static Export (`output: 'export'`)**: Outputs pure HTML/CSS/JS for Firebase/S3/GitHub Pages — **disables** SSR, Middleware, Server Actions, API Route Handlers, and default `next/image` server optimization!
### Observability, `after()` & Testing Strategy
- **`after()` (`next/server`)**: Schedules non-blocking work (analytics, audit logs, welcome emails) to run **after** the response finishes streaming — keeps TTFB fast
- **`instrumentation.ts`**: Standard `register()` startup hook for initializing OpenTelemetry tracing, Sentry, and runtime diagnostics
- **Testing App Router Apps *(Interview Favorite)***:
  - **Vitest / Jest + RTL**: Best for Client Components and pure DAL/service functions (jsdom does **not** natively run async Server Components!)
  - **Playwright (E2E)**: Essential for verifying async RSC rendering, `<Suspense>` streaming, Server Actions, Middleware redirects, and auth cookies end-to-end

## 10. Interview Traps & System Design Playbook
### Top 8 High-Frequency Next.js Interview Questions
- **1. What happens if you import a Server Component into a `'use client'` file?**
  - It gets pulled across the module boundary into the **client bundle** (failing if it uses Node/DB APIs). Fix: pass it as **`children` / slot props** from a parent Server Component!
- **2. What changed in caching between Next.js 14 and Next.js 15+?**
  - `fetch()`, `GET` Route Handlers, and client Router Cache `page` segments flipped from **cached-by-default** to **uncached (`no-store` / `staleTime: 0`)** by default!
- **3. Why does `redirect()` silently fail inside a `try/catch` block?**
  - `redirect()` throws a special `NEXT_REDIRECT` error internally; the `catch` swallows it. Place `redirect()` *outside* `try/catch` or rethrow via `isRedirectError(err)`.
- **4. Why shouldn't you rely solely on Middleware for authentication?**
  - Defense-in-depth (and CVE-2025-29927 lesson): Middleware handles optimistic redirects only; authoritative session + RBAC checks belong in your **Data Access Layer (DAL)**.
- **5. `layout.tsx` vs `template.tsx`, and why doesn't `error.tsx` catch sibling layout errors?**
  - `layout` persists state while `template` remounts per navigation. `error.tsx` renders *inside* its sibling `layout.tsx`, so layout crashes bubble to the *parent* `error.tsx` or `global-error.tsx`.
- **6. Why must Server Actions verify auth & validate with Zod?**
  - `'use server'` functions compile into **publicly reachable HTTP POST endpoints** — anyone can invoke them directly with `curl`, bypassing your client UI!
- **7. How do you fix stale/inconsistent ISR across multiple Kubernetes pods?**
  - Replace the default per-container filesystem cache with a shared **Redis `cacheHandler`** in `next.config.js`.
- **8. Why is `fetch('/api/data')` inside a Server Component an anti-pattern?**
  - Adds an extra HTTP hop & JSON round-trip and fails during `next build` when no server is running — call DB/service helpers directly instead.
### 4 System Design Mini-Blueprints
- **E-Commerce Product Page**: **PPR** (static CDN shell: title, specs, images) + `<Suspense>` dynamic holes (live inventory, cart badge, user price) + On-demand `revalidateTag` on CMS/price webhooks
- **Multi-Tenant SaaS Dashboard**: Middleware/Proxy inspects `Host` subdomain (`acme.app.com`) $\rightarrow$ rewrites to `/tenants/acme/...` + **DAL** enforces `tenant_id` RBAC on every query
- **Instagram-Style Photo Modal**: Feed + **`@modal` Parallel Route** + **`(.)photo/[id]` Intercepting Route** + `default.tsx` returning `null`
- **AI Streaming Chat App**: **`route.ts` Route Handler** returning `ReadableStream` (SSE tokens) + Client chat UI (`useOptimistic`) + **Server Action** persisting completed messages to Postgres
