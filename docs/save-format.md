# Character save format - version 2

The modern sheet exports UTF-8 JSON with four-space indentation and a trailing newline. The root object contains `format` (`"utopiaSheet"`), `version` (integer `2`), `character` and `customRace`.

## Character fields

| Field | Type / members |
| --- | --- |
| `name`, `notes` | String |
| `race` | String matching an ID in `races.json` |
| `level`, `traitBonus` | Numeric field |
| `attributes` | Object: `body`, `mind`, `soul` |
| `resources` | Object: `exp`, `shp`, `stam`, `dhp` (current amounts) |
| `resourceBonuses` | Optional object: `shp`, `stam`, `dhp` (flat maximum resource bonuses; missing members default to zero) |
| `racialBonuses` | Object: `block`, `dodge`, `constitution`, `effervescence`, `endurance` |
| `resistances` | Object: `ice`, `shock`, `fire`, `physical`, `mind` (bonuses, not totals) |
| `subtraits` | Object keyed by subtrait ID without the `subtrait-` prefix; each entry contains `value` (numeric field) and `selected` (boolean) |

Numeric fields are exported as finite numbers or the empty string for an empty input. The importer also accepts finite numeric strings. All listed fields and members except `resourceBonuses` and its members are required in version 2. Unknown additional properties are ignored.

Subtrait keys: `speed`, `dexterity`, `power`, `fortitude`, `engineering`, `memory`, `resolve`, `awareness`, `portrayal`, `stunt`, `appeal`, `language`. `selected` records independent selection, not a checkbox checked solely by a racial grant. Trait totals, modifiers, maximum resources and other derived values are recalculated.

## Custom race

The root `customRace` object is included even if a preset race is selected. It contains:

- `customName`: trimmed string, up to 100 characters.
- `block`, `dodge`: dice notation, one to six digits for count, `d`, then one to six digits for positive sides.
- `constitution`, `effervescence`, `endurance`: integers from 0 to 100000.
- `defaultSubtraits`: array of unique recognized full subtrait IDs, such as `subtrait-speed`.

Defaults come from the `custom` entry in `races.json`. Race ID and group metadata are not part of this object.

## Compatibility and persistence

The loader migrates supported legacy and unversioned flat saves using the mappings in `main-storage.js`. Missing legacy optional fields use defaults. Explicit version 1 is not supported; newer versions are rejected. Imports are validated before applying character fields. Exporting again writes version 2. The legacy page is not guaranteed to read modern exports.

Local storage keys: `utopiaSheet.autosave`, `utopiaSheet.autosaveBackup`, `utopiaSheet.customRace`, and `utopiaSheet.language`. The backup retains the previous valid autosave, not a complete history. Language is not included in exports. Storage is origin-specific and may be unavailable or cleared; exported files are the portable backup mechanism.

Increment the format version only for incompatible schema changes and add explicit migration and regression tests. Asset cache revisions are independent of save versions.
