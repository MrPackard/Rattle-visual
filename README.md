# Rattle, explained

[Leer en español](README.es.md)

An interactive page that explains [Rattle](https://github.com/anthropics/rattle), Anthropic's language with proven contracts. It is meant for people who program, even if they know nothing about low-level code or formal proofs.

**Read it here: https://mrpackard.github.io/Rattle-visual/en/**

You don't need to clone or install anything to read it. This repo is the workshop: the page's code and the evidence for what it says.

> Independent project, not affiliated with Anthropic. Rattle is a research preview.

## What is on the page

The main idea: a test checks some cases, and a proven contract covers them all. Three examples, each with things to try:

0. **How it works:** the path from the code to your machine, with what is proven and what is trusted at each stretch.
1. **The quadratic root:** a map of real inputs that shows where NaN appears, the formula step by step with your own numbers, the contract explained clause by clause, the twelve goals that the code leaves, the files of the example, and a game with the changes that Rattle's repo uses to break its own code.
2. **zlib:** a small specification and three implementations that prove the same thing, with a lab to build a stream, break one of its bytes and see at which step the decoder rejects it.
3. **The limits:** what "proven" doesn't guarantee, with a table of what `decompress`'s contract allows.

You can tap the technical words to see what they mean. They are all in the glossary at the end.

## Languages

The page is in Spanish and English. The [main link](https://mrpackard.github.io/Rattle-visual/) picks one from the browser's languages, and a link at the top switches between them. To share a specific version, use [`/en/`](https://mrpackard.github.io/Rattle-visual/en/) for English or [`/?lang=es`](https://mrpackard.github.io/Rattle-visual/?lang=es) for Spanish.

## What this repo is for

Nobody has to download it to read the page. It is useful for three things:

- **Checking that the page doesn't make anything up.** Rattle is new, and models don't know it from memory. Each Rattle snippet is copied from the official repo at a fixed commit, each technical claim links to the file and line, and CI checks the snippets.
- **Running the comparisons.** What the page says about Rust and TypeScript comes from tests in `examples/` that run in CI.
- **Changing or reusing it.** Apache 2.0.

## How the content is checked

- Each Rattle snippet is copied unchanged from the official repo, at a fixed commit. `npm run check:snippets` checks this and runs in CI. It also checks the line counts of the files that the page counts.
- The "this doesn't prove" cases come from the tests that Rattle's own repo runs (`rattle/tests/programs/variants.sh`). The page reads them from that script at build time.
- The Rust and TypeScript examples run in CI.
- Rattle doesn't run on the page. The browser does the math for the interactive elements in TypeScript, and that logic is in `src/lib/` and `src/data/` with tests that run in CI (`npm run test:site`). In each case the page says what the browser computes and what comes from reading Rattle's repo.
- Both languages show the same sources, the same code and the same interactive elements. `npm run check:locales` compares the two built pages and runs in CI.

The working documents are in Spanish: [docs/PLAN.md](docs/PLAN.md) has the plan, [AGENTS.md](AGENTS.md) the rules for agents that write content, and [docs/IDEAS.md](docs/IDEAS.md) what was left out.

## Design

The style comes from a design made in Claude Design: black background, acid green for what is proven and orange for what fails at run time. The typefaces (Unbounded, Inter and JetBrains Mono) are served from the site itself. `public/og.png` and `public/og-en.png`, the images that LinkedIn and other networks show, are generated with `npm run og`.

## Development

```sh
npm install
npm run dev            # http://localhost:4321/Rattle-visual/
npm run check:snippets # Rattle snippets against the official repo
npm run test:ts        # TypeScript examples
npm run test:site      # logic of the interactive elements
npm run test:rust      # Rust examples (needs cargo)
npm run build          # both languages, in dist/
npm run check:locales  # Spanish against English, after the build
npm run og             # regenerates the images for social networks
```

## License

Apache 2.0. The Rattle snippets belong to Anthropic PBC, also under Apache 2.0; see [NOTICE](NOTICE).
