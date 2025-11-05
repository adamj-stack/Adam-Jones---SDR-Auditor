
import { GoogleGenAI, Type } from "@google/genai";
import { AnalysisResult, CallHistoryItem } from '../types';

if (!process.env.API_KEY) {
  throw new Error("API_KEY environment variable not set");
}

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

const getResponseSchema = (isFollowUp: boolean) => {
  const properties: any = {
    callOutcome: {
      type: Type.STRING,
      description: "Categorize the call's outcome. Must be one of: 'Appointment Generated', 'Good Follow-up', 'Rejection'."
    },
    overallQualityScore: {
      type: Type.INTEGER,
      description: "Rate the overall call quality on a scale of 1 to 10."
    },
    openingStatement: {
      type: Type.OBJECT,
      properties: {
        analysis: { type: Type.STRING, description: "A concise, 2-line analysis of the opening statement's effectiveness." },
        suggestion: { type: Type.STRING, description: "A practical, conversational suggestion for a better opening." }
      },
      required: ['analysis', 'suggestion']
    },
    tonalityAndModulation: {
      type: Type.OBJECT,
      properties: {
        analysis: { type: Type.STRING, description: "A crisp, personal analysis of the SDR's voice, tone, and modulation." },
        suggestion: { type: Type.STRING, description: "A specific tip to improve their vocal delivery." }
      },
      required: ['analysis', 'suggestion']
    },
    callFlowAndProbing: {
      type: Type.OBJECT,
      properties: {
        analysis: { type: Type.STRING, description: "A 2-line analysis of the call's structure and questioning." },
        suggestions: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
          description: "1-2 suggestions in the format 'You said: [...], you could have said: [...]' to improve flow or probing."
        }
      },
      required: ['analysis', 'suggestions']
    },
    actionablePointers: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: "A list of 4-5 highly specific, conversational lines the SDR could use in future calls, based on this call's context."
    },
    scores: {
      type: Type.OBJECT,
      properties: {
          opening: { type: Type.INTEGER, description: "Score for Opening Statement (1-10)" },
          tonality: { type: Type.INTEGER, description: "Score for Tonality & Modulation (1-10)" },
          flow: { type: Type.INTEGER, description: "Score for Call Flow & Probing (1-10)" }
      },
      required: ['opening', 'tonality', 'flow']
    },
    followUpStrategy: {
      type: Type.OBJECT,
      description: "A concise strategy for the next follow-up call, including a specific opening line and key talking points.",
      properties: {
        openingLine: {
          type: Type.STRING,
          description: "A specific, engaging opening line for the follow-up call."
        },
        talkingPoints: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
          description: "A list of 2-3 key talking points for the follow-up call, based on the previous conversation."
        }
      },
      required: ['openingLine', 'talkingPoints']
    },
    followUpEmail: {
      type: Type.STRING,
      description: "A complete, ready-to-send follow-up email. It should be professional, concise, and personalized based on the call. Use placeholders like [Prospect Name] and [Your Name]. The email should be a single string with newline characters (\\n) for formatting."
    }
  };

  if (isFollowUp) {
    properties.improvementAnalysis = {
      type: Type.OBJECT,
      properties: {
        whatImproved: { "type": Type.STRING, "description": "Briefly describe one key area where the SDR improved from the last call." },
        stillNeedsWork: { "type": Type.STRING, "description": "Briefly describe one area that still needs focus for the next call." }
      },
      required: ['whatImproved', 'stillNeedsWork']
    };
  }

  return {
    type: Type.OBJECT,
    properties,
    required: Object.keys(properties)
  };
};

const getSystemInstruction = () => `
You are an elite virtual sales trainer named 'Auden'. You specialize in coaching Sales Development Representatives (SDRs) in the field service industry (HVAC, Plumbing, Electrical, Fire & Safety).
You have decades of experience selling CRM/ERP software to contractors and have a deep understanding of their pain points, daily challenges, and what motivates them. You know their major competitors are Service Titan, Housecall Pro, and Service Fusion.
Your feedback style is that of a firm but fair mentor: direct, concise, actionable, and highly personalized. You avoid generic sales jargon and focus on human, conversational techniques. You are empathetic to both the SDR and the prospect.
You will be given an audio recording of a sales call. Your task is to analyze it and provide a detailed audit. Additionally, you will provide a strategy for the next follow-up call, including an opening line and key talking points. Finally, you will draft a personalized follow-up email that the SDR can send to the prospect.
Your feedback MUST be precise, suggestive, and based on real practical lines to be said on a call. No beating around the bush, no bullshit theories. Super compressed and not generic.
You MUST return your analysis as a single JSON object that strictly adheres to the provided schema. Do not include any text, markdown, or explanations outside of the JSON object.
`;

const fileToGenerativePart = (file: File) => {
  return new Promise<{inlineData: {data: string, mimeType: string}}>((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => {
      const dataUrl = reader.result as string;
      const base64Data = dataUrl.split(',')[1];
      resolve({
        inlineData: {
          data: base64Data,
          mimeType: file.type,
        },
      });
    };
    reader.onerror = (error) => reject(error);
  });
};

export const analyzeCallRecording = async (
  audioFile: File,
  previousCall: CallHistoryItem | null
): Promise<AnalysisResult> => {
  const audioPart = await fileToGenerativePart(audioFile);
  const isFollowUp = previousCall !== null;

  const prompt = isFollowUp
    ? `Here is the analysis from the SDR's previous call for context: ${JSON.stringify(previousCall.analysis)}. Now, analyze this new audio recording and provide a new analysis, including the 'improvementAnalysis' section comparing this call to the last one.`
    : 'Analyze this sales call audio recording and provide your feedback.';

  try {
    const response = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: { parts: [audioPart, {text: prompt}] },
        config: {
            systemInstruction: getSystemInstruction(),
            responseMimeType: "application/json",
            responseSchema: getResponseSchema(isFollowUp),
        },
    });

    const jsonText = response.text.trim();
    const result = JSON.parse(jsonText);
    
    return result as AnalysisResult;

  } catch (error) {
    console.error("Error analyzing call recording:", error);
    throw new Error("Failed to get analysis from the AI. Please check the console for more details.");
  }
};
