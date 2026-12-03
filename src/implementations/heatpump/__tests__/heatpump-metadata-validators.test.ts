import {describe, expect, it} from 'vitest';
import {
    HeatpumpMetadataValidationError,
    assertValidHeatpumpHeatingCurve,
    assertValidHeatpumpTimeProgram,
    validateControlModeDefaults,
    validateHeatpumpAdvancedMetadata,
    validateHeatpumpHeatingCurve,
    validateHeatpumpTimeProgram,
} from '../heatpump-metadata-validators.js';
import {
    EnyoHeatpumpApplianceAdditionalDeviceEnum,
    EnyoHeatpumpApplianceAvailableFeaturesEnum,
    EnyoHeatpumpControlAreaEnum,
    EnyoHeatpumpControlModeEnum,
    EnyoHeatpumpRoomTemperatureSourceEnum,
    EnyoHeatpumpSgReadyFunctionEnum,
    EnyoHeatpumpSgReadyStateEnum,
    EnyoHeatpumpTimeProgramLevelEnum,
} from '../../../types/enyo-heatpump-appliance.js';
import type {
    EnyoHeatpumpApplianceHeatingCurve,
    EnyoHeatpumpControlModes,
    EnyoHeatpumpTimeProgram,
    EnyoHeatpumpTimeProgramPeriod,
} from '../../../types/enyo-heatpump-appliance.js';

const {Comfort, Reduced, Off} = EnyoHeatpumpTimeProgramLevelEnum;

/** A minimal valid curve, so a test isolates the rule it is about. */
const curve = (overrides: Partial<EnyoHeatpumpApplianceHeatingCurve> = {}): EnyoHeatpumpApplianceHeatingCurve => ({
    points: [
        {outdoorTemperatureC: -15, flowTemperatureC: 50},
        {outdoorTemperatureC: 0, flowTemperatureC: 40},
        {outdoorTemperatureC: 15, flowTemperatureC: 28},
    ],
    ...overrides,
});

const period = (overrides: Partial<EnyoHeatpumpTimeProgramPeriod> = {}): EnyoHeatpumpTimeProgramPeriod => ({
    daysOfWeek: [1, 2, 3, 4, 5],
    startTimeOfDay: '06:00',
    endTimeOfDay: '22:00',
    level: Comfort,
    ...overrides,
});

/** A minimal valid program, so a test isolates the rule it is about. */
const program = (overrides: Partial<EnyoHeatpumpTimeProgram> = {}): EnyoHeatpumpTimeProgram => ({
    defaultLevel: Reduced,
    periods: [period()],
    levelTemperaturesC: {[Comfort]: 21, [Reduced]: 18},
    ...overrides,
});

describe('validateHeatpumpHeatingCurve', () => {
    it('accepts a well-formed curve without warnings', () => {
        expect(validateHeatpumpHeatingCurve(curve({minFlowTemperatureC: 25, maxFlowTemperatureC: 55})))
            .toEqual({ok: true, errors: [], warnings: []});
    });

    it('requires at least two points', () => {
        const result = validateHeatpumpHeatingCurve(curve({points: [{outdoorTemperatureC: 0, flowTemperatureC: 40}]}));
        expect(result.ok).toBe(false);
        expect(result.errors[0]).toMatch(/at least 2 points/);
    });

    it('rejects points not sorted by strictly increasing outdoor temperature', () => {
        const result = validateHeatpumpHeatingCurve(curve({
            points: [
                {outdoorTemperatureC: 0, flowTemperatureC: 40},
                {outdoorTemperatureC: 0, flowTemperatureC: 38},
            ],
        }));
        expect(result.errors.join()).toMatch(/strictly increasing/);
    });

    it('rejects non-finite values and min above max', () => {
        const result = validateHeatpumpHeatingCurve(curve({
            points: [
                {outdoorTemperatureC: -10, flowTemperatureC: NaN},
                {outdoorTemperatureC: 10, flowTemperatureC: 30},
            ],
            minFlowTemperatureC: 50,
            maxFlowTemperatureC: 30,
        }));
        expect(result.errors).toHaveLength(2);
    });

    it('validates coolingPoints with the same rules', () => {
        const result = validateHeatpumpHeatingCurve(curve({coolingPoints: [{outdoorTemperatureC: 30, flowTemperatureC: 18}]}));
        expect(result.errors[0]).toMatch(/^coolingPoints/);
    });

    it('warns about a rising curve and points outside the flow bounds', () => {
        const result = validateHeatpumpHeatingCurve(curve({
            points: [
                {outdoorTemperatureC: -10, flowTemperatureC: 30},
                {outdoorTemperatureC: 10, flowTemperatureC: 60},
            ],
            maxFlowTemperatureC: 55,
        }));
        expect(result.ok).toBe(true);
        expect(result.warnings).toHaveLength(2);
    });

    it('throws from the assert variant', () => {
        expect(() => assertValidHeatpumpHeatingCurve(curve({points: []})))
            .toThrow(HeatpumpMetadataValidationError);
    });
});

