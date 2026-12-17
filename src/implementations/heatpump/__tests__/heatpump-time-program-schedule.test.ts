import {describe, expect, it} from 'vitest';
import {
    EnyoCommandAcknowledgeAnswerEnum,
    EnyoDataBusMessageEnum,
    EnyoDataBusSetHeatpumpTimeProgramV1,
    EnyoHeatpumpControlTargetEnum as Target,
} from '../../../types/enyo-data-bus-value.js';
import {
    EnyoHeatpumpApplianceAvailableFeaturesEnum as Feature,
    EnyoHeatpumpApplianceMetadata,
    EnyoHeatpumpTimeProgram,
    EnyoHeatpumpTimeProgramLevelEnum as Level,
    EnyoHeatpumpTimeProgramWriteLimits,
} from '../../../types/enyo-heatpump-appliance.js';
import {EnyoSourceEnum} from '../../../types/enyo-source.enum.js';
import {
    heatpumpTimeProgramSchedulesEqual,
    heatpumpTimeProgramsEqual,
    validateHeatpumpTimeProgramSchedule,
} from '../heatpump-time-program-schedule.js';
import {validateHeatpumpAdvancedMetadata, validateHeatpumpTimeProgram} from '../heatpump-metadata-validators.js';
import {installSdk, TestHeatpump} from './heatpump-test-harness.js';

const {Accepted, Rejected, NotSupported} = EnyoCommandAcknowledgeAnswerEnum;
const WEEKDAYS = [1, 2, 3, 4, 5];
const ALL_DAYS = [0, 1, 2, 3, 4, 5, 6];

/** The owner's program: comfort 06:00–22:00 on weekdays, reduced otherwise. */
const OWNER_PROGRAM: EnyoHeatpumpTimeProgram = {
    defaultLevel: Level.Reduced,
    levelTemperaturesC: {Comfort: 20, Reduced: 16},
    periods: [{daysOfWeek: WEEKDAYS, startTimeOfDay: '06:00', endTimeOfDay: '22:00', level: Level.Comfort}],
};

/** The owner's program with the setback taken out. */
const NO_SETBACK = {
    defaultLevel: Level.Comfort,
    levelTemperaturesC: {Comfort: 20, Reduced: 16},
    periods: [{daysOfWeek: WEEKDAYS, startTimeOfDay: '06:00', endTimeOfDay: '22:00', level: Level.Comfort}],
};

/**
 * Heat pump metadata with one heating circuit and one DHW zone.
 *
 * @param writeLimits - The circuit program's write limits.
 * @param features - The declared features.
 * @returns The metadata.
 */
function metadata(
    writeLimits?: EnyoHeatpumpTimeProgramWriteLimits,
    features: Feature[] = [Feature.TimeProgram, Feature.TimeProgramSchedule],
): EnyoHeatpumpApplianceMetadata {
    return {
        availableFeatures: features,
        heatingCircuits: [{index: 1, timeProgram: {...OWNER_PROGRAM, writeLimits}}],
        domesticHotWater: [{index: 0, targetTemperatureC: 50}],
    };
}

type Data = EnyoDataBusSetHeatpumpTimeProgramV1['data'];
const data = (changes: Partial<Data> = {}): Data => ({target: Target.Room, timeProgram: NO_SETBACK, ...changes});
const answerOf = (d: unknown, m: EnyoHeatpumpApplianceMetadata | undefined = metadata()) =>
    validateHeatpumpTimeProgramSchedule(d as Data, m).answer;
const reasonOf = (d: unknown, m: EnyoHeatpumpApplianceMetadata | undefined = metadata()) =>
    validateHeatpumpTimeProgramSchedule(d as Data, m).rejectionReason;

