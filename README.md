# Arya Patel, portfolio

Live at [aryapatel-dev.vercel.app](https://aryapatel-dev.vercel.app).

The page is a fall through six small worlds. Each world has one law, and the law is what that software really does:

| World | Law |
|---|---|
| Argus | Nothing acts without a yes. |
| Caveman Code | Only what compiles has weight. |
| Sunday | Only one word has any force. |
| Twine | Attraction must be mutual. |
| Work | Cutting the wire changes nothing. |
| Open source | Small pushes bend big paths. |

Every law has a lever. Pull it and watch what happens without the law.
At the end, **Rewind my visit** plays everything you did backwards.

## How it works

- **React 19 and Vite.** The page is rendered to HTML at build time, so it is complete before any script runs, or with no script at all.
- **The name** is nine real letter shapes in a 3D box, drawn with three.js and React Three Fiber. planck does the physics, on a flat plane, so the name can always be rebuilt.
- **Each world is one small class.** Everything it knows is in one `Float32Array`. That is why it can be paused, tested and rewound.
- **Motion** moves the signs and the phone. Everything else is canvas and CSS.
- With reduced motion, or the Physics switch off, nothing moves by itself.

## Run it

```bash
npm install
npm run dev      # work on it
npm test         # the laws, tested
npm run build    # build and prerender into dist/
npm run preview  # look at the build, then: node tests/site.mjs
```

All the words are in `src/data/content.ts`.

## Credits

The typeface is [Anek Latin](https://github.com/EkType/Anek) by Ek Type, under the SIL Open Font License (`src/fonts/anek-latin-OFL.txt`).
