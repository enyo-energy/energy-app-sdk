import {describe, expect, it} from 'vitest';
import {FORECAST_ACCURACY_LEADS, ForecastDayScorer, ForecastDayScorerOptions} from '../forecast-day-scorer.js';
import {
    EnyoForecastAccuracyTypeEnum,
    EnyoForecastLeadEnum,
    EnyoForecastScoreUnitEnum,
} from '../../../types/enyo-forecast-accuracy.js';

const SLOT_MS = 15 * 60 * 1000;
const HOUR_MS = 60 * 60 * 1000;

/** Instant of an ISO string with offset, e.g. `at('2026-12-01T12:00:00+01:00')`. */
const at = (iso: string): number => Date.parse(iso);

const {DayAhead, TwelveHours, SixHours, OneHour, FifteenMinutes} = EnyoForecastLeadEnum;

const pvOptions: ForecastDayScorerOptions = {
    forecastType: EnyoForecastAccuracyTypeEnum.PvProduction,
    unit: EnyoForecastScoreUnitEnum.Wh,
    timeZone: 'Europe/Berlin',
    scorerVersion: 'test-1',
};

/** Slots of constant value from `fromMs` (inclusive) to `untilMs` (exclusive). */
function slots(fromMs: number, untilMs: number, value: number | ((startMs: number) => number)) {
    const result: {startMs: number; value: number}[] = [];
    for (let startMs = fromMs; startMs < untilMs; startMs += SLOT_MS) {
        result.push({startMs, value: typeof value === 'number' ? value : value(startMs)});
    }
    return result;
}

