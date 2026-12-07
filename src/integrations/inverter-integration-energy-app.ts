import {IntegrationEnergyApp} from "./integration-energy-app.js";
import {IntegrationCommandResponse, IntegrationEnergyAppOptions} from "./integration-types.js";
import {EnyoApplianceTypeEnum} from "../types/enyo-appliance.js";
import {
    EnyoDataBusGridOperatorPowerLimitationV1,
    EnyoDataBusGridStatusUpdateV1,
    EnyoDataBusInverterValuesV1,
    EnyoDataBusMessageEnum,
    EnyoDataBusSetInverterFeedInLimitV1
} from "../types/enyo-data-bus-value.js";
import {checkInverterFeedInLimitContract} from "../implementations/inverter/pv-control.js";

/**
 * Abstract base class for PV inverter integrations.
 *
 * Subscribes to:
 *  - `SetInverterFeedInLimitV1` — set or clear the grid feed-in power limit.
 *  - `GridOperatorPowerLimitationV1` — §14a EnWG broadcast (handled in base).
 *
 * On the first `SetInverterFeedInLimitV1` per appliance the class checks the
 * published appliance against the command's contract
 * ({@link checkInverterFeedInLimitContract}: `LimitPowerProduction` plus exactly
 * one of `FeedInLimitation` / `PowerLimitation`) and logs a warning when it is
 * not met. The command is handled either way.
 */
export abstract class InverterIntegrationEnergyApp extends IntegrationEnergyApp {
    /** Appliances already checked by {@link warnOnFeedInLimitContract}, so each warns at most once. */
    private readonly feedInLimitContractChecked = new Set<string>();

    /**
     * @param options - Standard integration options.
     */
    protected constructor(options: IntegrationEnergyAppOptions) {
        super(options);
    }

    protected get managedApplianceType(): EnyoApplianceTypeEnum {
        return EnyoApplianceTypeEnum.Inverter;
    }

    protected registerHandlers(): void {
        this.registerCommandHandler<EnyoDataBusSetInverterFeedInLimitV1>(
            EnyoDataBusMessageEnum.SetInverterFeedInLimitV1,
            async (m) => {
                await this.warnOnFeedInLimitContract(m.applianceId);
                return this.handleSetInverterFeedInLimit(m);
            }
        );
    }

    /**
     * Logs a warning, once per appliance, when the inverter does not declare
     * what `SetInverterFeedInLimitV1` requires. Never throws and never blocks
     * the command: an appliance that cannot be read is skipped.
     *
     * @param applianceId - The inverter the command is for.
     */
    private async warnOnFeedInLimitContract(applianceId: string): Promise<void> {
        if (!applianceId || this.feedInLimitContractChecked.has(applianceId)) return;
        this.feedInLimitContractChecked.add(applianceId);
        try {
            const appliance = await this.useAppliances().getById(applianceId);
            if (!appliance) return;
            for (const warning of checkInverterFeedInLimitContract(appliance)) {
                console.warn(`InverterIntegrationEnergyApp: ${warning}`);
            }
        } catch {
            // Reading the appliance is best effort; the command is handled regardless.
        }
    }

    /**
     * Handles a `SetInverterFeedInLimitV1` command. Implementers either set
     * the inverter's limit to `data.feedInLimitW` watts, or lift it when
     * `data.feedInLimitW` is `null` — restoring the device's own default limit
     * (e.g. 60 % or 70 %), not "unlimited".
     *
     * Return `Accepted` only once the limit is written to the device, and
     * `NotSupported` when it cannot be written. Report the limit in force in
     * `EnyoInverterApplianceMetadata.activeProductionLimitationW`. Whether the
     * limit caps export or production is told by the declared
     * `FeedInLimitation` / `PowerLimitation` feature — see
     * `EnyoDataBusSetInverterFeedInLimitV1`.
     */
    protected abstract handleSetInverterFeedInLimit(
        message: EnyoDataBusSetInverterFeedInLimitV1
    ): Promise<IntegrationCommandResponse>;

    /**
     * @inheritDoc
     */
    protected abstract handleGridOperatorPowerLimitation(
        message: EnyoDataBusGridOperatorPowerLimitationV1,
        applianceId: string
    ): Promise<IntegrationCommandResponse>;

    /**
     * Publishes an `InverterValuesUpdateV1` message reporting the inverter's
     * current state, PV power, voltages, and string values.
     */
    public publishInverterValuesUpdate(
        applianceId: string,
        data: EnyoDataBusInverterValuesV1['data']
    ): void {
        const msg: EnyoDataBusInverterValuesV1 = {
            id: this.generateMessageId(),
            type: 'message',
            message: EnyoDataBusMessageEnum.InverterValuesUpdateV1,
            source: this.source,
            applianceId,
            timestampIso: new Date().toISOString(),
            data
        };
        this.useDataBus().sendMessage([msg]);
    }

    /**
     * Publishes a `GridStatusUpdateV1` message reporting whether the site is
     * on grid or off grid (grid outage), as detected by the inverter.
     *
     * Only for inverters declaring the `GridOutageDetection` feature. Call it
     * whenever the detected grid status changes, and once on startup.
     */
    public publishGridStatusUpdate(
        applianceId: string,
        data: EnyoDataBusGridStatusUpdateV1['data']
    ): void {
        const msg: EnyoDataBusGridStatusUpdateV1 = {
            id: this.generateMessageId(),
            type: 'message',
            message: EnyoDataBusMessageEnum.GridStatusUpdateV1,
            source: this.source,
            applianceId,
            timestampIso: new Date().toISOString(),
            resolution: 'dynamic',
            data
        };
        this.useDataBus().sendMessage([msg]);
    }
}
