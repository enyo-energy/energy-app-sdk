import {describe, expect, it} from 'vitest';
import {
    EnergyAppPackageCategory as Cat,
    EnergyAppPackageConnectionTypeEnum as C,
    type EnergyAppPackageCompatibilityModel,
    type EnergyAppPackageConnectionOption,
} from '../../../energy-app-package-definition.js';
import {
    EnergyAppModelFeatureEnum as F,
    EnergyAppModelFeatureSupportEnum as Support,
    EnergyAppModelLimitationEnum as L,
    EnergyAppModelRequirementEnum as R,
    EnergyAppModelSystemTypeEnum as S,
    EnergyAppModelTemperatureEnum as T,
} from '../../../energy-app-model-feature.enum.js';
import {getModelFeaturesForCategory} from '../model-feature-categories.js';
import {getModelFeatureSupport} from '../feature-support.js';
import {EnergyAppModelOptimizationLevelEnum as O, getModelOptimizationLevel} from '../optimization-level.js';
import {
    ENERGY_APP_MODEL_SYSTEM_TYPE_LABELS,
    ENERGY_APP_MODEL_TEMPERATURE_LABELS,
} from '../compatibility-labels.js';
import {COMPATIBILITY_SHORT_NOTE_MAX_LENGTH, validatePackageCompatibility} from '../compatibility-validators.js';
import {findCompatibleAppOptions} from '../compatible-app-options.js';

const NOTE = (de: string, en = de) => [{language: 'de' as const, value: de}, {language: 'en' as const, value: en}];

/**
 * Validates a package with one heat pump model and the given connection options.
 *
 * @param model - Fields merged into the model.
 * @param connectionTypes - The package's connection options.
 * @returns The validation result.
 */
function run(model: Partial<EnergyAppPackageCompatibilityModel>, connectionTypes: EnergyAppPackageConnectionOption[] = [{type: C.ModbusTcp}]) {
    return validatePackageCompatibility({
        categories: [Cat.HeatPump],
        connectionTypes,
        compatibility: [{vendorName: 'V', models: [{modelName: 'M', features: [], ...model}]}],
    });
}

describe('comparison features', () => {
    it('lists the new heat pump features for the heat pump category', () => {
        const features = getModelFeaturesForCategory(Cat.HeatPump);
        for (const f of [F.HeatpumpHeatEnergyReadout, F.HeatpumpFaultReadout, F.HeatpumpHeatingCurveReadout, F.HeatpumpTimeProgramControl]) {
            expect(features).toContain(f);
        }
    });

    it('puts the battery readout on batteries and hybrid inverters, the PV readout on inverters', () => {
        expect(getModelFeaturesForCategory(Cat.BatteryStorage)).toContain(F.BatteryStateReadout);
        expect(getModelFeaturesForCategory(Cat.Inverter)).toEqual(expect.arrayContaining([F.BatteryStateReadout, F.PvProductionReadout]));
        expect(getModelFeaturesForCategory(Cat.BatteryStorage)).not.toContain(F.PvProductionReadout);
    });

    it('has labels for every temperature and system type', () => {
        for (const value of [...Object.values(T), ...Object.values(S)]) {
            const label = {...ENERGY_APP_MODEL_TEMPERATURE_LABELS, ...ENERGY_APP_MODEL_SYSTEM_TYPE_LABELS}[value];
            expect(label?.name.de, value).toBeTruthy();
            expect(label?.name.en, value).toBeTruthy();
        }
    });
});

