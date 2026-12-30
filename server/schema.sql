-- Sopan sync database (Cloudflare D1). Safe to run more than once.
CREATE TABLE IF NOT EXISTS users (uid TEXT PRIMARY KEY, created INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS sessions (hash TEXT PRIMARY KEY, uid TEXT NOT NULL, expires INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS sessions_uid ON sessions (uid);
CREATE INDEX IF NOT EXISTS sessions_expires ON sessions (expires);
CREATE TABLE IF NOT EXISTS logins (id TEXT PRIMARY KEY, kind TEXT NOT NULL, challenge TEXT NOT NULL, uid TEXT, email TEXT, expires INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS logins_expires ON logins (expires);
CREATE TABLE IF NOT EXISTS data (uid TEXT PRIMARY KEY, rev INTEGER NOT NULL, updated INTEGER NOT NULL, body TEXT NOT NULL);
