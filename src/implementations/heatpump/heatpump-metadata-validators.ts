/**
 * Client-side validation for the advanced heatpump metadata an integration
 * publishes: heating curves ({@link EnyoHeatpumpApplianceHeatingCurve}), time
 * programs ({@link EnyoHeatpumpTimeProgram}), the room-temperature wiring of
 * heating circuits, the program-switch modes of circuits and DHW zones, and
 * the SG Ready relays ({@link EnyoHeatpumpApplianceSgReadyRelay}).
 *
 * None of these shapes can be checked at the type level — a curve with one
 * point, an unsorted curve, `'25:00'` as a switching time or a period on day
 * `7` all compile — yet every consumer interpolating the curve or projecting
 * the program onto a timeline depends on them being well-formed.
 *
 * `errors` mean the value is malformed; `warnings` are advisory. Use the
 * `validate*` functions for the non-throwing result, or the `assertValid*`
 * variants to throw a {@link HeatpumpMetadataValidationError}.
 */

import {isHeatingCurveOffsetOnStep} from './heatpump-heating-curve-offset.js';
import {
    EnyoHeatpumpApplianceAdditionalDeviceEnum,
    EnyoHeatpumpApplianceAvailableFeaturesEnum,
    EnyoHeatpumpControlAreaEnum,
    EnyoHeatpumpControlModeEnum,
    EnyoHeatpumpHeatingControlReferenceEnum,
    EnyoHeatpumpProgramModeEnum,
    EnyoHeatpumpRoomTemperatureSourceEnum,
    EnyoHeatpumpSgReadyFunctionEnum,
    EnyoHeatpumpSgReadyStateEnum,
    EnyoHeatpumpTimeProgramLevelEnum,
    HEATPUMP_CURVE_OPTIMIZATION_MAX_LOWERING_K,
} from '../../types/enyo-heatpump-appliance.js';
import {validateLegionellaProgramMetadata} from '../legionella/legionella-validators.js';
import type {
    EnyoHeatpumpApplianceDomesticHotWater,
    EnyoHeatpumpApplianceHeatingCircuit,
    EnyoHeatpumpApplianceHeatingCurve,
    EnyoHeatpumpApplianceHeatingCurvePoint,
    EnyoHeatpumpApplianceMetadata,
    EnyoHeatpumpApplianceSgReadyRelay,
    EnyoHeatpumpTimeProgram,
    EnyoHeatpumpTimeProgramWriteLimits,
} from '../../types/enyo-heatpump-appliance.js';

/**
 * Thrown by the `assertValid*` heatpump metadata validators when a value fails
 * validation. The message lists every blocking error so callers can surface
 * them directly.
 */
export class HeatpumpMetadataValidationError extends Error {
    /** The individual blocking errors that caused the failure. */
    public readonly errors: string[];

    /**
     * @param subject - What was validated (e.g. `heating curve`), used in the message.
     * @param errors - The blocking validation errors.
     */
    constructor(subject: string, errors: string[]) {
        super(`Invalid ${subject}:\n- ${errors.join('\n- ')}`);
        this.name = 'HeatpumpMetadataValidationError';
        this.errors = errors;
    }
}

/** The outcome of validating a piece of heatpump metadata. */
export interface HeatpumpMetadataValidationResult {
    /** True when there are no blocking errors. */
    ok: boolean;
    /** Blocking problems — the value is malformed. */
    errors: string[];
    /** Advisory problems — the value is usable but probably not what was meant. */
    warnings: string[];
}

const MINUTES_PER_DAY = 24 * 60;
const MINUTES_PER_WEEK = 7 * MINUTES_PER_DAY;
const TIME_OF_DAY = /^([01]\d|2[0-3]):([0-5]\d)$/;
const LEVELS = new Set<string>(Object.values(EnyoHeatpumpTimeProgramLevelEnum));
const PROGRAM_MODES = new Set<string>(Object.values(EnyoHeatpumpProgramModeEnum));
const OVERRIDE_PROGRAM_MODES = new Set<string>([EnyoHeatpumpProgramModeEnum.Comfort, EnyoHeatpumpProgramModeEnum.Eco]);
const SG_READY_FUNCTIONS = new Set<string>(Object.values(EnyoHeatpumpSgReadyFunctionEnum));
const SG_READY_STATES = new Set<string>(Object.values(EnyoHeatpumpSgReadyStateEnum));
const CONTROL_AREAS = new Set<string>(Object.values(EnyoHeatpumpControlAreaEnum));
const CONTROL_MODES = new Set<string>(Object.values(EnyoHeatpumpControlModeEnum));

/**
 * Validates the program-switch fields of one heating circuit or DHW zone
 * (`supportedProgramModes`, `programModeTemperaturesC`, `activeProgramMode`)
 * and appends the problems to `errors` / `warnings`.
 *
 * @param zone - The heating circuit or DHW zone.
 * @param prefix - Path prefix for the messages, e.g. `heatingCircuits[index=0]`.
 * @param errors - Receives blocking problems.
 * @param warnings - Receives advisory problems.
 */
