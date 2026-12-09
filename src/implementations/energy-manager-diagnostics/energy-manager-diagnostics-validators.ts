import {EnyoApplianceTypeEnum} from '../../types/enyo-appliance.js';
import {
    EnyoDataBusCommandReasonTypeEnum,
    EnyoDataBusMessageEnum,
    EnyoGridOperatorLimitTypeEnum,
} from '../../types/enyo-data-bus-value.js';
import {
    EnyoApplianceSteeringReasonCodeEnum,
    EnyoEnergyManagerApplianceCount,
    EnyoEnergyManagerApplianceSteering,
    EnyoEnergyManagerApplianceSteeringStateEnum,
    EnyoEnergyManagerCommandAcknowledgement,
    EnyoEnergyManagerCommandCount,
    EnyoEnergyManagerCycleDiagnostics,
    EnyoEnergyManagerCycleOutcomeEnum,
    EnyoEnergyManagerCyclePhaseEnum,
    EnyoEnergyManagerCycleTriggerEnum,
    EnyoEnergyManagerForecastTypeEnum,
    EnyoEnergyManagerForecastUsage,
    EnyoEnergyManagerGridLimitation,
    EnyoEnergyManagerInputFreshness,
    EnyoEnergyManagerIssue,
    EnyoEnergyManagerIssueSeverityEnum,
    EnyoEnergyManagerPhaseDuration,
} from '../../types/enyo-diagnostics.js';

/**
 * Thrown when a payload passed to
 * {@link validateEnergyManagerCycleDiagnostics} (or a publisher that
 * calls into it) violates an invariant documented on
 * {@link EnyoEnergyManagerCycleDiagnostics}.
 *
 * The message names the offending field / index so callers can surface
 * it directly to the user.
 */
export class EnergyManagerDiagnosticsValidationError extends Error {
    constructor(message: string) {
        super(message);
        this.name = 'EnergyManagerDiagnosticsValidationError';
    }
}

const KEBAB_CASE_RE = /^[a-z0-9]+(-[a-z0-9]+)*$/;

/**
 * Validates an {@link EnyoEnergyManagerCycleDiagnostics} payload.
 * Throws the first violation encountered — the error message names the
 * offending field / index.
 *
 * Enforced invariants (in addition to per-field type checks):
 *  - `cycleCompletedAtIso` is ≥ `cycleStartedAtIso` and both parse as ISO 8601.
 *  - `outcomeReason` is required when `outcome` is `Skipped` or `Failed`.
 *  - The sum of `phaseDurations[].durationMs` ≤ `totalDurationMs`.
 *  - Every count / duration field is a non-negative finite number; counts are integers.
 *  - `issues[].code` is non-empty kebab-case (e.g. `'forecast-fetch-failed'`).
 *  - `applianceSteering`, when given: each `applianceId` appears at most once, `reasonCode` is
 *    kebab-case and required for `blocked`, and `sinceIso` is not after `cycleCompletedAtIso`.
 *    `reasonCodeEnum` is an {@link EnyoApplianceSteeringReasonCodeEnum} member; `ownerReason` is
 *    an `appliance-not-steerable` reason whose `context.steering.code`, when given, matches
 *    `reasonCodeEnum`.
 *  - `trigger`, when given, is an {@link EnyoEnergyManagerCycleTriggerEnum} member;
 *    `cycleSequence` is a positive integer; `strategyVersion` is a non-empty string.
 *  - `forecastsConsumed[].ageSeconds` and the ages in `inputFreshness` are non-negative;
 *    `inputFreshness.pricesKnownUntilIso` parses as ISO 8601.
 *  - `gridLimitations`, when given: each `type` appears at most once, `limitW` is
 *    non-negative, and `sinceIso` is not after `untilIso`.
 *  - `issues[].count`, when given, is a positive integer.
 */
