<auro-header level="1">Try Auro's AI tooling yourself</auro-header>

This walkthrough shows, hands-on, what Auro's AI tooling gives a team that
builds apps with Auro components. You run one command in a small app, then see
how it changes what TypeScript, VS Code and an AI coding assistant know about
Auro.

It takes about 45 minutes. Part 7 is optional. For a reference to the
commands and the files they write, see
<auro-hyperlink href="/getting-started/developers/ai-assistants" relative>Using Auro with AI assistants</auro-hyperlink>.

<auro-header level="2">Download the demo</auro-header>

<auro-hyperlink href="/downloads/auro-ai-tooling-demo.zip" download>Download auro-ai-tooling-demo.zip</auro-hyperlink> (3 MB)

Unzip it anywhere. It creates an `auro-ai-tooling-demo` folder, which holds
the two apps and a copy of this walkthrough. You'll work in two small apps in
that folder:

| App | Stack | What it shows |
| --- | --- | --- |
| `react-ts/` | React 19, TypeScript, Vite | A flight-search form, JSX types, and a file of typical AI mistakes |
| `svelte-ts/` | Svelte 5, TypeScript, Vite | A seat-request form and Svelte types |

Both apps register Auro components under their own `demo-` prefix (for
example `<demo-button>` instead of `<auro-button>`), as many real apps do.

Each app starts the way a real project does before its first `auro init`, and
each is a local git repository, so you can put it back at the end. See
Start over, at the end of this page.

<auro-header level="2">What you need</auro-header>

- **Node 20 or later**, **git** and **VS Code**.
- **For Part 6:** an AI coding assistant that can edit files in your project:
  GitHub Copilot Chat in **Agent** mode, or Claude Code.

<auro-header level="2">Set up (5 min)</auro-header>

1. **Install both apps.** From the `auro-ai-tooling-demo` folder:

   ```bash
   cd react-ts && npm install && cd ..
   cd svelte-ts && npm install && cd ..
   ```

2. **Open `react-ts/` as its own VS Code window.** Not the
   `auro-ai-tooling-demo` folder:

   ```bash
   code react-ts
   ```

   Or use **File > Open Folder** and choose `react-ts/`. Use this window for
   Parts 1 to 6. Two things depend on it:

   - VS Code only reads the editor files `auro init` writes (CSS snippets and
     HTML completion data) from the `.vscode/` folder of the folder you
     opened.
   - An AI assistant works on the folder that's open. This walkthrough
     describes the answers Part 6 expects, so keep it out of the assistant's
     reach.

   If VS Code was already open while you installed, run **Developer: Reload
   Window** from the Command Palette (**Cmd+Shift+P**, or **Ctrl+Shift+P** on
   Windows). Otherwise it may keep showing stale errors such as "This JSX tag
   requires the module path 'react/jsx-runtime' to exist".

Run every command in Parts 1 to 6 in the terminal of the `react-ts/` window.

<auro-header level="2">Part 1: The problem (5 min)</auro-header>

AI assistants that write Auro markup from memory produce code that looks right
and isn't. `react-ts/mistakes/Mistakes.tsx`
holds six typical examples. Open it. Each line has a comment explaining what's
wrong:

- an invented `danger` button variant
- a `label` attribute on the input, which really takes its label in a slot
- a select size that doesn't exist
- a `<demo-textarea>`, a component Auro doesn't have
- a React `onToggle` handler, which never fires on a custom element
- `checked="yes"` on a checkbox, which takes a boolean

Now look at how the editor treats them: every tag is underlined, the correct
ones too. Run the check:

```bash
npm run demo:mistakes
```

**You should see** 8 errors, all of this kind:

```text
Property 'demo-button' does not exist on type 'JSX.IntrinsicElements'.
```

The rest of the app fails the same way: `npm run typecheck` reports 28 errors.

**Why it matters.** TypeScript doesn't know Auro's tags, so it rejects all of
them, right and wrong alike. Teams usually silence that with a catch-all
declaration that accepts any tag with any attributes. After that, every
mistake in this file compiles, and you find out in the browser.

<auro-header level="2">Part 2: Run auro init (5 min)</auro-header>

