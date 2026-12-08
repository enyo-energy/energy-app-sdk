import {
    EnyoForecastAccuracyTypeEnum,
    EnyoForecastLeadEnum,
    EnyoForecastScoreUnitEnum,
} from '../../types/enyo-forecast-accuracy.js';
import type {EnyoForecastDayScore, EnyoForecastExtreme} from '../../types/enyo-forecast-accuracy.js';
import {getZonedDateParts} from '../pricing/price-schedule-resolver.js';

/** All lead times a {@link ForecastDayScorer} can score, in their canonical order. */
export const FORECAST_ACCURACY_LEADS: readonly EnyoForecastLeadEnum[] = [
    EnyoForecastLeadEnum.DayAhead,
    EnyoForecastLeadEnum.TwelveHours,
    EnyoForecastLeadEnum.SixHours,
    EnyoForecastLeadEnum.OneHour,
    EnyoForecastLeadEnum.FifteenMinutes,
];

/**
 * Options of a {@link ForecastDayScorer}. Pass the same options again to
 * {@link ForecastDayScorer.fromJSON} when restoring a persisted scorer.
 */
export interface ForecastDayScorerOptions {
    /** Which forecast the scorer scores; copied into every {@link EnyoForecastDayScore}. */
    forecastType: EnyoForecastAccuracyTypeEnum;
    /**
     * Unit of the scores.
     *
     * - {@link EnyoForecastScoreUnitEnum.Wh}: slot values are mean power in W; sums are energy
     *   in Wh (W × slot hours), the extremes stay in W.
     * - {@link EnyoForecastScoreUnitEnum.Percent}: slot values are percent (e.g. a state of
     *   charge); sums add up the percent values per slot, the extremes are percentage points.
     */
    unit: EnyoForecastScoreUnitEnum;
    /** IANA time zone of the site, e.g. `'Europe/Berlin'`. Defines the scores' `day` and the 24 hour buckets. */
    timeZone: string;
    /** Version of the app's scoring logic; copied into every score. */
    scorerVersion: string;
    /** Length of one forecast / measurement slot in minutes. Defaults to `15`. */
    slotMinutes?: number;
    /** The lead times to score. Defaults to all of them, see {@link FORECAST_ACCURACY_LEADS}. */
    leads?: EnyoForecastLeadEnum[];
}

/** One slot of a forecast as handed to {@link ForecastDayScorer.noteForecast}. */
export interface ForecastDayScorerSlot {
    /** Start of the slot, ms since epoch. */
    startMs: number;
    /** Forecast value of the slot: mean power in W for unit `Wh`, percent for unit `percent`. */
    value: number;
}

/** The forecast one lane holds for one slot, and when that forecast was issued. */
interface ParkedForecast {
    value: number;
    issuedAtMs: number;
}

/** The forecasts parked for one slot, per lead time. */
type ParkedSlot = Partial<Record<EnyoForecastLeadEnum, ParkedForecast>>;

/** The extreme of one direction while a day is still being scored. */
interface RunningExtreme {
    value: number;
    atMs: number;
}

/** One lane's running score for one series and local day. */
interface LaneAccumulator {
    slots: number;
    forecastSum: number;
    actualSum: number;
    absErrorSum: number;
    maxOver?: RunningExtreme;
    maxUnder?: RunningExtreme;
    hourlyErrorSum: number[];
    hourlyCount: number[];
}

/** Series key as used internally: the applianceId, or `undefined` for a house-wide series. */
type SeriesKey = string | undefined;

/** A local calendar day as a number `YYYYMMDD`, e.g. `20261204`; numeric order is calendar order. */
type DayNumber = number;

/** Shape written by {@link ForecastDayScorer.toJSON}. */
interface PersistedForecastDayScorer {
    version: number;
    forecastType: string;
    unit: string;
    timeZone: string;
    slotMinutes: number;
    completedBefore?: DayNumber;
    parked: {series: string | null; slots: {startMs: number; lanes: ParkedSlot}[]}[];
    days: {day: DayNumber; series: string | null; lead: string; score: LaneAccumulator}[];
}

/**
 * Version of the persisted format. Version 1 (unreleased) keyed days by `'YYYY-MM-DD'` strings;
 * it is treated as incompatible, so such state restores to an empty scorer.
 */
