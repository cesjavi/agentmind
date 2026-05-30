import { GoogleGenAI, Type } from "@google/genai";

const API_KEY = process.env.GEMINI_API_KEY!;

const ai = new GoogleGenAI({ apiKey: API_KEY });

export const getModel = (modelName: string = "gemini-3-flash-preview") => {
  return modelName;
};

export interface AIResponse {
  text: string;
  json?: any;
}

export const generateContent = async (
  prompt: string,
  systemInstruction?: string,
  jsonMode: boolean = false
): Promise<AIResponse> => {
  const model = getModel();
  
  const response = await ai.models.generateContent({
    model,
    contents: prompt,
    config: {
      systemInstruction,
      responseMimeType: jsonMode ? "application/json" : "text/plain",
    },
  });

  const text = response.text || "";
  let json = null;
  if (jsonMode && text) {
    try {
      json = JSON.parse(text);
    } catch (e) {
      console.error("Failed to parse JSON response:", text);
    }
  }

  return { text, json };
};

// Embedding for memory
export const generateEmbedding = async (text: string): Promise<number[]> => {
  const result = await ai.models.embedContent({
    model: "gemini-embedding-2-preview",
    contents: text,
  });
  return result.embeddings[0].values;
};
