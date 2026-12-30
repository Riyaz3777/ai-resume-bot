# AI Resume Analyzer (Telegram bot)
Rule-based ATS score plus AI analysis, 3 suggestions and certification ideas.

## Setup (Node.js 20.19 or newer)
1. In Telegram, open @BotFather, send /newbot and copy the token.
2. Create a Gemini API key at https://aistudio.google.com/apikey
3. `npm ci`
4. Copy `.env.example` to `.env` (Windows: `copy .env.example .env`) and fill in both values.
5. `npm test`, then `npm start`
6. In your bot: /start, paste the job description, send resumes. /newjd starts over, /rank compares resumes.

## Files
- `bot.js` Telegram messages and file reading
- `rules.js` skills, score and fallback feedback
- `ai.js` personal-detail removal and Gemini call
- `report.js` combines both
- `test.js` offline checks

## Limits
- The score is this project's own estimate, not a real company ATS.
- Only skills listed in `rules.js` are recognised; add more there.
- Personal-detail removal is best effort. Test with sample resumes on the free tier.
- The job description is kept in memory and is lost on restart.
- Model names and free limits change. If AI is unavailable, check `GEMINI_MODEL`.
