import {describe, expect, it} from 'vitest';
import type {EnergyAppPackageModelImage} from '../../../energy-app-package-definition.js';
import {
    assertValidPackageModelImages,
    PackageModelImagesSource,
    PackageModelImagesValidationError,
    validatePackageModelImages,
} from '../model-image-validators.js';

/** A package with one NIBE model carrying the given image. */
const source = (modelImage?: EnergyAppPackageModelImage): PackageModelImagesSource => ({
    files: [
        {name: 'nibe-s2125-front', path: './assets/nibe-s2125-front.webp'},
        {name: 'photo', path: './assets/photo.png'},
    ],
    compatibility: [{vendorName: 'NIBE', models: [{modelName: 'S2125-8', features: [], modelImage}]}],
});

const valid: EnergyAppPackageModelImage = {file: 'nibe-s2125-front', renderKit: 'enyo-model-v1'};

describe('validatePackageModelImages', () => {
    it('accepts models without image and a valid image', () => {
        expect(validatePackageModelImages(source()).ok).toBe(true);
        const result = validatePackageModelImages(source(valid), {
            images: {'nibe-s2125-front': {widthPx: 1024, heightPx: 1024, hasTransparency: true}},
        });
        expect(result.errors).toEqual([]);
    });

    it('rejects unknown files, non-WebP files and other render kits', () => {
        expect(validatePackageModelImages(source({...valid, file: 'missing'})).errors[0]).toContain('"missing" is not declared');
        expect(validatePackageModelImages(source({...valid, file: 'photo'})).errors[0]).toContain('must be a WebP');
        expect(validatePackageModelImages(source({...valid, renderKit: 'x' as 'enyo-model-v1'})).errors[0]).toContain('renderKit');
    });

    it('reports a null modelImage instead of throwing', () => {
        const result = validatePackageModelImages(source(null as unknown as EnergyAppPackageModelImage));
        expect(result.errors[0]).toContain('must be an object');
    });

    it('checks the measured image: transparency and exact canvas', () => {
        const {errors} = validatePackageModelImages(source(valid), {
            images: {'nibe-s2125-front': {widthPx: 800, heightPx: 1024, hasTransparency: false}},
        });
        expect(errors.some((e) => e.includes('has no transparency'))).toBe(true);
        expect(errors.some((e) => e.includes('needs exactly 1024 × 1024 px'))).toBe(true);
        expect(validatePackageModelImages(source(valid), {images: {}}).errors[0]).toContain('was not measured');
    });

    it('assertValidPackageModelImages throws on errors', () => {
        expect(() => assertValidPackageModelImages(source({...valid, file: 'missing'})))
            .toThrow(PackageModelImagesValidationError);
        expect(() => assertValidPackageModelImages(source(valid))).not.toThrow();
    });
});