Open `react-ts/src/auro.ts` first. It imports Auro
components and registers each one under a `demo-` tag. `auro init` reads these
calls. Then run:

```bash
npx auro init
```

It asks seven questions. **Press Enter at each one** to take the default:

1. **Use the detected prefix 'demo-'** for the components the app hasn't
   registered yet? Yes. It found `demo-` in the `register()` calls.
2. **Define a custom tag name** for any installed component? No.
3. **Generate VS Code HTML custom-data?** Yes: completion and hover in plain
   `.html` files.
4. **Generate JSX/React type declarations?** Yes: the types for `.tsx` files.
5. **Generate Svelte type declarations?** No. This is a React app, so the
   default is no.
6. **Generate CSS ::part() snippets?** Yes: snippets for styling a
   component's parts.
7. **Add entries to .gitignore so these files stay tracked?** Yes. A red
   banner comes first, saying "3 file(s) auro init wrote are git-ignored and
   won't be committed". That's expected: a new Vite app ignores the `.vscode/`
   folder, and answering yes fixes it.

**You should see:**

- "Detected 16 installed component(s)": everything in auro-button,
  auro-dialog and auro-formkit, at the installed versions.
- A line listing the installed components the app doesn't use yet, such as
  `<demo-checkbox-group>`. That's information, not a warning.
- "Un-ignored 3 file(s) in .gitignore".

Your answers are saved in `auro.config.json`, so later runs don't ask again.

Run `git status` to see what it wrote: new `AGENTS.md`, `CLAUDE.md`,
`auro.config.json`, `auro-types/` and three `.vscode/` files, plus small edits
to `tsconfig.json` and `.gitignore`. Part 3 goes through each one.

Finally, run **TypeScript: Restart TS Server** from the Command Palette, so the
editor loads the new types. Switch back to `Mistakes.tsx`: the blanket errors
are gone, and only the six real mistakes are underlined.

<auro-header level="2">Part 3: What auro init wrote (10 min)</auro-header>

Everything was generated from the manifests of the Auro packages the app has
installed, so it matches the installed versions. All of it is meant to be
committed, so every teammate and every CI run gets the same files.

<auro-header level="3">For AI assistants</auro-header>

Open `react-ts/AGENTS.md`. It has three parts:

- **Coding rules:** use Auro tags instead of plain HTML, import and register
  each component, put content in named slots, use design tokens.
- **An Installed Components table:** one row per component, with the app's
  own `demo-` tag, the class, the import path, the installed version, a
  **Lookup** name and a one-line summary. Find `demo-counter`: its import comes
  from auro-formkit, and its lookup name is `counter`.
- **Looking up a component's API:** how an assistant gets a component's full
  API when it needs it.

Try the lookup it describes:

```bash
npx auro component counter
```

It prints the counter's attributes with their allowed values and defaults,
its methods, slots, events and CSS parts, read from the installed package. The
output uses the default `auro-counter` tag. In this app the tag is
`demo-counter`, and `AGENTS.md` tells the assistant to use the table's tag.

`react-ts/CLAUDE.md` contains only `@AGENTS.md`. Claude
Code reads `CLAUDE.md`, while Copilot, Cursor and other assistants read
`AGENTS.md`, so they all get the same guide from one file. In a project that
already has either file, `auro init` adds a marked section and leaves the
rest alone.

<auro-header level="3">For TypeScript</auro-header>

- **`auro-types/auro-jsx.d.ts`** describes each `demo-` tag as a JSX element:
  its attributes, the values each one allows, and the events it fires. It
  covers React, Preact, Qwik and Solid.
- **`auro-types/auro-elements.d.ts`** maps each tag to its class, so
  `document.querySelector('demo-select')` returns a typed select instead of a
  generic element.
- **`tsconfig.json`** gets `auro-types` added to its `include` list. Run
  `git diff tsconfig.json` to see that it's a one-line change.

<auro-header level="3">For the editor</auro-header>

- **`.vscode/auro.html-custom-data.json`** gives completion and hover for Auro
  tags in plain `.html` files, which TypeScript doesn't check.
  `.vscode/settings.json` points VS Code at it.
