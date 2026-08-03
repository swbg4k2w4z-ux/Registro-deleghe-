'use strict';
const path = require('path');
const fs = require('fs');
const Database = require('better-sqlite3');

const DB_PATH = process.env.DB_PATH || path.join(__dirname, 'data', 'registro.db');
fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });

const db = new Database(DB_PATH);
db.pragma('journal_mode = WAL');

db.exec(`
CREATE TABLE IF NOT EXISTS users (
  id         TEXT PRIMARY KEY,
  nome       TEXT NOT NULL,
  email      TEXT NOT NULL UNIQUE,
  pass_hash  TEXT NOT NULL,
  role       TEXT NOT NULL,               -- 'comandante' | 'militare'
  created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS pratiche (
  id           TEXT PRIMARY KEY,
  owner_id     TEXT NOT NULL,
  protocollo   TEXT,
  oggetto      TEXT,
  tipologia    TEXT,
  assegnazione TEXT,                       -- 'YYYY-MM-DD'
  evasione     TEXT,                       -- 'YYYY-MM-DD' | ''
  urgente      INTEGER NOT NULL DEFAULT 0,
  assegnata_da TEXT DEFAULT '',
  created_at   INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS messages (
  id         TEXT PRIMARY KEY,
  to_id      TEXT NOT NULL,
  from_name  TEXT NOT NULL,
  text       TEXT NOT NULL,
  urgente    INTEGER NOT NULL DEFAULT 0,
  ts         INTEGER NOT NULL,
  read       INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS sent (
  id       TEXT PRIMARY KEY,
  target   TEXT NOT NULL,
  text     TEXT NOT NULL,
  urgente  INTEGER NOT NULL DEFAULT 0,
  ts       INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS invites (
  id           TEXT PRIMARY KEY,
  email        TEXT NOT NULL,
  nome         TEXT DEFAULT '',
  token        TEXT NOT NULL UNIQUE,
  status       TEXT NOT NULL,              -- 'invited' | 'validated' | 'registered'
  created_at   INTEGER NOT NULL,
  validated_at INTEGER
);

CREATE TABLE IF NOT EXISTS settings (
  key   TEXT PRIMARY KEY,
  value TEXT
);
`);

module.exports = db;
