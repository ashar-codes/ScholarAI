# ScholarAI — Deployment Guide

This guide walks through every supported deployment path, from a five-minute
local run to a public Hugging Face Space. Choose the section that matches your
target environment.

---

## 0. Prerequisites

Regardless of which path you choose, you will need:

- **API keys.** All four are *optional* — the system falls back to deterministic
  mock responses when a key is absent — but for a production-quality
  demonstration you should configure at least Groq (free tier, fastest signup).
  - Groq:      https://console.groq.com/keys
  - OpenAI:    https://platform.openai.com/api-keys
  - Gemini:    https://aistudio.google.com/app/apikey
  - Anthropic: https://console.anthropic.com/settings/keys
- **A test PDF.** Any research paper from arXiv works. Save it locally so you
  can drag-drop it into the upload zone after deployment.

---

## 1. Local Development (Two-Process)

Use this for active development. Backend and frontend run on separate ports
with hot-reload; the Vite dev server proxies `/api/*` requests to FastAPI.

### Backend

```bash
cd scholarai
python -m venv .venv
source .venv/bin/activate          # Windows: .venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env               # then edit .env with your keys
uvicorn backend.main:app --reload --port 8000
```

You should see:

```
INFO  Uvicorn running on http://127.0.0.1:8000
INFO  ModelRouter initialised with providers: ['groq', 'openai', 'gemini', 'anthropic']
```

Verify with `curl http://127.0.0.1:8000/api/health` → `{"status":"ok"}`.

### Frontend (separate terminal)

```bash
cd scholarai/frontend
npm install
npm run dev
```

Open **http://localhost:5173**. The Vite dev server proxies API calls to
`localhost:8000`, so everything Just Works.

### Running the test suite

```bash
cd scholarai
pytest tests/ -v
```

Expected: **17 passed in <1s**, with no API keys required.

---

## 2. Production Single-Container (Docker)

This is the canonical production setup. One Docker image contains the React
bundle (built and copied into `/app/static`) plus the FastAPI server, which
hosts both the API and the static files. No nginx, no reverse proxy, no CORS.

### Build

```bash
cd scholarai
docker build -t scholarai:latest .
```

The build takes 2–4 minutes on first run. Stage 1 builds the React bundle in
a Node 20 image; stage 2 installs Python deps in a slim image and copies the
static bundle in. The final image is ~280 MB.

### Run

```bash
docker run --rm -p 7860:7860 \
  -e GROQ_API_KEY=$GROQ_API_KEY \
  -e OPENAI_API_KEY=$OPENAI_API_KEY \
  -e GEMINI_API_KEY=$GEMINI_API_KEY \
  -e ANTHROPIC_API_KEY=$ANTHROPIC_API_KEY \
  --name scholarai \
  scholarai:latest
```

Open **http://localhost:7860**. The same URL serves the SPA and the REST API
(under `/api/*`).

### Common operations

| Need | Command |
|---|---|
| View logs       | `docker logs -f scholarai` |
| Stop            | `docker stop scholarai`    |
| Shell into container | `docker exec -it scholarai bash` |
| Rebuild after code change | `docker build -t scholarai:latest . && docker restart scholarai` |

---

## 3. Hugging Face Spaces (Recommended for Public Demos)

Hugging Face Spaces gives you a free, publicly-reachable URL. The Dockerfile
in this repository is HF-Spaces-compatible out of the box.

### Step-by-step

1. **Create the Space.**
   - Go to https://huggingface.co/new-space.
   - Name: `scholarai` (or your own).
   - License: MIT.
   - **SDK: select "Docker"**, then "Blank" template.
   - Hardware: "CPU basic" (the free tier is sufficient).
   - Visibility: Public or Private.

2. **Add your API keys as Secrets.**
   - Open the Space → **Settings** → **Variables and secrets** → **New secret**.
   - Add each key separately. The names must match the env vars in
     `backend/config.py`:
     - `GROQ_API_KEY`
     - `OPENAI_API_KEY`
     - `GEMINI_API_KEY`
     - `ANTHROPIC_API_KEY`

3. **Push the code.**

   ```bash
   # From the project root
   git remote add space https://huggingface.co/spaces/<your-username>/scholarai
   git push space main
   ```

   Or use the HF web UI to upload the files directly.

4. **Wait for the build.** The Space's "Logs" tab will show the multi-stage
   Docker build in progress. First builds take 4–6 minutes. Subsequent rebuilds
   are faster thanks to Docker layer caching.

