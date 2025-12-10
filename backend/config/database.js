const mysql = require('mysql2/promise');
require('dotenv').config();
let pool;
let dbInitialized = false;
function createPool() {
return mysql.createPool({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'complaint_management',
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
    enableKeepAlive: true,
    keepAliveInitialDelay: 0
    });
}
async function initializeDatabase() {
    try {
    console.log('\n Attempting to connect to MySQL...');
    console.log(`Host: ${process.env.DB_HOST || 'localhost'}`);
    console.log(`User: ${process.env.DB_USER || 'root'}`);
    console.log(`Database: ${process.env.DB_NAME || 'complaint_management'}`);
        const adminConnection = await mysql.createConnection({
            host: process.env.DB_HOST || 'localhost',
            user: process.env.DB_USER || 'root',
            password: process.env.DB_PASSWORD || '',
            connectTimeout: 10000
        });

        const dbName = process.env.DB_NAME || 'complaint_management';
       await adminConnection.query(`CREATE DATABASE IF NOT EXISTS \`${dbName}\``);
        console.log(`✓ Database '${dbName}' is ready`);
        await adminConnection.query(`USE \`${dbName}\``);  
        await adminConnection.end();
        pool = createPool();
        const connection = await pool.getConnection();
        await connection.ping();
        connection.release();  
        dbInitialized = true;
        console.log('Connected to MySQL database successfully\n');
        return true;
    } catch (error) {
        console.error('\nError connecting to database:', error.message);
        console.error('\nPlease check:');
        console.error('1. MySQL server is running');
        console.error('2. Database credentials in .env file are correct');
        console.error('3. Database user has proper permissions');
        if (error.code) {
            console.error(`\nError code: ${error.code}`);
        }
        if (error.code === 'ECONNREFUSED') {
            console.error('\n MySQL server is not running. Please start MySQL service.');
        }
        if (error.code === 'ER_ACCESS_DENIED_ERROR') {
            console.error('\nWrong username or password. Check your .env file.');
        }
        dbInitialized = false;
        return false;
    }
}
async function query(sql, params) {
    if (!dbInitialized) {
        throw new Error('Database not initialized. Please check your MySQL connection.');
    }
    try {
        return await pool.query(sql, params);
    } catch (error) {
        console.error('Database query error:', error.message);
        throw error;
    }
}
module.exports = {
    pool: () => {
        if (!pool) {
        throw new Error('Database pool not initialized. Call initializeDatabase() first.');
        }
        return pool;
    },
    query,
    initializeDatabase,
    isInitialized: () => dbInitialized
};