export function validateEnergyManagerCycleDiagnostics(
    cycle: EnyoEnergyManagerCycleDiagnostics,
): void {
    if (!cycle || typeof cycle !== 'object') {
        throw new EnergyManagerDiagnosticsValidationError(
            'EnyoEnergyManagerCycleDiagnostics must be an object.',
        );
    }

    const startMs = parseIsoOrThrow(cycle.cycleStartedAtIso, 'cycleStartedAtIso');
    const endMs = parseIsoOrThrow(cycle.cycleCompletedAtIso, 'cycleCompletedAtIso');
    if (endMs < startMs) {
        throw new EnergyManagerDiagnosticsValidationError(
            `cycleCompletedAtIso (${cycle.cycleCompletedAtIso}) must be at or after cycleStartedAtIso (${cycle.cycleStartedAtIso}).`,
        );
    }

    validateEnumValue(
        cycle.outcome,
        EnyoEnergyManagerCycleOutcomeEnum,
        'outcome',
    );
    if (cycle.outcome !== EnyoEnergyManagerCycleOutcomeEnum.Completed) {
        if (
            typeof cycle.outcomeReason !== 'string' ||
            cycle.outcomeReason.length === 0
        ) {
            throw new EnergyManagerDiagnosticsValidationError(
                `outcomeReason is required (non-empty string) when outcome='${cycle.outcome}'.`,
            );
        }
    } else if (
        cycle.outcomeReason !== undefined &&
        typeof cycle.outcomeReason !== 'string'
    ) {
        throw new EnergyManagerDiagnosticsValidationError(
            'outcomeReason must be a string when provided.',
        );
    }

    if (cycle.trigger !== undefined) {
        validateEnumValue(cycle.trigger, EnyoEnergyManagerCycleTriggerEnum, 'trigger');
    }
    if (cycle.cycleSequence !== undefined) {
        validatePositiveInteger(cycle.cycleSequence, 'cycleSequence');
    }
    if (cycle.strategyVersion !== undefined) {
        validateNonEmptyString(cycle.strategyVersion, 'strategyVersion');
    }

    validateNonNegativeFiniteNumber(cycle.totalDurationMs, 'totalDurationMs');

    validateArray(cycle.phaseDurations, 'phaseDurations');
    let phaseSumMs = 0;
    const phasesSeen = new Set<EnyoEnergyManagerCyclePhaseEnum>();
    for (let i = 0; i < cycle.phaseDurations.length; i++) {
        const entry = cycle.phaseDurations[i]!;
        validatePhaseDuration(entry, `phaseDurations[${i}]`);
        if (phasesSeen.has(entry.phase)) {
            throw new EnergyManagerDiagnosticsValidationError(
                `phaseDurations[${i}].phase='${entry.phase}' is duplicated; each phase may appear at most once.`,
            );
        }
        phasesSeen.add(entry.phase);
        phaseSumMs += entry.durationMs;
    }
    if (phaseSumMs > cycle.totalDurationMs) {
        throw new EnergyManagerDiagnosticsValidationError(
            `sum of phaseDurations[].durationMs (${phaseSumMs}) must not exceed totalDurationMs (${cycle.totalDurationMs}).`,
        );
    }

    validateArray(cycle.forecastsConsumed, 'forecastsConsumed');
    for (let i = 0; i < cycle.forecastsConsumed.length; i++) {
        validateForecastUsage(cycle.forecastsConsumed[i]!, `forecastsConsumed[${i}]`);
    }

    validateArray(cycle.commandsIssued, 'commandsIssued');
    for (let i = 0; i < cycle.commandsIssued.length; i++) {
        validateCommandCount(cycle.commandsIssued[i]!, `commandsIssued[${i}]`);
    }

    validateArray(cycle.commandAcknowledgements, 'commandAcknowledgements');
    for (let i = 0; i < cycle.commandAcknowledgements.length; i++) {
        validateCommandAcknowledgement(
            cycle.commandAcknowledgements[i]!,
            `commandAcknowledgements[${i}]`,
        );
    }

    validateArray(cycle.appliancesManaged, 'appliancesManaged');
    for (let i = 0; i < cycle.appliancesManaged.length; i++) {
        validateApplianceCount(cycle.appliancesManaged[i]!, `appliancesManaged[${i}]`);
    }

    if (cycle.applianceSteering !== undefined) {
        validateArray(cycle.applianceSteering, 'applianceSteering');
        const applianceIdsSeen = new Set<string>();
        for (let i = 0; i < cycle.applianceSteering.length; i++) {
            const entry = cycle.applianceSteering[i]!;
            validateApplianceSteering(entry, `applianceSteering[${i}]`, endMs);
            if (applianceIdsSeen.has(entry.applianceId)) {
                throw new EnergyManagerDiagnosticsValidationError(
                    `applianceSteering[${i}].applianceId='${entry.applianceId}' is duplicated; each appliance may appear at most once.`,
                );
            }
            applianceIdsSeen.add(entry.applianceId);
        }
    }

    validateNonNegativeFiniteInteger(
        cycle.plannedHorizonMinutes,
        'plannedHorizonMinutes',
    );

    if (cycle.inputFreshness !== undefined) {
        validateInputFreshness(cycle.inputFreshness, 'inputFreshness');
    }

    if (cycle.gridLimitations !== undefined) {
        validateArray(cycle.gridLimitations, 'gridLimitations');
        const typesSeen = new Set<EnyoGridOperatorLimitTypeEnum>();
        for (let i = 0; i < cycle.gridLimitations.length; i++) {
            const entry = cycle.gridLimitations[i]!;
            validateGridLimitation(entry, `gridLimitations[${i}]`);
            if (typesSeen.has(entry.type)) {
                throw new EnergyManagerDiagnosticsValidationError(
                    `gridLimitations[${i}].type='${entry.type}' is duplicated; each limit type may appear at most once.`,
                );
            }
            typesSeen.add(entry.type);
        }
    }

    validateArray(cycle.issues, 'issues');
    for (let i = 0; i < cycle.issues.length; i++) {
        validateIssue(cycle.issues[i]!, `issues[${i}]`);
    }
}

