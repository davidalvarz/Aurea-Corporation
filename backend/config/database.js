const { Pool } = require('pg');
const logger   = require('../utils/logger');

const pool = new Pool({
  host:               process.env.DB_HOST     || 'localhost',
  port:     parseInt(process.env.DB_PORT)     || 5432,
  database:           process.env.DB_NAME     || 'aurea_db',
  user:               process.env.DB_USER     || 'postgres',
  password:           process.env.DB_PASSWORD || '',
  max:                20,     // max pool connections
  idleTimeoutMillis:  30000,
  connectionTimeoutMillis: 5000,
  ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false,
});

pool.on('error', (err) => {
  logger.error('Unexpected PostgreSQL pool error', err);
});

const connectDB = async () => {
  const client = await pool.connect();
  try {
    const { rows } = await client.query('SELECT version()');
    logger.info(`✅ PostgreSQL connected: ${rows[0].version.split(' ').slice(0,2).join(' ')}`);
  } finally {
    client.release();
  }
};

/**
 * Execute a query using the pool.
 * @param {string} text  - SQL string
 * @param {Array}  params - Query parameters
 */
const query = (text, params) => pool.query(text, params);

/**
 * Get a dedicated client for transactions.
 */
const getClient = () => pool.connect();

/**
 * Run a transaction safely.
 * @param {Function} callback - async fn(client) => result
 */
const transaction = async (callback) => {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await callback(client);
    await client.query('COMMIT');
    return result;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
};

module.exports = { pool, query, getClient, transaction, connectDB };
