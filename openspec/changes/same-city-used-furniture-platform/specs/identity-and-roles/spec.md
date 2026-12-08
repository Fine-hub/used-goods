## ADDED Requirements

### Requirement: Guest can browse without an account
The system SHALL allow unauthenticated visitors (游客) to view published furniture listings and public ads in a selected city. Guests MUST NOT create listings, orders, delivery jobs, reviews, or contact reveals.

#### Scenario: Guest views city listing feed
- **WHEN** a guest opens the city furniture feed
- **THEN** the system returns only `published` listings for that city and public ads for the feed slot

#### Scenario: Guest is blocked from posting
- **WHEN** a guest submits a create-listing request
- **THEN** the system rejects it as unauthenticated

### Requirement: User can register and sign in
The system SHALL allow a person to register with email and password, sign in, and sign out. Passwords MUST be stored hashed. Sessions MUST be issued as HTTP-only cookies suitable for HTTPS.

#### Scenario: Successful registration and login
- **WHEN** a new user registers with a unique email and valid password and then signs in
- **THEN** the system creates the user and establishes an authenticated session

#### Scenario: Duplicate email is rejected
- **WHEN** a user registers with an email that already exists
- **THEN** the system rejects the registration and does not create a second account

### Requirement: Authenticated user can hold multiple roles
The system SHALL support roles `buyer`, `seller`, `courier`, `property`, and `platform_admin`. A user MAY hold more than one role. Authorization MUST be checked per action, not only at login. Role `property` MUST be bound to one or more communities.

#### Scenario: Seller posts while also being a buyer
- **WHEN** a user with both `seller` and `buyer` roles creates a listing
- **THEN** the system accepts the listing under the seller permission

#### Scenario: Courier cannot approve listings
- **WHEN** a user with only `courier` requests to approve a pending listing
- **THEN** the system denies the request

### Requirement: Property role requires community binding
The system SHALL NOT grant community moderation until an administrator binds `property` to specific communities. Unbound property role MUST have no community scope.

#### Scenario: Bound property accesses own community queue
- **WHEN** a property user bound to community A opens the moderation queue
- **THEN** the system shows pending listings only for community A

#### Scenario: Unbound property has empty scope
- **WHEN** a user marked property but bound to zero communities opens the queue
- **THEN** the system shows no listings and forbids approve/reject
