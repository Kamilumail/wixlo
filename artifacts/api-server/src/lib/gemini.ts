import { GoogleGenAI } from "@google/genai";
import { getConfig } from "./config.js";

export async function getAi(): Promise<GoogleGenAI> {
  const apiKey = await getConfig("GEMINI_API_KEY");
  if (!apiKey) {
    throw new Error(
      "Gemini API key not configured. Please add it in the app Settings.",
    );
  }
  return new GoogleGenAI({ apiKey });
}
