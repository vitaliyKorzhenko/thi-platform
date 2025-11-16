# THI Platform API Documentation

Base URL: `https://api.yourdomain.com/api/v1`

## Authentication

All protected endpoints require JWT Bearer token:

```http
Authorization: Bearer <your-jwt-token>
```

JWT Payload structure:
```json
{
  "userId": "uuid",
  "projectId": 123,
  "membershipId": 456,
  "role": "Specialist|Curator|Mentor|Admin",
  "email": "user@example.com"
}
```

## Specialist Endpoints

### GET /specialist/profile

Returns the specialist's dashboard data.

**Response:**
```json
{
  "success": true,
  "data": {
    "full_name": "John Doe",
    "current_thi_score": 925,
    "current_grade": "B",
    "is_exemplary_status": false,
    "is_blocked_from_new_students": false,
    "active_cases": [
      {
        "case_id": 801,
        "violation_name": "Did not praise the child",
        "severity": "Medium",
        "penalty": 75,
        "deadline": "2024-12-01T00:00:00Z"
      }
    ],
    "thi_details": {
      "total_penalty": 75,
      "total_buffs": 0,
      "active_cases_count": 1,
      "active_buffs_count": 0
    }
  }
}
```

### GET /specialist/achievements

Returns the specialist's trophy room (inventory).

**Response:**
```json
{
  "success": true,
  "data": {
    "badges": [
      {
        "artifact_name": "10 Ideal Lessons",
        "rarity": "Common",
        "mastery": "Specialist",
        "received_at": "2024-11-15T12:00:00Z"
      }
    ],
    "diplomas": [
      {
        "artifact_name": "Dysarthria Specialist",
        "rarity": "Legendary",
        "mastery": "Etalon",
        "received_at": "2024-11-01T12:00:00Z",
        "credential_url": "/credentials/uuid-here"
      }
    ]
  }
}
```

### POST /specialist/lootbox/open

Opens a loot box and generates an artifact.

**Request:**
```json
{
  "lootboxId": 1
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "inventoryId": 123,
    "artifactId": 5,
    "artifactName": "Dysarthria Master",
    "artifactType": "Diploma",
    "generatedRarity": "Rare",
    "generatedMastery": "Master",
    "credentialUuid": "uuid-here"
  }
}
```

## Management Endpoints (Curator/Mentor)

### GET /management/queue

Get cases queue for verification.

**Query Parameters:**
- `status` (optional): "Pending" | "Active"
- `pillar` (optional): "Clinical" | "Communication" | "Admin"

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "case_id": 901,
      "specialist_name": "John Doe",
      "violation_code": "COMM_001",
      "violation_pillar": "Communication",
      "severity": "Medium",
      "status": "Pending",
      "created_at": "2024-11-15T10:00:00Z",
      "evidence": {
        "lesson_id": "lesson_123",
        "timestamp": "00:14:32",
        "text": "Did not praise the child"
      }
    }
  ]
}
```

### POST /management/cases/:id/verify

Verify a PENDING case (Yellow → Red).

**Request:**
```json
{
  "deadline_for_fix": "2024-12-01"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Case verified successfully",
  "data": {
    "case_id": 901,
    "status": "Active",
    "current_penalty": 75
  }
}
```

### POST /management/cases/:id/resolve

Resolve an ACTIVE case (Red → Green).

**Response:**
```json
{
  "success": true,
  "message": "Case resolved successfully"
}
```

### POST /management/cases/:id/reject

Reject a PENDING case (Yellow → Blue).

**Request:**
```json
{
  "reason": "False positive from AI"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Case rejected successfully"
}
```

## Admin Endpoints

### Violation Matrix

#### GET /admin/violations

Get all violations for current project.

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "violation_id": 1,
      "violation_code": "COMM_001",
      "pillar": "Communication",
      "default_severity": "Medium",
      "default_penalty_score": 75,
      "escalation_rule_type": "Count",
      "escalation_count": 3,
      "escalation_target_severity": "High",
      "responsible_verifier_role": "Curator"
    }
  ]
}
```

