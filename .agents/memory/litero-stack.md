---
name: Litero mobile stack
description: Tech stack and API routing for Litero AI fiction app
---

- **Mobile**: Expo/React Native in `artifacts/mobile/`, port 18115, uses Expo Router (file-based), web preview via REPLIT_EXPO_DEV_DOMAIN
- **Backend**: Express in `artifacts/api-server/`, port 8080, routes under `/api/story/*`
- **AI**: Gemini 2.5 Flash via `@google/genai`, key in GEMINI_API_KEY secret
- **BASE_URL**: `process.env.EXPO_PUBLIC_DOMAIN` → `https://${d}`, set to `$REPLIT_DEV_DOMAIN` in workflow
- **AsyncStorage keys**: `litero_taste_profile`, `litero_premium`, `litero_stories_v3`
- **Freemium limits**: FREE_STORY_LIMIT=1, FREE_CHAPTER_LIMIT=2

**Why:** API call to `/api/story/desire/generate` failed with 500 when GEMINI_API_KEY was missing — showed "no options" to user. Now key is set in Replit Secrets.
