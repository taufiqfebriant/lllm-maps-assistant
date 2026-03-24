# LLM Maps Assistant

A system where a locally running LLM can understand user queries, extract structured intent, and return locations with Google Maps integration.

## Tech Stack

- **Runtime**: Bun
- **Framework**: ElysiaJS
- **LLM**: Ollama (qwen3.5:4b)
- **Maps**: Google Places API
- **Logging**: LogTape
- **Rate Limiting**: elysia-rate-limit

## Prerequisites

- **Docker** & **Docker Compose** - For containerized services
- **Ollama** - Must be installed and running locally on port 11434
- **Google Maps API Key** - Get one from [Google Cloud Console](https://console.cloud.google.com/)

## Setup

### 1. Clone and Configure

Copy `.env.example` to `.env` and configure:

```bash
cp .env.example .env
```

Required variables:
- `OLLAMA_URL` - Ollama server URL (default: http://localhost:11434)
- `OLLAMA_MODEL` - Model to use (default: qwen3.5:4b)
- `GOOGLE_MAPS_API_KEY` - Your Google Cloud API key

### 2. Start Ollama

Make sure Ollama is running locally:

```bash
ollama serve
# In another terminal:
ollama pull qwen3.5:4b
```

### 3. Start Services

```bash
docker compose up -d
```

Services:
- **Backend API**: http://localhost:3000
- **Open WebUI**: http://localhost:3001

## API Endpoints

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/` | GET | Health check |
| `/health` | GET | Server health status |
| `/chat` | POST | Main chat endpoint |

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

| Service | Port |
|---------|------|
| Backend API (ElysiaJS) | 3000 |
| Open WebUI | 3001 |
| Ollama (LLM) | 11434 (local) |

## Prompt Examples

If prompts like "top 5 places to go or eat in Bondowoso" aren't working, explicitly mention the tool:

```
top 5 places to go or eat in Bondowoso? use "maps_search" tool please
```

## Open WebUI Setup

### 1. Add Tools

Use the tool defined in [tools/maps_search.py](./tools/maps_search.py) as a **Tools** in Open WebUI. You can add it in http://localhost:3001/workspace/tools

### 2. Configure Model Settings

In the chat controls for your model, set:
- **System Prompt**: Add "You MUST use the maps_search tool for ANY question about places, restaurants, food, or locations. Never answer from memory. Always call the tool first."
- **Function Calling**: Native
- **think (Ollama)**: Off