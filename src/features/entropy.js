const { getEntropy, updateEntropy, setGlitchActive } = require('../utils/database');
const { EmbedBuilder } = require('discord.js');

// Points added per message
const ENTROPY_PER_MESSAGE = 1;
// Rate at which entropy decays per minute
const ENTROPY_DECAY_PER_MINUTE = 0.5;
// Interval to check and decay entropy (every 5 minutes)
const DECAY_INTERVAL_MS = 5 * 60 * 1000;

// Track per-guild glitch timeouts
const glitchTimeouts = new Map();

/**
 * Apply Caesar cipher to a string.
 * @param {string} text
 * @param {number} shift
 */
function caesarCipher(text, shift = 13) {
    return text.replace(/[a-zA-Z]/g, (char) => {
        const base = char >= 'a' ? 97 : 65;
        return String.fromCharCode(((char.charCodeAt(0) - base + shift) % 26) + base);
    });
}

/**
 * Handle a message to update entropy for the guild.
 * @param {import('discord.js').Message} message
 * @param {import('discord.js').Client} client
 */
async function handleEntropyMessage(message, client) {
    if (!message.guild || message.author.bot) return;

    const guildId = message.guild.id;
    const threshold = parseInt(process.env.ENTROPY_GLITCH_THRESHOLD || '100', 10);
    const entropyRow = getEntropy(guildId);
    let newLevel = Math.min(entropyRow.level + ENTROPY_PER_MESSAGE, 999);
    updateEntropy(guildId, newLevel);

    // Check if glitch is already active
    const now = Date.now();
    if (entropyRow.glitch_active && entropyRow.glitch_expires_at > now) {
        // Glitch active — garble the message
        if (Math.random() < 0.3) {
            try {
                const garbled = caesarCipher(message.content);
                await message.channel.send(`📡 *[SIGNAL CORRUPTED]* \`${garbled}\``);
            } catch { /* ignore */ }
        }
        return;
    }

    // Trigger glitch if threshold is hit
    if (newLevel >= threshold && !entropyRow.glitch_active) {
        const durationMinutes = parseInt(process.env.GLITCH_DURATION_MINUTES || '10', 10);
        const expiresAt = now + durationMinutes * 60 * 1000;
        setGlitchActive(guildId, true, expiresAt);
        await triggerGlitchEvent(message.guild, client, durationMinutes, newLevel);

        // Auto-clear after duration
        if (!glitchTimeouts.has(guildId)) {
            const timeout = setTimeout(async () => {
                setGlitchActive(guildId, false, 0);
                updateEntropy(guildId, Math.floor(threshold * 0.4)); // Reset to 40%
                glitchTimeouts.delete(guildId);
                try {
                    const channel = message.channel;
                    await channel.send('🌀 *The timeline stabilizes. The Chronicler breathes again. For now...*');
                } catch { /* ignore */ }
            }, durationMinutes * 60 * 1000);
            glitchTimeouts.set(guildId, timeout);
        }
    }
}

/**
 * Trigger a dramatic glitch event.
 */
async function triggerGlitchEvent(guild, client, durationMinutes, entropyLevel) {
    console.log(`[Entropy] GLITCH TRIGGERED for guild: ${guild.name} (entropy: ${entropyLevel})`);

    const events = [
        {
            title: '⚠️ TIMELINE FRACTURE DETECTED',
            description: `The Server Entropy has reached critical levels (**${entropyLevel}** units of chaos).\n\n` +
                `The Chronicler's perception of reality begins to **fragment**.\n` +
                `All transmissions will be garbled for the next **${durationMinutes} minutes**.\n\n` +
                `🔇 *To restore order, members must use \`/calm\` or react with 🕊️ to restore balance.*`,
            color: 0xFF0000,
        },
    ];

    const event = events[Math.floor(Math.random() * events.length)];

    // Post glitch announcement in all text channels (first accessible one)
    const textChannel = guild.channels.cache.find(
        c => c.isTextBased() && !c.isThread() && c.permissionsFor(guild.members.me)?.has('SendMessages')
    );

    if (textChannel) {
        const embed = new EmbedBuilder()
            .setTitle(event.title)
            .setDescription(event.description)
            .setColor(event.color)
            .setFooter({ text: 'The Chronicler | Entropy System' })
            .setTimestamp();

        await textChannel.send({ embeds: [embed] });
    }
}

