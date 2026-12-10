/**
 * Validation and resolution of a package's scene visuals
 * ({@link EnergyAppPackageDefinition.sceneVisuals}): renderings of the app's
 * devices for the enyo house scene.
 *
 * The declarations can be checked from the definition alone (names, file
 * references, matches, anchor). The image checks (transparency, size, anchor
 * inside the image) need the image files; the enyo CLI measures them and
 * passes the measurements in {@link PackageSceneVisualsValidationOptions.images}.
 *
 * Use {@link validatePackageSceneVisuals} for the non-throwing result,
 * {@link assertValidPackageSceneVisuals} to throw on failure, and
 * {@link resolveSceneVisual} to see which visual enyo shows for an appliance.
 */

import type {
    EnergyAppPackageDefinition,
    EnergyAppPackagePublicFile,
    EnergyAppPackageSceneVisual,
} from '../../energy-app-package-definition.js';
import {EnyoApplianceTypeEnum} from '../../types/enyo-appliance.js';
import {resolvePublicFile} from '../files/define-public-file.js';
import {normalizeCompatibilityName} from '../compatibility/compatibility-names.js';

/** Maximum width and height of a scene image, in px of the image file. */
export interface EnyoSceneImageMaxSize {
    /** Maximum width in px. */
    widthPx: number;
    /** Maximum height in px. */
    heightPx: number;
}

/**
 * The largest image allowed per appliance type in render kit `enyo-scene-v1`,
 * at 2× resolution (scene canvas 1560 × 1200 px), including the 4 px margin.
 * Only these types have a spot in the scene.
 *
 * The values are the boxes of the current renders. They are provisional until
 * design confirms the final sizes from the Blender scene.
 */
export const ENYO_SCENE_V1_MAX_IMAGE_SIZE: Readonly<Partial<Record<EnyoApplianceTypeEnum, EnyoSceneImageMaxSize>>> = {
    [EnyoApplianceTypeEnum.Heatpump]: {widthPx: 214, heightPx: 274},
    [EnyoApplianceTypeEnum.Storage]: {widthPx: 94, heightPx: 216},
    [EnyoApplianceTypeEnum.Inverter]: {widthPx: 90, heightPx: 110},
    [EnyoApplianceTypeEnum.Charger]: {widthPx: 38, heightPx: 114},
};

/** What the CLI measured in one image file. */
export interface SceneImageMeasurement {
    /** Width of the image in px. */
    widthPx: number;
    /** Height of the image in px. */
    heightPx: number;
    /** Whether the image has an alpha channel with at least one transparent pixel. */
    hasTransparency: boolean;
}

/** Options for {@link validatePackageSceneVisuals}. */
export interface PackageSceneVisualsValidationOptions {
    /**
     * Measurements of the image files, keyed by file name. When given, every
     * image a visual uses must be measured, and transparency, size and anchor
     * are checked against them. The enyo CLI always passes them; leave them
     * out to check only the declarations.
     */
    images?: Record<string, SceneImageMeasurement>;
}

/** The parts of a package definition the scene visual validator reads. */
export type PackageSceneVisualsSource = Pick<EnergyAppPackageDefinition, 'sceneVisuals' | 'files' | 'compatibility'>;

/** The outcome of validating a package's scene visuals. */
export interface PackageSceneVisualsValidationResult {
    /** True when there are no blocking `errors`. */
    ok: boolean;
    /** Blocking problems; these must be fixed before releasing. */
    errors: string[];
    /** Advisory problems. */
    warnings: string[];
}

/**
 * Thrown by {@link assertValidPackageSceneVisuals} when the scene visuals fail
 * validation. The message lists every blocking error.
 */
export class PackageSceneVisualsValidationError extends Error {
    /** The individual blocking errors that caused the failure. */
    public readonly errors: string[];

    /**
     * @param errors - The blocking validation errors.
     */
    constructor(errors: string[]) {
        super(`Invalid scene visuals:\n- ${errors.join('\n- ')}`);
        this.name = 'PackageSceneVisualsValidationError';
        this.errors = errors;
    }
}

/** The only render kit that exists today. */
const RENDER_KIT = 'enyo-scene-v1';

/** A visual's `name`: a kebab-case slug. */
const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/**
 * Tests whether a declared public file is a WebP image, by its MIME type when
 * set and by its extension otherwise.
 *
 * @param file - The declared public file.
 * @returns True for WebP.
 */