const PERSISTED_VERSION = 2;
const MINUTE_MS = 60 * 1000;
const HOUR_MS = 60 * MINUTE_MS;
/** How far ahead of the slot start a forecast must have been issued to count for a lead (day-ahead has its own rule). */
const LEAD_MS: Record<EnyoForecastLeadEnum, number> = {
    [EnyoForecastLeadEnum.DayAhead]: 0,
    [EnyoForecastLeadEnum.TwelveHours]: 12 * HOUR_MS,
    [EnyoForecastLeadEnum.SixHours]: 6 * HOUR_MS,
    [EnyoForecastLeadEnum.OneHour]: HOUR_MS,
    [EnyoForecastLeadEnum.FifteenMinutes]: 15 * MINUTE_MS,
};
/** Slots further ahead of the issue time than this are ignored; bounds memory against unbounded forecasts. */
const MAX_HORIZON_MS = 8 * 24 * HOUR_MS;
/** A day-ahead slot lies on the issue's local day, so never more than 25 h (a DST day) ahead. */
const MAX_DAY_AHEAD_MS = 25 * HOUR_MS;
/** A parked forecast that never got a measurement (a missed reading, a restart) is dropped after this. */
const PARKED_RETENTION_MS = 48 * HOUR_MS;
/** Days still collecting slots that are kept at most, should the app never take them. Oldest are dropped. */
const MAX_PENDING_DAYS = 45;

/** Whether `value` is a finite number (narrows `unknown` when reading persisted state). */
function isFiniteNumber(value: unknown): value is number {
    return typeof value === 'number' && Number.isFinite(value);
}

/** Whether `value` is a plausible day number `YYYYMMDD` (narrows `unknown` when reading persisted state). */
function isDayNumber(value: unknown): value is DayNumber {
    if (typeof value !== 'number' || !Number.isInteger(value) || value < 10000101 || value > 99991231) return false;
    const month = Math.floor(value / 100) % 100;
    const day = value % 100;
    return month >= 1 && month <= 12 && day >= 1 && day <= 31;
}

/** Ascending numeric order, for `Array.prototype.sort`. */
const ascending = (a: number, b: number): number => a - b;

/**
 * Scores an energy app's forecasts against what was measured, per local day, lead time and
 * series, and turns the result into {@link EnyoForecastDayScore}s for
 * `energyApp.useForecastAccuracy().publishDayScores()`.
 *
 * How it works:
 *
 * 1. Every time the app computes a forecast it calls {@link noteForecast}. The scorer *parks* the
 *    value each lead time scores for each slot:
 *    - `day-ahead`: the first forecast the slot got on its own local day (normally the one in
 *      force at midnight). First parking wins, later forecasts do not replace it.
 *    - `12h` / `6h` / `1h` / `15min`: the forecast in force when the slot was that far ahead,
 *      i.e. the newest forecast issued at least that long before the slot started.
 * 2. Once a slot has been measured the app calls {@link settle}. The parked forecasts of that slot
 *    are compared with the measurement and folded into the slot's local day. A slot the app judges
 *    not meaningful (`informative = false`, e.g. a curtailed PV slot) is dropped from every lane,
 *    so all lanes are scored on the same slots.
 * 3. Now and then (e.g. hourly) the app calls {@link takeCompletedDays} and publishes the result.
 *    Each completed local day is returned once and then forgotten.
 *
 * The scorer is deterministic, keeps its memory bounded and can be persisted with
 * {@link toJSON} / {@link fromJSON} so a restart does not lose a half-scored day.
 *
 * @example
 * ```typescript
 * const options: ForecastDayScorerOptions = {
 *     forecastType: EnyoForecastAccuracyTypeEnum.PvProduction,
 *     unit: EnyoForecastScoreUnitEnum.Wh,
 *     timeZone: 'Europe/Berlin',
 *     scorerVersion: '1',
 * };
 * const scorer = ForecastDayScorer.fromJSON(options, await energyApp.useStorage().load('pv-scorer'));
 *
 * // whenever a new forecast was computed (values in W per 15-min slot)
 * scorer.noteForecast(inverterId, forecast.map((s) => ({startMs: s.tsMs, value: s.powerW})), Date.now());
 *
 * // whenever a slot was measured
 * scorer.settle(inverterId, slotStartMs, measuredMeanW, !curtailed);
 *
 * // e.g. hourly
 * const scores = scorer.takeCompletedDays(Date.now());
 * if (scores.length > 0) energyApp.useForecastAccuracy().publishDayScores(scores);
 * await energyApp.useStorage().save('pv-scorer', scorer.toJSON());
 * ```
 */
