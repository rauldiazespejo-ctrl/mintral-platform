-- Existing rows must be assigned to a real union_id before enforcing NOT NULL.
-- New application writes always derive created_by from the authenticated session.
CREATE INDEX IF NOT EXISTS projects_created_by_idx ON projects (created_by);
CREATE INDEX IF NOT EXISTS cronograma_items_project_id_idx ON cronograma_items (project_id);
CREATE INDEX IF NOT EXISTS price_alerts_project_id_idx ON price_alerts (project_id);
CREATE INDEX IF NOT EXISTS activities_project_id_idx ON activities (project_id);
