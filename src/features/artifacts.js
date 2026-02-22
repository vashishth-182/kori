const { mintArtifact, isAlreadyMinted } = require('../utils/database');
const { generateArtifactLore, generateArtifactImage } = require('../utils/gemini');
const { EmbedBuilder, AttachmentBuilder } = require('discord.js');

const ITEM_EMOJIS = {
    scroll: '📜', sword: '⚔️', shield: '🛡️', orb: '🔮',
    tome: '📖', rune: '🪨', crown: '👑', cloak: '🧥',
    chalice: '🏆', amulet: '💎',
};

/**
 * Handle a reaction being added. If a message hits the legendary threshold, mint an artifact.
 * @param {import('discord.js').MessageReaction} reaction
 * @param {import('discord.js').User} user
 */
async function handleReactionAdd(reaction, user) {
    if (user.bot) return;
    if (!reaction.message.guild) return;

    // Fetch full reaction/message if partial
    if (reaction.partial) {
        try { await reaction.fetch(); } catch { return; }
    }
    if (reaction.message.partial) {
        try { await reaction.message.fetch(); } catch { return; }
    }

    const message = reaction.message;
    if (message.author.bot) return;

    // Already minted?
    if (isAlreadyMinted(message.id)) return;

    // Count total UNIQUE users who reacted (across all emojis)
    const threshold = parseInt(process.env.LEGENDARY_THRESHOLD || '5', 10);
    const reactorSets = [];
    for (const [, rxn] of message.reactions.cache) {
        const users = await rxn.users.fetch();
        users.forEach(u => { if (!u.bot) reactorSets.push(u.id); });
    }
    const uniqueReactors = new Set(reactorSets);

    if (uniqueReactors.size < threshold) return;

    console.log(`[Artifact] Message ${message.id} hit legendary threshold! Forging artifact...`);

    let lore;
    try {
        lore = await generateArtifactLore(message.content || '[an image or embed]');
    } catch (err) {
        console.error('[Artifact] Failed to generate lore:', err);
        lore = { itemName: 'Shard of Forgotten Words', itemType: 'scroll', flavorText: 'A relic lost to the void.' };
    }

    const emoji = ITEM_EMOJIS[lore.itemType] || '✨';

    mintArtifact({
        guildId: message.guild.id,
        messageId: message.id,
        authorId: message.author.id,
        content: message.content,
        itemName: lore.itemName,
        itemType: lore.itemType,
    });

    const artifactChannelId = process.env.ARTIFACT_CHANNEL_ID;
    if (!artifactChannelId) return;

    const artifactChannel = message.guild.channels.cache.get(artifactChannelId);
    if (!artifactChannel) return;

    const artifactNumber = `#${Date.now().toString().slice(-6)}`;

    // Build the embed first
    const embed = new EmbedBuilder()
        .setTitle(`${emoji} A Legendary Artifact Has Been Forged!`)
        .setColor(0xFFD700)
        .addFields(
            { name: '🏷️ Artifact Name', value: `**${lore.itemName}**`, inline: false },
            { name: '📜 Lore', value: lore.flavorText, inline: false },
            { name: '💬 The Legendary Words', value: `> ${message.content.substring(0, 500) || '*(An image or embed)*'}`, inline: false },
            { name: '⚒️ Forged By', value: `<@${message.author.id}>`, inline: true },
            { name: '🔥 Reaction Power', value: `${uniqueReactors.size} unique beings`, inline: true },
        )
        .setFooter({ text: `The Chronicler — Artifact ${artifactNumber}` })
        .setTimestamp();

    // Try to generate an artifact image
    console.log(`[Artifact] Generating image for "${lore.itemName}"...`);
    try {
        const imageResult = await generateArtifactImage(lore.itemName, lore.itemType, lore.flavorText);

        if (imageResult) {
            const attachment = new AttachmentBuilder(imageResult.buffer, { name: 'artifact.png' });
            embed.setImage('attachment://artifact.png');
            await artifactChannel.send({ embeds: [embed], files: [attachment] });
            console.log(`[Artifact] ✅ Artifact forged with image: "${lore.itemName}"`);
        } else {
            // Fallback: send without image
            await artifactChannel.send({ embeds: [embed] });
            console.log(`[Artifact] ✅ Artifact forged (no image): "${lore.itemName}"`);
        }
    } catch (imgErr) {
        console.error('[Artifact] Image send failed, falling back to text-only:', imgErr.message);
        await artifactChannel.send({ embeds: [embed] });
    }

    await message.reply(`✨ *The Chronicler has deemed this message worthy of legend. An artifact has been forged in <#${artifactChannelId}>.*`);
}

module.exports = { handleReactionAdd };