export class ForecastDayScorer {
    private readonly forecastType: EnyoForecastAccuracyTypeEnum;
    private readonly unit: EnyoForecastScoreUnitEnum;
    private readonly timeZone: string;
    private readonly scorerVersion: string;
    private readonly slotMinutes: number;
    private readonly slotMs: number;
    private readonly leads: EnyoForecastLeadEnum[];

    /** Per series: slot start → the forecasts parked for that slot, per lead. */
    private readonly parked = new Map<SeriesKey, Map<number, ParkedSlot>>();
    /** Per local day: per series: per lead → the running score. */
    private readonly days = new Map<DayNumber, Map<SeriesKey, Map<EnyoForecastLeadEnum, LaneAccumulator>>>();
    /** Days before this local day (`YYYYMMDD`) were already handed out; later measurements for them are dropped. */
    private completedBefore: DayNumber | undefined;

    /**
     * Creates an empty scorer.
     *
     * @param options - What is scored, in which unit and time zone. See {@link ForecastDayScorerOptions}.
     * @throws {RangeError} If `timeZone` is not a valid IANA identifier, `slotMinutes` is not a
     *   positive number of minutes or `leads` contains an unknown lead.
     */
    constructor(options: ForecastDayScorerOptions) {
        const slotMinutes = options.slotMinutes ?? 15;
        if (!Number.isFinite(slotMinutes) || slotMinutes <= 0 || slotMinutes > 24 * 60) {
            throw new RangeError(`ForecastDayScorer: slotMinutes must be between 0 and 1440, got ${slotMinutes}`);
        }
        const leads = options.leads ?? [...FORECAST_ACCURACY_LEADS];
        for (const lead of leads) {
            if (!FORECAST_ACCURACY_LEADS.includes(lead)) {
                throw new RangeError(`ForecastDayScorer: unknown lead '${String(lead)}'`);
            }
        }
        // Throws a RangeError for an unknown time zone right away instead of on first use.
        getZonedDateParts(new Date(0), options.timeZone);

        this.forecastType = options.forecastType;
        this.unit = options.unit;
        this.timeZone = options.timeZone;
        this.scorerVersion = options.scorerVersion;
        this.slotMinutes = slotMinutes;
        this.slotMs = slotMinutes * 60 * 1000;
        this.leads = FORECAST_ACCURACY_LEADS.filter((lead) => leads.includes(lead));
    }

    /**
     * Takes in a freshly computed forecast and parks, per lead time, the value that lead time
     * scores for each slot (see the class description). Call it every time the forecast is
     * recomputed, with the time it was computed. Slots that already started at `issuedAtMs`, and
     * values that are not finite numbers, are ignored. Slot starts are aligned down to the slot grid.
     *
     * @param seriesKey - The appliance the forecast belongs to, or `undefined` for a house-wide forecast.
     * @param slots - The forecast slots; values in W (unit `Wh`) or percent (unit `percent`).
     * @param issuedAtMs - When the forecast was computed, ms since epoch.
     */
    noteForecast(seriesKey: string | undefined, slots: ReadonlyArray<ForecastDayScorerSlot>, issuedAtMs: number): void {
        if (!Number.isFinite(issuedAtMs)) return;
        const issueDay = this.dayOf(issuedAtMs);
        for (const slot of slots) {
            if (!Number.isFinite(slot.startMs) || !Number.isFinite(slot.value)) continue;
            const startMs = this.align(slot.startMs);
            const aheadMs = startMs - issuedAtMs;
            if (aheadMs < 0 || aheadMs > MAX_HORIZON_MS) continue;
            for (const lead of this.leads) {
                if (lead === EnyoForecastLeadEnum.DayAhead) {
                    if (aheadMs <= MAX_DAY_AHEAD_MS && this.dayOf(startMs) === issueDay) {
                        this.park(seriesKey, startMs, lead, slot.value, issuedAtMs, 'first');
                    }
                } else if (aheadMs >= LEAD_MS[lead]) {
                    this.park(seriesKey, startMs, lead, slot.value, issuedAtMs, 'latest');
                }
            }
        }
        this.pruneParked(issuedAtMs - PARKED_RETENTION_MS);
    }

