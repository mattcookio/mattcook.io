# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Product Purpose

Matt Cook's personal homepage introduces him as a software engineer and musician rooted in Kansas City, with direct contact links.

## Capabilities and Constraints

SvelteKit with static output. Email, GitHub, LinkedIn links. A programmatic pixel portrait based on the original reference, with occasional blinking and reduced-motion support. User selected Small Talk as the sole design. No résumé, projects, or gallery. The portrait becomes the head of a snake that collects the homepage intro one word at a time. Deployment to GitHub Pages was explicitly authorized by the user after approving the final design.

## Brand Commitments

Minimal, typography-heavy, dark, personal. Copy: “I care about people, thoughtful software, and good music.”

## Evidence on Hand

static/me.png is the original portrait reference. src/lib/portrait-pixels.ts contains its fixed pixel-grid interpretation. scripts/pixel-portrait.py reproduces it.

## Unpublished additions

User requested a blog in this repository without deployment. Notes supports Markdown posts and draft exclusion. Its pages are parked in src/unpublished/notes and are excluded from deployment. The homepage has no Notes link or shortcut. The pixel-face favicon ships with the homepage.