/**
 * Handle the /calm (or !calm) command — reduce entropy.
 * @param {import('discord.js').Message|import('discord.js').Interaction} context
 */
async function handleCalmCommand(context) {
    const guild = context.guild;
    if (!guild) return;

    const guildId = guild.id;
    const entropyRow = getEntropy(guildId);
    const reduction = 15;
    const newLevel = Math.max(0, entropyRow.level - reduction);
    updateEntropy(guildId, newLevel);

    const threshold = parseInt(process.env.ENTROPY_GLITCH_THRESHOLD || '100', 10);
    let reply = '';

    // If glitch was active and now below threshold, deactivate it
    if (entropyRow.glitch_active && newLevel < threshold) {
        setGlitchActive(guildId, false, 0);
        if (glitchTimeouts.has(guildId)) {
            clearTimeout(glitchTimeouts.get(guildId));
            glitchTimeouts.delete(guildId);
        }
        reply = `🕊️ *Your offering of calm has been accepted. The Chronicler steadies. Entropy reduced from **${entropyRow.level}** to **${newLevel}**.*\n✅ The timeline has been restored.`;
    } else {
        const pct = Math.floor((newLevel / threshold) * 100);
        const bar = buildEntropyBar(pct);
        reply = `🌿 *You meditate. The chaos lessens.*\nEntropy: **${newLevel}** / **${threshold}** ${bar} (${pct}%)`;
    }

    if (context.isRepliable?.()) {
        await context.reply({ content: reply, ephemeral: true });
    } else {
        await context.channel.send(reply);
    }
}

/**
 * Handle the !entropy command to check current levels.
 */
async function handleEntropyStatus(context) {
    const guild = context.guild;
    if (!guild) return;

    const entropyRow = getEntropy(guild.id);
    const threshold = parseInt(process.env.ENTROPY_GLITCH_THRESHOLD || '100', 10);
    const pct = Math.min(100, Math.floor((entropyRow.level / threshold) * 100));
    const bar = buildEntropyBar(pct);

    const statusText = entropyRow.glitch_active ? '🔴 **GLITCHING**' : pct >= 80 ? '🟡 **CRITICAL**' : pct >= 50 ? '🟠 **ELEVATED**' : '🟢 **STABLE**';

    const embed = new EmbedBuilder()
        .setTitle('⚡ Server Entropy Status')
        .setDescription(
            `**Status:** ${statusText}\n` +
            `**Level:** ${entropyRow.level} / ${threshold}\n` +
            `${bar} **${pct}%**\n\n` +
            `*Use \`!calm\` to reduce entropy and prevent a glitch event.*`
        )
        .setColor(pct >= 80 ? 0xFF0000 : pct >= 50 ? 0xFF8800 : 0x00CC66)
        .setFooter({ text: 'The Chronicler | Karma Butterfly Effect' })
        .setTimestamp();

    const reply = { embeds: [embed] };
    if (context.isRepliable?.()) {
        await context.reply({ ...reply, ephemeral: false });
    } else {
        await context.channel.send(reply);
    }
}

/**
 * Start the entropy decay interval.
 * @param {import('discord.js').Client} client
 */
function startEntropyDecay(client) {
    setInterval(() => {
        for (const [guildId] of client.guilds.cache) {
            const row = getEntropy(guildId);
            if (row.level > 0) {
                const newLevel = Math.max(0, row.level - ENTROPY_DECAY_PER_MINUTE * 5);
                updateEntropy(guildId, Math.floor(newLevel));
            }
        }
    }, DECAY_INTERVAL_MS);
    console.log('[Entropy] Decay interval started (every 5 minutes).');
}

function buildEntropyBar(pct) {
    const filled = Math.floor(pct / 10);
    return '[' + '█'.repeat(filled) + '░'.repeat(10 - filled) + ']';
}

module.exports = {
    handleEntropyMessage,
    handleCalmCommand,
    handleEntropyStatus,
    startEntropyDecay,
    caesarCipher,
};
