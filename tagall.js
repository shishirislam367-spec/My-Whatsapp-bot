module.exports = {
    cmd: 'tagall',
    desc: 'গ্রুপের সবাইকে একসাথে মেনশন বা ট্যাগ করতে (শুধুমাত্র অ্যাডমিন)।',
    run: async (sock, sender, msg, text, args, isGroup, config) => {
        // ১. চেক করা মেসেজটি গ্রুপে দেওয়া হয়েছে কিনা
        if (!isGroup) return sock.sendMessage(sender, { text: '❌ এই কমান্ডটি শুধু গ্রুপে ব্যবহার করা যাবে!' });
        
        // ২. গ্রুপ মেটাডাটা এবং ইউজার অ্যাডমিন কিনা চেক করা
        const groupMetadata = await sock.groupMetadata(sender);
        const isSenderAdmin = groupMetadata.participants.find(p => p.id === msg.key.participant)?.admin;
        
        // ৩. ইউজার যদি অ্যাডমিন না হয়, তবে তাকে বাধা দেওয়া
        if (!isSenderAdmin) return sock.sendMessage(sender, { text: '❌ দুঃখিত, এই কমান্ডটি শুধু গ্রুপের অ্যাডমিনদের জন্য!' });

        // ৪. কমান্ডের পরে যদি কোনো মেসেজ থাকে (যেমন: .tagall ম্যাচ শুরু জলদি আসো)
        let targetText = args ? args : 'সবাই মনোযোগ দিন!';
        
        // ৫. সুন্দর একটি হেডার মেসেজ তৈরি করা (config.json থেকে বটের নামসহ)
        let mentionText = `📢 *ট্যাগ অল:* ${targetText}\n\n` +
                          `👤 *অনুরোধকারী:* @${msg.key.participant.split('@')[0]}\n` +
                          `🤖 *বট:* ${config.botName}\n\n` +
                          `▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬\n\n`;
                          
        let mentions = [];

        // 👥 গ্রুপের সবার নম্বর লুপ করে মেনশন লিস্টে যোগ করা
        for (let participant of groupMetadata.participants) {
            mentionText += `▪️ @${participant.id.split('@')[0]}\n`;
            mentions.push(participant.id);
        }

        mentionText += `\n▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬`;

        // ৬. সবাইকে মেনশনসহ ফাইনাল মেসেজটি পাঠানো
        await sock.sendMessage(sender, { 
            text: mentionText, 
            mentions: mentions 
        }, { quoted: msg });
    }
};
