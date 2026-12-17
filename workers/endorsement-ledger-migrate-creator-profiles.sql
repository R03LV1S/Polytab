-- Editable creator profile overlay for verified creator causes
CREATE TABLE IF NOT EXISTS creator_profiles (
  project_id TEXT PRIMARY KEY,
  provider TEXT NOT NULL,
  blinded_user_hash TEXT NOT NULL,
  title TEXT,
  summary TEXT,
  plain_summary TEXT,
  about TEXT,
  category TEXT,
  location TEXT,
  website TEXT,
  socials_json TEXT,
  proof_links TEXT,
  labels_json TEXT,
  updated_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_creator_profiles_updated ON creator_profiles (updated_at);