function checkProgramModes(
    zone: Pick<EnyoHeatpumpApplianceHeatingCircuit | EnyoHeatpumpApplianceDomesticHotWater,
        'supportedProgramModes' | 'programModeTemperaturesC' | 'activeProgramMode'>,
    prefix: string,
    errors: string[],
    warnings: string[],
): void {
    for (const mode of zone.supportedProgramModes ?? []) {
        if (!OVERRIDE_PROGRAM_MODES.has(mode)) {
            errors.push(`${prefix}: supportedProgramModes may only list comfort and eco; got "${mode}"`);
        }
    }
    const temperatures = zone.programModeTemperaturesC ?? {};
    for (const [mode, temperatureC] of Object.entries(temperatures)) {
        if (!OVERRIDE_PROGRAM_MODES.has(mode)) {
            errors.push(`${prefix}: programModeTemperaturesC may only have comfort and eco; got "${mode}"`);
        } else if (!isFiniteNumber(temperatureC)) {
            errors.push(`${prefix}: programModeTemperaturesC.${mode} must be a finite number`);
        }
    }
    const {comfort, eco} = temperatures;
    if (isFiniteNumber(comfort) && isFiniteNumber(eco) && eco > comfort) {
        warnings.push(`${prefix}: programModeTemperaturesC.eco ${eco} °C is above comfort ${comfort} °C`);
    }
    if (zone.activeProgramMode !== undefined && !PROGRAM_MODES.has(zone.activeProgramMode)) {
        errors.push(`${prefix}: activeProgramMode "${zone.activeProgramMode}" is not a valid value`);
    }
}

/**
 * Validates the heating-curve-offset fields of one heating circuit
 * (`heatingCurveOffsetRangeK`, `activeHeatingCurveOffsetK`,
 * `curveOptimization`) and appends the problems to `errors`.
 *
 * Errors: the range is not finite or does not contain `0`; `stepK` is not a
 * finite number greater than `0`; the active offset is not finite or lies
 * outside the range; a room id is empty.
 *
 * Warnings: `minK` / `maxK` or the active offset are not multiples of
 * `stepK` (report `steps × stepK`), or `stepK` is larger than
 * {@link HEATPUMP_CURVE_OPTIMIZATION_MAX_LOWERING_K} — the energy manager could
 * then never lower the curve.
 *
 * @param circuit - The heating circuit.
 * @param prefix - Path prefix for the messages, e.g. `heatingCircuits[index=0]`.
 * @param errors - Receives blocking problems.
 * @param warnings - Receives advisory problems.
 */
function checkHeatingCurveOffset(
    circuit: EnyoHeatpumpApplianceHeatingCircuit,
    prefix: string,
    errors: string[],
    warnings: string[],
): void {
    const range = circuit.heatingCurveOffsetRangeK;
    const rangeValid = range !== undefined && isFiniteNumber(range.minK) && isFiniteNumber(range.maxK);
    if (range !== undefined) {
        if (!rangeValid) {
            errors.push(`${prefix}: heatingCurveOffsetRangeK.minK and maxK must be finite numbers`);
        } else if (!(range.minK <= 0 && range.maxK >= 0)) {
            errors.push(`${prefix}: heatingCurveOffsetRangeK ${range.minK}…${range.maxK} K must contain 0`);
        }
    }
    const step = range?.stepK;
    const stepValid = step !== undefined && isFiniteNumber(step) && step > 0;
    if (step !== undefined && !stepValid) {
        errors.push(`${prefix}: heatingCurveOffsetRangeK.stepK must be a finite number greater than 0`);
    }
    if (stepValid && rangeValid) {
        for (const [name, bound] of [['minK', range.minK], ['maxK', range.maxK]] as const) {
            if (!isHeatingCurveOffsetOnStep(bound, range)) {
                warnings.push(`${prefix}: heatingCurveOffsetRangeK.${name} ${bound} K is not a multiple of stepK ${step} K`);
            }
        }
    }
    if (stepValid && step > HEATPUMP_CURVE_OPTIMIZATION_MAX_LOWERING_K) {
        warnings.push(
            `${prefix}: heatingCurveOffsetRangeK.stepK ${step} K is larger than the most the energy manager lowers `
            + `(${HEATPUMP_CURVE_OPTIMIZATION_MAX_LOWERING_K} K) — the curve could never be lowered`,
        );
    }
    const active = circuit.activeHeatingCurveOffsetK;
    if (active !== undefined) {
        if (!isFiniteNumber(active)) {
            errors.push(`${prefix}: activeHeatingCurveOffsetK must be a finite number`);
        } else if (rangeValid && (active < range.minK || active > range.maxK)) {
            errors.push(`${prefix}: activeHeatingCurveOffsetK ${active} K is outside heatingCurveOffsetRangeK ${range.minK}…${range.maxK} K`);
        } else if (stepValid && !isHeatingCurveOffsetOnStep(active, range)) {
            warnings.push(
                `${prefix}: activeHeatingCurveOffsetK ${active} K is not a multiple of stepK ${step} K — report steps × stepK`,
            );
        }
    }

    const settings = circuit.curveOptimization;
    if (!settings) return;
    (settings.roomIds ?? []).forEach((roomId, i) => {
        if (typeof roomId !== 'string' || roomId.length === 0) {
            errors.push(`${prefix}: curveOptimization.roomIds[${i}] must be a non-empty string`);
        }
    });
}

/**
 * Validates the SG Ready relays of a heatpump and appends the problems to
 * `errors` / `warnings`.
 *
 * Errors: duplicate relay `index`, an unknown `function`, an unknown or empty
 * `supportedStates`, an unknown `activeState` or one outside
 * `supportedStates`; `limitKw` missing or not positive on `power-reduction`,
 * or set on another function; `zoneIndex`, `supportedStates` or `activeState`
 * on `power-reduction`; `active` on another function.
 *
 * Warnings: a `zoneIndex` naming no declared heating circuit / buffer tank /
 * DHW zone, two relays with the same function on the same zone,
 * `supportedStates` without `Normal` or with duplicates, a `dhw-heating-rod`
 * relay while the installation does not list a heating rod in
 * `additionalDevices`, two `power-reduction` relays with the same `limitKw`,
 * `activeWhenOpen` on another function than `power-reduction`, `active` on a
 * `power-reduction` relay linked to a dry contact.
 *
 * @param relays - The declared SG Ready relays.
 * @param metadata - The heatpump metadata, for zones and additional devices.
 * @param errors - Receives blocking problems.
 * @param warnings - Receives advisory problems.
 */
