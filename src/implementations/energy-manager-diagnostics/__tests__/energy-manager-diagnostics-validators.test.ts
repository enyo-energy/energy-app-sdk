import {describe, expect, it} from 'vitest';
import {EnyoApplianceTypeEnum} from '../../../types/enyo-appliance.js';
import {
    EnyoDataBusCommandReasonCategoryEnum,
    EnyoDataBusCommandReasonTypeEnum,
    EnyoDataBusMessageEnum,
    EnyoGridOperatorLimitTypeEnum,
} from '../../../types/enyo-data-bus-value.js';
import {
    EnyoApplianceSteeringReasonCodeEnum,
    EnyoEnergyManagerApplianceSteering,
    EnyoEnergyManagerApplianceSteeringStateEnum,
    EnyoEnergyManagerCycleDiagnostics,
    EnyoEnergyManagerCycleOutcomeEnum,
    EnyoEnergyManagerCyclePhaseEnum,
    EnyoEnergyManagerCycleTriggerEnum,
    EnyoEnergyManagerForecastTypeEnum,
    EnyoEnergyManagerIssueSeverityEnum,
} from '../../../types/enyo-diagnostics.js';
import {
    EnergyManagerDiagnosticsValidationError,
    validateEnergyManagerCycleDiagnostics,
} from '../energy-manager-diagnostics-validators.js';

function baseCycle(
    overrides: Partial<EnyoEnergyManagerCycleDiagnostics> = {},
): EnyoEnergyManagerCycleDiagnostics {
    return {
        cycleStartedAtIso: '2026-06-10T12:00:00.000Z',
        cycleCompletedAtIso: '2026-06-10T12:00:00.842Z',
        outcome: EnyoEnergyManagerCycleOutcomeEnum.Completed,
        totalDurationMs: 842,
        phaseDurations: [
            {phase: EnyoEnergyManagerCyclePhaseEnum.LoadCurrentState, durationMs: 32},
            {phase: EnyoEnergyManagerCyclePhaseEnum.FetchForecasts, durationMs: 411},
            {phase: EnyoEnergyManagerCyclePhaseEnum.Optimize, durationMs: 318},
            {phase: EnyoEnergyManagerCyclePhaseEnum.DispatchCommands, durationMs: 58},
            {phase: EnyoEnergyManagerCyclePhaseEnum.Publish, durationMs: 23},
        ],
        forecastsConsumed: [
            {
                forecastType: EnyoEnergyManagerForecastTypeEnum.PvProduction,
                durationMs: 120,
                ok: true,
            },
        ],
        commandsIssued: [
            {messageType: EnyoDataBusMessageEnum.SetStorageScheduleV1, count: 1},
        ],
        commandAcknowledgements: [
            {
                messageType: EnyoDataBusMessageEnum.SetStorageScheduleV1,
                accepted: 1,
                rejected: 0,
                notSupported: 0,
            },
        ],
        appliancesManaged: [{applianceType: EnyoApplianceTypeEnum.Storage, count: 1}],
        plannedHorizonMinutes: 360,
        issues: [],
        ...overrides,
    };
}

