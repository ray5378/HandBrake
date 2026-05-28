const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');
const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');
const config = require('../config');

let db = null;

function initializeDatabase() {
  if (db) return db;
  
  const dbPath = config.databasePath;
  const dbDir = path.dirname(dbPath);
  
  if (!fs.existsSync(dbDir)) {
    fs.mkdirSync(dbDir, { recursive: true });
  }
  
  db = new Database(dbPath);
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');
  
  createTables();
  createDefaultData();
  
  return db;
}

function createTables() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      username TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL,
      role TEXT DEFAULT 'user',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
    
    CREATE TABLE IF NOT EXISTS jobs (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      source_file TEXT NOT NULL,
      output_file TEXT NOT NULL,
      preset_id TEXT,
      status TEXT DEFAULT 'queued',
      progress REAL DEFAULT 0,
      error_log TEXT,
      settings TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      started_at DATETIME,
      completed_at DATETIME,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );
    
    CREATE TABLE IF NOT EXISTS presets (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      description TEXT,
      settings TEXT NOT NULL,
      is_built_in INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
    
    CREATE TABLE IF NOT EXISTS refresh_tokens (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      token TEXT NOT NULL,
      expires_at DATETIME NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );
    
    CREATE INDEX IF NOT EXISTS idx_jobs_user_id ON jobs(user_id);
    CREATE INDEX IF NOT EXISTS idx_jobs_status ON jobs(status);
    CREATE INDEX IF NOT EXISTS idx_refresh_tokens_user_id ON refresh_tokens(user_id);
  `);
}

function createDefaultData() {
  const userCount = db.prepare('SELECT COUNT(*) as count FROM users').get();
  
  if (userCount.count === 0) {
    const adminId = uuidv4();
    const hashedPassword = bcrypt.hashSync(config.adminPassword, 12);
    
    db.prepare(`
      INSERT INTO users (id, username, password, role)
      VALUES (?, ?, ?, 'admin')
    `).run(adminId, config.adminUsername, hashedPassword);
    
    console.log(`Default admin user created: ${config.adminUsername}`);
  }
  
  const presetCount = db.prepare('SELECT COUNT(*) as count FROM presets WHERE is_built_in = 1').get();
  
  if (presetCount.count === 0) {
    const defaultPresets = [
      {
        id: uuidv4(),
        name: 'Fast 1080p',
        description: '快速转码,适合分享',
        settings: JSON.stringify({
          format: 'mp4',
          video: {
            codec: 'libx264',
            crf: 23,
            preset: 'veryfast',
            width: 1920,
            height: 1080
          },
          audio: {
            codec: 'aac',
            bitrate: 128,
            channels: 2
          }
        })
      },
      {
        id: uuidv4(),
        name: 'Quality 1080p',
        description: '高质量转码,适合存档',
        settings: JSON.stringify({
          format: 'mp4',
          video: {
            codec: 'libx264',
            crf: 18,
            preset: 'slow',
            width: 1920,
            height: 1080
          },
          audio: {
            codec: 'aac',
            bitrate: 256,
            channels: 2
          }
        })
      },
      {
        id: uuidv4(),
        name: 'Web 720p',
        description: '网页播放优化,文件体积小',
        settings: JSON.stringify({
          format: 'mp4',
          video: {
            codec: 'libx264',
            crf: 25,
            preset: 'medium',
            width: 1280,
            height: 720
          },
          audio: {
            codec: 'aac',
            bitrate: 96,
            channels: 2
          }
        })
      },
      {
        id: uuidv4(),
        name: 'H.265 1080p',
        description: 'H.265 编码,更高压缩率',
        settings: JSON.stringify({
          format: 'mkv',
          video: {
            codec: 'libx265',
            crf: 24,
            preset: 'medium',
            width: 1920,
            height: 1080
          },
          audio: {
            codec: 'aac',
            bitrate: 192,
            channels: 2
          }
        })
      },
      {
        id: uuidv4(),
        name: 'WebM VP9',
        description: 'WebM 格式,适合网页嵌入',
        settings: JSON.stringify({
          format: 'webm',
          video: {
            codec: 'libvpx-vp9',
            crf: 30,
            width: 1920,
            height: 1080
          },
          audio: {
            codec: 'libopus',
            bitrate: 128,
            channels: 2
          }
        })
      }
    ];
    
    const insertPreset = db.prepare(`
      INSERT INTO presets (id, name, description, settings, is_built_in)
      VALUES (?, ?, ?, ?, 1)
    `);
    
    for (const preset of defaultPresets) {
      insertPreset.run(preset.id, preset.name, preset.description, preset.settings);
    }
    
    console.log('Default presets created');
  }
}

function getDatabase() {
  if (!db) {
    return initializeDatabase();
  }
  return db;
}

function closeDatabase() {
  if (db) {
    db.close();
    db = null;
  }
}

module.exports = {
  initializeDatabase,
  getDatabase,
  closeDatabase
};
