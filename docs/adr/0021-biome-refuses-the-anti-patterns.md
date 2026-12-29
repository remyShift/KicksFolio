# Biome refuses the anti-patterns

ESLint checked the imports, the raw colors, the hooks of React and the recommended rules of TypeScript. The habits we care about, such as short functions, named numbers, no boolean flag, no chain of conditions and no singleton, were left to reviews.

Biome replaces it, for the app and the server. Its own rules cover most of these habits. What they do not cover is in `lint/rules/`, as plugins of Biome written in JavaScript, next to the import and color rules that were already ours. Each rule is an error, and `lint/craft.test.js` gives an example that it refuses and one that it accepts. The same command runs when Claude edits a file, before a commit and in CI.

## Considered Options

- **ESLint with `eslint-plugin-sonarjs` and `eslint-plugin-clean-code`:** rejected. The idea of several rules comes from them, but some go against this code: `clean-code` refuses to return `null`, which our ports do on purpose, and asks for a single assertion per test.
- **Biome with GritQL plugins:** rejected. A pattern sees the shape of the code, while our rules need to know which file it is in, what a name refers to and who calls it.
- **Biome for the usual rules, ESLint for ours:** rejected. Two tools, two configurations and two kinds of suppression for one job.
- **Biome instead of Prettier too:** left for later. Only a dozen files would change, but the order of the imports has to be written again in its terms.

## Consequences

- The JavaScript plugins of Biome are a preview, and a small update may break them. `@biomejs/biome` and `@biomejs/runtime` are pinned to the same exact version, and `lint/craft.test.js` says whether an update keeps the rules working.
- A plugin cannot import the modules of Node. `lint/import-path.js` follows the relative imports, and the size of a slice is checked by a test instead of a rule.
- `useReactCompiler` replaces the rules of `eslint-plugin-react-hooks` that come from the compiler. It is a nursery rule, which Biome may still change.
- Some smells stay with the review, since no rule sees them well: feature envy, shotgun surgery, and ids passed as plain strings, where two can be swapped.
