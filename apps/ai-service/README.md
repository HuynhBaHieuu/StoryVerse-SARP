# StoryVerse AI service

FastAPI stub (Python 3.11). Managed outside pnpm.

```bash
cd apps/ai-service
py -3.11 -m venv .venv            # python3.11 -m venv .venv on macOS/Linux
.venv/Scripts/activate            # source .venv/bin/activate
pip install -e ".[dev]"
uvicorn app.main:app --reload --port 8000
ruff check . && pytest
```

- `GET /health`
- `POST /spoiler/predict` `{ "text": "..." }` → `{ is_spoiler, score, matched, model }`

The baseline (`KeywordSpoilerModel`) sits behind the `SpoilerModel` protocol in `app/spoiler.py`;
the PhoBERT model from `research/` will implement the same protocol. Not wired into review
creation yet (Phase 2). Docs: http://localhost:8000/docs
