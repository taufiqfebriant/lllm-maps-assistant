import { Elysia, t } from "elysia";
import { mapsService } from "../../services/maps.service";

export const chatRoutes = new Elysia()
  .post(
    "/chat",
    async ({ body }: { body: { prompt: string } }) => {
      const prompt = body.prompt;

      let query: string;
      let location: string;

      const inMatch = prompt.match(/\s+in\s+(.+)$/i);
      if (inMatch) {
        const parts = prompt.split(/\s+in\s+/i);
        query = parts[0].replace(/^(find|search|show|get|where|best)\s+/i, "").trim();
        location = inMatch[1].trim();
      } else {
        const words = prompt.split(" ");
        location = words.pop() || "";
        query = words.join(" ") || prompt;
      }

      if (!query || !location) {
        return {
          success: false,
          error: "Could not parse query and location. Try format: 'restaurants in Surabaya'",
          code: 400,
        };
      }

      const mapsResult = await mapsService.searchPlaces(query, location);

      if (!mapsResult.success) {
        return {
          success: false,
          error: mapsResult.error,
          code: mapsResult.code,
        };
      }

      return {
        success: true,
        data: {
          parsed: { query, location, type: "general" },
          places: mapsResult.data,
        },
      };
    },
    {
      body: t.Object({
        prompt: t.String(),
      }),
    }
  );
