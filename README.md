# Carry — Memories worth keeping

Carry is a React + Vite memory-card creator. It includes:
- Year-in-memories and one-moment card flows
- Greeting-card creation
- Theme selection and live card preview
- Photo placement/editing in the card preview
- Light/dark appearance support and decorative effects
- Carry writing helper powered by the Google Gemini API through a local Express backend

## Requirements
- Node.js 18 or newer (a current LTS release is recommended)
- npm
- A Google AI Studio API key for the optional Carry writing helper

## 1. Install dependencies

Open PowerShell in the folder that contains this README and `package.json`:

```powershell
npm install
```

## 2. Configure Gemini (optional, for Carry AI)

1. Have a parent/guardian help manage the Google account, API key, account terms, and any billing settings.
2. Create an API key in Google AI Studio.
3. In this project folder, copy `.env.example` to a new file named `.env`.
4. Open `.env` and replace `replace_with_your_key` with the key from AI Studio.
5. Keep `.env` private. Do not paste the key into chat, React files, screenshots, or GitHub.
6. If the model shown in your AI Studio account differs, update `GEMINI_MODEL` to an available model name from AI Studio.

Example `.env`:

```dotenv
GEMINI_API_KEY=your_actual_key_goes_here
GEMINI_MODEL=gemini-2.5-flash
PORT=3001
```

The key is read only by `server/index.js`. The browser calls the local `/api/carry` endpoint and never receives the key.

## 3. Start Carry

Keep two PowerShell windows open, both in this project folder.

**Terminal 1 — backend:**

```powershell
npm run server
```

**Terminal 2 — website:**

```powershell
npm run dev
```

Open the local URL Vite prints (usually `http://localhost:5173/`).

To check the backend, open `http://localhost:3001/api/health`. If the key is configured, the response should include `"aiConfigured":true`.

## 4. Build check

```powershell
npm run build
```

## Troubleshooting

- **`npm` is not recognised:** install Node.js LTS, reopen PowerShell, then check `node -v` and `npm -v`.
- **Carry says it is not configured:** check that `.env` is in the same folder as `package.json`, that the variable is exactly `GEMINI_API_KEY`, then restart `npm run server`.
- **Model not found / unsupported:** change `GEMINI_MODEL` to a model name currently offered in your AI Studio account, then restart the backend.
- **Quota or rate limit:** the free tier has usage limits that can change; wait and try later or check the limits shown in AI Studio. Do not assume it is unlimited.
- **Website opens but Carry cannot respond:** make sure the backend terminal is still running on port 3001.

## Privacy notes

The app sends only the text typed into Carry and the selected writing tone to the backend for rewriting. It does not send card photos to Gemini through this endpoint. Avoid entering passwords, addresses, contact details, or other sensitive information. Review Google's current API terms and data-use settings before using the API.