    /**
     * Scores a measured slot in every lane a forecast was parked for it, then forgets the parked
     * forecasts. A slot is scored at most once: settling it again does nothing.
     *
     * @param seriesKey - The series the measurement belongs to, as passed to {@link noteForecast}.
     * @param slotStartMs - Start of the measured slot, ms since epoch (aligned down to the slot grid).
     * @param actual - The measured value: mean power in W over the slot (unit `Wh`) or percent (unit `percent`).
     * @param informative - `false` when the slot cannot judge the forecast (e.g. curtailed or clipped
     *   PV, a sensor outage); the slot is then dropped from every lane. Defaults to `true`.
     */
    settle(seriesKey: string | undefined, slotStartMs: number, actual: number, informative = true): void {
        if (!Number.isFinite(slotStartMs)) return;
        const startMs = this.align(slotStartMs);
        const bySlot = this.parked.get(seriesKey);
        const parked = bySlot?.get(startMs);
        if (bySlot === undefined || parked === undefined) return;
        bySlot.delete(startMs);
        if (bySlot.size === 0) this.parked.delete(seriesKey);
        if (!informative || !Number.isFinite(actual)) return;

        const parts = getZonedDateParts(new Date(startMs), this.timeZone);
        const day = ForecastDayScorer.dayNumber(parts.year, parts.month, parts.day);
        if (this.completedBefore !== undefined && day < this.completedBefore) return;
        for (const lead of this.leads) {
            const forecast = parked[lead];
            if (forecast === undefined) continue;
            this.fold(this.laneFor(day, seriesKey, lead), startMs, parts.hour, forecast.value, actual);
        }
    }

    /**
     * Returns the scores of every local day that is over, one per series and lead time, and
     * forgets them: each day is returned once. A day counts as over one slot after local midnight,
     * so the last slot of the day can still be settled; measurements for a day that was already
     * returned are dropped. Days without any scored slot produce no score.
     *
     * The result is sorted by day, then series (house-wide first), then lead in the order of
     * {@link FORECAST_ACCURACY_LEADS} (`day-ahead`, `12h`, `6h`, `1h`, `15min`).
     *
     * @param nowMs - The current time, ms since epoch.
     * @returns The scores ready for `useForecastAccuracy().publishDayScores()`; empty when no day completed.
     */
    takeCompletedDays(nowMs: number): EnyoForecastDayScore[] {
        if (!Number.isFinite(nowMs)) return [];
        const boundary = this.dayOf(nowMs - this.slotMs);
        if (this.completedBefore === undefined || boundary > this.completedBefore) this.completedBefore = boundary;

        const scores: EnyoForecastDayScore[] = [];
        const completed = [...this.days.keys()].filter((day) => day < boundary).sort(ascending);
        for (const day of completed) {
            const bySeries = this.days.get(day)!;
            for (const seriesKey of ForecastDayScorer.sortedSeries(bySeries.keys())) {
                const byLead = bySeries.get(seriesKey)!;
                for (const lead of this.leads) {
                    const lane = byLead.get(lead);
                    if (lane !== undefined && lane.slots > 0) scores.push(this.toScore(day, seriesKey, lead, lane));
                }
            }
            this.days.delete(day);
        }

        this.pruneParked(nowMs - PARKED_RETENTION_MS, nowMs, boundary);
        return scores;
    }

