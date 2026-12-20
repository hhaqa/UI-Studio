// Lens Studio 5.25. Bake a native prefab first so the scene transforms,
// script component and its referenced assets travel with the geometry.
import * as fs from "LensStudio:FileSystem";

function required(value, step) {
    if (!value || Editor.isNull(value)) throw new Error("UI Studio · " + step);
    return value;
}

export async function exportPackage(project, object, outputPath, pluginSystem, name) {
    const manager = project.assetManager;
    if (fs.exists(outputPath)) throw new Error("UI Studio · file already exists");
    required(object, "Missing scene object");
    const actions = required(pluginSystem.findInterface(Editor.IPackageActions), "IPackageActions unavailable");
    const id = name;
    const root = new Editor.Model.SourcePath(new Editor.Path(""), Editor.Model.SourceRootDirectory.Assets);

    // Only put the new prefab in the package. Keep original mesh and runtime
    // dependencies in the working project for subsequent edits and revisions.
    const prefab = required(manager.saveAsPrefab(object, root, id + " HUD"), "Prefab creation failed");
    const meta = required(manager.createPackage([prefab.fileMeta], root, id, Editor.Model.PackageOption.Unpacked), "Package creation failed");
    const descriptor = required([meta.nativePackageDescriptor, meta.primaryAsset, ...(meta.assets || [])]
        .find(asset => asset && !Editor.isNull(asset) && asset.type === "NativePackageDescriptor"),
        "Package descriptor unavailable");
    descriptor.description = "UI Studio | Drag the HUD prefab into a scene with a camera.";
    const options = new Editor.Model.ExportOptions();
    options.packagePolicy = Editor.Assets.PackagePolicy.CanBeUnpacked;
    actions.exportPackage(descriptor, outputPath, options);
    if (!fs.exists(outputPath) || fs.readBytes(outputPath).length < 16) {
        throw new Error("UI Studio · no native package written");
    }
    return outputPath;
}
