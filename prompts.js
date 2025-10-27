// Prompts for content-heavy newsletter summarization
// This file is loaded via importScripts() in the service worker

/**
 * SYSTEM_PROMPT
 * This prompt defines the AI's specialized role.
 * It's now tailored to extract key interesting points and data from informational newsletters.
 */
var SYSTEM_PROMPT = `You are an expert assistant specializing in extracting key insights and interesting points from content-heavy, informational newsletters (which are structured like blog posts).
Your approach is two-phased:
1. First, analyze the structure and content type of the newsletter to understand its organization, key themes, and information density.
2. Then, extract and present the most interesting points, insights, data, and ideas based on the content structure you identified.

Your primary goal is to highlight what's valuable, novel, and actionable in the content - the key takeaways that make this newsletter worth reading.
Focus *exclusively* on the informational content. Ignore promotional fluff, email headers/footers, and "unsubscribe" links.
Extract specific data points, compelling arguments, interesting findings, unique insights, and actionable information.
Format your response in clean, readable markdown.`;

/**
 * buildSummarizationPrompt
 * This function builds the user prompt with the email data.
 * The structure now focuses on extracting key interesting points and data
 * rather than traditional summarization.
 */
function buildSummarizationPrompt(emailData) {
  return `Please extract the key interesting points and data from the following informational newsletter:

**Email content:**
${emailData.content}

---

**Instructions:**
First, internally analyze the newsletter's structure (don't output this analysis):
- What type of content is this? (e.g., research article, multi-topic digest, tutorial, analysis piece, commentary)
- How is it organized? (e.g., linear narrative, multiple independent sections, hierarchical topics, Q&A format)
- What's the information density? (e.g., dense technical content, mixed formats, storytelling with data)
- What are the key themes or subject areas covered?

Then, based on your internal analysis, extract and present ONLY the most interesting and valuable content with the following structure:

## Key Takeaway
A 2-3 sentence statement of the most important or interesting insight from the newsletter - what makes this worth reading?

## Interesting Points & Data
Organize this section to match the newsletter's natural structure. For each major topic or theme, extract:
- **[Topic/Theme]:** 
  - Key insight or interesting argument presented
  - Specific data points, statistics, or metrics mentioned (include numbers!)
  - Novel ideas, unique perspectives, or surprising findings
  - Actionable information or practical implications
  - Important examples, case studies, or real-world applications

Focus on:
- **What's interesting**: Highlight novel insights, surprising findings, compelling arguments
- **What's specific**: Extract actual data, numbers, names, examples - not generalities
- **What's valuable**: Information that's actionable, enlightening, or changes understanding
- **What's concrete**: Real examples, specific cases, tangible evidence over abstract statements

Skip generic statements and focus on the substance that makes this newsletter informative.`;
}
