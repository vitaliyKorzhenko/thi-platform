# THI Platform Architecture

## Overview

THI Platform is a multi-tenant SaaS platform for quality management, gamification, and career progression of specialists. It implements a service-oriented architecture (SOA) with event-driven patterns.

## High-Level Architecture (C4 - Level 2)

```
┌─────────────────────────────────────────────────────────────────┐
│                        External Systems                          │
├─────────────────────────────────────────────────────────────────┤
│  ┌─────────────┐   ┌──────────────┐   ┌───────────────┐       │
│  │   Legacy    │   │  AI Engine   │   │   CRM/NPS     │       │
│  │   System    │   │              │   │   System      │       │
│  └──────┬──────┘   └──────┬───────┘   └───────┬───────┘       │
└─────────┼──────────────────┼───────────────────┼───────────────┘
          │                  │                   │
          │ (Embeds Widget)  │ (Webhooks)        │ (Webhooks)
          │                  │                   │
┌─────────▼──────────────────▼───────────────────▼───────────────┐
│                      THI Platform                               │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  ┌────────────────────────────────────────────────────────┐    │
│  │              API Gateway & BFF (Express)               │    │
│  │  - Authentication (JWT)                                │    │
│  │  - Rate Limiting                                       │    │
│  │  - Multi-tenant Context Extraction                     │    │
│  └────┬──────────────┬──────────────┬──────────────┬──────┘    │
│       │              │              │              │            │
│  ┌────▼─────┐  ┌────▼─────┐  ┌────▼─────┐  ┌────▼─────┐      │
│  │ Specialist│  │Management│  │  Admin   │  │ Webhooks │      │
│  │    API    │  │   API    │  │   API    │  │Receiver  │      │
│  └────┬──────┘  └────┬─────┘  └────┬─────┘  └────┬─────┘      │
│       │              │              │              │            │
│  ┌────▼──────────────▼──────────────▼──────────────▼──────┐   │
│  │                  Core Services                           │   │
│  │  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐    │   │
│  │  │ THI Engine  │  │  AE Engine  │  │Grade Engine │    │   │
│  │  │             │  │             │  │             │    │   │
│  │  │ - Calculate │  │ - Loot Box  │  │ - Daily Job │    │   │
│  │  │ - Escalate  │  │ - RNG       │  │ - Batch     │    │   │
│  │  │ - Buffs     │  │ - Mastery   │  │ - Rules     │    │   │
│  │  └─────────────┘  └─────────────┘  └─────────────┘    │   │
│  └──────────────────────────────────────────────────────────┘   │
│                         │                                        │
│  ┌──────────────────────▼─────────────────────────────────┐    │
│  │           Message Queue (Bull + Redis)                  │    │
│  │  - Webhook events                                       │    │
│  │  - Notifications                                        │    │
│  │  - Async processing                                     │    │
│  └──────────────────────┬───────────────────────────────┬─┘    │
│                         │                               │       │
│  ┌──────────────────────▼─────────────────┐  ┌────────▼────┐  │
│  │     Worker Service (Bull)               │  │ Grade Job   │  │
│  │  - Process webhooks                     │  │ (Cron)      │  │
│  │  - Create cases                         │  │             │  │
│  │  - Issue loot boxes                     │  └─────────────┘  │
│  └─────────────────────────────────────────┘                   │
│                         │                                       │
│  ┌──────────────────────▼───────────────────────────────────┐ │
│  │              Database (PostgreSQL)                        │ │
│  │  - Multi-tenant data isolation (project_id filter)       │ │
│  │  - Projects, Users, ProjectMemberships                   │ │
│  │  - Cases, ViolationMatrix, CaseHistory                   │ │
│  │  - Artifacts, LootBoxes, Inventory                       │ │
│  │  - Translations                                           │ │
│  └───────────────────────────────────────────────────────────┘ │
└─────────────────────────────────────────────────────────────────┘
                              │
                              │ (HTTP/HTTPS)
                              │
┌─────────────────────────────▼───────────────────────────────────┐
│                      Frontend Applications                       │
├─────────────────────────────────────────────────────────────────┤
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐         │
│  │    Admin     │  │   Curator    │  │   Mentor     │         │
│  │   Portal     │  │   Portal     │  │   Portal     │         │
│  │ (React SPA)  │  │ (React SPA)  │  │ (React SPA)  │         │
│  └──────────────┘  └──────────────┘  └──────────────┘         │
│                                                                  │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │         Embeddable Widget (Sandboxed Iframe)              │  │
│  │  - Embedded in external system                            │  │
│  │  - postMessage communication                              │  │
│  │  - Server-to-Server token exchange                        │  │
│  └──────────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────┘
```

