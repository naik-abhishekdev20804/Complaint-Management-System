const db = require('../config/database');

// Middleware to check database connection before processing requests
const checkDatabase = (req, res, next) => {
    if (!db.isInitialized()) {
        return res.status(503).json({ 
            message: 'Database connection not available. Please check your MySQL connection.',
            error: 'Database not initialized'
        });
    }
    next();
};

module.exports = checkDatabase;




