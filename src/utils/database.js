const Database = require('better-sqlite3');
const path = require('path');

const db = new Database(path.join(__dirname, '../../chronicler.db'));

function initDB() {
    db.exec(`
    CREATE TABLE IF NOT EXISTS messages (
      id TEXT PRIMARY KEY,
      guild_id TEXT NOT NULL,
      author_id TEXT NOT NULL,
      author_name TEXT NOT NULL,
      content TEXT NOT NULL,
      timestamp INTEGER NOT NULL,
      channel_id TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS artifacts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      guild_id TEXT NOT NULL,
      message_id TEXT NOT NULL,
      author_id TEXT NOT NULL,
      content TEXT NOT NULL,
      item_name TEXT NOT NULL,
      item_type TEXT NOT NULL,
      minted_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS entropy (
      guild_id TEXT PRIMARY KEY,
      level INTEGER NOT NULL DEFAULT 0,
      glitch_active INTEGER NOT NULL DEFAULT 0,
      glitch_expires_at INTEGER NOT NULL DEFAULT 0,
      last_updated INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS history (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      guild_id TEXT NOT NULL,
      summary TEXT NOT NULL,
      week_start INTEGER NOT NULL,
      posted_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS ghosts (
      message_id TEXT PRIMARY KEY,
      guild_id TEXT NOT NULL,
      channel_id TEXT NOT NULL,
      author_id TEXT NOT NULL,
      content_hint TEXT NOT NULL,
      ghost_message_id TEXT,
      deleted_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS minted_messages (
      message_id TEXT PRIMARY KEY
    );
  `);
    console.log('[DB] Database initialized.');
}

// --- Messages ---
function logMessage(msg) {
    const stmt = db.prepare(`
    INSERT OR IGNORE INTO messages (id, guild_id, author_id, author_name, content, timestamp, channel_id)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);
    stmt.run(msg.id, msg.guild.id, msg.author.id, msg.author.tag, msg.content, Date.now(), msg.channel.id);
}

function getMessagesForDay(guildId, startOfDay) {
    const endOfDay = startOfDay + 86400000;
    return db.prepare('SELECT * FROM messages WHERE guild_id = ? AND timestamp >= ? AND timestamp < ?')
        .all(guildId, startOfDay, endOfDay);
}

function getMessagesForWeek(guildId, startOfWeek) {
    const endOfWeek = startOfWeek + 7 * 86400000;
    return db.prepare('SELECT * FROM messages WHERE guild_id = ? AND timestamp >= ? AND timestamp < ?')
        .all(guildId, startOfWeek, endOfWeek);
}

// --- Artifacts ---
function mintArtifact(data) {
    const stmt = db.prepare(`
    INSERT INTO artifacts (guild_id, message_id, author_id, content, item_name, item_type, minted_at)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);
    stmt.run(data.guildId, data.messageId, data.authorId, data.content, data.itemName, data.itemType, Date.now());
    db.prepare('INSERT OR IGNORE INTO minted_messages (message_id) VALUES (?)').run(data.messageId);
}

function isAlreadyMinted(messageId) {
    return !!db.prepare('SELECT 1 FROM minted_messages WHERE message_id = ?').get(messageId);
}

// --- Entropy ---
function getEntropy(guildId) {
    let row = db.prepare('SELECT * FROM entropy WHERE guild_id = ?').get(guildId);
    if (!row) {
        db.prepare('INSERT INTO entropy (guild_id, level, glitch_active, glitch_expires_at, last_updated) VALUES (?, 0, 0, 0, ?)')
            .run(guildId, Date.now());
        row = db.prepare('SELECT * FROM entropy WHERE guild_id = ?').get(guildId);
    }
    return row;
}

function updateEntropy(guildId, level) {
    db.prepare('UPDATE entropy SET level = ?, last_updated = ? WHERE guild_id = ?')
        .run(level, Date.now(), guildId);
}

function setGlitchActive(guildId, active, expiresAt) {
    db.prepare('UPDATE entropy SET glitch_active = ?, glitch_expires_at = ? WHERE guild_id = ?')
        .run(active ? 1 : 0, expiresAt, guildId);
}

// --- Ghosts ---
function addGhost(data) {
    db.prepare(`
    INSERT OR REPLACE INTO ghosts (message_id, guild_id, channel_id, author_id, content_hint, ghost_message_id, deleted_at)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(data.messageId, data.guildId, data.channelId, data.authorId, data.contentHint, data.ghostMessageId, Date.now());
}

function getGhost(ghostMessageId) {
    return db.prepare('SELECT * FROM ghosts WHERE ghost_message_id = ?').get(ghostMessageId);
}

// --- History ---
function saveHistory(guildId, summary, weekStart) {
    db.prepare('INSERT INTO history (guild_id, summary, week_start, posted_at) VALUES (?, ?, ?, ?)')
        .run(guildId, summary, weekStart, Date.now());
}

// --- Leaderboard ---
function getLeaderboard(guildId, limit = 10) {
    return db.prepare(`
    SELECT author_id, COUNT(*) as count
    FROM artifacts
    WHERE guild_id = ?
    GROUP BY author_id
    ORDER BY count DESC
    LIMIT ?
  `).all(guildId, limit);
}

module.exports = {
    initDB,
    logMessage,
    getMessagesForDay,
    getMessagesForWeek,
    mintArtifact,
    isAlreadyMinted,
    getEntropy,
    updateEntropy,
    setGlitchActive,
    addGhost,
    getGhost,
    saveHistory,
    getLeaderboard,
    db,
};