function checkSgReadyRelays(
    relays: EnyoHeatpumpApplianceSgReadyRelay[],
    metadata: Pick<EnyoHeatpumpApplianceMetadata, 'heatingCircuits' | 'bufferTanks' | 'domesticHotWater' | 'additionalDevices'>,
    errors: string[],
    warnings: string[],
): void {
    const indexes = relays.map(relay => relay.index);
    const duplicates = indexes.filter((index, i) => indexes.indexOf(index) !== i);
    if (duplicates.length > 0) {
        errors.push(`sgReadyRelays contains duplicate index ${[...new Set(duplicates)].join(', ')}`);
    }

    const targets = new Set<string>();
    for (const relay of relays) {
        const prefix = `sgReadyRelays[index=${relay.index}]`;
        if (!SG_READY_FUNCTIONS.has(relay.function)) {
            errors.push(`${prefix}: function "${relay.function}" is not a valid value`);
            continue;
        }

        if (relay.function === EnyoHeatpumpSgReadyFunctionEnum.PowerReduction) {
            checkPowerReductionRelay(relay, prefix, targets, errors, warnings);
            continue;
        }
        if (relay.limitKw !== undefined) {
            errors.push(`${prefix}: limitKw only applies to power-reduction`);
        }
        if (relay.activeWhenOpen !== undefined) {
            warnings.push(`${prefix}: activeWhenOpen only applies to power-reduction`);
        }
        if (relay.active !== undefined) {
            errors.push(`${prefix}: active only applies to power-reduction — report activeState instead`);
        }

        const zoneField = relay.function === EnyoHeatpumpSgReadyFunctionEnum.Heating ? 'heatingCircuits'
            : relay.function === EnyoHeatpumpSgReadyFunctionEnum.BufferTank ? 'bufferTanks'
            : 'domesticHotWater';
        const zones = metadata[zoneField];
        const zoneIndex = relay.zoneIndex ?? zones?.[0]?.index ?? 0;
        if (relay.zoneIndex !== undefined && zones?.length && !zones.some(zone => zone.index === relay.zoneIndex)) {
            warnings.push(`${prefix}: zoneIndex ${relay.zoneIndex} is not an index of ${zoneField}`);
        }
        const target = `${relay.function}@${zoneIndex}`;
        if (targets.has(target)) {
            warnings.push(`${prefix}: another relay already has function ${relay.function} on zone ${zoneIndex}`);
        }
        targets.add(target);

        if (relay.function === EnyoHeatpumpSgReadyFunctionEnum.DhwHeatingRod
            && !(metadata.additionalDevices ?? []).includes(EnyoHeatpumpApplianceAdditionalDeviceEnum.HeatingRod)) {
            warnings.push(`${prefix}: function dhw-heating-rod is declared but additionalDevices does not list a HeatingRod`);
        }

        const supported = relay.supportedStates;
        if (supported !== undefined) {
            if (supported.length === 0) {
                errors.push(`${prefix}: supportedStates must not be empty — omit it when all four states are wired`);
            }
            for (const state of supported) {
                if (!SG_READY_STATES.has(state)) errors.push(`${prefix}: supportedStates contains unknown state "${state}"`);
            }
            if (new Set(supported).size !== supported.length) {
                warnings.push(`${prefix}: supportedStates contains duplicate states`);
            }
            if (supported.length > 0 && !supported.includes(EnyoHeatpumpSgReadyStateEnum.Normal)) {
                warnings.push(`${prefix}: supportedStates does not include normal — the relay could never release the heatpump`);
            }
        }
        if (relay.activeState !== undefined) {
            if (!SG_READY_STATES.has(relay.activeState)) {
                errors.push(`${prefix}: activeState "${relay.activeState}" is not a valid value`);
            } else if (supported !== undefined && !supported.includes(relay.activeState)) {
                errors.push(`${prefix}: activeState ${relay.activeState} is not one of supportedStates`);
            }
        }
    }
}

/**
 * Checks one SG Ready relay with the function `power-reduction` (the §14a
 * EnWG dimming input), which has a power limit instead of zones and states.
 *
 * Errors: `limitKw` missing, not finite or not greater than 0; `zoneIndex`,
 * `supportedStates` or `activeState` set (the relay reports `active`).
 * Warnings: another `power-reduction` relay with the same `limitKw`; `active`
 * on a relay linked to a dry contact, whose state is read from the dry contact.
 *
 * @param relay - The relay, already known to have the `power-reduction` function.
 * @param prefix - Location prefix for the messages, e.g. `sgReadyRelays[index=3]`.
 * @param targets - Function/target keys seen so far; receives this relay's key.
 * @param errors - Receives blocking problems.
 * @param warnings - Receives advisory problems.
 */
function checkPowerReductionRelay(
    relay: EnyoHeatpumpApplianceSgReadyRelay,
    prefix: string,
    targets: Set<string>,
    errors: string[],
    warnings: string[],
): void {
    if (!isFiniteNumber(relay.limitKw) || relay.limitKw <= 0) {
        errors.push(`${prefix}: power-reduction needs limitKw, a power in kW greater than 0`);
    }
    if (relay.zoneIndex !== undefined) {
        errors.push(`${prefix}: zoneIndex is not allowed on power-reduction`);
    }
    if (relay.supportedStates !== undefined) {
        errors.push(`${prefix}: supportedStates is not allowed on power-reduction`);
    }
    if (relay.activeState !== undefined) {
        errors.push(`${prefix}: activeState is not allowed on power-reduction — report active instead`);
    }
    if (relay.active !== undefined && relay.applianceId !== undefined) {
        warnings.push(`${prefix}: active is ignored on a relay linked to a dry contact — its state is read from the dry contact`);
    }
    const target = `${relay.function}@${relay.limitKw}`;
    if (targets.has(target)) {
        warnings.push(`${prefix}: another power-reduction relay already has limitKw ${relay.limitKw}`);
    }
    targets.add(target);
}

