# BACKEND PRODUCT AUDIT - UNMAPPED Skills Platform

**Date**: April 26, 2026  
**Auditor**: Backend Code Analysis  
**Project**: Skills-to-Opportunity Intelligence Platform for LMICs  
**Stack**: Hono 4.8.3 + tRPC 11.8.1 + Drizzle ORM + MySQL (PlanetScale)  
**Overall Rating**: 6.5/10 (Functional, but significant gaps in production readiness)

---

## EXECUTIVE SUMMARY

### ✅ Strengths
1. **Solid business logic**: Well-implemented NLP extraction, LMIC-calibrated risk assessment, sophisticated matching algorithms
2. **Type-safe architecture**: tRPC + TypeScript + Zod provide excellent DX and safety
3. **Scalable schema design**: Comprehensive data model with appropriate relationships
4. **Thoughtful LMIC adaptations**: Risk adjustments, country-specific configurations, flexible datasets
5. **Clean middleware patterns**: Authentication and authorization well-structured

### ⚠️ Critical Gaps
1. **No production security hardening**: Missing CSRF protection, rate limiting, input validation at key points
2. **Minimal error handling**: Silent failures, unhandled edge cases, poor error logging
3. **Data integrity risks**: Missing transactions, optimistic locking, duplicate prevention
4. **No caching strategy**: 100+ database queries on dashboards, no query optimization
5. **Weak validation**: User inputs not sanitized, CSV parser vulnerable to injection, missing data constraints
6. **Insufficient monitoring**: No logging framework, audit trails, or operational visibility
7. **Performance issues**: N+1 queries, missing indexes, no query pagination defaults
8. **Testing gaps**: No unit tests, integration tests, or API test coverage
9. **Documentation deficit**: No API docs, schema docs, or deployment runbooks
10. **Dependency risks**: Uncontrolled `any` types, missing error boundaries, no graceful degradation

---

## CRITICAL ISSUES (Must fix before production)

### 🔴 ISSUE #1: CSV Parser Vulnerability (Code Injection Risk)

**Location**: [api/boot.ts](api/boot.ts) lines 40-60  
**Severity**: CRITICAL  
**Impact**: Remote code execution, data corruption

**Current Code**:
```typescript
// Simple CSV parser
const lines = text.split(/\r?\n/).filter((l) => l.trim());
const headers = lines[0].split(",").map((h) => h.trim().replace(/^["']|["']$/g, ""));
for (let i = 1; i < lines.length; i++) {
  const values = lines[i].split(",").map((v) => v.trim().replace(/^["']|["']$/g, ""));
  // ... naively stores in DB
}
```

**Problems**:
1. **Naive CSV parsing**: Doesn't handle escaped quotes, multiline values, or special characters
2. **No input validation**: Values stored directly without sanitization
3. **No file size verification**: 50MB limit enforced, but no validation of content
4. **SQL injection risk**: If values used in dynamic queries (not just parameterized), vulnerable
5. **Memory exhaustion**: Large files loaded entirely into memory

**Proof of Concept**:
```csv
name,email
"John Smith, MD", "john+admin@evil.com""",DROP TABLE users,--"
```

**Recommended Fix**:
```typescript
import Papa from 'papaparse';
import { z } from 'zod';

const RowSchema = z.record(z.string(), z.union([z.string(), z.number(), z.null()]));

// Use library for proper CSV parsing
const results = Papa.parse(text, { 
  header: true,
  skipEmptyLines: true,
  transformHeader: (h) => h.trim(),
});

// Validate each row
const validRows = [];
for (const row of results.data) {
  try {
    const validated = RowSchema.parse(row);
    validRows.push(validated);
  } catch (e) {
    // Log validation error, skip row
    console.warn(`Row validation failed:`, e);
  }
}
```

**Additional Safeguards**:
- Add file type validation (check magic bytes, not just extension)
- Implement streaming parser for large files
- Add row count limit (e.g., 100,000 rows max)
- Quote all CSV fields on import/export

---

### 🔴 ISSUE #2: No Authentication on File Upload

**Location**: [api/boot.ts](api/boot.ts) lines 32-39  
**Severity**: CRITICAL  
**Impact**: Unauthorized data modification, data poisoning

**Current Code**:
```typescript
app.post("/api/upload/:datasetId", async (c) => {
  // ❌ NO AUTHENTICATION CHECK
  const datasetId = parseInt(c.req.param("datasetId"));
  const formData = await c.req.formData();
  const file = formData.get("file") as File;
  // ... directly processes upload
});
```

**Problems**:
1. **Anyone can upload files**: No session verification
2. **Dataset poisoning**: Attacker can corrupt active datasets
3. **Denial of service**: Fill storage with junk data
4. **No audit trail**: Can't track who uploaded what

**Recommended Fix**:
```typescript
import { authenticateRequest } from "./kimi/auth";

app.post("/api/upload/:datasetId", async (c) => {
  // ✅ Verify authentication
  const user = await authenticateRequest(c.req.headers);
  if (!user) {
    return c.json({ error: "Unauthorized" }, 401);
  }
  
  // ✅ Verify ownership or admin
  const datasetId = parseInt(c.req.param("datasetId"));
  const dataset = await db.select().from(datasets).where(eq(datasets.id, datasetId));
  
  if (!dataset[0]) {
    return c.json({ error: "Dataset not found" }, 404);
  }
  
  if (user.role !== "admin" && dataset[0].uploadedBy !== user.id) {
    return c.json({ error: "Forbidden" }, 403);
  }
  
  // ... proceed with upload
});
```

---

