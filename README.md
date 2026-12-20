<img src="media/icon.png" width="94" alt="UI Studio icon">

# UI Studio

Design a game HUD or a single interactive button in Lens Studio. Connect it to a scene object, a Behavior trigger, audio, or a script function. Try the interaction in your scene, then package the interface for another project.

**[Download the plugin](dist/UI%20Studio.zip)** · [Creator guide](docs/guide.md) · [Troubleshooting](docs/troubleshooting.md) · [Plugin source](plugin/UI%20Studio)

![UI Studio interface and interactive controls](media/demo.gif)

[Watch the 48-second walkthrough](media/walkthrough.mp4) · [English captions](media/walkthrough.en.srt)

## Choose your starting point

| I want to… | Start here |
| --- | --- |
| Edit the example | Install the plugin, then use **My designs → Open JSON** to open [Pulse Range.json](examples/Pulse%20Range.json). |
| Make a button control an object | Follow the [Planet toggle walkthrough](docs/guide.md#toggle-a-scene-object). |
| Trigger an effect when a shot lands | Follow the [confirmed hit walkthrough](docs/guide.md#trigger-an-effect-on-a-confirmed-hit). |

## Install from this repository

1. Extract [UI Studio.zip](dist/UI%20Studio.zip). Locate the folder that contains `module.json`.
2. In Lens Studio, open **Preferences → Plugins → Add New Location**. Select the **parent** of that folder. If you cloned this repository, select `plugin/` instead of installing a second copy.
3. Enable **UI Studio**, open a saved project, and choose **Window → UI Studio → UI Studio**.

The plugin uses local file access for drafts, imported images, generated assets, and exports. Tested in Lens Studio 5.25 on macOS.

## Try the game

Choose **Try Shooter → Start Game**. Tap a drone to aim, hold **FIRE**, then lift to stop. Each hit earns ten points. Reload after six shots. The round ends when time runs out or your shield reaches zero.

Click **Inspect Fire Button** to see the connection behind each shot. The panel simulates gameplay. To run native Behavior and scene scripts, choose **Create UI → Add to scene** and use Lens Studio Preview.

## What travels with your design?

A saved template keeps the editable layout. An exported package carries the playable HUD and its runtime. Direct references to objects in your current scene block portable export. Use named triggers and reconnect external receivers in the destination scene.

[Explore the workflow](docs/guide.md) · [Check a connection](docs/troubleshooting.md)

## Development

[Release notes](CHANGELOG.md) · [Roadmap](ROADMAP.md) · [SHA-256 checksums](dist/SHA256SUMS)

Use Python 3.10+ and Node.js 22 from the repository root. No dependency installation is required.

```sh
python3 tools/check.py
```

This runs the local tests and compares the packaged files with the plugin source. Run `python3 tools/check.py --build` after editing the source to replace the installer and refresh checksums. Test the rebuilt plugin in Lens Studio and on a phone before release. Local tests use simulated inputs.

See [Rights and third-party notices](NOTICE.md).

Edit the scripts in `runtime/` and `plugin/UI Studio/game.js` to change the embedded runtime. The build regenerates `source.js`.

Use **My designs → Open JSON** to load Pulse Range, then choose **Create UI → Add to scene**. If needed, select **+ → Behavior** in Scene Hierarchy and configure the [custom trigger](docs/guide.md#trigger-an-effect-on-a-confirmed-hit). Behavior is provided by your Lens Studio installation. This repository does not distribute it.
