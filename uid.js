module.exports = {
  config: {
    name: "uid",
    aliases: ["id", "myid"],
    description: "Get your or replied user's WhatsApp ID",
  },
  start: async ({ event, api }) => {
    let targetId = event.senderId;
    let textInfo = "Your ID";

    // If replied to someone else's message
    const replyMsg = event.message.message?.extendedTextMessage?.contextInfo;
    if (replyMsg && replyMsg.participant) {
        targetId = replyMsg.participant;
        textInfo = "Replied User's ID";
    }

    // Extracting the exact number from the ID
    const pureNumber = targetId.split('@')[0];

    const msg = `👤 *${textInfo}*\n\n🔢 Number: ${pureNumber}\n🆔 JID: ${targetId}`;
    await api.sendMessage(event.threadId, { text: msg });
  }
};