function isWebp(file: EnergyAppPackagePublicFile): boolean {
    if (file.mimeType) return file.mimeType.toLowerCase() === 'image/webp';
    return file.path.toLowerCase().endsWith('.webp');
}

/**
 * Checks one image reference of a visual: declared in `files`, WebP, and,
 * when measured, transparent, within the type's maximum size and containing
 * the anchor.
 *
 * @param visual - The visual the image belongs to.
 * @param fileName - The referenced file name.
 * @param at - Human-readable location, used in messages.
 * @param source - The package parts being validated.
 * @param options - The validation options with the measurements.
 * @param errors - Collector for blocking problems.
 * @returns The measurement of the image, when one was given.
 */
function validateImage(
    visual: EnergyAppPackageSceneVisual,
    fileName: string | undefined,
    at: string,
    source: PackageSceneVisualsSource,
    options: PackageSceneVisualsValidationOptions,
    errors: string[],
): SceneImageMeasurement | undefined {
    if (typeof fileName !== 'string' || fileName.trim() === '') {
        errors.push(`${at}: must name a file from \`files\`.`);
        return undefined;
    }
    const file = resolvePublicFile(source.files, fileName);
    if (!file) {
        errors.push(`${at}: file "${fileName}" is not declared in \`files\`.`);
        return undefined;
    }
    if (!isWebp(file)) {
        errors.push(`${at}: file "${fileName}" must be a WebP image (${RENDER_KIT}).`);
    }
    if (!options.images) return undefined;

    const image = options.images[fileName];
    if (!image) {
        errors.push(`${at}: file "${fileName}" was not measured.`);
        return undefined;
    }
    if (!image.hasTransparency) {
        errors.push(`${at}: file "${fileName}" has no transparency; the background must be transparent.`);
    }
    const max = ENYO_SCENE_V1_MAX_IMAGE_SIZE[visual.applianceType];
    if (max && (image.widthPx > max.widthPx || image.heightPx > max.heightPx)) {
        errors.push(
            `${at}: file "${fileName}" is ${image.widthPx} × ${image.heightPx} px; `
            + `${visual.applianceType} allows at most ${max.widthPx} × ${max.heightPx} px.`,
        );
    }
    const anchor = visual.anchor;
    if (isValidAnchor(visual) && (anchor.x > image.widthPx || anchor.y > image.heightPx)) {
        errors.push(
            `${at}: anchor (${anchor.x}, ${anchor.y}) lies outside the `
            + `${image.widthPx} × ${image.heightPx} px image "${fileName}".`,
        );
    }
    return image;
}

/**
 * Tests whether a visual's anchor has two finite, non-negative coordinates.
 *
 * @param visual - The visual.
 * @returns True when the anchor is well formed.
 */
function isValidAnchor(visual: EnergyAppPackageSceneVisual): boolean {
    const anchor = visual.anchor;
    return Number.isFinite(anchor?.x) && Number.isFinite(anchor?.y) && anchor.x >= 0 && anchor.y >= 0;
}

/**
 * Checks a visual's `match` against the compatibility list and records each
 * matched vendor and model, so a second visual matching the same device is
 * reported.
 *
 * @param visual - The visual.
 * @param at - Human-readable location of the visual, used in messages.
 * @param source - The package parts being validated.
 * @param claimed - Match keys already taken, per appliance type, with the visual that took them.
 * @param errors - Collector for blocking problems.
 */
