/**
 * Validation of the model images declared on a package's compatibility models
 * ({@link EnergyAppPackageCompatibilityModel.modelImage}): front-view 3D
 * renderings shown in onboarding and wherever enyo lists a device.
 *
 * The declarations can be checked from the definition alone. The image checks
 * (transparency, canvas size) need the image files: the caller measures
 * them and passes the measurements in
 * {@link PackageModelImagesValidationOptions.images}.
 */

import type {EnergyAppPackageDefinition} from '../../energy-app-package-definition.js';
import {resolvePublicFile} from '../files/define-public-file.js';
import {isWebpPublicFile} from '../files/public-file-validators.js';
import type {SceneImageMeasurement} from '../scene-visuals/scene-visual-validators.js';

/**
 * Canvas of a model image in render kit `enyo-model-v1`, in px.
 *
 * **Preview:** a proposal, not yet confirmed by design. Once confirmed it never
 * changes; another canvas would come with `enyo-model-v2` and a new constant.
 *
 * @experimental
 */
export const ENYO_MODEL_V1_IMAGE_SIZE = {widthPx: 1024, heightPx: 1024} as const;

/** Options for {@link validatePackageModelImages}. */
export interface PackageModelImagesValidationOptions {
    /**
     * Measurements of the image files, keyed by file name. When given, every
     * model image must be measured, and transparency and canvas size are
     * checked. The enyo CLI does not pass them yet; leave them out to check only
     * the declarations.
     */
    images?: Record<string, SceneImageMeasurement>;
}

/** The parts of a package definition the model image validator reads. */
export type PackageModelImagesSource = Pick<EnergyAppPackageDefinition, 'compatibility' | 'files'>;

/** The outcome of validating a package's model images. */
export interface PackageModelImagesValidationResult {
    /** True when there are no blocking `errors`. */
    ok: boolean;
    /** Blocking problems; these must be fixed before releasing. */
    errors: string[];
    /** Advisory problems. */
    warnings: string[];
}

/**
 * Thrown by {@link assertValidPackageModelImages} when the model images fail
 * validation. The message lists every blocking error.
 */
export class PackageModelImagesValidationError extends Error {
    /** The individual blocking errors that caused the failure. */
    public readonly errors: string[];

    /**
     * @param errors - The blocking validation errors.
     */
    constructor(errors: string[]) {
        super(`Invalid model images:\n- ${errors.join('\n- ')}`);
        this.name = 'PackageModelImagesValidationError';
        this.errors = errors;
    }
}

/** The only render kit for model images that exists today. */
const RENDER_KIT = 'enyo-model-v1';

/**
 * Validates the model images of every compatibility model.
 *
 * Errors:
 * - `modelImage` that is not an object, or without a `file`;
 * - a file that is not declared in `files`, or is not WebP;
 * - a render kit other than `'enyo-model-v1'`.
 *
 * With {@link PackageModelImagesValidationOptions.images} also:
 * - an image that was not measured or has no transparency;
 * - an image that is not exactly {@link ENYO_MODEL_V1_IMAGE_SIZE}.
 *
 * Models without `modelImage` are fine; enyo then shows a generic device.
 *
 * @param source - The package definition, or its `compatibility` and `files`.
 * @param options - See {@link PackageModelImagesValidationOptions}.
 * @returns The {@link PackageModelImagesValidationResult}.
 *
 * @example
 * ```typescript
 * const {ok, errors} = validatePackageModelImages(packageDef);
 * if (!ok) throw new Error(errors.join('\n'));
 * ```
 */
export function validatePackageModelImages(
    source: PackageModelImagesSource,
    options: PackageModelImagesValidationOptions = {},
): PackageModelImagesValidationResult {
    const errors: string[] = [];
    const warnings: string[] = [];

    (Array.isArray(source.compatibility) ? source.compatibility : []).forEach((vendor, vendorIndex) => {
        (Array.isArray(vendor?.models) ? vendor.models : []).forEach((model, modelIndex) => {
            const image = model?.modelImage;
            if (image === undefined) return;
            const at = `compatibility[${vendorIndex}].models[${modelIndex}] (${model.modelName || '?'}).modelImage`;

            if (!image || typeof image !== 'object') {
                errors.push(`${at}: must be an object.`);
                return;
            }
            if (image.renderKit !== RENDER_KIT) {
                errors.push(`${at}: renderKit must be "${RENDER_KIT}".`);
            }
            if (typeof image.file !== 'string' || image.file.trim() === '') {
                errors.push(`${at}: file must name a file from \`files\`.`);
                return;
            }
            const file = resolvePublicFile(source.files, image.file);
            if (!file) {
                errors.push(`${at}: file "${image.file}" is not declared in \`files\`.`);
                return;
            }
            if (!isWebpPublicFile(file)) {
                errors.push(`${at}: file "${image.file}" must be a WebP image (${RENDER_KIT}).`);
            }
            if (!options.images) return;

            const measured = options.images[image.file];
            if (!measured) {
                errors.push(`${at}: file "${image.file}" was not measured.`);
                return;
            }
            if (!measured.hasTransparency) {
                errors.push(`${at}: file "${image.file}" has no transparency; the background must be transparent.`);
            }
            const {widthPx, heightPx} = ENYO_MODEL_V1_IMAGE_SIZE;
            if (measured.widthPx !== widthPx || measured.heightPx !== heightPx) {
                errors.push(
                    `${at}: file "${image.file}" is ${measured.widthPx} × ${measured.heightPx} px; `
                    + `${RENDER_KIT} needs exactly ${widthPx} × ${heightPx} px.`,
                );
            }
        });
    });

    return {ok: errors.length === 0, errors, warnings};
}

/**
 * Like {@link validatePackageModelImages}, but throws
 * {@link PackageModelImagesValidationError} when there are blocking errors.
 *
 * @param source - The package definition, or its `compatibility` and `files`.
 * @param options - See {@link PackageModelImagesValidationOptions}.
 * @throws {PackageModelImagesValidationError} When validation produces any error.
 */
export function assertValidPackageModelImages(
    source: PackageModelImagesSource,
    options: PackageModelImagesValidationOptions = {},
): void {
    const {ok, errors} = validatePackageModelImages(source, options);
    if (!ok) throw new PackageModelImagesValidationError(errors);
}
