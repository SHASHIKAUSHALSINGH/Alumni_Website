# Alumni Network Backend API

Backend API for Alumni Network built with Node.js, Express, MongoDB, and Cloudinary.

## Setup

1. Install dependencies:
```bash
npm install
```

2. Configure environment variables in `.env`:
```
MONGODB_URI=your-mongodb-connection-string
JWT_SECRET=your-secret-key
CLOUDINARY_CLOUD_NAME=your-cloud-name
CLOUDINARY_API_KEY=your-api-key
CLOUDINARY_API_SECRET=your-api-secret
FRONTEND_URL=http://localhost:3000
```

3. Start the server:
```bash
# Development
npm run dev

# Production
npm start
```

## API Endpoints

### Public
- `GET /api/alumni` - List approved alumni
- `GET /api/alumni/search?q=query` - Search alumni
- `GET /api/alumni/stats` - Public statistics
- `GET /api/alumni/:id` - Get single profile
- `POST /api/alumni/submit` - Submit registration

### Admin (Protected)
- `POST /api/admin/login` - Login
- `GET /api/admin/verify` - Verify token
- `GET /api/admin/stats` - Dashboard stats
- `GET /api/admin/pending` - Pending registrations
- `PUT /api/admin/approve/:id` - Approve
- `PUT /api/admin/reject/:id` - Reject
- `PUT /api/admin/:id` - Edit
- `DELETE /api/admin/:id` - Delete

## Default Admin
- Username: `admin`
- Password: `Admin@123`
