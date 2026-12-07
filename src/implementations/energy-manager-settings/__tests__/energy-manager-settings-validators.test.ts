import {describe, expect, it} from 'vitest';
import {
    ENERGY_MANAGER_SETTING_DEPENDENCIES,
    ENERGY_MANAGER_SETTING_VALUE_KEYS,
    EnergyManagerBatteryChargingModeEnum,
    EnergyManagerBatteryEvDischargeModeEnum,
    EnergyManagerHeatingRodModeEnum,
    EnergyManagerSettingEnum,
    EnergyManagerStorageGridUseOptionEnum,
    type EnergyManagerSettingValues,
    type EnergyManagerSettingsState,
} from '../../../types/enyo-energy-manager-settings.js';
import {EnergyManagerFeatureEnum} from '../../../types/enyo-energy-manager.js';
import {
    assertValidEnergyManagerSettingsState,
    EnergyManagerSettingsValidationError,
    validateEnergyManagerSettingsState,
} from '../energy-manager-settings-validators.js';
import {
    getEnergyManagerSettingDependency,
    isEnergyManagerSettingActive,
} from '../energy-manager-settings-utils.js';

const ALL_SETTINGS = Object.values(EnergyManagerSettingEnum);

/** A state supporting everything, so a test isolates the rule it is about. */
const state = (
    values: EnergyManagerSettingValues,
    supported: EnergyManagerSettingEnum[] = ALL_SETTINGS,
): EnergyManagerSettingsState => ({supported, values});

describe('validateEnergyManagerSettingsState — supported list', () => {
    it('accepts a coherent, fully wired state without warnings', () => {
        const {ok, errors, warnings} = validateEnergyManagerSettingsState(
            state({
                batteryControl: true,
                batteryChargingMode: EnergyManagerBatteryChargingModeEnum.Paced,
                batteryChargeFromGrid: false,
                batteryEvDischargeMode: EnergyManagerBatteryEvDischargeModeEnum.FixedWh,
                batteryEvDischargeFixedWh: 2000,
                heatpumpControl: true,
                heatingRodControl: true,
                heatingRodMode: EnergyManagerHeatingRodModeEnum.PvSurplusOnly,
                chargerControl: true,
                gridOptimizedEvCharging: true,
            }),
        );

        expect(ok).toBe(true);
        expect(errors).toEqual([]);
        expect(warnings).toEqual([]);
    });

    it('rejects a non-enum member and a duplicate in `supported`', () => {
        const bogus = validateEnergyManagerSettingsState({
            supported: ['solar-control' as EnergyManagerSettingEnum],
            values: {},
        });
        expect(bogus.ok).toBe(false);
        expect(bogus.errors.some((e) => e.includes('not an EnergyManagerSettingEnum member'))).toBe(true);

        const dupe = validateEnergyManagerSettingsState({
            supported: [EnergyManagerSettingEnum.BatteryControl, EnergyManagerSettingEnum.BatteryControl],
            values: {},
        });
        expect(dupe.ok).toBe(false);
        expect(dupe.errors.some((e) => e.includes('more than once'))).toBe(true);
    });

    it('rejects a non-array `supported`', () => {
        const {ok, errors} = validateEnergyManagerSettingsState(
            {values: {}} as unknown as EnergyManagerSettingsState,
        );
        expect(ok).toBe(false);
        expect(errors.some((e) => e.includes('must be an array'))).toBe(true);
    });

    it('warns when a value is stored for an unsupported setting', () => {
        const {ok, warnings} = validateEnergyManagerSettingsState(
            state({heatpumpControl: true}, [EnergyManagerSettingEnum.BatteryControl]),
        );

        expect(ok).toBe(true);
        expect(warnings.some((w) => w.includes('will ignore it'))).toBe(true);
    });
});

describe('validateEnergyManagerSettingsState — value formats', () => {
    it('rejects a non-boolean gate', () => {
        const {ok, errors} = validateEnergyManagerSettingsState(
            state({batteryControl: 'yes' as unknown as boolean}),
        );
        expect(ok).toBe(false);
        expect(errors.some((e) => e.includes('`batteryControl` must be a boolean'))).toBe(true);
    });

    it('rejects values outside their enums', () => {
        const {ok, errors} = validateEnergyManagerSettingsState(
            state({
                batteryControl: true,
                batteryChargingMode: 'turbo' as EnergyManagerBatteryChargingModeEnum,
                heatingRodControl: true,
                heatingRodMode: 'blast' as EnergyManagerHeatingRodModeEnum,
            }),
        );

        expect(ok).toBe(false);
        expect(errors.filter((e) => e.includes('is not an')).length).toBe(2);
    });

    it('accepts `false` as a deliberate choice, distinct from absent', () => {
        const {ok, warnings} = validateEnergyManagerSettingsState(
            state({batteryControl: false}, [EnergyManagerSettingEnum.BatteryControl]),
        );

        expect(ok).toBe(true);
        expect(warnings).toEqual([]);
    });
});

