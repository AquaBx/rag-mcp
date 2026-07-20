import { connect } from "@tursodatabase/database";
import fs from "node:fs";

fs.mkdirSync("./db", { recursive: true });

const SCHEMA = `
CREATE TABLE IF NOT EXISTS memories (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    title           TEXT NOT NULL,
    content         TEXT NOT NULL,
    owner_id        TEXT NOT NULL,
    public_read     BOOLEAN NOT NULL DEFAULT 1,
    public_write    BOOLEAN NOT NULL DEFAULT 0,
    embedding       F8_BLOB(768)
);
CREATE TABLE IF NOT EXISTS user (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id         TEXT NOT NULL,
    memory          TEXT
);
CREATE TABLE IF NOT EXISTS api_tokens (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    name            TEXT NOT NULL,
    token           TEXT NOT NULL UNIQUE,
    user_id        TEXT NOT NULL
);
`

export const db = await connect("./db/agent.db");
await db.exec("PRAGMA journal_mode=WAL;");
await db.exec(SCHEMA);