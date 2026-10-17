# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Product Purpose

Matt Cook's personal homepage introduces him as a software engineer and musician rooted in Kansas City, with direct contact links.

## Capabilities and Constraints

SvelteKit with static output. Email, GitHub, LinkedIn links. A programmatic pixel portrait based on the original reference, with occasional blinking and reduced-motion support. User selected Small Talk as the sole design. No résumé, projects, gallery, or goose interactions. Deployment to GitHub Pages was explicitly authorized by the user after approving the final design.

## Brand Commitments

Minimal, typography-heavy, dark, personal. Copy: “I care about people, thoughtful software, good music, and keeping a sense of humor along the way.”

## Evidence on Hand

static/me.png is the original portrait reference. src/lib/portrait-pixels.ts contains its fixed pixel-grid interpretation. scripts/pixel-portrait.py reproduces it.

## Unpublished additions

User requested a blog in this repository without deployment. Notes supports Markdown posts and draft exclusion. It lives on feat/notes alongside the requested pixel-face favicon. The homepage on main is deployed separately.

Ghost is provisioned privately on mattcook-ghost.exe.xyz. Resend SMTP is configured. Local Notes can fetch published Ghost posts at build time, with file-based samples as the unconfigured fallback. Do not deploy the Notes branch or enable automatic public blog publishing without user approval.
