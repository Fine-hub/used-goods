## ADDED Requirements

### Requirement: City and community are first-class records
The system SHALL persist cities and communities. Each community MUST belong to exactly one city. Listings and property bindings MUST reference a community.

#### Scenario: Community created under a city
- **WHEN** a platform admin creates community "阳光花园" under city "杭州"
- **THEN** the community is stored with that city and can be selected on listings

### Requirement: Property can moderate listings in bound communities
The system SHALL allow a property user to approve, reject (with reason), or take down published listings that belong to a bound community. Property MUST NOT moderate other communities.

#### Scenario: Approve pending listing
- **WHEN** property of community A approves a pending listing in A
- **THEN** the listing status becomes `published` and it appears in public feeds

#### Scenario: Reject with reason
- **WHEN** property of community A rejects a pending listing with a reason
- **THEN** the listing status becomes `rejected`, the seller can see the reason, and the listing is not public

#### Scenario: Cross-community moderation denied
- **WHEN** property of community A attempts to approve a listing in community B
- **THEN** the system denies the action

### Requirement: Property can handle complaints for bound communities
The system SHALL allow buyers, sellers, or other authenticated users to file a complaint against a listing or order in a community. Property of that community MUST be able to mark the complaint resolved or escalate to platform admin.

#### Scenario: Complaint filed and visible to property
- **WHEN** a buyer files a complaint on a listing in community A
- **THEN** property bound to A can view the complaint and change its status

### Requirement: Platform admin can proxy-moderate communities without property
The system SHALL allow `platform_admin` to approve or reject listings in any community, including those with no bound property.

#### Scenario: Admin approves listing in unbound community
- **WHEN** a platform admin approves a pending listing whose community has no property user
- **THEN** the listing becomes `published`
