import { GoogleGenAI, Chat, GenerateContentResponse } from "@google/genai";
import { GameState } from '../types';
import { SYSTEM_PROMPT } from '../constants';

// Use strict process.env.API_KEY access as per instructions
const API_KEY = process.env.API_KEY || '';

const ai = new GoogleGenAI({ apiKey: API_KEY });

let chatSession: Chat | null = null;

// Initialization model configuration
// Using gemini-3-pro-preview for complex reasoning (D&D rules)
const MODEL_NAME = 'gemini-3-pro-preview'; 

export const initializeChat = async (): Promise<void> => {
  if (!chatSession) {
    chatSession = ai.chats.create({
      model: MODEL_NAME,
      config: {
        systemInstruction: SYSTEM_PROMPT,
        temperature: 0.7, // Balance between creativity and rule adherence
        maxOutputTokens: 8192,
      },
    });
  }
};

interface ParsedResponse {
  gameState: GameState | null;
  narrative: string;
}

/**
 * Extracts the first valid JSON block from the text and treats the rest as narrative.
 */
const parseResponse = (text: string): ParsedResponse => {
  let gameState: GameState | null = null;
  let narrative = text;

  // Pattern to find JSON block. 
  // We look for the first '{' and try to balance braces to find the end.
  const firstBrace = text.indexOf('{');
  
  if (firstBrace !== -1) {
    let braceCount = 0;
    let endIndex = -1;
    
    for (let i = firstBrace; i < text.length; i++) {
      if (text[i] === '{') braceCount++;
      else if (text[i] === '}') braceCount--;
      
      if (braceCount === 0) {
        endIndex = i + 1;
        break;
      }
    }

    if (endIndex !== -1) {
      const jsonString = text.substring(firstBrace, endIndex);
      try {
        // Handle potential markdown wrapping like ```json ... ``` inside the extracted block
        const cleanJson = jsonString.replace(/```json|```/g, '');
        gameState = JSON.parse(cleanJson);
        
        // Narrative is everything after the JSON
        // We also strip any leading newlines from the remaining text
        narrative = text.substring(endIndex).trim();
      } catch (e) {
        console.error("Failed to parse GameState JSON:", e);
        // Fallback: keep text as is, state remains null (so UI won't update but chat continues)
      }
    }
  }

  return { gameState, narrative };
};

export const sendMessageToGemini = async (message: string): Promise<ParsedResponse> => {
  if (!API_KEY) {
     return {
        gameState: null,
        narrative: "Error: No API_KEY found in process.env. Please configure your environment."
     };
  }

  if (!chatSession) {
    await initializeChat();
  }

  if (!chatSession) {
      throw new Error("Failed to initialize chat session");
  }

  try {
    const result: GenerateContentResponse = await chatSession.sendMessage({ message });
    // In @google/genai, result is the response object and has a text property directly
    const responseText = result.text;
    
    if (!responseText) {
        throw new Error("Empty response from Gemini");
    }

    return parseResponse(responseText);
  } catch (error) {
    console.error("Gemini API Error:", error);
    return {
      gameState: null,
      narrative: `**System Error**: The Ethereal Plane is disrupting communications. (${error instanceof Error ? error.message : String(error)})`
    };
  }
};