describe('validateHeatpumpTimeProgramSchedule — well-formed data', () => {
    it('accepts a program for the first circuit and by index', () => {
        expect(answerOf(data())).toBe(Accepted);
        expect(answerOf(data({index: 1, restored: true, timeProgram: OWNER_PROGRAM}))).toBe(Accepted);
    });

    it('rejects data that is no object or a target without a time program', () => {
        expect(answerOf(null)).toBe(Rejected);
        expect(answerOf(data({target: Target.BufferTank as never}))).toBe(Rejected);
    });

    it('rejects an index that is not a non-negative integer', () => {
        expect(answerOf(data({index: -1}))).toBe(Rejected);
        expect(answerOf(data({index: 0.5}))).toBe(Rejected);
    });

    it('rejects a program that fails validateHeatpumpTimeProgram', () => {
        expect(answerOf(data({timeProgram: undefined as never}))).toBe(Rejected);
        expect(answerOf(data({timeProgram: {defaultLevel: 'Warm' as Level, periods: []}}))).toBe(Rejected);
        expect(answerOf(data({timeProgram: {defaultLevel: Level.Comfort, periods: 'x' as never}}))).toBe(Rejected);
        expect(reasonOf(data({timeProgram: {
            defaultLevel: Level.Comfort,
            periods: [{daysOfWeek: [1], startTimeOfDay: '22:00', endTimeOfDay: '22:00', level: Level.Reduced}],
        }}))).toContain('starts and ends at the same time');
        expect(answerOf(data({timeProgram: {defaultLevel: Level.Comfort, periods: [], levelTemperaturesC: {Comfort: Number.NaN}}})))
            .toBe(Rejected);
    });

    it('rejects a period or levelTemperaturesC that is no object instead of throwing', () => {
        expect(reasonOf(data({timeProgram: {defaultLevel: Level.Comfort, periods: [null as never]}})))
            .toBe('timeProgram.periods[0] must be an object.');
        expect(answerOf(data({timeProgram: {defaultLevel: Level.Comfort, periods: [], levelTemperaturesC: 5 as never}})))
            .toBe(Rejected);
    });

    it('rejects a restored flag that is no boolean', () => {
        expect(answerOf(data({restored: 'yes' as never}))).toBe(Rejected);
    });
});

describe('validateHeatpumpTimeProgramSchedule — feature and zone', () => {
    it('is NotSupported without TimeProgramSchedule or without metadata', () => {
        expect(answerOf(data(), metadata(undefined, [Feature.TimeProgram]))).toBe(NotSupported);
        expect(validateHeatpumpTimeProgramSchedule(data(), undefined).answer).toBe(NotSupported);
    });

    it('is NotSupported for an unknown zone', () => {
        expect(reasonOf(data({index: 3}))).toBe('No room zone with index 3.');
        expect(answerOf(data(), {...metadata(), heatingCircuits: []})).toBe(NotSupported);
    });

    it('is NotSupported for a zone that reports no timeProgram', () => {
        expect(reasonOf(data({target: Target.Dhw}))).toBe('The dhw zone 0 reports no timeProgram.');
    });
});

