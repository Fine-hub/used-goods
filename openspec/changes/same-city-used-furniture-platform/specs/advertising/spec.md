## ADDED Requirements

### Requirement: Platform admin can configure ad placements
The system SHALL support placements `home_banner`, `list_feed`, and `detail_sidebar`. A `platform_admin` MUST be able to create an ad with creative, destination URL, date window, optional city/community targeting, and enabled flag.

#### Scenario: Create scheduled ad
- **WHEN** a platform admin creates an enabled ad for `list_feed` targeting city Hangzhou with a future end date
- **THEN** the ad is stored and eligible for that feed when current time is inside the window

#### Scenario: Non-admin cannot create ads
- **WHEN** a seller or guest creates an ad
- **THEN** the system denies the request

### Requirement: Feeds insert eligible ads
The system SHALL insert eligible ads into the corresponding placement without replacing all listings. If no ad is eligible, the placement MUST render empty and listings MUST still load.

#### Scenario: Eligible ad shown in list
- **WHEN** a guest loads the city list and an enabled in-window `list_feed` ad targets that city
- **THEN** the response includes that ad in the list placement

#### Scenario: Expired ad hidden
- **WHEN** the current time is after the ad end time
- **THEN** the ad is not included in any placement

### Requirement: Impressions and clicks are recorded
The system SHALL record impression counts when an ad is served and click counts when the ad destination is opened via the platform redirect. Counts MUST be increment-only and MUST NOT require the viewer to be logged in.

#### Scenario: Click increments
- **WHEN** a guest clicks a served ad
- **THEN** the ad click count increases by one and the user is sent to the destination URL
