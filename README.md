# Telegram Mini App — heart.PROTOCOL_v2

This project recreates the flow shown in the reference video: a Telegram bot message with an **ОТКРЫТЬ** Mini App button, a minimal black terminal screen, and a multilingual love-message heart after pressing the red secret-message button.

## Required environment variables

- `BOT_TOKEN` — token from Telegram's @BotFather
- `APP_URL` — public HTTPS URL where this app is hosted
- `PORT` — optional; provided by the hosting platform

## Run locally

```bash
npm install
BOT_TOKEN="your-token" APP_URL="https://your-public-https-url" npm start
```

Open the bot in Telegram and send `/start`. The bot replies with the message and Mini App button.

## Deploy

Deploy this folder as a Node web service on a host that provides a public HTTPS URL. Set `BOT_TOKEN` and `APP_URL` as environment variables. Set `APP_URL` to the deployed service URL. Then open the bot and send `/start`.

Never share your bot token in chat or commit it to source control.
