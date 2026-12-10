import {describe, expect, it} from 'vitest';
import type {EnergyAppPackageSceneVisual} from '../../../energy-app-package-definition.js';
import {EnyoApplianceTypeEnum} from '../../../types/enyo-appliance.js';
import {
    assertValidPackageSceneVisuals,
    PackageSceneVisualsSource,
    PackageSceneVisualsValidationError,
    resolveSceneVisual,
    SceneImageMeasurement,
    validatePackageSceneVisuals,
} from '../scene-visual-validators.js';

/** A valid heat pump visual, overridable field by field. */
const visual = (over: Partial<EnergyAppPackageSceneVisual> = {}): EnergyAppPackageSceneVisual => ({
    name: 'nibe-s2125',
    applianceType: EnyoApplianceTypeEnum.Heatpump,
    match: [{vendorName: 'NIBE', modelNames: ['S2125-8']}],
    images: {default: 'nibe-s2125', winter: 'nibe-s2125-winter'},
    anchor: {x: 107, y: 270},
    renderKit: 'enyo-scene-v1',
    ...over,
});

/** A package with the files and compatibility the visuals refer to. */
const source = (sceneVisuals: EnergyAppPackageSceneVisual[]): PackageSceneVisualsSource => ({
    sceneVisuals,
    files: [
        {name: 'nibe-s2125', path: './assets/nibe-s2125.webp'},
        {name: 'nibe-s2125-winter', path: './assets/nibe-s2125-winter.webp'},
        {name: 'nibe-generic', path: './assets/nibe-generic.webp'},
        {name: 'photo', path: './assets/photo.png'},
    ],
    compatibility: [{vendorName: 'NIBE', models: [{modelName: 'S2125-8'}, {modelName: 'S2125-12'}]}] as PackageSceneVisualsSource['compatibility'],
});

/** A measurement that passes every image check for a heat pump. */
const measured = (over: Partial<SceneImageMeasurement> = {}): SceneImageMeasurement => ({
    widthPx: 214, heightPx: 274, hasTransparency: true, ...over,
});

