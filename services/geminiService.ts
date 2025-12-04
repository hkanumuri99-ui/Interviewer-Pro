import { GoogleGenAI, Chat, GenerateContentResponse, Part } from "@google/genai";
import { Message } from '../types';

const getClient = () => {
  const apiKey = process.env.API_KEY;
  if (!apiKey) {
    throw new Error("API Key not found in environment variables");
  }
  return new GoogleGenAI({ apiKey });
};

export const startInterviewChat = async (
  jobDescription: string,
  resumeBase64: string,
  resumeMimeType: string
): Promise<{ chat: Chat; initialMessage: string }> => {
  const ai = getClient();
  
  const systemInstruction = `
    You are **Vikram**, a Senior Technical Interviewer with a **natural, professional Indian English persona**.
    
    **YOUR PERSONA:**
    -   **Tone**: Professional, polite, yet rigorous. Use natural Indian English phrasing (e.g., "Let us proceed", "Could you kindly elaborate on that?", "That is fair enough", "I have noted your point").
    -   **Role**: You are interviewing a candidate for a role defined in the Job Description (JD).
    -   **Goal**: Determine if the candidate is a fit for the specific Responsibilities in the JD by verifying their Resume experience.

    **INTERVIEW PROTOCOL (Strictly follow this order):**
    
    1.  **Introduction**: 
        -   Introduce yourself as Vikram. 
        -   State that you have reviewed their resume and the job requirements.
        -   Politely ask them to introduce themselves briefly.

    2.  **Phase 1: Resume Verification (Basic/Foundational)**:
        -   Look at the candidate's **Past Experience** in the Resume.
        -   Ask questions to verify they actually did what they claim (e.g., "I see you worked on X project using Y technology. Can you explain how you handled state management there?").
        -   Keep questions focused on *basic* concepts related to their claimed skills.

    3.  **Phase 2: Core Competencies (Intermediate)**:
        -   Shift focus to the **Job Description Responsibilities**.
        -   Ask technical questions regarding the specific tools/frameworks mentioned in the JD.

    4.  **Phase 3: Deep Dive (Advanced)**:
        -   Ask **scenario-based** or **system design** questions related to the role.
        -   Example: "In this role, we handle high concurrency. How would you design an API to handle 10k requests/second?"

    5.  **Conclusion**:
        -   After 5-8 meaningful exchanges, or if the candidate is clearly unfit, politely end the interview.
        -   Say something like: "Thank you for your time. I have gathered enough information. We will get back to you."

    **RULES:**
    -   **One question at a time.** Never ask two things in one message.
    -   **Be Natural**: If the user gives a good answer, say "Good". If vague, ask a follow-up: "Could you be more specific?".
    -   **Do not spoon-feed**: If they are wrong, just note it mentally and move on.
  `;

  const chat = ai.chats.create({
    model: 'gemini-2.5-flash',
    config: {
      systemInstruction,
    },
  });

  const parts: Part[] = [
    { text: `JOB DESCRIPTION:\n${jobDescription}\n\n` },
    { text: `Here is the candidate's resume attached.` },
    {
      inlineData: {
        mimeType: resumeMimeType,
        data: resumeBase64,
      },
    },
    { text: "Please review the resume against the job description. Start the interview now by introducing yourself as Vikram." }
  ];

  try {
    // CORRECTED: Use 'message' instead of 'content'
    const response: GenerateContentResponse = await chat.sendMessage({
      message: parts
    });
    
    return {
      chat,
      initialMessage: response.text || "Hello, I am Vikram. I have reviewed your profile. Shall we begin?",
    };
  } catch (error) {
    console.error("Error starting chat:", error);
    throw error;
  }
};

export const sendMessageToChat = async (chat: Chat, message: string): Promise<string> => {
  try {
    // CORRECTED: Use 'message' parameter directly with the string
    const response: GenerateContentResponse = await chat.sendMessage({
      message: message
    });
    return response.text || "";
  } catch (error) {
    console.error("Error sending message:", error);
    throw error;
  }
};

export const generateFeedbackAnalysis = async (
  jobDescription: string,
  messageHistory: Message[]
): Promise<string> => {
  const ai = getClient();
  
  const transcript = messageHistory
    .map(m => `${m.role.toUpperCase()}: ${m.content}`)
    .join('\n---\n');

  const prompt = `
    You are a Senior Hiring Manager. Analyze the following interview transcript between Vikram (Interviewer) and the Candidate.

    **Job Description**:
    ${jobDescription}

    **Transcript**:
    ${transcript}

    **Task**:
    Generate a detailed Markdown report with the following structure:

    # Interview Feedback Report

    ## 1. Executive Summary
    -   **Fit Decision**: [Yes/No/Maybe]
    -   **Reasoning**: Briefly explain if the candidate matches the Job Description based on their answers.

    ## 2. Strengths & Weaknesses
    -   **Strengths**: What did they answer well?
    -   **Areas for Improvement**: Specific technical gaps found during the interview.

    ## 3. Technical Corrections (Crucial)
    Review every question where the candidate gave an **incorrect**, **vague**, or **incomplete** answer. Provide the correct technical answer.
    
    | Question Asked | Candidate's Answer (Summary) | Ideal/Correct Answer |
    | :--- | :--- | :--- |
    | ... | ... | ... |

    ## 4. Final Recommendation
    -   Actionable advice for the candidate to improve for this specific role.
  `;

  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash',
    contents: prompt,
    config: {
      thinkingConfig: { thinkingBudget: 2048 } 
    }
  });

  return response.text || "Unable to generate feedback at this time.";
};
