import Database from 'better-sqlite3';

// Une base unique. Les réponses sont du JSON par étape : le parcours évolue
// (listes, curseurs) sans migration, et chaque saisie s'enregistre seule.
export function openDb(dbPath = process.env.DB_PATH || './data/judgeweed.db') {
  const db = new Database(dbPath);
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');
  db.exec(`
    CREATE TABLE IF NOT EXISTS sessions (
      id                INTEGER PRIMARY KEY AUTOINCREMENT,
      mode              TEXT NOT NULL CHECK (mode IN ('normal', 'blind')),
      created_at        TEXT NOT NULL,
      mouth_at          TEXT,
      closed_at         TEXT,
      method            TEXT,
      vape_temp         INTEGER,
      dose              TEXT,
      days_off          INTEGER,
      company           TEXT,
      rated_by          TEXT NOT NULL DEFAULT 'moi',
      blind_candidates  TEXT,
      blind_order       TEXT,
      blind_preference  TEXT,
      revealed_at       TEXT
    );
    CREATE TABLE IF NOT EXISTS samples (
      id               INTEGER PRIMARY KEY AUTOINCREMENT,
      session_id       INTEGER NOT NULL REFERENCES sessions(id),
      letter           TEXT,
      plant_id         INTEGER,
      plant_name       TEXT,
      strain_name      TEXT,
      harvested_at     TEXT,
      photo_url        TEXT,
      isley_report_id  INTEGER,
      isley_status     TEXT NOT NULL DEFAULT 'none' CHECK (isley_status IN ('none', 'pending', 'sent', 'error')),
      isley_error      TEXT,
      isley_synced_at  TEXT
    );
    CREATE TABLE IF NOT EXISTS answers (
      sample_id   INTEGER NOT NULL REFERENCES samples(id),
      step        TEXT NOT NULL,
      data        TEXT NOT NULL,
      updated_at  TEXT NOT NULL,
      PRIMARY KEY (sample_id, step)
    );
  `);
  return db;
}