describe('validateEnergyManagerSettingsState — battery-to-EV discharge mode', () => {
    const modeState = (values: Partial<EnergyManagerSettingValues>) =>
        validateEnergyManagerSettingsState(state({batteryControl: true, ...values}));

    it('accepts each parameterised mode with its own parameter', () => {
        expect(modeState({
            batteryEvDischargeMode: EnergyManagerBatteryEvDischargeModeEnum.FixedWh,
            batteryEvDischargeFixedWh: 5000,
        }).warnings).toEqual([]);

        expect(modeState({
            batteryEvDischargeMode: EnergyManagerBatteryEvDischargeModeEnum.SocLimit,
            batteryEvDischargeSocLimitPercent: 50,
        }).warnings).toEqual([]);
    });

    it('accepts the parameterless modes', () => {
        for (const mode of [
            EnergyManagerBatteryEvDischargeModeEnum.Intelligent,
            EnergyManagerBatteryEvDischargeModeEnum.BlockDischarge,
            EnergyManagerBatteryEvDischargeModeEnum.Unmanaged,
        ]) {
            const {ok, warnings} = modeState({batteryEvDischargeMode: mode});
            expect(ok, mode).toBe(true);
            expect(warnings, mode).toEqual([]);
        }
    });

    it('rejects a mode outside the enum', () => {
        const {ok, errors} = modeState({
            batteryEvDischargeMode: 'whatever' as EnergyManagerBatteryEvDischargeModeEnum,
        });
        expect(ok).toBe(false);
        expect(errors.some((e) => e.includes('EnergyManagerBatteryEvDischargeModeEnum'))).toBe(true);
    });

    it('warns when a parameter belongs to a mode that is not selected', () => {
        const {ok, warnings} = modeState({
            batteryEvDischargeMode: EnergyManagerBatteryEvDischargeModeEnum.SocLimit,
            batteryEvDischargeSocLimitPercent: 50,
            batteryEvDischargeFixedWh: 5000,          // belongs to fixed-wh
        });

        expect(ok).toBe(true);
        expect(warnings.some((w) => w.includes('battery-ev-discharge-fixed-wh'))).toBe(true);
    });

    it('warns when a parameter is stored with no mode selected at all', () => {
        const {warnings} = modeState({batteryEvDischargeFixedWh: 5000});
        expect(warnings.some((w) => w.includes('it currently cannot'))).toBe(true);
    });
});

describe('validateEnergyManagerSettingsState — fixed Wh budget', () => {
    const budget = (batteryEvDischargeFixedWh: number) =>
        validateEnergyManagerSettingsState(state({
            batteryControl: true,
            batteryEvDischargeMode: EnergyManagerBatteryEvDischargeModeEnum.FixedWh,
            batteryEvDischargeFixedWh,
        }));

    it('accepts a plausible Wh budget', () => {
        const {ok, warnings} = budget(5000);
        expect(ok).toBe(true);
        expect(warnings).toEqual([]);
    });

    it('rejects a negative budget and points at the block-discharge mode', () => {
        const {ok, errors} = budget(-500);
        expect(ok).toBe(false);
        expect(
            errors.some((e) => e.includes('cannot be negative') && e.includes('block-discharge')),
        ).toBe(true);
    });

    it('rejects a non-finite budget', () => {
        const {ok, errors} = budget(Number.POSITIVE_INFINITY);
        expect(ok).toBe(false);
        expect(errors.some((e) => e.includes('finite number'))).toBe(true);
    });

    it('warns that 0 duplicates the block-discharge mode', () => {
        const {ok, warnings} = budget(0);
        expect(ok).toBe(true);
        expect(warnings.some((w) => w.includes('says the same as mode'))).toBe(true);
    });

    it('warns on a negligible figure, catching a kWh value in a Wh field', () => {
        const {ok, warnings} = budget(10);
        expect(ok).toBe(true);
        expect(warnings.some((w) => w.includes('watt-hours, not kilowatt-hours'))).toBe(true);
    });
});

describe('validateEnergyManagerSettingsState — SoC floor', () => {
    const soc = (batteryEvDischargeSocLimitPercent: number) =>
        validateEnergyManagerSettingsState(state({
            batteryControl: true,
            batteryEvDischargeMode: EnergyManagerBatteryEvDischargeModeEnum.SocLimit,
            batteryEvDischargeSocLimitPercent,
        }));

    it('accepts a floor inside 0…100', () => {
        for (const value of [0, 20, 50, 99]) {
            const {ok, warnings} = soc(value);
            expect(ok, String(value)).toBe(true);
            expect(warnings, String(value)).toEqual([]);
        }
    });

    it('rejects a value outside 0…100', () => {
        for (const value of [-1, 101]) {
            const {ok, errors} = soc(value);
            expect(ok, String(value)).toBe(false);
            expect(errors.some((e) => e.includes('between 0 and 100'))).toBe(true);
        }
    });

    it('rejects a non-finite floor', () => {
        const {ok, errors} = soc(Number.NaN);
        expect(ok).toBe(false);
        expect(errors.some((e) => e.includes('finite number'))).toBe(true);
    });

    it('warns that a floor of 100 can never discharge', () => {
        const {ok, warnings} = soc(100);
        expect(ok).toBe(true);
        expect(warnings.some((w) => w.includes('nothing can ever be discharged'))).toBe(true);
    });
});