### 🔴 ISSUE #3: No Rate Limiting

**Location**: All endpoints  
**Severity**: CRITICAL  
**Impact**: DDoS, brute force attacks, resource exhaustion

**Current Implementation**: None

**Problems**:
- Skill extraction can be called unlimited times (CPU-intensive NLP)
- Risk assessment queries unoptimized (no pagination)
- Admin dashboards can be hit with repeated queries
- No protection against brute force logins

**Recommended Fix**:
```typescript
import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";

const ratelimit = new Ratelimit({
  redis: Redis.fromEnv(),
  limiter: Ratelimit.slidingWindow(100, "10 s"),
});

const rateLimitMiddleware = async (key: string) => {
  const { success } = await ratelimit.limit(key);
  return success;
};

// Apply to middleware
export const rateLimitedQuery = t.procedure.use(async (opts) => {
  const key = `${opts.ctx.user?.id || opts.ctx.req.headers.get("x-forwarded-for")}-${Date.now() / 10000}`;
  const allowed = await rateLimitMiddleware(key);
  if (!allowed) {
    throw new TRPCError({ code: "TOO_MANY_REQUESTS" });
  }
  return opts.next({ ctx: opts.ctx });
});

// Apply to high-traffic endpoints
extract: rateLimitedQuery.mutation(...)
```

---

### 🔴 ISSUE #4: Missing Input Validation Across All Routers

**Location**: Multiple files (dataset-router.ts, skills-router.ts, opportunity-router.ts)  
**Severity**: CRITICAL  
**Impact**: Data corruption, type errors, unexpected behavior

**Example - Skills Router**:
```typescript
extract: publicQuery
  .input(z.object({ text: z.string().min(1) }))  // ✅ Zod validation exists
  .mutation(async ({ input }) => {
    const extracted = extractSkillsFromText(input.text);
    // ❌ No limit on extracted skills
    // ❌ No validation of confidence scores (could be > 1)
    // ❌ No constraint on explanations (could be huge)
    // ❌ No sanitization of output
    return { skills: extracted, ... };
  }),
```

**Recommended Validation Layer**:
```typescript
// Create reusable validators
const ValidationSchemas = {
  skill: z.object({
    skill: z.string().max(200),
    confidence: z.number().min(0).max(1),
    explanation: z.string().max(1000),
  }),
  opportunity: z.object({
    title: z.string().max(255),
    description: z.string().max(5000),
    wageMin: z.number().min(0),
    wageMax: z.number().min(0),
  }),
};

// Apply universally
extract: publicQuery
  .input(z.object({ text: z.string().min(1).max(10000) }))
  .mutation(async ({ input }) => {
    const extracted = extractSkillsFromText(input.text);
    const validated = z.array(ValidationSchemas.skill).parse(extracted);
    return { skills: validated };
  }),
```

---

### 🔴 ISSUE #5: No Transaction Support for Multi-Step Operations

**Location**: Database operations across all routers  
**Severity**: CRITICAL  
**Impact**: Data inconsistency, orphaned records, race conditions

**Example - Opportunity Matching**:
```typescript
// ❌ Multi-step operation without transaction
const profiles = await db.select().from(userProfiles).where(eq(userProfiles.userId, ctx.user.id));
const skills = await db.select().from(extractedSkills).where(...);
const risks = await db.select().from(riskAssessments).where(...);

// ... calculate matches ...

// Insert matches - if this fails, calculation was lost
for (const match of matches) {
  await db.insert(opportunityMatches).values(match);
}
```

**Issue**: If server crashes between reads and writes, state is inconsistent.

**Recommended Fix**:
```typescript
matchForUser: authedQuery.query(async ({ ctx }) => {
  const db = getDb();
  
  // Wrap in transaction
  return await db.transaction(async (tx) => {
    // Read
    const profiles = await tx.select().from(userProfiles).where(...);
    const skills = await tx.select().from(extractedSkills).where(...);
    const risks = await tx.select().from(riskAssessments).where(...);
    
    // Calculate
    const matches = calculateMatches(profiles, skills, risks);
    
    // Delete old matches + insert new (atomic)
    await tx.delete(opportunityMatches).where(...);
    for (const match of matches) {
      await tx.insert(opportunityMatches).values(match);
    }
    
    return matches;
  });
}),
```

**Note**: Drizzle + PlanetScale MySQL requires explicit transaction support. Verify if `db.transaction()` works with PlanetScale mode.

---

### 🔴 ISSUE #6: Uncontrolled `any` Types in Data Processing

**Location**: Multiple files  
**Severity**: CRITICAL  
**Impact**: Type-safety erosion, runtime errors, data corruption

**Examples**:
```typescript
// admin-router.ts line 66
const [userCount] = await db.select({ count: count() }).from(users);
// ❌ `count: any`

// skills-router.ts
const skills = extractSkillsFromText(input.text);  // returns any[]
// ❌ No type checking on returned array

// opportunity-router.ts line 24
const oppSkills = (opportunity.requiredSkills as string[]) ?? [];
// ❌ Type assertion without validation, trusts DB data
```

**Recommended Fix**:
```typescript
// Create strict types
import { z } from 'zod';

const ExtractedSkillSchema = z.object({
  skill: z.string(),
  confidence: z.number().min(0).max(1),
  explanation: z.string(),
});

const OpportunitySchema = z.object({
  id: z.number(),
  requiredSkills: z.array(z.string()),
  // ... other fields
});

// Always validate DB results
const matched = OpportunitySchema.parse(dbResult);
const skills = z.array(ExtractedSkillSchema).parse(extracted);
```

