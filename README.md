# InstaMonitor

A full-stack Instagram profile monitoring dashboard. You add public Instagram profiles (grouped into **Team 1** / **Team 2**), and the backend scrapes them through an **Apify actor** every 24 hours, stores a snapshot each time, detects what changed, and the React dashboard shows current stats, growth charts and an activity timeline.

## Tech Stack

| Layer | Technology |
|---|---|
| Backend | Node.js (ES modules), Express 5, mysql2, node-cron, zod, helmet, cors, express-rate-limit (installed, not used yet) |
| Scraping | `apify-client` (runs an Apify actor and reads its dataset) |
| Database | MySQL (default DB name `instagram_monitor`) |
| Frontend | React 19, Vite 8, React Router 7, Tailwind CSS 4, Recharts 3, lucide-react, axios |

## Project Structure

```
.
├── server.js                      # Express app entry, mounts routes, starts scheduler
├── package.json                   # Backend deps + `npm run dev` (runs server + client together)
├── src/
│   ├── config/
│   │   ├── env.config.js          # Loads .env; exits if Apify vars are missing
│   │   ├── db.config.js           # mysql2 connection pool (limit 10)
│   │   └── apify.config.js        # ApifyClient instance
│   ├── routes/                    # profile.routes.js, dashboard.routes.js
│   ├── controllers/               # HTTP layer: validation (zod), status codes
│   ├── services/
│   │   ├── profile.service.js     # Add / refresh / pause / delete profiles, list with deltas
│   │   ├── monitoring.service.js  # Scheduled checks, concurrency worker pool, change detection
│   │   └── apify.service.js       # Calls the actor and normalizes its response
│   ├── repositories/              # SQL access: profile, snapshot, changeEvent
│   ├── jobs/profile-monitor.job.js# node-cron scheduler (every minute)
│   ├── middleware/                # error handler, 404 handler
│   └── utils/instagram-url.js     # URL validation + normalization
└── client/
    └── src/
        ├── main.jsx               # Mounts RouterProvider
        ├── router/Router.jsx      # Routes: /, /profiles, /profiles/:id, /settings
        ├── layout/Layout.jsx      # Sidebar / nav shell
        ├── api/client.js          # axios instance (baseURL http://localhost:3000/api)
        ├── pages/                 # Dashboard, Profiles, ProfileDetail, Settings
        └── components/            # AddProfileForm, ProfileTable, FollowerChart
```

Architecture is layered: **routes → controllers → services → repositories → MySQL**.

## How It Works

1. **Add a profile** (`POST /api/profiles`): the URL is validated and normalized to `https://www.instagram.com/<username>/`, duplicates are rejected, the Apify actor is run for the username, and the profile, a first snapshot and an `initial` change event are inserted in one transaction.
2. **Scheduler**: every minute, `checkDueProfiles()` picks up to 50 profiles with `status = 'active'` and `next_check_at <= NOW()`, and processes them with a small worker pool (`MONITOR_CONCURRENCY`, default 3).
3. **Processing a profile**: fetch fresh data, save a new snapshot, update the profile row, schedule the next check in 24 h, and compare with the previous snapshot to create change events.
4. **Failures**: the profile is marked `status = 'error'`, `last_error` is stored, and a retry is scheduled in 1 hour. Existing data is kept.
5. **Change detection** covers:
   - Numeric (`increase` / `decrease`): followers, following, posts, IGTV videos, total media.
   - Text (`change`): username, full name, bio, external URL, profile picture URLs, business category.
   - Boolean (`change`): professional account, has clips.
6. **Apify validation**: rejects private/restricted profiles, missing username or follower count, and "empty" default results.

## Database

There is **no schema/migration file in the project**. From the queries, these tables are required:

- `monitored_profiles`: `id, name, team, instagram_id, username, full_name, profile_url, profile_pic_url, profile_pic_hd_url, bio, external_url, followers_count, following_count, posts_count, igtv_video_count, total_media_count, is_professional_account, has_clips, business_category_name, status ('active'|'paused'|'error'), last_scraped_at, last_checked_at, next_check_at, last_error, created_at, updated_at`
- `profile_snapshots`: `profile_id` (FK, should cascade on delete) + the same metric columns as above + `scraped_at`
- `profile_change_events`: `id, profile_id, field_name, old_value, new_value, change_type, created_at`

## API

Base URL: `http://localhost:3000/api`. Responses use `{ success, data }` or `{ success: false, message }`.

| Method | Endpoint | Description |
|---|---|---|
| POST | `/profiles` | Add a profile. Body: `{ profileUrl, name, team: "team1"\|"team2" }` |
| GET | `/profiles` | List profiles with follower/post/following deltas from the last two snapshots |
| GET | `/profiles/:id` | Get one profile |
| DELETE | `/profiles/:id` | Delete a profile |
| POST | `/profiles/:id/refresh` | Scrape and update immediately |
| PATCH | `/profiles/:id/status` | Body: `{ status: "active"\|"paused" }` |
| GET | `/profiles/:id/history` | Snapshot history (up to 100) for charts |
| GET | `/profiles/:id/changes` | Latest 50 change events (activity timeline) |
| GET | `/dashboard/stats` | Totals: profiles, followers, posts, checked in 24 h, in error |
| GET | `/health` | Health check |

## Frontend

- **Dashboard** (`/`): stat cards, add-profile form, profiles table, request status card with elapsed-time messages, refresh-all.
- **Profiles** (`/profiles`): full profiles table with refresh / pause / resume / delete actions.
- **Profile detail** (`/profiles/:id`): metrics, date-filtered follower and post charts, activity timeline of changes.
- **Settings** (`/settings`): placeholder page.
- `App.jsx`, `App.css`, `assets/` are leftover Vite template files and are not used (routing goes through `main.jsx`).

## Setup

**Prerequisites**: Node.js 18+, MySQL, an Apify account with an Instagram profile scraper actor.

1. Create the MySQL database and the three tables above.
2. Create a `.env` in the project root:
   ```env
   PORT
   DB_HOST
   DB_PORT
   DB_USER
   DB_PASSWORD=
   DB_NAME=instagram_monitor
   APIFY_API_TOKEN=your_apify_token
   APIFY_ACTOR_ID=your_actor_id
   MONITOR_CONCURRENCY=3
   CORS_ORIGIN=http://localhost:5173
   ```
3. Install and run:
   ```bash
   npm install
   npm install --prefix client
   npm run dev        # backend (nodemon) + Vite client together
   ```
   Backend: http://localhost:3000, frontend: http://localhost:5173.
4. Production frontend build: `npm run build --prefix client`.

The Apify actor must accept `{ usernames: [..] }` and return fields such as `username, followersCount, followsCount, postsCount, fullName, biography, profilePicUrl, profilePicUrlHD, externalUrl, isProfessionalAccount, hasClips, businessCategoryName`.