function validatePhaseDuration(
    entry: EnyoEnergyManagerPhaseDuration,
    fieldName: string,
): void {
    validateEnumValue(entry.phase, EnyoEnergyManagerCyclePhaseEnum, `${fieldName}.phase`);
    validateNonNegativeFiniteNumber(entry.durationMs, `${fieldName}.durationMs`);
}

function validateForecastUsage(
    entry: EnyoEnergyManagerForecastUsage,
    fieldName: string,
): void {
    validateEnumValue(
        entry.forecastType,
        EnyoEnergyManagerForecastTypeEnum,
        `${fieldName}.forecastType`,
    );
    if (entry.applianceId !== undefined) {
        if (typeof entry.applianceId !== 'string' || entry.applianceId.length === 0) {
            throw new EnergyManagerDiagnosticsValidationError(
                `${fieldName}.applianceId must be a non-empty string when provided.`,
            );
        }
    }
    validateNonNegativeFiniteNumber(entry.durationMs, `${fieldName}.durationMs`);
    if (typeof entry.ok !== 'boolean') {
        throw new EnergyManagerDiagnosticsValidationError(
            `${fieldName}.ok must be a boolean.`,
        );
    }
    if (entry.ageSeconds !== undefined) {
        validateNonNegativeFiniteNumber(entry.ageSeconds, `${fieldName}.ageSeconds`);
    }
}

/**
 * Validates an {@link EnyoEnergyManagerInputFreshness} block.
 *
 * @param entry - The block to validate.
 * @param fieldName - Path of the block in the payload, used in error messages.
 */
function validateInputFreshness(
    entry: EnyoEnergyManagerInputFreshness,
    fieldName: string,
): void {
    if (!entry || typeof entry !== 'object') {
        throw new EnergyManagerDiagnosticsValidationError(`${fieldName} must be an object.`);
    }
    if (entry.pricesAgeSeconds !== undefined) {
        validateNonNegativeFiniteNumber(entry.pricesAgeSeconds, `${fieldName}.pricesAgeSeconds`);
    }
    if (entry.pricesKnownUntilIso !== undefined) {
        parseIsoOrThrow(entry.pricesKnownUntilIso, `${fieldName}.pricesKnownUntilIso`);
    }
    const stalest = entry.stalestApplianceState;
    if (stalest !== undefined) {
        if (!stalest || typeof stalest !== 'object') {
            throw new EnergyManagerDiagnosticsValidationError(
                `${fieldName}.stalestApplianceState must be an object when provided.`,
            );
        }
        validateNonEmptyString(stalest.applianceId, `${fieldName}.stalestApplianceState.applianceId`);
        validateNonNegativeFiniteNumber(stalest.ageSeconds, `${fieldName}.stalestApplianceState.ageSeconds`);
    }
}

/**
 * Validates one {@link EnyoEnergyManagerGridLimitation} entry.
 *
 * @param entry - The entry to validate.
 * @param fieldName - Path of the entry in the payload, used in error messages.
 */
function validateGridLimitation(
    entry: EnyoEnergyManagerGridLimitation,
    fieldName: string,
): void {
    if (!entry || typeof entry !== 'object') {
        throw new EnergyManagerDiagnosticsValidationError(`${fieldName} must be an object.`);
    }
    validateEnumValue(entry.type, EnyoGridOperatorLimitTypeEnum, `${fieldName}.type`);
    validateNonNegativeFiniteNumber(entry.limitW, `${fieldName}.limitW`);
    const sinceMs = entry.sinceIso !== undefined ? parseIsoOrThrow(entry.sinceIso, `${fieldName}.sinceIso`) : undefined;
    const untilMs = entry.untilIso !== undefined ? parseIsoOrThrow(entry.untilIso, `${fieldName}.untilIso`) : undefined;
    if (sinceMs !== undefined && untilMs !== undefined && sinceMs > untilMs) {
        throw new EnergyManagerDiagnosticsValidationError(
            `${fieldName}.sinceIso (${entry.sinceIso}) must not be after untilIso (${entry.untilIso}).`,
        );
    }
    if (entry.commandMessageId !== undefined) {
        validateNonEmptyString(entry.commandMessageId, `${fieldName}.commandMessageId`);
    }
}