describe('validateHeatpumpTimeProgram', () => {
    it('accepts a well-formed program without warnings', () => {
        expect(validateHeatpumpTimeProgram(program())).toEqual({ok: true, errors: [], warnings: []});
    });

    it('accepts 24:00 as end of day and periods wrapping past midnight', () => {
        const result = validateHeatpumpTimeProgram(program({
            periods: [
                period({daysOfWeek: [0], startTimeOfDay: '08:00', endTimeOfDay: '24:00'}),
                period({daysOfWeek: [5], startTimeOfDay: '22:00', endTimeOfDay: '02:00'}),
            ],
        }));
        expect(result).toEqual({ok: true, errors: [], warnings: []});
    });

    it('rejects malformed times, equal start/end and 24:00 as start', () => {
        const result = validateHeatpumpTimeProgram(program({
            periods: [
                period({startTimeOfDay: '6:00'}),
                period({endTimeOfDay: '25:00'}),
                period({startTimeOfDay: '08:00', endTimeOfDay: '08:00'}),
                period({startTimeOfDay: '24:00'}),
            ],
        }));
        expect(result.errors).toHaveLength(4);
    });

    it('rejects empty or out-of-range days and unknown levels', () => {
        const result = validateHeatpumpTimeProgram(program({
            defaultLevel: 'Eco' as EnyoHeatpumpTimeProgramLevelEnum,
            periods: [
                period({daysOfWeek: []}),
                period({daysOfWeek: [7]}),
                period({level: 'Party' as EnyoHeatpumpTimeProgramLevelEnum}),
            ],
        }));
        expect(result.errors).toHaveLength(4);
    });

    it('warns about overlapping periods, including across the week boundary', () => {
        const sameDay = validateHeatpumpTimeProgram(program({
            periods: [
                period({daysOfWeek: [1], startTimeOfDay: '06:00', endTimeOfDay: '10:00'}),
                period({daysOfWeek: [1], startTimeOfDay: '09:00', endTimeOfDay: '12:00'}),
            ],
        }));
        expect(sameDay.ok).toBe(true);
        expect(sameDay.warnings).toEqual(['periods[0] and periods[1] overlap — the later entry wins']);

        const acrossWeek = validateHeatpumpTimeProgram(program({
            periods: [
                period({daysOfWeek: [6], startTimeOfDay: '22:00', endTimeOfDay: '02:00'}),
                period({daysOfWeek: [0], startTimeOfDay: '01:00', endTimeOfDay: '05:00'}),
            ],
        }));
        expect(acrossWeek.warnings).toHaveLength(1);

        const adjacent = validateHeatpumpTimeProgram(program({
            periods: [
                period({daysOfWeek: [1], startTimeOfDay: '06:00', endTimeOfDay: '10:00'}),
                period({daysOfWeek: [1], startTimeOfDay: '10:00', endTimeOfDay: '12:00'}),
            ],
        }));
        expect(adjacent.warnings).toEqual([]);
    });

    it('warns when a level has no known setpoint, except Off', () => {
        const result = validateHeatpumpTimeProgram(program({
            levelTemperaturesC: undefined,
            periods: [period(), period({daysOfWeek: [0], level: Off})],
        }));
        expect(result.warnings).toHaveLength(1);
        expect(result.warnings[0]).toMatch(/'Comfort'/);
    });

    it('throws from the assert variant', () => {
        expect(() => assertValidHeatpumpTimeProgram(program({periods: [period({daysOfWeek: []})]})))
            .toThrow(HeatpumpMetadataValidationError);
    });
});