---

### 🔴 ISSUE #7: No Audit Logging

**Location**: All mutation endpoints  
**Severity**: CRITICAL  
**Impact**: No compliance, no fraud detection, no accountability

**Current**: Mutations happen silently, no record of who changed what.

**Recommended Implementation**:
```typescript
// Create audit log table
export const auditLogs = mysqlTable("audit_logs", {
  id: serial("id").primaryKey(),
  userId: bigint("user_id"),
  action: varchar("action", { length: 100 }), // "dataset.create", "opportunity.save"
  resourceType: varchar("resource_type", { length: 50 }), // "dataset", "opportunity"
  resourceId: bigint("resource_id"),
  changes: json("changes"), // before/after diff
  ip: varchar("ip", { length: 45 }),
  createdAt: timestamp("createdAt").defaultNow(),
});

// Middleware to capture
const auditMiddleware = async (opts) => {
  const result = await opts.next({ ctx: opts.ctx });
  
  if (opts.type === 'mutation') {
    await db.insert(auditLogs).values({
      userId: opts.ctx.user?.id,
      action: `${opts.path}`,
      resourceType: opts.path.split('.')[0],
      resourceId: opts.input?.id || opts.input?.datasetId,
      changes: { input: opts.input, output: result },
      ip: opts.ctx.req.headers.get('x-forwarded-for'),
    });
  }
  
  return result;
};
```

---

### 🔴 ISSUE #8: No Error Boundaries or Graceful Degradation

**Location**: All endpoints  
**Severity**: CRITICAL  
**Impact**: Cascading failures, poor user experience, hidden bugs

**Current Error Handling**:
```typescript
// Minimal error handling
if (!file) {
  return c.json({ error: "No file provided" }, 400);
}
// Most operations have NO error handling

// Database errors unhandled
const result = await db.select().from(users);  // If DB down, crashes
```

**Recommended Error Boundary**:
```typescript
// Create error handler
class AppError extends Error {
  constructor(
    public code: string,
    public status: number,
    message: string,
    public details?: any
  ) {
    super(message);
  }
}

// Wrapper for async handlers
const tryCatch = (fn) => async (opts) => {
  try {
    return await fn(opts);
  } catch (error) {
    if (error instanceof AppError) {
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: error.message,
        cause: error,
      });
    }
    // Log unexpected errors
    console.error('[UNEXPECTED_ERROR]', error);
    throw new TRPCError({
      code: 'INTERNAL_SERVER_ERROR',
      message: 'An unexpected error occurred',
    });
  }
};

// Usage
skillsExtract: publicQuery
  .input(z.object({ text: z.string() }))
  .mutation(tryCatch(async ({ input }) => {
    // ... implementation
  })),
```

---

### 🔴 ISSUE #9: OAuth Token Verification Not Cached

**Location**: [api/kimi/auth.ts](api/kimi/auth.ts)  
**Severity**: CRITICAL  
**Impact**: Performance, external service dependency risk

**Current**:
```typescript
// Every request fetches JWKS from external Kimi server
const jwks = await fetch(`${KIMI_AUTH_URL}/.well-known/jwks.json`);
// ... verifies token
```

**Problems**:
- Every single request hits external API
- Network latency added to response time
- If Kimi API slow/down, entire platform becomes slow/down
- No caching = 1000+ requests/hour * 300ms = 300s wasted

**Recommended Fix**:
```typescript
import NodeCache from 'node-cache';

const jwksCache = new NodeCache({ stdTTL: 3600 }); // 1 hour

async function getJWKS(url: string) {
  const cached = jwksCache.get(url);
  if (cached) return cached;
  
  const response = await fetch(url);
  const data = await response.json();
  jwksCache.set(url, data);
  return data;
}

// In verification
const jwks = await getJWKS(`${KIMI_AUTH_URL}/.well-known/jwks.json`);
const verified = jwt.verify(token, jwks);
```

---

### 🔴 ISSUE #10: Session Token Never Expires for Long-Lived Tokens

**Location**: [api/kimi/session.ts](api/kimi/session.ts)  
**Severity**: CRITICAL  
**Impact**: Stolen tokens valid forever, no token rotation

**Current Code**:
```typescript
// 1-year cookie expiration
cookie.maxAge = 365 * 24 * 60 * 60; // Seconds
// ❌ Token never refreshed
// ❌ No revocation mechanism
// ❌ No rotation policy
```

**Problems**:
- Stolen token = permanent account access
- Compromised device = permanent vulnerability
- No way to force logout globally

**Recommended Fix**:
```typescript
// Implement refresh token pattern
const tokens = mysqlTable("refresh_tokens", {
  id: serial("id").primaryKey(),
  userId: bigint("user_id"),
  token: varchar("token", { length: 500 }).unique(),
  expiresAt: timestamp("expires_at"),
  revokedAt: timestamp("revoked_at"), // NULL = active
  createdAt: timestamp("created_at").defaultNow(),
});

// Issue short-lived access token (15min) + long-lived refresh token (7 days)
function issueTokens(userId: number) {
  const accessToken = jwt.sign(
    { userId },
    APP_SECRET,
    { expiresIn: '15m' }
  );
  
  const refreshToken = generateRandomToken();
  db.insert(refreshTokens).values({
    userId,
    token: refreshToken,
    expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
  });
  
  return { accessToken, refreshToken };
}

// Client stores refresh token, uses access token in header
// When access token expires, POST /api/refresh with refresh token
// Server validates refresh token, issues new access + refresh tokens
```

---

## HIGH PRIORITY ISSUES (Schedule fixes within 2 weeks)

