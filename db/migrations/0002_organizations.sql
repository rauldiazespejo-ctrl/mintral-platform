DO $$ BEGIN
  CREATE TYPE organization_role AS ENUM ('owner', 'admin', 'estimator', 'reviewer', 'viewer');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

CREATE TABLE IF NOT EXISTS organizations (
  id SERIAL PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  slug VARCHAR(100) NOT NULL UNIQUE,
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS organization_members (
  id SERIAL PRIMARY KEY,
  organization_id INTEGER NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  role organization_role NOT NULL DEFAULT 'viewer',
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  CONSTRAINT organization_members_org_user_unique UNIQUE (organization_id, user_id)
);

ALTER TABLE projects ADD COLUMN IF NOT EXISTS organization_id INTEGER REFERENCES organizations(id) ON DELETE CASCADE;

CREATE INDEX IF NOT EXISTS projects_organization_id_idx ON projects (organization_id);
CREATE INDEX IF NOT EXISTS organization_members_user_id_idx ON organization_members (user_id);

-- Existing projects deliberately remain unassigned. An operator must map them to
-- an organization before they become visible; guessing ownership risks a data leak.