describe('validateEnergyManagerSettingsState — gate tree', () => {
    it('warns when a dependent value is stored while its gate is off', () => {
        const {ok, warnings} = validateEnergyManagerSettingsState(
            state({
                heatingRodControl: false,
                heatingRodMode: EnergyManagerHeatingRodModeEnum.Boost,
            }, [EnergyManagerSettingEnum.HeatingRodControl, EnergyManagerSettingEnum.HeatingRodMode]),
        );

        expect(ok).toBe(true);
        expect(warnings.some((w) => w.includes('it currently cannot'))).toBe(true);
    });

    it('warns when a grid-optimised charging value is stored while charger control is off', () => {
        const {warnings} = validateEnergyManagerSettingsState(
            state({
                chargerControl: false,
                gridOptimizedEvCharging: true,
            }),
        );

        expect(warnings.some((w) => w.includes('grid-optimized-ev-charging'))).toBe(true);
    });

    it('warns when an active gate is supported but its dependant is not', () => {
        const {ok, warnings} = validateEnergyManagerSettingsState(
            state({chargerControl: true}, [EnergyManagerSettingEnum.ChargerControl]),
        );

        expect(ok).toBe(true);
        expect(warnings.some((w) => w.includes('nothing behind it'))).toBe(true);
    });

    it('stays quiet when the gate is off, since nothing behind it is expected', () => {
        const {ok, warnings} = validateEnergyManagerSettingsState(
            state({chargerControl: false}, [EnergyManagerSettingEnum.ChargerControl]),
        );

        expect(ok).toBe(true);
        expect(warnings).toEqual([]);
    });
});

describe('setting metadata tables', () => {
    it('maps every setting to at least one value key', () => {
        for (const setting of ALL_SETTINGS) {
            expect(ENERGY_MANAGER_SETTING_VALUE_KEYS[setting]?.length, setting).toBeGreaterThan(0);
        }
    });

    it('no longer carries charge-mode settings — they live on the wallbox and vehicle', () => {
        const values: readonly string[] = ALL_SETTINGS;
        for (const removed of ['default-charge-mode', 'price-limit-mode', 'price-limit-ct-per-kwh',
            'price-limit-share-percent', 'cost-optimized-target']) {
            expect(values, removed).not.toContain(removed);
        }
    });

    it('only ever gates on a setting that exists', () => {
        for (const dependency of Object.values(ENERGY_MANAGER_SETTING_DEPENDENCIES)) {
            expect(ALL_SETTINGS).toContain(dependency!.requires);
        }
    });
});

describe('assertValidEnergyManagerSettingsState', () => {
    it('returns the state unchanged when it is valid', () => {
        const valid = state({batteryControl: true}, [EnergyManagerSettingEnum.BatteryControl]);
        expect(assertValidEnergyManagerSettingsState(valid)).toBe(valid);
    });

    it('throws with every blocking error attached', () => {
        try {
            assertValidEnergyManagerSettingsState(state({batteryEvDischargeFixedWh: Number.NaN}));
            expect.unreachable('should have thrown');
        } catch (error) {
            expect(error).toBeInstanceOf(EnergyManagerSettingsValidationError);
            expect((error as EnergyManagerSettingsValidationError).errors.length).toBeGreaterThan(0);
        }
    });

    it('does not throw on warnings alone', () => {
        expect(() =>
            assertValidEnergyManagerSettingsState(
                state({chargerControl: true}, [EnergyManagerSettingEnum.ChargerControl]),
            ),
        ).not.toThrow();
    });
});

describe('getEnergyManagerSettingDependency', () => {
    it('returns null for the ungated roots of the tree', () => {
        for (const root of [
            EnergyManagerSettingEnum.BatteryControl,
            EnergyManagerSettingEnum.HeatpumpControl,
            EnergyManagerSettingEnum.HeatingRodControl,
            EnergyManagerSettingEnum.ChargerControl,
        ]) {
            expect(getEnergyManagerSettingDependency(root), root).toBeNull();
        }
    });

    it('returns the gate and the value it must hold', () => {
        expect(getEnergyManagerSettingDependency(EnergyManagerSettingEnum.HeatingRodMode)).toEqual({
            requires: EnergyManagerSettingEnum.HeatingRodControl,
            equals: true,
        });
        expect(getEnergyManagerSettingDependency(EnergyManagerSettingEnum.BatteryEvDischargeFixedWh)).toEqual({
            requires: EnergyManagerSettingEnum.BatteryEvDischargeMode,
            equals: EnergyManagerBatteryEvDischargeModeEnum.FixedWh,
        });
    });

    it('returns only the direct gate, not the whole chain', () => {
        expect(getEnergyManagerSettingDependency(EnergyManagerSettingEnum.BatteryEvDischargeFixedWh)?.requires)
            .toBe(EnergyManagerSettingEnum.BatteryEvDischargeMode);
    });
});

