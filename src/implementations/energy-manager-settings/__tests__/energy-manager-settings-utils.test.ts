import {describe, expect, it} from 'vitest';
import {
    ENERGY_MANAGER_SETTING_DEPENDENCIES,
    EnergyManagerBatteryEvDischargeModeEnum,
    EnergyManagerSettingEnum,
    type EnergyManagerSettingDependency,
} from '../../../types/enyo-energy-manager-settings.js';
import {
    getEnergyManagerSettingDependency,
    isEnergyManagerSettingActive,
} from '../energy-manager-settings-utils.js';

const ALL_SETTINGS = Object.values(EnergyManagerSettingEnum);

/** The settings with no gate: the roots of the tree. */
const ROOTS = ALL_SETTINGS.filter((s) => ENERGY_MANAGER_SETTING_DEPENDENCIES[s] === undefined);

/**
 * Runs `fn` with a temporarily patched dependency map, restoring it afterwards.
 * The map is a plain object at runtime, so a test can inject a shape the real
 * data does not contain (a cycle).
 *
 * @param patch - Entries to set for the duration of `fn`.
 * @param fn - The test body.
 */
function withDependencies(
    patch: Partial<Record<EnergyManagerSettingEnum, EnergyManagerSettingDependency>>,
    fn: () => void,
): void {
    const map = ENERGY_MANAGER_SETTING_DEPENDENCIES as Partial<
        Record<EnergyManagerSettingEnum, EnergyManagerSettingDependency>
    >;
    const saved = new Map(Object.keys(patch).map((k) => [k, map[k as EnergyManagerSettingEnum]]));
    Object.assign(map, patch);
    try {
        fn();
    } finally {
        for (const [k, v] of saved) {
            if (v === undefined) delete map[k as EnergyManagerSettingEnum];
            else map[k as EnergyManagerSettingEnum] = v;
        }
    }
}

describe('getEnergyManagerSettingDependency', () => {
    it('returns the direct gate of every gated setting, as stored in the map', () => {
        for (const setting of ALL_SETTINGS) {
            const dependency = ENERGY_MANAGER_SETTING_DEPENDENCIES[setting];
            if (dependency) expect(getEnergyManagerSettingDependency(setting)).toEqual(dependency);
        }
    });

    it('returns null for the roots of the tree', () => {
        expect(ROOTS).toEqual(expect.arrayContaining([
            EnergyManagerSettingEnum.BatteryControl,
            EnergyManagerSettingEnum.HeatpumpControl,
            EnergyManagerSettingEnum.HeatingRodControl,
            EnergyManagerSettingEnum.AirConditioningControl,
            EnergyManagerSettingEnum.ChargerControl,
            EnergyManagerSettingEnum.PvControl,
            EnergyManagerSettingEnum.GridOptimizedBehavior,
        ]));
        for (const root of ROOTS) expect(getEnergyManagerSettingDependency(root)).toBeNull();
    });

    it('returns only one level up, with the value the gate must hold', () => {
        expect(getEnergyManagerSettingDependency(EnergyManagerSettingEnum.BatteryEvDischargeFixedWh))
            .toEqual({
                requires: EnergyManagerSettingEnum.BatteryEvDischargeMode,
                equals: EnergyManagerBatteryEvDischargeModeEnum.FixedWh,
            });
        expect(getEnergyManagerSettingDependency(EnergyManagerSettingEnum.BatteryDischargeToGrid))
            .toEqual({requires: EnergyManagerSettingEnum.BatteryControl, equals: true});
    });

    it('every gate points at an existing setting', () => {
        for (const setting of ALL_SETTINGS) {
            const dependency = getEnergyManagerSettingDependency(setting);
            if (dependency) expect(ALL_SETTINGS).toContain(dependency.requires);
        }
    });
});

describe('isEnergyManagerSettingActive', () => {
    it('treats every root as active, even with no values at all', () => {
        for (const root of ROOTS) expect(isEnergyManagerSettingActive(root, {})).toBe(true);
    });

    it('requires a one-level gate to hold exactly', () => {
        const setting = EnergyManagerSettingEnum.HeatingRodMode;
        expect(isEnergyManagerSettingActive(setting, {heatingRodControl: true})).toBe(true);
        expect(isEnergyManagerSettingActive(setting, {heatingRodControl: false})).toBe(false);
        expect(isEnergyManagerSettingActive(setting, {})).toBe(false);
    });

    it('compares strictly: a truthy non-boolean does not open a boolean gate', () => {
        expect(isEnergyManagerSettingActive(EnergyManagerSettingEnum.HeatingRodMode, {
            heatingRodControl: 'true' as unknown as boolean,
        })).toBe(false);
    });

    it('walks the whole chain for a two-level gate', () => {
        const setting = EnergyManagerSettingEnum.BatteryEvDischargeFixedWh;
        const fixedWh = EnergyManagerBatteryEvDischargeModeEnum.FixedWh;

        expect(isEnergyManagerSettingActive(setting, {
            batteryControl: true, batteryEvDischargeMode: fixedWh,
        })).toBe(true);
        // the mode is right but its own gate is closed
        expect(isEnergyManagerSettingActive(setting, {
            batteryControl: false, batteryEvDischargeMode: fixedWh,
        })).toBe(false);
        expect(isEnergyManagerSettingActive(setting, {batteryEvDischargeMode: fixedWh})).toBe(false);
        // battery control is on but the mode belongs to the other parameter
        expect(isEnergyManagerSettingActive(setting, {
            batteryControl: true, batteryEvDischargeMode: EnergyManagerBatteryEvDischargeModeEnum.SocLimit,
        })).toBe(false);
        expect(isEnergyManagerSettingActive(EnergyManagerSettingEnum.BatteryEvDischargeSocLimitPercent, {
            batteryControl: true, batteryEvDischargeMode: EnergyManagerBatteryEvDischargeModeEnum.SocLimit,
        })).toBe(true);
    });

    it('treats an unset gate as not holding', () => {
        for (const setting of ALL_SETTINGS) {
            if (!ENERGY_MANAGER_SETTING_DEPENDENCIES[setting]) continue;
            expect(isEnergyManagerSettingActive(setting, {}), setting).toBe(false);
        }
    });

    it('is active for every gated setting once all its gates hold', () => {
        const values = {
            batteryControl: true,
            batteryEvDischargeMode: EnergyManagerBatteryEvDischargeModeEnum.FixedWh,
            heatpumpControl: true,
            heatingRodControl: true,
            airConditioningControl: true,
            chargerControl: true,
        };
        for (const setting of ALL_SETTINGS) {
            if (setting === EnergyManagerSettingEnum.BatteryEvDischargeSocLimitPercent) continue;
            expect(isEnergyManagerSettingActive(setting, values), setting).toBe(true);
        }
    });

    it('returns false instead of hanging on a cycle in the gate data', () => {
        withDependencies({
            [EnergyManagerSettingEnum.BatteryControl]: {
                requires: EnergyManagerSettingEnum.BatteryChargeFromGrid,
                equals: true,
            },
        }, () => {
            expect(isEnergyManagerSettingActive(EnergyManagerSettingEnum.BatteryChargeFromGrid, {
                batteryControl: true, batteryChargeFromGrid: true,
            })).toBe(false);
        });
        // restored afterwards
        expect(getEnergyManagerSettingDependency(EnergyManagerSettingEnum.BatteryControl)).toBeNull();
    });
});
