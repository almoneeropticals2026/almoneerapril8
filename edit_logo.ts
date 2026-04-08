import { GoogleGenAI } from "@google/genai";
import fs from "fs";

async function generateLogo() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    console.error("GEMINI_API_KEY is required");
    return;
  }

  const ai = new GoogleGenAI({ apiKey });
  const model = "gemini-2.5-flash-image";

  const response = await ai.models.generateContent({
    model,
    contents: {
      parts: [
        {
          text: "Generate a high-resolution, professional logo icon for an optical shop called 'Al Moneer'. The icon should be a stylized eye with a gold/metallic 'M' inside the pupil. The overall style should be elegant, modern, and high-end, matching the aesthetic of a luxury eyewear brand. No text should be included in the image. The background should be a clean, off-white or light grey texture, similar to a high-quality paper or wall. The eye should have a sleek, minimalist design with a metallic gold finish for the 'M' and the upper eyelid stroke.",
        },
      ],
    },
  });

  for (const part of response.candidates?.[0]?.content?.parts || []) {
    if (part.inlineData) {
      fs.writeFileSync("public/logo-icon.png", Buffer.from(part.inlineData.data, "base64"));
      console.log("Logo icon saved to public/logo-icon.png");
      return;
    }
  }
  console.error("No image generated");
}

generateLogo();
