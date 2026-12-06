# Forge Universe player and SDK guide

## Install and manage packs

From **Song Select**, open **Content Packs** and choose a `.rfpack` file. Review its content, license and compatibility before installing. Use **Source** in Song Select to browse official, community, imported or individual pack content. The same enabled songs are available for practice and setlists.

To update a pack, choose a file under its existing ID with a higher version. A successful update keeps the previous archive for **Roll back**. To repair a file, choose a compatible archive at the installed version. **Validate** checks the saved bytes. **Export** is available for packs whose license allows redistribution.

Disable a pack to hide its songs while keeping the files. Uninstall to free the archive and rollback copy. Scores and archived replays remain in your account. Reinstalling the same pack and chart revision restores links. A modified chart or recording has its own score history. Bundled Winter Forge can be disabled on Web or Full, and its Winter theme remains selectable.

Web and Full contain the Winter campaign. Lite keeps the original NEON CIRCUIT demo and understands existing Winter saves. Some browsers isolate or restrict local file storage. Open the same file origin or use the Web edition if pack storage is unavailable. Keep separate copies of your original packs and RF-USP backups when changing editions or devices.

## Create a pack

Use Node.js 22+. Run the commands from the repository root or the extracted release ZIP's `SDK/` directory.

```sh
node scripts/build-sample-pack.mjs First-Signal.rfpack ./my-pack
node scripts/rfpack.mjs validate First-Signal.rfpack
node scripts/rfpack.mjs inspect First-Signal.rfpack
```

The second path creates a portable source folder with a manifest, a playable chart and its original synthesized recording. Edit the manifest to choose your own ID and version. Replace the recording, update the chart's timestamps, and provide a redistribution policy for the assets you plan to share. Reference artwork under `artwork/` if desired. The source manifest lists asset paths as strings, and the builder converts them to the indexed size and checksum records used by the archive.

```sh
node scripts/rfpack.mjs build ./my-pack My-Pack.rfpack
node scripts/rfpack.mjs validate My-Pack.rfpack
```

The builder and runtime use the same [format and validation rules](RF_CONTENT_PACK_1_0.md). Validate in the CLI, then install the output and play it in the game before sharing. Preserve IDs on compatible updates and increase the pack version to distribute changes.

Use `node scripts/rfpack.mjs migrate-chart ExistingChart.json ./my-pack/charts/migrated.json` to convert an authored chart into the SDK schema. Its title, difficulty and identity come from the song and chart references in the source manifest. Leave out Generator, editor and save metadata, and keep the recording alongside the chart. The official Winter migration uses the bundled provider, which preserves all historical identities and the original campaign rules.
