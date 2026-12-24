# Block Editor

React editor based on EmailBuilder.js, absorbed into `src/` — nothing imports `@usewaypoint/*` any
more.

Commands, run from the repository root:

```bash
npm run editor:dev        # Vite dev server on :5173 (also started by `gulp`)
npm run editor:build      # writes media/js/libraries/editor.min.js
npm run editor:test       # vitest
npm run editor:lint
npm run editor:typecheck
```

Architecture, storage model, build and known traps: **`BLOCK_EDITOR.md`** at the repository root.
