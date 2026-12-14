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
- `GET /api/health` - Express process liveness check (`200`)
- `GET /api/ready` - MongoDB connection readiness probe (`200` when ready, `503` when unavailable; `no-store`)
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

## Monitoring & Weekly Readiness Check

A scheduled GitHub Actions workflow (`.github/workflows/mongodb-readiness-check.yml`) checks `GET /api/ready` every week with retries tuned for Render Free cold starts (~2.5 minutes max window). No `MONGODB_URI` or Atlas credentials are stored in GitHub Actions.

1. **Set repository variable**: Go to **GitHub Repository → Settings → Secrets and variables → Actions → Variables** and create `BACKEND_BASE_URL` (for example, `https://your-backend.onrender.com`).
2. **Run manually**: Go to **Actions → MongoDB Readiness Check → Run workflow** to verify connectivity at any time.
3. **Enable failure notifications**: Under **GitHub Settings → Notifications → Actions**, enable notifications (or choose **Send notifications for failed workflows only**) so failed checks alert you by email.
4. **Atlas Free (M0) pause note**: This weekly ping acts as preventive database activity and failure monitoring. If MongoDB Atlas Free has already paused `Cluster0` after extended inactivity, log into **MongoDB Atlas** and click **Resume** manually.