## Key Architectural Decisions

### 1. Multi-Tenancy Model: Shared Database, Shared Schema

**Decision:** Use a single database with `project_id` column isolation.

**Rationale:**
- Most cost-effective and maintainable approach
- Easy schema migrations (single schema to migrate)
- Simple backup and disaster recovery
- Scales to thousands of tenants

**Implementation:**
- Automatic tenant isolation via middleware (`AsyncLocalStorage`)
- ORM-level global query filters
- All tenant-specific tables have `project_id` column

**Security Measures:**
- JWT token contains `projectId` claim
- Middleware extracts and validates tenant context
- Repository layer automatically adds `WHERE project_id = ?` to all queries
- No manual filtering required in business logic (prevents developer errors)

### 2. Event-Driven Architecture for Webhooks

**Decision:** Accept webhooks synchronously (202 Accepted), process asynchronously.

**Rationale:**
- External systems require fast response times
- Platform must handle burst traffic (e.g., 1000 webhooks in 1 minute)
- Business logic is complex and may take time (escalation checks, THI calculations)
- Enables retry logic and fault tolerance

**Flow:**
1. External system sends webhook → API verifies HMAC signature
2. API immediately adds event to queue → returns 202 Accepted
3. Worker service processes event asynchronously
4. If processing fails, queue retries with exponential backoff

### 3. Three Core Engines

#### THI Engine (Health Index)
- **Purpose:** Calculate specialist's quality score in real-time
- **Algorithm:** `THI = 1000 - penalties + buffs`
- **Triggers:** Case creation/resolution, buff expiration
- **Features:**
  - Escalation rules (repeat violations increase severity)
  - Temporary buffs (e.g., +50 THI for 14 days)
  - Exemplary status tracking (THI > 950 for 90 days)

#### AE Engine (Artifact Economy)
- **Purpose:** Gamification via "loot boxes" and achievements
- **Algorithm:** 
  - **Part 1 (RNG):** Weighted random selection for rarity
  - **Part 2 (Skill):** THI-based mastery level assignment
- **Example:** 30-day avg THI of 975 → Etalon mastery, weight 1/111 → Legendary rarity = "Legendary Etalon Diploma"

#### Grade Engine (Career Progression)
- **Purpose:** Automated grade promotions/demotions
- **Type:** Daily batch job (not real-time)
- **Rationale:** Grade decisions require stable 30/180-day aggregates
- **Logic:** Parameterized rules engine (configurable via Admin UI)

### 4. Translation System (i18n)

**Decision:** Central `Translations` table with fallback logic.

**Flow:**
1. API receives request with `Accept-Language: pl-PL`
2. Query `Translations` table for Polish translation
3. If not found, fallback to project's `default_language_code`
4. Return translation or null

