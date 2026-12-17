import {IntegrationEnergyApp} from "./integration-energy-app.js";
import {IntegrationCommandResponse, IntegrationEnergyAppOptions} from "./integration-types.js";
import {EnyoApplianceTypeEnum} from "../types/enyo-appliance.js";
import {
    EnyoCommandAcknowledgeActionResult,
    EnyoDataBusGridOperatorPowerLimitationV1,
    EnyoDataBusHeatpumpAvailablePowerAnnouncementV1,
    EnyoDataBusHeatpumpControlCancelV3,
    EnyoDataBusHeatpumpControlStatusV3,
    EnyoDataBusHeatpumpControlV3,
    EnyoDataBusHeatpumpFlexibilityAnnouncementV3,
    EnyoDataBusHeatpumpOverheatingV1,
    EnyoDataBusHeatpumpProgramSwitchV3,
    EnyoDataBusVacationStartedV1,
    EnyoDataBusVacationStoppedV1,
    EnyoDataBusSetLegionellaScheduleV1,
    EnyoDataBusSetHeatpumpTimeProgramV1,
    EnyoDataBusLegionellaStatusV1,
    EnyoDataBusHeatpumpTemperaturesV1,
    EnyoDataBusHeatpumpValuesV1,
    EnyoCommandAcknowledgeAnswerEnum,
    EnyoDataBusMessageEnum,
    EnyoDataBusSetHeatpumpAvailablePowerV2,
    EnyoDataBusSetHeatpumpHeatingCurveOffsetV1,
    EnyoDataBusSetHeatpumpRoomTemperatureV1,
    EnyoDataBusCommandReason,
    EnyoHeatpumpControlTargetEnum,
    EnyoHeatpumpFlexibilityOption
} from "../types/enyo-data-bus-value.js";
import {
    heatpumpFlexibilityOfferId,
    validateHeatpumpFlexibilityAnnouncement
} from "../implementations/heatpump/heatpump-flexibility-validators.js";
import {validateHeatpumpTemperatures} from "../implementations/heatpump/heatpump-temperatures-validators.js";
import {
    EnyoHeatpumpApplianceAvailableFeaturesEnum,
    EnyoHeatpumpApplianceMetadata,
    EnyoHeatpumpProgramModeEnum
} from "../types/enyo-heatpump-appliance.js";
import {
    validateHeatpumpControlAction,
    validateHeatpumpHeatingCurveOffset,
    validateHeatpumpProgramSwitch,
    validateVacationStarted,
    validateVacationStopped
} from "../implementations/heatpump/heatpump-control-validators.js";
import {
    HeatpumpControlEndCauseEnum,
    heatpumpControlActionsKey,
    HeatpumpControlSessionTracker
} from "../implementations/heatpump/heatpump-control-session.js";
import {
    applyLegionellaSchedule,
    buildLegionellaStatusMessage,
    validateHeatpumpLegionellaSchedule
} from "../implementations/legionella/legionella-validators.js";
import {validateHeatpumpTimeProgramSchedule} from "../implementations/heatpump/heatpump-time-program-schedule.js";

/** Default validity of a published heatpump flexibility offer, in seconds. */
export const HEATPUMP_FLEXIBILITY_DEFAULT_VALID_FOR_SECONDS = 900;
/** Default interval at which a published heatpump flexibility offer is repeated, in seconds. */
export const HEATPUMP_FLEXIBILITY_DEFAULT_REPEAT_EVERY_SECONDS = 300;

/** Options for {@link HeatpumpIntegrationEnergyApp.publishHeatpumpFlexibility}. */
export interface HeatpumpFlexibilityPublishOptions {
    /**
     * How long each sent offer is valid, in seconds (sets `validUntilIso`).
     * Defaults to {@link HEATPUMP_FLEXIBILITY_DEFAULT_VALID_FOR_SECONDS}.
     */
    validForSeconds?: number;
    /**
     * How often the offer is repeated with a fresh `validUntilIso`, in
     * seconds. Must be shorter than {@link validForSeconds}, so the offer never
     * lapses while it holds. Defaults to
     * {@link HEATPUMP_FLEXIBILITY_DEFAULT_REPEAT_EVERY_SECONDS}.
     */
    repeatEverySeconds?: number;
}

/** The offer the base class keeps publishing for one appliance. */
interface PublishedHeatpumpFlexibility {
    data: EnyoDataBusHeatpumpFlexibilityAnnouncementV3['data'];
    timer?: ReturnType<typeof setInterval>;
}

/**
 * Why {@link HeatpumpIntegrationEnergyApp.handleHeatpumpProgramSwitch} is called.
 */
export enum HeatpumpProgramSwitchCauseEnum {
    /** The energy manager sent a `HeatpumpProgramSwitchV3`. */
    Command = 'command',
    /**
     * A switch to comfort or eco reached its `untilIso` without a newer
     * message; the base class switches the zone back to
     * {@link EnyoHeatpumpProgramModeEnum.Program}.
     */
    Expired = 'expired',
}

/**
 * What {@link HeatpumpIntegrationEnergyApp.handleHeatpumpProgramSwitch} is
 * asked to do: switch one zone of one heatpump to a mode. Already validated
 * against the heatpump's metadata.
 */
export interface HeatpumpProgramSwitchRequest {
    /** The heatpump appliance. */
    applianceId: string;
    /** The kind of zone: a heating circuit's room or a DHW zone. */
    target: EnyoHeatpumpControlTargetEnum.Room | EnyoHeatpumpControlTargetEnum.Dhw;
    /** Index of the heating circuit or DHW zone; omitted for the first (or only) one. */
    index?: number;
    /** The mode to switch to; {@link EnyoHeatpumpProgramModeEnum.Program} returns the zone to its time program. */
    mode: EnyoHeatpumpProgramModeEnum;
    /** When the base class switches the zone back to the program, for `Comfort` / `Eco` from a command. */
    untilIso?: string;
    /** Why the energy manager switched the zone; omitted on expiry. */
    reason?: EnyoDataBusCommandReason;
    /** Whether the energy manager asked for it, or the base class because a switch expired. */
    cause: HeatpumpProgramSwitchCauseEnum;
}

/**
 * Combines the answers of a `HeatpumpControlV3` session — the power and each
 * action — into the session's top-level answer: `Accepted` as soon as one part
 * is accepted, `NotSupported` only when every part is not supported, otherwise
 * `Rejected`.
 *
 * @param answers - The answers of the power (if sent) and of every action.
 * @returns The session's answer. `Accepted` for an empty list.
 */
export function combineHeatpumpControlAnswers(answers: EnyoCommandAcknowledgeAnswerEnum[]): EnyoCommandAcknowledgeAnswerEnum {
    if (answers.length === 0 || answers.includes(EnyoCommandAcknowledgeAnswerEnum.Accepted)) {
        return EnyoCommandAcknowledgeAnswerEnum.Accepted;
    }
    if (answers.every((a) => a === EnyoCommandAcknowledgeAnswerEnum.NotSupported)) {
        return EnyoCommandAcknowledgeAnswerEnum.NotSupported;
    }
    return EnyoCommandAcknowledgeAnswerEnum.Rejected;
}

