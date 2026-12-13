# Device Renderings Guide

How the 3D renderings of devices have to look, and how an energy app ships them. For **design** (who renders the images) and **energy app developers** (who declare them in the package).

There are two kinds:

| | [Scene visual](#part-1-scene-visuals) | [Model image](#part-2-model-images) |
|---|---|---|
| Shows | The device in the enyo house scene | The device on its own, from the front |
| Used in | The house picture of the enyo app | Onboarding (device picker), store compatibility list, device page |
| View | The scene's fixed camera, slightly from above and turned | Straight front view |
| Render kit | `enyo-scene-v1` | `enyo-model-v1` |
| Image | WebP, transparent, cropped, max size per type | WebP, transparent, always 1024 × 1024 |
| Declared in | `sceneVisuals` | `compatibility[].models[].modelImage` |

> **Status: preview.** Both formats are not confirmed by design yet, and three things are still missing:
> - the Blender kits `enyo-scene-v1` and `enyo-model-v1` do not exist yet;
> - the enyo CLI does not measure the image files yet, so transparency and size are not checked on release;
> - the SDK fields are marked `@experimental` and may still change before they are stable.
>
> **Versioning rule:** once a kit's values are confirmed, they never change. A different camera, canvas, size or format becomes a new kit (`enyo-scene-v2`, `enyo-model-v2`) with its own SDK constants, and images made with v1 stay valid.

Both are ordinary package [`files`](./README.md#package-files): the enyo CLI uploads them on `enyo release` to the public bucket, and the package refers to them by name.

## Contents

- [Part 1: Scene visuals](#part-1-scene-visuals)
  - [What it is](#what-it-is)
  - [The scene](#the-scene)
  - [Devices and their spots](#devices-and-their-spots)
  - [Image format](#image-format)
  - [The anchor](#the-anchor)
  - [Winter image](#winter-image)
  - [How to render one](#how-to-render-one)
  - [Declaring it in the package](#declaring-it-in-the-package)
  - [Which visual an appliance gets](#which-visual-an-appliance-gets)
  - [What is checked](#what-is-checked)
  - [Checklist](#checklist)
  - [Still open](#still-open)
- [Part 2: Model images](#part-2-model-images)

---

# Part 1: Scene visuals

## What it is

The enyo app shows the customer's home as an illustrated house with the devices in front of it and on its walls. By default those devices are generic. An energy app can ship a **scene visual** so the customer sees their own heat pump, battery, inverter or wallbox instead.

A scene visual is one transparent picture of one device, rendered with the enyo render kit **`enyo-scene-v1`**. enyo places it on the device's spot in the house picture. Because every app renders with the same kit (same camera, light and scale), devices from different apps fit into the same scene.

## The scene

All numbers below are measured from the current renders.

| Property | Value |
|---|---|
| Canvas at 1× | 780 × 600 px |
| Canvas at 2× (delivery resolution) | **1560 × 1200 px** |
| Layers | House, and a transparent device layer with all devices at fixed spots |
| Camera | One fixed camera for everything. Slightly from above, looking at the front of the house, turned slightly so the gable side on the right is visible. |
| Device orientation | Every device faces the camera in that same orientation. |
| Scale | **Not true to life.** Devices are drawn larger than the house would suggest so they stay readable: the inverter is 55 px tall at 1×, while the 2 m front door is only about 90 px. "px per metre" does not work, so every device type has a fixed box instead. |

## Devices and their spots

| Type | `applianceType` | Mounting | Box at 1× (W × H) | **Max image at 2× (W × H)** | Spot in the scene at 1× | Spot at 2× | Vendor visuals |
|---|---|---|---|---|---|---|---|
| Heat pump | `Heatpump` | Stands on the ground (with plate) | 107 × 137 (Lambda), 107 × 101 (NIBE) | **214 × 274** | Bottom centre ≈ (657, 525) | ≈ (1314, 1050) | Yes |
| Battery | `Storage` | Stands on the ground | 47 × 108 | **94 × 216** | Bottom centre ≈ (577, 484) | ≈ (1154, 968) | Yes |
| Inverter | `Inverter` | On the wall | 45 × 55 | **90 × 110** | Wall mount, lower edge ≈ (490, 440) | ≈ (980, 880) | Yes |
| Wallbox (with cable) | `Charger` | On the wall | 19 × 57 | **38 × 114** | Wall mount ≈ (265, 415) | ≈ (530, 830) | Yes |
| enyo Box | — | On the wall | 20 × 20 | — | Fixed | — | No, always enyo's |
| PV | — | On the roof | 248 × 89 | — | Fixed | — | No, always enyo's |
| Car | — | Stands on the ground | 190 × 98 | — | Bottom centre ≈ (128, 496) | — | No, vehicles are not appliances |

The maximum image size **includes** the 4 px transparent margin. The SDK holds these values as `ENYO_SCENE_V1_MAX_IMAGE_SIZE`. An image larger than its type's maximum is **rejected** on release, not scaled down.

## Image format

| Property | Requirement |
|---|---|
| File format | **WebP** (`.webp` or `mimeType: 'image/webp'`) |
| Transparency | Alpha channel, **transparent background**. An image without transparency is rejected. |
| Colour space | sRGB |
| Background, frame | None: no background colour, no frame, no border |
| Resolution | **2×** the scene (canvas 1560 × 1200), so it is sharp on retina screens |
| Crop | Cropped to the device plus **4 px of transparent margin** on every side |
| Size | At most the maximum of its type (see the table above) |
| Shadow | Only a **soft contact shadow**, baked in semi-transparently. **No cast shadow**: the light in the scene comes from the kit. |
| Camera, light, focal length | **Exclusively from the Blender kit `enyo-scene-v1`** (not available yet). Never set your own. |

## The anchor

The anchor is the point of the image that enyo places exactly on the device's spot in the scene. It is given in **px of the image file** (2×), measured from the image's **top-left corner**.

| Mounting | Anchor |
|---|---|
| Standing on the ground (heat pump, battery) | **Bottom centre of the base**: where the device (or its plate) touches the floor |
| On the wall (inverter, wallbox) | **Bottom centre of the mounting plate**: the lower edge where the device sits on the wall |

The anchor must lie inside the image: `0 ≤ x ≤ width` and `0 ≤ y ≤ height`.

Anchors of the current renders, for orientation (2×, derived from the box position and the spot):

| Type | Image (2×) | Anchor (2×) |
|---|---|---|
| Heat pump (Lambda) | 214 × 274 | ≈ (106, 272) |
| Battery | 94 × 216 | ≈ (46, 214) |
| Inverter | 90 × 110 | ≈ (44, 108) |
| Wallbox | 38 × 114 | ≈ (18, 40) |

For a standing device the anchor usually sits horizontally in the middle and a few px above the bottom edge (the margin). For the wallbox the mounting plate is near the top, because the cable hangs below it.

## Winter image

Optional. The same device with **snow on its top surfaces**.

- **Same size** as the default image, to the pixel. A different size is rejected.
- **Same anchor**: the visual has one anchor for both images.
- Same format rules as the default image.

Without a winter image, enyo shows the default image all year.

## How to render one

> The Blender kit `enyo-scene-v1` is not available yet. These steps describe how it will be used.

1. Open the Blender kit **`enyo-scene-v1`**. It contains the house, the camera, the light and the spot of every device type.
2. Place the vendor's device model at the spot of its type, facing the camera like the existing devices. Do not move the camera or change the light or focal length.
3. Scale the device so it fits the type's box (see [Devices and their spots](#devices-and-their-spots)). Larger devices may use the full maximum; the image must not exceed it.
4. Render at 2× (1560 × 1200) with a transparent background, soft contact shadow only.
5. Crop to the device plus 4 px of transparent margin.
6. Export as WebP with alpha, sRGB.
7. Note the anchor in px of the cropped image.
8. Optional: render the winter version (snow on top surfaces) the same way, with the same crop.
9. Name the files after the device, e.g. `nibe-s2125.webp` and `nibe-s2125-winter.webp`.

## Declaring it in the package

The images are ordinary package files: the enyo CLI uploads them on `enyo release` to the public bucket like every other entry in `files`, and the visual refers to them **by name**.

```typescript
import {
    defineEnergyAppPackage,
    definePublicFile,
    EnyoApplianceTypeEnum,
} from '@enyo-energy/energy-app-sdk';

export default defineEnergyAppPackage({
    // ...
    compatibility: [{vendorName: 'NIBE', models: [
        {modelName: 'S2125-8', features: [/* ... */]},
        {modelName: 'S2125-12', features: [/* ... */]},
    ]}],
    files: [
        definePublicFile({name: 'nibe-s2125', path: './assets/scene/nibe-s2125.webp'}),
        definePublicFile({name: 'nibe-s2125-winter', path: './assets/scene/nibe-s2125-winter.webp'}),
    ],
    sceneVisuals: [{
        name: 'nibe-s2125',
        applianceType: EnyoApplianceTypeEnum.Heatpump,
        match: [{vendorName: 'NIBE', modelNames: ['S2125-8', 'S2125-12']}],
        images: {default: 'nibe-s2125', winter: 'nibe-s2125-winter'},
        anchor: {x: 107, y: 270},
        renderKit: 'enyo-scene-v1',
    }],
});
```

| Field | Meaning |
|---|---|
| `name` | Kebab-case, unique within the package. Appliances refer to it in `metadata.sceneVisualName`, so treat it as an API. |
| `applianceType` | `Heatpump`, `Storage`, `Inverter` or `Charger`. Other types have no spot in the scene. |
| `match` | Vendors and models from `compatibility`, like the compatibility list. Omit `modelNames` to match every model of the vendor. Omit `match` to use the visual for all of the app's devices of the type. |
| `images.default` | Name of the default image in `files`. |
| `images.winter` | Optional name of the winter image in `files`. |
| `anchor` | `{x, y}` in px of the image, see [The anchor](#the-anchor). |
| `renderKit` | Always `'enyo-scene-v1'` today. |

**Model only known at runtime.** Some apps learn the exact model only after connecting (for example over Modbus). Set the visual's name on the appliance:

```typescript
await appliances.save({
    // ...
    metadata: {
        // ...
        vendorName: 'NIBE',
        modelName: detectedModel,
        sceneVisualName: 'nibe-s2125',
    },
});
```

## Which visual an appliance gets

enyo picks, among the visuals of the appliance's type:

1. the visual named in `metadata.sceneVisualName`, if it exists and has the appliance's type;
2. otherwise a visual whose `match` names the appliance's vendor **and** model;
3. otherwise a visual whose `match` names the vendor without models;
4. otherwise the visual without `match`;
5. otherwise enyo's generic device.

Vendor and model names compare like in the compatibility list: case and extra whitespace are ignored. An unknown `sceneVisualName`, or one for another type, is ignored and enyo picks by vendor and model. `resolveSceneVisual()` in the SDK does exactly this, so you can test it.

## What is checked

`validatePackageSceneVisuals(definition, options)` checks the declarations. Run it in your own tests; whether and when the enyo CLI runs it on release is still open.

From the declaration:

- `name` missing, not kebab-case, or used twice
- `applianceType` without a spot in the scene
- `renderKit` other than `'enyo-scene-v1'`
- an image name not declared in `files`, or a file that is not WebP
- a `match` vendor or model not in `compatibility`
- two visuals of the same type matching the same vendor, the same model, or both without `match`
- an anchor with negative or non-numeric coordinates

From the image files, only when measurements are passed in `options.images`. The enyo CLI does not measure the files yet, so today these are **not checked on release**; check them yourself:

- an image without transparency
- an image larger than the maximum of its type
- an anchor outside the image
- a winter image of another size than the default image

## Checklist

- [ ] Rendered in the Blender kit `enyo-scene-v1` (once available), at the type's spot, camera, light and focal length untouched
- [ ] Device faces the camera like the existing devices
- [ ] 2× resolution, cropped to the device plus 4 px transparent margin
- [ ] Within the maximum size of its type
- [ ] WebP, alpha, sRGB, transparent background, no frame
- [ ] Soft contact shadow only, no cast shadow
- [ ] Anchor noted: bottom centre of the base (standing) or of the mounting plate (wall)
- [ ] Winter image, if any: snow on top surfaces, same size, same anchor
- [ ] Files declared in `files`, visual declared in `sceneVisuals`
- [ ] `validatePackageSceneVisuals()` passes

## Still open

The values here are measured from the current renders. Design still has to confirm:

- the exact camera angle and focal length, from the Blender scene;
- the final maximum size per type (today: the measured boxes; larger vendor devices may need a bit more room);
- the house picture without holes at the device spots.

Still missing as well: the Blender kit itself, and the image check in the enyo CLI.

Until design confirms, `ENYO_SCENE_V1_MAX_IMAGE_SIZE` holds the measured values and `sceneVisuals` is a preview. Once confirmed, `enyo-scene-v1` is frozen: if design later wants other values, they become `enyo-scene-v2` with a new constant, and v1 images stay valid.

---

# Part 2: Model images

## What it is

A model image is a front-view 3D rendering of **one device model**, without house or background. enyo shows it wherever a customer or installer sees or picks a device: the device picker in onboarding, the store's compatibility list, the device page of the app. Without one, enyo shows a generic device.

It belongs to a model in `compatibility`, so the app does not choose it at runtime: the customer picks the model, and the image comes with it. Models that look the same may share one file.

## Image format (`enyo-model-v1`)

| Property | Requirement |
|---|---|
| File format | **WebP** (`.webp` or `mimeType: 'image/webp'`) |
| Transparency | Alpha channel, **transparent background**. An image without transparency is rejected. |
| Colour space | sRGB |
| Background, frame | None: no background colour, no frame, no border, no text or logo added |
| Canvas | **Exactly 1024 × 1024 px**, square. Any other size is rejected. |
| View | **Straight front view**, camera at the device's mid-height, no tilt and no turn |
| Position | Centred horizontally. The device **stands on a baseline 64 px above the bottom edge** (wall devices: their lower edge sits on it). |
| Size in the canvas | Scaled so its **larger side is 896 px**, which leaves 64 px of margin on the tighter sides. Sizes are therefore not comparable between models, on purpose: every device fills the frame. |
| Shadow | Only a **soft contact shadow** below the device, baked in semi-transparently. No cast shadow. |
| Camera, light, focal length | **Exclusively from the Blender kit `enyo-model-v1`** (not available yet). Never set your own. |
| Materials, colours | The same device model as in the scene visual, so both images clearly show the same device. |

```
┌──────────────── 1024 ────────────────┐
│                64 px                 │
│        ┌───────────────────┐         │
│        │                   │         │
│        │      device       │  ← larger side = 896 px
│        │   (front view)    │         │
│        │                   │         │
│        └───────────────────┘         │
│  ─────────── baseline ────────────   │ ← 64 px above the bottom edge
│                64 px                 │
└──────────────────────────────────────┘
```

## How to render one

> The Blender kit `enyo-model-v1` is not available yet. These steps describe how it will be used.

1. Open the Blender kit **`enyo-model-v1`**. It contains the front camera, the light and the 1024 × 1024 frame with the baseline.
2. Place the device model on the baseline, centred, facing the camera straight on. Do not move the camera or change the light or focal length.
3. Scale the device so its larger side is 896 px.
4. Render at 1024 × 1024 with a transparent background, soft contact shadow only. **Do not crop.**
5. Export as WebP with alpha, sRGB.
6. Name the file after the model, e.g. `nibe-s2125-front.webp`.

## Declaring it in the package

```typescript
export default defineEnergyAppPackage({
    // ...
    files: [
        definePublicFile({name: 'nibe-s2125-front', path: './assets/models/nibe-s2125-front.webp'}),
    ],
    compatibility: [{vendorName: 'NIBE', models: [
        {modelName: 'S2125-8',  features: [/* ... */],
         modelImage: {file: 'nibe-s2125-front', renderKit: 'enyo-model-v1'}},
        // looks the same, shares the file
        {modelName: 'S2125-12', features: [/* ... */],
         modelImage: {file: 'nibe-s2125-front', renderKit: 'enyo-model-v1'}},
    ]}],
});
```

| Field | Meaning |
|---|---|
| `modelImage.file` | Name of the image in `files`. |
| `modelImage.renderKit` | Always `'enyo-model-v1'` today. |

## What is checked

`validatePackageModelImages(definition, options)` checks the declarations. Run it in your own tests; whether and when the enyo CLI runs it on release is still open.

- `modelImage` that is not an object, or has no `file`
- a file not declared in `files`, or not WebP
- `renderKit` other than `'enyo-model-v1'`

Only when measurements are passed in `options.images` (the enyo CLI does not measure the files yet, so check these yourself):

- an image without transparency
- an image that is not exactly 1024 × 1024 px

## Checklist

- [ ] Rendered in the Blender kit `enyo-model-v1` (once available), camera, light and focal length untouched
- [ ] Straight front view, centred, standing on the baseline
- [ ] Larger side 896 px, canvas exactly 1024 × 1024, not cropped
- [ ] WebP, alpha, sRGB, transparent background, no frame, no text
- [ ] Soft contact shadow only
- [ ] Same device look as its scene visual, if there is one
- [ ] File declared in `files`, `modelImage` set on every model it shows
- [ ] `validatePackageModelImages()` passes

## Still open

- The `enyo-model-v1` values (1024 px canvas, 64 px margin, baseline) are a proposal; design still has to confirm them.
- The Blender kit `enyo-model-v1` does not exist yet.
- The enyo CLI does not measure the image files yet.

Until then `modelImage` is a preview, and the values may still be adjusted before anyone ships images. Once confirmed, `enyo-model-v1` is frozen: other values become `enyo-model-v2` with a new constant (next to `ENYO_MODEL_V1_IMAGE_SIZE`), and v1 images stay valid.