describe('validateHeatpumpTimeProgramSchedule — write limits', () => {
    it('accepts a program inside every limit', () => {
        const limits = {maxPeriodsPerDay: 1, granularityMinutes: 30, levels: [Level.Comfort, Level.Reduced], levelTemperaturesWritable: false};
        expect(answerOf(data(), metadata(limits))).toBe(Accepted);
    });

    it('is NotSupported with more periods on one day than maxPeriodsPerDay', () => {
        const program = {defaultLevel: Level.Reduced, periods: [
            {daysOfWeek: ALL_DAYS, startTimeOfDay: '06:00', endTimeOfDay: '09:00', level: Level.Comfort},
            {daysOfWeek: [3], startTimeOfDay: '17:00', endTimeOfDay: '22:00', level: Level.Comfort},
        ]};
        expect(answerOf(data({timeProgram: program}), metadata({maxPeriodsPerDay: 2}))).toBe(Accepted);
        expect(reasonOf(data({timeProgram: program}), metadata({maxPeriodsPerDay: 1})))
            .toContain('2 periods on Wednesday; the zone stores at most 1 per day');
    });

    it('is NotSupported for a time off the granularityMinutes grid, but 24:00 always fits', () => {
        const at = (start: string, end: string) => data({timeProgram: {
            defaultLevel: Level.Reduced,
            periods: [{daysOfWeek: [1], startTimeOfDay: start, endTimeOfDay: end, level: Level.Comfort}],
        }});
        expect(reasonOf(at('06:10', '22:00'), metadata({granularityMinutes: 15}))).toContain('06:10 is off the zone\'s 15-minute grid');
        expect(answerOf(at('06:00', '22:20'), metadata({granularityMinutes: 15}))).toBe(NotSupported);
        expect(answerOf(at('06:00', '24:00'), metadata({granularityMinutes: 7}))).toBe(NotSupported);
        expect(answerOf(at('07:00', '24:00'), metadata({granularityMinutes: 7}))).toBe(Accepted);
    });

    it('is NotSupported for a default or period level outside levels', () => {
        const limits = {levels: [Level.Comfort, Level.Reduced]};
        expect(reasonOf(data({timeProgram: {defaultLevel: Level.Off, periods: []}}), metadata(limits)))
            .toContain('defaultLevel Off is not a level the zone accepts');
        expect(reasonOf(data({timeProgram: {defaultLevel: Level.Comfort, periods: [
            {daysOfWeek: [1], startTimeOfDay: '06:00', endTimeOfDay: '07:00', level: Level.Boost},
        ]}}), metadata(limits))).toContain('periods[0].level Boost is not a level the zone accepts');
    });

    it('is NotSupported for changed levelTemperaturesC while they are not writable', () => {
        const fixed = metadata({levelTemperaturesWritable: false});
        expect(reasonOf(data({timeProgram: {...NO_SETBACK, levelTemperaturesC: {Comfort: 20, Reduced: 18}}}), fixed))
            .toContain('levelTemperaturesC cannot be written');
        expect(answerOf(data({timeProgram: {defaultLevel: Level.Comfort, periods: []}}), fixed)).toBe(Accepted);
        expect(answerOf(data({timeProgram: {...NO_SETBACK, levelTemperaturesC: {Comfort: 20, Reduced: 18}}}),
            metadata({levelTemperaturesWritable: true}))).toBe(Accepted);
    });
});

