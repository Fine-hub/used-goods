## ADDED Requirements

### Requirement: Desktop web and mobile web are both available
The system SHALL serve a desktop web client and a mobile web (H5) client from the same origin and session. Core marketplace actions (browse published listings, register/login, create listing, place order, courier status update) MUST be completable on both clients except where a requirement explicitly limits a role to one client.

#### Scenario: Guest browses on mobile
- **WHEN** a guest opens the mobile client city feed
- **THEN** the system shows published listings and eligible ads using a mobile layout

#### Scenario: Guest browses on desktop
- **WHEN** a guest opens the desktop client city feed
- **THEN** the system shows published listings and eligible ads using a desktop layout

#### Scenario: Session works across clients
- **WHEN** a user signs in on the desktop client and then opens the mobile client on the same browser origin
- **THEN** the user remains authenticated

### Requirement: Narrow viewports use the mobile client
The system SHALL detect a narrow viewport (or mobile user-agent) on the desktop entry URL and redirect or clearly offer the mobile client. The mobile client MUST remain usable at a typical phone width without horizontal scrolling of primary content.

#### Scenario: Phone hits desktop URL
- **WHEN** a phone-width browser opens the desktop entry path
- **THEN** the system sends the user to the mobile client or shows a control that navigates there in one action

### Requirement: Property and platform admin have a full desktop workspace
The system SHALL provide desktop screens for community moderation queues, complaint handling, city/community admin, and ad CRUD. Ad create/update/disable MUST be available on desktop. The mobile client MUST provide a reduced property queue (approve/reject pending listings in bound communities) and MUST NOT be required to host full ad CRUD.

#### Scenario: Admin configures ads on desktop
- **WHEN** a platform admin opens ad management on desktop
- **THEN** they can create, schedule, target, enable, and disable ads

#### Scenario: Property approves on mobile
- **WHEN** a property user opens the mobile moderation queue
- **THEN** they can approve or reject pending listings for bound communities

### Requirement: Shared API authorizes both clients equally
The system SHALL use the same authenticated APIs for both clients. A permission granted on desktop MUST NOT be denied on mobile solely because of the client, except ad CRUD which MAY be omitted from the mobile UI while remaining forbidden to non-admins on the API.

#### Scenario: Seller posts from mobile
- **WHEN** a seller submits a valid listing from the mobile client
- **THEN** the listing is stored as `pending` the same as a desktop submission