describe('validateHeatpumpAdvancedMetadata', () => {
    it('prefixes nested problems with their path', () => {
        const result = validateHeatpumpAdvancedMetadata({
            availableFeatures: [],
            heatingCircuits: [{index: 1, heatingCurve: curve({points: []})}],
            domesticHotWater: [{index: 0, targetTemperatureC: 50, timeProgram: program({periods: [period({daysOfWeek: []})]})}],
        });
        expect(result.errors).toEqual([
            expect.stringMatching(/^heatingCircuits\[index=1]\.heatingCurve: /),
            expect.stringMatching(/^domesticHotWater\[index=0]\.timeProgram: /),
        ]);
    });

    it('rejects duplicate circuit indexes', () => {
        const result = validateHeatpumpAdvancedMetadata({
            availableFeatures: [],
            heatingCircuits: [{index: 0}, {index: 0}],
        });
        expect(result.errors).toEqual(['heatingCircuits contains duplicate index 0']);
    });

    it('checks the room-temperature wiring', () => {
        const sensor = {applianceId: 'sensor-1', sensorId: 'living-room'};
        const result = validateHeatpumpAdvancedMetadata({
            availableFeatures: [],
            heatingCircuits: [
                {index: 0, roomTemperatureSource: EnyoHeatpumpRoomTemperatureSourceEnum.External},
                {index: 1, roomTemperatureSource: EnyoHeatpumpRoomTemperatureSourceEnum.Internal, roomTemperatureSensor: sensor},
            ],
        });
        expect(result.ok).toBe(true);
        // External without sensor; sensor without External; sensor without RoomTemperatureInput.
        expect(result.warnings).toHaveLength(3);

        const wired = validateHeatpumpAdvancedMetadata({
            availableFeatures: [EnyoHeatpumpApplianceAvailableFeaturesEnum.RoomTemperatureInput],
            heatingCircuits: [{
                index: 0,
                roomTemperatureSource: EnyoHeatpumpRoomTemperatureSourceEnum.External,
                roomTemperatureSensor: sensor,
            }],
        });
        expect(wired).toEqual({ok: true, errors: [], warnings: []});
    });
});

