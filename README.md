# Developer portfolio

A responsive portfolio for remote engineering roles, freelance projects, and contracts. The site generates complete HTML pages with a small Node.js build and browser JavaScript for navigation and interactions.

## Run the project

Use a current Node.js installation. The project has no runtime package dependencies.

```sh
npm run dev
npm run build
npm run preview
```

The development command serves the project locally. The build command writes the deployable website to `dist/`. The preview command serves that build.

## Replace the content

Edit `src/data/site.mjs` for identity, availability, contact details, social links, services, and projects. The four initial projects are labeled illustrative examples. Replace their descriptions and images with your own work before presenting them as completed projects.

- Set `site.name`, `initials`, and the profile copy.
- Add `site.email` to enable the configured email contact path. Contact stays in draft mode while this field is empty.
- Add a full `site.siteUrl` for the final domain.
- Add the real GitHub and LinkedIn profile URLs.
- Set `site.resumeUrl` to a hosted résumé or a PDF added under `public/` when it is available.
- Replace the example project entries with verified work, personal contributions, and inspectable evidence.
- Add live product and repository links to each project's `liveUrl` and `repoUrl` fields.
- Set `site.isPlaceholder` to `false` when the portfolio is ready for search indexing.

Add screenshots to `public/assets/work/` and update each project's `image` and `imageAlt`. The initial SVG assets illustrate the intended screenshot placement. Keep UI screenshots readable at the size they appear and describe the useful part of each image in the alt text.

## Project structure

| Path | Purpose |
| --- | --- |
| `src/data/site.mjs` | Shared content and project configuration |
| `src/pages.mjs` | Page markup and route content |
| `src/styles.css` | Responsive layout, typography, and motion |
| `src/client.js` | Navigation and browser interactions |
| `public/assets/` | Screenshots, icons, and other public assets |
| `scripts/` | Static build, development, and preview commands |
| `dist/` | Generated pages ready to serve |

## Search and sharing

Page titles, descriptions, canonical URLs, social previews, and the sitemap derive from the configured content and domain. Check the generated output after setting the final domain. Replace illustrative work and complete identity details before enabling indexing.

The home page introduces the full-stack role. Service pages give WordPress, Shopify, SaaS, and application projects their own destination. Project pages provide directly shareable evidence for applications and client conversations.

## Add repository projects later

Supply the repositories you want to feature and identify your contribution to each. Add or replace entries in the `projects` array, then rebuild. Existing case-study pages use the same layout and content fields, so new projects can reuse the presentation.