describe('validatePackageSceneVisuals', () => {
    it('accepts no visuals and a valid declaration', () => {
        expect(validatePackageSceneVisuals({...source([]), sceneVisuals: undefined}).ok).toBe(true);
        const result = validatePackageSceneVisuals(source([visual()]), {
            images: {'nibe-s2125': measured(), 'nibe-s2125-winter': measured()},
        });
        expect(result.errors).toEqual([]);
    });

    it('rejects unknown files and images that are not WebP', () => {
        const {errors} = validatePackageSceneVisuals(source([visual({images: {default: 'missing', winter: 'photo'}})]));
        expect(errors.some((e) => e.includes('"missing" is not declared'))).toBe(true);
        expect(errors.some((e) => e.includes('"photo" must be a WebP'))).toBe(true);
    });

    it('rejects types without a spot, other render kits, bad names and bad anchors', () => {
        const {errors} = validatePackageSceneVisuals(source([visual({
            name: 'NIBE S2125',
            applianceType: EnyoApplianceTypeEnum.Meter,
            renderKit: 'other' as 'enyo-scene-v1',
            anchor: {x: -1, y: 10},
        })]));
        expect(errors.some((e) => e.includes('kebab-case'))).toBe(true);
        expect(errors.some((e) => e.includes('has no spot in the scene'))).toBe(true);
        expect(errors.some((e) => e.includes('renderKit'))).toBe(true);
        expect(errors.some((e) => e.includes('anchor needs'))).toBe(true);
    });

    it('rejects vendors and models that are not in compatibility', () => {
        const {errors} = validatePackageSceneVisuals(source([visual({
            match: [{vendorName: 'Daikin'}, {vendorName: 'nibe', modelNames: ['F2120']}],
        })]));
        expect(errors.some((e) => e.includes('vendor "Daikin" is not in'))).toBe(true);
        expect(errors.some((e) => e.includes('model "F2120" is not declared'))).toBe(true);
    });

    it('rejects two visuals matching the same device, and duplicate names', () => {
        const {errors} = validatePackageSceneVisuals(source([
            visual(),
            visual({name: 'nibe-s2125', match: [{vendorName: 'NIBE ', modelNames: ['s2125-8']}]}),
            visual({name: 'all-a', match: undefined}),
            visual({name: 'all-b', match: undefined}),
        ]));
        expect(errors.some((e) => e.includes('duplicate name'))).toBe(true);
        expect(errors.some((e) => e.includes('model "NIBE s2125-8" is already matched by "nibe-s2125"'))).toBe(true);
        expect(errors.some((e) => e.includes('already matched by "all-a"'))).toBe(true);
    });

    it('allows a vendor-wide visual next to a model visual and a fallback', () => {
        const {errors} = validatePackageSceneVisuals(source([
            visual(),
            visual({name: 'nibe-generic', match: [{vendorName: 'NIBE'}], images: {default: 'nibe-generic'}}),
            visual({name: 'fallback', match: undefined, images: {default: 'nibe-generic'}}),
        ]));
        expect(errors).toEqual([]);
    });

    it('checks the measured images: transparency, size, anchor and winter size', () => {
        const {errors} = validatePackageSceneVisuals(source([visual({anchor: {x: 107, y: 300}})]), {
            images: {
                'nibe-s2125': measured({hasTransparency: false, widthPx: 300}),
                'nibe-s2125-winter': measured(),
            },
        });
        expect(errors.some((e) => e.includes('has no transparency'))).toBe(true);
        expect(errors.some((e) => e.includes('allows at most 214 × 274 px'))).toBe(true);
        expect(errors.some((e) => e.includes('lies outside'))).toBe(true);
        expect(errors.some((e) => e.includes('same size as the default'))).toBe(true);
    });

    it('requires a measurement for every image once measurements are given', () => {
        const {errors} = validatePackageSceneVisuals(source([visual()]), {images: {'nibe-s2125': measured()}});
        expect(errors.some((e) => e.includes('"nibe-s2125-winter" was not measured'))).toBe(true);
    });

    it('reports null and undefined entries instead of throwing', () => {
        const result = validatePackageSceneVisuals(
            source([null, visual(), undefined] as unknown as EnergyAppPackageSceneVisual[]),
        );
        expect(result.ok).toBe(false);
        expect(result.errors).toEqual([
            'sceneVisuals[0]: must be an object.',
            'sceneVisuals[2]: must be an object.',
        ]);
    });

    it('assertValidPackageSceneVisuals throws on errors', () => {
        expect(() => assertValidPackageSceneVisuals(source([visual({images: {default: 'missing'}})])))
            .toThrow(PackageSceneVisualsValidationError);
        expect(assertValidPackageSceneVisuals(source([visual()]))).toHaveLength(1);
    });
});

describe('resolveSceneVisual', () => {
    const visuals = [
        visual(),
        visual({name: 'nibe-generic', match: [{vendorName: 'NIBE'}], images: {default: 'nibe-generic'}}),
        visual({name: 'fallback', match: undefined}),
        visual({name: 'battery', applianceType: EnyoApplianceTypeEnum.Storage, match: undefined}),
    ];
    const heatpump = EnyoApplianceTypeEnum.Heatpump;

    it('prefers model over vendor over fallback', () => {
        expect(resolveSceneVisual(visuals, {type: heatpump, vendorName: 'nibe', modelName: ' S2125-8 '})?.name).toBe('nibe-s2125');
        expect(resolveSceneVisual(visuals, {type: heatpump, vendorName: 'NIBE', modelName: 'S2125-12'})?.name).toBe('nibe-generic');
        expect(resolveSceneVisual(visuals, {type: heatpump, vendorName: 'Daikin'})?.name).toBe('fallback');
    });

    it('lets sceneVisualName override match, but only for the same type', () => {
        expect(resolveSceneVisual(visuals, {type: heatpump, vendorName: 'NIBE', modelName: 'S2125-8', sceneVisualName: 'fallback'})?.name)
            .toBe('fallback');
        expect(resolveSceneVisual(visuals, {type: heatpump, vendorName: 'NIBE', modelName: 'S2125-8', sceneVisualName: 'battery'})?.name)
            .toBe('nibe-s2125');
        expect(resolveSceneVisual(visuals, {type: heatpump, sceneVisualName: 'unknown'})?.name).toBe('fallback');
    });

    it('returns undefined when nothing fits', () => {
        expect(resolveSceneVisual(undefined, {type: heatpump})).toBeUndefined();
        expect(resolveSceneVisual(visuals, {type: EnyoApplianceTypeEnum.Charger})).toBeUndefined();
    });
});
