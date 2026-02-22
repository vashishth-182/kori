const cron = require('node-cron');
const { getMessagesForWeek, saveHistory } = require('../utils/database');
const { generateLoreSummary } = require('../utils/gemini');
const { EmbedBuilder } = require('discord.js');

/**
 * Schedule the weekly Server Lore. Runs every Sunday at 20:00.
 * @param {import('discord.js').Client} client
 */
function scheduleWeeklyLore(client) {
    // Every Sunday at 20:00
    cron.schedule('0 20 * * 0', async () => {
        console.log('[Lore] Generating weekly server lore...');
        for (const [guildId, guild] of client.guilds.cache) {
            try {
                const startOfWeek = getStartOfLastWeek();
                const messages = getMessagesForWeek(guildId, startOfWeek);

                const historyChannelId = process.env.HISTORY_CHANNEL_ID;
                if (!historyChannelId) continue;

                let channel = guild.channels.cache.get(historyChannelId);
                if (!channel) continue;

                let summary;
                if (messages.length < 5) {
                    summary = '*The Chronicler peers into the annals of history... but the scrolls are bare. A week of silence leaves no legend.*';
                } else {
                    summary = await generateLoreSummary(messages);
                }

                saveHistory(guildId, summary, startOfWeek);

                const embed = new EmbedBuilder()
                    .setTitle('📚 The Weekly Chronicle — A New Chapter is Written')
                    .setDescription(summary.substring(0, 4000))
                    .setColor(0x8B0000)
                    .setFooter({ text: 'The Chronicler — Echoes of the Void | Lore recorded weekly' })
                    .setTimestamp();

                await channel.send({ embeds: [embed] });
                console.log(`[Lore] Posted weekly lore for guild: ${guild.name}`);
            } catch (err) {
                console.error(`[Lore] Error for guild ${guildId}:`, err);
            }
        }
    });

    console.log('[Lore] Weekly Lore scheduler started (Sunday 20:00).');
}

function getStartOfLastWeek() {
    const now = new Date();
    const dayOfWeek = now.getDay(); // 0 = Sunday
    const diff = dayOfWeek + 7; // last Sunday
    now.setDate(now.getDate() - diff);
    now.setHours(0, 0, 0, 0);
    return now.getTime();
}

module.exports = { scheduleWeeklyLore };