    /**
     * Returns the scorer's state as a plain, JSON-serialisable object, e.g. for
     * `energyApp.useStorage().save()`. Restore it with {@link ForecastDayScorer.fromJSON}.
     *
     * @returns The persisted state: parked forecasts, days still being scored and which days were already returned.
     */
    toJSON(): unknown {
        const persisted: PersistedForecastDayScorer = {
            version: PERSISTED_VERSION,
            forecastType: this.forecastType,
            unit: this.unit,
            timeZone: this.timeZone,
            slotMinutes: this.slotMinutes,
            ...(this.completedBefore !== undefined ? {completedBefore: this.completedBefore} : {}),
            parked: [],
            days: [],
        };
        for (const seriesKey of ForecastDayScorer.sortedSeries(this.parked.keys())) {
            const bySlot = this.parked.get(seriesKey)!;
            persisted.parked.push({
                series: seriesKey ?? null,
                slots: [...bySlot.entries()]
                    .sort(([a], [b]) => a - b)
                    .map(([startMs, lanes]) => ({startMs, lanes: ForecastDayScorer.copyParked(lanes)})),
            });
        }
        for (const day of [...this.days.keys()].sort(ascending)) {
            const bySeries = this.days.get(day)!;
            for (const seriesKey of ForecastDayScorer.sortedSeries(bySeries.keys())) {
                const byLead = bySeries.get(seriesKey)!;
                for (const lead of this.leads) {
                    const lane = byLead.get(lead);
                    if (lane !== undefined) {
                        persisted.days.push({day, series: seriesKey ?? null, lead, score: ForecastDayScorer.copyLane(lane)});
                    }
                }
            }
        }
        return persisted;
    }

    /**
     * Restores a scorer persisted with {@link toJSON}. Anything that cannot be read — no state
     * yet (`undefined`/`null`), a corrupt or foreign object, state written with a different
     * forecast type, unit, time zone or slot length, or state of an older persisted format —
     * yields an empty scorer instead of an error, so a scorer can always be restored on start.
     *
     * @param options - The scorer's options; they win over what was persisted.
     * @param json - What {@link toJSON} returned, e.g. as loaded from storage.
     * @returns The restored scorer.
     * @throws {RangeError} For invalid `options`, like the constructor.
     */
    static fromJSON(options: ForecastDayScorerOptions, json: unknown): ForecastDayScorer {
        const scorer = new ForecastDayScorer(options);
        if (!ForecastDayScorer.isRecord(json)) return scorer;
        if (json.version !== PERSISTED_VERSION
            || json.forecastType !== scorer.forecastType
            || json.unit !== scorer.unit
            || json.timeZone !== scorer.timeZone
            || json.slotMinutes !== scorer.slotMinutes) {
            return scorer;
        }
        if (isDayNumber(json.completedBefore)) {
            scorer.completedBefore = json.completedBefore;
        }
        if (Array.isArray(json.parked)) {
            for (const entry of json.parked) {
                if (!ForecastDayScorer.isRecord(entry) || !Array.isArray(entry.slots)) continue;
                const seriesKey = ForecastDayScorer.readSeries(entry.series);
                if (seriesKey === null) continue;
                for (const slot of entry.slots) {
                    if (!ForecastDayScorer.isRecord(slot) || !isFiniteNumber(slot.startMs) || !ForecastDayScorer.isRecord(slot.lanes)) continue;
                    for (const lead of scorer.leads) {
                        const parked = slot.lanes[lead];
                        if (!ForecastDayScorer.isRecord(parked) || !isFiniteNumber(parked.value) || !isFiniteNumber(parked.issuedAtMs)) continue;
                        scorer.park(seriesKey, slot.startMs, lead, parked.value, parked.issuedAtMs, 'first');
                    }
                }
            }
        }
        if (Array.isArray(json.days)) {
            for (const entry of json.days) {
                if (!ForecastDayScorer.isRecord(entry) || !isDayNumber(entry.day)) continue;
                const seriesKey = ForecastDayScorer.readSeries(entry.series);
                const lead = scorer.leads.find((candidate) => candidate === entry.lead);
                const lane = ForecastDayScorer.readLane(entry.score);
                if (seriesKey === null || lead === undefined || lane === undefined) continue;
                if (scorer.completedBefore !== undefined && entry.day < scorer.completedBefore) continue;
                const bySeries = scorer.seriesFor(entry.day);
                const byLead = bySeries.get(seriesKey) ?? new Map<EnyoForecastLeadEnum, LaneAccumulator>();
                byLead.set(lead, lane);
                bySeries.set(seriesKey, byLead);
            }
        }
        return scorer;
    }

