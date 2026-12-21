# utopiaSheet

A browser-based character sheet for the Utopia TTRPG system.

## Website

- [Neocities - primary website](https://utopiasheet.neocities.org/)
- [GitHub Pages - mirror](https://actuallylinkhe.github.io/utopiaSheet/)

## Features

- Character attributes, resources, defenses, traits and subtraits with automatic calculations.
- Preset races, editable racial bonuses and a configurable custom race.
- Local autosave, one recovery backup, and portable JSON character files.

## Usage

Choose a race, enter character information and adjust the editable statistics. Use the gear beside the race selector to configure a custom race. Save exports a JSON file; Load imports a character. Clear resets the character and custom race after confirmation, while preserving the language preference.

Character data stays in browser storage unless exported. The primary site and mirror have independent storage. Export and import to transfer characters between them or devices.

**Keep exported backups: browser storage can be cleared or unavailable.**

The current save format is version 2. Supported older unversioned saves are migrated when loaded. See [save format](docs/save-format.md) for details. The standalone `english.html` is retained as a legacy page, not the modern English interface.

## Local development

From the repository root, run:

```sh
python -m http.server 8000 --directory public
```

Open `http://localhost:8000/`. 

Alternatively, you can use any other way of serving an HTTP server for it. 
Serve the files over HTTP rather than opening `index.html` directly, because the modern sheet uses ES modules and fetches JSON data.

## Project structure

- `public/index.html`: modern character sheet and static trait markup.
- `public/english.html`: self-contained legacy English sheet for old data protection.
- `public/assets/css/main-sheet.css`: layout, colors and responsive styles.
- `public/assets/data/races.json`: race definitions and custom defaults.
- `public/assets/lang/`: language manifest and dictionaries.
- `public/assets/scripts/`: native JavaScript modules for coordination (`main-sheet`), calculations, traits, races, language and storage.
- `package.json`: declares ES module support for Node.js; no dependencies or build scripts.
- `tests/`: dependency-free Node.js regression tests.
- `docs/`: save format and future development ideas.

## Customization and updates

Edit `races.json` to change race definitions. Preserve unique race IDs, group translation keys, valid dice notation and recognized subtrait IDs. To add a language, add a dictionary and register its ID, display name and filename in `languages.json`. Keep translation keys consistent across dictionaries. Trait definitions live in `main-traits.js` and corresponding markup remains in `index.html`.

When changing CSS or JavaScript, increment the shared `v` query revision in `index.html` and all relative JavaScript module imports together. Update the revision expectation in `tests/integrity.test.mjs`. JSON requests already bypass the browser cache; translation requests also carry a fresh query parameter. The release workflow deploys the complete `public/` directory to both hosts.

## Testing

With Node.js 22 or newer, run from the repository root:

```sh
node --test
```

The root `package.json` declares `"type": "module"` so Node.js loads the JavaScript modules without reparsing warnings. No npm installation is required. Browser interaction, responsive layout and deployment checks should also be performed manually.

## Contributing

Bug reports, suggestions and pull requests are welcome. When reporting a problem, include the website version, the host and steps to reproduce the issue.

### Commit messages

Release changelogs are automatically generated from commit titles and descriptions. Append one of the following suffixes to the end of the title or any individual description line to categorize changes:

| Suffix | Category |
| --- | --- |
| `[feat]` | New features |
| `[fix]` | Bug fixes |
| `[perf]` | Performance improvements |
| `[refactor]` | Code improvements |
| `[docs]` | Documentation |
| `[ci]` | GitHub Actions |
| `[skip]` | Excluded from changelog |

For example: `Added new feature [feat]`

For multiple changes in a single commit, use a separate line for each change in the commit description:

```text
Updated character sheet

Added inventory management [feat]
Fixed character loading [fix]
Updated save format documentation [docs]
```

Each tagged line is included as a separate changelog entry linking to the same commit. Suffixes are case-insensitive. Blank lines, lines without a recognized suffix and lines ending in `[skip]` are excluded individually.

A `[feat]` suffix in either the commit title or description triggers a minor version increment unless a major version increment is selected.

## License

Mozilla Public License 2.0. See [LICENSE](LICENSE).
