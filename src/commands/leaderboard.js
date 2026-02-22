const { EmbedBuilder } = require('discord.js');
const { getLeaderboard } = require('../utils/database');

const RANK_EMOJIS = ['🥇', '🥈', '🥉', '4️⃣', '5️⃣', '6️⃣', '7️⃣', '8️⃣', '9️⃣', '🔟'];

module.exports = {
    name: 'leaderboard',
    async execute(interaction) {
        await interaction.deferReply();

        const rows = getLeaderboard(interaction.guild.id);

        if (!rows || rows.length === 0) {
            await interaction.editReply({
                content: '🏜️ *The hall of legends is empty. No artifacts have been forged yet. React to messages to mint the first!*',
            });
            return;
        }

        const lines = rows.map((row, i) => {
            const emoji = RANK_EMOJIS[i] || `**${i + 1}.**`;
            return `${emoji} <@${row.author_id}> — **${row.count}** artifact${row.count === 1 ? '' : 's'}`;
        });

        const embed = new EmbedBuilder()
            .setTitle('🏅 The Hall of Legends — Artifact Leaderboard')
            .setDescription(
                `*These souls have been immortalized by The Chronicler. Their words echo through eternity.*\n\n` +
                lines.join('\n')
            )
            .setColor(0xFFD700)
            .setFooter({ text: `The Chronicler | ${rows.length} legend${rows.length === 1 ? '' : 's'} recorded` })
            .setTimestamp();

        await interaction.editReply({ embeds: [embed] });
    },
};