describe('isEnergyManagerSettingActive', () => {
    it('treats an ungated setting as always active', () => {
        expect(isEnergyManagerSettingActive(EnergyManagerSettingEnum.BatteryControl, {})).toBe(true);
    });

    it('walks the full chain rather than the direct gate alone', () => {
        const values = {
            batteryControl: true,
            batteryEvDischargeMode: EnergyManagerBatteryEvDischargeModeEnum.FixedWh,
        };
        expect(isEnergyManagerSettingActive(EnergyManagerSettingEnum.BatteryEvDischargeFixedWh, values))
            .toBe(true);

        // Direct gate still holds, but the gate above it does not.
        expect(isEnergyManagerSettingActive(EnergyManagerSettingEnum.BatteryEvDischargeFixedWh, {
            ...values,
            batteryControl: false,
        })).toBe(false);
    });

    it('separates the two parameterised modes', () => {
        const values = {
            batteryControl: true,
            batteryEvDischargeMode: EnergyManagerBatteryEvDischargeModeEnum.SocLimit,
        };
        expect(isEnergyManagerSettingActive(EnergyManagerSettingEnum.BatteryEvDischargeSocLimitPercent, values))
            .toBe(true);
        expect(isEnergyManagerSettingActive(EnergyManagerSettingEnum.BatteryEvDischargeFixedWh, values))
            .toBe(false);
    });

    it('treats an unset gate as not holding', () => {
        expect(isEnergyManagerSettingActive(EnergyManagerSettingEnum.HeatingRodMode, {})).toBe(false);
        expect(isEnergyManagerSettingActive(EnergyManagerSettingEnum.GridOptimizedEvCharging, {})).toBe(false);
    });

    it('agrees with the validator about which values can take effect', () => {
        const values = {
            batteryControl: true,
            batteryEvDischargeMode: EnergyManagerBatteryEvDischargeModeEnum.SocLimit,
            batteryEvDischargeSocLimitPercent: 50,
            batteryEvDischargeFixedWh: 5000,
        };
        const {warnings} = validateEnergyManagerSettingsState(state(values));

        expect(isEnergyManagerSettingActive(EnergyManagerSettingEnum.BatteryEvDischargeFixedWh, values))
            .toBe(false);
        expect(warnings.some((w) => w.includes('battery-ev-discharge-fixed-wh'))).toBe(true);
    });
});

describe('validateEnergyManagerSettingsState — battery PV priority target', () => {
    const target = (batteryPvPriorityTargetSocPercent: number | null, batteryControl = true) =>
        validateEnergyManagerSettingsState(state({batteryControl, batteryPvPriorityTargetSocPercent}));

    it('accepts a target inside 1…99 without warnings', () => {
        for (const value of [1, 40, 80, 99]) {
            const {ok, warnings} = target(value);
            expect(ok, String(value)).toBe(true);
            expect(warnings, String(value)).toEqual([]);
        }
    });

    it('rejects a value outside 0…100', () => {
        for (const value of [-1, 101]) {
            const {ok, errors} = target(value);
            expect(ok, String(value)).toBe(false);
            expect(errors.some((e) => e.includes('between 0 and 100'))).toBe(true);
        }
    });

    it('rejects a non-finite target', () => {
        const {ok, errors} = target(Number.POSITIVE_INFINITY);
        expect(ok).toBe(false);
        expect(errors.some((e) => e.includes('finite number'))).toBe(true);
    });

    it('accepts null as disabled, without warnings even while battery control is off', () => {
        for (const control of [true, false]) {
            const {ok, warnings} = target(null, control);
            expect(ok).toBe(true);
            expect(warnings).toEqual([]);
        }
    });

    it('warns that 0 gives no priority and suggests null', () => {
        const {ok, warnings} = target(0);
        expect(ok).toBe(true);
        expect(warnings.some((w) => w.includes('write `null`'))).toBe(true);
    });

    it('warns that 100 can hold surplus consumers back for hours', () => {
        const {ok, warnings} = target(100);
        expect(ok).toBe(true);
        expect(warnings.some((w) => w.includes('held back for hours'))).toBe(true);
    });

    it('warns when set while battery control is off', () => {
        const {ok, warnings} = target(40, false);
        expect(ok).toBe(true);
        expect(warnings.some((w) => w.includes('battery-pv-priority-target-soc-percent'))).toBe(true);
    });

    it('is gated directly on battery control', () => {
        expect(getEnergyManagerSettingDependency(EnergyManagerSettingEnum.BatteryPvPriorityTargetSocPercent))
            .toEqual({requires: EnergyManagerSettingEnum.BatteryControl, equals: true});
        expect(isEnergyManagerSettingActive(EnergyManagerSettingEnum.BatteryPvPriorityTargetSocPercent, {
            batteryControl: true,
        })).toBe(true);
        expect(isEnergyManagerSettingActive(EnergyManagerSettingEnum.BatteryPvPriorityTargetSocPercent, {
            batteryControl: false,
        })).toBe(false);
    });

    it('maps to its value key', () => {
        expect(ENERGY_MANAGER_SETTING_VALUE_KEYS[EnergyManagerSettingEnum.BatteryPvPriorityTargetSocPercent])
            .toEqual(['batteryPvPriorityTargetSocPercent']);
    });
});

