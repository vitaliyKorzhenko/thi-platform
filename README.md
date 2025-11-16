# THI Platform

Multi-tenant SaaS platform for Quality Management, Gamification, and Career Progression.

## Architecture

This platform implements a service-oriented architecture (SOA) with event-driven patterns for asynchronous processing.

### Key Features

- **Multi-tenancy**: Isolated projects with shared database architecture
- **THI Engine**: Health Index calculation with buffs/debuffs system
- **AE Engine**: Artifact Economy with loot boxes and rarity system
- **Grade Engine**: Automated career progression system
- **Real-time Updates**: WebSocket-based notifications
- **Verifiable Credentials**: W3C VC standard for public credentials
- **i18n Support**: Multi-language with translation fallback

## Project Structure

```
thi-platform/
├── backend/           # Node.js/TypeScript API server
├── admin-portal/      # React admin dashboard
├── curator-portal/    # React curator dashboard  
├── mentor-portal/     # React mentor dashboard
├── widget/            # Embeddable JavaScript widget
└── shared/            # Shared types and utilities
```

## Technology Stack

- **Backend**: Node.js, TypeScript, Express, TypeORM
- **Database**: PostgreSQL
- **Frontend**: React, TypeScript, Vite
- **Real-time**: Socket.io
- **Queue**: Bull (Redis-based)
- **Authentication**: JWT

## Getting Started

### Prerequisites

- Node.js 18+
- PostgreSQL 14+
- Redis 6+

### Installation

```bash
npm install
```

### Database Setup

```bash
# Create database
createdb thi_platform

# Run migrations
npm run db:migrate

# Seed initial data
npm run db:seed
```

### Development

```bash
# Run all services
npm run dev

# Or run individually
npm run dev:backend
npm run dev:admin
npm run dev:curator
npm run dev:mentor
```

## Architecture Decisions

### Multi-tenancy Model

We use the "Shared Database, Shared Schema" model with `project_id` column isolation. Global Query Filters ensure automatic tenant isolation at the ORM level to prevent data leakage.

### Event-Driven Processing

External webhooks are received synchronously (202 Accepted) but processed asynchronously via message queue to ensure system resilience under high load.

### Real-time Communication

Embeddable widgets use sandboxed iframes with postMessage bridge for security, combined with WebSocket for real-time updates.

## API Documentation

API documentation is available at `/api/docs` when running the backend server.

## License

Proprietary

