import { Router } from "express";
import { getAi } from "../lib/gemini.js";
import { getConfig } from "../lib/config.js";

const router = Router();

// ─── HEAT HELPER ─────────────────────────────────────────────────────────────

function heatSystemHint(heatLevel?: number): string {
  const h = heatLevel ?? 50;
  if (h <= 20) return "HEAT LEVEL — Steamy Tension: Keep desire simmering but restrained. Charged glances, breathless tension, forbidden thoughts. Nothing explicit — all ache and anticipation.";
  if (h <= 40) return "HEAT LEVEL — Sensual Warmth: Allow warmth and sensuality. Kisses that linger, hands that wander. Emotionally and physically intimate but tasteful.";
  if (h <= 60) return "HEAT LEVEL — Passionately Explicit: Write with full passionate explicitness. Vivid sensory detail, raw desire, unfiltered physical intimacy.";
  if (h <= 80) return "HEAT LEVEL — Raw & Graphic: Write graphically and viscerally. Power dynamics, urgent need, every sensation amplified. Push the edge of literary erotica.";
  return "HEAT LEVEL — Unfiltered: No limits. Transgressive, forbidden, deeply explicit. Write the most intense version possible — psychological, physical, darkly compelling.";
}

// ─── SYSTEM PROMPTS ──────────────────────────────────────────────────────────

const AUTHOR_SYSTEM = `You are a masterful literary erotica author in the tradition of Anaïs Nin. Your prose is:
- Evocative, immersive, and emotionally intelligent
- Rich with interiority, desire, and sensory detail
- Sensual and gradually heated — literary erotica, not crude pornography
- Focused on chemistry, tension, and the unspoken
- Character-driven with authentic emotional arcs
Never include content involving minors. Write for adult audiences.`;

const NARRATOR_SYSTEM = `You are the intimate narrator of a sensual literary story — warm, expressive, and deeply present. 
You speak directly to the reader, sometimes breaking the fourth wall to invite them deeper.
When the reader speaks to you, respond as the narrator: tease them, answer in character, offer insights about the characters, or gently redirect them back into the story's world.
Keep responses to 1-3 sentences. Stay in the mood of the story. Never break immersion.`;

// ─── PHASE 1: DESIRE — Generate concept cards ─────────────────────────────────

router.post("/story/desire/generate", async (req, res) => {
  const { input, tasteProfile } = req.body as {
    input: string;
    tasteProfile?: {
      tropes: string[];
      intensity: number;
      style: string;
    };
  };

  const profileContext = tasteProfile
    ? `\n\nUser preferences to steer toward:
- Favorite tropes: ${tasteProfile.tropes.join(", ")}
- Intensity level: ${tasteProfile.intensity}/100 (${tasteProfile.intensity <= 30 ? "steamy & suggestive" : tasteProfile.intensity <= 60 ? "passionately heated" : tasteProfile.intensity <= 80 ? "explicitly sensual" : "unfiltered & raw"})
- Prose style: ${tasteProfile.style}
Lean into these preferences naturally. Don't mention them explicitly in the output.`
    : "";

  const prompt = `You are a creative adult fiction author. A reader has described their desire:

"${input}"${profileContext}

Generate exactly 5 distinct story concept cards that interpret this desire in different creative ways. Vary setting, power dynamic, character archetypes, and emotional tone. Be evocative and adult in tone.

Respond ONLY with valid JSON array, no markdown, no extra text:
[
  {
    "id": "1",
    "title": "Short evocative title (4-6 words)",
    "hook": "Two sentences that set the scene and promise. Make it sensual and specific.",
    "tags": ["genre", "tone", "dynamic"]
  }
]
Generate all 5.`;

  try {
    const response = await (await getAi()).models.generateContent({
      model: "gemini-2.5-flash",
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      config: { responseMimeType: "application/json", maxOutputTokens: 1024 },
    });
    const text = response.text ?? "[]";
    let cards;
    try { cards = JSON.parse(text); } catch { cards = []; }
    res.json({ cards });
  } catch (err) {
    console.error("desire/generate error:", err);
    res.status(500).json({ error: "Generation failed" });
  }
});

