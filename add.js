module.exports = {
  config: {
    name: "add",
    aliases: ["invite"],
    description: "Add user to group by number",
  },
  start: async ({ event, api, args }) => {
    if (!event.isSenderAdmin) return api.sendMessage(event.threadId, { text: "❌ Only group admin can use this command" });
    const number = args[0];
    if (!number) return api.sendMessage(event.threadId, { text: "⚠️ Usage: add 88019XXXXXXXX" });
    const cleanNumber = number.replace(/[^0-9]/g, "");
    try {
      await api.groupParticipantsUpdate(event.threadId, [cleanNumber + "@s.whatsapp.net"], "add");
      return api.sendMessage(event.threadId, { text: `✅ Successfully Added!\n\n👤 Number: ${cleanNumber}` });
    } catch (err) { return api.sendMessage(event.threadId, { text: `❌ Failed to add user` }); }
  }
};