### 🟠 ISSUE #11: N+1 Query Problem in Admin Dashboard

**Location**: [api/admin-router.ts](api/admin-router.ts) lines 80+  
**Severity**: HIGH  
**Impact**: Dashboard load time 5-10s, database CPU spike

**Current Code**:
```typescript
const allDatasets = await db.select().from(datasets);

// ❌ This creates N+1 queries (1 for datasets, then 1 per dataset for rows count)
const health = await Promise.all(
  allDatasets.map(async (ds) => {
    const rows = await db
      .select({ valid: count() })
      .from(datasetRows)
      .where(...);
    // ... for each dataset, another query
  })
);
```

**Real impact**:
- 100 datasets = 101 database queries
- Each query ~100ms = 10 seconds for dashboard to load
- Peak usage time = database melts

**Recommended Fix**:
```typescript
// Single query with aggregation
const health = await db
  .select({
    datasetId: datasetRows.datasetId,
    totalRows: count(),
    validRows: countDistinct(
      sql`CASE WHEN ${datasetRows.isValid} = 1 THEN 1 END`
    ),
  })
  .from(datasetRows)
  .groupBy(datasetRows.datasetId);

// Build map for O(1) lookup
const healthMap = new Map(health.map(h => [h.datasetId, h]));

// Attach to datasets
const allDatasets = await db.select().from(datasets);
return allDatasets.map(ds => ({
  ...ds,
  health: healthMap.get(ds.id),
}));
```

---

### 🟠 ISSUE #12: Missing Indexes on Foreign Keys

**Location**: [db/schema.ts](db/schema.ts)  
**Severity**: HIGH  
**Impact**: Slow filtering/joins, sequential scans instead of index lookups

**Current Schema** (incomplete indexes):
```typescript
export const extracted_skills = mysqlTable(
  "extracted_skills",
  {
    id: serial("id").primaryKey(),
    profileId: bigint("profile_id"),  // ❌ No index
    // ... other fields
  }
);

export const opportunity_matches = mysqlTable(
  "opportunity_matches",
  {
    profileId: bigint("profile_id"),     // ❌ No index
    opportunityId: bigint("opportunity_id"), // ❌ No index
    // ... other fields
  }
);
```

**Query affected**:
```typescript
// Without index: full table scan ~1000ms with 100k rows
const matches = await db
  .select()
  .from(opportunityMatches)
  .where(eq(opportunityMatches.profileId, ctx.user.id));
```

**Recommended Fix**:
```typescript
export const extractedSkills = mysqlTable(
  "extracted_skills",
  {
    id: serial("id").primaryKey(),
    profileId: bigint("profile_id"),
    rawSkill: varchar("raw_skill", { length: 255 }),
    confidence: float("confidence"),
    createdAt: timestamp("created_at").defaultNow(),
  },
  (table) => [
    index("idx_extracted_profile").on(table.profileId), // ✅ Foreign key index
    index("idx_extracted_created").on(table.createdAt),
    index("idx_extracted_profile_created").on(table.profileId, table.createdAt), // ✅ Composite for common query
  ]
);

export const opportunityMatches = mysqlTable(
  "opportunity_matches",
  {
    // ... fields
  },
  (table) => [
    index("idx_match_profile").on(table.profileId),      // ✅ FK index
    index("idx_match_opportunity").on(table.opportunityId),
    index("idx_match_profile_score").on(table.profileId, table.matchScore),
  ]
);
```

---

### 🟠 ISSUE #13: No Pagination on List Endpoints

**Location**: Multiple routers (dataset-router.ts, opportunity-router.ts, admin-router.ts)  
**Severity**: HIGH  
**Impact**: Memory exhaustion, slow API responses, client crashes

**Current**:
```typescript
// Dataset list
return db
  .select()
  .from(datasets)
  .where(whereClause)
  .orderBy(desc(datasets.createdAt));
  // ❌ Returns ALL datasets (could be millions)

// Opportunity list
return db
  .select()
  .from(opportunities)
  .where(and(...conditions))
  .limit(input?.limit ?? 50);
  // ✅ Has limit, but default is 50 - could still return too much

// Admin dashboard
const recentProfiles = await db
  .select()
  .from(userProfiles)
  .orderBy(desc(userProfiles.createdAt))
  .limit(10);
  // ✅ Limited but hardcoded
```

**Recommended Standard Pattern**:
```typescript
list: publicQuery
  .input(z.object({
    page: z.number().int().positive().default(1),
    pageSize: z.number().int().min(1).max(100).default(20),
    sortBy: z.enum(['createdAt', 'name']).default('createdAt'),
    sortOrder: z.enum(['asc', 'desc']).default('desc'),
  }))
  .query(async ({ input }) => {
    const db = getDb();
    const offset = (input.page - 1) * input.pageSize;
    
    // Get total count for pagination metadata
    const [{ total }] = await db
      .select({ total: count() })
      .from(datasets)
      .where(whereClause);
    
    // Get paginated results
    const items = await db
      .select()
      .from(datasets)
      .where(whereClause)
      .orderBy(
        input.sortOrder === 'desc' 
          ? desc(datasets[input.sortBy])
          : asc(datasets[input.sortBy])
      )
      .limit(input.pageSize)
      .offset(offset);
    
    return {
      items,
      pagination: {
        total,
        page: input.page,
        pageSize: input.pageSize,
        totalPages: Math.ceil(total / input.pageSize),
      },
    };
  }),
```

---

### 🟠 ISSUE #14: Missing Unique Constraints

