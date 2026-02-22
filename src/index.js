require('dotenv').config();
const fs = require('fs');
const path = require('path');
const {
    Client,
    GatewayIntentBits,
    Partials,
    Events,
    Collection,
    EmbedBuilder,
} = require('discord.js');

const { initDB, logMessage } = require('./utils/database');
const { scheduleDailyProphecy } = require('./features/prophecy');
const { scheduleWeeklyLore } = require('./features/lore');
const { handleReactionAdd } = require('./features/artifacts');
const { handleMessageDelete, handleInvestigateGhost } = require('./features/ghosts');
const { handleEntropyMessage, handleCalmCommand, handleEntropyStatus, startEntropyDecay } = require('./features/entropy');

// ──────────────────────────────────────────
// Initialize Discord Client
// ──────────────────────────────────────────
const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.GuildMessageReactions,
        GatewayIntentBits.MessageContent,
        GatewayIntentBits.GuildMembers,
    ],
    partials: [
        Partials.Message,
        Partials.Channel,
        Partials.Reaction,
        Partials.User,
    ],
});

// ──────────────────────────────────────────
// Load Slash Commands
// ──────────────────────────────────────────
client.commands = new Collection();
const commandsPath = path.join(__dirname, 'commands');
const commandFiles = fs.readdirSync(commandsPath).filter(f => f.endsWith('.js'));

for (const file of commandFiles) {
    const command = require(path.join(commandsPath, file));
    if (command.name) {
        client.commands.set(command.name, command);
        console.log(`[Commands] Loaded: /${command.name}`);
    }
}

// ──────────────────────────────────────────
// Ready Event
// ──────────────────────────────────────────
client.once(Events.ClientReady, (readyClient) => {
    console.log(`\n╔══════════════════════════════════════╗`);
    console.log(`║  📜 The Chronicler is Awakening...   ║`);
    console.log(`╠══════════════════════════════════════╣`);
    console.log(`║  Logged in as: ${readyClient.user.tag.padEnd(20)}║`);
    console.log(`║  Guilds:       ${String(readyClient.guilds.cache.size).padEnd(20)}║`);
    console.log(`║  Slash Commands: ${String(client.commands.size).padEnd(18)}║`);
    console.log(`╚══════════════════════════════════════╝\n`);

    // Initialize database
    initDB();

    // Start feature schedulers
    scheduleDailyProphecy(client);
    scheduleWeeklyLore(client);

    // Start entropy decay loop
    startEntropyDecay(client);

    readyClient.user.setActivity('the flow of history...', { type: 3 }); // 3 = Watching
});

// ──────────────────────────────────────────
// Message Create
// ──────────────────────────────────────────
client.on(Events.MessageCreate, async (message) => {
    if (message.author.bot) return;
    if (!message.guild) return;

    // Log message for prophecy & lore features
    try { logMessage(message); } catch { /* ignore duplicates */ }

    // Entropy tracking
    await handleEntropyMessage(message, client).catch(console.error);

    // --- Legacy text commands (fallback) ---
    const prefix = '!';
    if (!message.content.startsWith(prefix)) return;

    const args = message.content.slice(prefix.length).trim().split(/\s+/);
    const command = args.shift().toLowerCase();

    switch (command) {
        case 'calm':
            await handleCalmCommand(message).catch(console.error);
            break;
        case 'entropy':
            await handleEntropyStatus(message).catch(console.error);
            break;
        case 'chronicler':
        case 'help':
            await message.reply({ embeds: [buildHelpEmbed()] }).catch(console.error);
            break;
        default:
            break;
    }
});

// ──────────────────────────────────────────
// Message Delete — Ghost System
// ──────────────────────────────────────────
client.on(Events.MessageDelete, async (message) => {
    await handleMessageDelete(message).catch(console.error);
});

// ──────────────────────────────────────────
// Reaction Add — Artifact System
// ──────────────────────────────────────────
client.on(Events.MessageReactionAdd, async (reaction, user) => {
    await handleReactionAdd(reaction, user).catch(console.error);
});

// ──────────────────────────────────────────
// Interactions — Slash Commands + Buttons
// ──────────────────────────────────────────
client.on(Events.InteractionCreate, async (interaction) => {
    // Ghost "Investigate" button
    if (interaction.isButton() && interaction.customId.startsWith('investigate_ghost_')) {
        await handleInvestigateGhost(interaction).catch(console.error);
        return;
    }

    // Slash commands
    if (interaction.isChatInputCommand()) {
        const command = client.commands.get(interaction.commandName);
        if (!command) return;
        try {
            await command.execute(interaction);
        } catch (err) {
            console.error(`[Command Error] /${interaction.commandName}:`, err);
            const msg = { content: '🌑 *The oracle encountered an error. Try again later.*', ephemeral: true };
            if (interaction.replied || interaction.deferred) {
                await interaction.followUp(msg).catch(() => { });
            } else {
                await interaction.reply(msg).catch(() => { });
            }
        }
        return;
    }
});

// ──────────────────────────────────────────
// Help Embed Builder (legacy !help)
// ──────────────────────────────────────────
function buildHelpEmbed() {
    return new EmbedBuilder()
        .setTitle('📜 The Chronicler — Echoes of the Void')
        .setDescription('*An ancient oracle watches over this server, weaving chaos and legend into history.*\n\n**Slash Commands:** `/calm` `/entropy` `/leaderboard` `/help` `/prophecy`')
        .setColor(0x4B0082)
        .addFields(
            { name: '🌅 Daily Prophecy', value: 'Cryptic prophecy every morning at 08:00. Use `/prophecy` on demand.', inline: false },
            { name: '⚔️ Artifact Generator', value: `${process.env.LEGENDARY_THRESHOLD || 5} unique reactions → Legendary Artifact with AI image`, inline: false },
            { name: '📚 Server Lore Wiki', value: 'Epic chronicle every Sunday at 20:00.', inline: false },
            { name: '👻 Graveyard of the Deleted', value: 'Deleted messages leave a ghost. Click Investigate for a cryptic hint.', inline: false },
            { name: '⚡ Karma Butterfly Effect', value: '`/entropy` `/calm` `/leaderboard`', inline: false },
        )
        .setFooter({ text: 'The Chronicler | Powered by the Gemini Oracle' });
}

// ──────────────────────────────────────────
// Login
// ──────────────────────────────────────────
if (!process.env.DISCORD_TOKEN) {
    console.error('[ERROR] Missing DISCORD_TOKEN in .env file!');
    process.exit(1);
}
if (!process.env.GEMINI_API_KEY) {
    console.error('[ERROR] Missing GEMINI_API_KEY in .env file!');
    process.exit(1);
}

client.login(process.env.DISCORD_TOKEN).catch((err) => {
    console.error('[ERROR] Failed to login:', err.message);
    process.exit(1);
});
