# Personal Site

## Tech Stack

- **Framework:** [SvelteKit 3](https://svelte.dev/docs/kit) with Svelte 5
- **Styling:** [Tailwind CSS v4](https://tailwindcss.com/) (using CSS-first configuration in `src/app.css`)
- **Deployment:** GitHub Pages with `@sveltejs/adapter-static`

## Development

Use Node 24 (`nvm use` if you use nvm). Build configuration, including mdsvex, lives in `vite.config.ts`.

1.  **Clone the repository:**
    ```bash
    git clone git@github.com:mattcookio/mattcook.io.git
    cd mattcook.io
    ```
2.  **Install dependencies:**
    ```bash
    npm ci
    ```
3.  **Run the development server:**
    ```bash
    npm run dev
    ```
    Open [http://localhost:5173](http://localhost:5173) (or the specified port) in your browser.

## Building for Production

To create a production version suitable for static deployment:

```bash
npm run build
```

This will generate the static files in the `build/` directory using `@sveltejs/adapter-static`.

## Deployment

This site is automatically deployed to GitHub Pages on every push to the `main` branch via the GitHub Actions workflow defined in `.github/workflows/deploy.yml`.

The live site is available at: [https://mattcook.io/](https://mattcook.io/)

## Notes (local development)

Notes is hidden and excluded from the production site. Its page sources are parked in `src/unpublished/notes/`, and its posts stay in `src/content/notes/`. To enable the blog later, restore `NotesIndex.svelte` and `load-index.ts` as `src/routes/notes/+page.svelte` and `+page.server.ts`; restore `NotePost.svelte` and `load-note.ts` under `src/routes/notes/[slug]/` with the same page filenames, then restore the homepage link.

Post format:

```markdown
---
title: 'Your title'
date: '2026-10-17'
description: 'Optional short description.'
published: true
---

Your writing here.
```

The filename becomes the URL: `first-note.md` → `/notes/first-note/`. Posts appear newest first. Set `published: false` to keep a draft out of the index and public routes. When Notes is enabled, published posts are prerendered during the static build. Two clearly labeled sample posts are included for local layout review. Replace or remove them before publishing the blog.

### Images

Keep post images in `static/images/notes/`, optionally with a folder for each post. Reference them from Markdown using their public path:

```markdown
![A description of the image](/images/notes/first-note/photo.jpg)
```

### Components in Markdown

Posts use [mdsvex](https://mdsvex.pngwn.io/), which supports Svelte components inside `.md` files. This is the Svelte equivalent of MDX, which embeds React components. Put reusable components in `src/lib/components/` and import them at the start of a post, after its frontmatter:

```markdown
---
title: 'A note with a component'
date: '2026-10-17'
published: false
---

<script>
  import PixelPortrait from '#lib/components/PixelPortrait.svelte';
</script>

Regular Markdown goes here.

<PixelPortrait />
```

After enabling Notes, preview with `npm run dev` and check the static build with `npm run build`. Drafts are excluded from the site, including local previews; temporarily set `published: true` to preview a post, then restore `false` before committing a draft.

Pushing `main` deploys the homepage automatically. Keep Notes outside the active routes until it is approved for publication.
