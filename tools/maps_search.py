import httpx

# When running with Docker Compose, use: http://elysia:3000
# When running locally without Docker, use: http://host.docker.internal:3000
BASE_URL = "http://elysia:3000"


class Tools:
    def __init__(self):
        self.api_url = f"{BASE_URL}/chat"
        self.name = "maps_search"
        self.description = (
            "Use this tool to search for places, restaurants, hotels, or locations. "
            "Takes a natural language query and returns structured place data."
        )
        self.parameters = {
            "type": "object",
            "properties": {
                "query": {
                    "type": "string",
                    "description": "The search query to find places. Example: 'Best food in Surabaya' or 'top 5 places to go in Bondowoso'.",
                }
            },
            "required": ["query"],
        }

    async def invoke(self, query: str = None) -> str:
        if not query:
            return "Error: 'query' is required."

        try:
            async with httpx.AsyncClient(timeout=60.0) as client:
                response = await client.post(self.api_url, json={"prompt": query})

            if response.status_code != 200:
                return f"API Error: Status {response.status_code}"

            try:
                data = response.json()
            except Exception:
                return f"Invalid JSON response: {response.text}"

            if not data.get("success"):
                return f"Error: {data.get('error', 'Unknown error')}"

            places = data.get("data", {}).get("places", [])
            parsed = data.get("data", {}).get("parsed", {})

            if not places:
                return "No places found. Try a different query."

            result = f"## 📍 Search Results\n\n"
            result += f"**Query:** {parsed.get('query', 'N/A')} in **{parsed.get('location', 'N/A')}**\n\n"

            for i, place in enumerate(places[:5], 1):
                result += f"### {i}. {place.get('name', 'Unknown')}\n"
                result += f"- 📍 {place.get('address', 'No address')}\n"
                result += f"- ⭐ Rating: {place.get('rating', 'N/A')}\n"
                result += f"- 🔗 [Google Maps]({place.get('mapsUrl', '')})\n"

                if i == 1 and place.get('staticMapUrl'):
                    result += f"\n![Map]({place.get('staticMapUrl')})\n\n"
                else:
                    result += "\n"

            return result

        except httpx.ConnectError:
            return "Error: Cannot connect to backend."
        except httpx.ReadTimeout:
            return "Error: Request timed out."
        except Exception as e:
            return f"Error: {str(e)}"


def get_tools():
    return [Tools()]
