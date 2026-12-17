/**
 * Validation and comparison helpers for writing a heat pump zone's weekly
 * time program with {@link EnyoDataBusSetHeatpumpTimeProgramV1}.
 *
 * - {@link validateHeatpumpTimeProgramSchedule} gives the answer a command
 *   deserves — run by `HeatpumpIntegrationEnergyApp` before
 *   `handleTimeProgramSchedule`, and usable by the energy manager before it
 *   sends.
 * - {@link heatpumpTimeProgramSchedulesEqual} tells whether two programs run
 *   the same schedule — the energy manager uses it to notice that the owner
 *   changed the program on the device after it wrote one.
 * - {@link heatpumpTimeProgramsEqual} also compares the setpoints per level —
 *   e.g. to skip a write the device already holds.
 */
import {
    EnyoCommandAcknowledgeAnswerEnum,
    EnyoDataBusSetHeatpumpTimeProgramV1,
    EnyoHeatpumpControlTargetEnum,
} from '../../types/enyo-data-bus-value.js';
import {
    EnyoHeatpumpApplianceAvailableFeaturesEnum,
    EnyoHeatpumpApplianceMetadata,
    EnyoHeatpumpTimeProgram,
    EnyoHeatpumpTimeProgramPeriod,
    EnyoHeatpumpTimeProgramWriteLimits,
} from '../../types/enyo-heatpump-appliance.js';
import {validateHeatpumpTimeProgram} from './heatpump-metadata-validators.js';

/** The answer {@link validateHeatpumpTimeProgramSchedule} gives a `SetHeatpumpTimeProgramV1`. */
export interface HeatpumpTimeProgramScheduleValidationResult {
    /** `Accepted` when every rule holds. */
    answer: EnyoCommandAcknowledgeAnswerEnum;
    /** Why the program was rejected or is not supported. */
    rejectionReason?: string;
}

/** The part of a time program that {@link EnyoDataBusSetHeatpumpTimeProgramV1} writes and {@link heatpumpTimeProgramsEqual} compares. */
export type EnyoHeatpumpWritableTimeProgram = Pick<EnyoHeatpumpTimeProgram, 'defaultLevel' | 'periods' | 'levelTemperaturesC'>;

const MINUTES_PER_DAY = 24 * 60;
const TIME_OF_DAY = /^([01]\d|2[0-3]):([0-5]\d)$/;
const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

/**
 * Parses an `HH:mm` time of day into minutes since midnight; `'24:00'` is
 * the end of the day (`1440`).
 *
 * @param value - The time of day.
 * @returns Minutes since midnight, or `undefined` when malformed.
 */
function minutesOfDay(value: unknown): number | undefined {
    if (value === '24:00') return MINUTES_PER_DAY;
    if (typeof value !== 'string') return undefined;
    const match = TIME_OF_DAY.exec(value);
    return match ? Number(match[1]) * 60 + Number(match[2]) : undefined;
}

/**
 * Whether two `levelTemperaturesC` maps hold the same setpoints. An absent
 * map equals an empty one; entries whose value is `undefined` are ignored.
 *
 * @param a - The first map.
 * @param b - The second map.
 * @returns `true` when both name the same levels with the same temperatures.
 */
function levelTemperaturesEqual(
    a: EnyoHeatpumpTimeProgram['levelTemperaturesC'],
    b: EnyoHeatpumpTimeProgram['levelTemperaturesC'],
): boolean {
    const defined = (map: EnyoHeatpumpTimeProgram['levelTemperaturesC']) =>
        Object.entries(map ?? {}).filter(([, value]) => value !== undefined);
    const left = defined(a);
    const right = new Map(defined(b));
    return left.length === right.size && left.every(([level, value]) => right.get(level) === value);
}

/**
 * What the zone runs at in every minute of the week: the level (and a
 * period's own `targetTemperatureC`) per minute, Sunday 00:00 first. Periods
 * that wrap past midnight count from the day they start; a later period wins
 * over an earlier one where they overlap, as {@link EnyoHeatpumpTimeProgram}
 * says. A period with an unreadable time is kept as a marker, so it never
 * matches a readable one.
 *
 * @param program - The program.
 * @returns One key per minute of the week, plus markers for unreadable periods.
 */
