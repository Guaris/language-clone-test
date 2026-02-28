# LinguaLink — italki-style Language Tutoring Marketplace

## Quick Start

### Backend

```bash
cd backend
source venv/bin/activate
python manage.py runserver
```

### Frontend

```bash
cd frontend
npm run dev
```

App runs at http://localhost:5173 (proxies API to :8000)

### Celery (optional — needed for auto-confirmation)

```bash
# In separate terminals, from backend/ with venv activated:
celery -A config worker --loglevel=info
celery -A config beat --loglevel=info
```

## Seed data

```bash
cd backend && source venv/bin/activate
python manage.py loaddata apps/teachers/fixtures/languages.json
python manage.py createsuperuser
```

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
