// src/services/claudeService.ts
// Service to generate interview questions using Claude API

const CLAUDE_API_KEY = import.meta.env.VITE_CLAUDE_API_KEY || "";
const CLAUDE_API_URL = "https://api.anthropic.com/v1/messages";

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
  if (!CLAUDE_API_KEY) {
    console.warn("Claude API key not found. Using fallback technical questions.");
    return {
      questions: [
        `What are the key technical challenges you anticipate in the ${payload.jobTitle} role and how would you approach them?`,
        "Describe a complex technical problem you solved recently. What was your approach and what technologies did you use?",
        "How do you ensure code quality, maintainability, and scalability in your projects?",
      ],
    };
  }

  const numberOfQuestions = payload.numberOfQuestions || 3;

  const prompt = `You are an expert technical interviewer conducting a technical screening interview. Based on the following job posting, generate exactly ${numberOfQuestions} highly technical, in-depth interview questions that will rigorously assess the candidate's technical expertise and hands-on experience for this specific role.

Job Title: ${payload.jobTitle}

Job Description:
${payload.jobDescription}

Critical Requirements:
1. Generate exactly ${numberOfQuestions} questions - ALL QUESTIONS MUST BE TECHNICAL
2. Focus EXCLUSIVELY on technical skills, tools, technologies, and frameworks mentioned in the job description
3. Ask about specific technical implementations, architecture decisions, and problem-solving approaches
4. Include questions about:
   - Specific programming languages, frameworks, or technologies mentioned
   - System design and architecture patterns
   - Performance optimization and scalability
   - Best practices and coding standards
   - Debugging and troubleshooting scenarios
   - Technical trade-offs and decision-making
5. Questions should require detailed technical explanations, not just yes/no answers
6. Avoid generic behavioral questions - focus on technical depth
7. Make questions challenging enough to assess senior-level expertise if the role requires it
8. Each question should test practical, hands-on knowledge, not just theory

Examples of what to ask:
- "How would you architect a [specific system mentioned]?"
- "Explain your approach to optimizing [specific technology/process]?"
- "Describe how you would implement [specific feature] using [technology stack]?"
- "What are the trade-offs between [technology A] and [technology B] for this use case?"

DO NOT ask generic questions like "tell me about yourself" or "where do you see yourself in 5 years"

Return ONLY a valid JSON array of strings - no additional text, markdown, or formatting:
["Question 1?", "Question 2?", "Question 3?", ...]`;

  try {
    const response = await fetch(CLAUDE_API_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": CLAUDE_API_KEY,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model: "claude-3-5-sonnet-20241022",
        max_tokens: 1024,
        messages: [
          {
            role: "user",
            content: prompt,
          },
        ],
      }),
    });

    if (!response.ok) {
      const errorData = await response.json();
      console.error("Claude API error:", errorData);
      throw new Error(`Claude API request failed: ${response.statusText}`);
    }

    const data = await response.json();
    const content = data.content[0].text;

    // Parse the JSON response
    let questions: string[];
    try {
      // Try to extract JSON array from the response
      const jsonMatch = content.match(/\[[\s\S]*\]/);
      if (jsonMatch) {
        questions = JSON.parse(jsonMatch[0]);
      } else {
        // Fallback: split by newlines and filter
        questions = content
          .split("\n")
          .filter((line: string) => line.trim().length > 0 && line.includes("?"))
          .map((line: string) => line.replace(/^[-*\d.)\s]+/, "").trim())
          .slice(0, numberOfQuestions);
      }
    } catch (parseError) {
      console.error("Error parsing Claude response:", parseError);
      throw new Error("Failed to parse questions from Claude response");
    }

    // Ensure we have exactly the right number of questions
    if (questions.length < numberOfQuestions) {
      // Add technical fallback questions if we didn't get enough
      const technicalFallbacks = [
        `What technical approaches would you use to solve the key challenges in this ${payload.jobTitle} role?`,
        "Describe your experience with the core technologies mentioned in the job description.",
        "How do you approach system design and architecture decisions?",
      ];
      questions = [...questions, ...technicalFallbacks].slice(0, numberOfQuestions);
    }

    return { questions: questions.slice(0, numberOfQuestions) };
  } catch (error) {
    console.error("Error generating questions with Claude:", error);
    
    // Return fallback questions on error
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