/**
 * Abstract base class for heatpump integrations.
 *
 * Subscribes to:
 *  - `HeatpumpControlV3` — one control session: power, power sources and
 *    "heat now" actions with a validity. Preferred over the deprecated
 *    messages below. Override {@link handleHeatpumpControl} and declare
 *    {@link EnyoHeatpumpApplianceAvailableFeaturesEnum.ControlV3}; answers
 *    `NotSupported` by default. The base class tracks the session's liveness
 *    and calls {@link onHeatpumpControlEnded} when it ends.
 *  - `HeatpumpControlCancelV3` — cancel one `HeatpumpControlV3` session right
 *    away (optional: override {@link handleHeatpumpControlCancel}).
 *  - `HeatpumpProgramSwitchV3` — switch a heating circuit or DHW zone to its
 *    comfort or eco setpoint, or back to its time program (optional: override
 *    {@link handleHeatpumpProgramSwitch} and declare
 *    {@link EnyoHeatpumpApplianceAvailableFeaturesEnum.ProgramSwitch}). The
 *    base class validates it and switches the zone back when `untilIso`
 *    passes.
 *  - `HeatpumpOverheatingV1` — overheating commands (room / buffer tank / DHW).
 *    Deprecated in favour of `HeatpumpControlV3`.
 *  - `HeatpumpAvailablePowerAnnouncementV1` — available power announcements.
 *    Deprecated in favour of `HeatpumpControlV3`.
 *  - `SetHeatpumpAvailablePowerV2` — available power envelope with context.
 *    Deprecated in favour of `HeatpumpControlV3`.
 *  - `SetHeatpumpRoomTemperatureV1` — measured room temperature input
 *    (optional: override {@link handleSetHeatpumpRoomTemperature}; answers
 *    `NotSupported` by default).
 *  - `SetHeatpumpHeatingCurveOffsetV1` — shift a heating circuit's curve
 *    permanently, relative to its initial curve (optional: override
 *    {@link handleHeatpumpHeatingCurveOffset} and declare
 *    {@link EnyoHeatpumpApplianceAvailableFeaturesEnum.HeatingCurveOffset}).
 *    The base class validates it with {@link checkHeatingCurveOffset} first.
 *  - `VacationStartedV1` / `VacationStoppedV1` — the customer is away: heat
 *    with frost protection or lowered and / or pause hot water, then restore
 *    everything (optional: override {@link handleVacationStarted} /
 *    {@link handleVacationStopped} and declare
 *    {@link EnyoHeatpumpApplianceAvailableFeaturesEnum.VacationFrostProtection},
 *    {@link EnyoHeatpumpApplianceAvailableFeaturesEnum.VacationLowered} and / or
 *    {@link EnyoHeatpumpApplianceAvailableFeaturesEnum.VacationHotWaterPause}).
 *    The base class validates them with {@link validateVacationStarted} /
 *    {@link validateVacationStopped} first.
 *  - `SetLegionellaScheduleV1` — move the weekly legionella program of a DHW
 *    zone to another slot, or put the owner's slot back (optional: override
 *    {@link handleLegionellaSchedule} and declare
 *    {@link EnyoHeatpumpApplianceAvailableFeaturesEnum.LegionellaSchedule}).
 *    The base class validates it with
 *    {@link validateHeatpumpLegionellaSchedule} first and, once accepted,
 *    stores the slot as `legionella.energyManagerSlot`
 *    ({@link recordLegionellaSchedule}).
 *  - `SetHeatpumpTimeProgramV1` — write the weekly time program of a heating
 *    circuit or DHW zone into the device, or put the owner's program back
 *    (optional: override {@link handleTimeProgramSchedule} and declare
 *    {@link EnyoHeatpumpApplianceAvailableFeaturesEnum.TimeProgramSchedule}).
 *    The base class validates it with
 *    {@link validateHeatpumpTimeProgramSchedule} first.
 *  - `GridOperatorPowerLimitationV1` — §14a EnWG broadcast (handled in base).
 *
 * Publishes `HeatpumpFlexibilityAnnouncementV3` offers via
 * {@link publishHeatpumpFlexibility} (repeated automatically while they hold)
 * and the progress of control sessions via {@link publishHeatpumpControlStatus},
 * and — optionally, with `LegionellaRunStatus` — the runs of the legionella
 * program via {@link publishLegionellaStatus}.
 *
 * Subclasses implement the `handle*` async methods, returning `Accepted`,
 * `Rejected`, or `NotSupported` to acknowledge the command. The base class
 * sends the matching `CommandAcknowledgeV1` automatically.
 *
 * Every command except the §14a broadcast is addressed to one heat pump. A
 * command for a heat pump that is not this app's (see
 * {@link IntegrationEnergyApp.extractApplianceId}) never reaches a `handle*`
 * method or the validation and metadata reads in front of it, and is not
 * acknowledged.
 *
 * @example
 * ```ts
 * class MyHeatpump extends HeatpumpIntegrationEnergyApp {
 *   constructor(applianceManager: ApplianceManager) {
 *     super({source: EnyoSourceEnum.Device, applianceManager});
 *   }
 *
 *   protected async handleHeatpumpControl(msg) {
 *     const results = await this.checkHeatpumpControlActions(msg);
 *     // ... write setpoints for the accepted actions, fill in applied values
 *     return {answer: combineHeatpumpControlAnswers(results.map((r) => r.answer)), actionResults: results};
 *   }
 *   protected async handleHeatpumpOverheating(msg) {
 *     return {answer: EnyoCommandAcknowledgeAnswerEnum.Accepted};
 *   }
 *   protected async handleHeatpumpAvailablePowerAnnouncement(msg) {
 *     return {answer: EnyoCommandAcknowledgeAnswerEnum.Accepted};
 *   }
 *   protected async handleSetHeatpumpAvailablePower(msg) {
 *     return {answer: EnyoCommandAcknowledgeAnswerEnum.Accepted};
 *   }
 *   protected async handleGridOperatorPowerLimitation(msg, applianceId) {
 *     return {answer: EnyoCommandAcknowledgeAnswerEnum.Accepted};
 *   }
 * }
 * ```
 */
export abstract class HeatpumpIntegrationEnergyApp extends IntegrationEnergyApp {
    private readonly heatpumpFlexibilityOffers = new Map<string, PublishedHeatpumpFlexibility>();
    private readonly heatpumpControlSessions = new HeatpumpControlSessionTracker(
        (applianceId) => void this.notifyHeatpumpControlEnded(applianceId, HeatpumpControlEndCauseEnum.Expired)
    );
    /** Expiry timers of the zones currently switched to comfort or eco, by {@link heatpumpProgramSwitchKey}. */
    private readonly heatpumpProgramSwitchTimers = new Map<string, ReturnType<typeof setTimeout>>();

    /**
     * @param options - Standard integration options (see {@link IntegrationEnergyAppOptions}).
     */
    protected constructor(options: IntegrationEnergyAppOptions) {
        super(options);
    }

    protected get managedApplianceType(): EnyoApplianceTypeEnum {
        return EnyoApplianceTypeEnum.Heatpump;
    }

    protected registerHandlers(): void {
        this.registerCommandHandler<EnyoDataBusHeatpumpOverheatingV1>(
            EnyoDataBusMessageEnum.HeatpumpOverheatingV1,
            (msg) => this.handleHeatpumpOverheating(msg)
        );
        this.registerCommandHandler<EnyoDataBusHeatpumpAvailablePowerAnnouncementV1>(
            EnyoDataBusMessageEnum.HeatpumpAvailablePowerAnnouncementV1,
            (msg) => this.handleHeatpumpAvailablePowerAnnouncement(msg)
        );
        this.registerCommandHandler<EnyoDataBusSetHeatpumpAvailablePowerV2>(
            EnyoDataBusMessageEnum.SetHeatpumpAvailablePowerV2,
            (msg) => this.handleSetHeatpumpAvailablePower(msg)
        );
        this.registerCommandHandler<EnyoDataBusSetHeatpumpRoomTemperatureV1>(
            EnyoDataBusMessageEnum.SetHeatpumpRoomTemperatureV1,
            (msg) => this.handleSetHeatpumpRoomTemperature(msg)
        );
        this.registerCommandHandler<EnyoDataBusHeatpumpControlV3>(
            EnyoDataBusMessageEnum.HeatpumpControlV3,
            (msg) => this.dispatchHeatpumpControl(msg)
        );
        this.registerCommandHandler<EnyoDataBusHeatpumpControlCancelV3>(
            EnyoDataBusMessageEnum.HeatpumpControlCancelV3,
            (msg) => this.dispatchHeatpumpControlCancel(msg)
        );
        this.registerCommandHandler<EnyoDataBusHeatpumpProgramSwitchV3>(
            EnyoDataBusMessageEnum.HeatpumpProgramSwitchV3,
            (msg) => this.dispatchHeatpumpProgramSwitch(msg)
        );
        this.registerCommandHandler<EnyoDataBusSetHeatpumpHeatingCurveOffsetV1>(
            EnyoDataBusMessageEnum.SetHeatpumpHeatingCurveOffsetV1,
            (msg) => this.dispatchHeatpumpHeatingCurveOffset(msg)
        );
        this.registerCommandHandler<EnyoDataBusVacationStartedV1>(
            EnyoDataBusMessageEnum.VacationStartedV1,
            (msg) => this.dispatchVacationStarted(msg)
        );
        this.registerCommandHandler<EnyoDataBusVacationStoppedV1>(
            EnyoDataBusMessageEnum.VacationStoppedV1,
            (msg) => this.dispatchVacationStopped(msg)
        );
        this.registerCommandHandler<EnyoDataBusSetLegionellaScheduleV1>(
            EnyoDataBusMessageEnum.SetLegionellaScheduleV1,
            (msg) => this.dispatchLegionellaSchedule(msg)
        );
        this.registerCommandHandler<EnyoDataBusSetHeatpumpTimeProgramV1>(
            EnyoDataBusMessageEnum.SetHeatpumpTimeProgramV1,
            (msg) => this.dispatchTimeProgramSchedule(msg)
        );
    }

