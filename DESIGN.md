# Design

Selected direction: Small Talk. Dark, centered, minimal personal homepage with Geist typography. A randomly blinking programmatic pixel portrait (90×111 CSS pixels), heading, short personal introduction, and Email/GitHub/LinkedIn links. Content ends at the links. No additional sections, footer, gallery, résumé, projects, or hover transformations. Desktop text measure is 640px; mobile stacks naturally with 23px gutters. Respect reduced motion for blinking.

The homepage is vertically centered using a minimum viewport-height flex layout with 48px vertical padding; short screens expand and scroll naturally.

Arrow keys start Word Snake in the homepage layout. The portrait glides at full size from its usual spot and turns to face its direction of travel and the greeting and bio disappear while keeping their space. One apple carries the next word, and the portrait tilts and opens its mouth as it approaches. The word disappears through the mouth opening before joining the trail and increasing its speed. The full viewport is playable, and the snake moves faster as the viewport grows beyond 1,280 pixels on its longest side. Words rotate to follow the trail. A collision with the body or the viewport edge ends the round. Hitting the body highlights the word and sends out a brief burst of pixels. The contact links stay in place. The portrait button also starts the game, touch screens get direction buttons, and Escape restores the intro.

Notes remains unpublished. Its pages live in src/unpublished/notes, outside the active routes; the homepage has no Notes link or keyboard shortcut. Markdown posts and mdsvex support remain in the repository for future use. The favicon uses the portrait pixel grid, as SVG with PNG fallback.