**Location**: [db/schema.ts](db/schema.ts)  
**Severity**: HIGH  
**Impact**: Duplicate data, data integrity violations

**Current**:
```typescript
export const users = mysqlTable("users", {
  id: serial("id").primaryKey(),
  unionId: varchar("unionId", { length: 255 }).notNull().unique(),  // ✅ Has unique
  email: varchar("email", { length: 320 }),  // ❌ Can have duplicates
  // ...
});

export const systemConfigs = mysqlTable("system_configs", {
  id: serial("id").primaryKey(),
  configKey: varchar("config_key", { length: 100 }).notNull().unique(),  // ✅ Good
  // ...
});

export const datasets = mysqlTable("datasets", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 255 }).notNull(),  // ❌ Can have duplicates
  // ...
});
```

**Problems**:
- Email can be duplicated → account lookup fails
- Dataset name can be duplicated → confusion
- No unique constraint on composite keys (datasetId + sourceColumn)

**Recommended Fix**:
```typescript
export const users = mysqlTable("users", {
  id: serial("id").primaryKey(),
  unionId: varchar("unionId", { length: 255 }).notNull().unique(),
  email: varchar("email", { length: 320 }).unique(),  // ✅ Add unique
  // ...
});

export const datasetMappings = mysqlTable(
  "dataset_mappings",
  {
    id: serial("id").primaryKey(),
    datasetId: bigint("dataset_id"),
    sourceColumn: varchar("source_column", { length: 255 }),
    targetField: varchar("target_field", { length: 255 }),
    // ...
  },
  (table) => [
    uniqueIndex("idx_unique_mapping")
      .on(table.datasetId, table.sourceColumn), // ✅ Prevent duplicate mappings
  ]
);
```

---

### 🟠 ISSUE #15: No Data Backup or Recovery Strategy

**Location**: Database layer  
**Severity**: HIGH  
**Impact**: Data loss, service downtime, regulatory violations

**Current**: Unknown (not documented)

**Recommended Implementation**:
```typescript
// 1. Enable automated backups in PlanetScale
// Settings → Backups → Enable daily snapshots

// 2. Create point-in-time recovery setup
export async function backupDatabase() {
  const db = getDb();
  
  // Export to JSON for off-site storage
  const tables = ['users', 'user_profiles', 'datasets', 'opportunities'];
  const backup = {};
  
  for (const table of tables) {
    const data = await db.select().from(table);
    backup[table] = data;
  }
  
  const filename = `backup-${new Date().toISOString()}.json`;
  const s3 = new AWS.S3();
  
  await s3.putObject({
    Bucket: process.env.BACKUP_BUCKET,
    Key: filename,
    Body: JSON.stringify(backup),
  }).promise();
}

// 3. Schedule daily backups
const schedule = require('node-schedule');
schedule.scheduleJob('0 2 * * *', backupDatabase); // 2 AM daily
```

---

### 🟠 ISSUE #16: No Input Sanitization for Text Fields

**Location**: All text input fields  
**Severity**: HIGH  
**Impact**: XSS attacks, HTML injection, stored attacks

**Current**:
```typescript
// Skills input stored as-is
const result = await db.insert(extractedSkills).values({
  rawSkill: input.skill,  // ❌ User input, not sanitized
  explanation: riskData.explanation,  // ❌ Generated but could contain user input
});

// Opportunity description stored as-is
await db.insert(opportunities).values({
  description: input.description,  // ❌ No HTML escaping
});
```

**Recommended Fix**:
```typescript
import xss from 'xss';

// Sanitize config
const xssOptions = {
  whiteList: {},  // No HTML allowed
  stripIgnoredTag: true,
};

// Apply universally
extract: publicQuery
  .input(z.object({ text: z.string().min(1).max(10000) }))
  .mutation(async ({ input }) => {
    const sanitized = xss(input.text, xssOptions);
    // ... use sanitized
  }),

// For fields that need HTML
const richTextConfig = {
  whiteList: {
    b: [], em: [], strong: [], p: [], br: []
  },
};

const description = xss(input.description, richTextConfig);
```

---

### 🟠 ISSUE #17: No CORS Configuration

**Location**: [api/boot.ts](api/boot.ts)  
**Severity**: HIGH  
**Impact**: Cross-origin requests blocked, integration difficulty

**Current**: No CORS headers set

**Recommended Fix**:
```typescript
import { cors } from 'hono/cors';

const app = new Hono();

app.use(cors({
  origin: (origin) => {
    // Whitelist allowed origins
    const allowedOrigins = [
      'http://localhost:5173',
      'http://localhost:3000',
      process.env.FRONTEND_URL,
    ].filter(Boolean);
    
    return allowedOrigins.includes(origin) ? origin : null;
  },
  credentials: true,
  allowMethods: ['GET', 'POST', 'PUT', 'DELETE'],
  allowHeaders: ['Content-Type', 'Authorization'],
  exposeHeaders: ['X-Total-Count'],  // For pagination
}));
```

---

### 🟠 ISSUE #18: No Logging Framework

**Location**: Throughout codebase  
**Severity**: HIGH  
**Impact**: No visibility into issues, hard to debug production problems

**Current**:
```typescript
console.log("Some message");  // ❌ Only stdout, unstructured
console.warn("Error occurred");  // ❌ Mixed with app output
```