    /**
     * Stops the integration, drops every running `HeatpumpControlV3` session
     * and its expiry timer, drops the expiry timers of program switches, and
     * stops repeating published flexibility offers. The offers already sent
     * lapse at their `validUntilIso`. Zones switched to comfort or eco are not
     * switched back on stop.
     */
    public override stop(): void {
        super.stop();
        this.heatpumpControlSessions.dispose();
        for (const timer of this.heatpumpProgramSwitchTimers.values()) clearTimeout(timer);
        this.heatpumpProgramSwitchTimers.clear();
        for (const offer of this.heatpumpFlexibilityOffers.values()) {
            if (offer.timer !== undefined) clearInterval(offer.timer);
        }
        this.heatpumpFlexibilityOffers.clear();
    }

    /**
     * Publishes this heatpump's flexibility offer as a
     * `HeatpumpFlexibilityAnnouncementV3` and keeps repeating it, with a fresh
     * `validUntilIso` every {@link HeatpumpFlexibilityPublishOptions.repeatEverySeconds},
     * until the next call for the same appliance replaces it. Declare
     * {@link EnyoHeatpumpApplianceAvailableFeaturesEnum.FlexibilityAnnouncementV3}
     * on the appliance.
     *
     * Call it again whenever what is offered changes; measured values
     * (`currentTemperatureC`, `progress`) may be updated the same way without
     * changing the `offerId`. Pass an empty `options` array to withdraw the
     * offer: it is sent once and no longer repeated.
     *
     * The offer is validated with {@link validateHeatpumpFlexibilityAnnouncement}
     * against the heatpump's metadata ({@link resolveHeatpumpMetadata}) before
     * it is sent. It also becomes the offer `HeatpumpControlV3` sessions naming
     * an `offerId` are checked against.
     *
     * @param applianceId - The heatpump making the offer.
     * @param options - One entry per zone that can be raised.
     * @param publishOptions - Validity and repeat interval.
     * @returns The sent `offerId`.
     * @throws {Error} When the offer is invalid, or `repeatEverySeconds` is not
     *   shorter than `validForSeconds`.
     *
     * @example
     * ```ts
     * await this.publishHeatpumpFlexibility('heatpump-1', [{
     *     target: EnyoHeatpumpControlTargetEnum.Dhw,
     *     index: 0,
     *     currentTemperatureC: 47,
     *     setpointC: 50,
     *     maxDeltaK: 10,
     *     heatSources: [{
     *         heatSource: EnyoHeatpumpHeatSourceEnum.Compressor,
     *         power: {minWatt: 800, maxWatt: 2300, stepWatt: 100},
     *         estimatedElectricalKwh: 1.4,
     *     }],
     * }]);
     * ```
     */
    public async publishHeatpumpFlexibility(
        applianceId: string,
        options: EnyoHeatpumpFlexibilityOption[],
        publishOptions: HeatpumpFlexibilityPublishOptions = {}
    ): Promise<string> {
        const validForSeconds = publishOptions.validForSeconds ?? HEATPUMP_FLEXIBILITY_DEFAULT_VALID_FOR_SECONDS;
        const repeatEverySeconds = publishOptions.repeatEverySeconds ?? HEATPUMP_FLEXIBILITY_DEFAULT_REPEAT_EVERY_SECONDS;
        if (!(repeatEverySeconds > 0 && repeatEverySeconds < validForSeconds)) {
            throw new Error(
                `repeatEverySeconds (${repeatEverySeconds}) must be positive and shorter than validForSeconds (${validForSeconds})`
            );
        }

        const offerId = heatpumpFlexibilityOfferId(options);
        const data: EnyoDataBusHeatpumpFlexibilityAnnouncementV3['data'] = {
            offerId,
            validUntilIso: new Date(Date.now() + validForSeconds * 1000).toISOString(),
            options,
        };
        const metadata = await this.resolveHeatpumpMetadata(applianceId);
        const {ok, errors} = validateHeatpumpFlexibilityAnnouncement(data, metadata);
        if (!ok) {
            throw new Error(`Invalid heatpump flexibility offer: ${errors.join('; ')}`);
        }

        const previous = this.heatpumpFlexibilityOffers.get(applianceId);
        if (previous?.timer !== undefined) clearInterval(previous.timer);

        const published: PublishedHeatpumpFlexibility = {data};
        this.heatpumpFlexibilityOffers.set(applianceId, published);
        this.sendHeatpumpFlexibility(applianceId, data);

        if (options.length > 0) {
            published.timer = setInterval(() => {
                published.data = {
                    ...published.data,
                    validUntilIso: new Date(Date.now() + validForSeconds * 1000).toISOString(),
                };
                this.sendHeatpumpFlexibility(applianceId, published.data);
            }, repeatEverySeconds * 1000);
        }
        return offerId;
    }

    /**
     * The flexibility offer this integration currently holds for an
     * appliance — the last one published, if it has options and has not
     * lapsed.
     *
     * @param applianceId - The heatpump appliance.
     * @returns The offer's data, or `undefined`.
     */
    protected currentHeatpumpFlexibility(
        applianceId: string
    ): EnyoDataBusHeatpumpFlexibilityAnnouncementV3['data'] | undefined {
        const data = this.heatpumpFlexibilityOffers.get(applianceId)?.data;
        if (!data || data.options.length === 0 || Date.parse(data.validUntilIso) <= Date.now()) {
            return undefined;
        }
        return data;
    }

    /**
     * Handles a `HeatpumpControlV3` session message. Answers `NotSupported` by
     * default — the energy manager then uses the deprecated messages for this
     * heatpump. Override it, and declare
     * {@link EnyoHeatpumpApplianceAvailableFeaturesEnum.ControlV3}, to support
     * V3.
     *
     * What an implementation must do (see {@link EnyoHeatpumpControlAction}):
     * - Treat each action as **"heat this zone now"**. Answer it `Accepted`
     *   only when the device will actually start heating; a setpoint-only
     *   device needs the new setpoint at least `hysteresisK` above the current
     *   temperature — {@link computeHeatpumpSetpointRaise} does that
     *   arithmetic. If the cap (`maxTemperatureC`) makes that impossible,
     *   answer `Rejected`.
     * - A room action's `deltaK` is Kelvin of room temperature: on an
     *   outdoor-controlled circuit translate it into a heating-curve shift, on a
     *   room-controlled one into a higher room setpoint.
     * - Report what was written in `actionResults` (`appliedTargetTemperatureC`,
     *   `appliedDeltaK`, `appliedHeatingCurveShiftK`), and the progress via
     *   {@link publishHeatpumpControlStatus}.
     * - Repeats arrive about every 10 s with the same `sessionId`; only apply
     *   the actions anew when {@link isHeatpumpControlChanged} says the session
     *   or its actions changed, and just update the power otherwise.
     *
     * {@link checkHeatpumpControlActions} validates every action against the
     * metadata and, when the session names an `offerId`, against the current
     * offer. The base class handles liveness: it rejects a message whose
     * `validUntilIso` is invalid or already past before calling this, and —
     * unless this answers `NotSupported` — tracks the session and calls
     * {@link onHeatpumpControlEnded} when it lapses, is ended by an empty
     * message (which is passed here first, so the device can be reset at
     * once), or is cancelled.
     *
     * @param _message - The control session message.
     * @returns The session's answer with one `actionResults` entry per action;
     *   {@link combineHeatpumpControlAnswers} derives the top-level answer.
     */
    protected async handleHeatpumpControl(
        _message: EnyoDataBusHeatpumpControlV3
    ): Promise<IntegrationCommandResponse> {
        return {
            answer: EnyoCommandAcknowledgeAnswerEnum.NotSupported,
            rejectionReason: 'Heatpump integration does not support HeatpumpControlV3',
        };
    }

