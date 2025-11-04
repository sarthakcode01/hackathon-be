import Tesseract from "tesseract.js";
import { GoogleGenerativeAI } from "@google/generative-ai";
import dotenv from "dotenv";

dotenv.config();

// Initialize Gemini client
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" }); // use "1.5-pro" for more accuracy

async function extractTextFromImage(imagePath) {
  console.log("🔍 Extracting text from image...");
  const { data: { text } } = await Tesseract.recognize(imagePath, "eng");
  console.log("✅ Extracted text:\n", text);
  return text;
}

async function askGeminiToMapData(extractedText, formFields) {
  const prompt = `
You are an intelligent data extraction assistant.

Below is the raw text extracted from an image of a filled form:
"""
${extractedText}
"""

You must extract data **only** for these fields:
${JSON.stringify(formFields, null, 2)}

⚠️ Rules:
- Return ONLY a valid JSON object.
- Include ONLY the given fields — nothing else.
- If a value for a field isn't clearly found, set it to an empty string "".
- Do NOT add or rename fields.
- Match data to the most probable value for each field.
- Be case-sensitive when mapping fields.

Example format:
{
  "name": "John Doe",
  "email": "john@gmail.com",
  "city": "Delhi"
}
Now return the JSON output:
`;

  const result = await model.generateContent(prompt);
  const responseText = result.response.text();

  try {
    const jsonStart = responseText.indexOf("{");
    const jsonEnd = responseText.lastIndexOf("}") + 1;
    const jsonString = responseText.slice(jsonStart, jsonEnd);
    return JSON.parse(jsonString);
  } catch (e) {
    console.error("⚠️ Could not parse JSON:", responseText);
    return {};
  }
}

async function main() {
  const imagePath = "./hack.jpg"; // Change to your image file path
  const formFields = ["name", "father's Name", "programme"];

  // Step 1: Extract text from image
  const extractedText = await extractTextFromImage(imagePath);

  const structuredData = await askGeminiToMapData(extractedText, formFields);

  console.log("\n🎯 Structured Form Data:");
  console.log(structuredData);
}

main().catch(console.error);
