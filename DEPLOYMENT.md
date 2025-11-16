# THI Platform Deployment Guide

This guide covers deploying the THI Platform to production.

## Prerequisites

- Node.js 18+
- PostgreSQL 14+
- Redis 6+
- Azure/AWS account (for cloud services)

## Environment Configuration

### Backend (.env)

```bash
NODE_ENV=production
PORT=3000

# Database
DB_HOST=your-postgres-host
DB_PORT=5432
DB_USERNAME=your-db-user
DB_PASSWORD=your-db-password
DB_DATABASE=thi_platform

# Redis
REDIS_HOST=your-redis-host
REDIS_PORT=6379
REDIS_PASSWORD=your-redis-password

# JWT
JWT_SECRET=your-strong-secret-key
JWT_EXPIRY=24h

# Webhook Security
WEBHOOK_SECRET=your-webhook-secret-key

# CORS
CORS_ORIGIN=https://admin.yourdomain.com,https://curator.yourdomain.com,https://mentor.yourdomain.com

# Public URL
PUBLIC_URL=https://yourdomain.com
```

## Deployment Steps

### 1. Database Setup

```bash
# Create database
createdb thi_platform

# Run migrations
cd backend
npm run migrate
```

### 2. Build Backend

```bash
cd backend
npm install
npm run build
```

### 3. Build Frontend Applications

```bash
# Admin Portal
cd admin-portal
npm install
npm run build

# Curator Portal
cd ../curator-portal
npm install
npm run build

# Mentor Portal
cd ../mentor-portal
npm install
npm run build

# Widget
cd ../widget
npm install
npm run build
```

### 4. Start Services

#### Backend API

```bash
cd backend
npm start
```

Or use PM2 for process management:

```bash
pm2 start dist/index.js --name thi-api
```

#### Worker Service

```bash
pm2 start dist/worker/index.js --name thi-worker
```

#### Grade Engine (Cron Job)

Add to crontab:

```bash
# Run daily at 1 AM
0 1 * * * cd /path/to/thi-platform/backend && npm run grade-job
```

### 5. Nginx Configuration

```nginx
# API Server
server {
    listen 80;
    server_name api.yourdomain.com;

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
}

# Admin Portal
server {
    listen 80;
    server_name admin.yourdomain.com;
    root /path/to/thi-platform/admin-portal/dist;
    index index.html;

    location / {
        try_files $uri $uri/ /index.html;
    }
}

# Curator Portal
server {
    listen 80;
    server_name curator.yourdomain.com;
    root /path/to/thi-platform/curator-portal/dist;
    index index.html;

    location / {
        try_files $uri $uri/ /index.html;
    }
}

# Mentor Portal
server {
    listen 80;
    server_name mentor.yourdomain.com;
    root /path/to/thi-platform/mentor-portal/dist;
    index index.html;

    location / {
        try_files $uri $uri/ /index.html;
    }
}
```

## Docker Deployment (Alternative)

### Docker Compose

```yaml
version: '3.8'

services:
  postgres:
    image: postgres:14
    environment:
      POSTGRES_DB: thi_platform
      POSTGRES_USER: postgres
      POSTGRES_PASSWORD: your-password
    volumes:
      - postgres-data:/var/lib/postgresql/data

  redis:
    image: redis:6
    command: redis-server --requirepass your-redis-password

  backend:
    build: ./backend
    ports:
      - "3000:3000"
    environment:
      - NODE_ENV=production
      - DB_HOST=postgres
      - REDIS_HOST=redis
    depends_on:
      - postgres
      - redis

  worker:
    build: ./backend
    command: node dist/worker/index.js
    environment:
      - NODE_ENV=production
      - DB_HOST=postgres
      - REDIS_HOST=redis
    depends_on:
      - postgres
      - redis

volumes:
  postgres-data:
```

## Monitoring

### Health Checks

- API Health: `GET /health`
- Database connectivity check
- Redis connectivity check

### Logging

Use a logging service like:
- Winston (Node.js)
- Datadog
- CloudWatch (AWS)
- Application Insights (Azure)

### Metrics

Monitor:
- API response times
- Queue processing rates
- Database query performance
- THI calculation times
- Active user counts

## Security Checklist

- [ ] SSL/TLS certificates configured
- [ ] Environment variables secured
- [ ] Database credentials rotated
- [ ] JWT secret is strong and unique
- [ ] Webhook HMAC signature verification enabled
- [ ] Rate limiting configured
- [ ] CORS properly configured
- [ ] SQL injection protection (using ORM)
- [ ] XSS protection headers set

## Backup Strategy

### Database Backups

```bash
# Daily backup script
pg_dump -h $DB_HOST -U $DB_USERNAME $DB_DATABASE > backup_$(date +%Y%m%d).sql
```

### Backup Retention

- Daily backups: 7 days
- Weekly backups: 4 weeks
- Monthly backups: 12 months

## Scaling Considerations

### Horizontal Scaling

- Run multiple backend instances behind load balancer
- Use Redis for session storage
- Queue workers can be scaled independently

### Database Scaling

- Read replicas for analytics queries
- Connection pooling (pg-pool)
- Index optimization for tenant queries

## Support & Maintenance

### Regular Maintenance

- Weekly: Review error logs
- Monthly: Database cleanup (expired buffs)
- Quarterly: Performance optimization review
- Annually: Security audit

### Common Issues

**Issue: High memory usage on worker**
- Solution: Increase worker instances, reduce concurrent jobs

**Issue: Slow API responses**
- Solution: Add caching layer (Redis), optimize database queries

**Issue: Queue backlog**
- Solution: Scale worker instances, increase processing concurrency