describe('validateHeatpumpAdvancedMetadata sgReadyRelays power-reduction', () => {
    const {Heating, PowerReduction} = EnyoHeatpumpSgReadyFunctionEnum;
    const {Normal, Recommended} = EnyoHeatpumpSgReadyStateEnum;
    const base = {availableFeatures: [], heatingCircuits: [{index: 0}]};

    it('accepts a power-reduction relay with limitKw, also normally closed and linked to a dry contact', () => {
        expect(validateHeatpumpAdvancedMetadata({
            ...base,
            sgReadyRelays: [
                {index: 0, function: Heating, supportedStates: [Normal, Recommended]},
                {index: 1, function: PowerReduction, limitKw: 4.2, activeWhenOpen: true, applianceId: 'shelly-1'},
            ],
        })).toEqual({ok: true, errors: [], warnings: []});
    });

    it('requires a positive limitKw on power-reduction', () => {
        for (const limitKw of [undefined, 0, -1, Number.NaN]) {
            const result = validateHeatpumpAdvancedMetadata({
                ...base, sgReadyRelays: [{index: 0, function: PowerReduction, limitKw}],
            });
            expect(result.ok).toBe(false);
            expect(result.errors).toEqual(['sgReadyRelays[index=0]: power-reduction needs limitKw, a power in kW greater than 0']);
        }
    });

    it('rejects limitKw on other functions and warns about activeWhenOpen there', () => {
        const result = validateHeatpumpAdvancedMetadata({
            ...base, sgReadyRelays: [{index: 0, function: Heating, limitKw: 4.2, activeWhenOpen: true}],
        });
        expect(result.errors).toEqual(['sgReadyRelays[index=0]: limitKw only applies to power-reduction']);
        expect(result.warnings).toEqual(['sgReadyRelays[index=0]: activeWhenOpen only applies to power-reduction']);
    });

    it('rejects zoneIndex and supportedStates on power-reduction', () => {
        const result = validateHeatpumpAdvancedMetadata({
            ...base,
            sgReadyRelays: [{index: 0, function: PowerReduction, limitKw: 4.2, zoneIndex: 0, supportedStates: [Normal]}],
        });
        expect(result.errors).toEqual([
            'sgReadyRelays[index=0]: zoneIndex is not allowed on power-reduction',
            'sgReadyRelays[index=0]: supportedStates is not allowed on power-reduction',
        ]);
    });

    it('rejects activeState on power-reduction, also an unknown one', () => {
        for (const activeState of [Normal, 'garbage' as EnyoHeatpumpSgReadyStateEnum]) {
            const result = validateHeatpumpAdvancedMetadata({
                ...base, sgReadyRelays: [{index: 0, function: PowerReduction, limitKw: 4.2, activeState}],
            });
            expect(result.errors).toEqual(['sgReadyRelays[index=0]: activeState is not allowed on power-reduction — report active instead']);
        }
    });

    it('accepts active on power-reduction, warns when linked to a dry contact, rejects it elsewhere', () => {
        expect(validateHeatpumpAdvancedMetadata({
            ...base, sgReadyRelays: [{index: 0, function: PowerReduction, limitKw: 4.2, active: true}],
        })).toEqual({ok: true, errors: [], warnings: []});

        const linked = validateHeatpumpAdvancedMetadata({
            ...base, sgReadyRelays: [{index: 0, function: PowerReduction, limitKw: 4.2, active: false, applianceId: 'shelly-1'}],
        });
        expect(linked.ok).toBe(true);
        expect(linked.warnings).toEqual(['sgReadyRelays[index=0]: active is ignored on a relay linked to a dry contact — its state is read from the dry contact']);

        const heating = validateHeatpumpAdvancedMetadata({
            ...base, sgReadyRelays: [{index: 0, function: Heating, active: true}],
        });
        expect(heating.errors).toEqual(['sgReadyRelays[index=0]: active only applies to power-reduction — report activeState instead']);
    });

    it('warns about two power-reduction relays with the same limit', () => {
        const result = validateHeatpumpAdvancedMetadata({
            ...base,
            sgReadyRelays: [
                {index: 0, function: PowerReduction, limitKw: 4.2},
                {index: 1, function: PowerReduction, limitKw: 4.2},
            ],
        });
        expect(result.ok).toBe(true);
        expect(result.warnings).toEqual(['sgReadyRelays[index=1]: another power-reduction relay already has limitKw 4.2']);
    });
});

