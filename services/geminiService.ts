
import { GoogleGenAI, Type } from "@google/genai";
import { ScriptAnalysis } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export async function analyzeScript(script: string): Promise<ScriptAnalysis> {
  const response = await ai.models.generateContent({
    model: "gemini-3-pro-preview",
    contents: [{ 
      parts: [{ text: `Analyze the following script and provide a JSON response as specified in the system instructions:\n\n${script}` }] 
    }],
    config: {
      systemInstruction: `You are an expert audio script engineer specializing in high-quality text-to-speech for ElevenLabs.
Your goal is to match ElevenLabs Dashboard quality using the latest Eleven v3 (alpha) model.

Tasks:
1. Detect language. Detect Urdu Unicode specifically.
2. Segment script into STRICTLY one sentence per line. This is critical for natural pacing.
3. For Urdu scripts:
   - Use Urdu punctuation: replace period (.) with (۔), question mark (?) with (؟), and comma (,) with (،).
   - Ensure proper spacing after Urdu punctuation.
4. Generate professional SSML for each line:
   - For Urdu: Wrap in <lang xml:lang="ur-PK"><prosody rate="0.95">TEXT</prosody></lang>.
   - For English: Wrap in <prosody rate="1.0">TEXT</prosody>.
5. Recommend the ElevenLabs model:
   - Urdu scripts: 'eleven_v3' (This is the Eleven v3 alpha model).
   - English scripts: 'eleven_turbo_v2_5'.
   - Other languages: 'eleven_v3' or 'eleven_multilingual_v2' based on availability.`,
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          language: { type: Type.STRING },
          languageCode: { type: Type.STRING },
          recommendedModel: { type: Type.STRING },
          lines: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                text: { type: Type.STRING },
                ssml: { type: Type.STRING },
                emotion: { type: Type.STRING }
              },
              required: ["text", "ssml", "emotion"]
            }
          }
        },
        required: ["language", "languageCode", "recommendedModel", "lines"]
      }
    }
  });

  const text = response.text;
  if (!text) {
    throw new Error("Empty response from AI.");
  }
  
  try {
    return JSON.parse(text.trim()) as ScriptAnalysis;
  } catch (err) {
    throw new Error("Failed to parse script analysis. Please try again.");
  }
}
