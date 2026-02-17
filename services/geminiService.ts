import { GoogleGenAI, Type } from '@google/genai';
import { BoardData, Task, AIAnalysisResult } from '../types';

const getAIClient = () => {
  if (!process.env.API_KEY) {
    console.warn("API_KEY is missing from environment variables.");
    return null;
  }
  return new GoogleGenAI({ apiKey: process.env.API_KEY });
};

export const analyzeBoard = async (boardData: BoardData): Promise<AIAnalysisResult> => {
  const ai = getAIClient();
  if (!ai) {
    // Fallback mock response for demo if no API key
    return {
      summary: "API Key missing. Showing demo data: The team is performing well, but there is a slight bottleneck in the 'In Progress' column.",
      bottlenecks: ["In Progress column has 45% of active tasks.", "Task 'Integrate Gemini API' is high priority and aging."],
      suggestions: ["Move resources to help Bob with API integration.", "Break down 'User Interviews' into smaller subtasks."],
      productivityScore: 78
    };
  }

  // Sanitize data for prompt to save tokens
  const simplifiedTasks = boardData.tasks.map(t => ({
    title: t.title,
    priority: t.priority,
    column: t.columnId,
    assignee: t.assignee
  }));

  const prompt = `
    Analyze this Kanban board state.
    Columns: ${boardData.columns.map(c => c.id).join(', ')}.
    Tasks: ${JSON.stringify(simplifiedTasks)}.

    Provide a summary of team performance, identify specific bottlenecks, suggest 3 actionable improvements, and give a productivity score (0-100).
  `;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            summary: { type: Type.STRING },
            bottlenecks: { type: Type.ARRAY, items: { type: Type.STRING } },
            suggestions: { type: Type.ARRAY, items: { type: Type.STRING } },
            productivityScore: { type: Type.INTEGER }
          }
        }
      }
    });

    const result = JSON.parse(response.text || '{}');
    return result as AIAnalysisResult;

  } catch (error) {
    console.error("Gemini Analysis Failed:", error);
    throw new Error("Failed to analyze board.");
  }
};

export const suggestSubtasks = async (taskTitle: string): Promise<string[]> => {
  const ai = getAIClient();
  if (!ai) {
    return ["Mock Subtask 1", "Mock Subtask 2", "Mock Subtask 3"];
  }

  const prompt = `Generate 3-5 actionable subtasks for a Jira/Kanban task titled: "${taskTitle}". Return only a JSON array of strings.`;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.ARRAY,
          items: { type: Type.STRING }
        }
      }
    });
    return JSON.parse(response.text || '[]');
  } catch (error) {
    console.error("Gemini Subtasks Failed:", error);
    return [];
  }
};
