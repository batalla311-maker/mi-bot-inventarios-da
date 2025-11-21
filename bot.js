const { Client, GatewayIntentBits, SlashCommandBuilder, REST, Routes } = require('discord.js');
const fs = require('fs');
const express = require('express');

// Keep-Alive Server
const app = express();
const PORT = 5000;

app.get('/', (req, res) => {
    res.send('🤖 El bot de inventarios está activo y funcionando!');
});

app.listen(PORT, '0.0.0.0', () => {
    console.log(`🌐 Servidor keep-alive ejecutándose en el puerto ${PORT}`);
});

// Base de datos
const DB_FILE = './inventarios.json';
let inventarios = {};

if (fs.existsSync(DB_FILE)) {
    try {
        inventarios = JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
    } catch (err) {
        console.error('⚠️ Error al cargar inventarios.json, creando nuevo archivo:', err.message);
        inventarios = {};
    }
}

const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMessages
    ]
});

// Registrar comandos
const commands = [
    new SlashCommandBuilder()
        .setName('additem')
        .setDescription('Agregar item al inventario de un jugador.')
        .addUserOption(o => o.setName('usuario').setDescription('Jugador').setRequired(true))
        .addStringOption(o => o.setName('item').setDescription('Nombre del item').setRequired(true))
        .addIntegerOption(o => o.setName('cantidad').setDescription('Cantidad').setRequired(true).setMinValue(1)),

    new SlashCommandBuilder()
        .setName('removeitem')
        .setDescription('Quitar items del inventario de un jugador.')
        .addUserOption(o => o.setName('usuario').setDescription('Jugador').setRequired(true))
        .addStringOption(o => o.setName('item').setDescription('Nombre del item').setRequired(true))
        .addIntegerOption(o => o.setName('cantidad').setDescription('Cantidad a quitar').setRequired(true).setMinValue(1)),

    new SlashCommandBuilder()
        .setName('setitem')
        .setDescription('Establecer cantidad exacta de un item.')
        .addUserOption(o => o.setName('usuario').setDescription('Jugador').setRequired(true))
        .addStringOption(o => o.setName('item').setDescription('Nombre del item').setRequired(true))
        .addIntegerOption(o => o.setName('cantidad').setDescription('Cantidad exacta').setRequired(true).setMinValue(0)),

    new SlashCommandBuilder()
        .setName('inventario')
        .setDescription('Ver inventario de un jugador.')
        .addUserOption(o => o.setName('usuario').setDescription('Jugador').setRequired(true)),

    new SlashCommandBuilder()
        .setName('total')
        .setDescription('Ver el total de items de un jugador.')
        .addUserOption(o => o.setName('usuario').setDescription('Jugador').setRequired(true)),

    new SlashCommandBuilder()
        .setName('top')
        .setDescription('Ver ranking de jugadores con más items.'),

    new SlashCommandBuilder()
        .setName('limpiar')
        .setDescription('Vaciar inventario de un jugador.')
        .addUserOption(o => o.setName('usuario').setDescription('Jugador').setRequired(true)),
];

async function registerCommands(token, clientId) {
    const rest = new REST({ version: '10' }).setToken(token);
    await rest.put(Routes.applicationCommands(clientId), { body: commands.map(c => c.toJSON()) });
}

function saveDB() {
    try {
        fs.writeFileSync(DB_FILE, JSON.stringify(inventarios, null, 2), 'utf8');
    } catch (err) {
        console.error('❌ Error al guardar inventarios.json:', err.message);
        throw err;
    }
}

client.on('clientReady', () => {
    console.log(`Bot iniciado como ${client.user.tag}`);
});