    /** Parks one lane's forecast for a slot. `'first'` keeps the earliest issue, `'latest'` the newest. */
    private park(
        seriesKey: SeriesKey,
        startMs: number,
        lead: EnyoForecastLeadEnum,
        value: number,
        issuedAtMs: number,
        keep: 'first' | 'latest',
    ): void {
        let bySlot = this.parked.get(seriesKey);
        if (bySlot === undefined) {
            bySlot = new Map();
            this.parked.set(seriesKey, bySlot);
        }
        let slot = bySlot.get(startMs);
        if (slot === undefined) {
            slot = {};
            bySlot.set(startMs, slot);
        }
        const held = slot[lead];
        const replace = held === undefined
            || (keep === 'first' ? issuedAtMs < held.issuedAtMs : issuedAtMs > held.issuedAtMs);
        if (replace) slot[lead] = {value, issuedAtMs};
    }

    /** Adds one measured slot to a lane's running score. */
    private fold(lane: LaneAccumulator, startMs: number, hour: number, forecast: number, actual: number): void {
        const factor = this.unit === EnyoForecastScoreUnitEnum.Wh ? this.slotMinutes / 60 : 1;
        const error = actual - forecast;
        lane.slots++;
        lane.forecastSum += forecast * factor;
        lane.actualSum += actual * factor;
        lane.absErrorSum += Math.abs(error) * factor;
        lane.hourlyErrorSum[hour] += error * factor;
        lane.hourlyCount[hour]++;
        if (error > 0 && ForecastDayScorer.beats(error, startMs, lane.maxOver, 1)) lane.maxOver = {value: error, atMs: startMs};
        if (error < 0 && ForecastDayScorer.beats(error, startMs, lane.maxUnder, -1)) lane.maxUnder = {value: error, atMs: startMs};
    }

    /** The running score of one day, series and lead, created on first use. */
    private laneFor(day: DayNumber, seriesKey: SeriesKey, lead: EnyoForecastLeadEnum): LaneAccumulator {
        const bySeries = this.seriesFor(day);
        let byLead = bySeries.get(seriesKey);
        if (byLead === undefined) {
            byLead = new Map();
            bySeries.set(seriesKey, byLead);
        }
        let lane = byLead.get(lead);
        if (lane === undefined) {
            lane = {
                slots: 0, forecastSum: 0, actualSum: 0, absErrorSum: 0,
                hourlyErrorSum: new Array<number>(24).fill(0), hourlyCount: new Array<number>(24).fill(0),
            };
            byLead.set(lead, lane);
        }
        return lane;
    }

    /** The series map of one day, created on first use; keeps at most {@link MAX_PENDING_DAYS} days. */
    private seriesFor(day: DayNumber): Map<SeriesKey, Map<EnyoForecastLeadEnum, LaneAccumulator>> {
        let bySeries = this.days.get(day);
        if (bySeries === undefined) {
            bySeries = new Map();
            this.days.set(day, bySeries);
            if (this.days.size > MAX_PENDING_DAYS) {
                const oldest = [...this.days.keys()].sort(ascending).slice(0, this.days.size - MAX_PENDING_DAYS);
                for (const dropped of oldest) this.days.delete(dropped);
            }
        }
        return bySeries;
    }

    /**
     * Drops parked forecasts for slots that started before `cutoffMs`, and — when `boundary` is
     * given — for past slots on days before it (those days were handed out already).
     */
    private pruneParked(cutoffMs: number, nowMs?: number, boundary?: DayNumber): void {
        for (const [seriesKey, bySlot] of this.parked) {
            for (const startMs of [...bySlot.keys()]) {
                const stale = startMs < cutoffMs
                    || (nowMs !== undefined && boundary !== undefined && startMs < nowMs && this.dayOf(startMs) < boundary);
                if (stale) bySlot.delete(startMs);
            }
            if (bySlot.size === 0) this.parked.delete(seriesKey);
        }
    }

    private toScore(day: DayNumber, seriesKey: SeriesKey, lead: EnyoForecastLeadEnum, lane: LaneAccumulator): EnyoForecastDayScore {
        return {
            forecastType: this.forecastType,
            ...(seriesKey !== undefined ? {applianceId: seriesKey} : {}),
            day,
            lead,
            unit: this.unit,
            slots: lane.slots,
            forecastSum: lane.forecastSum,
            actualSum: lane.actualSum,
            absErrorSum: lane.absErrorSum,
            ...(lane.maxOver !== undefined ? {maxOver: ForecastDayScorer.toExtreme(lane.maxOver)} : {}),
            ...(lane.maxUnder !== undefined ? {maxUnder: ForecastDayScorer.toExtreme(lane.maxUnder)} : {}),
            hourlyErrorSum: [...lane.hourlyErrorSum],
            hourlyCount: [...lane.hourlyCount],
            scorerVersion: this.scorerVersion,
        };
    }

