import { Router } from "express";
import { getConfig, setConfig, deleteConfig, getAllConfig } from "../lib/config.js";

const router = Router();

const ALLOWED_KEYS = ["GEMINI_API_KEY", "GOOGLE_TTS_API_KEY"];

router.get("/settings", async (_req, res) => {
  try {
    const all = await getAllConfig();
    const filtered = ALLOWED_KEYS.map((key) => {
      const found = all.find((r) => r.key === key);
      return { key, isSet: found?.isSet ?? false };
    });
    res.json(filtered);
  } catch (err) {
    console.error("settings GET error:", err);
    res.status(500).json({ error: "Failed to load settings" });
  }
});

router.post("/settings", async (req, res) => {
  const { key, value } = req.body as { key: string; value: string };

  if (!ALLOWED_KEYS.includes(key)) {
    res.status(400).json({ error: "Unknown setting key" });
    return;
  }
  if (typeof value !== "string") {
    res.status(400).json({ error: "Value must be a string" });
    return;
  }

  try {
    if (value === "") {
      await deleteConfig(key);
    } else {
      await setConfig(key, value);
    }
    res.json({ success: true });
  } catch (err) {
    console.error("settings POST error:", err);
    res.status(500).json({ error: "Failed to save setting" });
  }
});

export default router;