- **`.vscode/auro.code-snippets`** adds a CSS snippet per component for
  styling its parts with `::part()`. Part 5 uses it.

<auro-header level="3">For the team</auro-header>

- **`auro.config.json`** keeps your answers: the prefix, any custom tags, and
  which editor files to write.
- **`.gitignore`** gets three lines that un-ignore the new `.vscode/` files.
  Run `git diff .gitignore` to see them.

When you upgrade Auro packages, run `npx auro init` again, and all of these
files update together.

<auro-header level="2">Part 4: Types catch the mistakes (3 min)</auro-header>

Run the check from Part 1 again:

```bash
npm run demo:mistakes
```

**You should see** six errors, one per line in `Mistakes.tsx`, and each one
says exactly what's wrong. For example:

```text
Type '"danger"' is not assignable to type '"flat" | "ghost" | "primary" | "secondary" | "tertiary"'.
Property 'demo-textarea' does not exist on type 'JSX.IntrinsicElements'.
```

The real app is clean: `npm run typecheck` reports no errors.

**Why it matters.** The same types check code written by people and by AI.
And because the app's `npm run build` runs the type check first
(`tsc --noEmit && vite build`), any CI/CD pipeline that builds the app fails
on a wrong attribute or a misspelled tag. The mistake never ships, and nobody
has to spot it in review.

<auro-header level="2">Part 5: Editor help (5 min)</auro-header>

In `react-ts/src/App.tsx`:

1. Start a new tag by typing `<demo-`. Completion lists the registered tags.
2. Hover `variant` on the Search button,
   `<demo-button type="submit" variant="primary">`. You see the documentation
   from the component's source.
3. Clear its value so it reads `variant=""`, put the cursor between the
   quotes, and press **Ctrl+Space**. Only the valid values are listed. Undo
   your edit afterwards.

In `react-ts/src/index.css`:

- On an empty line outside any rule, type `demo-input`, press
  **Ctrl+Space** (not Cmd+., which is Quick Fix), and choose
  `demo-input::part`. It inserts a `::part()` rule with the component's part
  names to pick from. Undo it afterwards.

If Ctrl+Space shows "No suggestions.", you're in a window opened on the parent
folder. Open `react-ts/` as its own window (see Set up).

<auro-header level="2">Part 6: Let an AI assistant fix and build (10 min)</auro-header>

Open your assistant in the `react-ts/` window:

- **GitHub Copilot:** open Copilot Chat and choose **Agent** mode. In the
  model picker, choose a specific model rather than **Auto**. Auto can pick a
  different model for each chat, and models differ a lot in how they go about
  these requests.
- **Claude Code:** open the Claude Code panel, or run `claude` in the
  window's terminal after checking with `pwd` that you're in `react-ts/`.

While it works:

- If it asks to read files outside `react-ts/`, such as `../WALKTHROUGH.md`,
  decline. Those files describe the answers.
- If it asks to run `auro component` or `npm run` commands, allow them.

<auro-header level="3">Fix the mistakes</auro-header>

Ask:

> Fix the type errors in mistakes/Mistakes.tsx.

**Expect** it to fix all six: a real button variant, the input's label moved
into its `label` slot, a select size of `lg`, the textarea replaced or
removed, `ontoggle` instead of `onToggle`, and `checked` as a boolean.

Watch what it reads, which the chat lists as it works. It already knows the
installed components and their tags from `AGENTS.md` (Copilot attaches it to
the chat, and Claude Code loads it through `CLAUDE.md`). It gets the API for
just the components it's fixing, by running `auro component` or by searching
`auro-types/auro-jsx.d.ts`.

Check the result: nothing in `Mistakes.tsx` is underlined, and this reports no
errors:

```bash
npm run demo:mistakes
```

<auro-header level="3">Build something new</auro-header>

Start a **new chat** and ask:

> Add a passenger-count field to the flight search form, and change the cabin
> select to a pill shape.

This can take a few minutes. Some models go further than asked: they run
`auro init` again, start the dev server or open a browser. Let it finish, or
stop it once the type check passes.

**Expect:**

