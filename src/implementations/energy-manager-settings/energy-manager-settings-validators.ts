/**
 * Client-side validation for {@link EnergyManagerSettingsState} — the general
 * settings an energy manager declares and the values stored against them.
 *
 * Two classes of problem live here, and only the second is obvious:
 *
 * 1. **Malformed values.** A percentage outside 0…100, a budget that is not a
 *    finite number, an enum field holding something that is not a member.
 *    These fail at planning time, in the dark, long after they were saved.
 * 2. **Values that can never take effect.** A heating-rod mode stored while rod
 *    control is off, a Wh budget while the battery-to-EV mode is a SoC floor. Nothing rejects these — they simply do nothing, which
 *    reads to a user as "the app ignored me".
 *
 * The second class is why {@link ENERGY_MANAGER_SETTING_DEPENDENCIES} exists as
 * data: the gate tree is checked here rather than restated by every surface.
 *
 * `errors` mean the state is malformed; `warnings` are advisory. Use
 * {@link validateEnergyManagerSettingsState} for the non-throwing result, or
 * {@link assertValidEnergyManagerSettingsState} to throw.
 */

import {
    ENERGY_MANAGER_SETTING_DEPENDENCIES,
    ENERGY_MANAGER_SETTING_VALUE_KEYS,
    EnergyManagerBatteryChargingModeEnum,
    EnergyManagerBatteryEvDischargeModeEnum,
    EnergyManagerHeatingRodModeEnum,
    EnergyManagerAirConditioningModeEnum,
    EnergyManagerSettingEnum,
    EnergyManagerStorageGridUseOptionEnum,
} from '../../types/enyo-energy-manager-settings.js';
import type {
    EnergyManagerSettingValues,
    EnergyManagerSettingsState,
} from '../../types/enyo-energy-manager-settings.js';
import {EnergyManagerFeatureEnum} from '../../types/enyo-energy-manager.js';

/** Context for {@link validateEnergyManagerSettingsState}. */
export interface EnergyManagerSettingsValidationOptions {
    /**
     * The features the active energy manager declares. With
     * {@link EnergyManagerFeatureEnum.HeatpumpRecommendations} eco in expensive
     * hours is gated per heat pump (`isHeatpumpEcoModeActive()`), not by the
     * house-wide `heatpumpControl`, so that gate is not checked.
     */
    energyManagerFeatures?: readonly EnergyManagerFeatureEnum[];
}

/**
 * Thrown by {@link assertValidEnergyManagerSettingsState} when a state fails
 * validation. The message lists every blocking error so callers can surface them
 * directly.
 */
export class EnergyManagerSettingsValidationError extends Error {
    /** The individual blocking errors that caused the failure. */
    public readonly errors: string[];

    /**
     * @param errors - The blocking validation errors.
     */
    constructor(errors: string[]) {
        super(`Invalid energy manager settings:\n- ${errors.join('\n- ')}`);
        this.name = 'EnergyManagerSettingsValidationError';
        this.errors = errors;
    }
}

/** The outcome of validating an {@link EnergyManagerSettingsState}. */
export interface EnergyManagerSettingsValidationResult {
    /** True when there are no blocking `errors` (warnings are still allowed). */
    ok: boolean;
    /** Blocking problems — the state is malformed. */
    errors: string[];
    /** Advisory problems — allowed, but usually worth fixing. */
    warnings: string[];
}

/** Every {@link EnergyManagerSettingEnum} value. */
const SETTINGS: ReadonlySet<string> = new Set(Object.values(EnergyManagerSettingEnum));

/**
 * Below this, a {@link EnergyManagerSettingValues.batteryEvDischargeFixedWh}
 * budget is almost certainly kWh entered into a Wh field.
 *
 * `10` would be ten watt-hours — a rounding error against any house battery,
 * where `10` kWh was plainly meant. `0` is handled separately: it is legal, and
 * warned about for duplicating mode `block-discharge` rather than for being a unit slip.
 */