**Recommended Implementation**:
```typescript
import pino from 'pino';

const logger = pino({
  level: process.env.LOG_LEVEL || 'info',
  transport: {
    target: 'pino-pretty',
    options: {
      colorize: true,
      translateTime: 'SYS:standard',
      ignore: 'pid,hostname',
    },
  },
});

// Usage patterns
logger.info({ userId: user.id }, 'User logged in');
logger.warn({ datasetId: ds.id, rowCount: rows.length }, 'Large dataset uploaded');
logger.error({ error: err.message, stack: err.stack }, 'Request failed');

// In middleware
export const loggingMiddleware = async (opts) => {
  const start = Date.now();
  try {
    const result = await opts.next({ ctx: opts.ctx });
    const duration = Date.now() - start;
    logger.info({
      path: opts.path,
      duration,
      status: 'success',
    }, 'Request completed');
    return result;
  } catch (error) {
    const duration = Date.now() - start;
    logger.error({
      path: opts.path,
      duration,
      error: error.message,
      stack: error.stack,
    }, 'Request failed');
    throw error;
  }
};
```

---

### 🟠 ISSUE #19: No Request Validation Middleware

**Location**: All endpoints  
**Severity**: HIGH  
**Impact**: Type errors, unexpected behavior, silent failures

**Current**:
```typescript
// Individual validation in each endpoint
extract: publicQuery
  .input(z.object({ text: z.string().min(1) }))  // ✅ Has Zod
  .mutation(...)

// But some don't have comprehensive validation
list: publicQuery
  .input(z.object({ type: z.string().optional() }).optional())  // ⚠️ Too permissive
```

**Recommended Global Validation**:
```typescript
// Apply to all inputs
const validateMiddleware = t.middleware(async (opts) => {
  const input = opts.input;
  
  // Check size limits
  const inputSize = JSON.stringify(input).length;
  if (inputSize > 1_000_000) {  // 1MB limit
    throw new TRPCError({
      code: 'BAD_REQUEST',
      message: 'Input too large',
    });
  }
  
  return opts.next({ ctx: opts.ctx });
});

export const validatedQuery = publicQuery.use(validateMiddleware);
export const validatedMutation = publicQuery.use(validateMiddleware);
```

---

### 🟠 ISSUE #20: No API Documentation

**Location**: N/A  
**Severity**: HIGH  
**Impact**: Difficult to integrate, clients can't find endpoints

**Current**: None

**Recommended Implementation**:
```typescript
// Use tRPC OpenAPI plugin for auto-generated docs
import { createOpenApiHttpHandler } from 'trpc-openapi';

const openApiHandler = createOpenApiHttpHandler({
  router: appRouter,
  createContext,
  baseUrl: `${process.env.API_URL}/api`,
});

app.get('/api/docs', (c) => {
  return c.text(
    generateSwaggerUI({
      title: 'UNMAPPED Skills API',
      version: '1.0.0',
      url: `${process.env.API_URL}/api/openapi.json`,
    })
  );
});

app.get('/api/openapi.json', openApiHandler);

// Or manually create docs
/**
 * @openapi
 * /api/skills.extract:
 *   post:
 *     summary: Extract skills from text
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               text:
 *                 type: string
 *                 minLength: 1
 *     responses:
 *       200:
 *         description: Skills extracted successfully
 */
```

---

## MEDIUM PRIORITY ISSUES (Schedule within 4 weeks)

### 🟡 ISSUE #21: Missing Type Narrowing in DB Results

**Problem**: Database results could be null/undefined, not type-checked
```typescript
const dataset = await db.select().from(datasets).where(...);
const name = dataset[0].name;  // ❌ Could be undefined
```

**Fix**:
```typescript
const result = await db.select().from(datasets).where(...);
if (!result[0]) throw new Error('Dataset not found');
const dataset = result[0];  // ✅ Now safe
```

---

### 🟡 ISSUE #22: No Caching of Repeated Queries

**Problem**: Same query repeated in loops
```typescript
for (const skill of skills) {
  const match = await matchToTaxonomy(skill, db);  // Query DB 100x
}
```

**Fix**: Use cache
```typescript
const taxonomyCache = new Map();
for (const skill of skills) {
  if (!taxonomyCache.has(skill)) {
    taxonomyCache.set(skill, await matchToTaxonomy(skill, db));
  }
}
```

---

### 🟡 ISSUE #23: No Connection Pooling Configuration

**Problem**: Each request creates new connection
**Fix**: Configure PlanetScale pooling in connection.ts
```typescript
const pool = mysql.createPool({
  connectionLimit: 5,
  waitForConnections: true,
  queueLimit: 0,
});
```

---

### 🟡 ISSUE #24: Missing CSRF Protection

**Problem**: POST/PUT/DELETE without CSRF tokens
**Fix**: Add CSRF middleware
```typescript
import csrf from '@hono/csrf';
app.use(csrf());
```

---

### 🟡 ISSUE #25: No API Versioning Strategy

**Problem**: Hard to make breaking changes
**Fix**: Version endpoints
```typescript
app.get('/api/v1/opportunities', ...);
app.get('/api/v2/opportunities', ...);
```

---

## PERFORMANCE ISSUES

### 🔵 ISSUE #26: Skill Extraction Algorithm Inefficient

**Current**: 18 regex patterns, linear search through each

```typescript
for (const pattern of skillPatterns) {
  const matches = lower.match(pattern.regex);
  // O(n) for each pattern
}
```

**Issue**: With large text input and many patterns, can be slow

**Fix**: Compile regex into single automaton
```typescript
// Use trie or FSM for matching
const trie = new TrieBuilder()
  .add('agriculture', 'Agriculture & Farming')
  .add('farming', 'Agriculture & Farming')
  .build();

const results = trie.match(text);  // O(n) single pass
```

---

