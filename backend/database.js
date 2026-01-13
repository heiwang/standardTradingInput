// Database connection module using sql.js
const fs = require('fs');
const path = require('path');
const initSqlJs = require('sql.js');
const { v4: uuidv4 } = require('uuid');

const dbPath = path.join(__dirname, 'delivery_system.db');

let db = null;
let SQL = null;

// Initialize database
async function initDatabase() {
    SQL = await initSqlJs();

    try {
        // Try to load existing database
        if (fs.existsSync(dbPath)) {
            const buffer = fs.readFileSync(dbPath);
            db = new SQL.Database(buffer);
            console.log('✓ Loaded existing database');
        } else {
            // Create new database
            db = new SQL.Database();
            console.log('✓ Created new database');
        }
    } catch (err) {
        console.error('Database initialization error:', err);
        db = new SQL.Database();
    }

    return db;
}

// Save database to file
function saveDatabase() {
    if (!db) return;
    try {
        const data = db.export();
        const buffer = Buffer.from(data);
        fs.writeFileSync(dbPath, buffer);
    } catch (err) {
        console.error('Error saving database:', err);
    }
}

// Wrapper for running queries
function run(sql, params = []) {
    if (!db) throw new Error('Database not initialized');
    db.run(sql, params);
    saveDatabase();
}

// Wrapper for getting single row
function get(sql, params = []) {
    if (!db) throw new Error('Database not initialized');
    const stmt = db.prepare(sql);
    stmt.bind(params);
    const result = stmt.step() ? stmt.getAsObject() : null;
    stmt.free();
    return result;
}

// Wrapper for getting all rows
function all(sql, params = []) {
    if (!db) throw new Error('Database not initialized');
    const stmt = db.prepare(sql);
    stmt.bind(params);
    const results = [];
    while (stmt.step()) {
        results.push(stmt.getAsObject());
    }
    stmt.free();
    return results;
}

// Prepare statement
function prepare(sql) {
    if (!db) throw new Error('Database not initialized');
    return {
        run: (...params) => {
            db.run(sql, params);
            saveDatabase();
        },
        get: (...params) => {
            const stmt = db.prepare(sql);
            stmt.bind(params);
            const result = stmt.step() ? stmt.getAsObject() : null;
            stmt.free();
            return result;
        },
        all: (...params) => {
            const stmt = db.prepare(sql);
            stmt.bind(params);
            const results = [];
            while (stmt.step()) {
                results.push(stmt.getAsObject());
            }
            stmt.free();
            return results;
        }
    };
}

// Execute multiple statements
function exec(sql) {
    if (!db) throw new Error('Database not initialized');
    db.exec(sql);
    saveDatabase();
}

module.exports = {
    initDatabase,
    saveDatabase,
    db: {
        run,
        get,
        all,
        prepare,
        exec
    },
    uuidv4
};