describe('validatePackageCompatibility — comparison data', () => {
    it('accepts a complete declaration', () => {
        const result = run({
            features: [F.HeatpumpDhwBoost, F.HeatpumpFaultReadout],
            requirements: [R.Gateway],
            limitations: [L.DelayedReadings],
            featuresRequiringAccessory: [F.HeatpumpFaultReadout],
            readableTemperatures: [T.Flow, T.Return, T.Room],
            readingIntervalSeconds: 10,
            featureNotes: {[F.HeatpumpDhwBoost]: NOTE('bis 60 °C', 'up to 60 °C'), [F.HeatpumpFaultReadout]: NOTE('mit WPM-Regler', 'with WPM controller')},
            requirementNotes: {[R.Gateway]: NOTE('ISG web')},
        });
        expect(result.errors).toEqual([]);
        expect(result.warnings).toEqual([]);
    });

    it('rejects unknown temperatures and a non-positive interval', () => {
        const result = run({readableTemperatures: ['lava' as T], readingIntervalSeconds: 0});
        expect(result.errors.some((e) => e.includes('unknown readableTemperatures value "lava"'))).toBe(true);
        expect(result.errors.some((e) => e.includes('readingIntervalSeconds must be a positive number'))).toBe(true);
    });

    it('checks feature notes: unknown key, undeclared feature, malformed and long text', () => {
        const result = run({
            features: [F.HeatpumpDhwBoost],
            featureNotes: {
                ['nope' as F]: NOTE('x'),
                [F.HeatpumpCooling]: NOTE('x'),
                [F.HeatpumpDhwBoost]: [{language: 'de', value: 'x'.repeat(COMPATIBILITY_SHORT_NOTE_MAX_LENGTH + 1)}, {language: 'en', value: ' '}],
            },
        });
        expect(result.errors.some((e) => e.includes('featureNotes has an unknown key "nope"'))).toBe(true);
        expect(result.errors.some((e) => e.includes(`featureNotes.${F.HeatpumpDhwBoost} (en) must be a non-empty string`))).toBe(true);
        expect(result.warnings.some((w) => w.includes(`note for ${F.HeatpumpCooling}, which is not in features`))).toBe(true);
        expect(result.warnings.some((w) => w.includes(`featureNotes.${F.HeatpumpDhwBoost} is longer than`))).toBe(true);
    });

    it('checks requirement notes on the model and the option', () => {
        const result = run(
            {requirementNotes: {[R.Gateway]: NOTE('ISG web')}},
            [{type: C.Cloud, requirements: [R.VendorCloudAccount], requirementNotes: {['nope' as R]: NOTE('x'), [R.VendorSubscription]: NOTE('x')}}],
        );
        expect(result.warnings.some((w) => w.includes(`note for ${R.Gateway}, which is not in requirements`))).toBe(true);
        expect(result.errors.some((e) => e.includes('connectionTypes[0]: requirementNotes has an unknown key "nope"'))).toBe(true);
        // An option's note may qualify a model requirement, so it is not checked against the option's list.
        expect(result.warnings.some((w) => w.includes(R.VendorSubscription))).toBe(false);
    });

    describe('featuresRequiringAccessory', () => {
        it('warns about the deprecated model-wide limitation', () => {
            const result = run({features: [F.HeatpumpDhwBoost], limitations: [L.FeatureRequiresAccessory]});
            expect(result.warnings.some((w) => w.includes(`limitation ${L.FeatureRequiresAccessory} is deprecated`))).toBe(true);
        });

        it('warns about a feature without a note naming the accessory', () => {
            const result = run({features: [F.HeatpumpDhwBoost], featuresRequiringAccessory: [F.HeatpumpDhwBoost]});
            expect(result.warnings).toEqual([expect.stringContaining(`${F.HeatpumpDhwBoost} requires an accessory, but featureNotes does not say which`)]);
        });

        it('warns about a feature the model does not declare, rejects one declared unsupported and unknown values', () => {
            const result = run({
                features: [F.HeatpumpDhwBoost],
                unsupportedFeatures: [F.HeatpumpCooling],
                featuresRequiringAccessory: [F.HeatpumpSgReady, F.HeatpumpCooling, 'nope' as F],
                featureNotes: {[F.HeatpumpSgReady]: NOTE('x'), [F.HeatpumpCooling]: NOTE('x')},
            });
            expect(result.errors.some((e) => e.includes(`featuresRequiringAccessory lists ${F.HeatpumpSgReady}, which is not in features`))).toBe(true);
            expect(result.errors.some((e) => e.includes(`${F.HeatpumpCooling} is listed in both featuresRequiringAccessory and unsupportedFeatures`))).toBe(true);
            expect(result.errors.some((e) => e.includes('unknown featuresRequiringAccessory value "nope"'))).toBe(true);
        });
    });

    describe('delayed readings', () => {
        it('warns when the model is delayed without an interval', () => {
            const result = run({limitations: [L.DelayedReadings]});
            expect(result.warnings.some((w) => w.includes(`${L.DelayedReadings} is declared (connection ${C.ModbusTcp}) without readingIntervalSeconds`))).toBe(true);
        });

        it('warns only for the delayed option without an interval', () => {
            const result = run({}, [
                {type: C.ModbusTcp},
                {type: C.Cloud, requirements: [R.VendorCloudAccount], limitations: [L.DelayedReadings]},
            ]);
            expect(result.warnings.filter((w) => w.includes('without readingIntervalSeconds'))).toEqual([
                expect.stringContaining(`(connection ${C.Cloud})`),
            ]);
        });

        it('accepts the interval on the option or the model', () => {
            const cloud = {type: C.Cloud, requirements: [R.VendorCloudAccount], limitations: [L.DelayedReadings]};
            expect(run({}, [{...cloud, readingIntervalSeconds: 300}]).warnings).toEqual([]);
            expect(run({readingIntervalSeconds: 300}, [cloud]).warnings).toEqual([]);
        });

        it('checks a model without any connection option', () => {
            const result = validatePackageCompatibility({
                compatibility: [{vendorName: 'V', models: [{modelName: 'M', features: [], limitations: [L.DelayedReadings]}]}],
            });
            expect(result.warnings.some((w) => w.includes(`${L.DelayedReadings} is declared without readingIntervalSeconds`))).toBe(true);
        });
    });

    it('treats an override that only changes the interval or the notes as a real override', () => {
        const result = validatePackageCompatibility({
            connectionTypes: [{type: C.ModbusTcp}],
            compatibility: [{vendorName: 'V', models: [
                {modelName: 'A', features: [], connectionTypes: [{type: C.ModbusTcp, readingIntervalSeconds: 5}]},
                {modelName: 'B', features: [], connectionTypes: [{type: C.ModbusTcp, requirementNotes: {[R.Gateway]: NOTE('x')}}]},
            ]}],
        });
        expect(result.warnings.some((w) => w.includes('repeats the inherited list'))).toBe(false);
    });

    describe('systemType', () => {
        const inverter = (model: Partial<EnergyAppPackageCompatibilityModel>) => validatePackageCompatibility({
            categories: [Cat.Inverter],
            connectionTypes: [{type: C.ModbusTcp}],
            compatibility: [{vendorName: 'V', models: [{modelName: 'M', features: [], ...model}]}],
        });

        it('accepts a hybrid inverter with battery features', () => {
            expect(inverter({systemType: S.HybridInverter, features: [F.BatteryHold, F.BatteryStateReadout]}).warnings).toEqual([]);
        });

        it('rejects an unknown value', () => {
            expect(inverter({systemType: 'wind' as S}).errors.some((e) => e.includes('unknown systemType value "wind"'))).toBe(true);
        });

        it('warns about a PV inverter with battery features', () => {
            const result = inverter({systemType: S.PvInverter, features: [F.PvProductionReadout, F.GridPowerReadout, F.BatteryHold]});
            expect(result.warnings).toEqual([expect.stringContaining(`battery features are declared: ${F.BatteryHold}`)]);
        });

        it('warns about a system type outside inverters and batteries', () => {
            expect(run({systemType: S.AllInOne}).warnings.some((w) => w.includes('systemType does not fit category heat-pump'))).toBe(true);
        });
    });
});

