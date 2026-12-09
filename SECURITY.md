# Security Policy

## Supported Scope

Security reports apply to the active `main` branch of [`manthanbonde/DAYORA-Project`](https://github.com/manthanbonde/DAYORA-Project), including:
- Frontend application (`src/`, `public/`)
- Cloudflare Worker backend (`worker/`)
- Local Node.js development server (`server.mjs`, `server-web-search.mjs`)

---

## Reporting a Vulnerability

**Please do not report security vulnerabilities, exposed credentials, or exploit details in public GitHub Issues or Pull Requests.**

To report a security issue responsibly:
1. Use GitHub's **Private Vulnerability Reporting** feature under the repository's **Security** tab (**Report a vulnerability**), if enabled on the repository.
2. If private vulnerability reporting is not enabled, open a brief public issue asking the maintainer how to share sensitive details privately—without including tokens, payloads, or exploit steps in the issue body.

Please include in a private report:
- A clear description of the issue and affected files or endpoints
- Minimal steps to reproduce
- Potential impact and any suggested remediation

---

## Secret Management & Contributor Hygiene

- **Never commit secrets:** `.env`, `.env.*`, `.dev.vars`, and `.wrangler/` are ignored in `.gitignore`. Always use `.dev.vars.example` as a blank template.
- **Public vs. Private Keys:** Only `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY` are served to the browser via `/api/auth/config`. Private AI/search keys (`GEMINI_API_KEY`, `OPENAI_API_KEY`, `OPENROUTER_API_KEY`, `TASKY_API_KEY`, `BRAVE_SEARCH_API_KEY`) must stay strictly in local `.env`/`.dev.vars` or Cloudflare Worker secrets (`npx wrangler secret put ...`).
- **Sanitizing Logs:** Before attaching terminal logs or screenshots to an issue or PR, remove any tokens, cookies, email addresses, or personal study data.
- **Markdown & HTML Safety:** AI responses rendered by Tasky pass through `DOMPurify` (`src/tasky/tasky-markdown.ts`); preserve sanitization on any new HTML rendering paths.
