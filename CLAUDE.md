# google-doc-chatbot
A small Google Apps Script web app. `src/` is what gets pasted into script.new; everything else supports it.

- `npm start` runs the sample app in `demo/`, which loads the real files from `src/`.
- Run `npm test` before every commit. No dependencies to install.
- Tests load `src/Code.gs` with stand-ins for Google's services. They do not prove a real deployment works.
- Never commit an API key or a real Doc ID. Both belong in Script Properties.
- Keep it pasteable: one script file, one HTML file, no build step.
- Check prices, limits and model names on Google's live pages before changing them in the README.
