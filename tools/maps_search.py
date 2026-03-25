import httpx

from pydantic import Field

BASE_URL = "http://elysia:3000"


class Tools:
    def __init__(self):
        self.api_url = f"{BASE_URL}/chat"

    async def maps_search(
        self,
        query: str = Field(
            ...,
            description="The search query to find places. Example: 'Best food in Surabaya' or 'top 5 places to go in Bondowoso'.",
        ),
    ) -> str:
        """
        Use this tool to search for places, restaurants, hotels, or locations.
        Takes a natural language query and returns structured place data.
        """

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
                result += f"- 📌 Coordinates: {place.get('lat', '')}, {place.get('lng', '')}\n\n"

            result += "\n**Important:** Please preserve all Google Maps links as clickable markdown links like `[Google Maps](url)` in your response. Do not remove or reformat the links."

            return result

        except httpx.ConnectError:
            return "Error: Cannot connect to backend."
        except httpx.ReadTimeout:
            return "Error: Request timed out."
        except Exception as e:
            return f"Error: {str(e)}"
