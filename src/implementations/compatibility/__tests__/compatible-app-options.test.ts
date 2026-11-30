import {describe, expect, it} from 'vitest';
import {
    EnergyAppPackageCompatibilityStatus,
    EnergyAppPackageConnectionTypeEnum as C,
} from '../../../energy-app-package-definition.js';
import {
    EnergyAppModelFeatureEnum as F,
    EnergyAppModelLimitationEnum as L,
    EnergyAppModelRequirementEnum as R,
} from '../../../energy-app-model-feature.enum.js';
import {
    findCompatibleAppOptions,
    findConnectionRecommendationConflicts,
    type CompatibleAppSource,
} from '../compatible-app-options.js';
import {
    ENERGY_APP_CONNECTION_TYPE_SCOPES,
    EnergyAppConnectionScopeEnum,
    getEffectiveConnectionTypes,
} from '../connection-types.js';

const cloudApp: CompatibleAppSource = {
    packageName: 'daikin-cloud',
    connectionTypes: [{type: C.Cloud}],
    compatibility: [{vendorName: 'Daikin', defaultEnergyApp: true, models: [
        {modelName: 'Altherma 3 H', features: [F.HeatpumpDhwBoost, F.HeatpumpTemperatureSetpoint], requirements: [R.VendorCloudAccount]},
    ]}],
};

const localApp: CompatibleAppSource = {
    packageName: 'daikin-local',
    connectionTypes: [{type: C.ModbusTcp}],
    compatibility: [{vendorName: 'Daikin', models: [
        {modelName: 'Altherma 3 H', features: [F.HeatpumpDhwBoost, F.HeatpumpTemperatureSetpoint]},
        {modelName: 'Altherma 4 H', features: [F.HeatpumpDhwBoost], connectionTypes: [{type: C.Http}, {type: C.ModbusTcp}]},
    ]}],
};

const relayApp: CompatibleAppSource = {
    packageName: 'shelly-sg-ready',
    connectionTypes: [{type: C.DryContact}],
    compatibility: [{vendorName: 'Shelly', models: [{modelName: 'Pro 2', features: [F.HeatpumpSgReady]}]}],
};

describe('getEffectiveConnectionTypes', () => {
    it('takes the model list, else the vendor list, else the package list', () => {
        const pkg = {connectionTypes: [{type: C.ModbusTcp}]};
        expect(getEffectiveConnectionTypes(pkg)).toEqual([{type: C.ModbusTcp}]);
        expect(getEffectiveConnectionTypes(pkg, {connectionTypes: [{type: C.Http}]})).toEqual([{type: C.Http}]);
        expect(getEffectiveConnectionTypes(pkg, {connectionTypes: [{type: C.Http}]}, {connectionTypes: [{type: C.Eebus}]})).toEqual([{type: C.Eebus}]);
        expect(getEffectiveConnectionTypes({})).toEqual([]);
    });

    it('leaves out entries that are not objects', () => {
        const malformed = {connectionTypes: ['cloud', null, [], {type: C.Http}]} as unknown as CompatibleAppSource;
        expect(getEffectiveConnectionTypes(malformed)).toEqual([{type: C.Http}]);
        expect(getEffectiveConnectionTypes({connectionTypes: 'cloud'} as unknown as CompatibleAppSource)).toEqual([]);
    });
});

describe('ENERGY_APP_CONNECTION_TYPE_SCOPES', () => {
    it('gives every connection type a scope', () => {
        for (const type of Object.values(C)) {
            expect(ENERGY_APP_CONNECTION_TYPE_SCOPES[type], type).toBeDefined();
        }
        expect(ENERGY_APP_CONNECTION_TYPE_SCOPES[C.Cloud]).toBe(EnergyAppConnectionScopeEnum.Cloud);
    });
});

