CREATE TABLE IF NOT EXISTS smartlink_defaults (
 model_id TEXT PRIMARY KEY,
 slug TEXT NOT NULL UNIQUE REFERENCES smartlinks(slug)
);
CREATE TRIGGER IF NOT EXISTS smartlink_default_target_guard
BEFORE UPDATE OF target ON smartlinks
WHEN OLD.target <> NEW.target AND EXISTS (SELECT 1 FROM smartlink_defaults WHERE slug=OLD.slug)
BEGIN
 SELECT RAISE(ABORT, 'Remove share preference before changing target');
END;
