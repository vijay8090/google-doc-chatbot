# Google Doc chatbot

Turn one Google Doc into a chatbot that anyone with the link can ask. It runs on Google Apps Script and the free tier of the Gemini API, so there is no server to rent.

> **Status, 15 December 2026:** the sample app and its tests run on Node.js with stand-ins for Google's services. Gemini mode and a live Google deployment have not been tested yet.

From [@thearchitectslog](https://www.instagram.com/thearchitectslog/) (BUILD AI CHEAP).

## Try it now

**In your browser:** https://vijay8090.github.io/google-doc-chatbot/ (demo mode, nothing to install)

**On your computer:**

You need [Node.js](https://nodejs.org) 20 or newer. There is nothing else to install and no key is needed.

```sh
git clone https://github.com/vijay8090/google-doc-chatbot
cd google-doc-chatbot
npm start
```

Open http://localhost:3000. You get a sample shop FAQ you can edit, next to the working chatbot.

Without a key it runs in **demo mode**: there is no AI, it finds the matching line in the notes, and nothing you type leaves your browser. For real Gemini answers, start it with your own key:

```sh
GEMINI_API_KEY=your-key npm start
```

In Windows PowerShell: `$env:GEMINI_API_KEY="your-key"; npm start`

The sample runs the same `src/Code.gs` and `src/Index.html` that you put on Google below.

## Put it online with your own Google Doc

1. Write your questions and answers in a Google Doc. Copy the Doc ID: the part of its address between `/d/` and `/edit`.
2. Get an API key at [aistudio.google.com](https://aistudio.google.com).
3. Open [script.new](https://script.new). Replace the contents of `Code.gs` with [`src/Code.gs`](src/Code.gs). Add an HTML file named `Index` and paste in [`src/Index.html`](src/Index.html).
4. Open **Project Settings > Script Properties** and add `GEMINI_API_KEY` and `DOC_ID`.
5. Click **Deploy > New deployment > Web app**. Set it to run as you, and give access to anyone. Approve the permissions and share the link.

Changed the code later? Publish a new version from **Deploy > Manage deployments**. Changes to the Doc show up within about five minutes.

## Optional settings

| Script Property | Default | What it does |
|---|---|---|
| `MODEL` | `gemini-3.5-flash-lite` | Gemini model to use |
| `DAILY_LIMIT` | `200` | Questions answered per day, so one visitor can't use up your free quota |

## Before you share the link

- **Use public information only.** On the free tier, [Google can use what is sent](https://ai.google.dev/gemini-api/terms) to improve its products, and people may review it.
- **Who can use it.** The same terms require users to be 18 or older, and require the paid tier if you offer the app in the EEA, Switzerland or the UK.
- **Limits.** The free tier has rate limits. Check yours in AI Studio. The whole Doc is sent with each question, up to 60,000 characters.
- **Answers can be wrong.** The bot is told to use only your Doc, but check it with real questions first.
- **The script runs as you.** It asks for access to your Google Docs because it opens the Doc on your behalf. Read the code before you approve it.

If all your visitors have Google accounts, [sharing a Gemini Notebook](https://support.google.com/gemininotebook/answer/16322204) (formerly NotebookLM) is simpler.

## Cost

₹0 a month within the free tier, according to [Google's pricing page](https://ai.google.dev/gemini-api/docs/pricing) on 15 December 2026. Prices and limits change, so check before you rely on them.

## Develop

`npm test` runs the tests. They need no API key. The sample app lives in `demo/`.

MIT licence.