const DISCHARGE_BUDGET_MIN_PLAUSIBLE_WH = 100;

/**
 * Below this, a
 * {@link EnergyManagerSettingValues.batteryDischargeBlockAboveHomeConsumptionW}
 * threshold is almost certainly kW entered into a W field.
 *
 * `11` would block the battery above 11 W — that is, whenever the house draws
 * anything — where 11 kW was plainly meant. `0` is caught by the same check.
 */
const HOME_CONSUMPTION_BLOCK_MIN_PLAUSIBLE_W = 100;

/** Every {@link EnergyManagerBatteryEvDischargeModeEnum} value. */
const EV_DISCHARGE_MODES: ReadonlySet<string> = new Set(
    Object.values(EnergyManagerBatteryEvDischargeModeEnum),
);

/** Value enums checked per field, for the enum-valued settings. */
const BATTERY_CHARGING_MODES: ReadonlySet<string> = new Set(
    Object.values(EnergyManagerBatteryChargingModeEnum),
);
const HEATING_ROD_MODES: ReadonlySet<string> = new Set(
    Object.values(EnergyManagerHeatingRodModeEnum),
);
const AIR_CONDITIONING_MODES: ReadonlySet<string> = new Set(
    Object.values(EnergyManagerAirConditioningModeEnum),
);
const STORAGE_GRID_USE_OPTIONS: ReadonlySet<string> = new Set(
    Object.values(EnergyManagerStorageGridUseOptionEnum),
);

/**
 * Reads the effective value a dependency is gated on.
 *
 * @param values - The stored values.
 * @param setting - The gating setting.
 * @returns The gate's current value, or `undefined` when it is unset.
 */
function gateValue(
    values: EnergyManagerSettingValues,
    setting: EnergyManagerSettingEnum,
): unknown {
    const [key] = ENERGY_MANAGER_SETTING_VALUE_KEYS[setting];
    return key ? values[key] : undefined;
}

/**
 * Whether a stored value counts as set. `null` and an empty array are the
 * "disabled" spellings of the nullable and list-valued settings, so they count
 * as unset.
 *
 * @param value - A value from {@link EnergyManagerSettingValues}.
 * @returns `true` when the value carries a setting.
 */
function isHeld(value: unknown): boolean {
    if (value === undefined || value === null) return false;
    return !(Array.isArray(value) && value.length === 0);
}