describe('validateEnergyManagerCycleDiagnostics', () => {
    it('accepts a well-formed cycle', () => {
        expect(() => validateEnergyManagerCycleDiagnostics(baseCycle())).not.toThrow();
    });

    it('rejects when cycleCompletedAtIso precedes cycleStartedAtIso', () => {
        expect(() =>
            validateEnergyManagerCycleDiagnostics(
                baseCycle({
                    cycleStartedAtIso: '2026-06-10T12:00:01.000Z',
                    cycleCompletedAtIso: '2026-06-10T12:00:00.000Z',
                }),
            ),
        ).toThrow(/must be at or after/);
    });

    it('rejects an invalid ISO timestamp', () => {
        expect(() =>
            validateEnergyManagerCycleDiagnostics(
                baseCycle({cycleStartedAtIso: 'not-a-date'}),
            ),
        ).toThrow(/cycleStartedAtIso/);
    });

    it('rejects an unknown outcome', () => {
        const bad = baseCycle({
            outcome: 'maybe' as unknown as EnyoEnergyManagerCycleOutcomeEnum,
        });
        expect(() => validateEnergyManagerCycleDiagnostics(bad)).toThrow(
            /outcome is invalid/,
        );
    });

    it('requires outcomeReason when outcome is Skipped', () => {
        expect(() =>
            validateEnergyManagerCycleDiagnostics(
                baseCycle({outcome: EnyoEnergyManagerCycleOutcomeEnum.Skipped}),
            ),
        ).toThrow(/outcomeReason is required/);
    });

    it('requires outcomeReason when outcome is Failed', () => {
        expect(() =>
            validateEnergyManagerCycleDiagnostics(
                baseCycle({outcome: EnyoEnergyManagerCycleOutcomeEnum.Failed}),
            ),
        ).toThrow(/outcomeReason is required/);
    });

    it('accepts a Failed cycle with a reason', () => {
        expect(() =>
            validateEnergyManagerCycleDiagnostics(
                baseCycle({
                    outcome: EnyoEnergyManagerCycleOutcomeEnum.Failed,
                    outcomeReason: 'optimizer threw',
                    plannedHorizonMinutes: 0,
                    commandsIssued: [],
                    commandAcknowledgements: [],
                    forecastsConsumed: [],
                }),
            ),
        ).not.toThrow();
    });

    it('rejects negative totalDurationMs', () => {
        expect(() =>
            validateEnergyManagerCycleDiagnostics(baseCycle({totalDurationMs: -1})),
        ).toThrow(/totalDurationMs/);
    });

    it('rejects phase duration sum exceeding totalDurationMs', () => {
        expect(() =>
            validateEnergyManagerCycleDiagnostics(
                baseCycle({
                    totalDurationMs: 100,
                    phaseDurations: [
                        {phase: EnyoEnergyManagerCyclePhaseEnum.Optimize, durationMs: 150},
                    ],
                }),
            ),
        ).toThrow(/must not exceed totalDurationMs/);
    });

    it('rejects duplicated phase entries', () => {
        expect(() =>
            validateEnergyManagerCycleDiagnostics(
                baseCycle({
                    phaseDurations: [
                        {phase: EnyoEnergyManagerCyclePhaseEnum.Optimize, durationMs: 10},
                        {phase: EnyoEnergyManagerCyclePhaseEnum.Optimize, durationMs: 20},
                    ],
                }),
            ),
        ).toThrow(/duplicated/);
    });

    it('rejects an unknown forecastType', () => {
        expect(() =>
            validateEnergyManagerCycleDiagnostics(
                baseCycle({
                    forecastsConsumed: [
                        {
                            forecastType:
                                'unknown' as unknown as EnyoEnergyManagerForecastTypeEnum,
                            durationMs: 10,
                            ok: true,
                        },
                    ],
                }),
            ),
        ).toThrow(/forecastType/);
    });

    it('rejects an empty applianceId on a forecast usage entry', () => {
        expect(() =>
            validateEnergyManagerCycleDiagnostics(
                baseCycle({
                    forecastsConsumed: [
                        {
                            forecastType: EnyoEnergyManagerForecastTypeEnum.Battery,
                            applianceId: '',
                            durationMs: 10,
                            ok: true,
                        },
                    ],
                }),
            ),
        ).toThrow(/applianceId/);
    });

    it('rejects a non-integer command count', () => {
        expect(() =>
            validateEnergyManagerCycleDiagnostics(
                baseCycle({
                    commandsIssued: [
                        {messageType: EnyoDataBusMessageEnum.SetStorageScheduleV1, count: 1.5},
                    ],
                }),
            ),
        ).toThrow(/commandsIssued\[0\]\.count/);
    });

    it('rejects negative acknowledgement counts', () => {
        expect(() =>
            validateEnergyManagerCycleDiagnostics(
                baseCycle({
                    commandAcknowledgements: [
                        {
                            messageType: EnyoDataBusMessageEnum.SetStorageScheduleV1,
                            accepted: 1,
                            rejected: -1,
                            notSupported: 0,
                        },
                    ],
                }),
            ),
        ).toThrow(/rejected/);
    });

    it('rejects an unknown messageType on commandsIssued', () => {
        expect(() =>
            validateEnergyManagerCycleDiagnostics(
                baseCycle({
                    commandsIssued: [
                        {
                            messageType: 'BogusV1' as unknown as EnyoDataBusMessageEnum,
                            count: 1,
                        },
                    ],
                }),
            ),
        ).toThrow(/messageType/);
    });

    it('rejects a non-kebab-case issue code', () => {
        expect(() =>
            validateEnergyManagerCycleDiagnostics(
                baseCycle({
                    issues: [
                        {
                            severity: EnyoEnergyManagerIssueSeverityEnum.Warning,
                            code: 'Forecast_Failed',
                            message: 'PV forecast threw',
                        },
                    ],
                }),
            ),
        ).toThrow(/code must be a non-empty kebab-case/);
    });

    it('rejects an empty issue message', () => {
        expect(() =>
            validateEnergyManagerCycleDiagnostics(
                baseCycle({
                    issues: [
                        {
                            severity: EnyoEnergyManagerIssueSeverityEnum.Error,
                            code: 'forecast-fetch-failed',
                            message: '',
                        },
                    ],
                }),
            ),
        ).toThrow(/message/);
    });

    it('accepts a populated issues list with kebab-case codes', () => {
        expect(() =>
            validateEnergyManagerCycleDiagnostics(
                baseCycle({
                    issues: [
                        {
                            severity: EnyoEnergyManagerIssueSeverityEnum.Warning,
                            code: 'forecast-fetch-failed',
                            message: 'PV forecast threw, fell back to last-known value',
                            applianceId: 'pv-1',
                        },
                        {
                            severity: EnyoEnergyManagerIssueSeverityEnum.Error,
                            code: 'no-storage-headroom',
                            message: 'storage at 100% SoC, could not plan PV-surplus charge',
                        },
                    ],
                }),
            ),
        ).not.toThrow();
    });

    it('throws EnergyManagerDiagnosticsValidationError specifically', () => {
        try {
            validateEnergyManagerCycleDiagnostics(baseCycle({totalDurationMs: -1}));
            expect.fail('expected to throw');
        } catch (err) {
            expect(err).toBeInstanceOf(EnergyManagerDiagnosticsValidationError);
        }
    });
});