    private align(ms: number): number {
        return Math.floor(ms / this.slotMs) * this.slotMs;
    }

    /** The site-local day of an instant as `YYYYMMDD`. */
    private dayOf(ms: number): DayNumber {
        const parts = getZonedDateParts(new Date(ms), this.timeZone);
        return ForecastDayScorer.dayNumber(parts.year, parts.month, parts.day);
    }

    /** `2026, 12, 4` → `20261204`. */
    private static dayNumber(year: number, month: number, day: number): DayNumber {
        return year * 10000 + month * 100 + day;
    }

    /** Whether `value` is a new extreme in `direction`; on a tie the earlier slot wins, so the result does not depend on settle order. */
    private static beats(value: number, atMs: number, held: RunningExtreme | undefined, direction: 1 | -1): boolean {
        if (held === undefined) return true;
        const delta = (value - held.value) * direction;
        return delta > 0 || (delta === 0 && atMs < held.atMs);
    }

    private static toExtreme(extreme: RunningExtreme): EnyoForecastExtreme {
        return {value: extreme.value, atIso: new Date(extreme.atMs).toISOString()};
    }

    /** House-wide (`undefined`) first, then appliance ids in ascending order. */
    private static sortedSeries(keys: Iterable<SeriesKey>): SeriesKey[] {
        // Array.prototype.sort always moves `undefined` to the end, so the house-wide series is put first by hand.
        const all = [...keys];
        const appliances = all.filter((key): key is string => key !== undefined).sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
        return all.includes(undefined) ? [undefined, ...appliances] : appliances;
    }

    private static copyParked(slot: ParkedSlot): ParkedSlot {
        const copy: ParkedSlot = {};
        for (const lead of FORECAST_ACCURACY_LEADS) {
            const held = slot[lead];
            if (held !== undefined) copy[lead] = {...held};
        }
        return copy;
    }

    private static copyLane(lane: LaneAccumulator): LaneAccumulator {
        return {
            slots: lane.slots,
            forecastSum: lane.forecastSum,
            actualSum: lane.actualSum,
            absErrorSum: lane.absErrorSum,
            ...(lane.maxOver !== undefined ? {maxOver: {...lane.maxOver}} : {}),
            ...(lane.maxUnder !== undefined ? {maxUnder: {...lane.maxUnder}} : {}),
            hourlyErrorSum: [...lane.hourlyErrorSum],
            hourlyCount: [...lane.hourlyCount],
        };
    }

    private static isRecord(value: unknown): value is Record<string, unknown> {
        return typeof value === 'object' && value !== null && !Array.isArray(value);
    }

    /** `null` in JSON is the house-wide series; returns `null` for anything that is not a series key. */
    private static readSeries(value: unknown): SeriesKey | null {
        if (value === null) return undefined;
        return typeof value === 'string' ? value : null;
    }

    private static readLane(value: unknown): LaneAccumulator | undefined {
        if (!ForecastDayScorer.isRecord(value)) return undefined;
        const {slots, forecastSum, actualSum, absErrorSum, hourlyErrorSum, hourlyCount} = value;
        const finite = isFiniteNumber;
        const hours = (list: unknown): list is number[] => Array.isArray(list) && list.length === 24 && list.every(finite);
        if (!finite(slots) || !finite(forecastSum) || !finite(actualSum) || !finite(absErrorSum)
            || !hours(hourlyErrorSum) || !hours(hourlyCount)) {
            return undefined;
        }
        const extreme = (raw: unknown): RunningExtreme | undefined =>
            ForecastDayScorer.isRecord(raw) && finite(raw.value) && finite(raw.atMs) ? {value: raw.value, atMs: raw.atMs} : undefined;
        const maxOver = extreme(value.maxOver);
        const maxUnder = extreme(value.maxUnder);
        return {
            slots, forecastSum, actualSum, absErrorSum,
            ...(maxOver !== undefined ? {maxOver} : {}),
            ...(maxUnder !== undefined ? {maxUnder} : {}),
            hourlyErrorSum: [...hourlyErrorSum],
            hourlyCount: [...hourlyCount],
        };
    }
}
