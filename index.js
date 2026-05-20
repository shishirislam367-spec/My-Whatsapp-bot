const { makeWASocket, disconnectReason, jidDecode } = require('@whiskeysockets/baileys');
const pino = require('pino');
const express = require('express');
const mongoose = require('mongoose');
const fs = require('fs');
const path = require('path');

const app = express();
const MONGO_URI = process.env.MONGO_URI;

// ⚙️ config.json লোড করা
const config = JSON.parse(fs.readFileSync('./config.json', 'utf-8'));
const PORT = process.env.PORT || config.PORT || 8000;

if (MONGO_URI) { mongoose.connect(MONGO_URI).then(() => console.log("MongoDB Connected!")); }

const SessionSchema = new mongoose.Schema({ userId: String, creds: Object, keys: Object });
const Session = mongoose.model('Session', SessionSchema);

global.plugins = {};
const pluginsFolder = path.join(__dirname, 'plugins');

function loadPlugins() {
    if (!fs.existsSync(pluginsFolder)) fs.mkdirSync(pluginsFolder);
    const files = fs.readdirSync(pluginsFolder).filter(file => file.endsWith('.js'));
    for (const file of files) {
        try {
            const pluginPath = path.join(pluginsFolder, file);
            delete require.cache[require.resolve(pluginPath)];
            const plugin = require(pluginPath);
            if (plugin.cmd) { global.plugins[plugin.cmd] = plugin; }
        } catch (e) { console.log(`Failed to load plugin ${file}:`, e); }
    }
}
loadPlugins();

async function useMongoDBAuthState(userId) {
    let creds, keys = {}; const sessionData = await Session.findOne({ userId });
    if (sessionData) { creds = sessionData.creds; keys = sessionData.keys || {}; } 
    else { const { InitAuthCreds } = require('@whiskeysockets/baileys/lib/Utils/auth-utils'); creds = InitAuthCreds(); }
    const saveCreds = async () => { await Session.findOneAndUpdate({ userId }, { userId, creds, keys }, { upsert: true }); };
    return { state: { creds, keys: { get: (type, ids) => { const data = {}; for (const id of ids) data[id] = keys[`${type}-${id}`]; return data; }, set: (data) => { for (const type in data) { for (const id in data[type]) keys[`${type}-${id}`] = data[type][id]; } saveCreds(); } } }, saveCreds };
}

// 🛡️ অ্যান্টিলিংক এবং মেসেজ হ্যান্ডলিং কোর ফাংশন
async function handleMessages(sock, messages) {
    const msg = messages[0];
    if (!msg.message || msg.key.fromMe) return;

    const sender = msg.key.remoteJid;
    const isGroup = sender.endsWith('@g.us');
    const text = msg.message.conversation || msg.message.extendedTextMessage?.text || "";
    
    // ⚙️ প্রিফিক্স চেক করা (.ping বা .menu এর জন্য)
    const prefix = config.PREFIX;
    if (!text.startsWith(prefix)) {
        // প্রিফিক্স ছাড়া শুধু "bot" লিখলে রিপ্লাই দেওয়ার সিস্টেম
        if (text.toLowerCase().trim() === 'bot') {
            await sock.sendMessage(sender, { text: `জি ভাই বলুন! আমি *${config.botName}*। টাইপ করুন *${prefix}menu* আমার কমান্ডগুলো দেখতে। ❤️` }, { quoted: msg });
        }
        return;
    }

    // প্রিফিক্স বাদে মূল কমান্ড বের করা
    const cleanText = text.slice(prefix.length).trim();
    const command = cleanText.split(" ")[0].toLowerCase();
    const args = cleanText.split(" ").slice(1).join(" ");

    // 1. Antilink System
    if (isGroup && (text.includes('chat.whatsapp.com/') || text.includes('wa.me/'))) {
        const groupMetadata = await sock.groupMetadata(sender);
        const botNumber = jidDecode(sock.user.id).user + '@s.whatsapp.net';
        const isBotAdmin = groupMetadata.participants.find(p => p.id === botNumber)?.admin;
        const isSenderAdmin = groupMetadata.participants.find(p => p.id === msg.key.participant)?.admin;

        if (isBotAdmin && !isSenderAdmin) {
            await sock.sendMessage(sender, { delete: msg.key });
            await sock.groupParticipantsUpdate(sender, [msg.key.participant], 'remove');
            await sock.sendMessage(sender, { text: `⚠️ *Antilink:* গ্রুপ লিংক শেয়ার করার অপরাধে ইউজারকে রিমুভ করা হলো!` });
            return;
        }
    }

    // 2. Plugin Commands Execution
    if (global.plugins[command]) {
        try {
            await global.plugins[command].run(sock, sender, msg, text, args, isGroup, config);
        } catch (err) { console.error(err); }
    }
}

// 👥 স্বাগতম ও বিদায় (Welcome & Goodbye) হ্যান্ডলার
function handleGroupParticipants(sock, update) {
    const { id, participants, action } = update;
    participants.forEach(async (user) => {
        if (action === 'add') {
            await sock.sendMessage(id, { text: `👋 স্বাগতম @${user.split('@')[0]} আমাদের গ্রুপে! আশা করি ভালো সময় কাটবে। ✨`, mentions: [user] });
        } else if (action === 'remove') {
            await sock.sendMessage(id, { text: `🏃 বিদায় @${user.split('@')[0]}! আবার দেখা হবে। 💔`, mentions: [user] });
        }
    });
}

app.get('/', (req, res) => { res.send(`<h1>${config.botName} সার্ভার সচল!</h1>`); });

app.get('/code', async (req, res) => {
    const userId = req.query.id; let num = req.query.num;
    if (!userId || !num) return res.send("ID and Number required!");
    num = num.replace(/[^0-9]/g, '');
    try {
        const { state, saveCreds } = await useMongoDBAuthState(userId);
        const sock = makeWASocket({ auth: state, logger: pino({ level: 'silent' }), printQRInTerminal: false });
        sock.ev.on('creds.update', saveCreds);
        
        if (!sock.authState.creds.registered) {
            setTimeout(async () => {
                try {
                    let code = await sock.requestPairingCode(num);
                    code = code?.match(/.{1,4}/g)?.join('-') || code;
                    res.send(`<h2>ID: ${userId}</h2><h1><span style="background-color: yellow; padding: 10px;">${code}</span></h1>`);
                } catch (err) { res.send("Error generating code."); }
            }, 3000);
        } else { res.send("Already connected!"); }

        sock.ev.on('connection.update', async (update) => { if (update.connection === 'close') startBot(userId); });
        sock.ev.on('messages.upsert', async ({ messages }) => handleMessages(sock, messages));
        sock.ev.on('group-participants.update', async (update) => handleGroupParticipants(sock, update));
    } catch (e) { res.send("Server Error!"); }
});

async function startBot(userId) {
    const { state, saveCreds } = await useMongoDBAuthState(userId);
    const sock = makeWASocket({ auth: state, logger: pino({ level: 'silent' }) });
    sock.ev.on('creds.update', saveCreds);
    sock.ev.on('connection.update', (update) => { if (update.connection === 'close') startBot(userId); });
    sock.ev.on('messages.upsert', async ({ messages }) => handleMessages(sock, messages));
    sock.ev.on('group-participants.update', async (update) => handleGroupParticipants(sock, update));
}

app.listen(PORT, async () => {
    console.log(`Server running on port: ${PORT}`);
    setTimeout(async () => { try { const users = await Session.find({}, 'userId'); users.forEach(user => startBot(user.userId)); } catch (e) {} }, 5000);
});