/**
 * Parses an `HH:mm` time of day into minutes since midnight.
 *
 * @param value - The time of day.
 * @param allowEndOfDay - Whether `'24:00'` (end of day) is accepted.
 * @returns Minutes since midnight, or `undefined` when malformed.
 */
function parseTimeOfDay(value: unknown, allowEndOfDay: boolean): number | undefined {
    if (typeof value !== 'string') return undefined;
    if (allowEndOfDay && value === '24:00') return MINUTES_PER_DAY;
    const match = TIME_OF_DAY.exec(value);
    if (!match) return undefined;
    return Number(match[1]) * 60 + Number(match[2]);
}

/** Whether `value` is a finite number. */
function isFiniteNumber(value: unknown): value is number {
    return typeof value === 'number' && Number.isFinite(value);
}

/**
 * Validates one list of curve points (heating or cooling) and appends the
 * problems to `errors` / `warnings`.
 */
function checkCurvePoints(
    points: EnyoHeatpumpApplianceHeatingCurvePoint[] | undefined,
    field: string,
    errors: string[],
): void {
    if (!Array.isArray(points) || points.length < 2) {
        errors.push(`${field} must contain at least 2 points`);
        return;
    }
    points.forEach((point, i) => {
        if (!isFiniteNumber(point?.outdoorTemperatureC) || !isFiniteNumber(point?.flowTemperatureC)) {
            errors.push(`${field}[${i}] must have finite outdoorTemperatureC and flowTemperatureC`);
        }
    });
    for (let i = 1; i < points.length; i++) {
        const prev = points[i - 1]?.outdoorTemperatureC;
        const curr = points[i]?.outdoorTemperatureC;
        if (isFiniteNumber(prev) && isFiniteNumber(curr) && curr <= prev) {
            errors.push(
                `${field} must be sorted by strictly increasing outdoorTemperatureC ` +
                `(${field}[${i}] = ${curr} °C follows ${prev} °C)`,
            );
        }
    }
}

/**
 * Validates a heating curve.
 *
 * Errors: fewer than two points, non-finite values, points not sorted by
 * strictly increasing outdoor temperature (same rules for `coolingPoints`),
 * `minFlowTemperatureC` above `maxFlowTemperatureC`.
 *
 * Warnings: a heating curve whose flow temperature rises with the outdoor
 * temperature (almost certainly swapped axes), points outside the declared
 * min / max flow temperature.
 *
 * @param curve - The heating curve to validate.
 * @returns The validation result.
 */
export function validateHeatpumpHeatingCurve(
    curve: EnyoHeatpumpApplianceHeatingCurve,
): HeatpumpMetadataValidationResult {
    const errors: string[] = [];
    const warnings: string[] = [];

    checkCurvePoints(curve.points, 'points', errors);
    if (curve.coolingPoints !== undefined) {
        checkCurvePoints(curve.coolingPoints, 'coolingPoints', errors);
    }

    const {minFlowTemperatureC: min, maxFlowTemperatureC: max} = curve;
    if (min !== undefined && !isFiniteNumber(min)) errors.push('minFlowTemperatureC must be a finite number');
    if (max !== undefined && !isFiniteNumber(max)) errors.push('maxFlowTemperatureC must be a finite number');
    if (isFiniteNumber(min) && isFiniteNumber(max) && min > max) {
        errors.push(`minFlowTemperatureC (${min} °C) must not exceed maxFlowTemperatureC (${max} °C)`);
    }

    if (errors.length === 0) {
        const points = curve.points;
        for (let i = 1; i < points.length; i++) {
            if (points[i].flowTemperatureC > points[i - 1].flowTemperatureC) {
                warnings.push(
                    'points: flow temperature rises with outdoor temperature — a heating curve ' +
                    'should fall as it gets warmer outside',
                );
                break;
            }
        }
        const outside = points.filter(p =>
            (isFiniteNumber(min) && p.flowTemperatureC < min) ||
            (isFiniteNumber(max) && p.flowTemperatureC > max));
        if (outside.length > 0) {
            warnings.push(
                `points: ${outside.length} point(s) lie outside minFlowTemperatureC / maxFlowTemperatureC — ` +
                'report the clamped flow temperatures the heatpump actually targets',
            );
        }
    }

    return {ok: errors.length === 0, errors, warnings};
}

/**
 * Validates a heating curve and throws when it is malformed.
 *
 * @param curve - The heating curve to validate.
 * @returns The warnings of a successful validation.
 * @throws {HeatpumpMetadataValidationError} when there are blocking errors.
 */
export function assertValidHeatpumpHeatingCurve(curve: EnyoHeatpumpApplianceHeatingCurve): string[] {
    const result = validateHeatpumpHeatingCurve(curve);
    if (!result.ok) throw new HeatpumpMetadataValidationError('heating curve', result.errors);
    return result.warnings;
}

/**
 * Checks the {@link EnyoHeatpumpTimeProgram.writeLimits} a zone reports:
 * `maxPeriodsPerDay` and `granularityMinutes` positive whole numbers (the
 * grid at most a day), `levels` a non-empty list of known levels,
 * `levelTemperaturesWritable` a boolean.
 *
 * @param limits - The reported write limits.
 * @returns One message per problem; empty when the limits are well-formed.
 */