    /**
     * Handles a `HeatpumpControlCancelV3` command — called before the base
     * class ends the named session and calls {@link onHeatpumpControlEnded}
     * with {@link HeatpumpControlEndCauseEnum.Cancelled}.
     *
     * The default answers `Accepted` for heatpumps declaring
     * {@link EnyoHeatpumpApplianceAvailableFeaturesEnum.ControlV3} — cancelling
     * is idempotent, so also when the session is no longer running — and
     * `NotSupported` otherwise. Override it when withdrawing the control on the
     * device can fail, and answer `Rejected` then.
     *
     * @param message - The cancel command.
     * @returns `Accepted` once the session is no longer running.
     */
    protected async handleHeatpumpControlCancel(
        message: EnyoDataBusHeatpumpControlCancelV3
    ): Promise<IntegrationCommandResponse> {
        const metadata = await this.resolveHeatpumpMetadata(message.applianceId);
        if (!metadata?.availableFeatures?.includes(EnyoHeatpumpApplianceAvailableFeaturesEnum.ControlV3)) {
            return {
                answer: EnyoCommandAcknowledgeAnswerEnum.NotSupported,
                rejectionReason: 'Heatpump does not declare ControlV3',
            };
        }
        return {answer: EnyoCommandAcknowledgeAnswerEnum.Accepted};
    }

    /**
     * Switches one zone of the heatpump to a mode — for a
     * `HeatpumpProgramSwitchV3` from the energy manager
     * ({@link HeatpumpProgramSwitchCauseEnum.Command}), and back to
     * {@link EnyoHeatpumpProgramModeEnum.Program} when such a switch reached
     * its `untilIso` without a newer message
     * ({@link HeatpumpProgramSwitchCauseEnum.Expired}). Answers `NotSupported`
     * by default. Override it, declare
     * {@link EnyoHeatpumpApplianceAvailableFeaturesEnum.ProgramSwitch}, and
     * list the zone's `supportedProgramModes` to support program switches.
     *
     * What an implementation must do:
     * - `Comfort` / `Eco`: run the zone at the user's comfort or eco setpoint,
     *   regardless of the time program — never a temperature of its own.
     * - `Program`: return the zone to its time program and undo whatever the
     *   switch wrote. Must be idempotent: it is also called when nothing is
     *   switched.
     * - The same mode arrives again about every 15 min as the energy manager
     *   renews the switch; skip the device write when nothing changed.
     *
     * The base class has already validated the request with
     * {@link validateHeatpumpProgramSwitch} and keeps the expiry timer: it is
     * armed when a switch to `Comfort` / `Eco` is answered `Accepted`, renewed
     * by every further accepted switch, and cleared by an accepted `Program`.
     * On expiry the answer is only logged.
     *
     * @param _request - The zone, the mode, and why.
     * @returns `Accepted` once the mode is written, `Rejected` (with
     *   `rejectionReason`) when the zone cannot be switched right now,
     *   `NotSupported` when the integration cannot switch modes.
     */
    protected async handleHeatpumpProgramSwitch(
        _request: HeatpumpProgramSwitchRequest
    ): Promise<IntegrationCommandResponse> {
        return {
            answer: EnyoCommandAcknowledgeAnswerEnum.NotSupported,
            rejectionReason: 'Heatpump integration does not support HeatpumpProgramSwitchV3',
        };
    }

    /**
     * Called when a `HeatpumpControlV3` session ends, with why:
     * {@link HeatpumpControlEndCauseEnum.Expired} (no repeat by
     * `validUntilIso`), {@link HeatpumpControlEndCauseEnum.Ended} (a message with
     * no actions and no power) or {@link HeatpumpControlEndCauseEnum.Cancelled}
     * (`HeatpumpControlCancelV3`). Only for sessions
     * {@link handleHeatpumpControl} did not answer `NotSupported`.
     *
     * Override it to return the heatpump to its own behaviour — restore the
     * setpoints and heating curve written for the session, clear a PV surplus
     * register. The default does nothing.
     *
     * @param _applianceId - The heatpump whose session ended.
     * @param _cause - Why it ended.
     */
    protected async onHeatpumpControlEnded(
        _applianceId: string,
        _cause: HeatpumpControlEndCauseEnum
    ): Promise<void> {
        // Default: nothing to reset.
    }

    /**
     * Whether a `HeatpumpControlV3` message starts a new session or changes the
     * actions of the running one — i.e. whether its actions must be applied
     * anew, rather than only its power updated. Call it from
     * {@link handleHeatpumpControl}; the base class records the message only
     * after that returns.
     *
     * @param message - The control session message.
     * @returns `true` for a new session or changed actions, `false` for a
     *   repeat of the running session.
     */
    protected isHeatpumpControlChanged(message: EnyoDataBusHeatpumpControlV3): boolean {
        const current = this.heatpumpControlSessions.get(message.applianceId);
        return !current
            || current.sessionId !== message.data.sessionId
            || current.actionsKey !== heatpumpControlActionsKey(message.data.actions ?? []);
    }

    /**
     * Validates every action of a `HeatpumpControlV3` session with
     * {@link validateHeatpumpControlAction}: against the heatpump's metadata
     * ({@link resolveHeatpumpMetadata}) and — when the session names an
     * `offerId` — against the current offer from
     * {@link publishHeatpumpFlexibility}.
     *
     * @param message - The control session message.
     * @returns One result per action, in order; `Accepted` for the actions an
     *   implementation may go on to apply.
     */
    protected async checkHeatpumpControlActions(
        message: EnyoDataBusHeatpumpControlV3
    ): Promise<EnyoCommandAcknowledgeActionResult[]> {
        const metadata = await this.resolveHeatpumpMetadata(message.applianceId);
        const offer = message.data.offerId !== undefined
            ? this.currentHeatpumpFlexibility(message.applianceId)
            : undefined;
        return (message.data.actions ?? []).map((action) =>
            validateHeatpumpControlAction(action, metadata, message.data.powerSources, offer)
        );
    }

    /**
     * Publishes a `HeatpumpControlStatusV3` — how the actions of a
     * `HeatpumpControlV3` session are progressing (waiting, running,
     * completed, aborted). Send it whenever an action's state changes, and
     * once more when the session ends.
     *
     * @param applianceId - The heatpump the session runs on.
     * @param status - The session id and one entry per action. See
     *   {@link EnyoDataBusHeatpumpControlStatusV3.data}.
     *
     * @example
     * ```ts
     * this.publishHeatpumpControlStatus('heatpump-1', {
     *     sessionId: 'night-tariff-2026-10-15',
     *     actions: [{
     *         target: EnyoHeatpumpControlTargetEnum.Dhw,
     *         index: 0,
     *         state: EnyoHeatpumpControlActionStateEnum.Running,
     *         currentTemperatureC: 46.5,
     *         appliedTargetTemperatureC: 55,
     *         startedAtIso: '2026-10-15T00:02:00.000Z',
     *     }],
     * });
     * ```
     */
    public publishHeatpumpControlStatus(
        applianceId: string,
        status: EnyoDataBusHeatpumpControlStatusV3['data']
    ): void {
        const message: EnyoDataBusHeatpumpControlStatusV3 = {
            id: this.generateMessageId(),
            type: 'message',
            message: EnyoDataBusMessageEnum.HeatpumpControlStatusV3,
            source: this.source,
            applianceId,
            timestampIso: new Date().toISOString(),
            data: status,
        };
        this.useDataBus().sendMessage([message]);
    }

    /**
     * Publishes a `LegionellaStatusV1` for one run of a hot water zone's
     * legionella program: scheduled, running, completed or failed.
     * **Optional** — only for heatpumps declaring
     * {@link EnyoHeatpumpApplianceAvailableFeaturesEnum.LegionellaRunStatus}.
     * Without it the energy manager assumes a run is done
     * `estimatedDurationMinutes` after its start.
     *
     * Call it on every state change, and with `Scheduled` whenever the slot
     * changes. A device that does not report runs can use
     * {@link LegionellaRunDetector}.
     *
     * @param applianceId - The heatpump.
     * @param status - The run's status.
     * @throws {Error} When the status is invalid ({@link validateLegionellaStatusMessage}).
     *
     * @example
     * ```ts
     * this.publishLegionellaStatus('heatpump-1', {
     *     domesticHotWaterIndex: 0,
     *     state: EnyoLegionellaRunStateEnum.Completed,
     *     slot: {dayOfWeek: 6, timeOfDay: '13:00'},
     *     movedByEnergyManager: true,
     *     startedIso: '2026-11-28T12:00:00.000Z',
     *     completedIso: '2026-11-28T13:20:00.000Z',
     *     reachedTemperatureC: 61,
     * });
     * ```
     */
    public publishLegionellaStatus(applianceId: string, status: EnyoDataBusLegionellaStatusV1['data']): void {
        this.useDataBus().sendMessage([buildLegionellaStatusMessage(applianceId, status, this.source)]);
    }

