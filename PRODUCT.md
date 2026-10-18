# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Product Purpose

Matt Cook's personal homepage introduces him as a software engineer and musician rooted in Kansas City, with direct contact links.

## Capabilities and Constraints

SvelteKit with static output. Email, GitHub, LinkedIn links. A programmatic pixel portrait based on the original reference, with occasional blinking and reduced-motion support. User selected Small Talk as the sole design. No résumé, projects, or gallery. The approved portrait includes a hover-driven carousel of miniature pixel bodies. Deployment to GitHub Pages was explicitly authorized by the user after approving the final design.

## Brand Commitments

Minimal, typography-heavy, dark, personal. Copy: “I care about people, thoughtful software, good music, and keeping a sense of humor along the way.”

## Evidence on Hand

static/me.png is the original portrait reference. src/lib/portrait-pixels.ts contains its fixed pixel-grid interpretation. scripts/pixel-portrait.py reproduces it.

The local homepage now adds a user-requested click-to-shuffle collection of ten pixel bodies, drawn programmatically in src/lib/body-pixels.ts. It reuses the existing head above miniature bodies, has no visible hint or tooltip, supports keyboard and touch, and respects reduced motion. No image generation or additional service is involved.

## Unpublished additions

User requested a blog in this repository without deployment. Notes supports Markdown posts and draft exclusion. Its pages are parked in src/unpublished/notes and are excluded from deployment. The homepage has no Notes link or shortcut. The pixel-face favicon and approved portrait carousel ship with the homepage.