describe('findCompatibleAppOptions', () => {
    const apps = [cloudApp, localApp, relayApp];

    it('offers local before cloud for the same features, matching names case-insensitively', () => {
        const options = findCompatibleAppOptions(apps, {vendorName: ' daikin ', modelName: 'altherma 3 h'});
        expect(options.map((o) => [o.packageName, o.connectionType, o.scope])).toEqual([
            ['daikin-local', C.ModbusTcp, EnergyAppConnectionScopeEnum.Local],
            ['daikin-cloud', C.Cloud, EnergyAppConnectionScopeEnum.Cloud],
        ]);
        expect(options[1].requirements).toEqual([R.VendorCloudAccount]);
        expect(options[0].definition).toBe(localApp);
    });

    it('yields one option per connection type, using the model override', () => {
        const options = findCompatibleAppOptions(apps, {vendorName: 'Daikin', modelName: 'Altherma 4 H'});
        expect(options.map((o) => o.connectionType)).toEqual([C.Http, C.ModbusTcp]);
    });

    it('ranks more features first', () => {
        const richCloud: CompatibleAppSource = {
            ...cloudApp,
            compatibility: [{vendorName: 'Daikin', models: [
                {modelName: 'Altherma 3 H', features: [F.HeatpumpDhwBoost, F.HeatpumpTemperatureSetpoint, F.HeatpumpCooling]},
            ]}],
        };
        const options = findCompatibleAppOptions([localApp, richCloud], {vendorName: 'Daikin', modelName: 'Altherma 3 H'});
        expect(options[0].packageName).toBe('daikin-cloud');
    });

    it('puts the default app first when only the vendor is known', () => {
        const options = findCompatibleAppOptions(apps, {vendorName: 'Daikin'});
        expect(options[0].packageName).toBe('daikin-cloud');
        expect(options.every((o) => o.model === undefined)).toBe(true);
    });

    it('matches brand-wide vendors for any model, and skips undeclared models', () => {
        const brandWide: CompatibleAppSource = {packageName: 'daikin-any', compatibility: [{vendorName: 'Daikin', models: []}]};
        const options = findCompatibleAppOptions([localApp, brandWide], {vendorName: 'Daikin', modelName: 'Unknown X'});
        expect(options.map((o) => [o.packageName, o.connectionType])).toEqual([['daikin-any', undefined]]);
    });

    it('filters by model year and sorts not compatible entries last', () => {
        const years: CompatibleAppSource = {
            packageName: 'vw', connectionTypes: [{type: C.Cloud}],
            compatibility: [{vendorName: 'VW', models: [
                {modelName: 'ID.3', modelYears: {from: 2020, to: 2023}, features: [], status: EnergyAppPackageCompatibilityStatus.NotCompatible},
                {modelName: 'ID.3', modelYears: {from: 2024}, features: [F.VehicleSocReadout]},
            ]}],
        };
        expect(findCompatibleAppOptions([years], {vendorName: 'VW', modelName: 'ID.3', year: 2025})).toHaveLength(1);
        const all = findCompatibleAppOptions([years], {vendorName: 'VW', modelName: 'ID.3'});
        expect(all.map((o) => o.status)).toEqual([
            EnergyAppPackageCompatibilityStatus.Compatible,
            EnergyAppPackageCompatibilityStatus.NotCompatible,
        ]);
    });

    it('returns nothing for an unknown vendor', () => {
        expect(findCompatibleAppOptions(apps, {vendorName: 'Viessmann'})).toEqual([]);
    });

    it('puts a recommended option first, across packages and ahead of more features', () => {
        const recommendedCloud: CompatibleAppSource = {
            ...cloudApp,
            connectionTypes: [{type: C.Cloud, recommended: true}],
            compatibility: [{vendorName: 'Daikin', models: [
                {modelName: 'Altherma 3 H', features: [F.HeatpumpDhwBoost], requirements: [R.VendorCloudAccount]},
            ]}],
        };
        const options = findCompatibleAppOptions([localApp, recommendedCloud], {vendorName: 'Daikin', modelName: 'Altherma 3 H'});
        expect(options.map((o) => [o.packageName, o.recommended])).toEqual([
            ['daikin-cloud', true],
            ['daikin-local', false],
        ]);
    });

    it('offers one package in several ways and merges each option into the model', () => {
        const both: CompatibleAppSource = {
            packageName: 'daikin-both',
            connectionTypes: [
                {type: C.ModbusTcp, recommended: true, requirements: [R.InstallerEnablement]},
                {
                    type: C.Cloud,
                    requirements: [R.VendorCloudAccount],
                    limitations: [L.DelayedReadings],
                    unsupportedFeatures: [F.HeatpumpDhwBoost],
                },
            ],
            compatibility: [{vendorName: 'Daikin', models: [
                {modelName: 'Altherma 3 H', features: [F.HeatpumpDhwBoost, F.HeatpumpTemperatureSetpoint], requirements: [R.InstallerEnablement]},
            ]}],
        };
        const [modbus, cloud] = findCompatibleAppOptions([both], {vendorName: 'Daikin', modelName: 'Altherma 3 H'});
        expect(modbus).toMatchObject({
            connectionType: C.ModbusTcp,
            recommended: true,
            features: [F.HeatpumpDhwBoost, F.HeatpumpTemperatureSetpoint],
            unsupportedFeatures: [],
            requirements: [R.InstallerEnablement],
            limitations: [],
        });
        expect(cloud).toMatchObject({
            connectionType: C.Cloud,
            recommended: false,
            features: [F.HeatpumpTemperatureSetpoint],
            unsupportedFeatures: [F.HeatpumpDhwBoost],
            requirements: [R.InstallerEnablement, R.VendorCloudAccount],
            limitations: [L.DelayedReadings],
        });
    });
});

