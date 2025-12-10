const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const db = require('./config/database');
require('dotenv').config();

const fs = require('fs');
const path = require('path');
const envPath = path.join(__dirname, '.env');

if (!fs.existsSync(envPath)) {
    console.error('\n WARNING: .env file not found!');
 console.error('Please create a .env file in the backend directory with:');
    console.error('DB_HOST=localhost');
    console.error('DB_USER=root');
 console.error('DB_PASSWORD=your_password');
    console.error('DB_NAME=complaint_management');
    console.error('JWT_SECRET=your-secret-key');
 console.error('PORT=5000\n');
}
const app = express();
app.use(cors({
    origin: ['http://localhost:8000', 'http://localhost:3000', 'http://127.0.0.1:8000'],
    credentials: true
  }));
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));
app.use((req, res, next) => {
    console.log(`${new Date().toISOString()} - ${req.method} ${req.url}`);
    next();
});
app.get('/api/test', (req, res) => {
    res.json({ message: 'API is working!', timestamp: new Date().toISOString() });
});
app.get('/api/db-status', (req, res) => {
    const db = require('./config/database');
    res.json({ 
        databaseInitialized: db.isInitialized(),
        message: db.isInitialized() ? 'Database connected' : 'Database not connected'
    });
});
const checkDatabase = require('./middleware/dbCheck');
app.use('/api/auth', checkDatabase, require('./routes/auth'));
app.use('/api/complaints', checkDatabase, require('./routes/complaints'));
app.use('/api/users', checkDatabase, require('./routes/users'));
app.use((err, req, res, next) => {
    console.error(err.stack);
    res.status(500).json({ message: 'Something went wrong!', error: err.message });
});
const PORT = process.env.PORT || 5000;
async function initializeTables() {
    try {
        if (!db.isInitialized()) {
            throw new Error('Database not connected');
            }
        
     console.log('Initializing database tables...');
        
        const sqlPath = path.join(__dirname, 'models', 'db.sql');
        
        if (!fs.existsSync(sqlPath)) {
            console.log('SQL file not found. Please run the SQL script manually.');
            return;
        }

        const sql = fs.readFileSync(sqlPath, 'utf8');
        let processedSql = sql
            .replace(/CREATE DATABASE.*?;/gi, '')
            .replace(/USE.*?;/gi, '')
            .replace(/--.*$/gm, '');
      const statements = processedSql
            .split(';')
            .map(stmt => stmt.trim().replace(/\s+/g, ' ')) 
            .filter(stmt => stmt.length > 0 && !stmt.startsWith('--'));
        
        let tablesCreated = 0;
        let adminInserted = false;
        
        for (const statement of statements) {
            if (statement.trim() && statement.length > 10) {
                try {
                    await db.query(statement);
                    
           if (statement.toUpperCase().includes('CREATE TABLE')) {
              const tableName = statement.match(/CREATE TABLE\s+(\w+)/i)?.[1];
                 if (tableName) {
                            console.log(`Created table: ${tableName}`);
                         tablesCreated++;
                        }
                    }
                    
                    if (statement.toUpperCase().includes('INSERT INTO')) {
                        console.log(` Inserted default admin user`);
                        adminInserted = true;
                    }
                } catch (err) {
                    if (err.message.includes('already exists') || 
                        err.message.includes('Duplicate') ||
                        err.code === 'ER_TABLE_EXISTS_ERROR' ||
                        err.code === 'ER_DUP_ENTRY') {
                        // Silently ignore - table/user already exists
                        if (err.message.includes('Table') || err.code === 'ER_TABLE_EXISTS_ERROR') {
                            const tableName = statement.match(/CREATE TABLE\s+(\w+)/i)?.[1];
                            if (tableName) {
                                console.log(`Table ${tableName} already exists (skipping)`);
                            }
                        }
                    } else {
                        console.error(`   SQL Error: ${err.message}`);
                        console.error(`  Statement: ${statement.substring(0, 100)}...`);
                    }
                }
            }
        }

        try {
            const [tables] = await db.query("SHOW TABLES");
            const tableNames = tables.map(row => Object.values(row)[0]);
            
            if (tableNames.length === 0) {
                console.error('   No tables found after initialization!');
                console.log('  Please run the SQL script manually from backend/models/db.sql');
            } else {
                console.log(` Found ${tableNames.length} table(s): ${tableNames.join(', ')}`);
            }
        } catch (err) {
            console.error(' Error verifying tables:', err.message);
        }
        
        console.log('Database tables initialization complete\n');
    } catch (error) {
        console.error('Error initializing tables:', error.message);
        console.error('Stack:', error.stack);
        console.log('\nPlease run the SQL script manually from backend/models/db.sql');
    }
}


async function startServer() {
    try {
        const dbConnected = await db.initializeDatabase();
        if (!dbConnected) {
            console.error('\nFailed to connect to database. Server will not start.');
            console.error('Please fix the database connection and try again.\n');
            process.exit(1);
        }
        await initializeTables(); 
        app.listen(PORT, () => {
            console.log(`\n Server is running on port ${PORT}`);
            console.log(`API available at http://localhost:${PORT}/api`);
            console.log(`Test endpoint: http://localhost:${PORT}/api/test\n`);
        });
    } catch (error) {
        console.error('Failed to start server:', error);
        process.exit(1);
    }
}

startServer();

