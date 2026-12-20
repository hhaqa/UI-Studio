# Troubleshooting

[Installation](../README.md#install-from-this-repository) · [Creator guide](guide.md)

## The panel is missing

Check **Preferences → Plugins**. The registered location should contain a child folder named `UI Studio` with `module.json` directly inside it. Enable one copy of the plugin. Disable and re-enable it after replacing source files, then reopen **Window → UI Studio → UI Studio**.

## A control works in the editor but the scene does not change

The panel preview simulates controls locally. Choose **Create UI → Add to scene** after editing. Use Lens Studio Preview and check Logger. Reset Preview if needed. Confirm the generated HUD is enabled and only one copy is active.

## The target is missing or the wrong action fires

- Click **Rescan** and select the intended scene component. Check the full path when two objects share a name.
- Check the event and filter. **While playing** requires screen zero.
- A second **Connect** adds a link. Remove stale links, including any action that duplicates a suggestion you already applied.
- For a script function, confirm it is public, that the spelling matches, and that it accepts the event value. Use the bare function name.

## Behavior does not respond

Add **Scripts → Behavior** from Scene Hierarchy if automatic setup cannot find the installed helper. Confirm sender and receiver use exactly the same trigger name. Test with **Print Message** before adding a sound or animation. Avoid sending a trigger back into its own receiver.

## The Shooter test plays by itself

**Create UI → Run Shooter checks** builds a diagnostic version of the default five-screen Shooter. It generates synthetic input and shortens the timer. Look for `Range COMPLETE 14 checks` or the first `Range FAIL` entry in Logger. Customized positions can invalidate the test coordinates. Rebuild with **Add to scene** for normal play.

Test real touch on a phone, including aiming and firing with two fingers, lifting outside the button, and pausing during a burst. Check that shots stop and that the HUD fits around the device's screen edges.

## Export stops on a scene reference

A direct link to an external component depends on that scene. Use **Add to scene** for the local version. For a portable version, save a separate template, replace direct links with named triggers, and configure receivers in the destination project.

## The wrong design opens

The current draft uses `UIStudioDraft.json`. Saved templates live separately under `UI Templates`. Choose **My designs → Open JSON** to restore a copy. A `.lspkg` belongs in the Asset Browser. Keep both files if you need to edit the layout and share the running effect.
