// Standalone script to initialize database tables
const db = require('./config/database');
const fs = require('fs');
const path = require('path');

async function initializeTables() {
    try {
        console.log('\n🔌 Connecting to database...');
        
        // Initialize database connection
        const connected = await db.initializeDatabase();
        
        if (!connected) {
            console.error('❌ Failed to connect to database');
            process.exit(1);
        }
        
        console.log('📋 Initializing database tables...');
        
        const sqlPath = path.join(__dirname, 'models', 'db.sql');
        
        if (!fs.existsSync(sqlPath)) {
            console.error('❌ SQL file not found at:', sqlPath);
            process.exit(1);
        }
        
        const sql = fs.readFileSync(sqlPath, 'utf8');
        
        // Remove CREATE DATABASE and USE statements
        let processedSql = sql
            .replace(/CREATE DATABASE.*?;/gi, '')
            .replace(/USE.*?;/gi, '')
            .replace(/--.*$/gm, ''); // Remove comment lines
        
        // Split SQL by semicolons and clean up
        const statements = processedSql
            .split(';')
            .map(stmt => stmt.trim().replace(/\s+/g, ' ')) // Normalize whitespace
            .filter(stmt => stmt.length > 0 && !stmt.startsWith('--'));
        
        for (const statement of statements) {
            if (statement.trim() && statement.length > 10) {
                try {
                    await db.query(statement);
                    
                    if (statement.toUpperCase().includes('CREATE TABLE')) {
                        const tableName = statement.match(/CREATE TABLE\s+(\w+)/i)?.[1];
                        console.log(`  ✓ Created table: ${tableName}`);
                    }
                    
                    if (statement.toUpperCase().includes('INSERT INTO')) {
                        console.log(`  ✓ Inserted default admin user`);
                    }
                } catch (err) {
                    if (err.message.includes('already exists') || 
                        err.message.includes('Duplicate') ||
                        err.code === 'ER_TABLE_EXISTS_ERROR' ||
                        err.code === 'ER_DUP_ENTRY') {
                        if (err.message.includes('Table') || err.code === 'ER_TABLE_EXISTS_ERROR') {
                            const tableName = statement.match(/CREATE TABLE\s+(\w+)/i)?.[1];
                            if (tableName) {
                                console.log(`  ⚠ Table ${tableName} already exists (skipping)`);
                            }
                        }
                    } else {
                        console.error(`  ✗ Error: ${err.message}`);
                        console.error(`  Statement: ${statement.substring(0, 100)}...`);
                    }
                }
            }
        }
        
        // Verify tables
        const [tables] = await db.query("SHOW TABLES");
        const tableNames = tables.map(row => Object.values(row)[0]);
        console.log(`\n✓ Found ${tableNames.length} table(s): ${tableNames.join(', ')}`);
        
        console.log('\n✅ Database initialization complete!\n');
        process.exit(0);
    } catch (error) {
        console.error('\n❌ Error:', error.message);
        console.error(error.stack);
        process.exit(1);
    }
}

initializeTables();