function timeProgramWriteLimitsErrors(limits: EnyoHeatpumpTimeProgramWriteLimits): string[] {
    if (typeof limits !== 'object' || limits === null) return ['writeLimits must be an object'];
    const errors: string[] = [];
    const positiveInteger = (value: unknown) => Number.isInteger(value) && (value as number) > 0;
    if (limits.maxPeriodsPerDay !== undefined && !positiveInteger(limits.maxPeriodsPerDay)) {
        errors.push('writeLimits.maxPeriodsPerDay must be a positive integer');
    }
    if (limits.granularityMinutes !== undefined
        && (!positiveInteger(limits.granularityMinutes) || limits.granularityMinutes > MINUTES_PER_DAY)) {
        errors.push('writeLimits.granularityMinutes must be a positive integer of at most 1440');
    }
    if (limits.levels !== undefined) {
        if (!Array.isArray(limits.levels) || limits.levels.length === 0) {
            errors.push('writeLimits.levels must be a non-empty list');
        } else {
            const unknown = limits.levels.filter((level) => !LEVELS.has(level));
            if (unknown.length > 0) errors.push(`writeLimits.levels contains unknown level ${unknown.join(', ')}`);
        }
    }
    if (limits.levelTemperaturesWritable !== undefined && typeof limits.levelTemperaturesWritable !== 'boolean') {
        errors.push('writeLimits.levelTemperaturesWritable must be a boolean');
    }
    return errors;
}

/**
 * Validates a time program.
 *
 * Errors: an unknown `defaultLevel` or period `level`, an empty or out-of-range
 * `daysOfWeek` (`0` = Sunday … `6` = Saturday), a start / end time that is not
 * `HH:mm` (end may be `'24:00'`), a period whose start equals its end,
 * non-finite setpoints.
 *
 * Errors also for malformed `writeLimits`: `maxPeriodsPerDay` or
 * `granularityMinutes` not a positive whole number (the grid at most a day),
 * `levels` empty or with an unknown level, `levelTemperaturesWritable` not a
 * boolean.
 *
 * Warnings: duplicate days within one period, periods overlapping each other
 * (consumers then let the later entry win), a level used by a period that has
 * neither an explicit `targetTemperatureC` nor an entry in
 * `levelTemperaturesC` (except `Off`).
 *
 * @param program - The time program to validate.
 * @returns The validation result.
 */
export function validateHeatpumpTimeProgram(program: EnyoHeatpumpTimeProgram): HeatpumpMetadataValidationResult {
    const errors: string[] = [];
    const warnings: string[] = [];

    if (!LEVELS.has(program.defaultLevel)) {
        errors.push(`defaultLevel '${String(program.defaultLevel)}' is not a known level`);
    }
    if (!Array.isArray(program.periods)) {
        errors.push('periods must be an array');
        return {ok: false, errors, warnings};
    }
    for (const [level, temperature] of Object.entries(program.levelTemperaturesC ?? {})) {
        if (!LEVELS.has(level)) errors.push(`levelTemperaturesC: '${level}' is not a known level`);
        if (!isFiniteNumber(temperature)) errors.push(`levelTemperaturesC.${level} must be a finite number`);
    }
    if (program.writeLimits !== undefined) errors.push(...timeProgramWriteLimitsErrors(program.writeLimits));

    /** Week-relative minute intervals per period, for the overlap check. */
    const intervals: { index: number; from: number; to: number }[] = [];
    const levelsWithoutSetpoint = new Set<string>();

    program.periods.forEach((period, i) => {
        const field = `periods[${i}]`;
        if (!LEVELS.has(period.level)) {
            errors.push(`${field}.level '${String(period.level)}' is not a known level`);
        }
        if (period.targetTemperatureC !== undefined && !isFiniteNumber(period.targetTemperatureC)) {
            errors.push(`${field}.targetTemperatureC must be a finite number`);
        }

        const days = period.daysOfWeek;
        if (!Array.isArray(days) || days.length === 0) {
            errors.push(`${field}.daysOfWeek must contain at least one day`);
        } else {
            const invalid = days.filter(d => !Number.isInteger(d) || d < 0 || d > 6);
            if (invalid.length > 0) {
                errors.push(`${field}.daysOfWeek must only contain 0 (Sunday) … 6 (Saturday), got ${invalid.join(', ')}`);
            }
            if (new Set(days).size !== days.length) {
                warnings.push(`${field}.daysOfWeek contains duplicate days`);
            }
        }

        const start = parseTimeOfDay(period.startTimeOfDay, false);
        const end = parseTimeOfDay(period.endTimeOfDay, true);
        if (start === undefined) errors.push(`${field}.startTimeOfDay '${String(period.startTimeOfDay)}' is not HH:mm`);
        if (end === undefined) errors.push(`${field}.endTimeOfDay '${String(period.endTimeOfDay)}' is not HH:mm or '24:00'`);
        if (start !== undefined && end !== undefined && start === end % MINUTES_PER_DAY) {
            errors.push(`${field} starts and ends at the same time`);
        }

        if (
            period.targetTemperatureC === undefined &&
            period.level !== EnyoHeatpumpTimeProgramLevelEnum.Off &&
            program.levelTemperaturesC?.[period.level] === undefined
        ) {
            levelsWithoutSetpoint.add(period.level);
        }

        if (start !== undefined && end !== undefined && start !== end % MINUTES_PER_DAY && Array.isArray(days)) {
            const duration = (end - start + MINUTES_PER_DAY) % MINUTES_PER_DAY || MINUTES_PER_DAY;
            for (const day of new Set(days)) {
                if (!Number.isInteger(day) || day < 0 || day > 6) continue;
                const from = day * MINUTES_PER_DAY + start;
                intervals.push({index: i, from, to: from + duration});
            }
        }
    });

    for (const level of levelsWithoutSetpoint) {
        warnings.push(
            `level '${level}' is used without a targetTemperatureC on the period ` +
            'or an entry in levelTemperaturesC — its setpoint is unknown',
        );
    }

    const overlapping = new Set<string>();
    for (let a = 0; a < intervals.length; a++) {
        for (let b = a + 1; b < intervals.length; b++) {
            const x = intervals[a];
            const y = intervals[b];
            if (x.index === y.index) continue;
            // Compare in the week and shifted by one week, so a Saturday period
            // wrapping into Sunday is caught against Sunday's periods.
            const overlaps = [-MINUTES_PER_WEEK, 0, MINUTES_PER_WEEK]
                .some(shift => x.from < y.to + shift && y.from + shift < x.to);
            if (overlaps) {
                overlapping.add(`periods[${Math.min(x.index, y.index)}] and periods[${Math.max(x.index, y.index)}]`);
            }
        }
    }
    for (const pair of overlapping) {
        warnings.push(`${pair} overlap — the later entry wins`);
    }

    return {ok: errors.length === 0, errors, warnings};
}