describe('findCompatibleAppOptions — comparison data', () => {
    it('resolves the interval and requirement notes per connection option', () => {
        const options = findCompatibleAppOptions([{
            packageName: 'p',
            connectionTypes: [
                {type: C.ModbusTcp},
                {type: C.Cloud, readingIntervalSeconds: 300, requirementNotes: {[R.VendorSubscription]: NOTE('im ersten Jahr kostenlos')}},
            ],
            compatibility: [{vendorName: 'V', models: [{
                modelName: 'M',
                features: [F.HeatpumpDhwBoost],
                readingIntervalSeconds: 10,
                readableTemperatures: [T.Flow],
                featureNotes: {[F.HeatpumpDhwBoost]: NOTE('bis 60 °C')},
                requirementNotes: {[R.Gateway]: NOTE('ISG web'), [R.VendorSubscription]: NOTE('kostenpflichtig')},
                systemType: undefined,
            }]}],
        }], {vendorName: 'V', modelName: 'M'});

        const local = options.find((o) => o.connectionType === C.ModbusTcp)!;
        const cloud = options.find((o) => o.connectionType === C.Cloud)!;
        expect(local.readingIntervalSeconds).toBe(10);
        expect(cloud.readingIntervalSeconds).toBe(300);
        expect(local.requirementNotes).toEqual({[R.Gateway]: NOTE('ISG web'), [R.VendorSubscription]: NOTE('kostenpflichtig')});
        expect(cloud.requirementNotes).toEqual({[R.Gateway]: NOTE('ISG web'), [R.VendorSubscription]: NOTE('im ersten Jahr kostenlos')});
        expect(cloud.readableTemperatures).toEqual([T.Flow]);
        expect(cloud.featureNotes).toEqual({[F.HeatpumpDhwBoost]: NOTE('bis 60 °C')});
    });

    it('never lists an accessory feature the option does not offer, even from an undeclared feature', () => {
        const [option] = findCompatibleAppOptions([{
            packageName: 'p',
            compatibility: [{vendorName: 'V', models: [{
                modelName: 'M', features: [F.HeatpumpDhwBoost], featuresRequiringAccessory: [F.HeatpumpSgReady],
            }]}],
        }], {vendorName: 'V', modelName: 'M'});
        expect(option.features).toEqual([F.HeatpumpDhwBoost]);
        expect(option.featuresRequiringAccessory).toEqual([]);
    });

    it('drops accessory features the connection option does not support', () => {
        const options = findCompatibleAppOptions([{
            packageName: 'p',
            connectionTypes: [{type: C.ModbusTcp}, {type: C.Cloud, unsupportedFeatures: [F.HeatpumpPowerModulation]}],
            compatibility: [{vendorName: 'V', models: [{
                modelName: 'M',
                features: [F.HeatpumpPowerModulation, F.HeatpumpDhwBoost],
                featuresRequiringAccessory: [F.HeatpumpPowerModulation],
            }]}],
        }], {vendorName: 'V', modelName: 'M'});
        expect(options.find((o) => o.connectionType === C.ModbusTcp)!.featuresRequiringAccessory).toEqual([F.HeatpumpPowerModulation]);
        expect(options.find((o) => o.connectionType === C.Cloud)!.featuresRequiringAccessory).toEqual([]);
    });

    it('leaves the fields absent when nothing is declared', () => {
        const [option] = findCompatibleAppOptions([{
            packageName: 'p',
            compatibility: [{vendorName: 'V', models: [{modelName: 'M', features: [], systemType: S.AllInOne}]}],
        }], {vendorName: 'V', modelName: 'M'});
        expect(option.readingIntervalSeconds).toBeUndefined();
        expect(option.requirementNotes).toBeUndefined();
        expect(option.readableTemperatures).toBeUndefined();
        expect(option.featuresRequiringAccessory).toEqual([]);
        expect(option.systemType).toBe(S.AllInOne);
    });
});

