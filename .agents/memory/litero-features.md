---
name: Litero features built
description: All vision features implemented across Litero 2.0 — original 6 plus chat/social features, plus WhatsApp Character Contacts system
---

## Original 6 (confirmed shipped)
1. **Heat Dial** — `HeatContext.tsx` (5 zones: 🌸💗🔥💋😈, AsyncStorage persistence). Floats as vertical control on the right side of reader.
2. **Chapter Reactions** — `StoryContext.tsx` (`addReaction`, `chapterReactions` map). Last reaction shows as story avatar icon on home.
3. **Passage Feed tab** — now replaced by Characters tab (see below). Code still exists as `FeedTab` component.
4. **Character Whispers → Group Chat** — WhatsApp-style left-bubbles in reader with staggered animation.
5. **The Muse daily seed** — `MuseCard` in `index.tsx`. 30 rotating seeds keyed by day-of-year.
6. **Discreet Mode** — `useDiscreetMode.ts` hook. Toggle in `settings.tsx`.

## Chat-style story creation (desire.tsx)
- Single screen: desire → concepts → outline → start writing, all as one chat thread
- Concept cards → inline outline generation → Blueprint message → Start Writing

## WhatsApp Character Contacts System (built in current session)

### Architecture
- `ChatContext.tsx` — `ChatSession`, `ChatConfig`, `ChatMessage`, `ChatCharacter` types; AsyncStorage persistence; `useChat()` hook
- `constants/locations.ts` — hierarchical location data: 9 categories × ~8 places each (Home, Office, Restaurant, Hotel, Vehicle, Outdoors, Shop, Fitness, Entertainment)
- `contacts.tsx` — WhatsApp-style alphabetical contact list; all characters from all stories; multi-select with colored chips; → chat-setup
- `chat-setup.tsx` — scene configurator: user role (Observer/Stranger/Old Flame/etc.), relationship, location picker (category → sub-place), premise, per-character tone (12 options, max 3) + style (5 options)
- `chat.tsx` — live chat screen: CharBubble (left, colored avatar, spring-animated), UserBubble (right, primary), SystemCard (centered), TypingDots; Director 🎬 button for freeform direction; Observer mode = quick-action chips; Play mode = text input
- `/api/chat/message` (POST) — adapts prompt to observer vs play mode, character count, tones, styles, directive; returns `{ turns[], locationSuggestion }`

### Entry points
- **Home tab bar**: "Characters" tab (replaces old Feed tab) → routes to `/contacts`
- **Reader**: 💬 Characters button in end-of-chapter actions → `/contacts`
- Characters are aggregated from ALL stories across the app

### User roles available
Observer | Stranger | Colleague | Old Flame | Rival | Forbidden Lover | Trusted Friend | Mysterious Visitor | Custom

### Location categories
🏠 Home · 🏢 Office · 🍷 Restaurant & Bar · 🏨 Hotel · 🚗 Vehicle · 🌳 Outdoors · 🛍️ Shop · 🏋️ Fitness · 🎭 Entertainment

### Director chips (Observer mode)
▶ Continue · 🔥 Intensify · 📍 Change location · ⏸ Slow down · 🎭 New act

**Why:** WhatsApp-faithful contacts UI makes characters feel like real people you can reach out to anytime, not tied to a specific story read session.

**How to apply:** ChatProvider wraps app in `_layout.tsx` inside PerformProvider. The `pendingConfig` pattern in ChatContext passes setup data from chat-setup → chat without prop drilling. Observer mode completely replaces the input bar with chips — check `isObserver` before rendering either.