5. **Open the Space.** Once the build status flips to "Running", the UI is
   reachable at `https://huggingface.co/spaces/<your-username>/scholarai`.

### Troubleshooting HF Spaces

| Symptom | Likely cause | Fix |
|---|---|---|
| Build fails at `npm install` | Lockfile mismatch | Delete `frontend/package-lock.json` and re-push |
| App boots but shows "mock" for every provider | Secrets not set | Re-check secret names in Settings (must be exact) |
| 502 on first request | Container still warming | Wait 20s; HF cold-starts dormant Spaces |
| "Out of memory" build error | Free-tier RAM cap hit | Use HF "CPU upgrade" tier ($0.03/hr) for build, downgrade after |

---

## 4. Cloud-Native Deployment (Generic)

The Docker image is a self-contained artefact and runs on any container
platform. Below are minimal recipes for the three most common targets.

### AWS Fargate / ECS

```bash
# 1. Push image to ECR
aws ecr create-repository --repository-name scholarai
$(aws ecr get-login --no-include-email)
docker tag scholarai:latest <acct>.dkr.ecr.<region>.amazonaws.com/scholarai
docker push <acct>.dkr.ecr.<region>.amazonaws.com/scholarai

# 2. Create a task definition with:
#    - container port 7860
#    - memory: 1024 MB, cpu: 512
#    - env vars / secrets manager refs for the four API keys
#    - log driver: awslogs
```

Front the service with an Application Load Balancer; map ALB port 443 → task
port 7860. Cost: ~$15/month for one task on Fargate Spot.

### Google Cloud Run

```bash
gcloud builds submit --tag gcr.io/$PROJECT/scholarai
gcloud run deploy scholarai \
  --image gcr.io/$PROJECT/scholarai \
  --port 7860 \
  --memory 1Gi \
  --set-env-vars GROQ_API_KEY=...,OPENAI_API_KEY=... \
  --allow-unauthenticated
```

Cloud Run scales to zero — you pay only for actual request seconds. Suitable
for low-traffic demos.

### Fly.io

```bash
fly launch --no-deploy           # generates fly.toml from Dockerfile
fly secrets set GROQ_API_KEY=...
fly deploy
```

Fly's free tier covers small workloads; deployment takes about 90 seconds.

---

## 5. Reverse-Proxy Hardening (Optional)

For a production deployment behind your own domain, place a reverse proxy in
front of the container. Example nginx configuration:

```nginx
server {
    listen 443 ssl http2;
    server_name scholarai.example.org;

    ssl_certificate     /etc/letsencrypt/live/scholarai.example.org/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/scholarai.example.org/privkey.pem;

    client_max_body_size 30M;     # PDFs up to 25 MB; some headroom

    location / {
        proxy_pass http://127.0.0.1:7860;
        proxy_set_header Host              $host;
        proxy_set_header X-Real-IP         $remote_addr;
        proxy_set_header X-Forwarded-For   $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_read_timeout 120s;          # Compare-mode requests can take >30s
    }
}
```

---

## 6. Operational Notes

- **PDFs are processed in memory** and never written to disk. The in-process
  `PaperStore` cache holds parsed text for one hour after upload, then evicts
  it. For multi-instance deployments, swap `PaperStore` for Redis (the
  abstraction is in place).
- **Cost controls.** The biggest cost driver is Compare Mode, which calls four
  providers per request. To cap spend, restrict the four API keys to per-day
  budgets in their respective dashboards.
- **Rate limiting.** Anthropic and OpenAI both rate-limit the free tier
  aggressively. The router catches 429 responses inside Compare Mode and
  marks the offending pane with a "rate-limited" badge rather than failing
  the whole comparison.
- **Logs.** FastAPI logs at INFO level by default. Set `LOG_LEVEL=DEBUG` env
  var to capture per-call provider routing decisions.

---

## 7. Validation Checklist

Before announcing a deployment, run through this checklist:

- [ ] `GET /api/health` returns `{"status":"ok"}`.
- [ ] `GET /api/providers` returns all four with `configured: true` for those
      whose keys you set.
- [ ] Upload a real PDF; section list is non-empty.
- [ ] Single-mode summary on the abstract section returns coherent prose
      (not a mock string).
- [ ] Compare-mode rewrite returns four populated panes within 5 seconds.
- [ ] Browser DevTools shows no CORS errors and no 500s.
- [ ] Container memory stays under 1 GB during a five-paper batch.

If all eight pass, the deployment is production-ready.
