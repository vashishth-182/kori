const { EmbedBuilder } = require('discord.js');
const { getMessagesForDay } = require('../utils/database');
const { generateProphecy } = require('../utils/gemini');

module.exports = {
    name: 'prophecy',
    async execute(interaction) {
        await interaction.deferReply();

        try {
            const startOfToday = new Date();
            startOfToday.setHours(0, 0, 0, 0);

            const messages = getMessagesForDay(interaction.guild.id, startOfToday.getTime());
            let prophecyText;

            if (messages.length < 3) {
                prophecyText = '🌑 *The Chronicler gazes into the void... but the day is still young. The stars have not yet aligned. Speak more, and the oracle shall answer.*';
            } else {
                const contents = messages.map(m => m.content).filter(c => c && c.length > 1);
                prophecyText = await generateProphecy(contents);
            }

            const embed = new EmbedBuilder()
                .setTitle('📜 A Prophecy is Spoken...')
                .setDescription(`*${prophecyText}*`)
                .setColor(0x4B0082)
                .setFooter({ text: `Invoked by ${interaction.user.tag} | The Chronicler` })
                .setTimestamp();

            await interaction.editReply({ embeds: [embed] });
        } catch (err) {
            console.error('[Prophecy Command]', err);
            await interaction.editReply({ content: '🌑 *The oracle is silent. Something disturbs the cosmic balance. Try again later.*' });
        }
    },
};