describe('validateEnergyManagerSettingsState — heating rod battery floor', () => {
    const floor = (
        heatingRodBatteryDischargeSocLimitPercent: number | null,
        extra: EnergyManagerSettingValues = {},
    ) => validateEnergyManagerSettingsState(state({
        batteryControl: true,
        heatingRodControl: true,
        heatingRodBatteryDischargeSocLimitPercent,
        ...extra,
    }));

    it('accepts a floor inside 0…99 without warnings', () => {
        for (const value of [0, 50, 80, 99]) {
            const {ok, warnings} = floor(value);
            expect(ok, String(value)).toBe(true);
            expect(warnings, String(value)).toEqual([]);
        }
    });

    it('accepts null as disabled, without warnings even while its gates are closed', () => {
        const {ok, warnings} = validateEnergyManagerSettingsState(state({
            batteryControl: false,
            heatingRodControl: false,
            heatingRodBatteryDischargeSocLimitPercent: null,
        }));
        expect(ok).toBe(true);
        expect(warnings).toEqual([]);
    });

    it('rejects a value outside 0…100', () => {
        for (const value of [-5, 120]) {
            const {ok, errors} = floor(value);
            expect(ok, String(value)).toBe(false);
            expect(errors.some((e) => e.includes('between 0 and 100'))).toBe(true);
        }
    });

    it('rejects a non-finite floor', () => {
        const {ok, errors} = floor(Number.NaN);
        expect(ok).toBe(false);
        expect(errors.some((e) => e.includes('finite number'))).toBe(true);
    });

    it('warns that a floor of 100 can never discharge', () => {
        const {ok, warnings} = floor(100);
        expect(ok).toBe(true);
        expect(warnings.some((w) => w.includes('can never draw from it'))).toBe(true);
    });

    it('warns when battery control is not on', () => {
        const {ok, warnings} = floor(80, {batteryControl: false});
        expect(ok).toBe(true);
        expect(warnings.some((w) => w.includes('cannot hold the battery at the floor'))).toBe(true);
    });

    it('warns when the floor lies below the PV priority target', () => {
        const {warnings} = floor(30, {batteryPvPriorityTargetSocPercent: 50});
        expect(warnings.some((w) => w.includes('PV priority then refills'))).toBe(true);

        expect(floor(80, {batteryPvPriorityTargetSocPercent: 50}).warnings).toEqual([]);
        expect(floor(30, {batteryPvPriorityTargetSocPercent: null}).warnings).toEqual([]);
    });

    it('warns when set while heating rod control is off', () => {
        const {warnings} = floor(80, {heatingRodControl: false});
        expect(warnings.some((w) => w.includes('heating-rod-battery-discharge-soc-limit-percent'))).toBe(true);
    });

    it('is gated directly on heating rod control', () => {
        expect(getEnergyManagerSettingDependency(EnergyManagerSettingEnum.HeatingRodBatteryDischargeSocLimitPercent))
            .toEqual({requires: EnergyManagerSettingEnum.HeatingRodControl, equals: true});
        expect(isEnergyManagerSettingActive(EnergyManagerSettingEnum.HeatingRodBatteryDischargeSocLimitPercent, {
            heatingRodControl: true,
        })).toBe(true);
        expect(isEnergyManagerSettingActive(EnergyManagerSettingEnum.HeatingRodBatteryDischargeSocLimitPercent, {}))
            .toBe(false);
    });

    it('maps to its value key', () => {
        expect(ENERGY_MANAGER_SETTING_VALUE_KEYS[EnergyManagerSettingEnum.HeatingRodBatteryDischargeSocLimitPercent])
            .toEqual(['heatingRodBatteryDischargeSocLimitPercent']);
    });
});

