---
name: Litero UI patterns
description: Design conventions and gotchas for Litero's React Native UI
---

## Navigation
- Custom bottom tab bar inside `app/index.tsx` via `useState<Tab>` — NOT Expo Router (tabs) group
- Reason: Expo Router transparent group `(tabs)/index` conflicts with existing `app/index.tsx` at same `/` route
- Stack screens: onboarding, desire, outline, reader — all navigate via `router.push/replace("/")`

## Hooks
- `usePremium()` returns `{ isPremium, loading, unlock }` — use `unlock()` to grant premium, NOT `setPremium`
- `useTasteProfile()` returns `{ profile, hasOnboarded, saveProfile, clearProfile, loading }`
- `allFavorites` from `useStory()` has shape: `Array<Highlight & { storyId, storyTitle }>`

## Colors (dark theme)
background #060106 · surface #0e0810 · card #130a10 · border #221018
foreground #ede0cc · mutedForeground #7a5e50 · primary #c8102e
gold #c9973a · rose #c8426a

## StyleSheet gotchas
- Never put raw color strings (`"#ef4444"`) as StyleSheet keys — causes WeakMap runtime crash
- `Animated.Value` with `useNativeDriver: true` falls back to JS on web (no native driver) — harmless warning
- `Set<string>` state is fine; old WeakMap crash was from invalid StyleSheet entry, not from Set

## Design conventions
- All screen headers: centered title + equal-width side buttons (back left, action right)
- `borderBottomWidth: StyleSheet.hairlineWidth` on all headers and list rows
- Input bars (WhatsApp style): pill-shaped container, `borderRadius: 28`, send button inside right
- Bottom CTAs: `paddingVertical: 17, borderRadius: 14, fontSize: 16`
