import {describe, expect, it} from 'vitest';
import {FORECAST_ACCURACY_LEADS, ForecastDayScorer, ForecastDayScorerOptions} from '../forecast-day-scorer.js';
import {EnyoForecastAccuracyTypeEnum, EnyoForecastLeadEnum} from '../../../types/enyo-forecast-accuracy.js';
import type {EnyoForecastDayScore} from '../../../types/enyo-forecast-accuracy.js';

const SLOT_MS = 15 * 60 * 1000;
const HOUR_MS = 60 * 60 * 1000;

/** Instant of an ISO string with offset, e.g. `at('2026-12-01T12:00:00+01:00')`. */
const at = (iso: string): number => Date.parse(iso);

const {DayAhead, TwentyFourHours, TwelveHours, SixHours, OneHour, FifteenMinutes} = EnyoForecastLeadEnum;

/** The forecast PV production of a score in kWh. */
const forecastKwh = (score: EnyoForecastDayScore | undefined) => score?.pvForecast?.forecastedPvProductionKwh;

const pvOptions: ForecastDayScorerOptions = {
    forecastType: EnyoForecastAccuracyTypeEnum.PvProduction,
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
            // issued a day and an hour before: 24h
            scorer.noteForecast('inv-1', [{startMs: slot, value: 40}], at('2026-11-30T11:00:00+01:00'));
            // issued the evening before: the forecast in force at midnight, so day-ahead (and 12h)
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

        it('scores day-ahead on the forecast in force when the slot\'s local day began', () => {
            const dayAhead = scoreOneSlot().find((score) => score.lead === DayAhead);
            expect(forecastKwh(dayAhead)).toBe(0.0125);
        });

        it('takes the newest forecast before midnight for day-ahead, even out of order', () => {
            const scorer = new ForecastDayScorer({...pvOptions, leads: [DayAhead]});
            scorer.noteForecast('inv-1', [{startMs: slot, value: 80}], at('2026-11-30T23:30:00+01:00'));
            scorer.noteForecast('inv-1', [{startMs: slot, value: 60}], at('2026-11-30T20:00:00+01:00'));
            scorer.noteForecast('inv-1', [{startMs: slot, value: 100}], at('2026-12-01T00:05:00+01:00'));
            scorer.settle('inv-1', slot, 0);
            const [score] = scorer.takeCompletedDays(at('2026-12-02T00:15:00+01:00'));
            expect(forecastKwh(score)).toBe(0.02);
        });

        it('keeps a forecast issued at 21:00 the evening before for the late slots of the next day', () => {
            const scorer = new ForecastDayScorer({...pvOptions, timeZone: 'Europe/Berlin', leads: [DayAhead]});
            const issuedA = at('2026-06-09T21:00:00+02:00');
            scorer.noteForecast('inv-1', slots(issuedA, issuedA + 48 * HOUR_MS, 1000), issuedA);
            const issuedB = at('2026-06-10T00:00:00+02:00');
            scorer.noteForecast('inv-1', slots(issuedB, issuedB + 48 * HOUR_MS, 5000), issuedB);
            for (const time of ['12:45', '21:45', '22:45', '23:45']) {
                scorer.settle('inv-1', at(`2026-06-10T${time}:00+02:00`), 1000);
            }
            const [score] = scorer.takeCompletedDays(at('2026-06-11T00:15:00+02:00'));
            expect(score.scoredSlots).toBe(4);
            expect(forecastKwh(score)).toBe(1);
        });

        it('keeps the 23:00 forecast for the late slots of the 25-hour autumn day', () => {
            const scorer = new ForecastDayScorer({...pvOptions, leads: [DayAhead]});
            const dayStart = at('2026-10-25T00:00:00+02:00');
            const dayEnd = at('2026-10-26T00:00:00+01:00');
            // hourly forecasts: 100 W before the autumn day, 500 W issued on it
            for (let issued = at('2026-10-24T12:00:00+02:00'); issued < dayEnd; issued += HOUR_MS) {
                scorer.noteForecast('inv-1', slots(issued, issued + 30 * HOUR_MS, issued < dayStart ? 100 : 500), issued);
            }
            const late = [at('2026-10-25T23:15:00+01:00'), at('2026-10-25T23:30:00+01:00'), at('2026-10-25T23:45:00+01:00')];
            for (const start of late) scorer.settle('inv-1', start, 100);
            const [score] = scorer.takeCompletedDays(at('2026-10-26T00:15:00+01:00'));
            expect(score.scoredSlots).toBe(3);
            expect(forecastKwh(score)).toBe(0.075);
        });

        it('covers the 00:00 slot in day-ahead like every other lane', () => {
            const dayStart = at('2026-12-04T00:00:00+01:00');
            const dayEnd = at('2026-12-05T00:00:00+01:00');
            const scorer = new ForecastDayScorer(pvOptions);
            // a forecast every 15 min, issued one minute into each slot, from two days before on
            for (let issued = at('2026-12-02T00:01:00+01:00'); issued < dayEnd; issued += SLOT_MS) {
                scorer.noteForecast('inv-1', slots(issued - 60_000 + SLOT_MS, issued + 30 * HOUR_MS, 100), issued);
            }
            for (let start = dayStart; start < dayEnd; start += SLOT_MS) scorer.settle('inv-1', start, 100);
            const scores = scorer.takeCompletedDays(at('2026-12-05T00:15:00+01:00'));
            expect(scores.map((score) => [score.lead, score.scoredSlots])).toEqual(
                [DayAhead, TwentyFourHours, TwelveHours, SixHours, OneHour, FifteenMinutes].map((lead) => [lead, 96]),
            );
        });

        it('scores 24h, 12h, 6h, 1h and 15min on the forecast in force when the slot was that far ahead', () => {
            const scores = scoreOneSlot();
            const byLead = (lead: EnyoForecastLeadEnum) => forecastKwh(scores.find((score) => score.lead === lead));
            expect(byLead(TwentyFourHours)).toBe(0.01);
            expect(byLead(TwelveHours)).toBe(0.0125);
            expect(byLead(SixHours)).toBe(0.05);
            expect(byLead(OneHour)).toBe(0.075);
            expect(byLead(FifteenMinutes)).toBe(0.1);
        });

        it('scores 24h rolling, while day-ahead keeps the forecast held at midnight', () => {
            const evening = at('2026-12-01T18:00:00+01:00');
            const scorer = new ForecastDayScorer({...pvOptions, leads: [DayAhead, TwentyFourHours]});
            scorer.noteForecast('inv-1', [{startMs: evening, value: 100}], at('2026-11-30T17:00:00+01:00'));
            scorer.noteForecast('inv-1', [{startMs: evening, value: 200}], at('2026-11-30T18:00:00+01:00'));
            scorer.noteForecast('inv-1', [{startMs: evening, value: 300}], at('2026-11-30T23:00:00+01:00'));
            scorer.settle('inv-1', evening, 0);
            const scores = scorer.takeCompletedDays(at('2026-12-02T00:15:00+01:00'));
            expect(scores.map((score) => [score.lead, forecastKwh(score)])).toEqual([
                [DayAhead, 0.075],
                [TwentyFourHours, 0.05],
            ]);
        });

        it('counts a forecast issued exactly the lead time ahead, but not one a minute later', () => {
            const scorer = new ForecastDayScorer({...pvOptions, leads: [TwelveHours, FifteenMinutes]});
            scorer.noteForecast('inv-1', [{startMs: slot, value: 100}], slot - 12 * HOUR_MS);
            scorer.noteForecast('inv-1', [{startMs: slot, value: 200}], slot - 12 * HOUR_MS + 60_000);
            scorer.noteForecast('inv-1', [{startMs: slot, value: 300}], slot - SLOT_MS);
            scorer.noteForecast('inv-1', [{startMs: slot, value: 400}], slot - SLOT_MS + 60_000);
            scorer.settle('inv-1', slot, 0);
            const scores = scorer.takeCompletedDays(at('2026-12-02T00:15:00+01:00'));
            expect(scores.map((score) => [score.lead, forecastKwh(score)])).toEqual([
                [TwelveHours, 0.025],
                [FifteenMinutes, 0.075],
            ]);
        });

        it('returns one score per lead in canonical order with the PV block filled in kWh and kW', () => {
            const scores = scoreOneSlot();
            expect(scores.map((score) => score.lead)).toEqual([DayAhead, TwentyFourHours, TwelveHours, SixHours, OneHour, FifteenMinutes]);
            expect(scores.map((score) => score.lead)).toEqual([...FORECAST_ACCURACY_LEADS]);
            expect(scores[0]).toEqual({
                forecastType: EnyoForecastAccuracyTypeEnum.PvProduction,
                applianceId: 'inv-1',
                day: 20261201,
                lead: DayAhead,
                scoredSlots: 1,
                hourlyScoredSlots: Array.from({length: 24}, (_, hour) => (hour === 12 ? 1 : 0)),
                pvForecast: {
                    forecastedPvProductionKwh: 0.0125,
                    actualPvProductionKwh: 0.0625,
                    absoluteErrorKwh: 0.05,
                    largestOverForecast: {deviationKw: 0.2, atIso: '2026-12-01T11:00:00.000Z'},
                    hourlyErrorKwh: Array.from({length: 24}, (_, hour) => (hour === 12 ? 0.05 : 0)),
                },
                scorerVersion: 'test-1',
            });
            const block = (lead: EnyoForecastLeadEnum) => scores.find((score) => score.lead === lead)?.pvForecast;
            expect(block(OneHour)?.largestUnderForecast).toEqual({deviationKw: -0.05, atIso: '2026-12-01T11:00:00.000Z'});
            expect(block(OneHour)?.largestOverForecast).toBeUndefined();
            expect(block(FifteenMinutes)?.largestUnderForecast).toEqual({deviationKw: -0.15, atIso: '2026-12-01T11:00:00.000Z'});
            expect(block(TwentyFourHours)?.largestOverForecast).toEqual({deviationKw: 0.21, atIso: '2026-12-01T11:00:00.000Z'});
        });

        it('without a forecast before midnight, keeps the first one of the day for day-ahead, even out of order', () => {
            const scorer = new ForecastDayScorer({...pvOptions, leads: [DayAhead]});
            scorer.noteForecast(undefined, [{startMs: slot, value: 200}], at('2026-12-01T05:00:00+01:00'));
            scorer.noteForecast(undefined, [{startMs: slot, value: 100}], at('2026-12-01T00:05:00+01:00'));
            scorer.settle(undefined, slot, 100);
            const [score] = scorer.takeCompletedDays(at('2026-12-03T00:00:00+01:00'));
            expect(forecastKwh(score)).toBe(0.025);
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
        const noon = at('2026-12-01T12:00:00+01:00');
        // issued a full day ahead, so every lane gets it
        scorer.noteForecast('inv-1', slots(noon, noon + 2 * SLOT_MS, 1000), noon - 24 * HOUR_MS);

        scorer.settle('inv-1', noon, 0, false);
        scorer.settle('inv-1', noon, 0); // already dropped — must not come back
        scorer.settle('inv-1', noon + SLOT_MS, 800);
        scorer.settle('inv-1', noon + SLOT_MS, 0); // settled twice — the second one is ignored

        const scores = scorer.takeCompletedDays(at('2026-12-02T01:00:00+01:00'));
        expect(scores).toHaveLength(FORECAST_ACCURACY_LEADS.length);
        for (const score of scores) {
            expect(score.scoredSlots).toBe(1);
            expect(score.pvForecast?.actualPvProductionKwh).toBe(0.2);
            expect(score.pvForecast?.forecastedPvProductionKwh).toBe(0.25);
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
        expect(score?.pvForecast?.largestOverForecast).toEqual({deviationKw: 0.5, atIso: new Date(base + SLOT_MS).toISOString()});
        expect(score?.pvForecast?.largestUnderForecast).toEqual({deviationKw: -0.6, atIso: new Date(base + 2 * SLOT_MS).toISOString()});
        expect(score?.pvForecast?.absoluteErrorKwh).toBe(0.5);
    });

    it('omits the extremes when no slot deviated in that direction', () => {
        const scorer = new ForecastDayScorer({...pvOptions, leads: [DayAhead]});
        const noon = at('2026-12-01T12:00:00+01:00');
        scorer.noteForecast('inv-1', [{startMs: noon, value: 1000}], at('2026-12-01T00:00:00+01:00'));
        scorer.settle('inv-1', noon, 1000);
        const [score] = scorer.takeCompletedDays(at('2026-12-02T01:00:00+01:00'));
        expect(score?.pvForecast).not.toHaveProperty('largestOverForecast');
        expect(score?.pvForecast).not.toHaveProperty('largestUnderForecast');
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
        expect(score?.scoredSlots).toBe(96);
        expect(score?.hourlyScoredSlots).toEqual(new Array(24).fill(4));
        // 4 slots × ±400 W × 0.25 h = ±0.4 kWh per hour
        expect(score?.pvForecast?.hourlyErrorKwh).toEqual([...new Array(12).fill(0.4), ...new Array(12).fill(-0.4)]);
        expect(score?.pvForecast).toMatchObject({forecastedPvProductionKwh: 24, actualPvProductionKwh: 24, absoluteErrorKwh: 9.6});
    });

    it('converts W to kWh by the slot length and deviations to kW', () => {
        const scorer = new ForecastDayScorer({...pvOptions, slotMinutes: 60, leads: [DayAhead]});
        const noon = at('2026-12-01T12:00:00+01:00');
        scorer.noteForecast('inv-1', [{startMs: noon, value: 2000}], at('2026-12-01T00:00:00+01:00'));
        scorer.settle('inv-1', noon, 1500);
        const [score] = scorer.takeCompletedDays(at('2026-12-02T02:00:00+01:00'));
        expect(score?.pvForecast).toMatchObject({
            forecastedPvProductionKwh: 2, actualPvProductionKwh: 1.5, absoluteErrorKwh: 0.5, largestUnderForecast: {deviationKw: -0.5},
        });
        expect(score?.pvForecast?.hourlyErrorKwh[12]).toBe(-0.5);
    });

    it('reports the battery SoC as means over the scored slots in percent', () => {
        const scorer = new ForecastDayScorer({
            forecastType: EnyoForecastAccuracyTypeEnum.BatterySoc,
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
            forecastType: EnyoForecastAccuracyTypeEnum.BatterySoc, scoredSlots: 2, scorerVersion: 'soc-1',
            batterySocForecast: {
                plannedSocPercent: 60, actualSocPercent: 63.5, meanAbsoluteErrorPercentPoints: 8.5,
                largestOverForecast: {deviationPercentPoints: 12}, largestUnderForecast: {deviationPercentPoints: -5},
            },
        });
        expect(score?.batterySocForecast?.hourlyErrorPercentPoints[18]).toBe(7);
        expect(score?.hourlyScoredSlots[18]).toBe(2);
    });

    it('reports the room temperature as means over the scored slots in °C, deviations in kelvin', () => {
        const scorer = new ForecastDayScorer({
            forecastType: EnyoForecastAccuracyTypeEnum.RoomTemperature,
            timeZone: 'Europe/Berlin',
            scorerVersion: 'room-1',
            leads: [OneHour],
        });
        const base = at('2026-12-01T18:00:00+01:00');
        scorer.noteForecast('hp-1', slots(base, base + 2 * SLOT_MS, 21), at('2026-12-01T16:00:00+01:00'));
        scorer.settle('hp-1', base, 20.5);
        scorer.settle('hp-1', base + SLOT_MS, 21.25);
        const [score] = scorer.takeCompletedDays(at('2026-12-02T01:00:00+01:00'));
        expect(score).toMatchObject({
            forecastType: EnyoForecastAccuracyTypeEnum.RoomTemperature, applianceId: 'hp-1', scoredSlots: 2, scorerVersion: 'room-1',
            roomTemperatureForecast: {
                forecastedRoomTemperatureC: 21, actualRoomTemperatureC: 20.875, meanAbsoluteErrorKelvin: 0.375,
                largestOverForecast: {deviationKelvin: 0.25}, largestUnderForecast: {deviationKelvin: -0.5},
            },
        });
        expect(score?.roomTemperatureForecast?.hourlyErrorKelvin[18]).toBe(-0.25);
        expect(score?.hourlyScoredSlots[18]).toBe(2);
    });

    it('fills exactly the block of the forecast type', () => {
        const blocks = ['pvForecast', 'homeConsumptionForecast', 'heatpumpConsumptionForecast', 'batterySocForecast', 'roomTemperatureForecast'] as const;
        const cases = [
            [EnyoForecastAccuracyTypeEnum.PvProduction, 'pvForecast', {forecastedPvProductionKwh: 0.25, actualPvProductionKwh: 0.2}],
            [EnyoForecastAccuracyTypeEnum.HomeConsumption, 'homeConsumptionForecast', {forecastedHomeConsumptionKwh: 0.25, actualHomeConsumptionKwh: 0.2}],
            [EnyoForecastAccuracyTypeEnum.HeatpumpConsumption, 'heatpumpConsumptionForecast', {forecastedHeatpumpConsumptionKwh: 0.25, actualHeatpumpConsumptionKwh: 0.2}],
            [EnyoForecastAccuracyTypeEnum.BatterySoc, 'batterySocForecast', {plannedSocPercent: 1000, actualSocPercent: 800}],
            [EnyoForecastAccuracyTypeEnum.RoomTemperature, 'roomTemperatureForecast', {forecastedRoomTemperatureC: 1000, actualRoomTemperatureC: 800}],
        ] as const;
        for (const [forecastType, block, values] of cases) {
            const scorer = new ForecastDayScorer({...pvOptions, forecastType, leads: [DayAhead]});
            const noon = at('2026-12-01T12:00:00+01:00');
            scorer.noteForecast('a-1', [{startMs: noon, value: 1000}], at('2026-12-01T00:00:00+01:00'));
            scorer.settle('a-1', noon, 800);
            const [score] = scorer.takeCompletedDays(at('2026-12-02T01:00:00+01:00'));
            expect(score?.[block]).toMatchObject(values);
            for (const other of blocks.filter((name) => name !== block)) expect(score).not.toHaveProperty(other);
        }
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
            expect(scores[0]?.scoredSlots).toBe(100);
            expect(scores[0]?.hourlyScoredSlots[2]).toBe(8);
            expect(scores[0]?.hourlyScoredSlots[3]).toBe(4);
            expect(forecastKwh(scores[0])).toBe(25);
        });

        it('scores the 23-hour spring day as one day without hour 2', () => {
            const scores = scoreWholeDay('2026-03-29T00:00:00+01:00', '2026-03-30T00:00:00+02:00');
            expect(scores).toHaveLength(1);
            expect(scores[0]?.day).toBe(20260329);
            expect(scores[0]?.scoredSlots).toBe(92);
            expect(scores[0]?.hourlyScoredSlots[2]).toBe(0);
            expect(scores[0]?.hourlyScoredSlots[3]).toBe(4);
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

    describe('peekCurrentDay', () => {
        const noon = at('2026-12-01T12:00:00+01:00');

        function scorerWithTwoSlots() {
            const scorer = new ForecastDayScorer({...pvOptions, leads: [DayAhead]});
            scorer.noteForecast('inv-1', slots(noon, noon + 2 * SLOT_MS, 1000), at('2026-12-01T00:00:00+01:00'));
            return scorer;
        }

        it('returns the running day so far without forgetting it', () => {
            const scorer = scorerWithTwoSlots();
            scorer.settle('inv-1', noon, 1000);
            const live = scorer.peekCurrentDay(at('2026-12-01T12:30:00+01:00'));
            expect(live.map((score) => [score.day, score.scoredSlots])).toEqual([[20261201, 1]]);
            expect(forecastKwh(live[0])).toBe(0.25);

            scorer.settle('inv-1', noon + SLOT_MS, 1000);
            expect(scorer.peekCurrentDay(at('2026-12-01T13:00:00+01:00'))[0]?.scoredSlots).toBe(2);

            const final = scorer.takeCompletedDays(at('2026-12-02T00:15:00+01:00'));
            expect(final.map((score) => [score.day, score.scoredSlots])).toEqual([[20261201, 2]]);
        });

        it('stops returning a day once takeCompletedDays would return it', () => {
            const scorer = scorerWithTwoSlots();
            scorer.settle('inv-1', noon, 1000);
            expect(scorer.peekCurrentDay(at('2026-12-02T00:10:00+01:00'))).toHaveLength(1);
            expect(scorer.peekCurrentDay(at('2026-12-02T00:15:00+01:00'))).toEqual([]);
            expect(scorer.takeCompletedDays(at('2026-12-02T00:15:00+01:00'))).toHaveLength(1);
        });

        it('is empty before anything was scored', () => {
            expect(scorerWithTwoSlots().peekCurrentDay(at('2026-12-01T12:05:00+01:00'))).toEqual([]);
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