describe('heatpumpTimeProgramsEqual', () => {
    const period = (daysOfWeek: number[], start: string, end: string, level = Level.Comfort, targetTemperatureC?: number) =>
        ({daysOfWeek, startTimeOfDay: start, endTimeOfDay: end, level, targetTemperatureC});

    it('tells a changed setpoint apart from a changed schedule', () => {
        const written = {defaultLevel: Level.Comfort, periods: [], levelTemperaturesC: {[Level.Comfort]: 20, [Level.Reduced]: 16}};
        const warmer = {...written, levelTemperaturesC: {[Level.Comfort]: 21, [Level.Reduced]: 16}};
        expect(heatpumpTimeProgramSchedulesEqual(written, warmer)).toBe(true);
        expect(heatpumpTimeProgramsEqual(written, warmer)).toBe(false);
        expect(heatpumpTimeProgramSchedulesEqual(written, {...written, periods: [period([1], '22:00', '06:00', Level.Reduced)]})).toBe(false);
    });

    it('compares what runs, not how it is written: comfort all day as a default or as 00:00–24:00 periods', () => {
        const allDays = [0, 1, 2, 3, 4, 5, 6];
        const asDefault = {defaultLevel: Level.Comfort, periods: []};
        const asPeriods = {defaultLevel: Level.Reduced, periods: [period(allDays, '00:00', '24:00')]};
        expect(heatpumpTimeProgramsEqual(asDefault, asPeriods)).toBe(true);
        expect(heatpumpTimeProgramsEqual(asDefault, {defaultLevel: Level.Reduced, periods: [period([1, 2, 3, 4, 5], '00:00', '24:00')]}))
            .toBe(false);
    });

    it('treats a setback split at midnight like one wrapping past it, and still sees a moved time', () => {
        const wrapping = {defaultLevel: Level.Comfort, periods: [period([1], '22:00', '06:00', Level.Reduced)]};
        const split = {defaultLevel: Level.Comfort, periods: [period([1], '22:00', '24:00', Level.Reduced), period([2], '00:00', '06:00', Level.Reduced)]};
        expect(heatpumpTimeProgramsEqual(wrapping, split)).toBe(true);
        expect(heatpumpTimeProgramsEqual(wrapping, {defaultLevel: Level.Comfort, periods: [period([1], '22:00', '05:00', Level.Reduced)]}))
            .toBe(false);
    });

    it('treats equal programs as equal and ignores active, updatedAtMs and writeLimits', () => {
        expect(heatpumpTimeProgramsEqual(OWNER_PROGRAM, {...OWNER_PROGRAM, active: true, updatedAtMs: 1, writeLimits: {maxPeriodsPerDay: 3}} as EnyoHeatpumpTimeProgram))
            .toBe(true);
    });

    it('compares the default level', () => {
        expect(heatpumpTimeProgramsEqual(OWNER_PROGRAM, NO_SETBACK)).toBe(false);
    });

    it('ignores the order of periods and of daysOfWeek, and how days are grouped', () => {
        const a = {defaultLevel: Level.Reduced, periods: [period([1, 2], '06:00', '22:00'), period([6], '08:00', '23:00')]};
        const b = {defaultLevel: Level.Reduced, periods: [period([6], '08:00', '23:00'), period([2, 1], '06:00', '22:00')]};
        const c = {defaultLevel: Level.Reduced, periods: [period([2], '06:00', '22:00'), period([6], '08:00', '23:00'), period([1], '06:00', '22:00')]};
        expect(heatpumpTimeProgramsEqual(a, b)).toBe(true);
        expect(heatpumpTimeProgramsEqual(a, c)).toBe(true);
    });

    it('notices a changed period time, level or day', () => {
        const base = {defaultLevel: Level.Reduced, periods: [period([1], '06:00', '22:00')]};
        expect(heatpumpTimeProgramsEqual(base, {...base, periods: [period([1], '06:30', '22:00')]})).toBe(false);
        expect(heatpumpTimeProgramsEqual(base, {...base, periods: [period([1], '06:00', '22:00', Level.Boost)]})).toBe(false);
        expect(heatpumpTimeProgramsEqual(base, {...base, periods: [period([2], '06:00', '22:00')]})).toBe(false);
        expect(heatpumpTimeProgramsEqual(base, {...base, periods: [period([1], '06:00', '22:00'), period([1], '23:00', '23:30')]}))
            .toBe(false);
    });

    it('compares the per-period targetTemperatureC', () => {
        const base = {defaultLevel: Level.Reduced, periods: [period([1], '06:00', '22:00', Level.Comfort, 21)]};
        expect(heatpumpTimeProgramsEqual(base, {...base, periods: [period([1], '06:00', '22:00', Level.Comfort, 21)]})).toBe(true);
        expect(heatpumpTimeProgramsEqual(base, {...base, periods: [period([1], '06:00', '22:00', Level.Comfort, 22)]})).toBe(false);
        expect(heatpumpTimeProgramsEqual(base, {...base, periods: [period([1], '06:00', '22:00', Level.Comfort)]})).toBe(false);
    });

    it('treats an end of 24:00 like 00:00', () => {
        expect(heatpumpTimeProgramsEqual(
            {defaultLevel: Level.Reduced, periods: [period([1], '06:00', '24:00')]},
            {defaultLevel: Level.Reduced, periods: [period([1], '06:00', '00:00')]},
        )).toBe(true);
    });

    it('compares levelTemperaturesC, an absent map equal to an empty one', () => {
        const base = {defaultLevel: Level.Comfort, periods: []};
        expect(heatpumpTimeProgramsEqual({...base, levelTemperaturesC: {Comfort: 20}}, {...base, levelTemperaturesC: {Comfort: 21}})).toBe(false);
        expect(heatpumpTimeProgramsEqual({...base, levelTemperaturesC: {Comfort: 20}}, base)).toBe(false);
        expect(heatpumpTimeProgramsEqual({...base, levelTemperaturesC: {}}, base)).toBe(true);
    });
});

