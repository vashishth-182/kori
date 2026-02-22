const cron = require('node-cron');
const { getMessagesForDay } = require('../utils/database');
const { generateProphecy } = require('../utils/gemini');
const { EmbedBuilder } = require('discord.js');

/**
 * Schedule the Daily Prophecy. Runs every day at 8:00 AM server time.
 * @param {import('discord.js').Client} client
 */
function scheduleDailyProphecy(client) {
    // Runs at 08:00 every day
    cron.schedule('0 8 * * *', async () => {
        console.log('[Prophecy] Generating daily prophecy...');
        for (const [guildId, guild] of client.guilds.cache) {
            try {
                const startOfYesterday = getStartOfYesterday();
                const messages = getMessagesForDay(guildId, startOfYesterday);

                const prophecyChannelId = process.env.PROPHECY_CHANNEL_ID;
                if (!prophecyChannelId) continue;

                const channel = guild.channels.cache.get(prophecyChannelId);
                if (!channel) continue;

                let prophecyText;
                if (messages.length < 3) {
                    prophecyText = '🌑 *The Chronicler gazes into the void... but finds only silence. The stars hold no prophecy for those who do not speak.*';
                } else {
                    const contents = messages.map(m => m.content).filter(c => c && c.length > 1);
                    prophecyText = await generateProphecy(contents);
                }

                const embed = new EmbedBuilder()
                    .setTitle('📜 The Daily Prophecy')
                    .setDescription(`*${prophecyText}*`)
                    .setColor(0x4B0082)
                    .setFooter({ text: 'The Chronicler — Echoes of the Void' })
                    .setTimestamp();

                await channel.send({ embeds: [embed] });
                console.log(`[Prophecy] Posted prophecy for guild: ${guild.name}`);
            } catch (err) {
                console.error(`[Prophecy] Error for guild ${guildId}:`, err);
            }
        }
    });

    console.log('[Prophecy] Daily Prophecy scheduler started (08:00 daily).');
}

function getStartOfYesterday() {
    const now = new Date();
    now.setDate(now.getDate() - 1);
    now.setHours(0, 0, 0, 0);
    return now.getTime();
}

module.exports = { scheduleDailyProphecy };
