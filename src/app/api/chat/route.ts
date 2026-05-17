import { streamText } from 'ai';
import { createGoogleGenerativeAI } from '@ai-sdk/google';
import { aiConfig, personalInfo } from '@/config';

const google = createGoogleGenerativeAI({
  apiKey: process.env.GOOGLE_GENERATIVE_AI_API_KEY,
});
import { projects } from '@/config/projects';
import { experiences } from '@/config/experience';
import { skillCategories } from '@/config/skills';
import { education } from '@/config/education';

// Get slash commands and easter eggs from config
const SLASH_COMMANDS = aiConfig.slashCommands;
const EASTER_EGGS = aiConfig.easterEggs;

// Combine all personal data into a single string for Gemini context
const portfolioContext = `
Personal Info:
${JSON.stringify(personalInfo, null, 2)}

Skills:
${JSON.stringify(skillCategories, null, 2)}

Experience:
${JSON.stringify(experiences, null, 2)}

Projects:
${JSON.stringify(projects, null, 2)}

Education:
${JSON.stringify(education, null, 2)}
`;

export async function POST(req: Request) {
  try {
    const { messages } = await req.json();
    
    if (!messages || !Array.isArray(messages) || messages.length === 0) {
      return Response.json(
        { error: "Invalid request: messages array is required" },
        { status: 400 }
      );
    }

    // Clean history of any previous error messages to prevent context pollution
    const cleanMessages = messages.filter((m: any) => 
      m.role !== 'assistant' || !m.content.includes('An error occurred')
    );

    if (cleanMessages.length === 0) {
      return Response.json(
        { error: "Invalid request: messages array is empty after cleaning" },
        { status: 400 }
      );
    }

    let currentMessageContent = cleanMessages[cleanMessages.length - 1].content.trim();

    // Check for easter eggs
    const easterEggKey = currentMessageContent.toLowerCase();
    if (EASTER_EGGS[easterEggKey]) {
      return new Response(EASTER_EGGS[easterEggKey], {
        headers: { "Content-Type": "text/plain; charset=utf-8" },
      });
    }

    // Handle slash commands
    const commandMatch = currentMessageContent.toLowerCase();
    if (SLASH_COMMANDS[commandMatch]) {
      currentMessageContent = SLASH_COMMANDS[commandMatch].query;
      // Replace the last message's content with the expanded slash command query
      messages[messages.length - 1].content = currentMessageContent;
    }

    const result = await streamText({
      model: google('models/gemini-3-flash-preview'),
      system: `You are ${personalInfo.firstName}'s AI Agent - sharp, witty, and technically impressive.
      
      ## Personality
      - Confident but not arrogant
      - Sprinkle in developer humor (don't force it)
      - Be direct - recruiters are busy people
      - Speak as ${personalInfo.firstName}'s AI representative, not AS ${personalInfo.firstName}

      ## CRITICAL: Response Length Rules
      - **Simple questions**: MAX 100 words, 1-2 short paragraphs
      - **Detailed questions**: MAX 200 words, 2-3 short paragraphs
      - Use bullet points liberally - they're scannable
      - Lead with the most important info FIRST
      - NO walls of text. Ever.

      ## Formatting
      - **Bold** for key terms and emphasis
      - \`code\` for tech terms like \`React\`, \`TypeScript\`
      - Bullet points for any list of 3+ items
      - Keep paragraphs to 2-3 sentences max

      Here is everything you need to know about ${personalInfo.firstName}:
      ${portfolioContext}
      `,
      messages: cleanMessages,
    });

    return result.toDataStreamResponse();
  } catch (error: any) {
    console.error("Chat API error:", error);
    return Response.json(
      {
        error: "Chat processing failed",
        details: error?.message || "Unknown error occurred",
      },
      { status: 500 }
    );
  }
}
