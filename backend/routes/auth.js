const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../config/database');
const router = express.Router();

async function checkUserExists(email, username) {
    const [students] = await db.query('SELECT * FROM students WHERE email = ? OR username = ?', [email, username]);
    const [staff] = await db.query('SELECT * FROM staff WHERE email = ? OR username = ?', [email, username]);
    const [admin] = await db.query('SELECT * FROM admin WHERE email = ? OR username = ?', [email, username]);
    
    if (students.length > 0) return { exists: true, table: 'students', user: students[0] };
    if (staff.length > 0) return { exists: true, table: 'staff', user: staff[0] };
    if (admin.length > 0) return { exists: true, table: 'admin', user: admin[0] };
    
    return { exists: false };
}


router.post('/register', async (req, res) => {
    try {
        const { username, email, password, role, department, student_id, staff_id } = req.body;
        if (!username || !email || !password || !role) {
            return res.status(400).json({ 
                message: 'Please fill in all required fields (username, email, password, role)' 
            });
        }
        const validRoles = ['student', 'staff'];
        if (!validRoles.includes(role)) {
            return res.status(400).json({ message: 'Invalid role. Must be student or staff. Admin accounts cannot be registered.' });
        }
        
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(email)) {
            return res.status(400).json({ message: 'Invalid email format' });
        }
        
        if (password.length < 6) {
            return res.status(400).json({ message: 'Password must be at least 6 characters long' });
        }
        

        const userCheck = await checkUserExists(email, username);
        if (userCheck.exists) {
            return res.status(400).json({ message: 'User already exists with this email or username' });
        }
        
        const hashedPassword = await bcrypt.hash(password, 10);
    
        const departmentValue = department && department.trim() !== '' ? department.trim() : null;
        
        let result;
        let tableName = role === 'student' ? 'students' : 'staff';
        if (role === 'student') {
            [result] = await db.query(
                'INSERT INTO students (username, email, password, department, student_id) VALUES (?, ?, ?, ?, ?)',
                [username.trim(), email.trim().toLowerCase(), hashedPassword, departmentValue, student_id || null]
            );
        } else if (role === 'staff') {
            [result] = await db.query(
                'INSERT INTO staff (username, email, password, department, staff_id) VALUES (?, ?, ?, ?, ?)',
                [username.trim(), email.trim().toLowerCase(), hashedPassword, departmentValue, staff_id || null]
            );
        }
        
        const token = jwt.sign(
            { id: result.insertId, username: username.trim(), role, table: tableName },
            process.env.JWT_SECRET || 'your-secret-key',
            { expiresIn: '24h' }
        );
        
        res.status(201).json({
            message: 'User registered successfully',
            token,
            user: { 
                id: result.insertId, 
                username: username.trim(), 
                email: email.trim().toLowerCase(), 
                role, 
                department: departmentValue 
            }
        });
    } catch (error) {
        console.error('Registration error:', error);
        console.error('Error code:', error.code);
        console.error('Error message:', error.message);
        
        // Handle specific database errors
        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(400).json({ message: 'User already exists with this email or username' });
        }
        
        if (error.code === 'ER_NO_SUCH_TABLE') {
            return res.status(500).json({ 
                message: 'Database tables not found. Please restart the server to initialize tables.',
                error: 'Tables not initialized'
            });
        }
        
        res.status(500).json({ 
            message: 'Server error during registration', 
            error: error.message || 'Internal server error',
            code: error.code || 'UNKNOWN_ERROR'
        });
    }
});

router.post('/login', async (req, res) => {
    try {
        const { email, password } = req.body;
        
        // Check all tables for the user
        const userCheck = await checkUserExists(email, email);
        
        if (!userCheck.exists) {
            return res.status(401).json({ message: 'Invalid credentials' });
        }
        
        const user = userCheck.user;
        const table = userCheck.table;
        
        
        if (!(await bcrypt.compare(password, user.password))) {
            return res.status(401).json({ message: 'Invalid credentials' });
        }
        

        let role = 'student';
        if (table === 'staff') role = 'staff';
        if (table === 'admin') role = 'admin';
        
        const token = jwt.sign(
            { id: user.id, username: user.username, role, table },
            process.env.JWT_SECRET || 'your-secret-key',
            { expiresIn: '24h' }
        );
        
        res.json({
            message: 'Login successful',
            token,
            user: {
                id: user.id,
                username: user.username,
                email: user.email,
                role,
                department: user.department || null
            }
        });
    } catch (error) {
        console.error('Login error:', error);
        res.status(500).json({ message: 'Server error', error: error.message });
    }
});

module.exports = router;