describe('ForecastDayScorer', () => {
    describe('lanes', () => {
        const slot = at('2026-12-01T12:00:00+01:00');

        function scoreOneSlot() {
            const scorer = new ForecastDayScorer(pvOptions);
            // issued the evening before: not on the slot's own day, so never day-ahead
            scorer.noteForecast('inv-1', [{startMs: slot, value: 50}], at('2026-11-30T23:00:00+01:00'));
            scorer.noteForecast('inv-1', [{startMs: slot, value: 100}], at('2026-12-01T00:05:00+01:00'));
            scorer.noteForecast('inv-1', [{startMs: slot, value: 200}], at('2026-12-01T05:00:00+01:00'));
            scorer.noteForecast('inv-1', [{startMs: slot, value: 300}], at('2026-12-01T06:30:00+01:00'));
            scorer.noteForecast('inv-1', [{startMs: slot, value: 400}], at('2026-12-01T11:30:00+01:00'));
            // issued only ten minutes ahead: too late for every lead
            scorer.noteForecast('inv-1', [{startMs: slot, value: 900}], at('2026-12-01T11:50:00+01:00'));
            scorer.settle('inv-1', slot, 250);
            return scorer.takeCompletedDays(at('2026-12-02T00:15:00+01:00'));
        }

        it('scores day-ahead on the first forecast of the slot\'s own local day', () => {
            const dayAhead = scoreOneSlot().find((score) => score.lead === DayAhead);
            expect(dayAhead?.forecastSum).toBe(100 * 0.25);
        });

        it('scores 12h, 6h, 1h and 15min on the forecast in force when the slot was that far ahead', () => {
            const scores = scoreOneSlot();
            expect(scores.find((score) => score.lead === TwelveHours)?.forecastSum).toBe(50 * 0.25);
            expect(scores.find((score) => score.lead === SixHours)?.forecastSum).toBe(200 * 0.25);
            expect(scores.find((score) => score.lead === OneHour)?.forecastSum).toBe(300 * 0.25);
            expect(scores.find((score) => score.lead === FifteenMinutes)?.forecastSum).toBe(400 * 0.25);
        });

        it('counts a forecast issued exactly the lead time ahead, but not one a minute later', () => {
            const scorer = new ForecastDayScorer({...pvOptions, leads: [TwelveHours, FifteenMinutes]});
            scorer.noteForecast('inv-1', [{startMs: slot, value: 100}], slot - 12 * HOUR_MS);
            scorer.noteForecast('inv-1', [{startMs: slot, value: 200}], slot - 12 * HOUR_MS + 60_000);
            scorer.noteForecast('inv-1', [{startMs: slot, value: 300}], slot - SLOT_MS);
            scorer.noteForecast('inv-1', [{startMs: slot, value: 400}], slot - SLOT_MS + 60_000);
            scorer.settle('inv-1', slot, 0);
            const scores = scorer.takeCompletedDays(at('2026-12-02T00:15:00+01:00'));
            expect(scores.map((score) => [score.lead, score.forecastSum])).toEqual([
                [TwelveHours, 100 * 0.25],
                [FifteenMinutes, 300 * 0.25],
            ]);
        });

        it('returns one score per lead in canonical order with the score fields filled', () => {
            const scores = scoreOneSlot();
            expect(scores.map((score) => score.lead)).toEqual([DayAhead, TwelveHours, SixHours, OneHour, FifteenMinutes]);
            expect(scores.map((score) => score.lead)).toEqual([...FORECAST_ACCURACY_LEADS]);
            expect(scores[0]).toEqual({
                forecastType: EnyoForecastAccuracyTypeEnum.PvProduction,
                applianceId: 'inv-1',
                day: 20261201,
                lead: DayAhead,
                unit: EnyoForecastScoreUnitEnum.Wh,
                slots: 1,
                forecastSum: 25,
                actualSum: 62.5,
                absErrorSum: 37.5,
                maxOver: {value: 150, atIso: '2026-12-01T11:00:00.000Z'},
                hourlyErrorSum: Array.from({length: 24}, (_, hour) => (hour === 12 ? 37.5 : 0)),
                hourlyCount: Array.from({length: 24}, (_, hour) => (hour === 12 ? 1 : 0)),
                scorerVersion: 'test-1',
            });
            expect(scores[3]?.maxUnder).toEqual({value: -50, atIso: '2026-12-01T11:00:00.000Z'});
            expect(scores[3]?.maxOver).toBeUndefined();
            expect(scores[4]?.maxUnder).toEqual({value: -150, atIso: '2026-12-01T11:00:00.000Z'});
            expect(scores[1]?.maxOver).toEqual({value: 200, atIso: '2026-12-01T11:00:00.000Z'});
        });

        it('keeps the first day-ahead parking even when forecasts arrive out of order', () => {
            const scorer = new ForecastDayScorer({...pvOptions, leads: [DayAhead]});
            scorer.noteForecast(undefined, [{startMs: slot, value: 200}], at('2026-12-01T05:00:00+01:00'));
            scorer.noteForecast(undefined, [{startMs: slot, value: 100}], at('2026-12-01T00:05:00+01:00'));
            scorer.settle(undefined, slot, 100);
            const [score] = scorer.takeCompletedDays(at('2026-12-03T00:00:00+01:00'));
            expect(score?.forecastSum).toBe(25);
            expect(score).not.toHaveProperty('applianceId');
        });

        it('only scores the configured leads', () => {
            const scorer = new ForecastDayScorer({...pvOptions, leads: [OneHour]});
            scorer.noteForecast('inv-1', [{startMs: slot, value: 100}], at('2026-12-01T00:05:00+01:00'));
            scorer.settle('inv-1', slot, 100);
            expect(scorer.takeCompletedDays(at('2026-12-03T00:00:00+01:00')).map((score) => score.lead)).toEqual([OneHour]);
        });

        it('ignores slots that already started when the forecast was issued', () => {
            const scorer = new ForecastDayScorer(pvOptions);
            scorer.noteForecast('inv-1', [{startMs: slot, value: 100}], slot + 60_000);
            scorer.settle('inv-1', slot, 100);
            expect(scorer.takeCompletedDays(at('2026-12-03T00:00:00+01:00'))).toEqual([]);
        });
    });

    it('drops a non-informative slot from every lane and scores each slot once', () => {
        const scorer = new ForecastDayScorer(pvOptions);
        const midnight = at('2026-12-01T00:00:00+01:00');
        const noon = at('2026-12-01T12:00:00+01:00');
        scorer.noteForecast('inv-1', slots(noon, noon + 2 * SLOT_MS, 1000), midnight);

        scorer.settle('inv-1', noon, 0, false);
        scorer.settle('inv-1', noon, 0); // already dropped — must not come back
        scorer.settle('inv-1', noon + SLOT_MS, 800);
        scorer.settle('inv-1', noon + SLOT_MS, 0); // settled twice — the second one is ignored

        const scores = scorer.takeCompletedDays(at('2026-12-02T01:00:00+01:00'));
        expect(scores).toHaveLength(FORECAST_ACCURACY_LEADS.length);
        for (const score of scores) {
            expect(score.slots).toBe(1);
            expect(score.actualSum).toBe(200);
            expect(score.forecastSum).toBe(250);
        }
    });

    it('keeps the largest signed deviation in each direction, earlier slot on a tie', () => {
        const scorer = new ForecastDayScorer({...pvOptions, leads: [DayAhead]});
        const base = at('2026-12-01T10:00:00+01:00');
        scorer.noteForecast('inv-1', slots(base, base + 5 * SLOT_MS, 1000), at('2026-12-01T00:00:00+01:00'));
        const actuals = [1300, 1500, 400, 1500, 900];
        // settle out of order so the result cannot depend on it
        for (const index of [4, 3, 2, 1, 0]) scorer.settle('inv-1', base + index * SLOT_MS, actuals[index]!);

        const [score] = scorer.takeCompletedDays(at('2026-12-02T01:00:00+01:00'));
        expect(score?.maxOver).toEqual({value: 500, atIso: new Date(base + SLOT_MS).toISOString()});
        expect(score?.maxUnder).toEqual({value: -600, atIso: new Date(base + 2 * SLOT_MS).toISOString()});
        expect(score?.absErrorSum).toBeCloseTo((300 + 500 + 600 + 500 + 100) * 0.25);
    });

    it('omits the extremes when no slot deviated in that direction', () => {
        const scorer = new ForecastDayScorer({...pvOptions, leads: [DayAhead]});
        const noon = at('2026-12-01T12:00:00+01:00');
        scorer.noteForecast('inv-1', [{startMs: noon, value: 1000}], at('2026-12-01T00:00:00+01:00'));
        scorer.settle('inv-1', noon, 1000);
        const [score] = scorer.takeCompletedDays(at('2026-12-02T01:00:00+01:00'));
        expect(score).not.toHaveProperty('maxOver');
        expect(score).not.toHaveProperty('maxUnder');
    });

    it('sums signed deviations into 24 local hour buckets', () => {
        const scorer = new ForecastDayScorer({...pvOptions, leads: [DayAhead]});
        const midnight = at('2026-12-01T00:00:00+01:00');
        scorer.noteForecast(undefined, slots(midnight, midnight + 24 * HOUR_MS, 1000), midnight);
        for (let startMs = midnight; startMs < midnight + 24 * HOUR_MS; startMs += SLOT_MS) {
            const hour = Math.floor((startMs - midnight) / HOUR_MS);
            scorer.settle(undefined, startMs, hour < 12 ? 1400 : 600);
        }
        const [score] = scorer.takeCompletedDays(at('2026-12-02T01:00:00+01:00'));
        expect(score?.slots).toBe(96);
        expect(score?.hourlyCount).toEqual(new Array(24).fill(4));
        // 4 slots × ±400 W × 0.25 h = ±400 Wh per hour
        expect(score?.hourlyErrorSum).toEqual([...new Array(12).fill(400), ...new Array(12).fill(-400)]);
        expect(score?.forecastSum).toBe(24_000);
        expect(score?.actualSum).toBe(24_000);
        expect(score?.absErrorSum).toBe(9_600);
    });

    it('converts W to Wh by the slot length', () => {
        const scorer = new ForecastDayScorer({...pvOptions, slotMinutes: 60, leads: [DayAhead]});
        const noon = at('2026-12-01T12:00:00+01:00');
        scorer.noteForecast('inv-1', [{startMs: noon, value: 2000}], at('2026-12-01T00:00:00+01:00'));
        scorer.settle('inv-1', noon, 1500);
        const [score] = scorer.takeCompletedDays(at('2026-12-02T02:00:00+01:00'));
        expect(score).toMatchObject({forecastSum: 2000, actualSum: 1500, absErrorSum: 500, maxUnder: {value: -500}});
        expect(score?.hourlyErrorSum[12]).toBe(-500);
    });

    it('adds up percent per slot for unit percent', () => {
        const scorer = new ForecastDayScorer({
            forecastType: EnyoForecastAccuracyTypeEnum.BatterySoc,
            unit: EnyoForecastScoreUnitEnum.Percent,
            timeZone: 'Europe/Berlin',
            scorerVersion: 'soc-1',
            leads: [OneHour],
        });
        const base = at('2026-12-01T18:00:00+01:00');
        scorer.noteForecast('bat-1', slots(base, base + 2 * SLOT_MS, 60), at('2026-12-01T16:00:00+01:00'));
        scorer.settle('bat-1', base, 55);
        scorer.settle('bat-1', base + SLOT_MS, 72);
        const [score] = scorer.takeCompletedDays(at('2026-12-02T01:00:00+01:00'));
        expect(score).toMatchObject({
            forecastType: EnyoForecastAccuracyTypeEnum.BatterySoc, unit: EnyoForecastScoreUnitEnum.Percent, slots: 2, forecastSum: 120, actualSum: 127, absErrorSum: 17,
            maxOver: {value: 12}, maxUnder: {value: -5}, scorerVersion: 'soc-1',
        });
        expect(score?.hourlyErrorSum[18]).toBe(7);
    });

    describe('daylight saving time', () => {
        function scoreWholeDay(midnightIso: string, nextMidnightIso: string) {
            const scorer = new ForecastDayScorer({...pvOptions, leads: [DayAhead]});
            const from = at(midnightIso);
            const until = at(nextMidnightIso);
            scorer.noteForecast(undefined, slots(from, until, 1000), from);
            for (let startMs = from; startMs < until; startMs += SLOT_MS) scorer.settle(undefined, startMs, 1200);
            return scorer.takeCompletedDays(until + HOUR_MS);
        }

        it('scores the 25-hour autumn day as one day with hour 2 counted twice', () => {
            const scores = scoreWholeDay('2026-10-25T00:00:00+02:00', '2026-10-26T00:00:00+01:00');
            expect(scores).toHaveLength(1);
            expect(scores[0]?.day).toBe(20261025);
            expect(scores[0]?.slots).toBe(100);
            expect(scores[0]?.hourlyCount[2]).toBe(8);
            expect(scores[0]?.hourlyCount[3]).toBe(4);
            expect(scores[0]?.forecastSum).toBe(25_000);
        });

        it('scores the 23-hour spring day as one day without hour 2', () => {
            const scores = scoreWholeDay('2026-03-29T00:00:00+01:00', '2026-03-30T00:00:00+02:00');
            expect(scores).toHaveLength(1);
            expect(scores[0]?.day).toBe(20260329);
            expect(scores[0]?.slots).toBe(92);
            expect(scores[0]?.hourlyCount[2]).toBe(0);
            expect(scores[0]?.hourlyCount[3]).toBe(4);
        });
    });

    describe('takeCompletedDays', () => {
        const noon = at('2026-12-01T12:00:00+01:00');

        function scorerWithOneSlot() {
            const scorer = new ForecastDayScorer({...pvOptions, leads: [DayAhead]});
            scorer.noteForecast('inv-1', [{startMs: noon, value: 100}], at('2026-12-01T00:00:00+01:00'));
            scorer.settle('inv-1', noon, 100);
            return scorer;
        }

        it('returns a day only once it is over in the site time zone (plus one slot)', () => {
            const scorer = scorerWithOneSlot();
            expect(scorer.takeCompletedDays(at('2026-12-01T23:59:00+01:00'))).toEqual([]);
            expect(scorer.takeCompletedDays(at('2026-12-02T00:10:00+01:00'))).toEqual([]);
            expect(scorer.takeCompletedDays(at('2026-12-02T00:15:00+01:00'))).toHaveLength(1);
        });

        it('returns each day once', () => {
            const scorer = scorerWithOneSlot();
            expect(scorer.takeCompletedDays(at('2026-12-02T01:00:00+01:00'))).toHaveLength(1);
            expect(scorer.takeCompletedDays(at('2026-12-02T02:00:00+01:00'))).toEqual([]);
        });

        it('drops measurements for a day that was already returned', () => {
            const scorer = new ForecastDayScorer({...pvOptions, leads: [DayAhead]});
            scorer.noteForecast('inv-1', slots(noon, noon + 2 * SLOT_MS, 100), at('2026-12-01T00:00:00+01:00'));
            scorer.settle('inv-1', noon, 100);
            expect(scorer.takeCompletedDays(at('2026-12-02T01:00:00+01:00'))).toHaveLength(1);
            scorer.settle('inv-1', noon + SLOT_MS, 100);
            expect(scorer.takeCompletedDays(at('2026-12-03T01:00:00+01:00'))).toEqual([]);
        });

        it('keeps the current day and sorts series house-wide first', () => {
            const scorer = new ForecastDayScorer({...pvOptions, leads: [DayAhead]});
            const nextNoon = noon + 24 * HOUR_MS;
            for (const series of ['b', undefined, 'a']) {
                scorer.noteForecast(series, [{startMs: noon, value: 1}], at('2026-12-01T00:00:00+01:00'));
                scorer.settle(series, noon, 1);
                scorer.noteForecast(series, [{startMs: nextNoon, value: 1}], at('2026-12-02T00:00:00+01:00'));
                scorer.settle(series, nextNoon, 1);
            }
            const scores = scorer.takeCompletedDays(at('2026-12-02T18:00:00+01:00'));
            expect(scores.map((score) => [score.day, score.applianceId])).toEqual([
                [20261201, undefined], [20261201, 'a'], [20261201, 'b'],
            ]);
            expect(scorer.takeCompletedDays(at('2026-12-03T01:00:00+01:00'))).toHaveLength(3);
        });

        it('forgets parked forecasts of slots long past', () => {
            const scorer = new ForecastDayScorer(pvOptions);
            scorer.noteForecast('inv-1', slots(noon, noon + 4 * SLOT_MS, 100), at('2026-12-01T00:00:00+01:00'));
            scorer.takeCompletedDays(at('2026-12-02T01:00:00+01:00'));
            expect(scorer.toJSON()).toMatchObject({parked: [], days: []});
        });
    });

    describe('toJSON / fromJSON', () => {
        const midnight = at('2026-12-01T00:00:00+01:00');
        const options: ForecastDayScorerOptions = {...pvOptions, forecastType: EnyoForecastAccuracyTypeEnum.HomeConsumption};

        function feed(scorer: ForecastDayScorer, fromSlot: number, untilSlot: number) {
            for (let index = fromSlot; index < untilSlot; index++) {
                const startMs = midnight + index * SLOT_MS;
                scorer.settle(index % 2 === 0 ? 'hp-1' : undefined, startMs, 400 + index * 10, index % 7 !== 0);
            }
        }

        function noteAll(scorer: ForecastDayScorer) {
            for (const series of ['hp-1', undefined]) {
                scorer.noteForecast(series, slots(midnight, midnight + 24 * HOUR_MS, (startMs) => 500 + (startMs - midnight) / SLOT_MS), midnight);
                scorer.noteForecast(series, slots(midnight + 8 * HOUR_MS, midnight + 24 * HOUR_MS, 450), midnight + HOUR_MS);
            }
        }

        it('restores a half-scored day so it ends with the same scores', () => {
            const reference = new ForecastDayScorer(options);
            noteAll(reference);
            feed(reference, 0, 96);

            const first = new ForecastDayScorer(options);
            noteAll(first);
            feed(first, 0, 40);
            const restored = ForecastDayScorer.fromJSON(options, JSON.parse(JSON.stringify(first.toJSON())));
            expect(restored.toJSON()).toEqual(first.toJSON());
            feed(restored, 40, 96);

            const nowMs = at('2026-12-02T01:00:00+01:00');
            const expected = reference.takeCompletedDays(nowMs);
            expect(expected.length).toBeGreaterThan(0);
            expect(restored.takeCompletedDays(nowMs)).toEqual(expected);
        });

        it('persists days as YYYYMMDD numbers', () => {
            const scorer = new ForecastDayScorer(options);
            noteAll(scorer);
            feed(scorer, 0, 10);
            scorer.takeCompletedDays(at('2026-12-01T06:00:00+01:00'));
            const persisted = JSON.parse(JSON.stringify(scorer.toJSON())) as {completedBefore: unknown; days: {day: unknown}[]};
            expect(persisted.completedBefore).toBe(20261201);
            expect(persisted.days.length).toBeGreaterThan(0);
            for (const entry of persisted.days) expect(entry.day).toBe(20261201);
        });

        it('remembers which days were already returned', () => {
            const scorer = new ForecastDayScorer(options);
            scorer.takeCompletedDays(at('2026-12-02T01:00:00+01:00'));
            const restored = ForecastDayScorer.fromJSON(options, JSON.parse(JSON.stringify(scorer.toJSON())));
            restored.noteForecast('hp-1', [{startMs: midnight + 48 * SLOT_MS, value: 1}], midnight);
            restored.settle('hp-1', midnight + 48 * SLOT_MS, 1);
            expect(restored.takeCompletedDays(at('2026-12-03T01:00:00+01:00'))).toEqual([]);
        });

        it('starts empty for missing, corrupt or foreign state', () => {
            const scorer = new ForecastDayScorer(options);
            noteAll(scorer);
            feed(scorer, 0, 10);
            const persisted = scorer.toJSON();
            const empty = new ForecastDayScorer(options).toJSON();

            expect(ForecastDayScorer.fromJSON(options, undefined).toJSON()).toEqual(empty);
            expect(ForecastDayScorer.fromJSON(options, 'garbage').toJSON()).toEqual(empty);
            expect(ForecastDayScorer.fromJSON(options, {version: 99}).toJSON()).toEqual(empty);
            // the earlier, unreleased format keyed days by 'YYYY-MM-DD' strings: treated as incompatible
            const previousFormat = JSON.parse(JSON.stringify(persisted)) as {version: number; days: Record<string, unknown>[]};
            previousFormat.version = 1;
            previousFormat.days = previousFormat.days.map(({day, ...rest}) => ({...rest, dayLocal: '2026-12-01'}));
            expect(ForecastDayScorer.fromJSON(options, previousFormat).toJSON()).toEqual(empty);
            expect(ForecastDayScorer.fromJSON({...options, timeZone: 'Europe/London'}, persisted).toJSON())
                .toEqual(new ForecastDayScorer({...options, timeZone: 'Europe/London'}).toJSON());
            expect(ForecastDayScorer.fromJSON({...options, slotMinutes: 60}, persisted).toJSON())
                .toEqual(new ForecastDayScorer({...options, slotMinutes: 60}).toJSON());
        });
    });

    it('rejects an unknown time zone, slot length or lead', () => {
        expect(() => new ForecastDayScorer({...pvOptions, timeZone: 'Mars/Olympus'})).toThrow(RangeError);
        expect(() => new ForecastDayScorer({...pvOptions, slotMinutes: 0})).toThrow(RangeError);
        expect(() => new ForecastDayScorer({...pvOptions, leads: ['2h' as never]})).toThrow(RangeError);
    });
});
