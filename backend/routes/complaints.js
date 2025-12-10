const express = require('express');
const db = require('../config/database');
const { authenticateToken, authorizeRoles } = require('../middleware/auth');
const router = express.Router();
async function getUserInfo(userType, userId) {
    if (userType === 'student') {
        const [result] = await db.query('SELECT username, email FROM students WHERE id = ?', [userId]);
        return result[0] || { username: 'Unknown', email: '' };
    } else if (userType === 'staff') {
        const [result] = await db.query('SELECT username, email FROM staff WHERE id = ?', [userId]);
        return result[0] || { username: 'Unknown', email: '' };
    }
    return { username: 'Unknown', email: '' };
}
router.get('/', authenticateToken, async (req, res) => {
    try {
        const { status, category } = req.query;
        let query = `
            SELECT c.*, 
                   CASE 
                       WHEN c.user_type = 'student' THEN s.username
                       WHEN c.user_type = 'staff' THEN st.username
                   END as username,
                   CASE 
                       WHEN c.user_type = 'student' THEN s.email
                       WHEN c.user_type = 'staff' THEN st.email
                   END as email
            FROM complaints c
            LEFT JOIN students s ON c.user_type = 'student' AND c.user_id = s.id
            LEFT JOIN staff st ON c.user_type = 'staff' AND c.user_id = st.id
        `;
        let conditions = [];
        let params = [];

        if (req.user.role !== 'admin') {
            let userType;
            if (req.user.table) {
                userType = req.user.table === 'students' ? 'student' : 'staff';
            } else {
                userType = req.user.role === 'student' ? 'student' : 'staff';
            }
            conditions.push('c.user_type = ? AND c.user_id = ?');
            params.push(userType, req.user.id);
        }

        if (status) {
            conditions.push('c.status = ?');
            params.push(status);
        }
        if (category) {
            conditions.push('c.category = ?');
            params.push(category);
        }
        if (conditions.length > 0) {
            query += ' WHERE ' + conditions.join(' AND ');
        }
        query += ' ORDER BY c.created_at DESC';
        const [results] = await db.query(query, params);
        res.json(results);
    } catch (error) {
        console.error('Get complaints error:', error);
        res.status(500).json({ message: 'Server error', error: error.message });
    }
});

router.post('/', authenticateToken, async (req, res) => {
    try {
        console.log('Create complaint request:', {
            user: req.user,
            body: req.body
        });

        if (req.user.role === 'admin') {
            return res.status(403).json({ message: 'Admin users cannot create complaints' });
        }
        
        const { title, description, category, priority } = req.body;
        
        if (!title || !description || !category) {
            return res.status(400).json({ message: 'Title, description, and category are required' });
        }
        
        let userType;
        let tableName;
        
        if (req.user.table) {
            tableName = req.user.table;
            if (req.user.table === 'students') {
                userType = 'student';
            } else if (req.user.table === 'staff') {
                userType = 'staff';
            } else {
                return res.status(403).json({ message: 'Only students and staff can create complaints' });
            }
        } else {
            if (req.user.role === 'student') {
                userType = 'student';
                tableName = 'students';
            } else if (req.user.role === 'staff') {
                userType = 'staff';
                tableName = 'staff';
            } else {
                return res.status(403).json({ message: 'Only students and staff can create complaints' });
            }
        }
        let userCheck;
        if (tableName === 'students') {
            [userCheck] = await db.query('SELECT id FROM students WHERE id = ?', [req.user.id]);
        } else {
            [userCheck] = await db.query('SELECT id FROM staff WHERE id = ?', [req.user.id]);
        }
        if (!userCheck || userCheck.length === 0) {
            console.error('User not found in table:', tableName, 'ID:', req.user.id);
            return res.status(404).json({ 
                message: 'User not found. Please log out and log back in.',
                error: 'User not found in database'
            });
        }    
        console.log('Inserting complaint:', {
            title,
            description,
            category,
            priority: priority || 'medium',
            user_type: userType,
            user_id: req.user.id
        });  
        const [result] = await db.query(
            'INSERT INTO complaints (title, description, category, priority, user_type, user_id) VALUES (?, ?, ?, ?, ?, ?)',
            [title.trim(), description.trim(), category, priority || 'medium', userType, req.user.id]
        );
        
        console.log('Complaint inserted with ID:', result.insertId);
        
        const userInfo = await getUserInfo(userType, req.user.id);
        
        const [newComplaint] = await db.query(
            'SELECT * FROM complaints WHERE id = ?',
            [result.insertId]
        );
        
        if (!newComplaint || newComplaint.length === 0) {
            return res.status(500).json({ message: 'Complaint created but could not be retrieved' });
        }
        
        res.status(201).json({
            ...newComplaint[0],
            username: userInfo.username
        });
    } catch (error) {
        console.error('Create complaint error:', error);
        console.error('Error details:', {
            code: error.code,
            errno: error.errno,
            sqlState: error.sqlState,
            message: error.message,
            sql: error.sql,
            sqlMessage: error.sqlMessage
        });
        if (error.code === 'ER_NO_SUCH_TABLE') {
            return res.status(500).json({ 
                message: 'Database tables not found. Please restart the server.',
                error: 'Tables not initialized'
            });
        }
        
        if (error.code === 'ER_BAD_FIELD_ERROR') {
            return res.status(500).json({ 
                message: 'Database schema error. Please check table structure.',
                error: error.message
            });
        }
        
        res.status(500).json({ 
            message: 'Server error while creating complaint', 
            error: error.message,
            code: error.code || 'UNKNOWN_ERROR'
        });
    }
});