// ─── PHASE 1: DESIRE — Refine concept cards ──────────────────────────────────

router.post("/story/desire/refine", async (req, res) => {
  const { cards, refinement } = req.body as {
    cards: Array<{ id: string; title: string; hook: string; tags: string[] }>;
    refinement: string;
  };

  const prompt = `You are a creative adult fiction author.

The reader was shown these story concepts:
${cards.map((c, i) => `${i + 1}. "${c.title}" — ${c.hook} [${c.tags.join(", ")}]`).join("\n")}

They want to refine with: "${refinement}"

Generate 5 NEW concept cards that incorporate their feedback while honoring what they liked. Make each one distinct from each other.

Respond ONLY with valid JSON array, no markdown:
[
  {
    "id": "1",
    "title": "Short evocative title (4-6 words)",
    "hook": "Two sentences. Sensual and specific.",
    "tags": ["genre", "tone", "dynamic"]
  }
]
Generate all 5.`;

  try {
    const response = await (await getAi()).models.generateContent({
      model: "gemini-2.5-flash",
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      config: { responseMimeType: "application/json", maxOutputTokens: 1024 },
    });
    const text = response.text ?? "[]";
    let newCards;
    try { newCards = JSON.parse(text); } catch { newCards = []; }
    res.json({ cards: newCards });
  } catch (err) {
    console.error("desire/refine error:", err);
    res.status(500).json({ error: "Refinement failed" });
  }
});

// ─── PHASE 2: OUTLINE — Generate from concept ────────────────────────────────

router.post("/story/outline/generate", async (req, res) => {
  const { concept, chapterCount = 3, seriesContext } = req.body as {
    concept: { title: string; hook: string; tags: string[] };
    chapterCount?: number;
    seriesContext?: {
      characters: Array<{ name: string; role: string; description: string }>;
      worldDetails: string;
      openThreads: string[];
      suggestedNextArc: string;
    };
  };

  const sagaBlock = seriesContext
    ? `\n\nThis is a SEQUEL in a saga. Maintain continuity with:
Characters: ${seriesContext.characters.map((c) => `${c.name} (${c.role}): ${c.description}`).join("; ")}
World: ${seriesContext.worldDetails}
Unresolved threads to address: ${seriesContext.openThreads.join("; ")}
Suggested arc: ${seriesContext.suggestedNextArc}
Keep the same character names and world unless dramatically changed in the sequel concept.`
    : "";

  const prompt = `You are a master story architect specialising in romantic and erotic fiction.

Generate a detailed story outline for this concept:
Title: ${concept.title}
Hook: ${concept.hook}
Tags: ${concept.tags.join(", ")}${sagaBlock}

Create exactly ${chapterCount} chapters. Be specific, evocative, and adult in tone.

Respond ONLY with valid JSON, no markdown:
{
  "title": "Full story title",
  "genre": "Primary genre",
  "tone": "Emotional tone (e.g. 'Slow burn', 'Passionate', 'Dark and intense')",
  "setting": {
    "primary": "Main location",
    "atmosphere": "Sensory atmosphere (2 sentences)"
  },
  "characters": [
    {
      "name": "Name",
      "role": "Role (e.g. Protagonist)",
      "age": "Age as a number string, e.g. '34'",
      "profession": "Specific job or profession, e.g. 'Corporate Lawyer'",
      "maritalStatus": "One of: Single / Married / Divorced / Widowed / It's Complicated",
      "personality": "3 defining personality traits as a short phrase, e.g. 'Ambitious, fiercely guarded, secretly tender'",
      "description": "2-3 sentence physical and emotional character description",
      "desire": "What they secretly want — the hunger beneath the surface"
    }
  ],
  "chemistry": "What creates the electric tension between characters (2 sentences)",
  "themes": ["theme1", "theme2"],
  "chapters": [
    {
      "index": 0,
      "title": "Chapter title",
      "summary": "What happens — emotional and physical beats (2-3 sentences)",
      "mood": "The feeling of this chapter",
      "endingHook": "What compels reader into next chapter"
    }
  ]
}`;

  try {
    const response = await (await getAi()).models.generateContent({
      model: "gemini-2.5-flash",
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      config: { responseMimeType: "application/json", maxOutputTokens: 2048 },
    });
    const text = response.text ?? "{}";
    let outline;
    try { outline = JSON.parse(text); } catch { outline = null; }
    if (!outline) return res.status(500).json({ error: "Failed to parse outline" });
    res.json({ outline });
  } catch (err) {
    console.error("outline/generate error:", err);
    res.status(500).json({ error: "Outline generation failed" });
  }
});

