import { GoogleGenerativeAI } from "@google/generative-ai";

export function getGemini() {
  if (!process.env.GEMINI_API_KEY) throw new Error("GEMINI_API_KEY is not configured");
  return new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
}

export async function embedText(text: string) {
  const model = getGemini().getGenerativeModel({ model: "text-embedding-004" });
  const result = await model.embedContent(text);
  if (result.embedding.values.length !== 768) {
    throw new Error(`Expected 768-dimensional embedding, received ${result.embedding.values.length}`);
  }
  return result.embedding.values;
}