describe('validateEnergyManagerSettingsState — battery discharge block above home consumption', () => {
    const block = (batteryDischargeBlockAboveHomeConsumptionW: number | null, batteryControl = true) =>
        validateEnergyManagerSettingsState(state({batteryControl, batteryDischargeBlockAboveHomeConsumptionW}));

    it('accepts a plausible threshold in watts without warnings', () => {
        for (const value of [100, 4000, 11000, 30000]) {
            const {ok, warnings} = block(value);
            expect(ok, String(value)).toBe(true);
            expect(warnings, String(value)).toEqual([]);
        }
    });

    it('accepts null as disabled, without warnings even while battery control is off', () => {
        for (const control of [true, false]) {
            const {ok, warnings} = block(null, control);
            expect(ok).toBe(true);
            expect(warnings).toEqual([]);
        }
    });

    it('rejects a negative or non-finite threshold', () => {
        expect(block(-1).errors.some((e) => e.includes('cannot be negative'))).toBe(true);
        expect(block(Number.NaN).errors.some((e) => e.includes('finite number'))).toBe(true);
    });

    it('warns on a figure that looks like kW in a W field', () => {
        for (const value of [0, 11, 99]) {
            const {ok, warnings} = block(value);
            expect(ok, String(value)).toBe(true);
            expect(warnings.some((w) => w.includes('watts, not kilowatts')), String(value)).toBe(true);
        }
    });

    it('warns when set while battery control is off', () => {
        const {warnings} = block(11000, false);
        expect(warnings.some((w) => w.includes('battery-discharge-block-above-home-consumption-w'))).toBe(true);
    });

    it('is gated directly on battery control', () => {
        expect(getEnergyManagerSettingDependency(EnergyManagerSettingEnum.BatteryDischargeBlockAboveHomeConsumptionW))
            .toEqual({requires: EnergyManagerSettingEnum.BatteryControl, equals: true});
        expect(ENERGY_MANAGER_SETTING_VALUE_KEYS[EnergyManagerSettingEnum.BatteryDischargeBlockAboveHomeConsumptionW])
            .toEqual(['batteryDischargeBlockAboveHomeConsumptionW']);
    });
});

describe('validateEnergyManagerSettingsState — battery discharge blocked for smart plugs', () => {
    const blocked = (batteryDischargeBlockedSmartPlugApplianceIds: string[], batteryControl = true) =>
        validateEnergyManagerSettingsState(state({batteryControl, batteryDischargeBlockedSmartPlugApplianceIds}));

    it('accepts a selection of smart plug ids without warnings', () => {
        const {ok, warnings} = blocked(['plug-garage-freezer', 'plug-pool-pump']);
        expect(ok).toBe(true);
        expect(warnings).toEqual([]);
    });

    it('accepts an empty selection as disabled, without warnings even while battery control is off', () => {
        for (const control of [true, false]) {
            const {ok, warnings} = blocked([], control);
            expect(ok).toBe(true);
            expect(warnings).toEqual([]);
        }
    });

    it('does not flag an empty selection as stored for an unsupported setting', () => {
        const {warnings} = validateEnergyManagerSettingsState(
            state({batteryDischargeBlockedSmartPlugApplianceIds: []}, []),
        );
        expect(warnings).toEqual([]);
    });

    it('rejects a value that is not an array', () => {
        const {ok, errors} = blocked('plug-1' as unknown as string[]);
        expect(ok).toBe(false);
        expect(errors.some((e) => e.includes('must be an array'))).toBe(true);
    });

    it('rejects empty or non-string ids', () => {
        for (const id of ['', '  ', 42 as unknown as string]) {
            const {ok, errors} = blocked([id]);
            expect(ok, String(id)).toBe(false);
            expect(errors.some((e) => e.includes('non-empty appliance id strings')), String(id)).toBe(true);
        }
    });

    it('warns on a duplicate id', () => {
        const {ok, warnings} = blocked(['plug-1', 'plug-1']);
        expect(ok).toBe(true);
        expect(warnings.some((w) => w.includes('"plug-1" more than once'))).toBe(true);
    });

    it('warns when set while battery control is off', () => {
        const {warnings} = blocked(['plug-1'], false);
        expect(warnings.some((w) => w.includes('battery-discharge-blocked-smart-plugs'))).toBe(true);
    });

    it('is gated directly on battery control', () => {
        expect(getEnergyManagerSettingDependency(EnergyManagerSettingEnum.BatteryDischargeBlockedSmartPlugs))
            .toEqual({requires: EnergyManagerSettingEnum.BatteryControl, equals: true});
        expect(ENERGY_MANAGER_SETTING_VALUE_KEYS[EnergyManagerSettingEnum.BatteryDischargeBlockedSmartPlugs])
            .toEqual(['batteryDischargeBlockedSmartPlugApplianceIds']);
        expect(isEnergyManagerSettingActive(EnergyManagerSettingEnum.BatteryDischargeBlockedSmartPlugs, {
            batteryControl: true,
        })).toBe(true);
        expect(isEnergyManagerSettingActive(EnergyManagerSettingEnum.BatteryDischargeBlockedSmartPlugs, {}))
            .toBe(false);
    });
});

