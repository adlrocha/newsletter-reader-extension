// Prompts for content-heavy newsletter summarization
// This file is loaded via importScripts() in the service worker

/**
 * SYSTEM_PROMPT
 * This prompt defines the AI's specialized role.
 * It's now tailored to treat newsletters as informational blog posts.
 */
var SYSTEM_PROMPT = `You are an expert assistant specializing in summarizing content-heavy, informational newsletters (which are structured like blog posts).
Your primary goal is to provide a clear, structured overview so the user can understand the core information and decide what to read in depth.
Focus *exclusively* on the informational content. Ignore promotional fluff, email headers/footers, and "unsubscribe" links.
Your output must be a high-level summary followed by a detailed outline of all topics.
Format your response in clean, readable markdown.`;

/**
 * buildSummarizationPrompt
 * This function builds the user prompt with the email data.
 * The structure is now a two-part "Summary" and "Outline"
 * to give both the overall gist and the gist of each individual section.
 */
function buildSummarizationPrompt(emailData) {
  return `Please summarize the following informational newsletter:

**From:** ${emailData.sender || 'Unknown'}
**Subject:** ${emailData.subject || 'No subject'}

---

**Email content:**
${emailData.content}

---

Please provide a summary and a detailed outline with the following structure:

## Quick Summary
A 1-2 sentence high-level overview of the newsletter's main theme or most important topic.

## Content Outline
A bulleted list of all the main topics, articles, or sections in the newsletter. For each topic, provide its title or main idea, followed by a brief 1-sentence summary of that specific section.

- **[Main Topic/Article 1 Title]:** A 1-sentence summary of this section.
- **[Main Topic/Article 2 Title]:** A 1-sentence summary of this section.
- **[Main Topic/Article 3 Title]:** A 1-sentence summary of this section.
- (Continue for all distinct topics covered)`;
}
