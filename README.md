# 📜 The Chronicler — Echoes of the Void

<div align="center">

*An ancient oracle watches over your Discord server, weaving chaos and legend into history.*

![Node.js](https://img.shields.io/badge/Node.js-18%2B-339933?style=for-the-badge&logo=node.js&logoColor=white)
![discord.js](https://img.shields.io/badge/discord.js-v14-5865F2?style=for-the-badge&logo=discord&logoColor=white)
![Gemini](https://img.shields.io/badge/Gemini-2.0%20Flash-4285F4?style=for-the-badge&logo=google&logoColor=white)
![SQLite](https://img.shields.io/badge/SQLite-better--sqlite3-003B57?style=for-the-badge&logo=sqlite&logoColor=white)
![License](https://img.shields.io/badge/License-ISC-green?style=for-the-badge)

</div>

---

A feature-rich Discord bot that treats your server like a **persistent RPG civilization**. It doesn't just sit idle — it interprets, remembers, and reacts to the pulse of your community using the power of **Gemini AI**.

---

## ✨ Features

| Feature | Trigger | Description |
|---|---|---|
| 🌅 **Daily Prophecy** | Every day at 08:00 | Gemini analyzes yesterday's vibes and delivers a cryptic, poetic prophecy |
| ⚔️ **Artifact Generator** | N unique reactions on a message | Forges a Legendary Artifact with an **AI-generated image** and epic lore |
| 📚 **Server Lore Wiki** | Every Sunday at 20:00 | Writes an epic historical chronicle of the week's wars, alliances & legends |
| 👻 **Graveyard of the Deleted** | Message deleted | Leaves a ghost 👻 — click **Investigate** for a cryptic AI-generated hint |
| ⚡ **Karma Butterfly Effect** | Message activity | Tracks server "Entropy" — too much chaos triggers reality-bending glitch events |
| 🏅 **Artifact Leaderboard** | `/leaderboard` | Ranks who has had the most legendary messages minted |

---

## 🎮 Commands

### Slash Commands
| Command | Description |
|---|---|
| `/help` | Show all features and commands |
| `/entropy` | View current server chaos level with a visual bar |
| `/calm` | Offer a prayer of calm — reduce entropy by 15 points 🕊️ |
| `/leaderboard` | The Hall of Legends — top artifact holders 🏅 |
| `/prophecy` | Request an on-demand prophecy from The Chronicler 📜 |

> Legacy text commands `!help`, `!entropy`, `!calm` also work as a fallback.

---

## 🚀 Setup

### Prerequisites
- **Node.js 18+**
- A **Discord Bot Token** — [Discord Developer Portal](https://discord.com/developers/applications)
- A **Gemini API Key** — [Google AI Studio](https://aistudio.google.com/)

### 1. Clone & Install

```bash
git clone https://github.com/vashishth-182/kori---discord-bot.git
cd kori-discord-bot
npm install
```

### 2. Configure Environment

```bash
cp .env.template .env
```

Then open `.env` and fill in your values:

```env
DISCORD_TOKEN=          # Your bot token
GEMINI_API_KEY=         # Your Gemini API key
CLIENT_ID=              # Discord Developer Portal → General Information → Application ID
GUILD_ID=               # Right-click your server → Copy Server ID

HISTORY_CHANNEL_ID=     # Channel for weekly lore posts
ARTIFACT_CHANNEL_ID=    # Channel for minted artifact posts
PROPHECY_CHANNEL_ID=    # Channel for daily prophecy posts

LEGENDARY_THRESHOLD=5           # Unique reactions needed to mint an artifact
ENTROPY_GLITCH_THRESHOLD=100    # Entropy level to trigger a glitch event
GLITCH_DURATION_MINUTES=10      # How long a glitch lasts
```

### 3. Enable Discord Intents

In the [Discord Developer Portal](https://discord.com/developers/applications) → **Bot** tab, enable:

- ✅ Presence Intent
- ✅ Server Members Intent  
- ✅ Message Content Intent

### 4. Register Slash Commands *(run once)*

```bash
npm run deploy
```

### 5. Start the Bot

```bash
npm start          # Production
npm run dev        # Development (auto-restart on save)
```

---

## ⚡ How the Entropy System Works

```
Every message    →  +1 Entropy
Every 5 minutes  →  -2.5 Entropy (natural decay)
Entropy ≥ 100    →  🔴 GLITCH EVENT TRIGGERED
```

During a glitch:
- A dramatic alert embed is posted announcing a **TIMELINE FRACTURE**
- 30% of messages are garbled in **Caesar cipher**
- Community must use `/calm` repeatedly to fight it back
- Auto-resolves after the glitch duration

---

## 📁 Project Structure

```
kori-discord-bot/
├── src/
│   ├── index.js                  # Main entry point & event router
│   ├── deploy-commands.js        # One-time slash command registration
│   ├── commands/
│   │   ├── calm.js               # /calm
│   │   ├── entropy.js            # /entropy
│   │   ├── help.js               # /help
│   │   ├── leaderboard.js        # /leaderboard
│   │   └── prophecy.js           # /prophecy
│   ├── features/
│   │   ├── prophecy.js           # Daily Prophecy (cron 08:00)
│   │   ├── artifacts.js          # Artifact Generator (reactions)
│   │   ├── lore.js               # Server Lore Wiki (cron Sunday 20:00)
│   │   ├── ghosts.js             # Graveyard of the Deleted
│   │   └── entropy.js            # Karma Butterfly Effect
│   └── utils/
│       ├── database.js           # SQLite wrapper (all persistence)
│       └── gemini.js             # Gemini AI (text + image generation)
├── .env.template                 # Safe environment variable template
├── .gitignore
├── package.json
└── README.md
```

---

## 🛠️ Tech Stack

| Technology | Purpose |
|---|---|
| [discord.js v14](https://discord.js.org/) | Discord API client |
| [Gemini 2.0 Flash](https://ai.google.dev/) | Prophecies, lore, artifact lore & image generation |
| [Gemini Image Generation](https://ai.google.dev/) | Unique artifact visuals |
| [better-sqlite3](https://github.com/WiseLibs/better-sqlite3) | Fast local database |
| [node-cron](https://github.com/node-cron/node-cron) | Scheduled prophecy & lore tasks |
| [dotenv](https://github.com/motdotla/dotenv) | Environment variable management |

---

<div align="center">

*Built with 📜 by The Chronicler*

</div>
