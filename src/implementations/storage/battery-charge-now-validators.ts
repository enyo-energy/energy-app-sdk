import {
    EnyoBatteryChargeNowStateEnum,
    EnyoBatteryChargeNowStopReasonEnum,
    EnyoDataBusRequestBatteryChargeNowV1,
} from '../../types/enyo-data-bus-value.js';
import {EnyoBatteryApplianceMetadata, EnyoBatteryFeature} from '../../types/enyo-battery-appliance.js';

/** Target SoC in percent a `RequestBatteryChargeNowV1` charges to when it names none. */
export const DEFAULT_BATTERY_CHARGE_NOW_TARGET_SOC_PERCENT = 100;

/**
 * Battery features that let an energy manager charge a battery on request. Any
 * one of them is enough: a battery that can be charged from the grid can be
 * charged now, and a {@link EnyoBatteryFeature.GridChargeFullPowerOnly} battery
 * does exactly that, a full charge from the grid.
 *
 * A {@link EnyoBatteryFeature.GridChargeFullPowerOnly} battery only takes
 * requests it can honour; see {@link validateBatteryChargeNowRequest}.
 */
export const BATTERY_CHARGE_NOW_FEATURES: readonly EnyoBatteryFeature[] = [
    EnyoBatteryFeature.ManualCharge,
    EnyoBatteryFeature.GridCharging,
    EnyoBatteryFeature.GridChargeFullPowerOnly,
];

/**
 * Whether a charge-now on this battery, once started, cannot be ended before
 * the battery is full: it declares
 * {@link EnyoBatteryFeature.GridChargeFullPowerOnly} without
 * {@link EnyoBatteryFeature.GridChargeFullPowerStoppable}.
 *
 * Such a battery charges from the grid until 100 % SoC, regardless of the
 * requested target, `maxSoC`, `Auto`, a `CancelBatteryChargeNowV1` or a
 * duration limit. The app should not offer to cancel a running request on it.
 * An energy manager ignores a cancel and applies no duration limit (neither
 * `maxDurationMinutes` nor its own) to such a request, and keeps it `Running`
 * until it ends `Completed` at 100 % SoC.
 *
 * @param metadata - The battery's metadata, if known.
 * @returns `true` when a started charge always runs to 100 % SoC.
 */
export function batteryChargeNowRunsUntilFull(metadata?: EnyoBatteryApplianceMetadata): boolean {
    const features = metadata?.features;
    return features !== undefined
        && features.includes(EnyoBatteryFeature.GridChargeFullPowerOnly)
        && !features.includes(EnyoBatteryFeature.GridChargeFullPowerStoppable);
}

/**
 * Outcome of {@link validateBatteryChargeNowRequest}: whether an energy manager
 * should take a `RequestBatteryChargeNowV1` on, and the target it charges to.
 */
export interface BatteryChargeNowValidationResult {
    /** {@link EnyoBatteryChargeNowStateEnum.Accepted} or {@link EnyoBatteryChargeNowStateEnum.Rejected}. */
    state: EnyoBatteryChargeNowStateEnum.Accepted | EnyoBatteryChargeNowStateEnum.Rejected;
    /** Why the request is rejected. Set exactly when {@link state} is `Rejected`. */
    stopReason?: EnyoBatteryChargeNowStopReasonEnum;
    /**
     * The SoC in percent to charge to, as {@link resolveBatteryChargeNowTargetSoc}
     * resolves it. Absent when the request is malformed.
     */
    effectiveTargetSocPercent?: number;
}

/**
 * Validates a `RequestBatteryChargeNowV1` against the battery's metadata and
 * current state of charge, and returns whether an energy manager should accept
 * it — the answer to publish as the first `BatteryChargeNowStatusV1`.
 *
 * Rules, in order — the first that fails decides:
 * 1. `targetSocPercent`, when given, is a finite number from 1 to 100, and
 *    `maxDurationMinutes`, when given, is a finite positive number
 *    (**InvalidRequest**).
 * 2. The battery's metadata sets `controlAllowed: false`, or lists `features`
 *    without any of {@link BATTERY_CHARGE_NOW_FEATURES} (**ControlNotAllowed**).
 *    A battery without a `features` list is not rejected, since the list is
 *    optional.
 * 3. A {@link EnyoBatteryFeature.GridChargeFullPowerOnly} battery can only
 *    charge from the grid, so a request with `allowGridCharging: false` is
 *    rejected (**ControlNotAllowed**). If it also cannot be stopped early (see
 *    {@link batteryChargeNowRunsUntilFull}), a request with a
 *    `targetSocPercent` below 100 is rejected as well (**ControlNotAllowed**),
 *    since the battery would charge past it to 100 %.
 * 4. The current SoC is at or above the effective target (**AlreadyAtTarget**).
 *
 * Without metadata only rule 1 and, given the SoC, rule 4 are checked. Runtime
 * conditions the metadata cannot tell — the battery being offline, battery
 * control switched off in the energy manager settings, no PV surplus for a
 * battery without grid charging — are left to the energy manager.
 *
 * @param message - The request to validate.
 * @param metadata - The battery's metadata, if known.
 * @param currentSocPercent - The battery's current state of charge in percent, if known.
 * @returns `Accepted` with the effective target when every rule holds, otherwise `Rejected` with the reason.
 */
