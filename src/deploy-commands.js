require('dotenv').config();
const { REST, Routes, SlashCommandBuilder } = require('discord.js');

const commands = [
    new SlashCommandBuilder()
        .setName('calm')
        .setDescription('🕊️ Offer a prayer of calm — reduce server entropy by 15 points'),

    new SlashCommandBuilder()
        .setName('entropy')
        .setDescription('⚡ Check the current Server Entropy and chaos level'),

    new SlashCommandBuilder()
        .setName('leaderboard')
        .setDescription('🏅 View the Artifact Leaderboard — who holds the most legends?'),

    new SlashCommandBuilder()
        .setName('help')
        .setDescription('📜 Show all of The Chronicler\'s features and commands'),

    new SlashCommandBuilder()
        .setName('prophecy')
        .setDescription('🌅 Request a prophecy from The Chronicler (uses today\'s messages)'),
].map(cmd => cmd.toJSON());

const rest = new REST({ version: '10' }).setToken(process.env.DISCORD_TOKEN);

(async () => {
    if (!process.env.CLIENT_ID) {
        console.error('[ERROR] Missing CLIENT_ID in .env — get it from Discord Developer Portal → General Information → Application ID');
        process.exit(1);
    }
    if (!process.env.GUILD_ID) {
        console.error('[ERROR] Missing GUILD_ID in .env — right-click your server name in Discord → Copy Server ID');
        process.exit(1);
    }

    try {
        console.log(`[Deploy] Registering ${commands.length} slash commands...`);
        const data = await rest.put(
            Routes.applicationGuildCommands(process.env.CLIENT_ID, process.env.GUILD_ID),
            { body: commands }
        );
        console.log(`[Deploy] ✅ Successfully registered ${data.length} slash commands!`);
        console.log('[Deploy] Commands:', data.map(c => `/${c.name}`).join(', '));
    } catch (err) {
        console.error('[Deploy] ❌ Failed to register commands:', err.message);
    }
})();