describe('validateHeatpumpAdvancedMetadata sgReadyRelays', () => {
    const {BufferTank, Heating, DhwHeatpump, DhwHeatingRod} = EnyoHeatpumpSgReadyFunctionEnum;
    const {Blocked, Normal, Recommended, Forced} = EnyoHeatpumpSgReadyStateEnum;
    const base = {
        availableFeatures: [],
        heatingCircuits: [{index: 0}],
        bufferTanks: [{index: 0, targetTemperatureC: 45}],
        domesticHotWater: [{index: 0, targetTemperatureC: 50}],
        additionalDevices: [EnyoHeatpumpApplianceAdditionalDeviceEnum.HeatingRod],
    };

    it('accepts no relays and several relays with different functions', () => {
        expect(validateHeatpumpAdvancedMetadata(base)).toEqual({ok: true, errors: [], warnings: []});
        expect(validateHeatpumpAdvancedMetadata({...base, sgReadyRelays: []}).ok).toBe(true);
        expect(validateHeatpumpAdvancedMetadata({
            ...base,
            sgReadyRelays: [
                {index: 0, function: Heating, zoneIndex: 0, name: 'K1/K2', activeState: Normal},
                {index: 1, function: DhwHeatpump},
                {index: 2, function: DhwHeatingRod, supportedStates: [Normal, Forced], activeState: Forced},
                {index: 3, function: BufferTank, zoneIndex: 0, supportedStates: [Normal, Recommended]},
            ],
        })).toEqual({ok: true, errors: [], warnings: []});
    });

    it('checks the zone of a buffer-tank relay against bufferTanks', () => {
        const result = validateHeatpumpAdvancedMetadata({
            ...base,
            bufferTanks: [{index: 0}, {index: 1}],
            sgReadyRelays: [
                {index: 0, function: BufferTank, zoneIndex: 1},
                {index: 1, function: BufferTank, zoneIndex: 2},
                {index: 2, function: BufferTank, zoneIndex: 1},
            ],
        });
        expect(result.ok).toBe(true);
        expect(result.warnings).toEqual([
            'sgReadyRelays[index=1]: zoneIndex 2 is not an index of bufferTanks',
            'sgReadyRelays[index=2]: another relay already has function buffer-tank on zone 1',
        ]);
    });

    it('rejects duplicate indexes, unknown functions and invalid states', () => {
        const result = validateHeatpumpAdvancedMetadata({
            ...base,
            sgReadyRelays: [
                {index: 0, function: Heating, supportedStates: []},
                {index: 0, function: 'cooling' as EnyoHeatpumpSgReadyFunctionEnum},
                {index: 1, function: DhwHeatpump, supportedStates: ['off' as EnyoHeatpumpSgReadyStateEnum, Normal]},
                {index: 2, function: DhwHeatingRod, supportedStates: [Normal, Recommended], activeState: Forced},
                {index: 3, function: Heating, zoneIndex: 1, activeState: 'on' as EnyoHeatpumpSgReadyStateEnum},
            ],
            heatingCircuits: [{index: 0}, {index: 1}],
        });
        expect(result.errors).toEqual([
            'sgReadyRelays contains duplicate index 0',
            'sgReadyRelays[index=0]: supportedStates must not be empty — omit it when all four states are wired',
            'sgReadyRelays[index=0]: function "cooling" is not a valid value',
            'sgReadyRelays[index=1]: supportedStates contains unknown state "off"',
            'sgReadyRelays[index=2]: activeState forced is not one of supportedStates',
            'sgReadyRelays[index=3]: activeState "on" is not a valid value',
        ]);
    });

    it('warns about unknown zones, duplicate targets, a missing normal state and a missing heating rod', () => {
        const result = validateHeatpumpAdvancedMetadata({
            ...base,
            additionalDevices: [],
            sgReadyRelays: [
                {index: 0, function: Heating},
                {index: 1, function: Heating, zoneIndex: 0},
                {index: 2, function: DhwHeatpump, zoneIndex: 3},
                {index: 3, function: DhwHeatingRod, supportedStates: [Blocked, Forced, Forced]},
            ],
        });
        expect(result.ok).toBe(true);
        expect(result.warnings).toEqual([
            'sgReadyRelays[index=1]: another relay already has function heating on zone 0',
            'sgReadyRelays[index=2]: zoneIndex 3 is not an index of domesticHotWater',
            'sgReadyRelays[index=3]: function dhw-heating-rod is declared but additionalDevices does not list a HeatingRod',
            'sgReadyRelays[index=3]: supportedStates contains duplicate states',
            'sgReadyRelays[index=3]: supportedStates does not include normal — the relay could never release the heatpump',
        ]);
    });
});