- a `demo-counter-group` with one or more `demo-counter` elements in
  `src/App.tsx`
- matching `register()` calls in `src/auro.ts`
- `shape="pill"` with `layout="emphasized"` on the cabin select
- `npm run typecheck` passing

The counter is new to this app. The assistant learned from the Installed
Components table that it's installed and what its tag is. For its API, it runs
`auro component counter` or searches the types file. Some models also open the
counter's own files in `node_modules`. Either way, the type check confirms
that every attribute and slot it used is real.

Results vary from model to model and from run to run. If you're curious, run
the same request again in a new chat and compare.

<auro-header level="2">Part 7 (optional): Svelte (5 min)</auro-header>

In the `react-ts/` window's terminal:

```bash
cd ../svelte-ts
npx auro init          # press Enter at every prompt, as in Part 2
npm run check          # 0 errors
npm run demo:mistakes  # 4 errors from Svelte's own type checker
```

The questions match Part 2, but here the JSX question defaults to no and the
Svelte question to yes: `auro init` worked out that this is a Svelte app.

Things to look at:

- `svelte-ts/src/App.svelte` registers its
  components in a `<script>` block, and `auro init` found them there.
- `auro init` wrote `auro-types/auro-svelte.d.ts` instead of JSX types.
- Svelte 5 event attributes are typed. Compare the `onsubmit` and `ontoggle`
  definitions in `auro-types/auro-svelte.d.ts` with their use in
  `App.svelte`.
- The two checks cover different files. `npm run check` covers the app and
  leaves out `mistakes/`; `npm run demo:mistakes` covers only
  `svelte-ts/mistakes/Mistakes.svelte`.
- Svelte's `AGENTS.md` also has **Svelte Notes**, on when to silence Svelte's
  accessibility warnings on Auro elements and when not to.

<auro-header level="2">Use it in your own app</auro-header>

1. Upgrade your Auro components to at least the versions in Versions you
   need, below.
2. Install the CLI as a dev dependency:

   ```bash
   npm install --save-dev @aurodesignsystem/auro-cli
   ```

3. Run `npx auro init` and answer its questions.
4. Commit everything it wrote.
5. Run `npx auro init` again whenever you add, remove or upgrade Auro
   packages.
6. Make sure your CI runs the type check, for example through a build script
   like `tsc --noEmit && vite build`.

Without the CLI installed in a project, run it as
`npx --package=@aurodesignsystem/auro-cli auro <command>`. A bare `npx auro`
there runs an unrelated npm package that's also called `auro`.

<auro-header level="3">Versions you need</auro-header>

`auro init` builds everything from each Auro package's Custom Elements
Manifest and type declarations. The versions below are the first releases whose
build checks those types the way a strict TypeScript project would, and refuses
to publish broken ones (the standalone packages were re-released this way on
December 8 and 9, 2026). An earlier release may still work, but it wasn't
checked.

auro-formkit needs 6.3.1 or later. Earlier releases don't declare `name` on
every form element, so markup such as `<auro-datepicker name="depart">` fails
the type check. 6.3.1 also types every event's detail.

You also need `@aurodesignsystem/auro-cli` 5.9.0 or later, which writes the
compact `AGENTS.md` and lets `auro component` find formkit-only components
such as the counter.

