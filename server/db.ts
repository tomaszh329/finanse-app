// Database adapter - uses PostgreSQL (Neon) in production, SQLite in development
import { Pool, neonConfig } from '@neondatabase/serverless';
import { v4 as uuidv4 } from 'uuid';
import ws from 'ws';

// Configure Neon for WebSocket support (required for serverless)
neonConfig.webSocketConstructor = ws;

// Connection configuration
const connectionString = process.env.DATABASE_URL || process.env.POSTGRES_URL || '';

// Create a pool for serverless environments
let pool: Pool | null = null;

function getPool(): Pool {
    if (!pool) {
        pool = new Pool({ connectionString, max: 10 });
    }
    return pool;
}

// SQL-like query builder for PostgreSQL
export async function query(text: string, params?: any[]): Promise<any[]> {
    const client = await getPool().connect();
    try {
        const result = await client.query(text, params);
        return result.rows;
    } finally {
        client.release();
    }
}

export async function queryOne(text: string, params?: any[]): Promise<any | null> {
    const rows = await query(text, params);
    return rows.length > 0 ? rows[0] : null;
}

// Initialize database tables
export async function initializeDatabase(): Promise<void> {
    const sql = `
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      email TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL,
      password TEXT NOT NULL,
      currency TEXT DEFAULT 'PLN',
      created_at TIMESTAMP DEFAULT NOW(),
      updated_at TIMESTAMP DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS categories (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      name TEXT NOT NULL,
      icon TEXT DEFAULT '📁',
      color TEXT DEFAULT '#10b981',
      type TEXT DEFAULT 'expense' CHECK(type IN ('expense','income')),
      budget_limit REAL DEFAULT 0,
      is_default INTEGER DEFAULT 0,
      created_at TIMESTAMP DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS transactions (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      category_id TEXT REFERENCES categories(id) ON DELETE SET NULL,
      amount REAL NOT NULL,
      currency TEXT DEFAULT 'PLN',
      description TEXT DEFAULT '',
      merchant TEXT DEFAULT '',
      type TEXT DEFAULT 'expense' CHECK(type IN ('expense','income')),
      date TEXT NOT NULL,
      payment_method TEXT DEFAULT 'card',
      is_recurring INTEGER DEFAULT 0,
      receipt_url TEXT DEFAULT '',
      note TEXT DEFAULT '',
      created_at TIMESTAMP DEFAULT NOW(),
      updated_at TIMESTAMP DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS budgets (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      category_id TEXT REFERENCES categories(id) ON DELETE CASCADE,
      name TEXT NOT NULL,
      amount REAL NOT NULL,
      spent REAL DEFAULT 0,
      period TEXT DEFAULT 'monthly' CHECK(period IN ('weekly','monthly','yearly')),
      start_date TEXT NOT NULL,
      end_date TEXT NOT NULL,
      created_at TIMESTAMP DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS subscriptions (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      name TEXT NOT NULL,
      amount REAL NOT NULL,
      currency TEXT DEFAULT 'PLN',
      billing_cycle TEXT DEFAULT 'monthly' CHECK(billing_cycle IN ('weekly','monthly','quarterly','yearly')),
      next_payment_date TEXT NOT NULL,
      category TEXT DEFAULT 'Subskrypcje',
      logo_url TEXT DEFAULT '',
      notes TEXT DEFAULT '',
      active INTEGER DEFAULT 1,
      created_at TIMESTAMP DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS savings_goals (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      name TEXT NOT NULL,
      target_amount REAL NOT NULL,
      current_amount REAL DEFAULT 0,
      currency TEXT DEFAULT 'PLN',
      deadline TEXT,
      icon TEXT DEFAULT '🎯',
      color TEXT DEFAULT '#10b981',
      auto_save_amount REAL DEFAULT 0,
      auto_save_frequency TEXT DEFAULT 'monthly' CHECK(auto_save_frequency IN ('weekly','monthly')),
      completed INTEGER DEFAULT 0,
      created_at TIMESTAMP DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS shared_wallets (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      created_by TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      created_at TIMESTAMP DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS wallet_members (
      wallet_id TEXT NOT NULL REFERENCES shared_wallets(id) ON DELETE CASCADE,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      role TEXT DEFAULT 'member' CHECK(role IN ('owner','member')),
      PRIMARY KEY (wallet_id, user_id)
    );
    `;

    // Split by semicolons and execute each statement
    const statements = sql.split(';').filter(s => s.trim().length > 0);
    for (const stmt of statements) {
        await query(stmt);
    }

    console.log('✅ Database tables initialized (PostgreSQL)');
}

export { uuidv4 };