function weekTimeline(program: EnyoHeatpumpWritableTimeProgram): string[] {
    const week = new Array<string>(7 * MINUTES_PER_DAY).fill(`${program.defaultLevel}|`);
    const unreadable: string[] = [];
    for (const period of program.periods ?? []) {
        const start = minutesOfDay(period.startTimeOfDay);
        const end = minutesOfDay(period.endTimeOfDay);
        const key = `${period.level}|${period.targetTemperatureC ?? ''}`;
        if (start === undefined || end === undefined) {
            unreadable.push(`?${period.startTimeOfDay}|${period.endTimeOfDay}|${key}`);
            continue;
        }
        const duration = (end - start + MINUTES_PER_DAY) % MINUTES_PER_DAY || MINUTES_PER_DAY;
        for (const day of new Set(period.daysOfWeek ?? [])) {
            const from = day * MINUTES_PER_DAY + start;
            for (let m = 0; m < duration; m++) week[(from + m) % week.length] = key;
        }
    }
    return [...week, ...unreadable.sort()];
}

/**
 * Whether two time programs run the same schedule: the zone runs at the same
 * level in every minute of the week. `levelTemperaturesC` are not compared —
 * see {@link heatpumpTimeProgramsEqual} for that.
 *
 * Only the effect counts, not how a program is written down: the order of
 * periods and of `daysOfWeek`, how days are grouped into periods, where a
 * period is split at midnight, and whether a stretch is a period or the
 * `defaultLevel` do not matter — "Comfort all day" equals a `Reduced` default
 * with a Comfort period 00:00–24:00 on every day. A period's own
 * `targetTemperatureC` does count. `active`, `updatedAtMs` and `writeLimits`
 * are ignored.
 *
 * **Telling an owner change apart** (what the energy manager does after a
 * write): compare only the schedule, with
 * {@link heatpumpTimeProgramSchedulesEqual} — a changed setpoint
 * (`levelTemperaturesC`) is not a program change.
 * - The reported schedule equals the written one → the write is in effect.
 * - It equals the owner's (or the reading is older than the write, see
 *   `updatedAtMs`) → the write has not arrived yet: wait, and send it again
 *   after a while. Never take this for an owner change.
 * - It equals neither → the owner changed the program on the device: end the
 *   change and write nothing back.
 *
 * When the change ends, the owner's schedule is written back with the zone's
 * **current** `levelTemperaturesC`, so a setpoint the owner changed meanwhile
 * stays.
 *
 * @param a - The first program.
 * @param b - The second program.
 * @returns `true` when both run the same schedule.
 *
 * @example
 * ```ts
 * const reported = appliance.heatpump.heatingCircuits[0].timeProgram;
 * if (reported && !heatpumpTimeProgramSchedulesEqual(reported, written)
 *     && !heatpumpTimeProgramSchedulesEqual(reported, owners)) {
 *     // the owner changed the program on the device — end the change, write nothing back
 * }
 * ```
 */
export function heatpumpTimeProgramSchedulesEqual(a: EnyoHeatpumpWritableTimeProgram, b: EnyoHeatpumpWritableTimeProgram): boolean {
    const left = weekTimeline(a);
    const right = weekTimeline(b);
    return left.length === right.length && left.every((key, i) => key === right[i]);
}

/**
 * Whether two time programs are the same: the same schedule
 * ({@link heatpumpTimeProgramSchedulesEqual}) and the same
 * `levelTemperaturesC` (an absent one equals an empty one).
 *
 * Use it where the setpoints matter too, e.g. to skip a write the device
 * already holds. To notice an owner change after a write, compare only the
 * schedule with {@link heatpumpTimeProgramSchedulesEqual}.
 *
 * @param a - The first program.
 * @param b - The second program.
 * @returns `true` when both run the same schedule at the same setpoints.
 *
 * @example
 * ```ts
 * if (reported && heatpumpTimeProgramsEqual(reported, wanted)) return; // already on the device
 * ```
 */
