import express from 'express';
import { Telegraf, Markup } from 'telegraf';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const port = process.env.PORT || 3000;
const appUrl = process.env.APP_URL;

app.use(express.static(path.join(__dirname, 'public')));
app.get('/health', (_req, res) => res.status(200).send('ok'));
app.listen(port, () => console.log(`Web app listening on ${port}`));

if (process.env.BOT_TOKEN) {
  if (!appUrl) throw new Error('Set APP_URL to the public HTTPS URL of this app.');
  const bot = new Telegraf(process.env.BOT_TOKEN);
  bot.start(async (ctx) => {
    await ctx.reply(
      'кое-что важное ♥',
      Markup.inlineKeyboard([
        Markup.button.webApp('ОТКРЫТЬ', appUrl)
      ])
    );
  });
  bot.launch().then(() => console.log('Telegram bot started'));
  process.once('SIGINT', () => bot.stop('SIGINT'));
  process.once('SIGTERM', () => bot.stop('SIGTERM'));
} else {
  console.log('BOT_TOKEN is not set; web app is running without the Telegram bot.');
}
