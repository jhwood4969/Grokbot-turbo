# GROKBOT TURBO

Secure Grok / multi-provider chat project.

## Setup

1. Copy the environment template:
   ```bash
   cp .env.example .env
   ```
2. Edit `.env` and add your real `XAI_API_KEY` (from https://console.x.ai).
3. Never commit `.env`.

## Grok CLI

The official Grok CLI is installed in this environment:

```bash
grok --version
```

## Notes

- Secrets stay in environment variables only.
- `.gitignore` already blocks `.env` and sensitive files.