function validateMatch(
    visual: EnergyAppPackageSceneVisual,
    at: string,
    source: PackageSceneVisualsSource,
    claimed: Map<string, string>,
    errors: string[],
): void {
    /** Records a match key, reporting it when another visual has it already. */
    const claim = (key: string, what: string): void => {
        const fullKey = `${visual.applianceType}|${key}`;
        const owner = claimed.get(fullKey);
        if (owner !== undefined) {
            errors.push(`${at}: ${what} is already matched by "${owner}".`);
        } else {
            claimed.set(fullKey, visual.name);
        }
    };

    if (visual.match === undefined) {
        claim('*', `every ${visual.applianceType} (no \`match\`)`);
        return;
    }
    if (!Array.isArray(visual.match) || visual.match.length === 0) {
        errors.push(`${at}: match must be a non-empty array; omit it to match every device of the type.`);
        return;
    }

    visual.match.forEach((entry, index) => {
        const matchAt = `${at}.match[${index}]`;
        if (typeof entry?.vendorName !== 'string' || entry.vendorName.trim() === '') {
            errors.push(`${matchAt}: vendorName must be a non-empty string.`);
            return;
        }
        const vendorKey = normalizeCompatibilityName(entry.vendorName);
        const vendor = (source.compatibility ?? []).find(
            (candidate) => normalizeCompatibilityName(candidate.vendorName ?? '') === vendorKey,
        );
        if (!vendor) {
            errors.push(`${matchAt}: vendor "${entry.vendorName}" is not in \`compatibility\`.`);
            return;
        }
        if (entry.modelNames === undefined) {
            claim(vendorKey, `vendor "${entry.vendorName}"`);
            return;
        }
        if (!Array.isArray(entry.modelNames) || entry.modelNames.length === 0) {
            errors.push(`${matchAt}: modelNames must be a non-empty array; omit it to match every model.`);
            return;
        }
        const declaredModels = new Set((vendor.models ?? []).map((model) => normalizeCompatibilityName(model.modelName ?? '')));
        for (const modelName of entry.modelNames) {
            const modelKey = normalizeCompatibilityName(modelName ?? '');
            if (declaredModels.size > 0 && !declaredModels.has(modelKey)) {
                errors.push(`${matchAt}: model "${modelName}" is not declared for "${entry.vendorName}" in \`compatibility\`.`);
                continue;
            }
            claim(`${vendorKey}|${modelKey}`, `model "${entry.vendorName.trim()} ${String(modelName).trim()}"`);
        }
    });
}

/**
 * Validates a package's scene visuals.
 *
 * Errors:
 * - a name that is missing, not a kebab-case slug, or used twice;
 * - an appliance type without a spot in the scene (only Heatpump, Storage,
 *   Inverter and Charger have one);
 * - a render kit other than `'enyo-scene-v1'`;
 * - an image that is not declared in `files` or is not WebP;
 * - a `match` with a vendor or model that is not in `compatibility`, or a
 *   vendor, model or "every device" that two visuals of the same type match;
 * - an anchor with negative or non-finite coordinates.
 *
 * With {@link PackageSceneVisualsValidationOptions.images} also:
 * - an image that was not measured or has no transparency;
 * - an image larger than {@link ENYO_SCENE_V1_MAX_IMAGE_SIZE} for its type;
 * - an anchor outside the image;
 * - a winter image of another size than the default image.
 *
 * @param source - The package definition, or its `sceneVisuals`, `files` and `compatibility`.
 * @param options - See {@link PackageSceneVisualsValidationOptions}.
 * @returns The {@link PackageSceneVisualsValidationResult}.
 *
 * @example
 * ```typescript
 * const {ok, errors} = validatePackageSceneVisuals(packageDef);
 * if (!ok) throw new Error(errors.join('\n'));
 * ```
 */
export function validatePackageSceneVisuals(
    source: PackageSceneVisualsSource,
    options: PackageSceneVisualsValidationOptions = {},
): PackageSceneVisualsValidationResult {
    const errors: string[] = [];
    const warnings: string[] = [];
    const visuals = source.sceneVisuals;

    if (visuals === undefined) return {ok: true, errors, warnings};
    if (!Array.isArray(visuals)) {
        errors.push('`sceneVisuals` must be an array.');
        return {ok: false, errors, warnings};
    }

    const names = new Set<string>();
    const claimed = new Map<string, string>();

    visuals.forEach((visual, index) => {
        // A definition built in JS (or from a conditional spread) can hold
        // null or undefined entries; report them instead of crashing below.
        if (!visual || typeof visual !== 'object') {
            errors.push(`sceneVisuals[${index}]: must be an object.`);
            return;
        }
        const at = `sceneVisuals[${index}] (${visual.name || '?'})`;

        if (typeof visual?.name !== 'string' || visual.name.trim() === '') {
            errors.push(`${at}: name is required.`);
        } else if (!SLUG_RE.test(visual.name)) {
            errors.push(`${at}: name must be a kebab-case slug, e.g. "nibe-s2125".`);
        } else if (names.has(visual.name)) {
            errors.push(`${at}: duplicate name "${visual.name}".`);
        } else {
            names.add(visual.name);
        }

        if (!ENYO_SCENE_V1_MAX_IMAGE_SIZE[visual?.applianceType]) {
            errors.push(
                `${at}: applianceType "${visual?.applianceType}" has no spot in the scene; `
                + `allowed are ${Object.keys(ENYO_SCENE_V1_MAX_IMAGE_SIZE).join(', ')}.`,
            );
        }

        if (visual?.renderKit !== RENDER_KIT) {
            errors.push(`${at}: renderKit must be "${RENDER_KIT}".`);
        }

        if (!isValidAnchor(visual)) {
            errors.push(`${at}: anchor needs finite, non-negative x and y in px.`);
        }

        validateMatch(visual, at, source, claimed, errors);

        const defaultImage = validateImage(visual, visual?.images?.default, `${at}.images.default`, source, options, errors);
        if (visual?.images?.winter !== undefined) {
            const winterImage = validateImage(visual, visual.images.winter, `${at}.images.winter`, source, options, errors);
            if (defaultImage && winterImage
                && (defaultImage.widthPx !== winterImage.widthPx || defaultImage.heightPx !== winterImage.heightPx)) {
                errors.push(`${at}.images.winter: must have the same size as the default image.`);
            }
        }
    });

    return {ok: errors.length === 0, errors, warnings};
}

