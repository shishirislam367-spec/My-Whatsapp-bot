module.exports = {
    cmd: 'menu',
    desc: 'বটের সমস্ত কমান্ডের তালিকা এবং ইনফো দেখতে।',
    run: async (sock, sender, msg, text, args, isGroup, config) => {
        // বর্তমান তারিখ ও সময় (বাংলাদেশ টাইম জোন অনুযায়ী)
        const date = new Date().toLocaleDateString('bn-BD', { timeZone: config.timeZone });
        const time = new Date().toLocaleTimeString('bn-BD', { timeZone: config.timeZone });

        // মেনুর আকর্ষণীয় টেক্সট ডিজাইন
        let menuText = `✨ *${config.botName}* ✨\n\n` +
                       `👤 *Owner:* ${config.botOwner}\n` +
                       `⚙️ *Prefix:* [ ${config.PREFIX} ]\n` +
                       `📅 *Date:* ${date}\n` +
                       `🕒 *Time:* ${time}\n` +
                       `📊 *Mode:* ${config.commandMode}\n\n` +
                       `▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬\n` +
                       `📜 *AVAILABLE COMMANDS* 📜\n` +
                       `▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬\n\n`;

        // গ্লোবাল প্লাগইন লিস্ট থেকে অটোমেটিক সব কমান্ডের নাম ও ডেসক্রিপশন নেওয়া
        let serial = 1;
        for (const key in global.plugins) {
            menuText += `${serial++}. 🚀 *${config.PREFIX}${global.plugins[key].cmd}*\n` +
                         `   _↳ ${global.plugins[key].desc}_\n\n`;
        }

        menuText += `▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬\n\n` +
                     `💡 *💡 অটোমেটিক সিস্টেম:* \n` +
                     `• _গ্রুপে কোনো ওয়ান-টাইম বা অন্য গ্রুপ লিংক দিলে বট সাথে সাথে তাকে রিমুভ (Antilink) করবে।_\n` +
                     `• _গ্রুপে নতুন কেউ জয়েন করলে Welcome এবং লিভ নিলে Goodbye মেসেজ পাঠাবে।_\n` +
                     `• _প্রিফিক্স ছাড়া শুধু *bot* লিখলে বট আপনাকে স্বাগতম জানাবে।_`;

        try {
            // config.json এ দেওয়া helpPic এর ইমেজ লিঙ্কটি সহ মেনু পাঠানো
            await sock.sendMessage(sender, { 
                image: { url: config.helpPic }, 
                caption: menuText 
            }, { quoted: msg });
        } catch (err) {
            // যদি কোনো কারণে ইমেজ লোড না হয়, তবে শুধু টেক্সট মেসেজ পাঠাবে
            await sock.sendMessage(sender, { text: menuText }, { quoted: msg });
        }
    }
};