export function heatpumpTimeProgramsEqual(a: EnyoHeatpumpWritableTimeProgram, b: EnyoHeatpumpWritableTimeProgram): boolean {
    return levelTemperaturesEqual(a.levelTemperaturesC, b.levelTemperaturesC) && heatpumpTimeProgramSchedulesEqual(a, b);
}

/**
 * Checks a program against a zone's write limits.
 *
 * @param program - The program to write.
 * @param limits - The zone's {@link EnyoHeatpumpTimeProgram.writeLimits}.
 * @param reportedLevelTemperaturesC - The zone's reported `levelTemperaturesC`.
 * @returns Why the program does not fit, or `undefined` when it does.
 */
function writeLimitsViolation(
    program: EnyoHeatpumpWritableTimeProgram,
    limits: EnyoHeatpumpTimeProgramWriteLimits,
    reportedLevelTemperaturesC: EnyoHeatpumpTimeProgram['levelTemperaturesC'],
): string | undefined {
    if (limits.maxPeriodsPerDay !== undefined) {
        const perDay = new Array<number>(7).fill(0);
        for (const period of program.periods) {
            for (const day of new Set(period.daysOfWeek)) perDay[day] += 1;
        }
        const day = perDay.findIndex((count) => count > limits.maxPeriodsPerDay!);
        if (day >= 0) {
            return `${perDay[day]} periods on ${DAY_NAMES[day]}; the zone stores at most ${limits.maxPeriodsPerDay} per day.`;
        }
    }
    const granularity = limits.granularityMinutes;
    if (granularity !== undefined && granularity > 0) {
        for (const [i, period] of program.periods.entries()) {
            for (const time of [period.startTimeOfDay, period.endTimeOfDay]) {
                const minutes = minutesOfDay(time)!;
                if (minutes !== MINUTES_PER_DAY && minutes % granularity !== 0) {
                    return `periods[${i}] time ${time} is off the zone's ${granularity}-minute grid.`;
                }
            }
        }
    }
    if (limits.levels !== undefined) {
        const allowed = new Set<string>(limits.levels);
        if (!allowed.has(program.defaultLevel)) {
            return `defaultLevel ${program.defaultLevel} is not a level the zone accepts (${limits.levels.join(', ')}).`;
        }
        const i = program.periods.findIndex((period) => !allowed.has(period.level));
        if (i >= 0) {
            return `periods[${i}].level ${program.periods[i].level} is not a level the zone accepts (${limits.levels.join(', ')}).`;
        }
    }
    if (limits.levelTemperaturesWritable === false && program.levelTemperaturesC !== undefined
        && !levelTemperaturesEqual(program.levelTemperaturesC, reportedLevelTemperaturesC)) {
        return 'levelTemperaturesC cannot be written on this zone; send the reported ones unchanged or none.';
    }
    return undefined;
}

/**
 * Validates a `SetHeatpumpTimeProgramV1` against the heat pump's metadata and
 * returns the answer it deserves.
 *
 * Used by `HeatpumpIntegrationEnergyApp` before it calls
 * `handleTimeProgramSchedule`; the energy manager can use it before sending.
 *
 * Rules, in order — the first that fails decides:
 * 1. The data is well-formed (**Rejected**): `target` is `Room` or `Dhw`,
 *    `index` (when set) is a non-negative whole number, `timeProgram` is an
 *    object whose periods are objects and which passes the errors of
 *    {@link validateHeatpumpTimeProgram} (known levels, valid days and
 *    `HH:mm` times, no empty period, finite setpoints), and `restored` (when
 *    set) is a boolean.
 * 2. The heat pump does not declare
 *    {@link EnyoHeatpumpApplianceAvailableFeaturesEnum.TimeProgramSchedule}
 *    or its metadata is unknown (**NotSupported**).
 * 3. No zone of the target with that `index` (the first zone when omitted),
 *    or the zone reports no `timeProgram` (**NotSupported**).
 * 4. The program lies outside the zone's
 *    {@link EnyoHeatpumpTimeProgram.writeLimits} (**NotSupported**): more
 *    periods on one weekday than `maxPeriodsPerDay` (a period counts on the
 *    day it starts), a start or end off the `granularityMinutes` grid
 *    (`'24:00'` always fits), a `defaultLevel` or period level not in
 *    `levels`, or `levelTemperaturesC` that differ from the reported ones
 *    while `levelTemperaturesWritable` is `false`.
 *
 * Warnings of {@link validateHeatpumpTimeProgram} (overlapping periods, a
 * level without a setpoint) do not stop the program.
 *
 * @param data - The command's data.
 * @param metadata - The heat pump's metadata; `undefined` when unknown.
 * @returns The answer the command deserves.
 *
 * @example
 * ```ts
 * const result = validateHeatpumpTimeProgramSchedule(message.data, appliance.heatpump);
 * if (result.answer !== EnyoCommandAcknowledgeAnswerEnum.Accepted) console.warn(result.rejectionReason);
 * ```
 */