describe('validateEnergyManagerSettingsState — grid-optimised EV charging', () => {
    it('accepts true and false under charger control without warnings', () => {
        for (const value of [true, false]) {
            const {ok, warnings} = validateEnergyManagerSettingsState(
                state({chargerControl: true, gridOptimizedEvCharging: value}),
            );
            expect(ok, String(value)).toBe(true);
            expect(warnings, String(value)).toEqual([]);
        }
    });

    it('rejects a non-boolean value', () => {
        const {ok, errors} = validateEnergyManagerSettingsState(state({
            chargerControl: true,
            gridOptimizedEvCharging: 'yes' as unknown as boolean,
        }));
        expect(ok).toBe(false);
        expect(errors.some((e) => e.includes('`gridOptimizedEvCharging` must be a boolean'))).toBe(true);
    });

    it('warns when set while charger control is off', () => {
        const {warnings} = validateEnergyManagerSettingsState(
            state({chargerControl: false, gridOptimizedEvCharging: true}),
        );
        expect(warnings.some((w) => w.includes('grid-optimized-ev-charging'))).toBe(true);
    });

    it('is gated directly on charger control', () => {
        expect(getEnergyManagerSettingDependency(EnergyManagerSettingEnum.GridOptimizedEvCharging))
            .toEqual({requires: EnergyManagerSettingEnum.ChargerControl, equals: true});
        expect(isEnergyManagerSettingActive(EnergyManagerSettingEnum.GridOptimizedEvCharging, {
            chargerControl: true,
        })).toBe(true);
        expect(ENERGY_MANAGER_SETTING_VALUE_KEYS[EnergyManagerSettingEnum.GridOptimizedEvCharging])
            .toEqual(['gridOptimizedEvCharging']);
    });
});

describe('validateEnergyManagerSettingsState — grid-optimised behaviour', () => {
    it('accepts true and false without warnings, with every device control off', () => {
        for (const value of [true, false]) {
            const {ok, warnings} = validateEnergyManagerSettingsState(state({gridOptimizedBehavior: value}));
            expect(ok, String(value)).toBe(true);
            expect(warnings, String(value)).toEqual([]);
        }
    });

    it('rejects a non-boolean value', () => {
        const {ok, errors} = validateEnergyManagerSettingsState(state({
            gridOptimizedBehavior: 'yes' as unknown as boolean,
        }));
        expect(ok).toBe(false);
        expect(errors.some((e) => e.includes('`gridOptimizedBehavior` must be a boolean'))).toBe(true);
    });

    it('is not gated by any other setting', () => {
        expect(getEnergyManagerSettingDependency(EnergyManagerSettingEnum.GridOptimizedBehavior)).toBeNull();
        expect(ENERGY_MANAGER_SETTING_VALUE_KEYS[EnergyManagerSettingEnum.GridOptimizedBehavior])
            .toEqual(['gridOptimizedBehavior']);
        expect(isEnergyManagerSettingActive(EnergyManagerSettingEnum.GridOptimizedBehavior, {})).toBe(true);
    });
});

describe('validateEnergyManagerSettingsState — heat pump eco mode in expensive times', () => {
    it('accepts true and false under heat pump control without warnings', () => {
        for (const value of [true, false]) {
            const {ok, warnings} = validateEnergyManagerSettingsState(
                state({heatpumpControl: true, heatpumpEcoModeInExpensiveTimes: value}),
            );
            expect(ok, String(value)).toBe(true);
            expect(warnings, String(value)).toEqual([]);
        }
    });

    it('rejects a non-boolean value', () => {
        const {ok, errors} = validateEnergyManagerSettingsState(state({
            heatpumpControl: true,
            heatpumpEcoModeInExpensiveTimes: 'on' as unknown as boolean,
        }));
        expect(ok).toBe(false);
        expect(errors.some((e) => e.includes('`heatpumpEcoModeInExpensiveTimes` must be a boolean'))).toBe(true);
    });

    it('warns when set while heat pump control is off', () => {
        const {warnings} = validateEnergyManagerSettingsState(
            state({heatpumpControl: false, heatpumpEcoModeInExpensiveTimes: true}),
        );
        expect(warnings.some((w) => w.includes('heatpump-eco-mode-in-expensive-times'))).toBe(true);
    });

    it('does not tie eco to heat pump control for an energy manager that gates it per heat pump', () => {
        const options = {energyManagerFeatures: [EnergyManagerFeatureEnum.HeatpumpRecommendations]};
        for (const values of [{heatpumpEcoModeInExpensiveTimes: true}, {heatpumpControl: false, heatpumpEcoModeInExpensiveTimes: true}]) {
            const {warnings} = validateEnergyManagerSettingsState(state(values), options);
            expect(warnings.some((w) => w.includes('heatpump-eco-mode-in-expensive-times'))).toBe(false);
        }
    });

    it('warns when heat pump control is supported and on but the eco setting is not supported', () => {
        const {warnings} = validateEnergyManagerSettingsState(
            state({heatpumpControl: true}, [EnergyManagerSettingEnum.HeatpumpControl]),
        );
        expect(warnings.some((w) => w.includes('heatpump-eco-mode-in-expensive-times'))).toBe(true);
    });

    it('is gated directly on heat pump control', () => {
        expect(getEnergyManagerSettingDependency(EnergyManagerSettingEnum.HeatpumpEcoModeInExpensiveTimes))
            .toEqual({requires: EnergyManagerSettingEnum.HeatpumpControl, equals: true});
        expect(isEnergyManagerSettingActive(EnergyManagerSettingEnum.HeatpumpEcoModeInExpensiveTimes, {
            heatpumpControl: true,
        })).toBe(true);
        expect(isEnergyManagerSettingActive(EnergyManagerSettingEnum.HeatpumpEcoModeInExpensiveTimes, {}))
            .toBe(false);
        expect(ENERGY_MANAGER_SETTING_VALUE_KEYS[EnergyManagerSettingEnum.HeatpumpEcoModeInExpensiveTimes])
            .toEqual(['heatpumpEcoModeInExpensiveTimes']);
    });
});