    /**
     * Reads the heatpump metadata used to validate `HeatpumpControlV3`
     * actions. Defaults to the appliance's stored `heatpump` metadata; override
     * it when the integration keeps fresher values (e.g. the live DHW setpoint).
     *
     * @param applianceId - The heatpump appliance.
     * @returns The metadata, or `undefined` when it cannot be read — actions
     *   are then validated without feature checks.
     */
    protected async resolveHeatpumpMetadata(
        applianceId: string
    ): Promise<EnyoHeatpumpApplianceMetadata | undefined> {
        try {
            const appliance = await this.useAppliances().getById(applianceId);
            return appliance?.heatpump;
        } catch {
            return undefined;
        }
    }

    /**
     * Handles a `HeatpumpOverheatingV1` command. Implementers should drive the
     * physical heatpump to overheat the requested zones (room / buffer tank /
     * DHW) by the configured deltas for the configured durations.
     *
     * @param message - The overheating command.
     * @returns `Accepted` on success, `Rejected` (with `rejectionReason`) when
     *   the heatpump cannot honor the command (e.g. already overheating, in
     *   error state), `NotSupported` when the appliance does not implement
     *   overheating at all.
     */
    protected abstract handleHeatpumpOverheating(
        message: EnyoDataBusHeatpumpOverheatingV1
    ): Promise<IntegrationCommandResponse>;

    /**
     * Handles a `HeatpumpAvailablePowerAnnouncementV1` command. Implementers
     * use the announced power to scale the heatpump's consumption to fit the
     * available envelope.
     *
     * @param message - The available power announcement.
     * @returns `Accepted` when the heatpump will adjust to the announced
     *   power, `Rejected` if it cannot, `NotSupported` if the integration does
     *   not support power announcements.
     * @deprecated Implement {@link handleSetHeatpumpAvailablePower} instead. This
     *   handler remains for the deprecated
     *   {@link EnyoDataBusHeatpumpAvailablePowerAnnouncementV1} during the
     *   transition window.
     */
    protected abstract handleHeatpumpAvailablePowerAnnouncement(
        message: EnyoDataBusHeatpumpAvailablePowerAnnouncementV1
    ): Promise<IntegrationCommandResponse>;

    /**
     * Handles a `SetHeatpumpAvailablePowerV2` command. Implementers use the
     * announced power (`message.data.powerW`) to scale the heatpump's
     * consumption to fit the available envelope, optionally taking the
     * `purpose` (e.g. DHW boost, pre-heating) and `powerSources` (PV / battery /
     * grid) context into account.
     *
     * @param message - The V2 available-power command.
     * @returns `Accepted` when the heatpump will adjust to the announced
     *   power, `Rejected` if it cannot, `NotSupported` if the integration does
     *   not support power announcements.
     */
    protected abstract handleSetHeatpumpAvailablePower(
        message: EnyoDataBusSetHeatpumpAvailablePowerV2
    ): Promise<IntegrationCommandResponse>;

    /**
     * Handles a `SetHeatpumpRoomTemperatureV1` command: writes the measured
     * room temperature (`message.data.roomTemperatureC`) into the heating
     * circuit `message.data.heatingCircuitIndex` of the physical heatpump, for
     * use in its room-temperature control.
     *
     * Override this in integrations whose heatpump declares
     * {@link EnyoHeatpumpApplianceAvailableFeaturesEnum.RoomTemperatureInput}.
     * The default implementation answers `NotSupported`.
     *
     * @param _message - The room temperature command.
     * @returns `Accepted` when the temperature was written, `Rejected` (with
     *   `rejectionReason`) when the heatpump cannot take it right now (e.g.
     *   unknown circuit index), `NotSupported` when the heatpump does not
     *   accept room temperatures as input.
     */
    protected async handleSetHeatpumpRoomTemperature(
        _message: EnyoDataBusSetHeatpumpRoomTemperatureV1
    ): Promise<IntegrationCommandResponse> {
        return {
            answer: EnyoCommandAcknowledgeAnswerEnum.NotSupported,
            rejectionReason: 'Heatpump does not accept room temperatures as input',
        };
    }

    /**
     * Handles a `SetHeatpumpHeatingCurveOffsetV1` command: shifts the heating
     * curve of circuit `message.data.heatingCircuitIndex` so that it lies
     * `message.data.offsetK` Kelvin of flow temperature above (positive) or
     * below (negative) the circuit's initial curve. Answers `NotSupported` by
     * default. Override it, declare
     * {@link EnyoHeatpumpApplianceAvailableFeaturesEnum.HeatingCurveOffset}
     * and publish the circuit's `heatingCurveOffsetRangeK` to support it.
     *
     * What an implementation must do:
     * - Before the first offset other than `0`, remember the curve currently
     *   set on the device with `ApplianceManager.rememberHeatpumpInitialHeatingCurve`
     *   (keeps an already stored one).
     * - Always shift relative to `initialHeatingCurve`, never to the current
     *   curve — the same message may arrive twice.
     * - Convert to the vendor's unit (K of room temperature, steps, …) and
     *   write the curve; answer `Accepted` only once it is written. A device
     *   that shifts only in whole steps declares
     *   `heatingCurveOffsetRangeK.stepK`, converts with `offsetK / stepK`
     *   and reports `activeHeatingCurveOffsetK` as `steps × stepK`.
     * - `offsetK: 0` restores the initial curve exactly, including
     *   vendor-specific parameters, then call
     *   `ApplianceManager.clearHeatpumpInitialHeatingCurve`.
     * - Report the effective shift in K of flow temperature as
     *   `activeHeatingCurveOffsetK`, read back from the device.
     * - Answer `Rejected` (with `rejectionReason`) when the device cannot take
     *   it right now, e.g. it is in a manual mode.
     *
     * The base class has already validated the message with
     * {@link checkHeatingCurveOffset}: the feature is declared, the circuit
     * exists, `offsetK` lies within its range and on its step grid.
     *
     * @param _message - The heating curve offset command.
     * @returns `Accepted` once the shifted curve is written, `Rejected` (with
     *   `rejectionReason`) when it cannot be written right now, `NotSupported`
     *   when the integration cannot shift curves.
     *
     * @example
     * ```ts
     * protected async handleHeatpumpHeatingCurveOffset(message: EnyoDataBusSetHeatpumpHeatingCurveOffsetV1) {
     *     const {heatingCircuitIndex: index, offsetK} = message.data;
     *     if (offsetK !== 0) {
     *         await this.appliances.rememberHeatpumpInitialHeatingCurve(message.applianceId, index, await this.readCurve(index));
     *     }
     *     await this.device.writeCurveShift(index, offsetK / this.flowKPerVendorStep);
     *     if (offsetK === 0) {
     *         await this.appliances.clearHeatpumpInitialHeatingCurve(message.applianceId, index);
     *     } else {
     *         await this.appliances.updateHeatpumpHeatingCircuit(message.applianceId, index, {
     *             activeHeatingCurveOffsetK: await this.readEffectiveShiftK(index),
     *         });
     *     }
     *     return {answer: EnyoCommandAcknowledgeAnswerEnum.Accepted};
     * }
     * ```
     */
    protected async handleHeatpumpHeatingCurveOffset(
        _message: EnyoDataBusSetHeatpumpHeatingCurveOffsetV1
    ): Promise<IntegrationCommandResponse> {
        return {
            answer: EnyoCommandAcknowledgeAnswerEnum.NotSupported,
            rejectionReason: 'Heatpump integration does not support SetHeatpumpHeatingCurveOffsetV1',
        };
    }