describe('validateEnergyManagerCycleDiagnostics — applianceSteering', () => {
    function steering(
        overrides: Partial<EnyoEnergyManagerApplianceSteering> = {},
    ): EnyoEnergyManagerApplianceSteering {
        return {
            applianceId: 'heatpump-1',
            applianceType: EnyoApplianceTypeEnum.Heatpump,
            state: EnyoEnergyManagerApplianceSteeringStateEnum.Blocked,
            reasonCode: 'no-controllable-feature',
            reason: 'Heatpump declares no feature the energy manager can control.',
            sinceIso: '2026-05-23T08:00:00.000Z',
            ...overrides,
        };
    }

    it('accepts a cycle without applianceSteering', () => {
        expect(() => validateEnergyManagerCycleDiagnostics(baseCycle({applianceSteering: undefined}))).not.toThrow();
    });

    it('accepts one entry per appliance in every state', () => {
        expect(() =>
            validateEnergyManagerCycleDiagnostics(
                baseCycle({
                    applianceSteering: [
                        steering(),
                        steering({
                            applianceId: 'heatpump-2',
                            state: EnyoEnergyManagerApplianceSteeringStateEnum.Idle,
                            reasonCode: undefined,
                            reason: undefined,
                        }),
                        steering({
                            applianceId: 'battery-1',
                            applianceType: EnyoApplianceTypeEnum.Storage,
                            state: EnyoEnergyManagerApplianceSteeringStateEnum.Active,
                            reasonCode: undefined,
                            sinceIso: '2026-06-10T12:00:00.842Z',
                        }),
                        steering({
                            applianceId: 'charger-1',
                            applianceType: EnyoApplianceTypeEnum.Charger,
                            state: EnyoEnergyManagerApplianceSteeringStateEnum.SwitchedOff,
                            reasonCode: 'control-disabled-by-user',
                        }),
                    ],
                }),
            ),
        ).not.toThrow();
    });

    it('rejects a duplicated applianceId', () => {
        expect(() =>
            validateEnergyManagerCycleDiagnostics(baseCycle({applianceSteering: [steering(), steering()]})),
        ).toThrow(/applianceSteering\[1\]\.applianceId='heatpump-1' is duplicated/);
    });

    it('accepts a reasonCodeEnum with a matching owner reason', () => {
        expect(() => validateEnergyManagerCycleDiagnostics(baseCycle({
            applianceSteering: [steering({
                reasonCode: EnyoApplianceSteeringReasonCodeEnum.InterfaceLimitation,
                reasonCodeEnum: EnyoApplianceSteeringReasonCodeEnum.InterfaceLimitation,
                ownerReason: {
                    type: EnyoDataBusCommandReasonTypeEnum.ApplianceNotSteerable,
                    category: EnyoDataBusCommandReasonCategoryEnum.Other,
                    context: {steering: {code: EnyoApplianceSteeringReasonCodeEnum.InterfaceLimitation, vendorName: 'Daikin'}},
                },
            })],
        }))).not.toThrow();
    });

    it('rejects a reasonCodeEnum that is not a member', () => {
        expect(() => validateEnergyManagerCycleDiagnostics(baseCycle({
            applianceSteering: [steering({reasonCodeEnum: 'offline' as EnyoApplianceSteeringReasonCodeEnum})],
        }))).toThrow(/reasonCodeEnum/);
    });

    it('rejects an owner reason of another type', () => {
        expect(() => validateEnergyManagerCycleDiagnostics(baseCycle({
            applianceSteering: [steering({ownerReason: {type: EnyoDataBusCommandReasonTypeEnum.SelfManaged}})],
        }))).toThrow(/ownerReason\.type must be 'appliance-not-steerable'/);
    });

    it('rejects an owner reason whose steering code disagrees with reasonCodeEnum', () => {
        expect(() => validateEnergyManagerCycleDiagnostics(baseCycle({
            applianceSteering: [steering({
                reasonCodeEnum: EnyoApplianceSteeringReasonCodeEnum.MonitorOnly,
                ownerReason: {
                    type: EnyoDataBusCommandReasonTypeEnum.ApplianceNotSteerable,
                    context: {steering: {code: EnyoApplianceSteeringReasonCodeEnum.SgReadyBlocked}},
                },
            })],
        }))).toThrow(/must match reasonCodeEnum/);
    });

    it('requires a reasonCode for blocked', () => {
        expect(() =>
            validateEnergyManagerCycleDiagnostics(baseCycle({applianceSteering: [steering({reasonCode: undefined})]})),
        ).toThrow(/reasonCode is required/);
    });

    it.each(['', 'No Controllable Feature', 'no_controllable_feature'])('rejects reasonCode %j', (reasonCode) => {
        expect(() =>
            validateEnergyManagerCycleDiagnostics(baseCycle({applianceSteering: [steering({reasonCode})]})),
        ).toThrow(/reasonCode must be a non-empty kebab-case string/);
    });

    it('rejects an empty reason', () => {
        expect(() =>
            validateEnergyManagerCycleDiagnostics(baseCycle({applianceSteering: [steering({reason: ''})]})),
        ).toThrow(/reason must be a non-empty string/);
    });

    it('rejects an unknown state and an empty applianceId', () => {
        expect(() =>
            validateEnergyManagerCycleDiagnostics(
                baseCycle({applianceSteering: [steering({state: 'paused' as EnyoEnergyManagerApplianceSteeringStateEnum})]}),
            ),
        ).toThrow(/state is invalid/);
        expect(() =>
            validateEnergyManagerCycleDiagnostics(baseCycle({applianceSteering: [steering({applianceId: ''})]})),
        ).toThrow(/applianceId must be a non-empty string/);
    });

    it('rejects an invalid sinceIso or one after cycleCompletedAtIso', () => {
        expect(() =>
            validateEnergyManagerCycleDiagnostics(baseCycle({applianceSteering: [steering({sinceIso: 'yesterday'})]})),
        ).toThrow(/sinceIso is not a valid ISO 8601 timestamp/);
        expect(() =>
            validateEnergyManagerCycleDiagnostics(
                baseCycle({applianceSteering: [steering({sinceIso: '2026-06-10T12:00:01.000Z'})]}),
            ),
        ).toThrow(/must not be after cycleCompletedAtIso/);
    });
});

