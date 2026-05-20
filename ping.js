module.exports = {
  config: {
    name: "ping",
    aliases: ["p"],
    description: "Check bot response time and status",
  },
  start: async ({ event, api }) => {
    const timeStart = Date.now();
    
    // Send initial message
    const msg = await api.sendMessage(event.threadId, { text: "Pinging... 🏓" });
    
    // Calculate difference
    const ping = Date.now() - timeStart;
    
    // Edit message with actual ping (if supported, otherwise send new)
    await api.sendMessage(event.threadId, { text: `Pong! 🏓\nResponse Time: ${ping}ms` });
  }
};