export function validateHeatpumpTimeProgramSchedule(
    data: EnyoDataBusSetHeatpumpTimeProgramV1['data'],
    metadata: EnyoHeatpumpApplianceMetadata | undefined,
): HeatpumpTimeProgramScheduleValidationResult {
    const rejected = (rejectionReason: string) => ({answer: EnyoCommandAcknowledgeAnswerEnum.Rejected, rejectionReason});
    const notSupported = (rejectionReason: string) => ({answer: EnyoCommandAcknowledgeAnswerEnum.NotSupported, rejectionReason});

    if (typeof data !== 'object' || data === null) return rejected('data must be an object.');
    if (data.target !== EnyoHeatpumpControlTargetEnum.Room && data.target !== EnyoHeatpumpControlTargetEnum.Dhw) {
        return rejected(`Only room and dhw zones have a time program; got "${String(data.target)}".`);
    }
    if (data.index !== undefined && (!Number.isInteger(data.index) || data.index < 0)) {
        return rejected(`index must be a non-negative integer; got ${String(data.index)}.`);
    }
    const program = data.timeProgram as EnyoHeatpumpWritableTimeProgram | undefined;
    if (typeof program !== 'object' || program === null) return rejected('timeProgram must be an object.');
    if (Array.isArray(program.periods)) {
        const i = (program.periods as unknown[]).findIndex((period) => typeof period !== 'object' || period === null);
        if (i >= 0) return rejected(`timeProgram.periods[${i}] must be an object.`);
    }
    if (program.levelTemperaturesC !== undefined
        && (typeof program.levelTemperaturesC !== 'object' || program.levelTemperaturesC === null)) {
        return rejected('timeProgram.levelTemperaturesC must be an object.');
    }
    const programErrors = validateHeatpumpTimeProgram(program).errors;
    if (programErrors.length > 0) return rejected(`timeProgram: ${programErrors.join('; ')}.`);
    if (data.restored !== undefined && typeof data.restored !== 'boolean') {
        return rejected(`restored must be a boolean; got ${String(data.restored)}.`);
    }

    if (!(metadata?.availableFeatures ?? []).includes(EnyoHeatpumpApplianceAvailableFeaturesEnum.TimeProgramSchedule)) {
        return notSupported('The heat pump cannot write time programs (no TimeProgramSchedule).');
    }
    const zones = (data.target === EnyoHeatpumpControlTargetEnum.Dhw ? metadata!.domesticHotWater : metadata!.heatingCircuits) ?? [];
    const zone = data.index === undefined ? zones[0] : zones.find((z) => z.index === data.index);
    if (!zone) return notSupported(`No ${data.target} zone with index ${data.index ?? 0}.`);
    if (!zone.timeProgram) return notSupported(`The ${data.target} zone ${zone.index} reports no timeProgram.`);

    const violation = zone.timeProgram.writeLimits
        ? writeLimitsViolation(program, zone.timeProgram.writeLimits, zone.timeProgram.levelTemperaturesC)
        : undefined;
    if (violation) return notSupported(`The ${data.target} zone ${zone.index} cannot take this program: ${violation}`);

    return {answer: EnyoCommandAcknowledgeAnswerEnum.Accepted};
}
