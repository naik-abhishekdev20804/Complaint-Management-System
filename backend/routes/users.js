const express = require('express');
const db = require('../config/database');
const { authenticateToken, authorizeRoles } = require('../middleware/auth');
const router = express.Router();
router.get('/profile', authenticateToken, async (req, res) => {
    try {
        let query, params;
        
        if (req.user.table === 'students') {
            query = 'SELECT id, username, email, department, student_id, created_at FROM students WHERE id = ?';
        } else if (req.user.table === 'staff') {
            query = 'SELECT id, username, email, department, staff_id, created_at FROM staff WHERE id = ?';
        } else if (req.user.table === 'admin') {
            query = 'SELECT id, username, email, created_at FROM admin WHERE id = ?';
        } else {
            return res.status(400).json({ message: 'Invalid user type' });
        }
        
        params = [req.user.id];
        
        const [results] = await db.query(query, params);
        
        if (results.length === 0) {
            return res.status(404).json({ message: 'User not found' });
        }
        
        const user = results[0];
        res.json({
            ...user,
            role: req.user.role
        });
    } catch (error) {
        console.error('Get profile error:', error);
        res.status(500).json({ message: 'Server error', error: error.message });
    }
});
router.get('/stats', authenticateToken, authorizeRoles('admin'), async (req, res) => {
    try {
        const queries = {
            totalComplaints: 'SELECT COUNT(*) as count FROM complaints',
            pendingComplaints: 'SELECT COUNT(*) as count FROM complaints WHERE status = "pending"',
            resolvedComplaints: 'SELECT COUNT(*) as count FROM complaints WHERE status = "resolved"',
            studentsCount: 'SELECT COUNT(*) as count FROM students',
            staffCount: 'SELECT COUNT(*) as count FROM staff',
            complaintsByCategory: 'SELECT category, COUNT(*) as count FROM complaints GROUP BY category',
            complaintsByStatus: 'SELECT status, COUNT(*) as count FROM complaints GROUP BY status'
        };

        const [
            [totalComplaintsResult],
            [pendingComplaintsResult],
            [resolvedComplaintsResult],
            [studentsCountResult],
            [staffCountResult],
            complaintsByCategoryResult,
            complaintsByStatusResult
        ] = await Promise.all([
            db.query(queries.totalComplaints),
            db.query(queries.pendingComplaints),
            db.query(queries.resolvedComplaints),
            db.query(queries.studentsCount),
            db.query(queries.staffCount),
            db.query(queries.complaintsByCategory),
            db.query(queries.complaintsByStatus)
        ]);

        const results = {
            totalComplaints: totalComplaintsResult[0].count,
            pendingComplaints: pendingComplaintsResult[0].count,
            resolvedComplaints: resolvedComplaintsResult[0].count,
            studentsCount: studentsCountResult[0].count,
            staffCount: staffCountResult[0].count,
            usersCount: studentsCountResult[0].count + staffCountResult[0].count,
            complaintsByCategory: complaintsByCategoryResult[0],
            complaintsByStatus: complaintsByStatusResult[0]
        };

        res.json(results);
    } catch (error) {
        console.error('Get stats error:', error);
        res.status(500).json({ message: 'Server error', error: error.message });
    }
});

module.exports = router;
