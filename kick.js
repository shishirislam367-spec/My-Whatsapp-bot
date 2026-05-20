module.exports = {
  config: {
    name: "kick",
    aliases: ["ban", "remove"],
    description: "Remove a user from the group",
  },
  start: async ({ event, api, args }) => {
    if (!event.isGroup) return api.sendMessage(event.threadId, { text: "❌ This command can only be used in groups." });
    if (!event.isSenderAdmin) return api.sendMessage(event.threadId, { text: "❌ Only group admins can use this command." });

    let target = "";
    
    // Check if a user was replied to
    const replyMsg = event.message.message?.extendedTextMessage?.contextInfo;
    if (replyMsg && replyMsg.participant) {
        target = replyMsg.participant;
    } 
    // Check if a number was provided in arguments
    else if (args[0]) {
        const cleanNumber = args[0].replace(/[^0-9]/g, "");
        target = cleanNumber + "@s.whatsapp.net";
    }

    if (!target) return api.sendMessage(event.threadId, { text: "⚠️ Usage: Reply to a user's message with .kick or use .kick 88019XXXXXXXX" });

    try {
      await api.groupParticipantsUpdate(event.threadId, [target], "remove");
      return api.sendMessage(event.threadId, { text: `✅ Successfully removed the user!` });
    } catch (err) { 
      return api.sendMessage(event.threadId, { text: `❌ Failed to remove user. Make sure the bot is a group admin.` }); 
    }
  }
};
