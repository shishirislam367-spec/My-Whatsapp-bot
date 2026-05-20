module.exports = {
  config: {
    name: "allbots",
    aliases: ["bots", "links"],
    description: "Send all my bot links",
  },
  start: async ({ api, event }) => {
    const msg = `🌟 *MY BOT COLLECTION* 🌟\n\n📱 *WhatsApp Bot*\nLink: https://github.com/shishirislam367-spec/My-Whatsapp-bot\n\n📞 *Contact Me*`;
    await api.sendMessage(event.threadId, { text: msg });
  }
};
