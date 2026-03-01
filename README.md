# LinguaLink — italki-style Language Tutoring Marketplace

## Quick Start

```bash
./start.sh   # starts Django + Vite in the background
./stop.sh    # stops everything
```

App runs at http://localhost:5173 (proxies API to :8000)

### Manual start (separate terminals)

**Backend**
```bash
cd backend
source venv/bin/activate
python manage.py runserver
```

**Frontend**
```bash
cd frontend
npm run dev
```

### Celery (optional — needed for auto-confirmation and subscription expiry)

```bash
# In separate terminals, from backend/ with venv activated:
celery -A config worker --loglevel=info
celery -A config beat --loglevel=info
```

## First-time setup

```bash
cd backend && source venv/bin/activate

# Load language seed data
python manage.py loaddata apps/teachers/fixtures/languages.json

# Create an admin superuser
python manage.py createsuperuser
```

The superuser can log in at http://localhost:8000/admin to manage users, teachers, and subscriptions.

## API

- `POST /api/auth/register/` — register
- `POST /api/auth/login/`    — get JWT tokens
- `GET  /api/auth/me/`       — current user
- `GET  /api/teachers/`      — list/search teachers (`?language=en&max_price=50`)
- `POST /api/teachers/profile/` — create teacher profile
- `GET  /api/lessons/`       — my lessons
- `POST /api/lessons/`       — book a lesson
- `POST /api/lessons/:id/confirm/`  — confirm lesson happened
- `POST /api/lessons/:id/cancel/`   — cancel lesson
- `POST /api/lessons/:id/dispute/`  — dispute lesson
- `GET  /api/reviews/?teacher=:id`  — reviews for a teacher
- `POST /api/reviews/`       — submit review (completed lessons only)
- `GET  /api/messaging/conversations/` — list conversations
- `GET  /api/messaging/conversations/:id/messages/` — messages in a conversation
- `GET  /api/messaging/teachers/:id/plans/` — text lesson plans for a teacher
- `GET  /api/messaging/plans/`       — own plans (teacher)
- `POST /api/messaging/plans/`       — create a plan (teacher)
- `PATCH /api/messaging/plans/:id/`  — update a plan (teacher)
- `GET  /api/messaging/subscriptions/` — own subscriptions (student)
- `POST /api/messaging/subscriptions/create/` — purchase a plan (student)