function validateCommandCount(
    entry: EnyoEnergyManagerCommandCount,
    fieldName: string,
): void {
    validateEnumValue(
        entry.messageType,
        EnyoDataBusMessageEnum,
        `${fieldName}.messageType`,
    );
    validateNonNegativeFiniteInteger(entry.count, `${fieldName}.count`);
}

function validateCommandAcknowledgement(
    entry: EnyoEnergyManagerCommandAcknowledgement,
    fieldName: string,
): void {
    validateEnumValue(
        entry.messageType,
        EnyoDataBusMessageEnum,
        `${fieldName}.messageType`,
    );
    validateNonNegativeFiniteInteger(entry.accepted, `${fieldName}.accepted`);
    validateNonNegativeFiniteInteger(entry.rejected, `${fieldName}.rejected`);
    validateNonNegativeFiniteInteger(entry.notSupported, `${fieldName}.notSupported`);
}

function validateApplianceCount(
    entry: EnyoEnergyManagerApplianceCount,
    fieldName: string,
): void {
    validateEnumValue(
        entry.applianceType,
        EnyoApplianceTypeEnum,
        `${fieldName}.applianceType`,
    );
    validateNonNegativeFiniteInteger(entry.count, `${fieldName}.count`);
}

/**
 * Validates one {@link EnyoEnergyManagerApplianceSteering} entry.
 *
 * @param entry - The entry to validate.
 * @param fieldName - Path of the entry in the payload, used in error messages.
 * @param cycleCompletedAtMs - The cycle's `cycleCompletedAtIso` in epoch milliseconds; `sinceIso` must not be later.
 */
function validateApplianceSteering(
    entry: EnyoEnergyManagerApplianceSteering,
    fieldName: string,
    cycleCompletedAtMs: number,
): void {
    if (!entry || typeof entry !== 'object') {
        throw new EnergyManagerDiagnosticsValidationError(
            `${fieldName} must be an object.`,
        );
    }
    if (typeof entry.applianceId !== 'string' || entry.applianceId.length === 0) {
        throw new EnergyManagerDiagnosticsValidationError(
            `${fieldName}.applianceId must be a non-empty string.`,
        );
    }
    validateEnumValue(
        entry.applianceType,
        EnyoApplianceTypeEnum,
        `${fieldName}.applianceType`,
    );
    validateEnumValue(
        entry.state,
        EnyoEnergyManagerApplianceSteeringStateEnum,
        `${fieldName}.state`,
    );
    if (entry.reasonCode !== undefined) {
        if (typeof entry.reasonCode !== 'string' || !KEBAB_CASE_RE.test(entry.reasonCode)) {
            throw new EnergyManagerDiagnosticsValidationError(
                `${fieldName}.reasonCode must be a non-empty kebab-case string (e.g. 'no-controllable-feature'); got ${JSON.stringify(entry.reasonCode)}.`,
            );
        }
    } else if (entry.state === EnyoEnergyManagerApplianceSteeringStateEnum.Blocked) {
        throw new EnergyManagerDiagnosticsValidationError(
            `${fieldName}.reasonCode is required when state='${entry.state}'.`,
        );
    }
    if (entry.reason !== undefined) {
        if (typeof entry.reason !== 'string' || entry.reason.length === 0) {
            throw new EnergyManagerDiagnosticsValidationError(
                `${fieldName}.reason must be a non-empty string when provided.`,
            );
        }
    }
    if (entry.reasonCodeEnum !== undefined) {
        validateEnumValue(
            entry.reasonCodeEnum,
            EnyoApplianceSteeringReasonCodeEnum,
            `${fieldName}.reasonCodeEnum`,
        );
    }
    if (entry.ownerReason !== undefined) {
        if (!entry.ownerReason || typeof entry.ownerReason !== 'object') {
            throw new EnergyManagerDiagnosticsValidationError(
                `${fieldName}.ownerReason must be an object when provided.`,
            );
        }
        if (entry.ownerReason.type !== EnyoDataBusCommandReasonTypeEnum.ApplianceNotSteerable) {
            throw new EnergyManagerDiagnosticsValidationError(
                `${fieldName}.ownerReason.type must be '${EnyoDataBusCommandReasonTypeEnum.ApplianceNotSteerable}'; got ${JSON.stringify(entry.ownerReason.type)}.`,
            );
        }
        const steeringCode = entry.ownerReason.context?.steering?.code;
        if (steeringCode !== undefined) {
            validateEnumValue(
                steeringCode,
                EnyoApplianceSteeringReasonCodeEnum,
                `${fieldName}.ownerReason.context.steering.code`,
            );
            if (entry.reasonCodeEnum !== undefined && steeringCode !== entry.reasonCodeEnum) {
                throw new EnergyManagerDiagnosticsValidationError(
                    `${fieldName}.ownerReason.context.steering.code ('${steeringCode}') must match reasonCodeEnum ('${entry.reasonCodeEnum}').`,
                );
            }
        }
    }
    const sinceMs = parseIsoOrThrow(entry.sinceIso, `${fieldName}.sinceIso`);
    if (sinceMs > cycleCompletedAtMs) {
        throw new EnergyManagerDiagnosticsValidationError(
            `${fieldName}.sinceIso (${entry.sinceIso}) must not be after cycleCompletedAtIso.`,
        );
    }
}

