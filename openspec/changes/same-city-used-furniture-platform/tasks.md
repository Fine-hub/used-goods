## 1. Project bootstrap

- [x] 1.1 Initialize Next.js (App Router) + TypeScript in the repo root
- [x] 1.2 Add PostgreSQL access (Prisma or Drizzle), env example, and first migration runner
- [x] 1.3 Add S3-compatible upload client with local/MinIO fallback
- [x] 1.4 Add module folders: identity, community, listing, order, advertising, security, clients
- [x] 1.5 Add desktop (`/web`) and mobile (`/m`) layout shells sharing session cookies

## 2. Identity and roles

- [x] 2.1 Model User, Role, UserRole, session; hash passwords; HTTP-only session cookie
- [x] 2.2 Implement register, login, logout APIs plus desktop and mobile sign-in pages
- [x] 2.3 Enforce RBAC middleware (buyer, seller, courier, property, platform_admin)
- [x] 2.4 Bind property users to communities; deny unbound property moderation
- [x] 2.5 Allow guests to hit public GETs only; reject guest writes

## 3. Community governance

- [x] 3.1 Model City and Community; admin CRUD for cities/communities
- [x] 3.2 Build property moderation queue filtered by bound communities
- [x] 3.3 Implement listing approve / reject-with-reason / take-down
- [x] 3.4 Implement complaint create + property resolve / escalate to platform admin
- [x] 3.5 Allow platform_admin to proxy-moderate any community

## 4. Furniture listings

- [x] 4.1 Model Listing (status pending/rejected/published/taken_down/sold) with photos
- [x] 4.2 Seller create/edit/resubmit flow that lands in pending
- [x] 4.3 Public city feed + community filter returning only published listings
- [x] 4.4 Seller "my listings" across all statuses; take down published items
- [x] 4.5 Enforce listing validation (title, price, community required)

## 5. Orders and delivery

- [x] 5.1 Model Order (requested/confirmed/declined/completed) and block guest/duplicate open orders
- [x] 5.2 Buyer place order; seller confirm/decline; complete trade and unpublish listing
- [x] 5.3 Model DeliveryJob; create only from completed orders; assign courier
- [x] 5.4 Courier status updates picked_up → delivered only on assigned jobs
- [x] 5.5 Property view of jobs with pickup or dropoff in bound community
- [x] 5.6 In-app notification or list badge for new orders and assigned jobs

## 6. Advertising

- [x] 6.1 Model Ad with placements home_banner, list_feed, detail_sidebar, schedule, targeting, enabled
- [x] 6.2 Platform admin CRUD for ads; deny non-admin writes
- [x] 6.3 Insert eligible ads into home/list/detail responses; empty placement if none
- [x] 6.4 Record impressions on serve and clicks via redirect

## 7. Public security

- [x] 7.1 Hide seller phone and room number from guests; reveal after login+order (or admin/property)
- [x] 7.2 Constrain uploads: JPEG/PNG/WebP, size limit, daily quota; reject svg/exe
- [x] 7.3 Rate-limit register, login, listing create, order create by IP and user
- [x] 7.4 Audit log for login failure, role change, approve/reject, order complete, delivery assign, ad toggle
- [x] 7.5 Production checklist: HTTPS cookies, secrets in env, disable debug routes

## 8. Desktop and mobile clients

- [x] 8.1 Redirect or deep-link phone-width visitors from `/web` to `/m`; optional "电脑版" on mobile
- [x] 8.2 Build mobile listing feed, detail, post, order, and courier job screens without horizontal scroll of primary content
- [x] 8.3 Build desktop listing feed/detail/post/order plus property and platform admin tables
- [x] 8.4 Add mobile reduced moderation queue (approve/reject); keep ad CRUD desktop-only in the UI
- [x] 8.5 Add Web App Manifest for mobile "add to home screen" (no full offline cache required)

## 9. Verification

- [x] 9.1 Add tests or scripted cases covering guest browse, pending-then-publish, order-to-delivery, ad serve, RBAC denials
- [x] 9.2 Manually walk the five personas plus ads on desktop width and phone width
- [x] 9.3 Confirm the same session works on `/web` and `/m` after one login