describe('findConnectionRecommendationConflicts', () => {
    const recommend = (app: CompatibleAppSource): CompatibleAppSource => ({
        ...app,
        connectionTypes: app.connectionTypes?.map((o) => ({...o, recommended: true})),
    });

    it('reports a device two packages recommend, but not one package alone', () => {
        expect(findConnectionRecommendationConflicts([recommend(localApp), cloudApp])).toEqual([]);
        expect(findConnectionRecommendationConflicts([recommend(localApp), recommend(cloudApp)])).toEqual([{
            vendorName: 'Daikin',
            modelName: 'Altherma 3 H',
            recommendations: [
                {packageName: 'daikin-local', connectionType: C.ModbusTcp},
                {packageName: 'daikin-cloud', connectionType: C.Cloud},
            ],
        }]);
    });

    it('compares a brand-wide vendor entry with the model entries of other packages', () => {
        const brandWideCloud: CompatibleAppSource = {
            packageName: 'daikin-cloud-all',
            connectionTypes: [{type: C.Cloud, recommended: true}],
            compatibility: [{vendorName: 'daikin', models: []}],
        };
        const definitions = [recommend(localApp), brandWideCloud];

        expect(findCompatibleAppOptions(definitions, {vendorName: 'Daikin', modelName: 'Altherma 3 H'})
            .filter((o) => o.recommended).map((o) => o.packageName))
            .toEqual(expect.arrayContaining(['daikin-local', 'daikin-cloud-all']));
        expect(findConnectionRecommendationConflicts(definitions)).toEqual([
            {
                vendorName: 'Daikin',
                modelName: 'Altherma 3 H',
                recommendations: [
                    {packageName: 'daikin-local', connectionType: C.ModbusTcp},
                    {packageName: 'daikin-cloud-all', connectionType: C.Cloud},
                ],
            },
        ]);
    });

    it('compares brand-wide vendor entries with each other', () => {
        const brandWide = (packageName: string, type: C): CompatibleAppSource => ({
            packageName,
            connectionTypes: [{type, recommended: true}],
            compatibility: [{vendorName: 'Daikin', models: []}],
        });

        expect(findConnectionRecommendationConflicts([brandWide('a', C.Cloud), brandWide('b', C.ModbusTcp)])).toEqual([{
            vendorName: 'Daikin',
            recommendations: [
                {packageName: 'a', connectionType: C.Cloud},
                {packageName: 'b', connectionType: C.ModbusTcp},
            ],
        }]);
        expect(findConnectionRecommendationConflicts([brandWide('a', C.Cloud)])).toEqual([]);
    });
});
