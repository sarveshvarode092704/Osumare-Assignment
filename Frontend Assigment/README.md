# Osumare Real Estate Landing Page (Folder 1)

Responsive landing page built with semantic HTML5, modern CSS3, and vanilla JavaScript based on the provided Figma design.

## Structure

```text
Folder 1/
├── index.html
├── css/
│   └── styles.css
├── js/
│   └── main.js
├── assets/
│   ├── images/
│   │   └── tabish-portrait.jpg
│   └── illustrations/
│       └── *.svg
└── README.md
```

## Implemented Highlights
- **Responsive layout**: Desktop (`1440px` reference grid), tablet (`<= 1024px`), and mobile (`<= 640px`) breakpoints.
- **Accessibility**: Skip link, semantic landmarks (`header`, `main`, `section`, `footer`), proper heading order (`h1` -> `h2` -> `h3`), accessible FAQ accordion (`aria-expanded`, `aria-controls`), modal keyboard escape handling, `:focus-visible` outlines, and `prefers-reduced-motion` support.
- **Performance**: Deferred JavaScript (`defer`), `loading="lazy"` and explicit `width`/`height` attributes on below-the-fold images, and lightweight SVG vector assets.
- **Interactive UI**: FAQ accordion toggle, testimonial carousel controls, video preview modal, and client-side contact form validation.

## Viewing Locally
Open `Folder 1/index.html` directly in any modern browser, or serve it with a static HTTP server:

```bash
npx serve "Folder 1"
```
