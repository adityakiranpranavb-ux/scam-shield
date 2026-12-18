# Scam Shield AI

A responsive, dark-themed frontend foundation for a digital fraud awareness and security platform. The current milestone is a framework-free interface; it does not scan, monitor, or protect devices and accounts.

## Run locally

Open `index.html` with the VS Code Live Server extension, or open the file directly in a modern browser. The page has no build step, external runtime requests, or package dependencies.

## Project structure

```text
SCAM-SHIELD-AI/
├── index.html
├── style.css
├── assets/
│   └── logo/
│       └── scam-shield-symbol.png
├── js/
│   └── script.js
├── .github/
│   └── workflows/
│       └── pages.yml
├── .vscode/
│   ├── launch.json
│   ├── settings.json
│   └── tasks.json
└── README.md
```

The homepage keeps presentation in HTML/CSS and small interface interactions in `js/script.js`. The supplied emblem is stored locally in `assets/logo/`; the page does not load external assets. The responsive navigation links to sections on this page rather than to unfinished placeholder routes.

## Open in Chrome from VS Code

- Open the project folder in VS Code so its `.vscode` launch settings are loaded.
- Press **Ctrl+F5** and choose **Scam Shield AI (Chrome)**. The included launch configuration starts a local static server on `http://127.0.0.1:5501/index.html` and opens a normal Chrome browser window without attaching the debugger. The Python launcher (`py`) must be available.
- Alternatively, use **Go Live** if the Live Server extension is installed. This workspace configures Live Server to use port `5502`.
- Do not use the old `localhost:9222` attach target; that is a browser-debugging port, not the website address.

## Publish a shareable website with GitHub Pages

1. In the public repository `adityakiranpranavb-ux/scam-shield`, open **Settings → Pages** and set the source to **GitHub Actions**.
2. Open **Actions** and wait for **Deploy Scam Shield AI to GitHub Pages** to finish.
3. The shareable URL is `https://adityakiranpranavb-ux.github.io/scam-shield/`. GitHub serves `index.html` automatically, so the address does not need to end in `/index.html`.

When published, the repository and site will be public. A custom `.ai` domain requires purchasing and configuring a domain separately.

## Current interface

- Responsive homepage, section navigation, and mobile menu.
- Dark high-contrast visual system, gently flowing ambient backgrounds, a cursor spotlight on empty areas, and reduced-motion-aware effects.
- Dashboard-style overview that clearly identifies preview and disconnected states.
- Six keyboard-accessible security tool previews with informational notices only.
- FRIDAY scripted demo for everyday planning, temporary task-list commands, Java/DBMS/OOSD study prompts, and basic online-safety questions, with typed and voice input.
- Clearly labeled illustrative activity entries.
- Keyboard focus styles, skip link, reduced-motion support, and accessible status messaging.

## FRIDAY integration

By default, FRIDAY responds to selected greetings, planning and wellbeing prompts, common Java/DBMS/OOSD concepts, and scam-safety questions using built-in rules. It can simulate adding, listing, and completing tasks with commands such as `add task: finish Java practical`, `show my tasks`, and `mark Java practical done`. The task list exists only in page memory, clears when the page reloads, and does not create real reminders or calendar events.

This is a local scripted demonstration, not an AI model, live analysis, or security scan; messages stay in the browser. Its answers are limited to the topics covered by its rules and should not be treated as guaranteed or authoritative. The microphone listens for one utterance and submits its transcript automatically.

Spoken replies are enabled by default and can be turned off. The voice selector lists voices supplied by the browser/operating system and prefers a male-named English voice when available; the actual voice and perceived gender vary by device. Voice identity is not checked.

To connect a future service, set a same-origin API endpoint in the `data-friday-api` attribute on `<body>`. The frontend sends JSON in the form `{ "message": "..." }` and expects `{ "reply": "..." }`. Implement the endpoint on a backend and keep provider credentials there; never put API keys in browser code.

Voice dictation requires browser support and microphone permission. Speech recognition transcribes speech; it does not identify or authenticate the speaker, and the browser may process audio using its own speech service. Spoken replies use voices available from the browser/operating system. The app prefers a likely English male-named voice when one is available, but voice names, perceived age/gender, and quality cannot be guaranteed consistently across devices.

## Planned architecture

The frontend is intentionally independent of a backend. A future versioned API can be implemented in Python/Flask with reusable services, SQLite persistence where appropriate, and separately evaluated AI/ML analysis components. The same API can later support a mobile client. No backend, account system, scanner, AI model, or monitoring service is included in this milestone.