describe('validateHeatpumpAdvancedMetadata controlModes', () => {
    const base = {availableFeatures: [EnyoHeatpumpApplianceAvailableFeaturesEnum.HeatingCurve], heatingCircuits: []};

    it('accepts known areas and modes, whether or not the heat pump offers them', () => {
        expect(validateHeatpumpAdvancedMetadata({
            ...base,
            controlModes: {
                [EnyoHeatpumpControlAreaEnum.HeatingCurve]: EnyoHeatpumpControlModeEnum.Auto,
                [EnyoHeatpumpControlAreaEnum.SolarHotWater]: EnyoHeatpumpControlModeEnum.Off,
            },
        })).toEqual({ok: true, errors: [], warnings: []});
        expect(validateHeatpumpAdvancedMetadata({...base, controlModes: {}}).ok).toBe(true);
    });

    it('rejects an unknown area', () => {
        const result = validateHeatpumpAdvancedMetadata({
            ...base,
            controlModes: {'heating-rod': EnyoHeatpumpControlModeEnum.Auto} as EnyoHeatpumpControlModes,
        });
        expect(result.errors).toEqual(['controlModes: "heating-rod" is not a valid control area']);
    });

    it('rejects an unknown mode', () => {
        const result = validateHeatpumpAdvancedMetadata({
            ...base,
            controlModes: {[EnyoHeatpumpControlAreaEnum.HeatingCurve]: 'on' as EnyoHeatpumpControlModeEnum},
        });
        expect(result.errors).toEqual(['controlModes.heating-curve: "on" is not a valid control mode']);
    });
});

describe('validateControlModeDefaults', () => {
    const Area = EnyoHeatpumpControlAreaEnum;
    const Mode = EnyoHeatpumpControlModeEnum;

    it('accepts Off and Recommend, and no defaults at all', () => {
        expect(validateControlModeDefaults({[Area.LegionellaProgram]: Mode.Off, [Area.HeatingCurve]: Mode.Recommend}))
            .toEqual({ok: true, errors: [], warnings: []});
        expect(validateControlModeDefaults(undefined).ok).toBe(true);
    });

    it('rejects Auto as a default', () => {
        expect(validateControlModeDefaults({[Area.LegionellaProgram]: Mode.Auto}).errors).toEqual([
            'controlModeDefaults.legionella-program: "auto" cannot be a default — only the customer can choose it',
        ]);
    });

    it('rejects an unknown mode and an unknown area', () => {
        expect(validateControlModeDefaults({[Area.LegionellaProgram]: 'manual'}).errors).toEqual([
            'controlModeDefaults.legionella-program: "manual" is not a valid default — use "off" or "recommend"',
        ]);
        expect(validateControlModeDefaults({'heating-rod': Mode.Off}).errors).toEqual([
            'controlModeDefaults: "heating-rod" is not a valid control area',
        ]);
    });

    it('rejects an area outside the given ones (heating rod)', () => {
        expect(validateControlModeDefaults({[Area.SolarHotWater]: Mode.Off}, [Area.LegionellaProgram]).errors).toEqual([
            'controlModeDefaults: "solar-hot-water" is not an area of this appliance',
        ]);
    });

    it('runs as part of validateHeatpumpAdvancedMetadata', () => {
        const result = validateHeatpumpAdvancedMetadata({
            availableFeatures: [],
            heatingCircuits: [],
            controlModeDefaults: {[Area.SolarHotWater]: Mode.Auto} as never,
        });
        expect(result.ok).toBe(false);
        expect(result.errors).toEqual([
            'controlModeDefaults.solar-hot-water: "auto" cannot be a default — only the customer can choose it',
        ]);
    });
});
