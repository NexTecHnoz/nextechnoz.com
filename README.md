# nextechnoz.com

Static site styled as a macOS desktop running FileMaker's Script Workspace.

- `index.html`, `404.html` - the pages (plain HTML)
- `js/main.js` - section switching, search, draggable windows, dark mode, HTML editor
- `js/tailwind.config.js` - Tailwind config (the npm scripts pass it with `-c`)
- `src/input.css` - custom CSS + Tailwind directives; compiled to `css/style.css`
- `images/` - original site assets; `img/` - assets used by the current design

## Editing

```bash
npm run tailwind   # rebuild CSS on every save while you work
npm run build      # one-off minified CSS build (run before committing)
```

Pushing to `main` deploys the whole repo to GitHub Pages (`.github/workflows/static.yml`).