client.on('interactionCreate', async interaction => {
    if (!interaction.isChatInputCommand()) return;

    const user = interaction.options.getUser('usuario');
    const item = interaction.options.getString('item');
    const cantidad = interaction.options.getInteger('cantidad');

    if (user && !inventarios[user.id]) inventarios[user.id] = {};

    if (interaction.commandName === 'additem') {
        if (cantidad <= 0) {
            return interaction.reply('⚠️ La cantidad debe ser un número positivo.');
        }
        inventarios[user.id][item] = (inventarios[user.id][item] || 0) + cantidad;
        try {
            saveDB();
            return interaction.reply(`✅ Agregado **${cantidad}x ${item}** al inventario de **${user.username}**`);
        } catch (err) {
            return interaction.reply('❌ Error al guardar los datos. Intenta nuevamente.');
        }
    }

    if (interaction.commandName === 'removeitem') {
        if (cantidad <= 0) {
            return interaction.reply('⚠️ La cantidad debe ser un número positivo.');
        }
        if (!inventarios[user.id][item]) inventarios[user.id][item] = 0;
        inventarios[user.id][item] = Math.max(0, inventarios[user.id][item] - cantidad);
        try {
            saveDB();
            return interaction.reply(`❌ Quitado **${cantidad}x ${item}** del inventario de **${user.username}**`);
        } catch (err) {
            return interaction.reply('❌ Error al guardar los datos. Intenta nuevamente.');
        }
    }

    if (interaction.commandName === 'setitem') {
        if (cantidad < 0) {
            return interaction.reply('⚠️ La cantidad no puede ser negativa.');
        }
        inventarios[user.id][item] = cantidad;
        try {
            saveDB();
            return interaction.reply(`✏️ Ahora **${user.username}** tiene exactamente **${cantidad}x ${item}**`);
        } catch (err) {
            return interaction.reply('❌ Error al guardar los datos. Intenta nuevamente.');
        }
    }

    if (interaction.commandName === 'inventario') {
        const inv = inventarios[user.id];
        if (!inv || Object.keys(inv).length === 0)
            return interaction.reply(`📦 El inventario de **${user.username}** está vacío.`);

        let texto = `📦 **Inventario de ${user.username}:**\n\n`;
        for (const i in inv) texto += `• **${i}** → ${inv[i]}\n`;

        return interaction.reply(texto);
    }

    if (interaction.commandName === 'total') {
        const inv = inventarios[user.id];
        if (!inv || Object.keys(inv).length === 0)
            return interaction.reply(`📦 El inventario de **${user.username}** está vacío.`);

        let total = 0;
        for (const i in inv) total += inv[i];

        return interaction.reply(`📊 **${user.username}** tiene un total de **${total} items**.`);
    }

    if (interaction.commandName === 'top') {
        const ranking = [];

        for (const uid in inventarios) {
            let sum = 0;
            for (const i in inventarios[uid]) sum += inventarios[uid][i];
            ranking.push({ uid, total: sum });
        }

        ranking.sort((a, b) => b.total - a.total);

        if (ranking.length === 0) return interaction.reply(`📭 No hay datos registrados.`);

        let texto = `🏆 **TOP jugadores con más items:**\n\n`;
        ranking.forEach((p, i) => {
            const userObj = client.users.cache.get(p.uid) || { username: "Desconocido" };
            texto += `${i + 1}. **${userObj.username}** → ${p.total} items\n`;
        });

        return interaction.reply(texto);
    }

    if (interaction.commandName === 'limpiar') {
        inventarios[user.id] = {};
        try {
            saveDB();
            return interaction.reply(`🗑️ El inventario de **${user.username}** fue limpiado por completo.`);
        } catch (err) {
            return interaction.reply('❌ Error al guardar los datos. Intenta nuevamente.');
        }
    }
});

// Obtener credenciales de variables de entorno
const DISCORD_TOKEN = process.env.DISCORD_TOKEN;
const DISCORD_CLIENT_ID = process.env.DISCORD_CLIENT_ID;

if (!DISCORD_TOKEN || !DISCORD_CLIENT_ID) {
    console.error('❌ Error: Faltan las variables de entorno DISCORD_TOKEN y/o DISCORD_CLIENT_ID');
    console.error('Por favor, agrega tus credenciales de Discord en los secretos de Replit.');
    process.exit(1);
}

// Registrar comandos y iniciar bot
registerCommands(DISCORD_TOKEN, DISCORD_CLIENT_ID)
    .then(() => {
        console.log('✅ Comandos registrados correctamente');
        return client.login(DISCORD_TOKEN);
    })
    .catch(err => {
        console.error('❌ Error al iniciar el bot:', err);
        process.exit(1);
    });
