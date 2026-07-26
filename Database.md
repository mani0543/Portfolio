# Database Documentation & Integration

## Overview
This application uses **Supabase (PostgreSQL)** as its primary cloud database to provide persistent storage for all CRUD operations across the portfolio. Changes made in the Admin CMS are automatically synced to the cloud DB in real-time.

---

## Supabase Project Configuration

- **Supabase Project Reference**: `lxdlgpvnlanoqulnxdch`
- **Project URL**: `https://lxdlgpvnlanoqulnxdch.supabase.co`
- **Environment Variables**:
  ```env
  VITE_SUPABASE_URL="https://lxdlgpvnlanoqulnxdch.supabase.co"
  VITE_SUPABASE_ANON_KEY="sb_publishable_uS3y7vVXu9pkwvhiOp-aUQ_Wn6nBXjn"
  ```

---

## Database Schema (DDL Script)

The portfolio data model is stored in a JSONB table named `portfolio_store`. You can execute the following SQL script in the **Supabase SQL Editor**:

```sql
-- Create the portfolio persistence table
CREATE TABLE IF NOT EXISTS public.portfolio_store (
    id TEXT PRIMARY KEY DEFAULT 'main_portfolio',
    content JSONB NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable Row Level Security (RLS)
ALTER TABLE public.portfolio_store ENABLE ROW LEVEL SECURITY;

-- Allow public read access to portfolio data
CREATE POLICY "Allow public read access" 
ON public.portfolio_store 
FOR SELECT 
USING (true);

-- Allow public insert/update access for portfolio management
CREATE POLICY "Allow public insert/update access" 
ON public.portfolio_store 
FOR ALL 
USING (true)
WITH CHECK (true);
```

---

## Data Model Structure (`content` JSONB)

The `content` column stores the full `PortfolioData` schema object:

```json
{
  "profile": {
    "name": "Sanaullah",
    "title": "BS Computer Science | AI & ML Engineer",
    "avatarUrl": "/images/profile-avatar.svg",
    "bio": "...",
    "email": "...",
    "phone": "...",
    "github": "...",
    "linkedin": "..."
  },
  "about": { ... },
  "education": [ ... ],
  "skills": [ ... ],
  "emergingTech": [ ... ],
  "projects": [ ... ],
  "publications": [ ... ],
  "testimonials": [ ... ],
  "internships": [ ... ],
  "certifications": [ ... ],
  "customSections": [ ... ],
  "sectionVisibility": {
    "about": true,
    "education": true,
    "skills": true,
    "emergingTech": true,
    "projects": true,
    "publications": true,
    "testimonials": true,
    "internships": true,
    "certifications": true,
    "contact": true
  }
}
```

---

## Sync Mechanism & Debouncing

1. **Initial Mount Load**: When the application boots, `PortfolioContext` queries `fetchPortfolioFromSupabase()`. If valid data exists in `portfolio_store`, it updates local React state and LocalStorage.
2. **Debounced Sync**: Whenever portfolio state changes in the Admin CMS, a `1000ms` debounce timer fires `savePortfolioToSupabase(data)`.
3. **Manual Controls**: In the Admin CMS Drawer under the "Settings & Export" tab, users can click:
   - **Sync All Changes To Supabase**: Triggers an instant write operation.
   - **Fetch Fresh Data From Supabase**: Reloads the latest row from Supabase.
