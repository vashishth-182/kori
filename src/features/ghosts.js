const { addGhost, getGhost } = require('../utils/database');
const { generateGhostHint } = require('../utils/gemini');
const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');

/**
 * Handle a deleted message — leave a ghost emoji placeholder.
 * @param {import('discord.js').Message} message
 */
async function handleMessageDelete(message) {
    if (!message.guild) return;
    if (message.author?.bot) return;

    // Only log non-empty messages
    const content = message.content || '';
    if (!content || content.length < 2) return;

    console.log(`[Ghost] Message deleted in ${message.guild.name}#${message.channel.name}`);

    let ghostMessage;
    try {
        // Create a ghost placeholder
        const button = new ButtonBuilder()
            .setCustomId(`investigate_ghost_${message.id}`)
            .setLabel('🔍 Investigate')
            .setStyle(ButtonStyle.Secondary);

        const row = new ActionRowBuilder().addComponents(button);

        ghostMessage = await message.channel.send({
            content: `👻 *A message fades into the void... its echo lingers.*`,
            components: [row],
        });
    } catch (err) {
        console.error('[Ghost] Could not send ghost placeholder:', err);
        return;
    }

    // Generate a cryptic hint (precomputed for quick access)
    let hint = '...a whisper too faint to decipher...';
    try {
        hint = await generateGhostHint(content);
    } catch (err) {
        console.error('[Ghost] Could not generate hint:', err);
    }

    addGhost({
        messageId: message.id,
        guildId: message.guild.id,
        channelId: message.channel.id,
        authorId: message.author?.id || 'unknown',
        contentHint: hint,
        ghostMessageId: ghostMessage?.id || null,
    });
}

/**
 * Handle an "Investigate" button press on a ghost.
 * @param {import('discord.js').Interaction} interaction
 */
async function handleInvestigateGhost(interaction) {
    if (!interaction.isButton()) return;
    if (!interaction.customId.startsWith('investigate_ghost_')) return;

    await interaction.deferReply({ ephemeral: true });

    const ghost = getGhost(interaction.message.id);
    if (!ghost) {
        await interaction.editReply({ content: '🕳️ *The ghost has fully dissipated. Nothing remains.*' });
        return;
    }

    const embed = new EmbedBuilder()
        .setTitle('👻 Investigation Report')
        .setDescription(`*You reach into the void and feel... something.*\n\n**The Chronicler whispers:**\n\n||${ghost.content_hint}||`)
        .setColor(0x2C2F33)
        .setFooter({ text: 'The truth is obscured. Not all may be revealed.' })
        .setTimestamp(ghost.deleted_at);

    await interaction.editReply({ embeds: [embed] });
}

module.exports = { handleMessageDelete, handleInvestigateGhost };
