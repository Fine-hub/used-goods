## ADDED Requirements

### Requirement: Buyer can create an order on a published listing
The system SHALL allow a user with `buyer` to create an order (预约看货 or 意向购买) against a `published` listing. Guests MUST NOT create orders. Duplicate open orders by the same buyer on the same listing MUST be rejected.

#### Scenario: Buyer places order
- **WHEN** a logged-in buyer submits an order on a published listing
- **THEN** an order is created in `requested` status and the seller is notified in-app

#### Scenario: Guest cannot order
- **WHEN** a guest submits an order
- **THEN** the system rejects it as unauthenticated

### Requirement: Seller confirms or declines orders
The system SHALL allow the listing owner to confirm or decline `requested` orders. Confirmed orders MUST be `confirmed`. Completed trades MUST set order to `completed` and the listing MUST leave `published` (sold or taken down per seller choice defaulting to sold).

#### Scenario: Seller confirms then both complete
- **WHEN** the seller confirms a requested order and later marks the trade completed
- **THEN** the order is `completed` and the listing is no longer `published`

#### Scenario: Seller declines
- **WHEN** the seller declines a requested order
- **THEN** the order is `declined` and the listing remains `published`

### Requirement: Completed order can create a delivery job
The system SHALL allow the seller (or buyer if the listing offered delivery) to create a `DeliveryJob` from a `completed` order. The job MUST include pickup community, dropoff text, and optional fee note. The system SHALL allow assigning the job to a user with `courier`.

#### Scenario: Assign courier
- **WHEN** a delivery job is created from a completed order and assigned to a courier
- **THEN** the courier can see the job and update status to `picked_up` then `delivered`

#### Scenario: No delivery before completion
- **WHEN** a user tries to create a delivery job from a non-completed order
- **THEN** the system rejects the request

### Requirement: Courier can only update assigned jobs
The system SHALL allow a courier to update status only on jobs assigned to them. Property of the pickup community MAY view delivery jobs that pick up or drop off in that community.

#### Scenario: Other courier cannot update
- **WHEN** courier B updates a job assigned to courier A
- **THEN** the system denies the update

#### Scenario: Property sees community jobs
- **WHEN** property of community A lists delivery jobs
- **THEN** jobs with pickup or dropoff community A are visible
