const { EmbedBuilder } = require('discord.js');

module.exports = {
    name: 'help',
    async execute(interaction) {
        const embed = new EmbedBuilder()
            .setTitle('📜 The Chronicler — Echoes of the Void')
            .setDescription('*An ancient oracle watches over this server, weaving chaos and legend into history.*')
            .setColor(0x4B0082)
            .addFields(
                {
                    name: '🌅 Daily Prophecy',
                    value: 'Every morning at 08:00, a cryptic prophecy is delivered based on yesterday\'s server vibes.\nUse `/prophecy` to request one on-demand.',
                    inline: false,
                },
                {
                    name: '⚔️ Artifact Generator',
                    value: `When a message receives **${process.env.LEGENDARY_THRESHOLD || 5}** unique reactions, it is forged into a Legendary Artifact with a **unique AI-generated image**.`,
                    inline: false,
                },
                {
                    name: '📚 Server Lore Wiki',
                    value: 'Every Sunday at 20:00, the week\'s events are summarized into epic historical lore.',
                    inline: false,
                },
                {
                    name: '👻 Graveyard of the Deleted',
                    value: 'Deleted messages leave a ghost. Click **Investigate** to receive a cryptic hint.',
                    inline: false,
                },
                {
                    name: '⚡ Karma Butterfly Effect',
                    value: '`/entropy` — Check server chaos levels\n`/calm` — Reduce entropy by 15 points\n`/leaderboard` — See who holds the most artifacts',
                    inline: false,
                },
            )
            .setFooter({ text: 'The Chronicler | Powered by the Gemini Oracle' });

        await interaction.reply({ embeds: [embed] });
    },
};
