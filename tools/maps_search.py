"""
Open WebUI Tool: Maps Search
Calls the local backend /chat endpoint to search for places.
"""

import requests
import json
from typing import Optional

BASE_URL = "http://host.docker.internal:3000"


class Tools:
    def __init__(self):
        self.api_url = f"{BASE_URL}/chat"
        self.name = "maps_search"
        self.description = "Search for places, restaurants, attractions, or any location using natural language. Returns place names, coordinates, Google Maps links, and ratings."
        self.parameters = {
            "type": "object",
            "properties": {
                "prompt": {
                    "type": "string",
                    "description": "Natural language query like 'Where should I eat in Surabaya?' or 'Find hotels in Jakarta'"
                }
            },
            "required": ["prompt"]
        }

    async def invoke(self, tool_input: dict) -> str:
        prompt = tool_input.get("prompt", "")
        
        try:
            response = requests.post(
                self.api_url,
                json={"prompt": prompt},
                timeout=30
            )
            
            if response.status_code == 200:
                data = response.json()
                
                if data.get("success"):
                    places = data.get("data", {}).get("places", [])
                    parsed = data.get("data", {}).get("parsed", {})
                    
                    if not places:
                        return "No places found. Try a different query."
                    
                    result = f"## 📍 Search Results\n\n"
                    result += f"**Query:** {parsed.get('query', 'N/A')} in **{parsed.get('location', 'N/A')}**\n\n"
                    
                    for i, place in enumerate(places[:5], 1):
                        name = place.get("name", "Unknown")
                        address = place.get("address", "No address")
                        rating = place.get("rating", "N/A")
                        maps_url = place.get("mapsUrl", "")
                        embed_url = place.get("embedUrl", "")
                        static_map = place.get("staticMapUrl", "")
                        
                        result += f"### {i}. {name}\n"
                        result += f"- 📍 {address}\n"
                        result += f"- ⭐ Rating: {rating}\n"
                        result += f"- 🔗 [Google Maps]({maps_url})\n"
                        if embed_url:
                            result += f"- 🗺️ [View on Map]({embed_url})\n"
                        if static_map:
                            result += f"![Map]({static_map})\n"
                        result += "\n"
                    
                    return result
                else:
                    return f"Error: {data.get('error', 'Unknown error')}"
            else:
                return f"API Error: Status {response.status_code}"
                
        except requests.exceptions.ConnectionError:
            return "Error: Cannot connect to backend. Make sure the backend server is running on port 3000."
        except requests.exceptions.Timeout:
            return "Error: Request timed out. Please try again."
        except Exception as e:
            return f"Error: {str(e)}"


def get_tools():
    return [Tools()]