| Package | Version |
| --- | --- |
| `@aurodesignsystem/auro-accordion` | 6.4.2 or later |
| `@aurodesignsystem/auro-alert` | 5.0.6 or later |
| `@aurodesignsystem/auro-avatar` | 8.0.1 or later |
| `@aurodesignsystem/auro-background` | 5.0.4 or later |
| `@aurodesignsystem/auro-backtotop` | 5.0.4 or later |
| `@aurodesignsystem/auro-badge` | 6.2.5 or later |
| `@aurodesignsystem/auro-banner` | 5.1.4 or later |
| `@aurodesignsystem/auro-button` | 13.0.5 or later |
| `@aurodesignsystem/auro-card` | 7.0.2 or later |
| `@aurodesignsystem/auro-carousel` | 5.1.5 or later |
| `@aurodesignsystem/auro-datetime` | 5.0.3 or later |
| `@aurodesignsystem/auro-dialog` | 4.2.5 or later |
| `@aurodesignsystem/auro-drawer` | 5.3.0 or later |
| `@aurodesignsystem/auro-flight` | 5.2.3 or later |
| `@aurodesignsystem/auro-flightline` | 6.0.4 or later |
| `@aurodesignsystem/auro-formkit` | 6.3.1 or later |
| `@aurodesignsystem/auro-header` | 5.0.4 or later |
| `@aurodesignsystem/auro-hyperlink` | 8.0.9 or later |
| `@aurodesignsystem/auro-icon` | 9.2.3 or later |
| `@aurodesignsystem/auro-loader` | 6.3.3 or later |
| `@aurodesignsystem/auro-lockup` | 7.0.1 or later |
| `@aurodesignsystem/auro-nav` | 4.1.4 or later |
| `@aurodesignsystem/auro-pane` | 7.0.1 or later |
| `@aurodesignsystem/auro-popover` | 6.1.4 or later |
| `@aurodesignsystem/auro-sidenav` | 5.1.3 or later |
| `@aurodesignsystem/auro-skeleton` | 5.0.4 or later |
| `@aurodesignsystem/auro-slideshow` | 2.0.2 or later |
| `@aurodesignsystem/auro-table` | 5.1.4 or later |
| `@aurodesignsystem/auro-tabs` | 2.0.1 or later |
| `@aurodesignsystem/auro-tail` | 2.0.3 or later |
| `@aurodesignsystem/auro-toast` | 4.1.3 or later |

Check what your app has installed with `npm ls --depth=0 | grep @aurodesignsystem`.

<auro-header level="2">Questions you might have</auro-header>

**Is `AGENTS.md` loaded into every assistant session, even for tasks that have
nothing to do with Auro?** Yes. Claude Code loads it through `CLAUDE.md` at the
start of every session, and Copilot attaches it to agent-mode chats. That's
why it's kept small: for these apps' 16 components it's about 3,200 tokens.
It lists what's installed and says where to find each API, and the assistant
looks up only the components a task needs.

**Which frameworks are covered?** React 18 and 19, Preact, Qwik, Solid 1.x and
2.0, and Svelte 5. Vue isn't covered yet.

**Does `auro init` change my code?** It reads your `register()` calls but
doesn't edit your source. It writes new files, adds one entry to your
TypeScript config's `include` list, adds an entry to `.vscode/settings.json`,
and can add lines to `.gitignore`. In an existing `AGENTS.md` or `CLAUDE.md`,
it only touches its own marked section. One exception: if your app uses legacy
standalone Auro form packages, it offers to migrate them to auro-formkit,
which edits `package.json` and your imports. It only does that if you say yes.

**What if my app uses custom tags that don't share one prefix?** The second
question in Part 2 lets you set a tag per component. The answers are saved in
`auro.config.json`.

<auro-header level="2">Troubleshooting</auro-header>

| What you see | What to do |
| --- | --- |
| Every `demo-` tag is still underlined after Part 2 | Run **TypeScript: Restart TS Server** from the Command Palette. |
| "This JSX tag requires the module path 'react/jsx-runtime' to exist" | Run **Developer: Reload Window**. VS Code was open while you installed. |
| Ctrl+Space in CSS shows "No suggestions." | Open `react-ts/` as its own window (see Set up). |
| Cmd+. shows "No code actions available" | That's Quick Fix. Use **Ctrl+Space** for completion. |
| `auro init` asks the questions again on a later run | That's expected after Start over, which deletes `auro.config.json`. |
| The assistant's results differ from Part 6 | That's normal: models vary. Check its work with `npm run typecheck`. |

<auro-header level="2">Start over</auro-header>

To put both apps back the way you found them (this keeps `node_modules`):

```bash
(cd react-ts && npx auro init --reset && git reset --hard && git clean -fd)
(cd svelte-ts && npx auro init --reset && git reset --hard && git clean -fd)
```

Run `npx auro init --reset` first. It removes the `.vscode/` files `auro init`
wrote, which `git clean` would skip once `git reset` puts back the original
`.gitignore`. Afterwards, `git status --short` prints nothing in either app.