describe('validateEnergyManagerSettingsState — PV control', () => {
    it('accepts a boolean and rejects anything else', () => {
        expect(validateEnergyManagerSettingsState(state({pvControl: false})).ok).toBe(true);
        expect(validateEnergyManagerSettingsState(state({pvControl: 'yes' as unknown as boolean})).ok).toBe(false);
    });

    it('is an ungated root', () => {
        expect(getEnergyManagerSettingDependency(EnergyManagerSettingEnum.PvControl)).toBeNull();
    });
});

describe('validateEnergyManagerSettingsState — battery discharge to grid', () => {
    it('is gated on battery control', () => {
        expect(ENERGY_MANAGER_SETTING_DEPENDENCIES[EnergyManagerSettingEnum.BatteryDischargeToGrid])
            .toEqual({requires: EnergyManagerSettingEnum.BatteryControl, equals: true});
        const {warnings} = validateEnergyManagerSettingsState(state({batteryDischargeToGrid: true}));
        expect(warnings.some((w) => w.includes('battery-discharge-to-grid'))).toBe(true);
    });

    it('rejects a non-boolean value', () => {
        const {ok} = validateEnergyManagerSettingsState(
            state({batteryControl: true, batteryDischargeToGrid: 1 as unknown as boolean}),
        );
        expect(ok).toBe(false);
    });

    it('warns when the battery may both charge from and discharge into the grid', () => {
        const both = validateEnergyManagerSettingsState(
            state({batteryControl: true, batteryChargeFromGrid: true, batteryDischargeToGrid: true}),
        );
        expect(both.ok).toBe(true);
        expect(both.warnings.some((w) => w.includes('Graustrom'))).toBe(true);

        const one = validateEnergyManagerSettingsState(
            state({batteryControl: true, batteryChargeFromGrid: false, batteryDischargeToGrid: true}),
        );
        expect(one.warnings).toEqual([]);
    });
});

describe('validateEnergyManagerSettingsState — storage grid use option (MiSpeL)', () => {
    const {Exclusive, FlatRate} = EnergyManagerStorageGridUseOptionEnum;

    it('is gated on battery control', () => {
        expect(getEnergyManagerSettingDependency(EnergyManagerSettingEnum.StorageGridUseOption))
            .toEqual({requires: EnergyManagerSettingEnum.BatteryControl, equals: true});
        const {warnings} = validateEnergyManagerSettingsState(state({storageGridUseOption: Exclusive}));
        expect(warnings.some((w) => w.includes('storage-grid-use-option'))).toBe(true);
    });

    it('rejects a value outside the enum', () => {
        const {ok, errors} = validateEnergyManagerSettingsState(state({
            batteryControl: true,
            storageGridUseOption: 'delimitation' as EnergyManagerStorageGridUseOptionEnum,
        }));
        expect(ok).toBe(false);
        expect(errors.some((e) => e.includes('storageGridUseOption'))).toBe(true);
    });

    it('accepts the exclusive option without a warning', () => {
        const result = validateEnergyManagerSettingsState(state({batteryControl: true, storageGridUseOption: Exclusive}));
        expect(result).toEqual({ok: true, errors: [], warnings: []});
    });

    it('always reminds of the preconditions of the flat-rate option', () => {
        const {ok, warnings} = validateEnergyManagerSettingsState(
            state({batteryControl: true, storageGridUseOption: FlatRate}),
        );
        expect(ok).toBe(true);
        expect(warnings).toHaveLength(1);
        expect(warnings[0]).toContain('30 kWp');
        expect(warnings[0]).toContain('direct marketing');
        expect(warnings[0]).toContain('§ 19 Abs. 3c EEG');
    });

    it('drops the Graustrom warning under the flat-rate option, keeps it under exclusive', () => {
        const both = {batteryControl: true, batteryChargeFromGrid: true, batteryDischargeToGrid: true};
        const flatRate = validateEnergyManagerSettingsState(state({...both, storageGridUseOption: FlatRate}));
        expect(flatRate.warnings.some((w) => w.includes('Graustrom'))).toBe(false);

        const exclusive = validateEnergyManagerSettingsState(state({...both, storageGridUseOption: Exclusive}));
        expect(exclusive.warnings.some((w) => w.includes('Graustrom'))).toBe(true);
    });
});