**Rationale:**
- Avoids JSON columns (difficult to query)
- Avoids multiple columns per language (not scalable)
- Enables partial translations (only translate what's needed)

### 5. Case Management: Separation of Concerns

**Tables:**
- `Cases` - Current state (active cases affecting THI)
- `CaseHistory` - Immutable audit log (all events)

**Rationale:**
- `Cases` is small and fast for real-time THI calculation
- `CaseHistory` is append-only, used for analytics and "repeat rule" checks
- When case closes (Green/Blue), it's deleted from `Cases` but remains in `CaseHistory`

### 6. Verifiable Credentials (W3C VC Standard)

**Decision:** Implement public credential pages with W3C VC JSON-LD.

**Benefits:**
- Cryptographically verifiable (with digital signature)
- SEO-friendly (structured data)
- LinkedIn integration (native credential import)
- Shareable public URLs

**Implementation:**
- Each diploma gets unique UUID
- Public page at `/credentials/{uuid}` returns HTML + JSON-LD
- HTML includes Open Graph meta tags for social sharing
- JSON-LD follows W3C VC Data Model 2.0

### 7. Embeddable Widget Security

**Decision:** Sandboxed iframe with postMessage + Server-to-Server auth.

**Flow:**
1. External system's backend calls `POST /api/v1/widget/get-token` (with secret key)
2. THI backend generates short-lived (60s) JWT
3. External system's frontend loads widget iframe
4. External system sends JWT to iframe via `postMessage`
5. Iframe uses JWT for authenticated API calls

**Security Benefits:**
- Widget cannot access external system's cookies/localStorage
- Widget cannot execute arbitrary JS in parent context
- JWT is short-lived (mitigates token theft)
- Server-to-Server auth prevents token generation by client

## Data Flow Examples

### Example 1: AI Violation Detection

```
1. AI System → POST /api/v1/events
   {
     "event_type": "ai.violation.detected",
     "external_specialist_id": "ext_logo_123",
     "payload": { "violation_code": "COMM_001", ... }
   }

2. API Gateway → Verify HMAC signature → Add to Queue → 202 Accepted

3. Worker Service → Process event
   3a. Find specialist (by external_id)
   3b. Find violation definition (by code)
   3c. Create PENDING case (Yellow)
   3d. Add to CaseHistory

4. Curator opens Portal → GET /api/v1/management/queue?status=Pending

5. Curator verifies → POST /api/v1/management/cases/901/verify
   5a. Check escalation (repeat rule in last 180 days)
   5b. If 3rd occurrence → escalate severity
   5c. Change status to ACTIVE (Red)
   5d. THI Engine → Recalculate THI (1000 - 75 = 925)
```

### Example 2: Opening a Loot Box

```
1. Achievement event → Worker issues loot box

2. Specialist opens widget → POST /api/v1/specialist/lootbox/open
   { "lootboxId": 5 }

3. AE Engine → Open loot box
   3a. Get contents with weights: [Diploma:10, Badge:100]
   3b. Random roll: rand(1, 110) = 8
   3c. Weighted selection: 8 <= 10 → Diploma wins!
   3d. Get 30-day avg THI: 976
   3e. Assign mastery: 976 > 975 → Etalon
   3f. Create inventory item: "Rare Etalon Diploma"
   3g. Return result with credential UUID

4. Specialist views credential → GET /credentials/{uuid}
   Returns W3C VC JSON-LD + HTML page
```

## Scalability Considerations

### Horizontal Scaling
- **API Server:** Multiple instances behind load balancer
- **Worker Service:** Multiple instances consuming from same queue
- **Database:** Read replicas for analytics, connection pooling

### Performance Optimization
- **Caching:** Redis for frequently accessed data (project configs, translations)
- **Indexing:** Composite indexes on `(project_id, status)`, `(membership_id, status)`
- **Query Optimization:** Avoid N+1 queries via eager loading

### Monitoring
- Health checks on `/health` endpoint
- Queue metrics (length, processing rate)
- Database query performance (slow query log)
- API response times (p50, p95, p99)

## Security Architecture

### Authentication Flow
1. User logs in to external system
2. External system generates JWT with THI claims
3. JWT contains: `userId`, `projectId`, `membershipId`, `role`
4. JWT signed with shared secret
5. THI Platform verifies JWT signature on every request

### Authorization
- Role-based access control (RBAC)
- Roles: Specialist, Curator, Mentor, Admin
- Middleware checks role for endpoint access
- Curators → Communication & Admin pillars only
- Mentors → Clinical pillar only

### Data Isolation
- Automatic via `project_id` filter
- No cross-tenant data leakage possible
- Even if developer forgets to filter, ORM adds it automatically

## Technology Stack Summary

| Component | Technology | Justification |
|-----------|-----------|---------------|
| Backend Runtime | Node.js | JavaScript ecosystem, async I/O, large community |
| Backend Framework | Express | Lightweight, flexible, middleware architecture |
| Database | PostgreSQL | ACID compliance, JSONB support, mature |
| ORM | TypeORM | TypeScript support, decorators, migrations |
| Queue | Bull (Redis) | Robust, retries, job scheduling, dashboard |
| Frontend Framework | React | Component-based, large ecosystem, TypeScript support |
| State Management | TanStack Query | Server state caching, auto-refetch, optimistic updates |
| Build Tool | Vite | Fast HMR, modern ESM support |
| Authentication | JWT | Stateless, standard, easy integration |
| Real-time | Socket.io (future) | WebSocket with fallback, rooms for multi-tenant |

## Future Enhancements

1. **WebSocket Integration:** Real-time notifications for case updates, loot box drops
2. **Analytics Dashboard:** Cohort analysis, THI trends, violation patterns
3. **Mobile Apps:** Native iOS/Android apps for specialists
4. **AI Integration:** Direct integration with AI platform for automated case creation
5. **Advanced Reporting:** Custom report builder for admins
6. **Multi-language Support:** Full UI translation (currently backend-only)

