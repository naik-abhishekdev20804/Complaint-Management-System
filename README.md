# Complaint Management System

A comprehensive web-based complaint management system for colleges and hostels, built with Node.js, Express, MySQL, and vanilla JavaScript.

## Features

- **User Authentication**: Secure registration and login system with JWT tokens
- **Role-Based Access**: Different roles (Student, Staff, Admin) with appropriate permissions
- **Complaint Management**: Submit, view, update, and delete complaints
- **Status Tracking**: Track complaint status (Pending, Approved, Rejected, Resolved)
- **Category Filtering**: Filter complaints by category (College/Hostel) and status
- **Admin Dashboard**: Statistics and management tools for administrators
- **Responsive Design**: Modern, mobile-friendly UI

## Tech Stack

### Backend
- Node.js
- Express.js
- MySQL
- JWT (JSON Web Tokens)
- bcryptjs (Password hashing)
- dotenv (Environment variables)

### Frontend
- HTML5
- CSS3 (Custom CSS with CSS Variables)
- Vanilla JavaScript
- Font Awesome Icons

## Project Structure

```
complaint-management-system/
├── frontend/
│   ├── css/
│   │   ├── style.css
│   │   └── auth.css
│   ├── js/
│   │   ├── auth.js
│   │   ├── dashboard.js
│   │   └── complaints.js
│   ├── pages/
│   │   ├── login.html
│   │   ├── register.html
│   │   ├── dashboard.html
│   │   └── complaints.html
│   └── index.html
├── backend/
│   ├── config/
│   │   └── database.js
│   ├── controllers/
│   │   ├── authController.js
│   │   ├── complaintController.js
│   │   └── userController.js
│   ├── middleware/
│   │   └── auth.js
│   ├── routes/
│   │   ├── auth.js
│   │   ├── complaints.js
│   │   └── users.js
│   ├── models/
│   │   └── db.sql
│   └── server.js
└── README.md
```

## Installation

### Prerequisites
- Node.js (v14 or higher)
- MySQL (v5.7 or higher)
- npm or yarn

### Backend Setup

1. Navigate to the backend directory:
```bash
cd backend
```

2. Install dependencies:
```bash
npm install express mysql2 cors body-parser dotenv jsonwebtoken bcryptjs
```

3. Create a `.env` file in the backend directory:
```env
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=your_password
DB_NAME=complaint_management
JWT_SECRET=your-secret-key
PORT=5000
```

4. Set up the database:
   - Open MySQL and run the SQL script from `backend/models/db.sql`
   - Or import it using: `mysql -u root -p < backend/models/db.sql`

5. Start the server:
```bash
node server.js
```

The backend server will run on `http://localhost:5000`

### Frontend Setup

1. Navigate to the frontend directory:
```bash
cd frontend
```

2. Start the frontend server:
```bash
npm start
```

3. Access the application:
   - Open `http://localhost:8000` in your browser

## Default Admin Credentials

- **Email**: admin@college.edu
- **Password**: password

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register a new user
- `POST /api/auth/login` - Login user

### Complaints
- `GET /api/complaints` - Get all complaints (with filters)
- `POST /api/complaints` - Create a new complaint
- `PUT /api/complaints/:id` - Update a complaint
- `PATCH /api/complaints/:id/status` - Update complaint status (Admin only)
- `DELETE /api/complaints/:id` - Delete a complaint

### Users
- `GET /api/users/profile` - Get user profile
- `GET /api/users/stats` - Get statistics (Admin only)

## Usage

1. **Registration**: New users can register with email, username, password, role, and department
2. **Login**: Users can log in with their email and password
3. **Submit Complaints**: Logged-in users can submit complaints with title, description, category, and priority
4. **View Complaints**: Users can view their own complaints; admins can view all complaints
5. **Manage Complaints**: Admins can approve, reject, or resolve complaints
6. **Filter**: Users can filter complaints by status and category

## Security Features

- Password hashing using bcrypt
- JWT token-based authentication
- Role-based access control
- SQL injection prevention (parameterized queries)
- CORS configuration

## Contributing

Feel free to submit issues and enhancement requests!

## License

This project is open source and available under the MIT License.

