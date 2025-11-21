# Discord Inventory Bot

## Overview
A Discord bot that manages player inventories using slash commands. Players can add items, remove items, set exact quantities, view inventories, see totals, check rankings, and clear inventories. Built with discord.js v14 and includes robust error handling and input validation.

## Features
- `/additem` - Add items to a player's inventory (validates positive quantities)
- `/removeitem` - Remove items from a player's inventory (validates positive quantities)
- `/setitem` - Set exact quantity of an item in a player's inventory (allows 0 or positive)
- `/inventario` - View a player's full inventory
- `/total` - View the total number of items a player has
- `/top` - View a ranking of players with the most items
- `/limpiar` - Clear all items from a player's inventory

## Technology Stack
- Node.js 20
- discord.js v14
- Express.js (keep-alive server)
- JSON file-based storage with error recovery

## Recent Changes
- November 16, 2025: Initial project setup with Discord inventory bot
- November 16, 2025: Added comprehensive error handling for JSON parsing and file I/O
- November 16, 2025: Added input validation to prevent negative quantities
- November 16, 2025: Added Discord API-level validation with .setMinValue() on quantity fields
- November 16, 2025: Fixed deprecation warning by using 'clientReady' event instead of 'ready'
- November 16, 2025: Added four new commands: /setitem, /total, /top, /limpiar
- November 17, 2025: Added Express.js keep-alive server on port 5000 for continuous uptime

## Architecture
- `bot.js` - Main bot file with command handlers, input validation, error handling, and keep-alive server
- `inventarios.json` - JSON database for storing player inventories (auto-generated)
- Environment variables for Discord credentials (DISCORD_TOKEN, DISCORD_CLIENT_ID)

## Keep-Alive Server
The bot includes a built-in HTTP server running on port 5000 that helps keep the bot online continuously. This is useful when using external uptime monitors like UptimeRobot or similar services.

## Security Features
- Environment-based credential management (no hardcoded tokens)
- Input validation to prevent negative quantity exploits
- Error handling for corrupted JSON files
- Graceful recovery from file I/O failures
- User-friendly error messages when data operations fail

## Usage
The bot is configured to run automatically. Commands are registered globally and available in all servers where the bot is installed.

To invite the bot to your Discord server, use the Discord Developer Portal to generate an invite link with the `applications.commands` scope.