    /**
     * Validates a `SetHeatpumpHeatingCurveOffsetV1` with
     * {@link validateHeatpumpHeatingCurveOffset} against the heatpump's
     * metadata ({@link resolveHeatpumpMetadata}): the feature flag, the
     * circuit index and the circuit's `heatingCurveOffsetRangeK`.
     *
     * Called by the base class before {@link handleHeatpumpHeatingCurveOffset};
     * an integration handling the message differently can call it too.
     *
     * @param message - The heating curve offset command.
     * @returns `Accepted` when the command may be applied, otherwise the
     *   answer and reason to send back.
     */
    protected async checkHeatingCurveOffset(
        message: EnyoDataBusSetHeatpumpHeatingCurveOffsetV1
    ): Promise<IntegrationCommandResponse> {
        const metadata = await this.resolveHeatpumpMetadata(message.applianceId);
        return validateHeatpumpHeatingCurveOffset(message.data, metadata);
    }

    /**
     * Handles a `VacationStartedV1` command: the customer is away, so bring the
     * heatpump into the wanted state — heat with frost protection or at a
     * lowered room temperature (`message.data.heatpump.heating`; absent = heat
     * as usual) and pause hot water
     * (`message.data.heatpump.domesticHotWater.pause`). How to realise it is up
     * to the integration; the `battery` part is not meant for heatpumps. Answers `NotSupported` by default. Override
     * it together with {@link handleVacationStopped} and declare the vacation
     * features the device supports
     * ({@link EnyoHeatpumpApplianceAvailableFeaturesEnum.VacationFrostProtection},
     * {@link EnyoHeatpumpApplianceAvailableFeaturesEnum.VacationLowered} with
     * `vacationLoweredRangeC`,
     * {@link EnyoHeatpumpApplianceAvailableFeaturesEnum.VacationHotWaterPause}).
     *
     * What an implementation must do:
     * - Prefer the device's own holiday / absence mode and write
     *   `message.data.returnIso` as its end, so everything ends even when the
     *   app or the energy manager is not running. Without one, write the
     *   setpoints and restore them yourself at `returnIso` if no
     *   `VacationStoppedV1` arrives.
     * - Treat the message as idempotent and as the complete wanted state: the
     *   energy manager re-sends it whenever the wanted state changes and at
     *   least hourly. A message without `heatpump.heating` means heating runs
     *   as usual again (e.g. pre-heating for the return); without
     *   `heatpump.domesticHotWater` or with `pause: false`, hot water is
     *   reheated again.
     * - Keep legionella protection running while hot water is paused.
     * - Answer `Rejected` (with `rejectionReason`) when the state cannot be
     *   written right now, e.g. the device is in a manual mode.
     *
     * The base class has already validated the message with
     * {@link validateVacationStarted}: the data is well-formed, the features
     * for the requested heating mode and hot water pause are declared and a
     * lowered target lies inside `vacationLoweredRangeC`.
     *
     * @param _message - The vacation started command.
     * @returns `Accepted` once the state is written, `Rejected` (with
     *   `rejectionReason`) when it cannot be written right now,
     *   `NotSupported` when the integration does not support vacations.
     *
     * @example
     * ```ts
     * protected async handleVacationStarted(message: EnyoDataBusVacationStartedV1) {
     *     const {heatpump, returnIso} = message.data;
     *     await this.device.writeHolidayMode({
     *         roomSetpointC: heatpump?.heating?.targetTemperatureC,
     *         pauseHotWater: heatpump?.domesticHotWater?.pause ?? false,
     *         endIso: returnIso,
     *     });
     *     return {answer: EnyoCommandAcknowledgeAnswerEnum.Accepted};
     * }
     * ```
     */
    protected async handleVacationStarted(
        _message: EnyoDataBusVacationStartedV1
    ): Promise<IntegrationCommandResponse> {
        return {
            answer: EnyoCommandAcknowledgeAnswerEnum.NotSupported,
            rejectionReason: 'Heatpump integration does not support VacationStartedV1',
        };
    }

    /**
     * Handles a `VacationStoppedV1` command: the vacation is over (return,
     * early return or removed), so restore everything
     * {@link handleVacationStarted} changed and let the heatpump follow its
     * own time program again. Answers `NotSupported` by default; override it
     * together with {@link handleVacationStarted}.
     *
     * An implementation must answer `Accepted` even when nothing runs (e.g.
     * the device already ended its holiday mode at `returnIso`), and
     * `Rejected` (with `rejectionReason`) only when the device cannot be
     * restored right now.
     *
     * The base class has already validated the message with
     * {@link validateVacationStopped}.
     *
     * @param _message - The vacation stopped command.
     * @returns `Accepted` once everything is restored (or nothing ran),
     *   `Rejected` (with `rejectionReason`) when it cannot be restored right
     *   now, `NotSupported` when the integration does not support vacations.
     *
     * @example
     * ```ts
     * protected async handleVacationStopped(_message: EnyoDataBusVacationStoppedV1) {
     *     await this.device.endHolidayMode();
     *     return {answer: EnyoCommandAcknowledgeAnswerEnum.Accepted};
     * }
     * ```
     */
    protected async handleVacationStopped(
        _message: EnyoDataBusVacationStoppedV1
    ): Promise<IntegrationCommandResponse> {
        return {
            answer: EnyoCommandAcknowledgeAnswerEnum.NotSupported,
            rejectionReason: 'Heatpump integration does not support VacationStoppedV1',
        };
    }

    /**
     * Handles a `SetLegionellaScheduleV1` command: write `message.data.slot`
     * as the start of the weekly legionella program of the DHW zone
     * `message.data.domesticHotWaterIndex` (the first zone when omitted).
     * Answers `NotSupported` by default. Override it and declare
     * {@link EnyoHeatpumpApplianceAvailableFeaturesEnum.LegionellaSchedule},
     * and report the zone's
     * {@link EnyoHeatpumpApplianceDomesticHotWater.legionella} with `ownerSlot`
     * and `adjustable`.
     *
     * What an implementation must do:
     * - Write the slot into the device's own program, so the run happens even
     *   when the app or the energy manager is not running. Never start or stop
     *   a run, and never change the temperature.
     * - Keep `legionella.ownerSlot` as it is. After an `Accepted` answer the
     *   base class stores the slot as `activeSlot` and `energyManagerSlot`
     *   (see {@link recordLegionellaSchedule}); call
     *   {@link reconcileLegionellaProgram} whenever you read the slot from
     *   the device, so a change by the owner is noticed.
     * - With `LegionellaRunStatus`, publish {@link publishLegionellaStatus}
     *   `Scheduled` for the new slot.
     * - Treat the message as idempotent: the same slot again is `Accepted`.
     * - Answer `Rejected` (with `rejectionReason`) when the device cannot be
     *   written right now.
     *
     * The base class has already validated the message with
     * {@link validateHeatpumpLegionellaSchedule}: the data is well-formed, the
     * feature is declared, the zone reports a program, the slot keeps the
     * weekday for `TimeOnly` and lies on the `granularityMinutes` grid, and the
     * next run is in the future and does not skip a week.
     *
     * @param _message - The legionella schedule command.
     * @returns `Accepted` once the slot is written, `Rejected` (with
     *   `rejectionReason`) when it cannot be written right now,
     *   `NotSupported` when the integration does not support it.
     *
     * @example
     * ```ts
     * protected async handleLegionellaSchedule(message: EnyoDataBusSetLegionellaScheduleV1) {
     *     const {slot} = message.data;
     *     await this.device.writeLegionellaStart(slot.dayOfWeek, slot.timeOfDay);
     *     return {answer: EnyoCommandAcknowledgeAnswerEnum.Accepted};
     * }
     * ```
     */
    protected async handleLegionellaSchedule(
        _message: EnyoDataBusSetLegionellaScheduleV1
    ): Promise<IntegrationCommandResponse> {
        return {
            answer: EnyoCommandAcknowledgeAnswerEnum.NotSupported,
            rejectionReason: 'Heatpump integration does not support SetLegionellaScheduleV1',
        };
    }

