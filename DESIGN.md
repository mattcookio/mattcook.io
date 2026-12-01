# Design

Selected direction: Small Talk. Dark, centered, minimal personal homepage with Geist typography. A blinking programmatic pixel portrait (90×111 CSS pixels), heading, short personal introduction, and Email/GitHub/LinkedIn links. Content ends at the links. No additional sections, footer, gallery, résumé, projects, or hover transformations. Desktop text measure is 640px; mobile stacks naturally with 23px gutters. Respect reduced motion for blinking.

The homepage is vertically centered using a minimum viewport-height flex layout with 48px vertical padding; short screens expand and scroll naturally.

Arrow keys start Word Snake from the homepage. The greeting and bio give way to a dark grid with the pixel portrait as the head. One apple carries the next word, and each bite adds a labeled segment. The board wraps at its edges, and hitting the tail ends the round. Finishing reveals the reassembled intro beneath the completed snake. The portrait button also starts the game, touch screens get direction buttons, and Escape returns to the intro.

Notes remains unpublished. Its pages live in src/unpublished/notes, outside the active routes; the homepage has no Notes link or keyboard shortcut. Markdown posts and mdsvex support remain in the repository for future use. The favicon uses the portrait pixel grid, as SVG with PNG fallback.
