# LLM Maps Assistant

A system where a locally running LLM can understand user queries, extract structured intent, and return locations with Google Maps integration.

## Architecture

```
User Prompt
   ↓
Local LLM (Ollama)
   ↓ (structured JSON)
Backend API (Bun + ElysiaJS)
   ↓
Google Places API
   ↓
Formatted Response (locations + map link)
```

## Tech Stack

- **Runtime**: Bun
- **Framework**: ElysiaJS
- **LLM**: Ollama (qwen3.5:0.8b)
- **Maps**: Google Places API
- **Logging**: LogTape
- **Rate Limiting**: elysia-rate-limit

## Project Structure

```
├── src/
│   ├── index.ts              # Main server entry
│   └── services/
│       ├── llm.service.ts    # LLM integration
│       └── maps.service.ts   # Google Maps integration
├── .env.example              # Environment variables template
├── OPEN_WEBUI.md             # Open WebUI setup guide
├── PLAN.md                   # Execution plan
└── README.md
```

## Setup

### 1. Clone and Install

```bash
bun install
```

### 2. Configure Environment

Copy `.env.example` to `.env` and configure:

```bash
cp .env.example .env
```

Required variables:
- `OLLAMA_URL` - Ollama server URL (default: http://localhost:11434)
- `OLLAMA_MODEL` - Model to use (default: qwen3.5:0.8b)
- `GOOGLE_MAPS_API_KEY` - Your Google Cloud API key

### 3. Start Ollama

```bash
ollama serve
ollama pull qwen3.5:0.8b
```

### 4. Start Backend

```bash
bun run dev
```

Server runs at http://localhost:3000

## API Endpoints

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/` | GET | Health check |
| `/health` | GET | Server health status |
| `/health/llm` | GET | Ollama connectivity check |
| `/health/maps` | GET | Google Maps API check |
| `/test/llm` | POST | Test LLM query parsing |
| `/test/maps` | POST | Test place search |
| `/chat` | POST | Main chat endpoint |

### /test/llm

```bash
curl -X POST http://localhost:3000/test/llm \
  -H "Content-Type: application/json" \
  -d '{"prompt": "Where should I eat in Surabaya?"}'
```

### /test/maps

```bash
curl -X POST http://localhost:3000/test/maps \
  -H "Content-Type: application/json" \
  -d '{"query": "restaurant", "location": "Surabaya"}'
```

### /chat

```bash
curl -X POST http://localhost:3000/chat \
  -H "Content-Type: application/json" \
  -d '{"prompt": "Find me a coffee shop in Jakarta"}'
```

## Rate Limiting

- Default: 100 requests per 60 seconds
- Health endpoints are excluded

## Services Status

| Service | Port | Status |
|---------|------|--------|
| Backend API (ElysiaJS) | 3000 | Running |
| Ollama (LLM) | 11434 | Required |
| Open WebUI (Optional) | 8080 | Optional |

## License

MIT