    /**
     * Handles a `SetHeatpumpTimeProgramV1` command: write
     * `message.data.timeProgram` as the weekly time program of the heating
     * circuit (`target: Room`) or DHW zone (`target: Dhw`) with index
     * `message.data.index` (the first zone when omitted). Answers
     * `NotSupported` by default. Override it and declare
     * {@link EnyoHeatpumpApplianceAvailableFeaturesEnum.TimeProgramSchedule},
     * and report the zone's `timeProgram` (with `writeLimits` when the device
     * restricts what can be written).
     *
     * What an implementation must do:
     * - Write the program into the device's own time program, so it holds
     *   even when the app or the energy manager is not running. It replaces
     *   the zone's whole program: `defaultLevel`, `periods` and — when given —
     *   `levelTemperaturesC`; without `levelTemperaturesC` keep the device's
     *   setpoints. Translate it into the device's own format (e.g. per-day
     *   switching times, or comfort windows on a reduced base).
     * - Afterwards report the new program as the zone's `timeProgram` (read
     *   back from the device where possible, e.g. with
     *   `applianceManager.updateHeatpumpHeatingCircuit`). Do not keep the
     *   owner's program yourself: the energy manager remembers it and sends it
     *   back with `restored: true`.
     * - Treat the message as idempotent: the same program again is
     *   `Accepted`.
     * - Answer `Rejected` (with `rejectionReason`) when the device cannot be
     *   written right now (offline, locked, in a manual mode).
     *
     * The base class has already validated the message with
     * {@link validateHeatpumpTimeProgramSchedule}: the data is well-formed,
     * the feature is declared, the zone exists and reports a `timeProgram`,
     * and the program fits its `writeLimits`.
     *
     * @param _message - The time program command.
     * @returns `Accepted` once the program is written, `Rejected` (with
     *   `rejectionReason`) when it cannot be written right now,
     *   `NotSupported` when the integration does not support it.
     *
     * @example
     * ```ts
     * protected async handleTimeProgramSchedule(message: EnyoDataBusSetHeatpumpTimeProgramV1) {
     *     const {target, index = 0, timeProgram} = message.data;
     *     await this.device.writeWeekSchedule(target, index, toDeviceSchedule(timeProgram));
     *     const written = fromDeviceSchedule(await this.device.readWeekSchedule(target, index));
     *     if (target === EnyoHeatpumpControlTargetEnum.Room) {
     *         await this.applianceManager.updateHeatpumpHeatingCircuit(message.applianceId, index, {timeProgram: written});
     *     }
     *     return {answer: EnyoCommandAcknowledgeAnswerEnum.Accepted};
     * }
     * ```
     */
    protected async handleTimeProgramSchedule(
        _message: EnyoDataBusSetHeatpumpTimeProgramV1
    ): Promise<IntegrationCommandResponse> {
        return {
            answer: EnyoCommandAcknowledgeAnswerEnum.NotSupported,
            rejectionReason: 'Heatpump integration does not support SetHeatpumpTimeProgramV1',
        };
    }

    /**
     * @inheritDoc
     */
    protected abstract handleGridOperatorPowerLimitation(
        message: EnyoDataBusGridOperatorPowerLimitationV1,
        applianceId: string
    ): Promise<IntegrationCommandResponse>;

    /**
     * Publishes a `HeatpumpValuesUpdateV1` message reporting the heatpump's
     * current operation mode and energy values to the data bus.
     *
     * @param applianceId - The heatpump appliance ID this update is for.
     * @param values - The values payload (`operationMode` is required).
     */
    public publishHeatpumpValuesUpdate(
        applianceId: string,
        values: EnyoDataBusHeatpumpValuesV1['data']['values']
    ): void {
        const message: EnyoDataBusHeatpumpValuesV1 = {
            id: this.generateMessageId(),
            type: 'message',
            message: EnyoDataBusMessageEnum.HeatpumpValuesUpdateV1,
            source: this.source,
            applianceId,
            timestampIso: new Date().toISOString(),
            data: {values}
        };
        this.useDataBus().sendMessage([message]);
    }

    /**
     * Publishes a `HeatpumpTemperaturesUpdateV1` message with the current
     * temperatures (outdoor, flow / target flow / return, DHW, heating
     * circuits incl. room and per-circuit flow / return, buffer tank).
     *
     * @param applianceId - The heatpump appliance ID this update is for.
     * @param temperatures - Temperature payload — see
     *   {@link EnyoDataBusHeatpumpTemperaturesV1.data}.
     * @throws Error when the payload fails {@link validateHeatpumpTemperatures},
     *   e.g. a heating circuit without any current temperature.
     */
    public publishHeatpumpTemperatures(
        applianceId: string,
        temperatures: EnyoDataBusHeatpumpTemperaturesV1['data']
    ): void {
        const {ok, errors} = validateHeatpumpTemperatures(temperatures);
        if (!ok) {
            throw new Error(`Invalid heatpump temperatures: ${errors.join('; ')}`);
        }
        const message: EnyoDataBusHeatpumpTemperaturesV1 = {
            id: this.generateMessageId(),
            type: 'message',
            message: EnyoDataBusMessageEnum.HeatpumpTemperaturesUpdateV1,
            source: this.source,
            applianceId,
            timestampIso: new Date().toISOString(),
            data: temperatures
        };
        this.useDataBus().sendMessage([message]);
    }

    private sendHeatpumpFlexibility(
        applianceId: string,
        data: EnyoDataBusHeatpumpFlexibilityAnnouncementV3['data']
    ): void {
        const message: EnyoDataBusHeatpumpFlexibilityAnnouncementV3 = {
            id: this.generateMessageId(),
            type: 'message',
            message: EnyoDataBusMessageEnum.HeatpumpFlexibilityAnnouncementV3,
            source: this.source,
            applianceId,
            timestampIso: new Date().toISOString(),
            data,
        };
        this.useDataBus().sendMessage([message]);
    }

    private async endHeatpumpControl(applianceId: string, cause: HeatpumpControlEndCauseEnum): Promise<void> {
        if (this.heatpumpControlSessions.end(applianceId)) {
            await this.notifyHeatpumpControlEnded(applianceId, cause);
        }
    }

    private async notifyHeatpumpControlEnded(applianceId: string, cause: HeatpumpControlEndCauseEnum): Promise<void> {
        try {
            await this.onHeatpumpControlEnded(applianceId, cause);
        } catch (error) {
            console.error(`HeatpumpIntegrationEnergyApp: onHeatpumpControlEnded failed for ${applianceId}`, error);
        }
    }

    private async dispatchHeatpumpControl(
        message: EnyoDataBusHeatpumpControlV3
    ): Promise<IntegrationCommandResponse> {
        const {applianceId, data} = message;
        const actions = data.actions ?? [];
        const rejectAll = (reason: string): IntegrationCommandResponse => ({
            answer: EnyoCommandAcknowledgeAnswerEnum.Rejected,
            rejectionReason: reason,
            actionResults: actions.map((action) => ({
                target: action.target,
                ...(action.index !== undefined ? {index: action.index} : {}),
                answer: EnyoCommandAcknowledgeAnswerEnum.Rejected,
                rejectionReason: reason,
            })),
        });

        const validUntilMs = Date.parse(data.validUntilIso);
        if (!Number.isFinite(validUntilMs)) {
            return rejectAll(`validUntilIso is not an ISO 8601 timestamp: ${data.validUntilIso}`);
        }
        if (validUntilMs <= Date.now()) {
            await this.endHeatpumpControl(applianceId, HeatpumpControlEndCauseEnum.Expired);
            return rejectAll('validUntilIso has already passed');
        }

        const response = await this.handleHeatpumpControl(message);
        if (response.answer === EnyoCommandAcknowledgeAnswerEnum.NotSupported) {
            return response;
        }
        if (actions.length === 0 && data.availablePowerW === undefined) {
            await this.endHeatpumpControl(applianceId, HeatpumpControlEndCauseEnum.Ended);
        } else {
            this.heatpumpControlSessions.track(applianceId, data);
        }
        return response;
    }

