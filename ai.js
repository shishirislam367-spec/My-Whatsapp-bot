const axios = require('axios');
module.exports = {
  config: { name: 'ai', aliases: ['gpt'], description: 'AI chatbot using GPT-3.' },
  start: async ({ event, api, args }) => {
    const userPrompt = args.join(' ');
    if (!userPrompt) return await api.sendMessage(event.threadId, { text: `Usage: .ai hi` });
    try {
      const res = await axios.get(`https://raw.githubusercontent.com/MOHAMMAD-NAYAN-OFFICIAL/Nayan/main/api.json`);
      const response = await axios.get(`${res.data.api}/nayan/gpt3?prompt=${encode
