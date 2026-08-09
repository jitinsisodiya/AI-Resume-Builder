const express = require("express");
const { GoogleGenAI } = require("@google/genai");

const router = express.Router();

router.post("/generate-summary", async (req, res) => {
  try {
    const { fullName, skills, experience } = req.body;

    // Check if key exists before making the request
    if (!process.env.GEMINI_API_KEY) {
      return res.status(500).json({ error: "GEMINI_API_KEY is missing in backend .env file" });
    }

    // Instantiate SDK inside the route handler
    const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

    const prompt = `
      Act as a professional resume editor. Create a concise, high-impact professional summary (3-4 sentences max) for a candidate with the following profile:
      Name: ${fullName}
      Skills: ${skills ? skills.join(", ") : ""}
      Experience Highlights: ${JSON.stringify(experience || [])}

      Format: Direct output text only. Do not include introductory conversational filler or quotes.
    `;

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
    });

    const summary = response.text.trim();
    res.json({ summary });
  } catch (error) {
    console.error("AI Generation Error:", error);
    res.status(500).json({ error: "Failed to generate AI summary" });
  }
});

module.exports = router;