/**
 * Validates a time program and throws when it is malformed.
 *
 * @param program - The time program to validate.
 * @returns The warnings of a successful validation.
 * @throws {HeatpumpMetadataValidationError} when there are blocking errors.
 */
export function assertValidHeatpumpTimeProgram(program: EnyoHeatpumpTimeProgram): string[] {
    const result = validateHeatpumpTimeProgram(program);
    if (!result.ok) throw new HeatpumpMetadataValidationError('time program', result.errors);
    return result.warnings;
}

/**
 * Validates the defaults an integration registers per control area —
 * `controlModeDefaults` of a heat pump
 * ({@link EnyoHeatpumpApplianceMetadata.controlModeDefaults}) or a heating rod
 * (`EnyoHeatingRodApplianceMetadata.controlModeDefaults`).
 *
 * Errors:
 *  - an area that is not an `EnyoHeatpumpControlAreaEnum` member, or not one
 *    of `areas` (a heating rod passes only `LegionellaProgram`);
 *  - a mode of `Auto` — handing control to the energy manager is the
 *    customer's choice, so `Auto` can never be a default;
 *  - any other value that is not `Off` or `Recommend`.
 *
 * Whether the device offers the area or mode is not checked:
 * `resolveHeatpumpControlModes` / `resolveHeatingRodControlModes` fall back
 * for that, as they do for the customer's stored modes.
 *
 * @param defaults - The integration's defaults; `undefined` is valid.
 * @param areas - The areas a default may name; all areas when omitted.
 * @returns The validation result.
 *
 * @example
 * ```ts
 * const result = validateControlModeDefaults(
 *     {[EnyoHeatpumpControlAreaEnum.LegionellaProgram]: EnyoHeatpumpControlModeEnum.Off},
 *     [EnyoHeatpumpControlAreaEnum.LegionellaProgram],
 * );
 * // result.ok === true
 * ```
 */
export function validateControlModeDefaults(
    defaults: Partial<Record<string, string>> | undefined,
    areas: readonly EnyoHeatpumpControlAreaEnum[] = Object.values(EnyoHeatpumpControlAreaEnum),
): HeatpumpMetadataValidationResult {
    const errors: string[] = [];
    for (const [area, mode] of Object.entries(defaults ?? {})) {
        if (!CONTROL_AREAS.has(area)) {
            errors.push(`controlModeDefaults: "${area}" is not a valid control area`);
        } else if (!areas.includes(area as EnyoHeatpumpControlAreaEnum)) {
            errors.push(`controlModeDefaults: "${area}" is not an area of this appliance`);
        } else if (mode === EnyoHeatpumpControlModeEnum.Auto) {
            errors.push(`controlModeDefaults.${area}: "auto" cannot be a default — only the customer can choose it`);
        } else if (mode !== undefined && mode !== EnyoHeatpumpControlModeEnum.Off && mode !== EnyoHeatpumpControlModeEnum.Recommend) {
            errors.push(`controlModeDefaults.${area}: "${mode}" is not a valid default — use "off" or "recommend"`);
        }
    }
    return {ok: errors.length === 0, errors, warnings: []};
}