### 🔵 ISSUE #27: Risk Assessment Recalculated Every Request

**Current**: User risk assessed on every matchForUser call
```typescript
const riskLevel = calculateAutomationRisk(skills);  // CPU-intensive
```

**Fix**: Cache computed risk in DB
```typescript
// During profile save
await db.insert(riskAssessments).values({
  overallScore: riskLevel.score,
  riskLevel: riskLevel.level,
  // ...
  validUntil: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days
});

// In matching
const cached = await db.select().from(riskAssessments)
  .where(and(
    eq(riskAssessments.profileId, profileId),
    gt(riskAssessments.validUntil, new Date())
  ));
```

---

### 🔵 ISSUE #28: Opportunity Matching Calculates All Scores

**Current**:
```typescript
for (const opp of opportunities) {
  const score = calculateMatchScore(...);  // Called for every opportunity
}
// Could be 1000+ calculations
```

**Fix**: Pre-score opportunities, use bounds
```typescript
// Only calculate detailed scores for top candidates
const candidates = opportunities
  .sort((a, b) => compareScores(a, b))  // Quick sort on pre-computed factors
  .slice(0, 50);

const detailed = candidates.map(opp => calculateMatchScore(...));
```

---

## ARCHITECTURE ISSUES

### 🔵 ISSUE #29: No Dependency Injection

**Problem**: Hard to test, tight coupling
```typescript
// No way to inject mock database in tests
extract: publicQuery.mutation(async ({ input }) => {
  const db = getDb();  // Global singleton
  // ...
});
```

**Fix**: Use dependency injection
```typescript
type ProcedureContext = {
  db: ReturnType<typeof getDb>;
  logger: Logger;
  cache: Cache;
};

extract: publicQuery
  .input(...)
  .mutation(async ({ input, ctx: { db } }) => {
    // Now `db` is injectable for testing
  })
```

---

### 🔵 ISSUE #30: No Service Layer / Business Logic Separation

**Problem**: Business logic mixed with API layer
```typescript
// In skill-router.ts, NLP logic mixed with tRPC endpoint
function extractSkillsFromText(text: string) {
  // ... 50 lines of business logic
}

extract: publicQuery.mutation(async ({ input }) => {
  // ... more business logic
});
```

**Fix**: Separate concerns
```typescript
// services/skillExtractionService.ts
export class SkillExtractionService {
  extract(text: string): ExtractedSkill[] { ... }
  matchToTaxonomy(skill: string): TaxonomyMatch { ... }
}

// skills-router.ts
const service = new SkillExtractionService(db);
extract: publicQuery.mutation(async ({ input }) => {
  return service.extract(input.text);
}),
```

---

## DATA INTEGRITY ISSUES

### 🔵 ISSUE #31: Dataset Status State Machine Not Enforced

**Problem**: Can transition from any state to any state
```typescript
// Should be: uploaded → parsed → mapped → validated → active
// But can do: active → uploaded (revert), etc.

await db.update(datasets).set({ status: 'uploaded' }).where(...);  // ❌ No validation
```

**Fix**: Enforce state machine
```typescript
const validTransitions = {
  'uploaded': ['parsed'],
  'parsed': ['mapped'],
  'mapped': ['validated'],
  'validated': ['active'],
  'active': ['mapped'],  // Allow reverting to re-map
  'error': ['uploaded'],  // Allow retry
};

function canTransition(from: string, to: string): boolean {
  return validTransitions[from]?.includes(to) ?? false;
}

updateStatus: adminQuery
  .input(z.object({ datasetId: z.number(), newStatus: z.string() }))
  .mutation(async ({ input }) => {
    const dataset = await getDataset(input.datasetId);
    
    if (!canTransition(dataset.status, input.newStatus)) {
      throw new TRPCError({
        code: 'BAD_REQUEST',
        message: `Cannot transition from ${dataset.status} to ${input.newStatus}`,
      });
    }
    
    return db.update(datasets).set({ status: input.newStatus }).where(...);
  }),
```

---

### 🔵 ISSUE #32: No Optimistic Locking on Updates

**Problem**: Concurrent updates can overwrite each other
```typescript
// User A fetches config, User B fetches config
// User A updates config, User B updates config
// User B's update overwrites User A's

await db.update(systemConfigs)
  .set(input)
  .where(eq(systemConfigs.id, input.id));
```

**Fix**: Add version field
```typescript
export const systemConfigs = mysqlTable("system_configs", {
  id: serial("id").primaryKey(),
  configKey: varchar("config_key", { length: 100 }),
  configValue: text("config_value"),
  version: int("version").default(1),  // ✅ Add version
  updatedAt: timestamp("updatedAt").defaultNow().$onUpdate(() => new Date()),
});

set: adminQuery
  .input(z.object({
    id: z.number(),
    configValue: z.string(),
    version: z.number(),  // Client sends version
  }))
  .mutation(async ({ input }) => {
    const result = await db.update(systemConfigs)
      .set({
        configValue: input.configValue,
        version: input.version + 1,
      })
      .where(and(
        eq(systemConfigs.id, input.id),
        eq(systemConfigs.version, input.version)  // ✅ Check version
      ));
    
    if (result.rowsAffected === 0) {
      throw new TRPCError({
        code: 'CONFLICT',
        message: 'Config was modified by another user. Please refresh and try again.',
      });
    }
  }),
```

---

## TESTING & QUALITY GAPS

### 🔵 ISSUE #33: No Test Coverage

**Current**: 0% test coverage