describe('accessory features in the grading helpers', () => {
    const heatpump = (over: Partial<EnergyAppPackageCompatibilityModel> = {}) => ({
        modelName: 'M',
        category: Cat.HeatPump,
        features: [F.HeatpumpPowerModulation, F.HeatpumpDhwBoost, F.HeatpumpFaultReadout],
        ...over,
    });

    it('answers requires-accessory only for a declared feature', () => {
        const model = heatpump({featuresRequiringAccessory: [F.HeatpumpPowerModulation, F.HeatpumpSgReady]});
        expect(getModelFeatureSupport(model, F.HeatpumpPowerModulation)).toBe(Support.RequiresAccessory);
        expect(getModelFeatureSupport(model, F.HeatpumpDhwBoost)).toBe(Support.Supported);
        expect(getModelFeatureSupport(model, F.HeatpumpSgReady)).toBe(Support.Unknown);
    });

    it('grades partial when a feature needed for full requires an accessory', () => {
        expect(getModelOptimizationLevel(heatpump())).toBe(O.Full);
        expect(getModelOptimizationLevel(heatpump({featuresRequiringAccessory: [F.HeatpumpPowerModulation, F.HeatpumpDhwBoost]}))).toBe(O.Partial);
        expect(getModelOptimizationLevel(heatpump({featuresRequiringAccessory: [F.HeatpumpDhwBoost]}))).toBe(O.Partial);
    });

    it('keeps full when only a feature outside the full groups requires an accessory', () => {
        expect(getModelOptimizationLevel(heatpump({featuresRequiringAccessory: [F.HeatpumpFaultReadout]}))).toBe(O.Full);
    });

    it('passes the partial grade through findCompatibleAppOptions', () => {
        const [option] = findCompatibleAppOptions([{
            packageName: 'p',
            compatibility: [{vendorName: 'V', models: [heatpump({featuresRequiringAccessory: [F.HeatpumpDhwBoost]})]}],
        }], {vendorName: 'V', modelName: 'M'});
        expect(option.optimizationLevel).toBe(O.Partial);
    });
});
