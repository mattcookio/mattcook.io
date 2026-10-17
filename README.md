# Personal Site

## Tech Stack

- **Framework:** [SvelteKit](https://kit.svelte.dev/) (using Svelte 5)
- **Styling:** [Tailwind CSS v4](https://tailwindcss.com/) (using CSS-first configuration in `src/app.css`)
- **Deployment:** GitHub Pages with `@sveltejs/adapter-static`

## Development

1.  **Clone the repository:**
    ```bash
    git clone git@github.com:mattcookio/mattcook.io.git
    cd mattcook.io
    ```
2.  **Install dependencies:**
    ```bash
    npm install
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

The live site is available at: [https://mattcookio.github.io/mattcook.io/](https://mattcookio.github.io/mattcook.io/)

## Notes (local development)

The blog lives at `/notes/`. Add posts as Markdown files in `src/content/notes/`:

```markdown
---
title: 'Your title'
date: '2026-10-17'
description: 'Optional short description.'
published: true
---

Your writing here.
```

The filename becomes the URL: `first-note.md` → `/notes/first-note/`. Posts appear newest first. Set `published: false` to keep a draft out of the index and public routes. Published posts are prerendered during the static build. Two clearly labeled sample posts are included for local layout review. Replace or remove them before publishing the blog.

The `feat/notes` branch contains the unpublished blog work. Pushing `main` deploys automatically; do not merge this branch until the blog is approved for deployment.

## Headless Ghost

The local Notes branch now supports Ghost as its content source. See [infra/ghost/README.md](infra/ghost/README.md) for the private exe.dev instance, protected credential locations, local SSH tunnel, Resend setup, and backups. With Ghost configured, Markdown samples are ignored; otherwise the file-based source remains available. The public blog and automatic rebuild trigger remain undeployed.