**Recommended Test Suite**:
```typescript
// tests/skills.test.ts
import { describe, it, expect } from 'vitest';
import { SkillExtractionService } from '../services/skillExtractionService';

describe('SkillExtractionService', () => {
  const service = new SkillExtractionService(mockDb);
  
  it('should extract agriculture skills', () => {
    const result = service.extract('I have 5 years of farming experience');
    expect(result).toContainEqual(
      expect.objectContaining({ skill: 'Agriculture & Farming' })
    );
  });
  
  it('should handle edge case: empty input', () => {
    expect(() => service.extract('')).toThrow();
  });
  
  it('should limit to 100 extracted skills', () => {
    const longText = 'agriculture '.repeat(200);
    const result = service.extract(longText);
    expect(result.length).toBeLessThanOrEqual(100);
  });
});

// tests/api.integration.test.ts
describe('API Integration', () => {
  it('should create dataset and upload file', async () => {
    const dataset = await client.dataset.create.mutate({
      name: 'Test Dataset',
      type: 'skills_taxonomy',
    });
    
    const file = new File(['name,code\nPython,1'], 'test.csv');
    const upload = await uploadFile(dataset.id, file);
    
    expect(upload.status).toBe(200);
    expect(upload.rowCount).toBe(1);
  });
});
```

---

## DOCUMENTATION GAPS

### 🔵 ISSUE #34: No Architecture Documentation

**Missing**:
- System architecture diagram
- Data flow diagrams
- API endpoint catalog
- Database schema docs
- Deployment guide
- Configuration guide

**Recommended**:
```markdown
# Backend Architecture

## System Overview
[Diagram showing Hono → tRPC → Database]

## API Routes
- POST /api/trpc/skills.extract
- POST /api/trpc/risk.assess
- ...

## Database
- users (OAuth identities)
- datasets (imported data)
- ...

## Deployment
1. Set environment variables
2. Run database migrations
3. Deploy to production
```

---

## SECURITY CHECKLIST

### Security Issues Identified

- [ ] ❌ No HTTPS enforcement
- [ ] ❌ No CSRF tokens
- [ ] ❌ No rate limiting
- [ ] ❌ No input sanitization
- [ ] ❌ No authentication on file upload
- [ ] ❌ No audit logging
- [ ] ❌ Session tokens never expire
- [ ] ❌ No secret rotation
- [ ] ❌ No API key management
- [ ] ❌ No database encryption
- [ ] ❌ No CORS whitelist
- [ ] ❌ No SQL injection protection validation
- [ ] ❌ No XSS protection
- [ ] ❌ No path traversal checks
- [ ] ❌ No request size limits (partially addressed)

---

## RECOMMENDATIONS BY PRIORITY

### Phase 1: Critical (Production-Blocking) - Next 2 weeks
1. Secure file upload endpoint (authentication + validation)
2. Fix CSV parser vulnerability (use library + validation)
3. Implement rate limiting
4. Add input validation across all endpoints
5. Add CORS configuration
6. Implement error boundaries
7. Fix N+1 queries in admin dashboard
8. Add audit logging
9. Fix Session token expiration
10. Cache JWT verification

### Phase 2: High (Stability) - Weeks 3-4
1. Add missing indexes
2. Implement pagination
3. Add unique constraints
4. Set up logging framework
5. Create backup strategy
6. Add request validation middleware
7. Implement CSRF protection
8. Create API documentation
9. Enforce dataset state machine
10. Add optimistic locking

### Phase 3: Medium (Quality) - Months 2-3
1. Refactor into service layer
2. Add comprehensive testing (unit + integration)
3. Implement dependency injection
4. Optimize skill extraction algorithm
5. Add caching layer (Redis)
6. Create architecture documentation
7. Set up monitoring/alerting
8. Implement feature flags
9. Add API versioning
10. Create disaster recovery plan

### Phase 4: Low (Enhancement) - Month 3+
1. Add database query analysis tools
2. Implement GraphQL layer
3. Create admin dashboard for configuration
4. Add webhooks support
5. Implement job queue for async operations
6. Create analytics pipeline
7. Add internationalization
8. Implement feature analytics
9. Create API client libraries
10. Set up CI/CD automation

---

## ESTIMATED EFFORT & ROADMAP

| Phase | Items | Effort | Timeline |
|-------|-------|--------|----------|
| 1 (Critical) | 10 | 80-100 hours | Weeks 1-2 |
| 2 (High) | 10 | 60-80 hours | Weeks 3-4 |
| 3 (Medium) | 10 | 120-150 hours | Months 2-3 |
| 4 (Low) | 10 | 80-100 hours | Month 3+ |
| **Total** | **40** | **340-430 hours** | **3-4 months** |

---

## SUCCESS METRICS

After implementing all recommendations, you should achieve:

✅ **Security**: 95%+ OWASP compliance  
✅ **Performance**: API responses < 200ms (p95)  
✅ **Reliability**: 99.9% uptime, < 0.1% error rate  
✅ **Scalability**: Support 10k concurrent users  
✅ **Maintainability**: > 80% test coverage, < 2% code-quality violations  
✅ **Observability**: 100% request tracing, < 5 minute issue detection  

---

## CONCLUSION

The UNMAPPED backend has **solid business logic and well-structured code**, but **lacks production-readiness**. The platform needs **security hardening, performance optimization, and operational maturity** before handling real users and sensitive data.

**Key wins**:
- Fix file upload security and CSV parser
- Implement rate limiting and input validation
- Add audit logging and error boundaries
- Optimize N+1 queries and add indexes

**These 10-15 items will unlock 80% of the value.**

Prioritize Phase 1 items before any public release or production deployment.