    private async dispatchHeatpumpProgramSwitch(
        message: EnyoDataBusHeatpumpProgramSwitchV3
    ): Promise<IntegrationCommandResponse> {
        const {applianceId, data} = message;
        const metadata = await this.resolveHeatpumpMetadata(applianceId);
        const validation = validateHeatpumpProgramSwitch(data, metadata);
        if (validation.answer !== EnyoCommandAcknowledgeAnswerEnum.Accepted) {
            return validation;
        }

        const isOverride = data.mode !== EnyoHeatpumpProgramModeEnum.Program;
        const response = await this.handleHeatpumpProgramSwitch({
            applianceId,
            target: data.target,
            ...(data.index !== undefined ? {index: data.index} : {}),
            mode: data.mode,
            ...(isOverride && data.untilIso !== undefined ? {untilIso: data.untilIso} : {}),
            ...(data.reason !== undefined ? {reason: data.reason} : {}),
            cause: HeatpumpProgramSwitchCauseEnum.Command,
        });
        if (response.answer !== EnyoCommandAcknowledgeAnswerEnum.Accepted) {
            return response;
        }

        const key = heatpumpProgramSwitchKey(applianceId, data.target, data.index);
        const previous = this.heatpumpProgramSwitchTimers.get(key);
        if (previous !== undefined) clearTimeout(previous);
        this.heatpumpProgramSwitchTimers.delete(key);
        if (isOverride) {
            const delayMs = Math.max(0, Date.parse(data.untilIso as string) - Date.now());
            this.heatpumpProgramSwitchTimers.set(key, setTimeout(() => {
                this.heatpumpProgramSwitchTimers.delete(key);
                void this.expireHeatpumpProgramSwitch(applianceId, data.target, data.index);
            }, delayMs));
        }
        return response;
    }

    private async expireHeatpumpProgramSwitch(
        applianceId: string,
        target: HeatpumpProgramSwitchRequest['target'],
        index: number | undefined
    ): Promise<void> {
        try {
            const response = await this.handleHeatpumpProgramSwitch({
                applianceId,
                target,
                ...(index !== undefined ? {index} : {}),
                mode: EnyoHeatpumpProgramModeEnum.Program,
                cause: HeatpumpProgramSwitchCauseEnum.Expired,
            });
            if (response.answer !== EnyoCommandAcknowledgeAnswerEnum.Accepted) {
                console.warn(
                    `HeatpumpIntegrationEnergyApp: switching ${target} ${index ?? 0} of ${applianceId} back to its program ` +
                        `after expiry was answered ${response.answer}: ${response.rejectionReason ?? ''}`
                );
            }
        } catch (error) {
            console.error(`HeatpumpIntegrationEnergyApp: switching ${target} ${index ?? 0} of ${applianceId} back to its program failed`, error);
        }
    }

    private async dispatchHeatpumpHeatingCurveOffset(
        message: EnyoDataBusSetHeatpumpHeatingCurveOffsetV1
    ): Promise<IntegrationCommandResponse> {
        const validation = await this.checkHeatingCurveOffset(message);
        if (validation.answer !== EnyoCommandAcknowledgeAnswerEnum.Accepted) {
            return validation;
        }
        return this.handleHeatpumpHeatingCurveOffset(message);
    }

    /**
     * Validates a `VacationStartedV1` against the metadata, then calls {@link handleVacationStarted}.
     * Only reached for the app's own heat pumps: the base class drops a vacation addressed to a
     * foreign appliance before this runs (see {@link IntegrationEnergyApp.extractApplianceId}), so
     * no foreign metadata is read and no `NotSupported` from the validator cancels another
     * package's vacation.
     */
    private async dispatchVacationStarted(
        message: EnyoDataBusVacationStartedV1
    ): Promise<IntegrationCommandResponse> {
        const metadata = await this.resolveHeatpumpMetadata(message.applianceId);
        const validation = validateVacationStarted(message.data, metadata);
        if (validation.answer !== EnyoCommandAcknowledgeAnswerEnum.Accepted) {
            return validation;
        }
        return this.handleVacationStarted(message);
    }

    /**
     * Validates a `SetLegionellaScheduleV1` against the metadata, then calls
     * {@link handleLegionellaSchedule}. Only reached for the app's own heat
     * pumps (see {@link IntegrationEnergyApp.extractApplianceId}).
     */
    private async dispatchLegionellaSchedule(
        message: EnyoDataBusSetLegionellaScheduleV1
    ): Promise<IntegrationCommandResponse> {
        const metadata = await this.resolveHeatpumpMetadata(message.applianceId);
        const validation = validateHeatpumpLegionellaSchedule(message.data, metadata);
        if (validation.answer !== EnyoCommandAcknowledgeAnswerEnum.Accepted) {
            return validation;
        }
        const response = await this.handleLegionellaSchedule(message);
        if (response.answer === EnyoCommandAcknowledgeAnswerEnum.Accepted) {
            try {
                await this.recordLegionellaSchedule(message);
            } catch {
                // The slot is written on the device; a failed metadata save
                // must not turn the answer into an error. The next
                // reconcileLegionellaProgram() would then treat the slot as
                // the owner's — acceptable, and logged by the app if it wants.
            }
        }
        return response;
    }

    /**
     * Stores an accepted `SetLegionellaScheduleV1` in the heatpump's
     * metadata: the zone's `legionella` becomes
     * {@link applyLegionellaSchedule}`(legionella, message.data)` —
     * `activeSlot` and `energyManagerSlot` are the written slot, or
     * `energyManagerSlot` is cleared when the owner's slot was `restored`.
     * Called by the base class after {@link handleLegionellaSchedule} answered
     * `Accepted`; a failure here does not change the answer.
     *
     * Override it when the app keeps its metadata elsewhere (e.g. writes it
     * through its own `ApplianceManager`).
     *
     * @param message - The accepted command.
     */
    protected async recordLegionellaSchedule(message: EnyoDataBusSetLegionellaScheduleV1): Promise<void> {
        const appliances = this.useAppliances();
        const appliance = await appliances.getById(message.applianceId);
        const zones = appliance?.heatpump?.domesticHotWater;
        if (!appliance || !zones) return;
        const index = message.data.domesticHotWaterIndex;
        const position = index === undefined ? 0 : zones.findIndex((zone) => zone.index === index);
        const zone = zones[position];
        if (!zone?.legionella) return;
        const updatedZones = [...zones];
        updatedZones[position] = {...zone, legionella: applyLegionellaSchedule(zone.legionella, message.data)};
        const {id: _id, ...rest} = appliance;
        await appliances.save({...rest, heatpump: {...appliance.heatpump!, domesticHotWater: updatedZones}}, message.applianceId);
    }

    /**
     * Validates a `SetHeatpumpTimeProgramV1` against the metadata, then calls
     * {@link handleTimeProgramSchedule}; a message that does not pass is
     * answered right away. Only reached for the app's own heat pumps (see
     * {@link IntegrationEnergyApp.extractApplianceId}).
     */
    private async dispatchTimeProgramSchedule(
        message: EnyoDataBusSetHeatpumpTimeProgramV1
    ): Promise<IntegrationCommandResponse> {
        const metadata = await this.resolveHeatpumpMetadata(message.applianceId);
        const validation = validateHeatpumpTimeProgramSchedule(message.data, metadata);
        if (validation.answer !== EnyoCommandAcknowledgeAnswerEnum.Accepted) {
            return validation;
        }
        return this.handleTimeProgramSchedule(message);
    }

    /** Validates a `VacationStoppedV1`, then calls {@link handleVacationStopped}. */
    private async dispatchVacationStopped(
        message: EnyoDataBusVacationStoppedV1
    ): Promise<IntegrationCommandResponse> {
        const validation = validateVacationStopped(message.data);
        if (validation.answer !== EnyoCommandAcknowledgeAnswerEnum.Accepted) {
            return validation;
        }
        return this.handleVacationStopped(message);
    }

    private async dispatchHeatpumpControlCancel(
        message: EnyoDataBusHeatpumpControlCancelV3
    ): Promise<IntegrationCommandResponse> {
        const response = await this.handleHeatpumpControlCancel(message);
        if (response.answer !== EnyoCommandAcknowledgeAnswerEnum.NotSupported
            && this.heatpumpControlSessions.get(message.applianceId)?.sessionId === message.data.sessionId) {
            await this.endHeatpumpControl(message.applianceId, HeatpumpControlEndCauseEnum.Cancelled);
        }
        return response;
    }
}

/**
 * Key of one zone's program-switch timer.
 *
 * @param applianceId - The heatpump appliance.
 * @param target - Room or DHW.
 * @param index - The zone index; omitted counts as `0`.
 * @returns E.g. `heatpump-1|room:0`.
 */
function heatpumpProgramSwitchKey(applianceId: string, target: string, index: number | undefined): string {
    return `${applianceId}|${target}:${index ?? 0}`;
}
