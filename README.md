# When

When is a no-code builder for personal on-chain automations on Reactive Omni. The current milestone is a testnet feasibility spike.

## Getting Started

Use the Node version in `.node-version`, the pnpm version in `package.json`, and Foundry v1.8.1.

```bash
pnpm install --frozen-lockfile
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

The Next.js starter is under `src/app/`.

## Local checks

```sh
pnpm typecheck
pnpm lint
pnpm build
pnpm test
```

See the [task board](context/current-feature.md) for the spike status and [technical decisions](context/technical-decisions.md) for network evidence.
