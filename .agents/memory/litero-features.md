---
name: Litero features built
description: All features shipped across Litero — original 6, story creation chat, and complete WhatsApp Character Contacts system
---

## Original 6 (confirmed shipped)
1. **Heat Dial** — `HeatContext.tsx` (5 zones: 🌸💗🔥💋😈, AsyncStorage persistence)
2. **Chapter Reactions** — `StoryContext.tsx` (`addReaction`, `chapterReactions` map)
3. **Feed tab** → replaced by Characters tab
4. **Character Whispers** — WhatsApp-style left-bubbles in reader
5. **Muse daily seed** — `MuseCard` in `index.tsx`, 30 seeds keyed by day-of-year
6. **Discreet Mode** — `useDiscreetMode.ts`, toggle in `settings.tsx`

## WhatsApp Character Contacts System (complete)

### Files
- `ChatContext.tsx` — types, AsyncStorage, `updateSessionLocation` method added
- `constants/locations.ts` — 9 categories × ~8–10 places each
- `contacts.tsx` — contacts list with all WhatsApp features
- `chat-setup.tsx` — scene configurator
- `chat.tsx` — live chat screen with location picker modal
- `context/ChatContext.tsx` — `ChatCharacter` includes `personality` field

### Contacts screen features (all implemented)
- Alphabetical list, search by name/story/profession
- **Online green dot** on every avatar
- **Last message preview** with timestamp under each name (from sessions)
- **ⓘ info button** on each row → opens character profile sheet
- **Auto-select from story**: reader passes `?storyId=X` param; contacts screen auto-selects that story's characters on mount
- Multi-select with colored chips, Chat → button

### Character profile sheet (bottom modal)
- Large avatar, name, role
- **Pill badges**: 🎂 age · 💼 profession · 💍 marital status
- Online badge (green)
- Sections: Personality · About · Hidden Desire · From (story title)
- "Add to Scene" / "Remove from Scene" action button

### AI character data (story.ts outline/generate)
- Characters now include: `age`, `profession`, `maritalStatus`, `personality` in addition to `name`, `role`, `description`, `desire`
- These power the profile sheet; existing stories without these fields show gracefully (fields are optional)

### Chat screen features (all implemented)
- **📍 Change location chip** → opens real two-level location picker modal (category → place), NOT a vague directive
- On location select: system message posted + `updateSessionLocation` updates header + AI directed to the specific place
- **Location button** (emoji) in play-mode input bar → same location picker
- **Location in header** is tappable → opens picker
- 🎬 Director button for freeform note in both Observer and Play modes

### Cleanup
- `perform.tsx` references fully removed from `reader.tsx` (import, state, handler, JSX, stageOvl stylesheet)
- `Stack.Screen name="perform"` removed from `_layout.tsx`
- Reader "💬 Characters" button now pushes `/contacts?storyId=${currentStory.id}` so contacts pre-selects that story

### Entry points
- Characters tab on bottom nav → `/contacts`
- Reader end-of-chapter "💬 Characters" button → `/contacts?storyId=X` (pre-selects story chars)

**Why:** WhatsApp authenticity requires real profile data, real last-message previews, and real in-chat location navigation — not just visual chrome.
