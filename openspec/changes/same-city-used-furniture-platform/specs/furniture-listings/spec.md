## ADDED Requirements

### Requirement: Seller can create a furniture listing
The system SHALL allow a user with `seller` to create a listing with title, description, price, condition, community, photos, and whether delivery is offered. New listings MUST start as `pending` until approved.

#### Scenario: Seller submits complete listing
- **WHEN** a seller submits a valid listing for a community in their city
- **THEN** the listing is stored as `pending` and is not visible to guests

#### Scenario: Invalid listing rejected
- **WHEN** a seller submits a listing missing title or price or community
- **THEN** the system rejects the submission and stores nothing public

### Requirement: Public feed shows only published listings
The system SHALL expose city and optional community filters. Guests and users MUST only see `published` listings in public feeds. Sellers MUST see their own listings in all statuses in a private list.

#### Scenario: Filter by community
- **WHEN** a guest filters the city feed by community A
- **THEN** only published listings in community A are returned

#### Scenario: Seller sees own pending item
- **WHEN** a seller opens "my listings"
- **THEN** pending, rejected, published, and taken-down listings they own are visible

### Requirement: Seller can update or take down own listing
The system SHALL allow the owner to edit a pending or rejected listing (resetting to `pending` if previously rejected) and to take down a published listing. Sold listings MUST not remain `published`.

#### Scenario: Take down published listing
- **WHEN** the seller takes down a published listing
- **THEN** guests no longer see it and its status is `taken_down`

#### Scenario: Edit after reject
- **WHEN** a seller edits a rejected listing and resubmits
- **THEN** status returns to `pending` for moderation
