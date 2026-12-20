# UI Studio

Design controls and connect them to a Lens Studio scene. Install the plugin from the Asset Library, open a saved project, and choose Window > UI Studio > UI Studio. If the panel is unavailable, check that the plugin is enabled in Preferences > Plugins.

## First game

Choose Try Shooter and press Start Game. Tap a drone to aim, then hold FIRE. A hit adds ten points. Reload after six shots. Inspect Fire Button shows the Shot accepted event connected to Weapon.Shot. Exit preview to edit. Use Save template before trying another layout. The editor simulation does not call external scene scripts.

## First interactive Lens

1. Place an object called Planet in your scene. In UI Studio choose Start blank, add a Button and label it Planet.
2. Select the button and open Smart Connect. Choose Scene object, Tap, Always, Planet and Toggle. Click Connect. If you already used the matching suggestion, skip the manual connection.
3. Choose Create UI > Add to scene. Test the button in Lens Studio Preview and save the project. A new scene build disables earlier generated HUDs. Use one active instance at a time.
4. If the object changes, use Rescan. For a custom script, expose a compatible public function and enter its name without parentheses. Check the Logger for missing references.

## Behavior and export

The Shooter example uses the native Behavior helper for UI.Press and UI.Release. If the plugin cannot find Behavior, add it from Scene Hierarchy > Scripts > Behavior before building. Use named triggers for portable connections. Set up any external receivers in the destination project.

Direct links to external scene components block portable export. Remove or replace them with named triggers. Use Create UI > Export package and look in UI Exports beside your project. Import the .lspkg into the destination project and drag the HUD prefab into a scene with a camera and render target. The receiving project can run the HUD without this editor plugin.

Run Shooter checks is a diagnostic build for the default five-screen example. It simulates touches and shortens the timer. Rebuild with Add to scene for normal play. Check touch and performance on a physical device.

## Local files and compatibility

File access is used for UIStudioDraft.json, UI Templates, image imports, generated assets and exports. Preserve your draft and templates when moving your project. Tested in Lens Studio 5.25 on macOS.

[Behavior guide](https://developers.snap.com/lens-studio/lens-studio-workflow/adding-interactivity/behavior)
