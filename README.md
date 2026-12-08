# Facet

Facet is a style template for one data grid shown three ways. It is a single React, TypeScript, and Vite page. The columns are drawn with SVG, with no 3D library.

The sample is 22 frames by 7 bands. Each value is a whole number from 0 to 12. The same grid is drawn as rotating columns, flat dots, and a terminal of characters.

Select a cell to open the chart. The chart has three views: Columns, Dots, and Terminal. Arrow keys move between cells. Enter cycles the view. Escape returns to the dot view, and from the dot view it closes the chart. In the column view, drag to rotate, or press `[` and `]`. The chart turns slowly on its own when the pointer is away and nothing is dragging, and it stops while you hover or turn it. In the terminal view, a button switches the characters between blocks and ASCII.

The page has six color schemes: Amber, Ember, Noir Red, Teal Amber, Cobalt Yellow, and Cobalt White. The color scheme and the terminal character set are kept in the browser.

![Rotating columns](docs/preview.gif)

![Terminal view](docs/preview-terminal.png)

![Column1 view](docs/column1.png)

![Column2 view](docs/column2.png)

![Column3 view](docs/column3.png)

![Column4 view](docs/column4.png)

![Column5 view](docs/column5.png)

## Change the data

Replace the matrix in `src/lib/sample.ts`. Rename the band labels in `src/lib/data.ts`. The grid size and the level range are `FRAMES`, `BANDS`, and `MAX_LEVEL` in `src/lib/grid.ts`. If the matrix changes size, keep those constants in step with it. Visible sentences live in `src/copy.ts`. Color schemes live in `src/lib/themes.ts`.

## Run it

Node.js 20.19+ or 22.12+.

```bash
npm install
npm run dev
npm run build
```

`npm run dev` starts the local page at http://localhost:5173. `npm run build` typechecks the project and writes the production build. `npm run contrast` checks text contrast in every color scheme.

## License

MIT