#### POST /admin/violations

Create a new violation.

**Request:**
```json
{
  "violation_code": "COMM_002",
  "pillar": "Communication",
  "default_severity": "Low",
  "default_penalty_score": 25,
  "escalation_rule_type": "None",
  "responsible_verifier_role": "Curator"
}
```

#### PUT /admin/violations/:id

Update a violation.

#### DELETE /admin/violations/:id

Delete a violation.

### Artifacts

#### GET /admin/artifacts

Get all artifacts.

#### POST /admin/artifacts

Create a new artifact.

**Request:**
```json
{
  "artifact_code": "DIPLOMA_DYSARTHRIA",
  "type": "Diploma",
  "default_rarity": "Rare"
}
```

### Loot Boxes

#### GET /admin/lootboxes

Get all loot boxes with contents.

#### POST /admin/lootboxes

Create a new loot box.

**Request:**
```json
{
  "name": "NPS 10 Reward",
  "trigger_event": "NPS_10_Received"
}
```

#### POST /admin/lootboxes/:id/contents

Add content to a loot box.

**Request:**
```json
{
  "artifact_id": 5,
  "rarity_weight": 10
}
```

#### DELETE /admin/lootboxes/:lootboxId/contents/:contentId

Remove content from a loot box.

### Translations

#### POST /admin/translations

Set a translation.

**Request:**
```json
{
  "entity_type": "ViolationMatrix",
  "entity_id": 1,
  "field_name": "name",
  "language_code": "en-US",
  "value": "Did not praise the child"
}
```

## Webhook Endpoint

### POST /events

Receives webhook events from external systems (AI, CRM).

**Security:** Requires HMAC-SHA256 signature in `X-Hub-Signature-256` header.

**Request:**
```json
{
  "event_type": "ai.violation.detected",
  "timestamp": "2024-11-15T10:00:00Z",
  "external_specialist_id": "ext_logo_123",
  "project_external_id": "govorka_ru",
  "payload": {
    "lesson_id": "lesson_abc",
    "violation_code": "COMM_001",
    "evidence_timestamp": "00:14:32",
    "evidence_text": "..."
  }
}
```

**Response:**
```json
{
  "success": true,
  "message": "Event accepted for processing"
}
```

**Supported Event Types:**
- `ai.violation.detected` - AI detected a violation
- `crm.client.churned` - Client stopped learning
- `achievement.10_ideal_lessons` - 10 perfect lessons milestone
- `achievement.nps_10_received` - Received NPS score of 10

## Public Endpoints

### GET /credentials/:uuid

Public verifiable credential page (W3C VC standard).

**Response (JSON):**
```json
{
  "success": true,
  "data": {
    "@context": "https://www.w3.org/ns/credentials/v2",
    "id": "https://yourdomain.com/credentials/uuid",
    "type": ["VerifiableCredential", "AchievementCredential"],
    "issuer": "https://yourdomain.com",
    "issuanceDate": "2024-11-01T12:00:00Z",
    "credentialSubject": {
      "name": "John Doe",
      "achievement": {
        "name": "Dysarthria Specialist",
        "type": "Diploma",
        "rarity": "Legendary",
        "mastery": "Etalon"
      }
    }
  }
}
```

**Response (HTML):** 
Returns a formatted HTML page with embedded JSON-LD for SEO and social sharing.

## Error Responses

All errors follow this format:

```json
{
  "success": false,
  "error": "Error message here"
}
```

**Common HTTP Status Codes:**
- `200` - Success
- `201` - Created
- `202` - Accepted (async processing)
- `400` - Bad Request
- `401` - Unauthorized (missing/invalid token)
- `403` - Forbidden (insufficient permissions)
- `404` - Not Found
- `500` - Internal Server Error

## Rate Limiting

- **Rate Limit:** 100 requests per 15 minutes per IP
- **Headers:**
  - `X-RateLimit-Limit`: Total requests allowed
  - `X-RateLimit-Remaining`: Remaining requests
  - `X-RateLimit-Reset`: Timestamp when limit resets

