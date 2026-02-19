// src/services/claudeService.ts
// Service to generate interview questions via backend proxy (avoids CORS issues)

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:3001";

export interface GenerateQuestionsPayload {
  jobTitle: string;
  jobDescription: string;
  numberOfQuestions?: number;
}

export interface QuestionResponse {
  questions: string[];
  error?: string;
}

export async function generateInterviewQuestions(
  payload: GenerateQuestionsPayload
): Promise<QuestionResponse> {
  const numberOfQuestions = payload.numberOfQuestions || 3;

  try {
    const response = await fetch(`${API_URL}/api/claude/generate-questions`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        jobTitle: payload.jobTitle,
        jobDescription: payload.jobDescription,
        numberOfQuestions,
      }),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      console.error("Question generation API error:", errorData);
      throw new Error(errorData.error || `API request failed: ${response.statusText}`);
    }

    const data = await response.json();

    if (Array.isArray(data.questions) && data.questions.length > 0) {
      return { questions: data.questions.slice(0, numberOfQuestions) };
    }

    throw new Error("No questions returned from API");
  } catch (error) {
    console.error("Error generating questions:", error);

    return {
      questions: [
        `What are the key technical challenges you anticipate in the ${payload.jobTitle} role and how would you approach them?`,
        "Describe a complex technical problem you solved recently. What was your approach and what technologies did you use?",
        "How do you ensure code quality, maintainability, and scalability in your projects?",
      ],
      error: error instanceof Error ? error.message : "Unknown error",
    };
  }
}