/**
 * Validates an energy manager settings state: the declared support list, the
 * value formats, and the gate tree between them.
 *
 * Checks applied:
 *
 * - `supported` holds only {@link EnergyManagerSettingEnum} members, without
 *   duplicates (**error**).
 * - Each stored value has the right type, and each enum-valued setting holds an
 *   enum member (**error**).
 * - `batteryEvDischargeMode` holds an enum member (**error**).
 * - `batteryEvDischargeFixedWh` is a finite non-negative number (**error**), and
 *   is neither `0` nor a negligible positive figure (**warning** — the first
 *   duplicates mode `block-discharge`, the second catches a kWh value in a Wh field).
 * - `batteryEvDischargeSocLimitPercent` is a finite number in 0…100 (**error**),
 *   and not `100` (**warning** — a floor nothing can discharge past).
 * - `batteryPvPriorityTargetSocPercent`, unless `null` (disabled), is a finite
 *   number in 0…100 (**error**), and neither `0` (**warning** — no priority at
 *   all, write `null`) nor `100` (**warning** — charging tapers near full, so
 *   surplus consumers can be held back for hours).
 * - `heatingRodBatteryDischargeSocLimitPercent`, unless `null` (disabled), is a
 *   finite number in 0…100 (**error**), and not `100` (**warning** — a floor
 *   nothing can discharge past). Set while `batteryControl` is not `true`
 *   (**warning** — the floor cannot be enforced), or below
 *   `batteryPvPriorityTargetSocPercent` (**warning** — the rod drains what the
 *   PV priority refills).
 * - `batteryDischargeBlockAboveHomeConsumptionW`, unless `null` (disabled), is
 *   a finite non-negative number (**error**), and not below 100 W (**warning**
 *   — catches a kW value in a W field; the battery would be blocked almost
 *   always).
 * - `batteryDischargeBlockedSmartPlugApplianceIds` is an array of non-empty
 *   strings (**error**), without duplicates (**warning**). Whether each id
 *   belongs to a smart plug on the site is not checked — the state carries no
 *   appliance list.
 * - `batteryDischargeToGrid` and `batteryChargeFromGrid` both `true`
 *   (**warning** — grid energy can end up in the EEG feed-in, Graustrom),
 *   unless `storageGridUseOption` is `flat-rate`, under which mixing is allowed.
 * - `storageGridUseOption` holds an enum member (**error**); `flat-rate`
 *   always raises a reminder of the Pauschaloption's preconditions
 *   (**warning** — PV ≤ 30 kWp, direct marketing, consents, state-aid
 *   approval; none of them can be checked here).
 * - `null` and an empty array count as unset for the "stored" checks below.
 * - A parameter belonging to a mode other than the selected one is flagged by
 *   the gate check below, since {@link ENERGY_MANAGER_SETTING_DEPENDENCIES}
 *   gates each on its own mode.
 * - A value stored for an unsupported setting (**warning** — the energy manager
 *   will ignore it).
 * - A value stored while its gate does not hold (**warning** — it can never take
 *   effect; see {@link ENERGY_MANAGER_SETTING_DEPENDENCIES}).
 * - A supported gate whose dependants are unsupported (**warning** — a
 *   half-built control surface).
 *
 * @param state - The settings state to validate.
 * @param options - The energy manager's features; see
 *   {@link EnergyManagerSettingsValidationOptions}.
 * @returns The {@link EnergyManagerSettingsValidationResult}.
 *
 * @example
 * ```typescript
 * const {ok, errors, warnings} = validateEnergyManagerSettingsState(state);
 * warnings.forEach((w) => console.warn('energy manager settings:', w));
 * if (!ok) console.error('energy manager settings are malformed', errors);
 * ```
 */