/**
 * Like {@link validatePackageSceneVisuals}, but throws
 * {@link PackageSceneVisualsValidationError} when there are blocking errors.
 *
 * @param source - The package definition, or its `sceneVisuals`, `files` and `compatibility`.
 * @param options - See {@link PackageSceneVisualsValidationOptions}.
 * @returns The validated scene visuals.
 * @throws {PackageSceneVisualsValidationError} When validation produces any error.
 */
export function assertValidPackageSceneVisuals(
    source: PackageSceneVisualsSource,
    options: PackageSceneVisualsValidationOptions = {},
): EnergyAppPackageSceneVisual[] | undefined {
    const {ok, errors} = validatePackageSceneVisuals(source, options);
    if (!ok) throw new PackageSceneVisualsValidationError(errors);
    return source.sceneVisuals;
}

/** The appliance facts {@link resolveSceneVisual} picks a visual by. */
export interface SceneVisualAppliance {
    /** The appliance type. */
    type: EnyoApplianceTypeEnum;
    /** The appliance's `metadata.vendorName`. */
    vendorName?: string;
    /** The appliance's `metadata.modelName`. */
    modelName?: string;
    /** The appliance's `metadata.sceneVisualName`. */
    sceneVisualName?: string;
}

/**
 * Picks the scene visual enyo shows for an appliance, in this order:
 *
 * 1. the visual named in `sceneVisualName`, when it exists and has the
 *    appliance's type;
 * 2. a visual whose `match` names the appliance's vendor and model;
 * 3. a visual whose `match` names the vendor without models;
 * 4. the visual of the type without `match`.
 *
 * Vendor and model names compare like in the compatibility list (case and
 * extra whitespace are ignored).
 *
 * @param visuals - The package's scene visuals.
 * @param appliance - The appliance's type, vendor, model and `sceneVisualName`.
 * @returns The visual, or `undefined` when enyo shows its generic device.
 *
 * @example
 * ```typescript
 * const visual = resolveSceneVisual(packageDef.sceneVisuals, {
 *     type: EnyoApplianceTypeEnum.Heatpump, vendorName: 'NIBE', modelName: 'S2125-8',
 * });
 * ```
 */
export function resolveSceneVisual(
    visuals: EnergyAppPackageSceneVisual[] | undefined,
    appliance: SceneVisualAppliance,
): EnergyAppPackageSceneVisual | undefined {
    const ofType = (visuals ?? []).filter((visual) => visual.applianceType === appliance.type);

    if (appliance.sceneVisualName !== undefined) {
        const named = ofType.find((visual) => visual.name === appliance.sceneVisualName);
        if (named) return named;
    }

    const vendorKey = appliance.vendorName !== undefined ? normalizeCompatibilityName(appliance.vendorName) : undefined;
    const modelKey = appliance.modelName !== undefined ? normalizeCompatibilityName(appliance.modelName) : undefined;

    if (vendorKey !== undefined) {
        const forVendor = (visual: EnergyAppPackageSceneVisual) =>
            (visual.match ?? []).filter((entry) => normalizeCompatibilityName(entry.vendorName) === vendorKey);

        if (modelKey !== undefined) {
            const byModel = ofType.find((visual) => forVendor(visual).some((entry) =>
                entry.modelNames?.some((name) => normalizeCompatibilityName(name) === modelKey)));
            if (byModel) return byModel;
        }
        const byVendor = ofType.find((visual) => forVendor(visual).some((entry) => entry.modelNames === undefined));
        if (byVendor) return byVendor;
    }

    return ofType.find((visual) => visual.match === undefined);
}
