import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import { GoogleGenerativeAI } from "@google/generative-ai";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;
const MAX_TEXT_LENGTH = 5000;
const ALLOWED_LANGUAGES = new Set([
  "Hindi",
  "English",
  "French",
  "Spanish",
  "German",
  "Japanese",
]);
const ALLOWED_ORIGINS = (process.env.ALLOWED_ORIGINS || "")
  .split(",")
  .map((o) => o.trim())
  .filter(Boolean);

// Security headers
app.use((req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Referrer-Policy", "no-referrer");
  next();
});

app.use(
  cors({
    origin: (origin, callback) => {
      if (
        !origin ||
        origin.startsWith("chrome-extension://") ||
        origin.startsWith("http://localhost:") ||
        ALLOWED_ORIGINS.includes(origin)
      ) {
        callback(null, true);
      } else {
        callback(new Error("Origin not allowed by CORS"));
      }
    },
  })
);
app.use(express.json({ limit: "100kb" }));

// Simple in-memory rate limiter (30 requests per minute per IP)
const rateLimits = new Map();
const RATE_WINDOW_MS = 60_000;
const RATE_MAX_REQUESTS = 30;
app.use("/translate", (req, res, next) => {
  const ip = req.ip || req.socket.remoteAddress || "unknown";
  const now = Date.now();
  const entry = rateLimits.get(ip);
  if (!entry || now > entry.resetAt) {
    rateLimits.set(ip, { count: 1, resetAt: now + RATE_WINDOW_MS });
    return next();
  }
  if (entry.count >= RATE_MAX_REQUESTS) {
    return res.status(429).json({ error: "Too many requests. Please slow down." });
  }
  entry.count += 1;
  return next();
});

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

app.post("/translate", async (req, res) => {
  try {
    const { text, targetLang } = req.body || {};

    if (typeof text !== "string" || !text.trim() || typeof targetLang !== "string") {
      return res.status(400).json({ error: "Missing or invalid text or targetLang" });
    }

    if (text.length > MAX_TEXT_LENGTH) {
      return res.status(413).json({ error: `Text exceeds maximum length of ${MAX_TEXT_LENGTH} characters` });
    }

    if (!ALLOWED_LANGUAGES.has(targetLang)) {
      return res.status(400).json({ error: "Unsupported target language" });
    }

    const model = genAI.getGenerativeModel({
      model: "gemini-2.5-flash-lite",
    });

    const prompt = `Translate the following text to ${targetLang}. Return ONLY the translation:\n\n${text.trim()}`;

    const result = await model.generateContent(prompt);
    const translatedText = result.response.text().trim();

    res.json({ translatedText });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Translation failed" });
  }
});

app.get("/", (_, res) => {
  res.send("Translator API running");
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
