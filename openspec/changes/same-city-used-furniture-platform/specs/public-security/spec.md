## ADDED Requirements

### Requirement: Unauthenticated writes are denied
The system SHALL require authentication for creating or mutating listings, orders, delivery jobs, complaints, ads, and moderation actions. Public read of published listings and eligible ads MUST remain available without login.

#### Scenario: Anonymous POST listing
- **WHEN** an unauthenticated client POSTs a listing
- **THEN** the system returns an authentication error and stores nothing

### Requirement: Uploads are constrained
The system SHALL accept listing and ad images only in allowed types (JPEG, PNG, WebP) and MUST enforce a per-file size limit and per-user daily upload quota. Executable or SVG uploads MUST be rejected.

#### Scenario: Oversized file rejected
- **WHEN** a seller uploads an image larger than the configured size limit
- **THEN** the system rejects the file and does not persist it

#### Scenario: Disallowed type rejected
- **WHEN** a user uploads a `.exe` or `.svg` as a listing image
- **THEN** the system rejects the upload

### Requirement: Write APIs are rate limited
The system SHALL rate-limit registration, login, listing create, and order create by IP and by user id when authenticated. Excess requests MUST be rejected with a rate-limit error.

#### Scenario: Burst registration blocked
- **WHEN** the same IP exceeds the registration rate limit
- **THEN** further registration attempts are rejected until the window resets

### Requirement: Sensitive contact is hidden from guests
The system SHALL NOT expose seller phone or exact room number to guests. Authenticated buyers (or property/platform admin) MAY view contact after an order is `requested` or as configured for published listings after login.

#### Scenario: Guest sees no phone
- **WHEN** a guest opens a published listing detail
- **THEN** phone and room number are omitted from the response

#### Scenario: Buyer with order can see contact
- **WHEN** a buyer who has a `requested` or later order on the listing opens the detail
- **THEN** the seller contact fields are included

### Requirement: Security-relevant actions are audited
The system SHALL append audit records for login failures, role changes, listing approve/reject, order complete, delivery assign, and ad enable/disable. Audit records MUST include actor id (or anonymous), action, target type/id, and timestamp.

#### Scenario: Approval is audited
- **WHEN** property approves a listing
- **THEN** an audit row is stored with the property user, action `listing.approve`, and listing id