describe('validateEnergyManagerCycleDiagnostics: trigger, freshness and grid limitations', () => {
    const {Consumption, Production} = EnyoGridOperatorLimitTypeEnum;

    it('accepts a cycle with every new field filled', () => {
        expect(() => validateEnergyManagerCycleDiagnostics(baseCycle({
            trigger: EnyoEnergyManagerCycleTriggerEnum.PriceUpdate,
            cycleSequence: 42,
            strategyVersion: '2026.12-a',
            forecastsConsumed: [{
                forecastType: EnyoEnergyManagerForecastTypeEnum.PvProduction, durationMs: 120, ok: true, ageSeconds: 900,
            }],
            inputFreshness: {
                pricesAgeSeconds: 3600,
                pricesKnownUntilIso: '2026-06-11T22:00:00.000Z',
                stalestApplianceState: {applianceId: 'battery-1', ageSeconds: 45},
            },
            gridLimitations: [
                {type: Consumption, limitW: 4200, sinceIso: '2026-06-10T11:00:00.000Z', untilIso: '2026-06-10T13:00:00.000Z', commandMessageId: 'msg-1'},
                {type: Production, limitW: 0},
            ],
            issues: [{
                severity: EnyoEnergyManagerIssueSeverityEnum.Warning, code: 'forecast-fetch-failed', message: 'timeout', count: 3,
            }],
        }))).not.toThrow();
    });

    it('accepts an empty grid limitation list', () => {
        expect(() => validateEnergyManagerCycleDiagnostics(baseCycle({gridLimitations: []}))).not.toThrow();
    });

    it.each([
        ['an unknown trigger', {trigger: 'cron' as EnyoEnergyManagerCycleTriggerEnum}, /trigger is invalid/],
        ['cycleSequence 0', {cycleSequence: 0}, /cycleSequence=0 must be a positive integer/],
        ['a fractional cycleSequence', {cycleSequence: 1.5}, /cycleSequence=1.5/],
        ['an empty strategyVersion', {strategyVersion: ''}, /strategyVersion must be a non-empty string/],
        ['a negative forecast age', {
            forecastsConsumed: [{forecastType: EnyoEnergyManagerForecastTypeEnum.PvProduction, durationMs: 1, ok: true, ageSeconds: -1}],
        }, /forecastsConsumed\[0\]\.ageSeconds/],
        ['a negative prices age', {inputFreshness: {pricesAgeSeconds: -5}}, /inputFreshness\.pricesAgeSeconds/],
        ['an invalid pricesKnownUntilIso', {inputFreshness: {pricesKnownUntilIso: 'tomorrow'}}, /pricesKnownUntilIso is not a valid ISO/],
        ['a stale state without appliance', {
            inputFreshness: {stalestApplianceState: {applianceId: '', ageSeconds: 3}},
        }, /stalestApplianceState\.applianceId/],
        ['a negative limit', {gridLimitations: [{type: Consumption, limitW: -1}]}, /gridLimitations\[0\]\.limitW/],
        ['an unknown limit type', {
            gridLimitations: [{type: 'both' as EnyoGridOperatorLimitTypeEnum, limitW: 1}],
        }, /gridLimitations\[0\]\.type is invalid/],
        ['a limit that ends before it starts', {
            gridLimitations: [{type: Consumption, limitW: 1, sinceIso: '2026-06-10T13:00:00.000Z', untilIso: '2026-06-10T12:00:00.000Z'}],
        }, /must not be after untilIso/],
        ['the same limit type twice', {
            gridLimitations: [{type: Consumption, limitW: 1}, {type: Consumption, limitW: 2}],
        }, /gridLimitations\[1\]\.type='consumption' is duplicated/],
        ['an issue count of 0', {
            issues: [{severity: EnyoEnergyManagerIssueSeverityEnum.Error, code: 'x', message: 'y', count: 0}],
        }, /issues\[0\]\.count=0 must be a positive integer/],
    ] as [string, Partial<EnyoEnergyManagerCycleDiagnostics>, RegExp][])('rejects %s', (_name, overrides, error) => {
        expect(() => validateEnergyManagerCycleDiagnostics(baseCycle(overrides))).toThrow(error);
    });
});
