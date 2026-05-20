const { jidDecode } = require('@whiskeysockets/baileys');

module.exports = {
    cmd: 'admin', // মাস্টার প্লাগইন (এটি সবকটি অ্যাডমিন সাব-কমান্ড হ্যান্ডেল করবে)
    desc: 'গ্রুপ অ্যাডমিন কমান্ডসমূহ (ব্যবহার: .promote, .demote, .kick, .del)',
    run: async (sock, sender, msg, text, args, isGroup, config) => {
        // ১. চেক করা মেসেজটি গ্রুপে দেওয়া হয়েছে কিনা
        if (!isGroup) return sock.sendMessage(sender, { text: '❌ এই কমান্ডটি শুধু গ্রুপে ব্যবহার করা যাবে!' });
        
        // ২. গ্রুপ মেটাডাটা এবং অ্যাডমিন পারমিশন চেক
        const groupMetadata = await sock.groupMetadata(sender);
        const botNumber = jidDecode(sock.user.id).user + '@s.whatsapp.net';
        const isBotAdmin = groupMetadata.participants.find(p => p.id === botNumber)?.admin;
        const isSenderAdmin = groupMetadata.participants.find(p => p.id === msg.key.participant)?.admin;

        // ৩. পারমিশন ভ্যালিডেশন
        if (!isSenderAdmin) return sock.sendMessage(sender, { text: '❌ দুঃখিত, এই কমান্ডটি শুধু গ্রুপের অ্যাডমিনদের জন্য!' });
        if (!isBotAdmin) return sock.sendMessage(sender, { text: '❌ বটকে আগে গ্রুপের অ্যাডমিন বানান, তা না হলে এই কমান্ড কাজ করবে না!' });

        // ৪. ইউজার কোন সাব-কমান্ডটি ব্যবহার করছে তা বের করা
        const fullCmd = text.slice(config.PREFIX.length).trim().split(" ")[0].toLowerCase();

        // 🗑️ [১] মেসেজ ডিলিট করার কমান্ড (.del)
        if (fullCmd === 'del' || fullCmd === 'delete') {
            if (!msg.message.extendedTextMessage?.contextInfo?.stanzaId) {
                return sock.sendMessage(sender, { text: '❌ যে মেসেজটি ডিলিট করতে চান, সেটি রিপ্লাই করে টাইপ করুন: ' + config.PREFIX + 'del' });
            }
            const targetKey = {
                remoteJid: sender,
                fromMe: msg.message.extendedTextMessage.contextInfo.participant === botNumber,
                id: msg.message.extendedTextMessage.contextInfo.stanzaId,
                participant: msg.message.extendedTextMessage.contextInfo.participant
            };
            await sock.sendMessage(sender, { delete: targetKey });
            return;
        }

        // ৫. বাকি কমান্ডগুলোর জন্য (promote, demote, kick) টার্গেট ইউজার বের করা
        const targetUser = msg.message.extendedTextMessage?.contextInfo?.mentionedJid?.[0] || msg.message.extendedTextMessage?.contextInfo?.participant;
        if (!targetUser || targetUser === sender) {
            return sock.sendMessage(sender, { text: '❌ অনুগ্রহ করে কোনো ইউজারকে মেনশন (@) করুন বা তার মেসেজে রিপ্লাই দিয়ে কমান্ডটি লিখুন।' });
        }

        // 👑 [২] অ্যাডমিন বানানোর কমান্ড (.promote)
        if (fullCmd === 'promote') {
            const isTargetAdmin = groupMetadata.participants.find(p => p.id === targetUser)?.admin;
            if (isTargetAdmin) return sock.sendMessage(sender, { text: '💡 এই ইউজার অলরেডি গ্রুপের একজন অ্যাডমিন!' });
            
            await sock.groupParticipantsUpdate(sender, [targetUser], 'promote');
            await sock.sendMessage(sender, { text: `✅ @${targetUser.split('@')[0]} কে সফলভাবে গ্রুপের *অ্যাডমিন* বানানো হলো! 👑`, mentions: [targetUser] });
        }

        // 📉 [৩] অ্যাডমিন থেকে সরানোর কমান্ড (.demote)
        else if (fullCmd === 'demote') {
            const isTargetAdmin = groupMetadata.participants.find(p => p.id === targetUser)?.admin;
            if (!isTargetAdmin) return sock.sendMessage(sender, { text: '💡 এই ইউজার গ্রুপের অ্যাডমিন নন!' });
            
            await sock.groupParticipantsUpdate(sender, [targetUser], 'demote');
            await sock.sendMessage(sender, { text: `📉 @${targetUser.split('@')[0]} কে সফলভাবে অ্যাডমিন পদ থেকে নামানো হলো।`, mentions: [targetUser] });
        }

        // 🚪 [৪] গ্রুপ থেকে কিক মারার কমান্ড (.kick)
        else if (fullCmd === 'kick') {
            if (targetUser === botNumber) return sock.sendMessage(sender, { text: '❌ ভাই আমাকে কিক মারতে চান কেন? 🥺' });
            
            await sock.groupParticipantsUpdate(sender, [targetUser], 'remove');
            await sock.sendMessage(sender, { text: `🚪 @${targetUser.split('@')[0]} কে গ্রুপ থেকে বের করে দেওয়া হলো!`, mentions: [targetUser] });
        }
    }
};