router.put('/:id', authenticateToken, async (req, res) => {
    try {
        const { title, description, category, priority } = req.body;
        const [results] = await db.query(
            'SELECT * FROM complaints WHERE id = ?',
            [req.params.id]
        );
        
        if (results.length === 0) {
            return res.status(404).json({ message: 'Complaint not found' });
        }
        
        const complaint = results[0];
        let userType;
        if (req.user.table) {
            userType = req.user.table === 'students' ? 'student' : 'staff';
        } else {
            userType = req.user.role === 'student' ? 'student' : 'staff';
        }
        
        const isOwner = complaint.user_type === userType && complaint.user_id === req.user.id;
        
        if (!isOwner && req.user.role !== 'admin') {
            return res.status(403).json({ message: 'Access denied' });
        }
        
        await db.query(
            'UPDATE complaints SET title = ?, description = ?, category = ?, priority = ? WHERE id = ?',
            [title, description, category, priority, req.params.id]
        );
        
        res.json({ message: 'Complaint updated successfully' });
    } catch (error) {
        console.error('Update complaint error:', error);
        res.status(500).json({ message: 'Server error', error: error.message });
    }
});
router.patch('/:id/status', authenticateToken, authorizeRoles('admin'), async (req, res) => {
    try {
        const { status, admin_notes } = req.body;
        
        await db.query(
            'UPDATE complaints SET status = ?, admin_notes = ? WHERE id = ?',
            [status, admin_notes, req.params.id]
        );
        
        res.json({ message: 'Status updated successfully' });
    } catch (error) {
        console.error('Update status error:', error);
        res.status(500).json({ message: 'Server error', error: error.message });
    }
});
router.delete('/:id', authenticateToken, async (req, res) => {
    try {
        const [results] = await db.query(
            'SELECT * FROM complaints WHERE id = ?',
            [req.params.id]
        );
        
        if (results.length === 0) {
            return res.status(404).json({ message: 'Complaint not found' });
        }
        
        const complaint = results[0];
        let userType;
        if (req.user.table) {
            userType = req.user.table === 'students' ? 'student' : 'staff';
        } else {
            userType = req.user.role === 'student' ? 'student' : 'staff';
        }
        
        const isOwner = complaint.user_type === userType && complaint.user_id === req.user.id;
        
        if (!isOwner && req.user.role !== 'admin') {
            return res.status(403).json({ message: 'Access denied' });
        }
        
        await db.query(
            'DELETE FROM complaints WHERE id = ?',
            [req.params.id]
        );
        
        res.json({ message: 'Complaint deleted successfully' });
    } catch (error) {
        console.error('Delete complaint error:', error);
        res.status(500).json({ message: 'Server error', error: error.message });
    }
});

module.exports = router;
