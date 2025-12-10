# Database Setup Guide

## Quick Setup

1. **Create a `.env` file** in the `backend` directory with the following content:

```env
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=your_mysql_password
DB_NAME=complaint_management
JWT_SECRET=your-secret-key-change-this-in-production
PORT=5000
```

2. **Make sure MySQL is running** on your system

3. **Install dependencies**:
```bash
cd backend
npm install
```

4. **Start the server**:
```bash
npm start
```

The server will automatically:
- Create the database if it doesn't exist
- Create all necessary tables
- Insert the default admin user

## Default Admin Credentials

- **Email**: admin@college.edu
- **Password**: password

## Troubleshooting

### Database Connection Errors

If you see "Database not connected" errors:

1. **Check MySQL is running**:
   - Windows: Check Services or Task Manager
   - Mac/Linux: `sudo service mysql status` or `brew services list`

2. **Verify credentials** in `.env` file:
   - Make sure `DB_PASSWORD` matches your MySQL root password
   - If you don't have a password, leave it empty: `DB_PASSWORD=`

3. **Test MySQL connection manually**:
   ```bash
   mysql -u root -p
   ```

4. **Check MySQL port** (default is 3306):
   - If using a different port, add it to DB_HOST: `DB_HOST=localhost:3307`

5. **Common error codes**:
   - `ECONNREFUSED`: MySQL server is not running
   - `ER_ACCESS_DENIED_ERROR`: Wrong username/password
   - `ER_BAD_DB_ERROR`: Database doesn't exist (should auto-create)

### Manual Database Setup

If automatic setup fails, you can manually run the SQL script:

```bash
mysql -u root -p < backend/models/db.sql
```

Or open MySQL and run:
```sql
CREATE DATABASE complaint_management;
USE complaint_management;
-- Then copy and paste the rest of db.sql
```




