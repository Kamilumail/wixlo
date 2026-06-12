---
name: Litero features built
description: All vision features implemented across Litero 2.0 — original 6 plus new 5 chat/social features, plus The Stage
---

## Original 6 (confirmed shipped)
1. **Heat Dial** — `HeatContext.tsx` (5 zones: 🌸💗🔥💋😈, AsyncStorage persistence). Floats as vertical control on the right side of reader. Backend `heatSystemHint()` in `story.ts` wires heat into `/api/story/chapter` and `/api/story/chapter/enhance`.
2. **Chapter Reactions** — `StoryContext.tsx` (`addReaction`, `chapterReactions` map). Strip rendered below each chapter in `reader.tsx`. The last reaction shows as the story avatar icon on the home screen.
3. **Passage Feed tab** — `index.tsx` `FeedTab` component. 8 curated sample passages + user's saved favorites. Tap any to pre-seed the desire screen with that passage.
4. **Character Whispers → Group Chat** — see "New 5" below.
5. **The Muse daily seed** — `MuseCard` in `index.tsx`. 30 rotating seeds keyed by day-of-year. Tapping opens desire screen with the seed pre-filled.
6. **Discreet Mode** — `useDiscreetMode.ts` hook (AsyncStorage). Toggle in `settings.tsx`. Changes home header from "✦ Litero" → "Reading" when enabled.

## New 5 (built in previous session)

### Chat-style story creation (desire.tsx — full rewrite)
- Single screen: desire → concepts → outline → start writing, all as one chat thread
- User message (right bubble), Author types back (left bubble with ✦ gold avatar + animated dots)
- Concept cards appear as horizontal scrollable carousel in the left bubble
- Tapping a card triggers inline outline generation (typing indicator → Blueprint message)
- Blueprint message shows title, genre/tone, setting, character chips, chapter list
- "Start Writing" in blueprint saves story via `saveStory`/`setCurrentStory` → navigates to reader
- "Customize" goes to outline.tsx (outline stored in `DesireContext.generatedOutline`)
- Refine input bar appears below when cards are showing
- Works for saga continuation (seriesContext from DesireContext)

### Character Group Chat (reader.tsx — CharacterGroupChat replaces CharacterWhisperCard)
- WhatsApp-style left-bubbles with colored avatars per character (CHAR_COLORS: red/gold/purple/blue)
- Messages slide in from left with staggered 700ms Animated.spring per character
- Header shows "X & Y · private thread" thread label
- `key={gc-${activeChapter}}` forces remount + fresh animation on chapter switch
- Same `/api/story/character-messages` endpoint, prompt updated for "text message" style reactions

### Narrator as Named Contacts (reader.tsx — NarratorPicker)
- 4 contacts: Aria 🌹 Warm, Dante 🖤 Intense, Clara ✨ Playful, James 🥃 Calm
- Header button now shows selected narrator emoji + name (not generic headset icon)
- Tapping opens NarratorPicker bottom sheet with backdrop (absolute positioned, zIndex 100)
- Selecting narrator → opens LiveNarrator directly
- `selectedNarrator: NarratorId` state persists per session

### DesireContext extended
- Added `generatedOutline: any | null` + `setGeneratedOutline` for passing inline outline to outline.tsx

## The Stage (live character performance theater)

### Architecture
- `PerformContext.tsx` — `SceneConfig` type + `usePerform()` hook exposing `{ scene, setScene }` (AsyncStorage persistence)
- `perform.tsx` — full theater screen: CharBubble, DirectorCard, ActBreak, TypingBubble, quick-action tray, director input bar
- `/api/story/perform` (POST) — streams Gemini SSE with character dialogue turns; `stageSystemPrompt()` in `story.ts`
- `PerformProvider` wraps entire app in `_layout.tsx`; `perform` screen registered with `slide_from_bottom` animation

### Entry points
- **From reader**: 🎬 Stage button in `endActions` (alongside Rewrite) → `stageOvl` bottom sheet overlay → character pills auto-populated from story outline → premise TextInput → calls `setScene()` + `router.push("/perform")`
- **From home screen**: `StageCard` component (gold-bordered card below MuseCard) → `stageStyles` picker overlay → story chip selector (pick which story's cast) + premise TextInput → same launch path

### Key types passed to setScene
```ts
{ characters: [{name, role, description, desire, color, avatar}], premise, storyTitle, heatLevel }
```
- Colors assigned from `["#c8102e","#c9973a","#6b3a8c","#1e88e5"]` in order
- `heatLevel` comes from `useHeat()` in reader, defaults to 50 from home screen

**Why:** Complete the "living theater" vision — users can watch their story characters perform on demand from both the reader mid-chapter and the home screen.

**How to apply:** NarratorPicker avoids React Native Modal due to web rendering quirks — the Stage overlay uses Pressable + absoluteFill pattern instead. Always use `e.stopPropagation()` on the inner panel to prevent backdrop dismissal on tap.