function validateIssue(entry: EnyoEnergyManagerIssue, fieldName: string): void {
    validateEnumValue(
        entry.severity,
        EnyoEnergyManagerIssueSeverityEnum,
        `${fieldName}.severity`,
    );
    if (typeof entry.code !== 'string' || !KEBAB_CASE_RE.test(entry.code)) {
        throw new EnergyManagerDiagnosticsValidationError(
            `${fieldName}.code must be a non-empty kebab-case string (e.g. 'forecast-fetch-failed'); got ${JSON.stringify(entry.code)}.`,
        );
    }
    if (typeof entry.message !== 'string' || entry.message.length === 0) {
        throw new EnergyManagerDiagnosticsValidationError(
            `${fieldName}.message must be a non-empty string.`,
        );
    }
    if (entry.applianceId !== undefined) {
        if (typeof entry.applianceId !== 'string' || entry.applianceId.length === 0) {
            throw new EnergyManagerDiagnosticsValidationError(
                `${fieldName}.applianceId must be a non-empty string when provided.`,
            );
        }
    }
    if (entry.count !== undefined) {
        validatePositiveInteger(entry.count, `${fieldName}.count`);
    }
}

/** Throws unless `value` is an integer of at least 1. */
function validatePositiveInteger(value: number, fieldName: string): void {
    if (!Number.isInteger(value) || value < 1) {
        throw new EnergyManagerDiagnosticsValidationError(
            `${fieldName}=${value} must be a positive integer.`,
        );
    }
}

/** Throws unless `value` is a non-empty string. */
function validateNonEmptyString(value: unknown, fieldName: string): void {
    if (typeof value !== 'string' || value.length === 0) {
        throw new EnergyManagerDiagnosticsValidationError(
            `${fieldName} must be a non-empty string.`,
        );
    }
}

function validateArray(value: unknown, fieldName: string): asserts value is unknown[] {
    if (!Array.isArray(value)) {
        throw new EnergyManagerDiagnosticsValidationError(
            `${fieldName} must be an array.`,
        );
    }
}

function validateNonNegativeFiniteNumber(value: number, fieldName: string): void {
    if (!Number.isFinite(value) || value < 0) {
        throw new EnergyManagerDiagnosticsValidationError(
            `${fieldName}=${value} must be a finite non-negative number.`,
        );
    }
}

function validateNonNegativeFiniteInteger(value: number, fieldName: string): void {
    if (!Number.isInteger(value) || value < 0) {
        throw new EnergyManagerDiagnosticsValidationError(
            `${fieldName}=${value} must be a non-negative integer.`,
        );
    }
}

function validateEnumValue<E extends Record<string, string>>(
    value: unknown,
    enumObject: E,
    fieldName: string,
): void {
    const allowed = new Set<string>(Object.values(enumObject));
    if (typeof value !== 'string' || !allowed.has(value)) {
        throw new EnergyManagerDiagnosticsValidationError(
            `${fieldName} is invalid: ${JSON.stringify(value)}. Allowed values: ${Array.from(
                allowed,
            ).join(', ')}.`,
        );
    }
}

function parseIsoOrThrow(iso: string, fieldName: string): number {
    if (typeof iso !== 'string') {
        throw new EnergyManagerDiagnosticsValidationError(
            `${fieldName} must be an ISO 8601 string.`,
        );
    }
    const ms = Date.parse(iso);
    if (Number.isNaN(ms)) {
        throw new EnergyManagerDiagnosticsValidationError(
            `${fieldName} is not a valid ISO 8601 timestamp: ${iso}`,
        );
    }
    return ms;
}
