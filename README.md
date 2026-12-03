# OpenRune project site

The public project map for the [OpenRune server](https://github.com/c1e2007/Server): every skill and feature, coloured by status.

- 🟢 **Complete**
- 🟡 **In progress**
- 🔴 **Not started**

## Updating it

Everything on the page comes from [`data/status.json`](data/status.json). To change a status, edit that file and push to `main`. GitHub Pages republishes in about a minute.

- `skills[]`: one entry per skill. `status` is `done`, `wip` or `todo`. `done` and `left` are the lists shown when you tap a skill.
- `groups[]`: the project map areas (bosses, raids, minigames and so on). Each item has a `name`, a `status` and an optional `note` shown on hover.
- `updated` and `sourceCommit`: the date and server commit the statuses were checked against.

Icons are original SVGs in [`assets/icons.js`](assets/icons.js). A skill's icon is looked up by its `id`; an area's by its `icon`.

## Running it locally

```sh
python3 -m http.server 8000
```

Then open http://localhost:8000. Opening `index.html` straight from disk won't load the data file.

Fan project, not affiliated with Jagex. Old School RuneScape is a trademark of Jagex Ltd.