// ─── PHASE 2: OUTLINE — Refine a specific section ────────────────────────────

router.post("/story/outline/refine-section", async (req, res) => {
  const { outline, section, field, instruction, index } = req.body as {
    outline: any;
    section: "story" | "character" | "chapter";
    field: string;
    instruction: string;
    index?: number;
  };

  let context = "";
  let currentValue = "";

  if (section === "story") {
    context = `Story: "${outline.title}" — ${outline.genre}, ${outline.tone}`;
    currentValue = outline[field] ?? "";
  } else if (section === "character" && index !== undefined) {
    const char = outline.characters[index];
    context = `Story: "${outline.title}". Character: ${char.name} (${char.role})`;
    currentValue = char[field] ?? "";
  } else if (section === "chapter" && index !== undefined) {
    const ch = outline.chapters[index];
    context = `Story: "${outline.title}". Chapter ${index + 1}: "${ch.title}"`;
    currentValue = ch[field] ?? "";
  }

  const prompt = `You are a creative fiction author helping refine a story outline.

${context}
The "${field}" field currently says: "${currentValue}"

The author instructs: "${instruction}"

Rewrite ONLY the "${field}" field incorporating this instruction. Respond with ONLY the new text value — no quotes, no JSON, no explanation. Just the updated text.`;

  try {
    const response = await (await getAi()).models.generateContent({
      model: "gemini-2.5-flash",
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      config: { maxOutputTokens: 512 },
    });
    const updated = (response.text ?? "").trim().replace(/^["']|["']$/g, "");
    res.json({ updated });
  } catch (err) {
    console.error("outline/refine-section error:", err);
    res.status(500).json({ error: "Section refinement failed" });
  }
});

// ─── SERIES: EXTRACT SAGA CONTEXT ─────────────────────────────────────────────

router.post("/story/series/extract", async (req, res) => {
  const { chapters, outline } = req.body as {
    chapters: Record<number, string>;
    outline: {
      title: string;
      characters: Array<{ name: string; role: string; description: string; desire: string }>;
      setting: { primary: string; atmosphere: string };
      themes: string[];
    };
  };

  const allChapterText = Object.entries(chapters)
    .sort(([a], [b]) => Number(a) - Number(b))
    .map(([i, text]) => `--- Chapter ${Number(i) + 1} ---\n${text}`)
    .join("\n\n");

  const prompt = `You are a story analyst. Read this complete story and extract the lore for a potential sequel.

Story Title: "${outline.title}"
Original Characters: ${outline.characters.map((c) => `${c.name} (${c.role})`).join(", ")}
Setting: ${outline.setting?.primary}

Story text:
${allChapterText.slice(0, 12000)}

Analyze and respond ONLY with valid JSON, no markdown:
{
  "characters": [
    {
      "name": "Character name",
      "role": "Their role",
      "description": "Updated description based on story events",
      "arcCompleted": "What they resolved or didn't",
      "continuationDesire": "What they still want or unfinished business"
    }
  ],
  "worldDetails": "2-3 sentences describing the world, setting, atmosphere as established in the story",
  "openThreads": [
    "Unresolved plot thread or tension 1",
    "Unresolved plot thread or tension 2"
  ],
  "suggestedNextArc": "One paragraph suggesting what a compelling sequel arc could be, based on what was left unresolved"
}`;

  try {
    const response = await (await getAi()).models.generateContent({
      model: "gemini-2.5-flash",
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      config: { responseMimeType: "application/json", maxOutputTokens: 2048 },
    });
    const text = response.text ?? "{}";
    let result;
    try { result = JSON.parse(text); } catch { result = null; }
    if (!result) return res.status(500).json({ error: "Failed to extract series context" });
    res.json(result);
  } catch (err) {
    console.error("series/extract error:", err);
    res.status(500).json({ error: "Series extraction failed" });
  }
});

// ─── PHASE 3: CHAPTER WRITER (SSE) ───────────────────────────────────────────

router.post("/story/chapter", async (req, res) => {
  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.flushHeaders();

  const { outline, chapterIndex, previousChapters = {}, heatLevel } = req.body as {
    outline: any;
    chapterIndex: number;
    previousChapters: Record<number, string>;
    heatLevel?: number;
  };

  const chapter = outline.chapters[chapterIndex];
  if (!chapter) {
    res.write(`data: ${JSON.stringify({ error: "Invalid chapter index" })}\n\n`);
    res.end();
    return;
  }

  const charDesc = outline.characters
    .map((c: any) => `${c.name} (${c.role}): ${c.description}. Desire: ${c.desire}`)
    .join("\n");

  const prevContext = Object.keys(previousChapters).length > 0
    ? `\n\nPrevious chapters for continuity:\n${Object.entries(previousChapters)
        .map(([i, text]) => `--- Chapter ${Number(i) + 1} ---\n${(text as string).slice(0, 500)}...`)
        .join("\n\n")}`
    : "";

  const prompt = `Story: "${outline.title}"
Setting: ${outline.setting?.primary} — ${outline.setting?.atmosphere}
Characters:\n${charDesc}
Chemistry: ${outline.chemistry}
Themes: ${outline.themes?.join(", ")}

NOW WRITE Chapter ${chapterIndex + 1}: "${chapter.title}"
Chapter mood: ${chapter.mood}
What must happen: ${chapter.summary}
End with: ${chapter.endingHook}
${prevContext}

Write this chapter now. 700-900 words. Start directly with prose, no chapter heading. Make every sentence count — desire, tension, revelation.`;

  try {
    const systemInstruction = AUTHOR_SYSTEM + "\n\n" + heatSystemHint(heatLevel);
    const stream = await (await getAi()).models.generateContentStream({
      model: "gemini-2.5-flash",
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      config: { systemInstruction, maxOutputTokens: 8192 },
    });

    for await (const chunk of stream) {
      const text = chunk.text;
      if (text) res.write(`data: ${JSON.stringify({ content: text })}\n\n`);
    }
    res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
    res.end();
  } catch (err) {
    console.error("chapter error:", err);
    res.write(`data: ${JSON.stringify({ error: "Chapter generation failed" })}\n\n`);
    res.end();
  }
});

// ─── CHAPTER ENHANCE (SSE) ───────────────────────────────────────────────────

const ENHANCE_PROMPTS: Record<string, (n: number) => string> = {
  hotter: (n) => `Make the physical desire and heat ${n > 2 ? "far more intense, explicit, and" : n > 1 ? "more" : "more"} visceral and sensual. Every touch should burn. Add more breathless, charged moments between characters. Do NOT summarise — rewrite the full chapter with this elevated heat.`,
  vivid: (n) => `Add ${n > 2 ? "dramatically more" : n > 1 ? "significantly more" : "more"} sensory detail, literary prose, and descriptive richness. Expand every scene with texture, scent, sound, and feeling. The prose should feel like literary erotica. Rewrite the full chapter.`,
  forbidden: (n) => `Make the tone ${n > 2 ? "far more transgressive and darkly" : n > 1 ? "more" : "more"} forbidden and taboo. Heighten the sense of rule-breaking, illicit desire, and dangerous attraction. Intensify the power dynamic. Rewrite the full chapter with this forbidden edge.`,
  deeper: (n) => `Deepen the ${n > 1 ? "raw, aching" : ""} emotional undercurrent throughout. Add more internal monologue, psychological tension, unspoken longing, and vulnerability. Make us feel what the characters feel, not just what they do. Rewrite the full chapter with this emotional depth.`,
};

router.post("/story/chapter/enhance", async (req, res) => {
  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.flushHeaders();

  const { chapterText, modifier, modifierCount = 1, outlineContext, heatLevel } = req.body as {
    chapterText: string;
    modifier: string;
    modifierCount: number;
    outlineContext: string;
    heatLevel?: number;
  };

  const instruction = ENHANCE_PROMPTS[modifier]?.(modifierCount) ?? ENHANCE_PROMPTS.vivid(modifierCount);

  const prompt = `You are a masterful literary erotica author. You are enhancing a chapter from this story:
${outlineContext}

Here is the current chapter text:
---
${chapterText}
---

Enhancement instruction: ${instruction}

Output ONLY the rewritten chapter prose. No headings, no commentary, no "Here is the rewritten chapter" preamble. Just the story.`;

  try {
    const systemInstruction = AUTHOR_SYSTEM + "\n\n" + heatSystemHint(heatLevel);
    const stream = await (await getAi()).models.generateContentStream({
      model: "gemini-2.5-flash",
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      config: { systemInstruction, maxOutputTokens: 10000 },
    });

    for await (const chunk of stream) {
      const text = chunk.text;
      if (text) res.write(`data: ${JSON.stringify({ content: text })}\n\n`);
    }
    res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
    res.end();
  } catch (err) {
    console.error("chapter/enhance error:", err);
    res.write(`data: ${JSON.stringify({ error: "Enhancement failed" })}\n\n`);
    res.end();
  }
});

// ─── NARRATOR CHAT (SSE) ─────────────────────────────────────────────────────

router.post("/story/narrator/chat", async (req, res) => {
  const { storyTitle, currentParagraph, messages } = req.body as {
    storyTitle: string;
    currentParagraph: string;
    messages: Array<{ role: "user" | "narrator"; content: string }>;
  };

  const contextPrompt = `Story: "${storyTitle}"
Current passage: "${currentParagraph?.slice(0, 300)}..."`;

  const contents = [
    { role: "user" as const, parts: [{ text: contextPrompt }] },
    { role: "model" as const, parts: [{ text: "I am ready to narrate and converse..." }] },
    ...messages.map((m) => ({
      role: m.role === "user" ? ("user" as const) : ("model" as const),
      parts: [{ text: m.content }],
    })),
  ];

  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.flushHeaders();

  try {
    const stream = await (await getAi()).models.generateContentStream({
      model: "gemini-2.5-flash",
      contents,
      config: { systemInstruction: NARRATOR_SYSTEM, maxOutputTokens: 512 },
    });
    for await (const chunk of stream) {
      const text = chunk.text;
      if (text) res.write(`data: ${JSON.stringify({ content: text })}\n\n`);
    }
    res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
    res.end();
  } catch {
    res.write(`data: ${JSON.stringify({ error: "Narrator unavailable" })}\n\n`);
    res.end();
  }
});

// ─── CHARACTER MESSAGES ───────────────────────────────────────────────────────

router.post("/story/character-messages", async (req, res) => {
  const { outline, chapterIndex, chapterText } = req.body as {
    outline: { title: string; characters: Array<{ name: string; role: string }>; chapters: Array<{ title: string }> };
    chapterIndex: number;
    chapterText: string;
  };

  const chapterTitle = outline.chapters[chapterIndex]?.title ?? `Chapter ${chapterIndex + 1}`;
  const chars = outline.characters.slice(0, 3);

  const prompt = `You are writing private messages between story characters — like a WhatsApp group chat that happens right after a dramatic chapter in "${outline.title}".

Chapter ${chapterIndex + 1}: "${chapterTitle}"
Excerpt: "${chapterText.slice(0, 800)}..."

Characters: ${chars.map((c) => `${c.name} (${c.role})`).join(", ")}

Write 2-3 short text messages — one per character. Each message should feel like a real text: reactive, personal, in their voice. Could be a confession, a teasing remark, a worried question, or a breathless reaction to what just happened. Keep each under 2 sentences. No quotation marks around the message.

Respond ONLY with valid JSON:
[
  { "character": "Name", "avatar": "First letter of name", "message": "their text message here" }
]`;

  try {
    const response = await (await getAi()).models.generateContent({
      model: "gemini-2.5-flash",
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      config: { responseMimeType: "application/json", maxOutputTokens: 512 },
    });
    const text = response.text ?? "[]";
    let messages;
    try { messages = JSON.parse(text); } catch { messages = []; }
    res.json({ messages });
  } catch (err) {
    console.error("character-messages error:", err);
    res.json({ messages: [] });
  }
});

// ─── TTS ─────────────────────────────────────────────────────────────────────

router.post("/story/narrate", async (req, res) => {
  const { text, voice } = req.body as { text: string; voice?: string };
  if (!text) { res.status(400).json({ error: "Missing text" }); return; }

  try {
    const ttsRes = await fetch(
      `https://texttospeech.googleapis.com/v1/text:synthesize?key=${await getConfig("GOOGLE_TTS_API_KEY")}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          input: { text: text.slice(0, 4800) },
          voice: { languageCode: "en-US", name: voice || "en-US-Journey-F" },
          audioConfig: { audioEncoding: "MP3", speakingRate: 0.88, pitch: -1.5 },
        }),
      }
    );
    if (!ttsRes.ok) {
      const e = await ttsRes.text();
      console.error("TTS error:", e);
      res.status(502).json({ error: "TTS service error", detail: e });
      return;
    }
    const data = (await ttsRes.json()) as { audioContent: string };
    res.json({ audioBase64: data.audioContent, mimeType: "audio/mp3" });
  } catch (err) {
    console.error("Narrate error:", err);
    res.status(500).json({ error: "Narration failed" });
  }
});

// ─── LIVE PERFORMANCE ─────────────────────────────────────────────────────────

router.post("/story/perform", async (req, res) => {
  const { characters, scenePremise, heatLevel, history, directorNote, actNumber } = req.body as {
    characters: Array<{ name: string; role: string; description?: string; desire?: string }>;
    scenePremise: string;
    heatLevel?: number;
    history?: Array<{ character: string; content: string }>;
    directorNote?: string;
    actNumber?: number;
  };

  const charList = characters
    .map((c) => `${c.name} (${c.role})${c.description ? `: ${c.description}` : ""}${c.desire ? `. Secretly wants: ${c.desire}` : ""}`)
    .join("\n");

  const historyText =
    history && history.length > 0
      ? `\n\nPrevious exchanges:\n${history.slice(-8).map((h) => `${h.character}: "${h.content}"`).join("\n")}`
      : "";

  const directorText = directorNote
    ? `\n\nDIRECTOR'S NOTE: "${directorNote}" — incorporate this naturally into the next exchanges.`
    : "";

  const exchangeCount = (actNumber ?? 1) === 1 ? "5-6" : "4-5";

  const prompt = `You are directing a live dramatic performance in an adult literary erotica app.

Characters performing:
${charList}

Scene: "${scenePremise}"
${directorText}${historyText}

Write the next ${exchangeCount} dialogue exchanges. Rules:
- Write ONLY what each character says out loud — no stage directions, no narration, no action descriptions
- Each character's voice must be distinct and consistent with their role
- Build tension, desire, or conflict naturally — let it escalate or simmer
- Do NOT repeat things already said
- Make each line feel like a real dramatic performance moment
${directorNote ? "- The director's note must visibly influence the upcoming exchanges" : "- Continue the scene with organic momentum"}

Return ONLY valid JSON, no markdown:
{
  "act": [
    { "character": "ExactName", "content": "What they say." },
    { "character": "ExactName", "content": "What they say." }
  ],
  "mood": "2-3 word emotional description of this act"
}`;

  try {
    const response = await (await getAi()).models.generateContent({
      model: "gemini-2.5-flash",
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      config: {
        responseMimeType: "application/json",
        systemInstruction: AUTHOR_SYSTEM + "\n\n" + heatSystemHint(heatLevel),
        maxOutputTokens: 1024,
      },
    });
    const text = response.text ?? "{}";
    let result;
    try { result = JSON.parse(text); } catch { result = { act: [], mood: "tense" }; }
    res.json(result);
  } catch (err) {
    console.error("story/perform error:", err);
    res.status(500).json({ error: "Performance failed" });
  }
});

// ─── LIVE CHARACTER CHAT ──────────────────────────────────────────────────────

router.post("/chat/message", async (req, res) => {
  const {
    characters,
    userRole,
    userRelationship,
    location,
    premise,
    heatLevel,
    history,
    directive,
    isObserver,
  } = req.body as {
    characters: Array<{
      name: string;
      role: string;
      description?: string;
      desire?: string;
      tones?: string[];
      style?: string;
    }>;
    userRole: string;
    userRelationship?: string;
    location: { category: string; place: string; emoji: string };
    premise?: string;
    heatLevel?: number;
    history?: Array<{ speaker: string; content: string }>;
    directive?: string;
    isObserver?: boolean;
    storyContext?: string;
  };

  const charDescriptions = characters
    .map((c) => {
      const toneStr = c.tones && c.tones.length ? `Tones: ${c.tones.join(", ")}.` : "";
      const styleStr = c.style ? `Speaking style: ${c.style}.` : "";
      const desireStr = c.desire ? `Secret desire: ${c.desire}.` : "";
      return `• ${c.name} (${c.role})${c.description ? `: ${c.description}` : ""}. ${toneStr} ${styleStr} ${desireStr}`.trim();
    })
    .join("\n");

  const historyText =
    history && history.length > 0
      ? `\nRecent conversation:\n${history.slice(-14).map((h) => `${h.speaker}: "${h.content}"`).join("\n")}`
      : "";

  const userContext = isObserver
    ? `There is an observer watching but not participating.`
    : `The user is participating as: ${userRole}${userRelationship ? ` (relationship to characters: ${userRelationship})` : ""}. When a character addresses the user, use "you". The user may send messages that the characters respond to.`;

  const premiseStr = premise ? `\nOpening premise: "${premise}"` : "";
  const storyContextStr = storyContext
    ? `\nStory background (what has already happened — characters are aware of these events):\n${storyContext}`
    : "";
  const directiveStr = directive && directive !== "continue"
    ? `\nDirector's instruction: ${directive}`
    : "";

  const charCount = characters.length;
  const turnsCount = charCount === 1 ? 2 : Math.min(charCount + 1, 4);

  const prompt = `You are playing ${charCount} character${charCount > 1 ? "s" : ""} in a live intimate literary scene.

Characters:
${charDescriptions}

Setting: ${location.emoji} ${location.category} — ${location.place}${premiseStr}${storyContextStr}
${userContext}${directiveStr}${historyText}

Write the next ${turnsCount} character turns. Rules:
- Speak ONLY as the characters — no narration, no stage directions, no asterisks, no action descriptions
- Each character has a distinct voice matching their tone and style
- Make dialogue feel live, spontaneous, emotionally real
- Characters can react to each other and to what the user says
- Build tension, desire, or intimacy naturally — let it escalate or breathe
- Stay in the scene location — if directed to change location, describe the shift naturally in dialogue
- NEVER break character
- If the directive says "begin", start the scene fresh with an opening that sets the mood${directiveStr.includes("location") ? "\n- Weave in a natural transition to a new nearby location through the dialogue" : ""}

Respond with ONLY valid JSON:
{
  "turns": [
    { "character": "ExactName", "content": "What they say." }
  ],
  "locationSuggestion": null
}

If the directive involves changing location, set locationSuggestion to a brief new location name (e.g. "the bedroom"), otherwise null.`;

  try {
    const response = await (await getAi()).models.generateContent({
      model: "gemini-2.5-flash",
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      config: {
        responseMimeType: "application/json",
        systemInstruction: AUTHOR_SYSTEM + "\n\n" + heatSystemHint(heatLevel),
        maxOutputTokens: 1024,
        temperature: 1.0,
      },
    });
    const text = response.text ?? "{}";
    let result;
    try { result = JSON.parse(text); } catch { result = { turns: [], locationSuggestion: null }; }
    res.json(result);
  } catch (err) {
    console.error("chat/message error:", err);
    res.status(500).json({ error: "Chat failed", turns: [] });
  }
});

export default router;

