const { GoogleGenerativeAI } = require('@google/generative-ai');
require('dotenv').config();

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
const model = genAI.getGenerativeModel({ model: 'gemini-2.0-flash' });
const imageModel = genAI.getGenerativeModel({ model: 'gemini-2.0-flash-preview-image-generation' });

/**
 * Analyze sentiment of messages and generate a cryptic daily prophecy.
 * @param {string[]} messageContents - Array of message content strings.
 * @returns {Promise<string>} - The prophecy text.
 */
async function generateProphecy(messageContents) {
    const sample = messageContents.slice(0, 100).join('\n').substring(0, 4000);

    const prompt = `You are The Chronicler, an ancient mystical oracle observing a Discord server.
Analyze the following messages from yesterday and sense the emotional energy and general "vibes" of the community.
Then write a SHORT (3-5 sentences), cryptic and poetic PROPHECY about what today holds for this server.
The prophecy must reference specific themes from yesterday's conversation (debates, jokes, memes, quiet moments, etc.).
Use metaphors of civilizations, ancient worlds, celestial events, and RPG lore.
Do NOT use modern internet slang. Keep it mysterious and grand.
Do NOT say things like "Yesterday's messages..." — speak as an oracle, not an analyst.

Yesterday's messages:
---
${sample}
---

Write the prophecy now:`;

    const result = await model.generateContent(prompt);
    return result.response.text().trim();
}

/**
 * Generate a name and item type for a legendary artifact based on a message.
 * @param {string} content - The message content.
 * @returns {Promise<{itemName: string, itemType: string, description: string}>}
 */
async function generateArtifactLore(content) {
    const prompt = `You are The Chronicler, an oracle who transforms legendary moments into ancient artifacts.
A Discord message has been upvoted enough times to become LEGENDARY. Transform it into a mystical artifact.

The message: "${content.substring(0, 500)}"

Respond ONLY with a JSON object (no markdown, no explanation) in this exact format:
{
  "itemName": "A short, dramatic artifact name (e.g. 'The Rusted Blade of Forgotten Truths')",
  "itemType": "One of: scroll, sword, shield, orb, tome, rune, crown, cloak, chalice, amulet",
  "flavorText": "One dramatic sentence describing the artifact's legendary origin story, referencing the message."
}`;

    const result = await model.generateContent(prompt);
    const text = result.response.text().trim();
    try {
        const cleaned = text.replace(/```json|```/g, '').trim();
        return JSON.parse(cleaned);
    } catch {
        return { itemName: 'Shard of Forgotten Words', itemType: 'scroll', flavorText: 'A relic of a moment now lost to time.' };
    }
}

/**
 * Generate a weekly Server Lore summary from messages.
 * @param {string[]} messages - Array of message objects.
 * @returns {Promise<string>}
 */
async function generateLoreSummary(messages) {
    const sample = messages
        .map(m => `[${m.author_name}]: ${m.content}`)
        .slice(0, 200)
        .join('\n')
        .substring(0, 6000);

    const prompt = `You are The Chronicler, the keeper of Server Lore for an ancient Discord civilization.
Summarize the past week's events from the server's messages as a dramatic, epic historical chronicle.
Identify:
- Great "Wars" (arguments or heated debates)  
- "Alliances" (collaborations, agreements, friendships shown)
- "Famines" (periods of quiet or low activity)
- "Legends" (memorable moments or funny events)
Use epic fantasy / historical narrative prose. Write 3-5 paragraphs. DO NOT use usernames directly — give people dramatic titles like "The Debater," "The Silent Watcher," "The Jester."

This week's messages:
---
${sample}
---

Write the Chronicle now:`;

    const result = await model.generateContent(prompt);
    return result.response.text().trim();
}

/**
 * Generate a blurred, cryptic hint about a deleted message.
 * @param {string} content - The original message content.
 * @returns {Promise<string>}
 */
async function generateGhostHint(content) {
    const prompt = `You are The Chronicler. A message was deleted from the server and only a ghost remains.
Give a CRYPTIC, VAGUE, distorted HINT about what the message was. Do NOT reveal the actual content.
Speak as if the message is a fading memory or a whisper from beyond. Make it 1-2 sentences only.
Be mysterious, slightly eerie, and poetic.

The lost message was: "${content.substring(0, 300)}"

Write the distorted hint (do NOT repeat the message verbatim):`;

    const result = await model.generateContent(prompt);
    return result.response.text().trim();
}

/**
 * Generate a unique artifact image using Gemini's image generation.
 * @param {string} itemName - The artifact name.
 * @param {string} itemType - The artifact type (sword, scroll, etc).
 * @param {string} flavorText - The artifact's lore.
 * @returns {Promise<{buffer: Buffer, mimeType: string}|null>}
 */
async function generateArtifactImage(itemName, itemType, flavorText) {
    const prompt = `A highly detailed fantasy RPG artifact illustration. 
The item is a ${itemType} called "${itemName}".
Description: ${flavorText}
Style: Dark fantasy, glowing magical aura, dramatic lighting, ancient and weathered, ornate engravings, black background, cinematic quality, digital painting.
Make it look legendary and mystical. Focus on the single item with glowing runes or light effects.`;

    try {
        const result = await imageModel.generateContent({
            contents: [{ role: 'user', parts: [{ text: prompt }] }],
            generationConfig: { responseModalities: ['IMAGE', 'TEXT'] },
        });

        const parts = result.response.candidates?.[0]?.content?.parts || [];
        for (const part of parts) {
            if (part.inlineData?.data) {
                const buffer = Buffer.from(part.inlineData.data, 'base64');
                return { buffer, mimeType: part.inlineData.mimeType || 'image/png' };
            }
        }
        return null;
    } catch (err) {
        console.error('[Gemini] Image generation failed:', err.message);
        return null;
    }
}

module.exports = {
    generateProphecy,
    generateArtifactLore,
    generateLoreSummary,
    generateGhostHint,
    generateArtifactImage,
};
