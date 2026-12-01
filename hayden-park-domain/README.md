# Hayden Park — Writing Portfolio (Domain Deployment Package)

This folder is a complete, zero-dependency static website ready to publish to any custom domain.

## Fastest Ways to Publish to Your Custom Domain

### Option 1: Netlify Drop (No command line — ~2 minutes)
1. Go to https://app.netlify.com/drop in your browser.
2. Drag and drop this unzipped `hayden-park-domain` folder onto the page.
3. In Netlify, click **Domain management → Add a domain**, enter your custom domain, and point your domain registrar's DNS records to Netlify as prompted (automatic HTTPS SSL is included).

### Option 2: Cloudflare Pages
1. Open the Cloudflare Dashboard → **Workers & Pages → Create → Pages → Upload assets**.
2. Upload this `hayden-park-domain` folder and click **Deploy site**.
3. Under **Custom domains**, attach your domain.

### Option 3: Vercel or GitHub Pages
- **Vercel:** Run `npx vercel --prod` inside this folder (or import a GitHub repo containing these files) and add your domain under **Settings → Domains**.
- **GitHub Pages:** Push the contents of this folder to the root of a GitHub repository, enable **Settings → Pages**, and enter your custom domain.

## Included Structure
- `index.html` — Main portfolio markup, Open Graph metadata, and SVG monogram favicon
- `styles.css` — Layout, cardstock surfaces, debossed SVG filters, and print typography
- `fonts.css` & `fonts/` — Self-hosted `Anthropic Serif` (Display & Text), `Courier Prime`, `Pinyon Script`, `Archivo`, and `Barlow Condensed`
- `app.js` — Folder glide physics, audio synthesis, and curated writing excerpts
- `assets/` — Rotated photography, portrait, and seamless fibrous cardstock textures
