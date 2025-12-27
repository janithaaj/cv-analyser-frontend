# Frontend Import Error Fix

## Error
```
The requested module '/src/services/jobs.service.ts' does not provide an export named 'CreateJobData'
```

## Solution

The `CreateJobData` interface IS exported in the service file. This is likely a Vite cache issue.

### Step 1: Clear Vite Cache
```bash
cd /Users/janitha/Documents/cv-analyser
rm -rf node_modules/.vite
```

### Step 2: Restart Dev Server
```bash
# Stop the current dev server (Ctrl+C)
npm run dev
```

### Step 3: Hard Refresh Browser
- Press `Ctrl+Shift+R` (Windows/Linux) or `Cmd+Shift+R` (Mac)
- Or clear browser cache

## Alternative: Verify Export

The export should be:
```typescript
export interface CreateJobData {
  title: string
  description?: string
  company: string
  location: string
  type: 'FULL_TIME' | 'PART_TIME' | 'CONTRACT' | 'INTERNSHIP'
  status: 'DRAFT' | 'ACTIVE' | 'CLOSED'
}
```

## Alternative Import (if still not working)

If the issue persists, try importing the type separately:

```typescript
// Instead of:
import { jobsService, CreateJobData } from '../services/jobs.service'

// Try:
import { jobsService } from '../services/jobs.service'
import type { CreateJobData } from '../services/jobs.service'
```

Or define the type locally in Jobs.tsx:

```typescript
type CreateJobData = {
  title: string
  description?: string
  company: string
  location: string
  type: 'FULL_TIME' | 'PART_TIME' | 'CONTRACT' | 'INTERNSHIP'
  status: 'DRAFT' | 'ACTIVE' | 'CLOSED'
}
```