export function validateEnergyManagerSettingsState(
    state: EnergyManagerSettingsState,
    options: EnergyManagerSettingsValidationOptions = {},
): EnergyManagerSettingsValidationResult {
    const errors: string[] = [];
    const warnings: string[] = [];

    if (!state) return {ok: false, errors: ['state is required.'], warnings};

    if (!Array.isArray(state.supported)) {
        return {ok: false, errors: ['`supported` must be an array.'], warnings};
    }

    const supported = new Set<EnergyManagerSettingEnum>();
    for (const setting of state.supported) {
        if (!SETTINGS.has(setting)) {
            errors.push(`\`supported\` contains "${setting}", which is not an EnergyManagerSettingEnum member.`);
        } else if (supported.has(setting)) {
            errors.push(`\`supported\` lists "${setting}" more than once.`);
        } else {
            supported.add(setting);
        }
    }

    const values = state.values ?? {};

    // ── value formats ──────────────────────────────────────────────────────
    for (const key of ['batteryControl', 'batteryChargeFromGrid', 'batteryDischargeToGrid', 'pvControl',
        'heatpumpControl',
        'heatpumpEcoModeInExpensiveTimes', 'heatingRodControl', 'airConditioningControl', 'chargerControl',
        'gridOptimizedEvCharging', 'gridOptimizedBehavior'] as const) {
        if (values[key] !== undefined && typeof values[key] !== 'boolean') {
            errors.push(`\`${key}\` must be a boolean when set.`);
        }
    }

    if (values.batteryChargingMode !== undefined
        && !BATTERY_CHARGING_MODES.has(values.batteryChargingMode)) {
        errors.push(
            `\`batteryChargingMode\` "${values.batteryChargingMode}" is not an EnergyManagerBatteryChargingModeEnum member.`,
        );
    }
    if (values.heatingRodMode !== undefined && !HEATING_ROD_MODES.has(values.heatingRodMode)) {
        errors.push(
            `\`heatingRodMode\` "${values.heatingRodMode}" is not an EnergyManagerHeatingRodModeEnum member.`,
        );
    }
    for (const key of ['airConditioningHeatingMode', 'airConditioningCoolingMode'] as const) {
        if (values[key] !== undefined && !AIR_CONDITIONING_MODES.has(values[key])) {
            errors.push(`\`${key}\` "${values[key]}" is not an EnergyManagerAirConditioningModeEnum member.`);
        }
    }
    if (values.storageGridUseOption !== undefined
        && !STORAGE_GRID_USE_OPTIONS.has(values.storageGridUseOption)) {
        errors.push(
            `\`storageGridUseOption\` "${values.storageGridUseOption}" is not an ` +
                'EnergyManagerStorageGridUseOptionEnum member.',
        );
    }
    if (values.storageGridUseOption === EnergyManagerStorageGridUseOptionEnum.FlatRate) {
        warnings.push(
            '`storageGridUseOption` is "flat-rate" (MiSpeL Pauschaloption): only for PV ≤ 30 kWp behind the ' +
                'feed-in point (plug-in solar ≤ 2 kWp / 800 VA not counted), one operator, everything in ' +
                'direct marketing — not under the fixed feed-in tariff; until 30.09.2027 only with the consent ' +
                'of the grid operator and metering operator; usable only from the month after the EU state-aid ' +
                'approval of § 19 Abs. 3c EEG.',
        );
    }
    if (values.batteryEvDischargeMode !== undefined
        && !EV_DISCHARGE_MODES.has(values.batteryEvDischargeMode)) {
        errors.push(
            `\`batteryEvDischargeMode\` "${values.batteryEvDischargeMode}" is not an ` +
                'EnergyManagerBatteryEvDischargeModeEnum member.',
        );
    }

    if (values.batteryEvDischargeFixedWh !== undefined) {
        const budget = values.batteryEvDischargeFixedWh;
        if (typeof budget !== 'number' || !Number.isFinite(budget)) {
            errors.push('`batteryEvDischargeFixedWh` must be a finite number when set.');
        } else if (budget < 0) {
            errors.push(
                `\`batteryEvDischargeFixedWh\` is ${budget}; a budget cannot be negative. ` +
                    `Use mode "${EnergyManagerBatteryEvDischargeModeEnum.BlockDischarge}" to forbid the transfer.`,
            );
        } else if (budget === 0) {
            warnings.push(
                '`batteryEvDischargeFixedWh` is 0, which says the same as mode ' +
                    `"${EnergyManagerBatteryEvDischargeModeEnum.BlockDischarge}" — prefer the mode, which says it ` +
                    'where a reader will look.',
            );
        } else if (budget < DISCHARGE_BUDGET_MIN_PLAUSIBLE_WH) {
            warnings.push(
                `\`batteryEvDischargeFixedWh\` is ${budget} Wh, which is negligible against any ` +
                    'house battery — this field is in watt-hours, not kilowatt-hours.',
            );
        }
    }

    if (values.batteryEvDischargeSocLimitPercent !== undefined) {
        const soc = values.batteryEvDischargeSocLimitPercent;
        if (typeof soc !== 'number' || !Number.isFinite(soc)) {
            errors.push('`batteryEvDischargeSocLimitPercent` must be a finite number when set.');
        } else if (soc < 0 || soc > 100) {
            errors.push(
                `\`batteryEvDischargeSocLimitPercent\` is ${soc}; it is a percentage and must lie ` +
                    'between 0 and 100.',
            );
        } else if (soc === 100) {
            warnings.push(
                '`batteryEvDischargeSocLimitPercent` is 100, a floor the battery is already at, so ' +
                    `nothing can ever be discharged — mode "${EnergyManagerBatteryEvDischargeModeEnum.BlockDischarge}" ` +
                    'states that intent directly.',
            );
        }
    }

    if (values.batteryPvPriorityTargetSocPercent !== undefined
        && values.batteryPvPriorityTargetSocPercent !== null) {
        const target = values.batteryPvPriorityTargetSocPercent;
        if (typeof target !== 'number' || !Number.isFinite(target)) {
            errors.push('`batteryPvPriorityTargetSocPercent` must be a finite number when set.');
        } else if (target < 0 || target > 100) {
            errors.push(
                `\`batteryPvPriorityTargetSocPercent\` is ${target}; it is a percentage and must lie ` +
                    'between 0 and 100.',
            );
        } else if (target === 0) {
            warnings.push(
                '`batteryPvPriorityTargetSocPercent` is 0, which gives the battery no priority at all — ' +
                    'write `null` to say that outright.',
            );
        } else if (target === 100) {
            warnings.push(
                '`batteryPvPriorityTargetSocPercent` is 100. Charging tapers as the battery nears full, ' +
                    'so PV-surplus consumers may be held back for hours waiting for the last percent.',
            );
        }
    }

    if (values.batteryDischargeBlockAboveHomeConsumptionW !== undefined
        && values.batteryDischargeBlockAboveHomeConsumptionW !== null) {
        const threshold = values.batteryDischargeBlockAboveHomeConsumptionW;
        if (typeof threshold !== 'number' || !Number.isFinite(threshold)) {
            errors.push('`batteryDischargeBlockAboveHomeConsumptionW` must be a finite number or null when set.');
        } else if (threshold < 0) {
            errors.push(
                `\`batteryDischargeBlockAboveHomeConsumptionW\` is ${threshold}; a consumption threshold ` +
                    'cannot be negative.',
            );
        } else if (threshold < HOME_CONSUMPTION_BLOCK_MIN_PLAUSIBLE_W) {
            warnings.push(
                `\`batteryDischargeBlockAboveHomeConsumptionW\` is ${threshold} W, so the battery would be ` +
                    'blocked almost always — this field is in watts, not kilowatts.',
            );
        }
    }

    if (values.batteryDischargeBlockedSmartPlugApplianceIds !== undefined) {
        const ids: unknown = values.batteryDischargeBlockedSmartPlugApplianceIds;
        if (!Array.isArray(ids)) {
            errors.push('`batteryDischargeBlockedSmartPlugApplianceIds` must be an array of appliance ids when set.');
        } else {
            const seen = new Set<string>();
            for (const id of ids) {
                if (typeof id !== 'string' || id.trim() === '') {
                    errors.push(
                        '`batteryDischargeBlockedSmartPlugApplianceIds` must contain only non-empty ' +
                            `appliance id strings, got ${JSON.stringify(id)}.`,
                    );
                } else if (seen.has(id)) {
                    warnings.push(
                        `\`batteryDischargeBlockedSmartPlugApplianceIds\` lists "${id}" more than once.`,
                    );
                } else {
                    seen.add(id);
                }
            }
        }
    }

    if (values.batteryDischargeToGrid === true && values.batteryChargeFromGrid === true
        && values.storageGridUseOption !== EnergyManagerStorageGridUseOptionEnum.FlatRate) {
        warnings.push(
            '`batteryDischargeToGrid` and `batteryChargeFromGrid` are both true — grid energy can end up ' +
                'in the EEG feed-in (Graustrom), which a fixed feed-in tariff does not pay for. Under the MiSpeL ' +
                'Pauschaloption set `storageGridUseOption` to "flat-rate".',
        );
    }

    if (values.heatingRodBatteryDischargeSocLimitPercent !== undefined
        && values.heatingRodBatteryDischargeSocLimitPercent !== null) {
        const floor = values.heatingRodBatteryDischargeSocLimitPercent;
        if (typeof floor !== 'number' || !Number.isFinite(floor)) {
            errors.push('`heatingRodBatteryDischargeSocLimitPercent` must be a finite number or null when set.');
        } else if (floor < 0 || floor > 100) {
            errors.push(
                `\`heatingRodBatteryDischargeSocLimitPercent\` is ${floor}; it is a percentage and must lie ` +
                    'between 0 and 100.',
            );
        } else {
            if (floor === 100) {
                warnings.push(
                    '`heatingRodBatteryDischargeSocLimitPercent` is 100, a floor the battery is already at, ' +
                        'so the rod can never draw from it — write `null` to disable it outright.',
                );
            }
            if (values.batteryControl !== true) {
                warnings.push(
                    '`heatingRodBatteryDischargeSocLimitPercent` is set, but `batteryControl` is not true — ' +
                        'the energy manager cannot hold the battery at the floor.',
                );
            }
            const priority = values.batteryPvPriorityTargetSocPercent;
            if (typeof priority === 'number' && Number.isFinite(priority) && floor < priority) {
                warnings.push(
                    `\`heatingRodBatteryDischargeSocLimitPercent\` (${floor} %) is below ` +
                        `\`batteryPvPriorityTargetSocPercent\` (${priority} %) — the rod drains the battery ` +
                        'into a range the PV priority then refills.',
                );
            }
        }
    }

    // ── stored but unsupported ─────────────────────────────────────────────
    for (const setting of Object.values(EnergyManagerSettingEnum)) {
        const keys = ENERGY_MANAGER_SETTING_VALUE_KEYS[setting];
        const held = keys.filter((key) => isHeld(values[key]));
        if (held.length && !supported.has(setting)) {
            warnings.push(
                `"${setting}" holds a value (${held.join(', ')}) but is not in \`supported\` — ` +
                    'the energy manager will ignore it.',
            );
        }
    }

    // ── gate tree ──────────────────────────────────────────────────────────
    const gatesEcoPerHeatpump = options.energyManagerFeatures
        ?.includes(EnergyManagerFeatureEnum.HeatpumpRecommendations) === true;
    for (const [setting, dependency] of Object.entries(ENERGY_MANAGER_SETTING_DEPENDENCIES)) {
        if (!dependency) continue;
        const key = setting as EnergyManagerSettingEnum;
        if (gatesEcoPerHeatpump && key === EnergyManagerSettingEnum.HeatpumpEcoModeInExpensiveTimes) continue;

        const held = ENERGY_MANAGER_SETTING_VALUE_KEYS[key]
            .some((k) => isHeld(values[k]));
        if (held && gateValue(values, dependency.requires) !== dependency.equals) {
            warnings.push(
                `"${key}" holds a value, but it only takes effect while "${dependency.requires}" ` +
                    `is ${JSON.stringify(dependency.equals)} — it currently cannot.`,
            );
        }

        if (supported.has(dependency.requires) && !supported.has(key)
            && gateValue(values, dependency.requires) === dependency.equals) {
            warnings.push(
                `"${dependency.requires}" is supported and active, but its dependent setting ` +
                    `"${key}" is not — the user is offered a gate with nothing behind it.`,
            );
        }
    }

    return {ok: errors.length === 0, errors, warnings};
}

/**
 * Like {@link validateEnergyManagerSettingsState}, but throws
 * {@link EnergyManagerSettingsValidationError} when there are blocking errors.
 * Warnings never throw; the validated state is returned on success for chaining.
 *
 * @param state - The settings state to validate.
 * @returns The same state when it has no blocking errors.
 * @throws {EnergyManagerSettingsValidationError} When validation produces any error.
 */
export function assertValidEnergyManagerSettingsState(
    state: EnergyManagerSettingsState,
): EnergyManagerSettingsState {
    const {ok, errors} = validateEnergyManagerSettingsState(state);
    if (!ok) throw new EnergyManagerSettingsValidationError(errors);
    return state;
}
