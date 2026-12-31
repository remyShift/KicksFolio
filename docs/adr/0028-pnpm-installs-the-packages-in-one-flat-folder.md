# pnpm installs the packages, in one flat folder

A hijacked package reaches a computer through its install script, or through a version published minutes ago. pnpm guards against both without any setting: a script runs only once the project allows it, and a version less than a day old is chosen only when no older one fits. The owner also prefers it to npm.

The app and the server stay two projects, each with its own lockfile and its own `pnpm-workspace.yaml`. The app keeps the flat `node_modules` that npm made (`nodeLinker: hoisted`), and the server has the strict one of pnpm, where a package only finds what it declares. The version of pnpm is in `packageManager`: another version of pnpm downloads that one and runs it.

## Considered Options

- **Staying on npm:** rejected. npm 12 refuses the install scripts too, but the npm that comes with Node 22 runs them, and the day before a new version has to be asked for.
- **The strict `node_modules` for the app too:** left for later. The types of Node, the preset of Jest and the JSX runtime of NativeWind are found only because npm put them at the top. Each can be declared or configured, but a native library may break in the same way, and only a build on each platform shows it.
- **One workspace for the app and the server:** rejected. They share source files, not packages, and Vercel installs the server alone.

## Consequences

- In the app, code can still import a package that `package.json` does not declare. `knip` refuses it in `src/` and `lint/`.
- A package that needs its install script stops the install until `allowBuilds` says yes or no. The two we have, `@parcel/watcher` and `esbuild`, are refused: their binaries come in packages of their own.
- `pnpm run` passes `--` on to the script. Arguments follow the name directly: `pnpm run e2e --device "iPhone Air"`.
