# Creator guide

[Install UI Studio](../README.md#install-from-this-repository) · [Troubleshooting](troubleshooting.md)

## Choose a canvas

Start with **Game UI**, **Lens UI**, or **Start blank**. **Use layout** opens the layout on the card. **Game flow** adds a menu, countdown, gameplay, pause, and results. These screens give you navigation and controls. You still supply the game rules for your own project.

Select a control in the phone preview. Drag it to move it or drag the white corner to resize it. Use **Simple mode** for common edits and **Pro mode** for numeric placement, rotation, and layer order. Check each screen at several aspect ratios.

Before switching templates, choose **Create UI → Save template**. **Continue design** opens the current draft. **Try Shooter** loads a fresh example.

## Toggle a scene object

1. Add a visible object within camera view in Lens Studio and name it `Planet`. Confirm it appears in Preview.
2. In UI Studio, choose **Start blank**, add a **Button**, and set its label to `Planet`.
3. Select the button and open **Smart Connect**. Choose **Scene object** and the event **Tap**. Keep **Always**, select **Planet**, then choose **Toggle**.
4. Click **Connect**. If you see **Toggle Planet** under suggested connections, **Use suggestion** creates the same link in one step. Use only one of these routes.
5. Choose **Create UI → Add to scene**, then tap the button in Lens Studio Preview. The first tap hides the object. The next brings it back.

To replace a connection, select it and choose **Remove selected link** before adding another. Use **Rescan** after changing scene components. Rebuild with **Add to scene** to apply edits. A build disables earlier generated HUDs, so check which instance is active before saving the project.

## Trigger an effect on a confirmed hit

Open the [editable example](../examples/Pulse%20Range.json) from **My designs → Open JSON**, or choose **Try Shooter**. In the Shooter preview, click **Inspect Fire Button**.

| Event | Meaning | Typical use |
| --- | --- | --- |
| Press down | The control receives the initial touch | Begin a held action |
| Release / cancel | The touch ends or is cancelled | Stop the held action |
| Shot accepted | The weapon spends one round | Play a firing sound |
| Target hit | A projectile collides with a drone | Play a hit effect or update a streak |

1. Add a connection to the Fire button. Choose **Send Behavior trigger**, **Target hit**, and **Always**. Enter `Range.Hit`, then click **Connect**.
2. In Lens Studio, use **Scene Hierarchy → + → Scripts → Behavior**. Set **Trigger** to **On Custom Trigger**, enter `Range.Hit`, select **Print Message**, and enter `Confirmed hit` as the message.
3. Choose **Create UI → Add to scene** in the plugin. Open Lens Studio Preview and start the game.
4. Aim into empty space and fire. The ammo count drops. Aim at a drone and land a shot. The score increases by ten and Logger shows `Confirmed hit`. Once verified, change the response to **Play Sound** and assign your sound.

The built-in Shooter uses screen-space projectiles. Native Behavior relays `UI.Press` to `Weapon.Start` and `UI.Release` to `Weapon.Stop`. The controller manages ammo, timing, collision, and scoring. The separate `Weapon.Shot` trigger logs accepted shots, including misses. Avoid sending a new shot on every frame of **Held**.

## Choose a connection

| Smart Connect option | Use it when |
| --- | --- |
| Send Behavior trigger | One or more receivers listen for a matching name. |
| Receive Behavior trigger | A scene event should show, hide, toggle, or activate a control. |
| Run Behavior | You want a specific Behavior component to run its configured response. |
| Call script function | You know the public function name and the value that function expects. Enter the name without parentheses. |
| Scene object | You want to enable, disable, or toggle an object. |
| Audio component | You want to play or stop a specific audio component. |

A named trigger carries an event name. For continuous data, use a compatible script function with **Value changed**. A slider supplies a number from 0 to 100. A joystick supplies an object with `x` and `y` axes. The numeric filters suit scalar controls. **While playing** checks for screen index zero.

## Save, test, and transfer

| Command | Output |
| --- | --- |
| Save template | An editable JSON file in `UI Templates` beside the project |
| Save JSON elsewhere | An editable copy in a location you choose |
| Add to scene | A generated HUD and controller in the current project |
| Export package | An importable `.lspkg` in `UI Exports` beside the project |

**UI Doctor** checks layout and connection issues. Review each suggested fix. **Fix all** handles repairable layout problems. Choose missing actions and destinations yourself.

For a portable build, replace direct Smart Connect references with named triggers. Import the package into a second project's Assets, expand it, and drag its HUD prefab into a scene with a camera and render target. Add any external receivers. The receiving project can run the exported HUD without the editor plugin. Keep the JSON for future design changes.

For more detail, see Snap's [Behavior guide](https://developers.snap.com/lens-studio/lens-studio-workflow/adding-interactivity/behavior).