describe('time program write limits in the metadata', () => {
    it('reports malformed writeLimits as errors', () => {
        const withLimits = (writeLimits: unknown) =>
            validateHeatpumpTimeProgram({...OWNER_PROGRAM, writeLimits: writeLimits as EnyoHeatpumpTimeProgramWriteLimits}).errors;
        expect(withLimits({maxPeriodsPerDay: 3, granularityMinutes: 10, levels: [Level.Comfort], levelTemperaturesWritable: true})).toEqual([]);
        expect(withLimits({maxPeriodsPerDay: 0})).toEqual(['writeLimits.maxPeriodsPerDay must be a positive integer']);
        expect(withLimits({granularityMinutes: 1500})).toEqual(['writeLimits.granularityMinutes must be a positive integer of at most 1440']);
        expect(withLimits({levels: []})).toEqual(['writeLimits.levels must be a non-empty list']);
        expect(withLimits({levels: ['Warm']})).toEqual(['writeLimits.levels contains unknown level Warm']);
        expect(withLimits({levelTemperaturesWritable: 'no'})).toEqual(['writeLimits.levelTemperaturesWritable must be a boolean']);
    });

    it('warns when TimeProgramSchedule is declared but no zone reports a timeProgram', () => {
        const declared = {availableFeatures: [Feature.TimeProgramSchedule], heatingCircuits: [{index: 0}], domesticHotWater: []};
        expect(validateHeatpumpAdvancedMetadata(declared).warnings)
            .toContain('TimeProgramSchedule is declared but no zone reports timeProgram — no program could ever be written');
        expect(validateHeatpumpAdvancedMetadata({...metadata(), building: undefined}).warnings.join())
            .not.toContain('TimeProgramSchedule');
    });
});

/** A heat pump that writes every time program it gets. */
class TimeProgramHeatpump extends TestHeatpump {
    readonly programs: EnyoDataBusSetHeatpumpTimeProgramV1[] = [];

    protected async handleTimeProgramSchedule(message: EnyoDataBusSetHeatpumpTimeProgramV1) {
        this.programs.push(message);
        return {answer: Accepted};
    }
}

/** The private dispatcher of the base class, as the data bus would call it. */
type Dispatch = {dispatchTimeProgramSchedule(message: EnyoDataBusSetHeatpumpTimeProgramV1): Promise<{answer: EnyoCommandAcknowledgeAnswerEnum}>};

const message = (d: Data): EnyoDataBusSetHeatpumpTimeProgramV1 => ({
    id: 'time-program-1',
    type: 'message',
    message: EnyoDataBusMessageEnum.SetHeatpumpTimeProgramV1,
    source: EnyoSourceEnum.Device,
    applianceId: 'hp-1',
    timestampIso: new Date().toISOString(),
    data: d,
});

describe('HeatpumpIntegrationEnergyApp — SetHeatpumpTimeProgramV1', () => {
    it('subscribes to the command', () => {
        const {listeners} = installSdk({'hp-1': {heatpump: metadata()}});
        const app = new TimeProgramHeatpump();
        app.start();
        expect(listeners.some((l) => l.types.includes(EnyoDataBusMessageEnum.SetHeatpumpTimeProgramV1))).toBe(true);
        app.stop();
    });

    it('hands a valid program to handleTimeProgramSchedule', async () => {
        installSdk({'hp-1': {heatpump: metadata()}});
        const app = new TimeProgramHeatpump();
        const response = await (app as unknown as Dispatch).dispatchTimeProgramSchedule(message(data()));
        expect(response.answer).toBe(Accepted);
        expect(app.programs).toHaveLength(1);
    });

    it('answers an invalid program right away, before the handler', async () => {
        installSdk({'hp-1': {heatpump: metadata({maxPeriodsPerDay: 1})}});
        const app = new TimeProgramHeatpump();
        const tooMany = data({timeProgram: {defaultLevel: Level.Reduced, periods: [
            {daysOfWeek: [1], startTimeOfDay: '06:00', endTimeOfDay: '08:00', level: Level.Comfort},
            {daysOfWeek: [1], startTimeOfDay: '17:00', endTimeOfDay: '22:00', level: Level.Comfort},
        ]}});
        expect((await (app as unknown as Dispatch).dispatchTimeProgramSchedule(message(tooMany))).answer).toBe(NotSupported);
        expect((await (app as unknown as Dispatch).dispatchTimeProgramSchedule(message(data({index: -1})))).answer).toBe(Rejected);
        expect(app.programs).toEqual([]);
    });

    it('answers NotSupported by default', async () => {
        installSdk({'hp-1': {heatpump: metadata()}});
        const app = new TestHeatpump();
        const response = await (app as unknown as Dispatch).dispatchTimeProgramSchedule(message(data()));
        expect(response.answer).toBe(NotSupported);
    });
});