/**
 * Validates the advanced parts of a heatpump's metadata in one go: every
 * heating circuit's heating curve, time program and room-temperature wiring,
 * and every DHW zone's time program. Problems are prefixed with their path
 * (e.g. `heatingCircuits[index=1].heatingCurve: …`).
 *
 * Additional rules:
 *  - Error: duplicate `index` values among heating circuits or DHW zones.
 *  - Warning: `roomTemperatureSource` is `External` but no
 *    `roomTemperatureSensor` is linked, or a sensor is linked while the source
 *    is not `External`.
 *  - Warning: a circuit links an external sensor but the heatpump does not
 *    declare `RoomTemperatureInput` — the readings cannot be forwarded.
 *  - Warning: `ControlV3` or `FlexibilityAnnouncementV3` is declared without
 *    any of `DomesticHotWaterOverheating`, `BufferTankOverheating` or
 *    `RoomOverheating` — no action could ever be taken.
 *  - Error: a circuit's `heatingCutoffOutdoorTemperatureC` is not finite.
 *    Warning: it lies outside 5…30 °C, or more than 3 K away from
 *    `building.heatingLimitC` — the device's setting and the learned building
 *    disagree, so pre-heating may be planned where the heatpump does nothing.
 *  - Error: a circuit's `heatingControlReference` is not an
 *    `EnyoHeatpumpHeatingControlReferenceEnum` member.
 *  - Error: a circuit's or DHW zone's `supportedProgramModes` or
 *    `programModeTemperaturesC` name a mode other than comfort and eco, a
 *    temperature is not finite, or `activeProgramMode` is not an
 *    `EnyoHeatpumpProgramModeEnum` member. Warning: eco is above comfort.
 *  - Warning: `ProgramSwitch` is declared but no zone lists
 *    `supportedProgramModes`, or a zone lists them without `ProgramSwitch`.
 *  - Heating curve offset: errors from {@link checkHeatingCurveOffset}.
 *    Warning: `HeatingCurveOffset` is declared but no circuit has a
 *    `heatingCurveOffsetRangeK` — no offset other than `0` could be accepted.
 *  - Error: `VacationLowered` is declared without a `vacationLoweredRangeC`,
 *    a `vacationLoweredRangeC` is set without `VacationLowered`, or the range
 *    is not finite or has `minC` above `maxC`.
 *  - Legionella program of a DHW zone: errors and warnings from
 *    {@link validateLegionellaProgramMetadata}. Warning: `LegionellaSchedule`
 *    is declared but no zone reports `legionella`.
 *  - Warning: `TimeProgramSchedule` is declared but no heating circuit or DHW
 *    zone reports a `timeProgram`.
 *  - SG Ready relays: errors and warnings from {@link checkSgReadyRelays}.
 *  - Error: `controlModes` names an area that is not an
 *    `EnyoHeatpumpControlAreaEnum` member, or a mode that is not an
 *    `EnyoHeatpumpControlModeEnum` member. Whether the heat pump offers the
 *    mode is not checked — `resolveHeatpumpControlModes` falls back for that.
 *  - `controlModeDefaults`: errors from {@link validateControlModeDefaults}
 *    (an unknown area, `Auto`, or a value other than `Off` / `Recommend`).
 *
 * @param metadata - The heatpump metadata to validate.
 * @returns The validation result.
 */
