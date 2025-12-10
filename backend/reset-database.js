// Script to reset database with correct schema
const db = require('./config/database');
const fs = require('fs');
const path = require('path');

async function resetDatabase() {
    try {
        console.log('\n🔄 Resetting database...\n');
        
        // Initialize database connection
        const connected = await db.initializeDatabase();
        if (!connected) {
            console.error('❌ Failed to connect to database');
            process.exit(1);
        }
        
        console.log('📋 Dropping existing tables...');
        
        // Drop tables in correct order (respecting foreign keys)
        const dropTables = [
            'DROP TABLE IF EXISTS complaints',
            'DROP TABLE IF EXISTS students',
            'DROP TABLE IF EXISTS staff',
            'DROP TABLE IF EXISTS admin'
        ];
        
        for (const dropSql of dropTables) {
            try {
                await db.query(dropSql);
                console.log(`  ✓ Dropped table`);
            } catch (err) {
                console.log(`  ⚠ ${err.message}`);
            }
        }
        
        console.log('\n📋 Creating new tables...');
        
        // Read and execute SQL file
        const sqlPath = path.join(__dirname, 'models', 'db.sql');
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
                        if (tableName) {
                            console.log(`  ✓ Created table: ${tableName}`);
                        }
                    }
                    
                    if (statement.toUpperCase().includes('INSERT INTO')) {
                        console.log(`  ✓ Inserted default admin user`);
                    }
                } catch (err) {
                    if (!err.message.includes('already exists') && 
                        !err.message.includes('Duplicate')) {
                        console.error(`  ✗ Error: ${err.message}`);
                        console.error(`  Statement: ${statement.substring(0, 100)}...`);
                    }
                }
            }
        }
        
        // Verify tables
        console.log('\n📋 Verifying tables...');
        const [tables] = await db.query("SHOW TABLES");
        const tableNames = tables.map(row => Object.values(row)[0]);
        console.log(`  ✓ Found ${tableNames.length} table(s): ${tableNames.join(', ')}`);
        
        // Check complaints table structure
        const [columns] = await db.query("DESCRIBE complaints");
        console.log('\n📋 Complaints table structure:');
        columns.forEach(col => {
            console.log(`  - ${col.Field}: ${col.Type} ${col.Null === 'NO' ? 'NOT NULL' : ''}`);
        });
        
        // Verify it has user_type and user_id
        const hasUserType = columns.some(col => col.Field === 'user_type');
        const hasUserId = columns.some(col => col.Field === 'user_id');
        
        if (!hasUserType || !hasUserId) {
            console.error('\n❌ Complaints table is missing user_type or user_id columns!');
            process.exit(1);
        }
        
        console.log('\n✅ Database reset complete!\n');
        process.exit(0);
    } catch (error) {
        console.error('\n❌ Error:', error.message);
        console.error(error.stack);
        process.exit(1);
    }
}

resetDatabase();




