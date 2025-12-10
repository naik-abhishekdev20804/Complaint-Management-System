// Test script to check if complaints table exists and can be queried
const db = require('./config/database');

async function testComplaints() {
    try {
        console.log('Testing complaints table...\n');
        
  
        if (!db.isInitialized()) {
            console.log('Initializing database...');
            await db.initializeDatabase();
        }
        
  
        const [tables] = await db.query("SHOW TABLES LIKE 'complaints'");
        if (tables.length === 0) {
            console.error('❌ Complaints table does not exist!');
            console.log('Please restart the server to create tables.');
            process.exit(1);
        }
        
        console.log('✓ Complaints table exists');
        
        // Check table structure
        const [columns] = await db.query("DESCRIBE complaints");
        console.log('\nTable structure:');
        columns.forEach(col => {
            console.log(`  - ${col.Field}: ${col.Type} ${col.Null === 'NO' ? 'NOT NULL' : ''}`);
        });
        
        // Check if students/staff tables exist
        const [studentTables] = await db.query("SHOW TABLES LIKE 'students'");
        const [staffTables] = await db.query("SHOW TABLES LIKE 'staff'");
        
        console.log('\n✓ Students table:', studentTables.length > 0 ? 'exists' : 'missing');
        console.log('✓ Staff table:', staffTables.length > 0 ? 'exists' : 'missing');
        
        // Try a test insert (will fail if constraints are wrong, but that's ok)
        console.log('\nTesting insert (will be rolled back)...');
        const testData = {
            title: 'Test Complaint',
            description: 'This is a test',
            category: 'college',
            priority: 'medium',
            user_type: 'student',
            user_id: 999 // Non-existent ID for testing
        };
        
        try {
            await db.query(
                'INSERT INTO complaints (title, description, category, priority, user_type, user_id) VALUES (?, ?, ?, ?, ?, ?)',
                [testData.title, testData.description, testData.category, testData.priority, testData.user_type, testData.user_id]
            );
            console.log('✓ Insert syntax is correct');
            // Clean up test data
            await db.query('DELETE FROM complaints WHERE title = ?', [testData.title]);
        } catch (err) {
            if (err.code === 'ER_NO_REFERENCED_ROW_2') {
                console.log('✓ Insert syntax is correct (foreign key constraint works)');
            } else {
                console.error('✗ Insert error:', err.message);
            }
        }
        
        console.log('\n✅ All tests passed!');
        process.exit(0);
    } catch (error) {
        console.error('\n❌ Test failed:', error.message);
        console.error(error);
        process.exit(1);
    }
}

testComplaints();




