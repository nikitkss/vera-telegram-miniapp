import express from 'express';
import { Telegraf, Markup } from 'telegraf';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const port = process.env.PORT || 3000;
const appUrl = process.env.APP_URL;

let bot;

if (process.env.BOT_TOKEN) {
  if (!appUrl) {
    throw new Error('Set APP_URL to the public HTTPS URL of this app.');
  }

  bot = new Telegraf(process.env.BOT_TOKEN);

  bot.start(async (ctx) => {
    await ctx.reply(
      'кое-что важное ♥',
      Markup.inlineKeyboard([
        Markup.button.url(
  'ОТКРЫТЬ',
  'https://t.me/vera_secret_love_bot?startapp'
)
      ])
    );
  });

  const webhookPath = `/telegram/${bot.secretPathComponent()}`;
  app.use(bot.webhookCallback(webhookPath));

  const webhookUrl = `${appUrl.replace(/\/+$/, '')}${webhookPath}`;

  bot.telegram.setWebhook(webhookUrl)
    .then(() => console.log('Telegram webhook configured'))
    .catch((error) => console.error('Failed to configure Telegram webhook:', error));
} else {
  console.log('BOT_TOKEN is not set; web app is running without the Telegram bot.');
}

app.use(express.static(path.join(__dirname, 'public')));

app.get('/health', (_req, res) => res.status(200).send('ok'));

const server = app.listen(port, () => {
  console.log(`Web app listening on ${port}`);
});

function shutdown() {
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(0), 5000).unref();
}

process.once('SIGINT', shutdown);
process.once('SIGTERM', shutdown);
