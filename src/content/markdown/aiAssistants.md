<auro-header level="1">Using Auro with AI assistants</auro-header>

AI assistants that write Auro markup from memory often get tag names, attributes, and events wrong. Auro's command-line tool, <auro-hyperlink href="https://www.npmjs.com/package/@aurodesignsystem/auro-cli" target="_blank">auro-cli</auro-hyperlink>, gives assistants and editors the real API for the Auro components your app has installed, read from each component's Custom Elements Manifest.

Use `auro init` in any app that uses Auro. The other commands on this page help when you can't run `auro init`, or when you need one component's API mid-task.

To see it working before you set up your own app, try the <auro-hyperlink href="/getting-started/developers/ai-demo" relative>AI tooling demo</auro-hyperlink>. It's a 45-minute, hands-on walkthrough with two small apps you can download, React and Svelte, that shows what `auro init` changes for TypeScript, VS Code, and an AI assistant.

<auro-header level="2">Set up your app with auro init</auro-header>

Run these commands from the root of your app, after you install your Auro components:

```bash
npm install --save-dev @aurodesignsystem/auro-cli
npx auro init
```

`auro init` finds the Auro components in `node_modules`, works out the tag name your app registers for each one, and writes the files below. On the first run it asks which tag prefix to use for components your app doesn't register yet. To skip the prompt, pass `--prefix`:

```bash
npx auro init --prefix myapp-
```

Commit the files it writes, so your team and CI get the same results:

```bash
git add AGENTS.md CLAUDE.md auro.config.json auro-types .vscode .gitignore tsconfig*.json
```

Run `npx auro init` again after you add or upgrade an Auro package.

<auro-header level="3">Files it writes</auro-header>

| File | What it's for |
| --- | --- |
| `AGENTS.md` | Grounding for AI assistants: Auro coding rules, then each installed component's tag, how to import and register it, and its API. If the file already exists, `auro init` adds an Auro section between markers and leaves the rest alone. |
| `CLAUDE.md` | Points Claude Code at `AGENTS.md`. An existing file gets the same Auro section. |
| `auro.config.json` | Records each component's tag and your editor choices, so later runs and CI give the same result without prompting. |
| `.vscode/auro.html-custom-data.json` | VS Code completion and hover for Auro tags and attributes. Written when the project has a `.vscode/` folder. |
| `.vscode/auro.code-snippets` | Snippets for each component's CSS `::part()` names. Written when the project has a `.vscode/` folder. |
| `auro-types/auro-jsx.d.ts` | JSX types for React, Preact and Solid, so TypeScript checks Auro attributes and values. |
| `auro-types/auro-svelte.d.ts` | Svelte types, so `svelte-check` checks Auro attributes and values. |
| `auro-types/auro-elements.d.ts` | Types `document.querySelector('myapp-button')` as the component's class. Written with the JSX or Svelte types. |

`auro init` also adds `auro-types` to your TypeScript config when it needs to, and adds `.gitignore` entries if git would ignore a file it wrote. In an app created from one of Vite's TypeScript templates, the entry goes in `tsconfig.app.json`.

<auro-header level="3">Options</auro-header>

| Option | What it does |
| --- | --- |
| `--prefix <prefix>` | Tag prefix for components your app doesn't already register. |
| `--non-interactive` | Never prompt. Needs `--prefix` when a tag can't be worked out otherwise. On automatically in CI or when stdin isn't a terminal. |
| `--yes` | Same as `--non-interactive`, and also fixes `.gitignore` without asking. |
| `--offline` | Skip the check for newer component releases, so the run makes no network calls. |
| `--vscode`, `--jsx`, `--svelte`, `--css-snippets` | Turn an editor target on. Use the `--no-` form, such as `--no-jsx`, to turn one off. |
| `--reset` | Remove everything earlier `auro init` runs added. |

<auro-header level="3">Framework support</auro-header>

- **React, Preact, and Solid 1.x and 2.0:** AI grounding, VS Code completion, and JSX types. Solid 2.0 needs auro-cli 5.8.1 or later.
- **Svelte:** AI grounding, VS Code completion, and Svelte types. `AGENTS.md` also explains Svelte's accessibility warnings on Auro elements.
- **Vue and plain HTML:** AI grounding and VS Code completion. Type generation for Vue isn't available yet.

<auro-header level="2">Ground an assistant without auro init</auro-header>

These commands work in any folder. `auro context` and `auro component` read the installed version's manifest for components in the current project, and the latest published release for anything else. `auro cem` always uses the latest published releases.

| Command | Use it to |
| --- | --- |
| `npx auro context` | Print an overview of Auro for an AI chat: the component list, packages, coding rules and usage patterns. Add `--output AURO_CONTEXT.md` to write it to a file. |
| `npx auro component <name>` | Look up one component's attributes, properties, methods, slots, events and CSS parts. Add `--json` for output an assistant can read in a tool call, or `--tag <version>` for a specific release. |
| `npx auro cem` | Merge every published component's manifest into one file, for tools that need the whole API. |

If you haven't installed auro-cli, run any command with `npx --package=@aurodesignsystem/auro-cli auro <command>`.

Web-based assistants can also read <auro-hyperlink href="https://auro.alaskaair.com/llms.txt" target="_blank">llms.txt</auro-hyperlink>, an index of this site written for AI tools.

<auro-header level="2">For component authors: auro cem-check</auro-header>

Everything above is generated from each component's Custom Elements Manifest, so a manifest error reaches every app that uses the component. `auro cem-check` checks a component's manifest in its own repo, before release:

```bash
npx auro cem-check
npx auro cem-check --strict
```

It reports errors, such as types that aren't valid TypeScript, and warnings, such as missing descriptions or custom events with no detail type. It also builds the JSX and Svelte types `auro init` would write and compiles them. `--strict` fails the check on warnings as well as errors, and `--json` writes the findings as JSON.

For every option, see the <auro-hyperlink href="https://github.com/AlaskaAirlines/auro-cli#readme" target="_blank">auro-cli README</auro-hyperlink>.
