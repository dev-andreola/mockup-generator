# Mockup Generator

Generate device mockups from any website URL. Enter a link, pick a device, and download a screenshot composited into a realistic device frame.

## Devices

- iPhone XR
- iPad Pro 13"
- MacBook Air 13"

## Setup

```bash
bun install
bunx playwright install chromium
```

## Development

```bash
bun dev
```

Open [http://localhost:3000](http://localhost:3000).

## Stack

- Next.js 16 + React 19
- Playwright (headless Chrome for screenshots)
- Sharp (image compositing)
- Tailwind CSS 4