export function validateHeatpumpAdvancedMetadata(
    metadata: Pick<EnyoHeatpumpApplianceMetadata, 'availableFeatures' | 'heatingCircuits' | 'domesticHotWater' | 'building'>
        & Partial<Pick<EnyoHeatpumpApplianceMetadata, 'sgReadyRelays' | 'bufferTanks' | 'additionalDevices' | 'vacationLoweredRangeC' | 'controlModes' | 'controlModeDefaults'>>,
): HeatpumpMetadataValidationResult {
    const errors: string[] = [];
    const warnings: string[] = [];
    const merge = (prefix: string, result: HeatpumpMetadataValidationResult) => {
        errors.push(...result.errors.map(e => `${prefix}: ${e}`));
        warnings.push(...result.warnings.map(w => `${prefix}: ${w}`));
    };
    const checkUniqueIndexes = (field: string, indexes: number[]) => {
        const duplicates = indexes.filter((index, i) => indexes.indexOf(index) !== i);
        if (duplicates.length > 0) {
            errors.push(`${field} contains duplicate index ${[...new Set(duplicates)].join(', ')}`);
        }
    };

    const circuits = metadata.heatingCircuits ?? [];
    const dhwZones = metadata.domesticHotWater ?? [];
    checkUniqueIndexes('heatingCircuits', circuits.map(c => c.index));
    checkUniqueIndexes('domesticHotWater', dhwZones.map(z => z.index));

    const acceptsRoomTemperature = (metadata.availableFeatures ?? []).includes(
        EnyoHeatpumpApplianceAvailableFeaturesEnum.RoomTemperatureInput,
    );

    const features = metadata.availableFeatures ?? [];
    const hasOverheating = [
        EnyoHeatpumpApplianceAvailableFeaturesEnum.DomesticHotWaterOverheating,
        EnyoHeatpumpApplianceAvailableFeaturesEnum.BufferTankOverheating,
        EnyoHeatpumpApplianceAvailableFeaturesEnum.RoomOverheating,
    ].some((f) => features.includes(f));
    for (const v3 of [
        EnyoHeatpumpApplianceAvailableFeaturesEnum.ControlV3,
        EnyoHeatpumpApplianceAvailableFeaturesEnum.FlexibilityAnnouncementV3,
    ]) {
        if (features.includes(v3) && !hasOverheating) {
            warnings.push(`${v3} is declared without any overheating feature — no action could ever be taken`);
        }
    }

    const switchableZones = [
        ...circuits.map((c) => ({zone: c, prefix: `heatingCircuits[index=${c.index}]`})),
        ...dhwZones.map((z) => ({zone: z, prefix: `domesticHotWater[index=${z.index}]`})),
    ];
    const declaresProgramSwitch = features.includes(EnyoHeatpumpApplianceAvailableFeaturesEnum.ProgramSwitch);
    for (const {zone, prefix} of switchableZones) {
        checkProgramModes(zone, prefix, errors, warnings);
        if (!declaresProgramSwitch && (zone.supportedProgramModes ?? []).length > 0) {
            warnings.push(`${prefix}: supportedProgramModes are listed but the heatpump does not declare ProgramSwitch`);
        }
    }
    if (declaresProgramSwitch && !switchableZones.some(({zone}) => (zone.supportedProgramModes ?? []).length > 0)) {
        warnings.push('ProgramSwitch is declared but no zone lists supportedProgramModes — no switch could ever be accepted');
    }

    if (features.includes(EnyoHeatpumpApplianceAvailableFeaturesEnum.HeatingCurveOffset)
        && !circuits.some((c) => c.heatingCurveOffsetRangeK)) {
        warnings.push('HeatingCurveOffset is declared but no heating circuit has a heatingCurveOffsetRangeK — only offset 0 could be accepted');
    }

    const declaresVacationLowered = features.includes(EnyoHeatpumpApplianceAvailableFeaturesEnum.VacationLowered);
    const vacationRange = metadata.vacationLoweredRangeC;
    if (declaresVacationLowered && !vacationRange) {
        errors.push('VacationLowered is declared but vacationLoweredRangeC is missing');
    }
    if (vacationRange) {
        if (!declaresVacationLowered) {
            errors.push('vacationLoweredRangeC is set but the heatpump does not declare VacationLowered');
        }
        if (!isFiniteNumber(vacationRange.minC) || !isFiniteNumber(vacationRange.maxC)) {
            errors.push('vacationLoweredRangeC.minC and maxC must be finite numbers');
        } else if (vacationRange.minC > vacationRange.maxC) {
            errors.push(`vacationLoweredRangeC ${vacationRange.minC}…${vacationRange.maxC} °C has minC above maxC`);
        }
    }

    for (const circuit of circuits) {
        const prefix = `heatingCircuits[index=${circuit.index}]`;
        if (circuit.heatingCurve) merge(`${prefix}.heatingCurve`, validateHeatpumpHeatingCurve(circuit.heatingCurve));
        checkHeatingCurveOffset(circuit, prefix, errors, warnings);
        if (circuit.initialHeatingCurve) {
            merge(`${prefix}.initialHeatingCurve`, validateHeatpumpHeatingCurve(circuit.initialHeatingCurve));
        }
        if (circuit.timeProgram) merge(`${prefix}.timeProgram`, validateHeatpumpTimeProgram(circuit.timeProgram));

        const isExternal = circuit.roomTemperatureSource === EnyoHeatpumpRoomTemperatureSourceEnum.External;
        if (isExternal && !circuit.roomTemperatureSensor) {
            warnings.push(`${prefix}: roomTemperatureSource is External but no roomTemperatureSensor is linked`);
        }
        if (circuit.roomTemperatureSensor && !isExternal) {
            warnings.push(`${prefix}: roomTemperatureSensor is linked but roomTemperatureSource is not External`);
        }
        const cutoff = circuit.heatingCutoffOutdoorTemperatureC;
        if (cutoff !== undefined) {
            if (!isFiniteNumber(cutoff)) {
                errors.push(`${prefix}: heatingCutoffOutdoorTemperatureC must be a finite number`);
            } else {
                if (cutoff < 5 || cutoff > 30) {
                    warnings.push(`${prefix}: heatingCutoffOutdoorTemperatureC ${cutoff} °C is outside the plausible 5…30 °C`);
                }
                const learned = metadata.building?.heatingLimitC;
                if (learned !== undefined && Math.abs(cutoff - learned) > 3) {
                    warnings.push(
                        `${prefix}: heatingCutoffOutdoorTemperatureC ${cutoff} °C differs from the learned ` +
                        `building.heatingLimitC ${learned} °C by more than 3 K — pre-heating may be planned ` +
                        'where the heatpump does nothing',
                    );
                }
            }
        }
        if (circuit.heatingControlReference !== undefined
            && !Object.values(EnyoHeatpumpHeatingControlReferenceEnum).includes(circuit.heatingControlReference)) {
            errors.push(`${prefix}: heatingControlReference "${circuit.heatingControlReference}" is not a valid value`);
        }
        if (circuit.roomTemperatureSensor && !acceptsRoomTemperature) {
            warnings.push(
                `${prefix}: an external room sensor is linked but the heatpump does not declare ` +
                'RoomTemperatureInput — its readings cannot be forwarded',
            );
        }
    }
    const declaresLegionellaSchedule = (metadata.availableFeatures ?? []).includes(
        EnyoHeatpumpApplianceAvailableFeaturesEnum.LegionellaSchedule,
    );
    for (const zone of dhwZones) {
        if (zone.timeProgram) {
            merge(`domesticHotWater[index=${zone.index}].timeProgram`, validateHeatpumpTimeProgram(zone.timeProgram));
        }
        if (zone.legionella) {
            merge(
                `domesticHotWater[index=${zone.index}].legionella`,
                validateLegionellaProgramMetadata(zone.legionella, declaresLegionellaSchedule),
            );
        }
    }
    if (declaresLegionellaSchedule && !dhwZones.some((zone) => zone.legionella !== undefined)) {
        warnings.push('LegionellaSchedule is declared but no domesticHotWater zone reports legionella');
    }
    if (features.includes(EnyoHeatpumpApplianceAvailableFeaturesEnum.TimeProgramSchedule)
        && ![...circuits, ...dhwZones].some((zone) => zone.timeProgram !== undefined)) {
        warnings.push('TimeProgramSchedule is declared but no zone reports timeProgram — no program could ever be written');
    }
    checkSgReadyRelays(metadata.sgReadyRelays ?? [], metadata, errors, warnings);

    for (const [area, mode] of Object.entries(metadata.controlModes ?? {})) {
        if (!CONTROL_AREAS.has(area)) {
            errors.push(`controlModes: "${area}" is not a valid control area`);
        } else if (mode !== undefined && !CONTROL_MODES.has(mode)) {
            errors.push(`controlModes.${area}: "${mode}" is not a valid control mode`);
        }
    }
    errors.push(...validateControlModeDefaults(metadata.controlModeDefaults).errors);

    return {ok: errors.length === 0, errors, warnings};
}
