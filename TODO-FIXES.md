# TypeScript Error Fixes TODO

## Root Causes
1. **Missing `better-sqlite3.d.ts` in server tsconfig** — causes TS7016 in `api/queries/connection.ts`
2. **`Database.Database` namespace misuse** — `better-sqlite3` exports a class, not a namespace
3. **Implicit `any` in array callbacks** — `.map()`, `.filter()`, `.reduce()`, `.sort()` lack parameter types
4. **Drizzle `eq()` type mismatch** — `profileId` is `number | undefined` after conditional assignment, TypeScript doesn't narrow
5. **Unused imports** — `PolicymakerDashboard.tsx`

## Files to Fix

### 1. `tsconfig.server.json`
- Add `"better-sqlite3.d.ts"` to `include` array

### 2. `api/queries/connection.ts`
- Change `Database.Database` → `Database` (line 13)

### 3. `api/queries/sqlite-connection.ts`
- Change `Database.Database` → `Database` (line 11)

### 4. `api/admin-router.ts`
- Import `Dataset`, `DatasetRow` types from `@db/schema`
- Line 148: `allDatasets.map(async (ds: Dataset) => ...`
- Line 406: `rows.map((r: DatasetRow) => ...`
- Line 433: `rows.map((r: DatasetRow) => ...`

### 5. `api/dataset-router.ts`
- Import `DatasetMapping` type from `@db/schema`
- Line 130: `mappings.filter((m: DatasetMapping) => ...`
- Line 236: `active.reduce((acc: Record<string, Dataset>, ds: Dataset) => ...`

### 6. `api/opportunity-router.ts`
- Import `Opportunity`, `ExtractedSkill` types from `@db/schema`
- Line 129: `opps.map((opp: Opportunity) => ...`
- Line 131: `skills.map((s: ExtractedSkill) => ...`
- Line 143: `matches.sort((a: {matchScore: number}, b: {matchScore: number}) => ...)`

### 7. `api/risk-router.ts`
- Import `ExtractedSkill` type from `@db/schema`
- Add `if (!profileId) throw new Error("Profile ID required");` after conditional block
- Line 226: `skills.map((s: ExtractedSkill) => ...`

### 8. `src/pages/DataUpload.tsx`
- Import `DemoDataset` from `@/lib/demo-data` (or use inline type)
- Line 324: `datasets?.map((ds: DemoDataset) => ...)`

### 9. `src/pages/Opportunities.tsx`
- Import `Opportunity` from `@db/schema`
- Line 366: `allOpportunities?.map((opp: Opportunity | DemoOpportunity) => ...)`

### 10. `src/pages/PolicymakerDashboard.tsx`
- Remove unused imports: `trpc`, `TrendingDown`, `Filter`