export function validateBatteryChargeNowRequest(
    message: EnyoDataBusRequestBatteryChargeNowV1,
    metadata?: EnyoBatteryApplianceMetadata,
    currentSocPercent?: number,
): BatteryChargeNowValidationResult {
    const {targetSocPercent, maxDurationMinutes} = message.data;

    const targetValid = targetSocPercent === undefined
        || (Number.isFinite(targetSocPercent) && targetSocPercent >= 1 && targetSocPercent <= 100);
    const durationValid = maxDurationMinutes === undefined
        || (Number.isFinite(maxDurationMinutes) && maxDurationMinutes > 0);
    if (!targetValid || !durationValid) {
        return reject(EnyoBatteryChargeNowStopReasonEnum.InvalidRequest);
    }

    const effectiveTargetSocPercent = resolveBatteryChargeNowTargetSoc(targetSocPercent, metadata);

    if (metadata) {
        const features = metadata.features;
        const cannotChargeOnRequest = features !== undefined
            && !BATTERY_CHARGE_NOW_FEATURES.some((feature) => features.includes(feature));
        if (metadata.controlAllowed === false || cannotChargeOnRequest) {
            return reject(EnyoBatteryChargeNowStopReasonEnum.ControlNotAllowed, effectiveTargetSocPercent);
        }

        const gridChargeOnly = features?.includes(EnyoBatteryFeature.GridChargeFullPowerOnly) === true;
        const targetBelowFull = targetSocPercent !== undefined && targetSocPercent < 100;
        if ((gridChargeOnly && message.data.allowGridCharging === false)
            || (batteryChargeNowRunsUntilFull(metadata) && targetBelowFull)) {
            return reject(EnyoBatteryChargeNowStopReasonEnum.ControlNotAllowed, effectiveTargetSocPercent);
        }
    }

    if (currentSocPercent !== undefined && Number.isFinite(currentSocPercent)
        && currentSocPercent >= effectiveTargetSocPercent) {
        return reject(EnyoBatteryChargeNowStopReasonEnum.AlreadyAtTarget, effectiveTargetSocPercent);
    }

    return {state: EnyoBatteryChargeNowStateEnum.Accepted, effectiveTargetSocPercent};
}

/**
 * The SoC in percent a `RequestBatteryChargeNowV1` actually charges to: the
 * requested target (default {@link DEFAULT_BATTERY_CHARGE_NOW_TARGET_SOC_PERCENT}),
 * lowered to the battery's `maxSoC` when that is lower.
 *
 * For a battery whose charge runs until full (see
 * {@link batteryChargeNowRunsUntilFull}) it is always 100, regardless of the
 * request and `maxSoC`, because that is where the battery stops.
 *
 * @param targetSocPercent - The request's `targetSocPercent`, if given.
 * @param metadata - The battery's metadata, if known.
 * @returns The effective target SoC in percent.
 */
export function resolveBatteryChargeNowTargetSoc(
    targetSocPercent: number | undefined,
    metadata?: EnyoBatteryApplianceMetadata,
): number {
    if (batteryChargeNowRunsUntilFull(metadata)) {
        return 100;
    }
    const requested = targetSocPercent ?? DEFAULT_BATTERY_CHARGE_NOW_TARGET_SOC_PERCENT;
    const maxSoC = metadata?.maxSoC;
    return maxSoC !== undefined && Number.isFinite(maxSoC) ? Math.min(requested, maxSoC) : requested;
}

/**
 * Builds a rejected {@link BatteryChargeNowValidationResult}.
 *
 * @param stopReason - Why the request is rejected.
 * @param effectiveTargetSocPercent - The effective target, when it could be resolved.
 * @returns The rejected result.
 */
function reject(
    stopReason: EnyoBatteryChargeNowStopReasonEnum,
    effectiveTargetSocPercent?: number,
): BatteryChargeNowValidationResult {
    return {state: EnyoBatteryChargeNowStateEnum.Rejected, stopReason, effectiveTargetSocPercent};
}
