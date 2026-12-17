import type {EnyoLegionellaProgramMetadata} from './enyo-legionella.js';

export enum EnyoHeatpumpApplianceAvailableFeaturesEnum {
    /** If the heatpump is capable of domestic hot water*/
    DomesticHotWater = 'DomesticHotWater',
    /** If the heatpump has a heating rod*/
    HeatingRod = 'HeatingRod',
    /** If the heating rod of the heatpump can be actively controlled (steered) by the energy manager */
    HeatingRodControllable = 'HeatingRodControllable',
    /** If the heatpump supports room overheating via heating circuits */
    RoomOverheating = 'RoomOverheating',
    /** If the heatpump supports buffer tank overheating */
    BufferTankOverheating = 'BufferTankOverheating',
    /** If the heatpump supports domestic hot water overheating */
    DomesticHotWaterOverheating = 'DomesticHotWaterOverheating',
    /**
     * If the heatpump supports available power announcements
     * @deprecated Goes with {@link EnyoDataBusSetHeatpumpAvailablePowerV2}. For
     * {@link EnyoDataBusHeatpumpControlV3}, declare {@link PvSurplusSignal}.
     */
    AvailablePowerAnnouncement = 'AvailablePowerAnnouncement',
    /** If the heatpump reports power values (e.g. electrical power consumption in watts) */
    Power = 'Power',
    /** If the heatpump is ready for calibration (i.e. has all prerequisites in place to start a calibration run) */
    ReadyForCalibration = 'ReadyForCalibration',
    /** If the heatpump supports cooling (reversible heatpump) */
    Cooling = 'Cooling',
    /**
     * If the heatpump reports the heating curve of at least one heating circuit
     * ({@link EnyoHeatpumpApplianceHeatingCircuit.heatingCurve}).
     */
    HeatingCurve = 'HeatingCurve',
    /**
     * If the heatpump reports the time program (weekly schedule) of at least one
     * heating circuit or domestic-hot-water zone
     * ({@link EnyoHeatpumpApplianceHeatingCircuit.timeProgram},
     * {@link EnyoHeatpumpApplianceDomesticHotWater.timeProgram}).
     */
    TimeProgram = 'TimeProgram',
    /**
     * If the heatpump reports actual (measured) room temperatures for its
     * heating circuits, via `heatingCircuits[].roomTemperatureC` of
     * {@link EnyoDataBusHeatpumpTemperaturesV1}.
     */
    RoomTemperature = 'RoomTemperature',
    /**
     * If the heatpump accepts measured room temperatures as an input for its
     * room-temperature control, written into it by the energy manager via
     * {@link EnyoDataBusSetHeatpumpRoomTemperatureV1}. Typically used to feed a
     * room sensor that is not wired to the heatpump (see
     * {@link EnyoHeatpumpApplianceHeatingCircuit.roomTemperatureSensor}).
     */
    RoomTemperatureInput = 'RoomTemperatureInput',
    /**
     * If the heatpump reports flow (supply) temperatures — its own and/or per
     * heating circuit — via {@link EnyoDataBusHeatpumpTemperaturesV1}.
     */
    FlowTemperature = 'FlowTemperature',
    /**
     * If the heatpump reports return temperatures — its own and/or per heating
     * circuit — via {@link EnyoDataBusHeatpumpTemperaturesV1}.
     */
    ReturnTemperature = 'ReturnTemperature',
    /**
     * If the heatpump takes `availablePowerW` of
     * {@link EnyoDataBusHeatpumpControlV3} as a PV surplus signal (e.g. Lambda
     * register 102). Supersedes {@link AvailablePowerAnnouncement}.
     */
    PvSurplusSignal = 'PvSurplusSignal',
    /**
     * If the heatpump's app handles {@link EnyoDataBusHeatpumpControlV3}
     * (and {@link EnyoDataBusHeatpumpControlCancelV3}) and reports progress via
     * {@link EnyoDataBusHeatpumpControlStatusV3}. The energy manager sends V3
     * only to heatpumps declaring it, and the deprecated
     * {@link EnyoDataBusSetHeatpumpAvailablePowerV2} /
     * {@link EnyoDataBusHeatpumpOverheatingV1} to all others — no probing, no
     * waiting for a missing acknowledgment.
     *
     * Declare it only when the app overrides
     * `HeatpumpIntegrationEnergyApp.handleHeatpumpControl`. Actions are only
     * actionable for targets whose overheating feature is declared too.
     */
    ControlV3 = 'ControlV3',
    /**
     * If the heatpump publishes {@link EnyoDataBusHeatpumpFlexibilityAnnouncementV3}
     * — per zone, how far it can be raised right now, with which heat source at
     * what power, and until when. The energy manager then plans from these
     * offers instead of deriving the headroom from metadata, and prefers them
     * over the generic flexibility announcements V1 / V2. Without it, the
     * energy manager keeps its own model.
     *
     * Offers are only actionable for targets whose overheating feature is
     * declared too ({@link DomesticHotWaterOverheating},
     * {@link BufferTankOverheating}, {@link RoomOverheating}), and heating-rod
     * offers need {@link HeatingRodControllable}.
     */
    FlexibilityAnnouncementV3 = 'FlexibilityAnnouncementV3',
    /**
     * If the heatpump's app handles {@link EnyoDataBusHeatpumpProgramSwitchV3}:
     * the energy manager can switch a heating circuit or DHW zone to its
     * comfort or eco setpoint regardless of the time program, and back to the
     * program. The energy manager sends it only to heatpumps declaring this
     * feature.
     *
     * Declare it only when the app overrides
     * `HeatpumpIntegrationEnergyApp.handleHeatpumpProgramSwitch`, and list per
     * zone which modes can be switched to in
     * {@link EnyoHeatpumpApplianceHeatingCircuit.supportedProgramModes} /
     * {@link EnyoHeatpumpApplianceDomesticHotWater.supportedProgramModes}.
     *
     * **Not for rate-limited control paths.** A switch lasts at most
     * {@link HEATPUMP_PROGRAM_SWITCH_MAX_MINUTES} minutes, so the energy
     * manager re-sends it about every 15 minutes for as long as it should
     * hold. An integration whose control path is rate-limited (e.g. a vendor
     * cloud with a daily request quota) should not declare this feature;
     * offer {@link TimeProgramSchedule} for lasting changes instead.
     */
    ProgramSwitch = 'ProgramSwitch',
    /**
     * If the heatpump's app can shift the heating curve of a heating circuit
     * permanently and in parallel via
     * {@link EnyoDataBusSetHeatpumpHeatingCurveOffsetV1}, remembers the curve
     * that was set before the first shift
     * ({@link EnyoHeatpumpApplianceHeatingCircuit.initialHeatingCurve}) and can
     * restore it exactly. The energy manager sends the message only to
     * heatpumps declaring this feature.
     *
     * Declare it only when the app overrides
     * `HeatpumpIntegrationEnergyApp.handleHeatpumpHeatingCurveOffset`, and state
     * per circuit the allowed range in
     * {@link EnyoHeatpumpApplianceHeatingCircuit.heatingCurveOffsetRangeK}.
     */
    HeatingCurveOffset = 'HeatingCurveOffset',
    /**
     * If the heatpump's app handles {@link EnyoDataBusVacationStartedV1} with
     * `heatpump.heating.mode` {@link EnyoVacationHeatingEnum.FrostProtection}: while the
     * customer is away, the device only keeps the house from freezing, with
     * its own frost protection (≈ {@link VACATION_FROST_PROTECTION_C}).
     *
     * Declare it only when the app overrides
     * `HeatpumpIntegrationEnergyApp.handleVacationStarted` /
     * `handleVacationStopped`. Without any vacation feature the energy manager
     * falls back to eco via {@link EnyoDataBusHeatpumpProgramSwitchV3}.
     */
    VacationFrostProtection = 'VacationFrostProtection',
    /**
     * If the heatpump's app handles {@link EnyoDataBusVacationStartedV1} with
     * `heatpump.heating.mode` {@link EnyoVacationHeatingEnum.Lowered}: while the
     * customer is away, the device holds all its circuits at a lowered room
     * temperature.
     *
     * Declare it only when the app overrides
     * `HeatpumpIntegrationEnergyApp.handleVacationStarted` /
     * `handleVacationStopped`, and state the setpoints it can hold in
     * {@link EnyoHeatpumpApplianceMetadata.vacationLoweredRangeC} (required
     * with this feature).
     */
    VacationLowered = 'VacationLowered',
    /**
     * If the heatpump's app handles {@link EnyoDataBusVacationStartedV1} with
     * `heatpump.domesticHotWater.pause: true`: while the customer is away, hot water is not
     * reheated.
     *
     * Declare it only when the app overrides
     * `HeatpumpIntegrationEnergyApp.handleVacationStarted` /
     * `handleVacationStopped`, and **only if legionella protection keeps
     * running** during the pause.
     */
    VacationHotWaterPause = 'VacationHotWaterPause',
    /**
     * If the heatpump's app can write the start of the weekly legionella
     * program of a domestic-hot-water zone via
     * {@link EnyoDataBusSetLegionellaScheduleV1} — so the energy manager can
     * move it to a time with solar power or cheaper electricity.
     *
     * Declare it only when the app overrides
     * `HeatpumpIntegrationEnergyApp.handleLegionellaSchedule`, and report per
     * zone {@link EnyoHeatpumpApplianceDomesticHotWater.legionella} with
     * `ownerSlot` and `adjustable`. Without the feature, a zone reporting
     * `legionella` still gets recommendations the customer carries out on the
     * device.
     */
    LegionellaSchedule = 'LegionellaSchedule',
    /**
     * If the heatpump's app publishes {@link EnyoDataBusLegionellaStatusV1}
     * for every run of the legionella program (scheduled, running, completed,
     * failed). Optional: without it the energy manager assumes a run is done
     * `estimatedDurationMinutes` after its start, and the app shows no run
     * progress.
     */
    LegionellaRunStatus = 'LegionellaRunStatus',
    /**
     * If the heatpump's app can write the weekly time program of a heating
     * circuit or domestic-hot-water zone via
     * {@link EnyoDataBusSetHeatpumpTimeProgramV1}. A general-purpose
     * capability: whenever the energy manager changes a zone's weekly schedule
     * for a lasting time, it writes it into the device's own program, which
     * then holds without the energy manager running — e.g. a removed night
     * setback ({@link EnyoHeatpumpNightSetbackHoldEnum.TimeProgram}), an eco
     * window in the fixed expensive hours of a time-variable tariff, or a DHW
     * charge window moved to cheap or sunny hours.
     *
     * Also the way to offer lasting changes for integrations that should not
     * declare {@link ProgramSwitch} because their control path is rate-limited
     * (e.g. a vendor cloud with a daily request quota): one write holds for
     * days, where a program switch is re-sent every 15 minutes.
     *
     * Declare it only when the app overrides
     * `HeatpumpIntegrationEnergyApp.handleTimeProgramSchedule`, and report
     * the zone's {@link EnyoHeatpumpApplianceHeatingCircuit.timeProgram} /
     * {@link EnyoHeatpumpApplianceDomesticHotWater.timeProgram} (with
     * {@link EnyoHeatpumpTimeProgram.writeLimits} when the device restricts
     * what can be written). A zone without a reported `timeProgram` is never
     * written.
     */
    TimeProgramSchedule = 'TimeProgramSchedule',
}

/**
 * The current operating state of a heatpump.
 */
export enum EnyoHeatpumpApplianceModeEnum {
    /** The heatpump is idle (not actively heating, cooling, or producing hot water) */
    Idle = 'Idle',
    /** The heatpump is actively heating */
    Heating = 'Heating',
    /** The heatpump is actively cooling (reversible heatpumps only) */
    Cooling = 'Cooling',
    /** The heatpump is actively producing domestic hot water */
    DomesticHotWater = 'DomesticHotWater',
    /** The heatpump is running in emergency operation */
    EmergencyOperation = 'EmergencyOperation',
}

/**
 * Describes how an enyo Hub physically/logically connects to the heatpump.
 * Used by hosts and energy managers to reason about the integration's
 * capabilities (e.g. SG-Ready offers only coarse 4-state control while an API
 * connection typically exposes fine-grained read/write access).
 */
export enum EnyoHeatpumpApplianceConnectionTypeEnum {
    /** Connected via the SG-Ready interface (two relay inputs, four states) */
    SgReady = 'sg-ready',
    /** Connected via a vendor or local API (e.g. REST, Modbus, EEBus) */
    Api = 'api',
}

/**
 * What an SG Ready relay of a heatpump installation acts on
 * ({@link EnyoHeatpumpApplianceSgReadyRelay.function}).
 *
 * Installations often wire more than one SG Ready input — e.g. one for space
 * heating and one for domestic hot water — so the energy manager can raise one
 * without the other.
 */
export enum EnyoHeatpumpSgReadyFunctionEnum {
    /** Heats the heating buffer tank ({@link EnyoHeatpumpApplianceMetadata.bufferTanks}). */
    BufferTank = 'buffer-tank',
    /** Heats domestic hot water with the electric heating rod of the DHW tank. */
    DhwHeatingRod = 'dhw-heating-rod',
    /** Heats domestic hot water with the heatpump's compressor. */
    DhwHeatpump = 'dhw-heatpump',
    /** Space heating of a heating circuit. */
    Heating = 'heating',
    /**
     * The §14a EnWG dimming input: while the relay is active, the heat pump
     * draws at most {@link EnyoHeatpumpApplianceSgReadyRelay.limitKw}.
     *
     * Not an SG Ready input — it has one contact and no zone, so a relay with
     * this function takes no {@link EnyoHeatpumpApplianceSgReadyRelay.zoneIndex}
     * and no {@link EnyoHeatpumpApplianceSgReadyRelay.supportedStates}. The
     * heat pump counterpart of the wallbox's
     * `EnyoChargerContactRelayFunctionEnum.PowerReduction`.
     */
    PowerReduction = 'power-reduction',
}

/**
 * The four operating states of an SG Ready input, numbered 1–4 by the SG Ready
 * label of the Bundesverband Wärmepumpe.
 */
export enum EnyoHeatpumpSgReadyStateEnum {
    /** State 1 (contacts 1:0): operation blocked, e.g. by the grid operator. */
    Blocked = 'blocked',
    /** State 2 (contacts 0:0): normal operation; the heatpump follows its own control. */
    Normal = 'normal',
    /** State 3 (contacts 0:1): switch-on recommended; the heatpump raises its setpoints. */
    Recommended = 'recommended',
    /** State 4 (contacts 1:1): switch-on forced; the heatpump runs at its maximum setpoints. */
    Forced = 'forced',
}

/**
 * One SG Ready input of a heatpump installation — the two relay contacts that
 * switch the four {@link EnyoHeatpumpSgReadyStateEnum | SG Ready states} — and
 * what it acts on. Declared in {@link EnyoHeatpumpApplianceMetadata.sgReadyRelays}.
 *
 * An input wired with only one contact can switch only two states; declare
 * them in {@link supportedStates}, e.g. `[Normal, Recommended]`.
 *
 * @example
 * ```typescript
 * sgReadyRelays: [
 *     {index: 0, function: EnyoHeatpumpSgReadyFunctionEnum.Heating, zoneIndex: 0, name: 'K1/K2'},
 *     {index: 1, function: EnyoHeatpumpSgReadyFunctionEnum.DhwHeatpump, zoneIndex: 0, name: 'K3/K4'},
 *     {
 *         index: 2,
 *         function: EnyoHeatpumpSgReadyFunctionEnum.DhwHeatingRod,
 *         supportedStates: [EnyoHeatpumpSgReadyStateEnum.Normal, EnyoHeatpumpSgReadyStateEnum.Forced]
 *     },
 *     {index: 3, function: EnyoHeatpumpSgReadyFunctionEnum.PowerReduction, limitKw: 4.2, name: 'EVU'}
 * ]
 * ```
 */
export interface EnyoHeatpumpApplianceSgReadyRelay {
    /**
     * Zero-based index of this relay, unique within the heatpump. Stable for as
     * long as the wiring stays the same, so commands and readings can refer to
     * the relay by it.
     */
    index: number;
    /** What the relay acts on. */
    function: EnyoHeatpumpSgReadyFunctionEnum;
    /**
     * The zone the relay acts on: the {@link EnyoHeatpumpApplianceHeatingCircuit.index}
     * for {@link EnyoHeatpumpSgReadyFunctionEnum.Heating}, the
     * {@link EnyoHeatpumpApplianceBufferTank.index} for
     * {@link EnyoHeatpumpSgReadyFunctionEnum.BufferTank}, the
     * {@link EnyoHeatpumpApplianceDomesticHotWater.index} for the DHW
     * functions. Omit for the first (or only) zone. Not allowed on
     * {@link EnyoHeatpumpSgReadyFunctionEnum.PowerReduction}.
     */
    zoneIndex?: number;
    /** Optional label for installers and the UI, e.g. the terminal names `'K1/K2'`. */
    name?: string;
    /**
     * The SG Ready states this relay can switch. Omit when all four are wired.
     * Not allowed on {@link EnyoHeatpumpSgReadyFunctionEnum.PowerReduction}.
     */
    supportedStates?: EnyoHeatpumpSgReadyStateEnum[];
    /**
     * For {@link EnyoHeatpumpSgReadyFunctionEnum.PowerReduction}: the power in
     * kW the heat pump draws at most while the relay is active. Required
     * there, not allowed on other functions.
     */
    limitKw?: number;
    /**
     * For {@link EnyoHeatpumpSgReadyFunctionEnum.PowerReduction}: `true` when
     * the input acts while the contact is **open** (a normally closed input).
     * Defaults to `false`: closing the contact makes the relay active.
     */
    activeWhenOpen?: boolean;
    /**
     * For {@link EnyoHeatpumpSgReadyFunctionEnum.PowerReduction}: whether the
     * dimming input is currently active, when the heat pump's own app switches
     * it and knows its state (e.g. over Modbus). Omit with {@link applianceId}:
     * the state is read from the dry contact. Not allowed on the SG Ready
     * functions, which report {@link activeState}.
     */
    active?: boolean;
    /**
     * The state the relay is currently in, when known. Must be one of
     * {@link supportedStates}. Not allowed on
     * {@link EnyoHeatpumpSgReadyFunctionEnum.PowerReduction}, which reports
     * {@link active} instead.
     */
    activeState?: EnyoHeatpumpSgReadyStateEnum;
    /**
     * Set when the relay belongs to another energy app, e.g. a Shelly on the
     * SG Ready input of a heat pump integrated through the vendor cloud: the
     * `id` of that app's {@link EnyoApplianceTypeEnum.DryContact} appliance.
     * It must be a `DryContact` — no other appliance type, smart plugs
     * included, can be linked. The energy manager then switches it with
     * {@link EnyoDataBusSetDryContactSwitchV1} and reads the relay's state from
     * that appliance instead of {@link activeState}: `Closed` is `recommended`
     * when {@link supportedStates} lists it, otherwise `forced`; `Open` is
     * `normal`. Set {@link supportedStates} explicitly on such an entry, e.g.
     * `[normal, recommended]`; one that lists no raising state is not switched.
     * On a {@link EnyoHeatpumpSgReadyFunctionEnum.PowerReduction} relay the
     * state is read as active or inactive instead, honouring
     * {@link activeWhenOpen}.
     *
     * Only the energy app that owns the relay appliance adds, changes and
     * removes such an entry, by saving the heat pump with `useAppliances().save()`. The enyo
     * platform keeps the entry when the heat pump's own app saves the heat pump
     * again without it, and moves it to a free {@link index} if that app now
     * uses its index.
     */
    applianceId?: string;
}

/**
 * Additional heating devices that can be attached to / combined with a
 * heatpump installation.
 */
export enum EnyoHeatpumpApplianceAdditionalDeviceEnum {
    /** An electric heating rod (immersion heater) is present in the installation */
    HeatingRod = 'HeatingRod',
    /** A solar thermal system is present in the installation */
    SolarThermal = 'SolarThermal',
}

/**
 * Describes how the heating rod of a heatpump installation is used.
 * Consumers (UI, energy manager) use this to decide whether the heating rod is
 * the sole heat source or only assists the compressor.
 */
export enum EnyoHeatpumpApplianceHeatingRodUsageEnum {
    /** The heating rod is the only heat source used (no compressor support) */
    OnlyHeatingRot = 'OnlyHeatingRot',
    /** The heating rod is used in addition to the compressor to further increase the temperature */
    HeatingRodForTemperatureIncrease = 'HeatingRodForTemperatureIncrease',
}

/**
 * How the installation stores thermal energy — which is what decides whether a
 * buffer-tank entry and a domestic-hot-water entry describe two separate
 * vessels or one shared one.
 *
 * A **combi storage** (Kombispeicher) is a single cylinder that serves both the
 * heating buffer and domestic hot water, typically as a tank-in-tank or with an
 * internal DHW coil. It is reported as one
 * {@link EnyoHeatpumpApplianceBufferTank} *and* one
 * {@link EnyoHeatpumpApplianceDomesticHotWater} entry sharing the same `index`,
 * because both functions have their own setpoint and their own temperature —
 * but the two entries are backed by the same water.
 */
export enum EnyoHeatpumpApplianceStorageTypeEnum {
    /** No thermal store — the heatpump feeds the heating circuits directly. */
    None = 'None',
    /**
     * A dedicated buffer tank and a dedicated domestic-hot-water cylinder, each
     * its own physical vessel. This is the default: an omitted
     * {@link EnyoHeatpumpApplianceMetadata.storageType} means `SeparateTanks`.
     */
    SeparateTanks = 'SeparateTanks',
    /**
     * One combi storage serving both the heating buffer and domestic hot water.
     *
     * Consumers must not treat the buffer and DHW entries as independent energy
     * stores: their {@link EnyoHeatpumpApplianceBufferTank.whPerDegreeCelsius}
     * and {@link EnyoHeatpumpApplianceDomesticHotWater.whPerDegreeCelsius}
     * describe overlapping volume, so summing them overstates how much surplus
     * the installation can absorb, and overheating one zone moves the other.
     */
    CombiStorage = 'CombiStorage',
}

/**
 * The type of heat emitter connected to a heating circuit. Influences the
 * flow temperatures the circuit operates at (floor heating typically runs at
 * lower temperatures than radiators).
 */
export enum EnyoHeatpumpApplianceHeatingCircuitTypeEnum {
    /** The heating circuit supplies radiators */
    Radiators = 'Radiators',
    /** The heating circuit supplies underfloor (floor) heating */
    FloorHeating = 'FloorHeating',
}

/**
 * One point of a heating (or cooling) curve: the target flow temperature the
 * heatpump aims for at a given outdoor temperature.
 */
export interface EnyoHeatpumpApplianceHeatingCurvePoint {
    /** Outdoor temperature in °C */
    outdoorTemperatureC: number;
    /** Target flow (supply) temperature in °C at that outdoor temperature */
    flowTemperatureC: number;
}

/**
 * The heating curve (Heizkurve) of a heating circuit: which flow temperature the
 * heatpump targets for a given outdoor temperature.
 *
 * Vendors parametrise their curves differently — the same "slope 1.2, shift
 * +2 K" produces different flow temperatures on different brands — so the
 * vendor-neutral representation is {@link points}: the integration samples its
 * device's curve into outdoor → flow pairs, and consumers interpolate between
 * them. The raw vendor parameters ({@link slope}, {@link parallelShiftK}, …)
 * are kept alongside as informational values, e.g. for showing the user what
 * the installer set on the device.
 *
 * The flow temperature drives the heatpump's efficiency (COP), so the curve is
 * what lets an EMS estimate how expensive heating will be at a forecast outdoor
 * temperature and how much headroom a pre-heating run has.
 *
 * Use {@link validateHeatpumpHeatingCurve} to check a curve before publishing it.
 */
export interface EnyoHeatpumpApplianceHeatingCurve {
    /**
     * The curve as outdoor → target flow temperature pairs, sorted by strictly
     * increasing {@link EnyoHeatpumpApplianceHeatingCurvePoint.outdoorTemperatureC}.
     * At least two points are required.
     *
     * Consumers interpolate linearly between neighbouring points and clamp to
     * the first / last point outside the covered range. Sample densely enough
     * to capture a curved vendor formula (e.g. every 5 K from -20 °C to 20 °C).
     */
    points: EnyoHeatpumpApplianceHeatingCurvePoint[];
    /**
     * Raw vendor slope (Steilheit / Neigung) as shown on the device.
     * Informational only — its meaning differs between vendors; use
     * {@link points} for calculations.
     */
    slope?: number;
    /**
     * Raw vendor parallel shift (Niveau / Parallelverschiebung) of the curve in
     * Kelvin, as shown on the device. Informational only — use {@link points}
     * for calculations.
     */
    parallelShiftK?: number;
    /**
     * Room temperature in °C the curve is designed for. Some vendors shift the
     * whole curve when the room setpoint changes; this states the setpoint the
     * reported {@link points} correspond to.
     */
    referenceRoomTemperatureC?: number;
    /** Lower bound in °C the heatpump clamps the computed flow temperature to */
    minFlowTemperatureC?: number;
    /** Upper bound in °C the heatpump clamps the computed flow temperature to */
    maxFlowTemperatureC?: number;
    /**
     * Optional cooling curve of reversible heatpumps, in the same
     * representation as {@link points} (sorted by strictly increasing outdoor
     * temperature, at least two points). Only meaningful when the heatpump
     * supports {@link EnyoHeatpumpApplianceAvailableFeaturesEnum.Cooling}.
     */
    coolingPoints?: EnyoHeatpumpApplianceHeatingCurvePoint[];
    /** When the curve was last read from the device, as epoch milliseconds */
    updatedAtMs?: number;
}

/**
 * Operating level a time program switches a heating circuit or DHW zone to.
 */
export enum EnyoHeatpumpTimeProgramLevelEnum {
    /** Normal comfort setpoint (e.g. day temperature, regular DHW temperature) */
    Comfort = 'Comfort',
    /** Reduced / eco setpoint (e.g. night setback) */
    Reduced = 'Reduced',
    /** Heating or DHW production is switched off (frost protection only) */
    Off = 'Off',
    /** Raised setpoint above comfort (e.g. DHW boost or legionella run) */
    Boost = 'Boost',
}

/**
 * The mode {@link EnyoDataBusHeatpumpProgramSwitchV3} switches a heating
 * circuit or DHW zone to.
 *
 * {@link Comfort} and {@link Eco} use the user's own setpoints — the energy
 * manager chooses only *which* of them applies, never a temperature. They
 * match the time-program levels {@link EnyoHeatpumpTimeProgramLevelEnum.Comfort}
 * and {@link EnyoHeatpumpTimeProgramLevelEnum.Reduced}.
 */
export enum EnyoHeatpumpProgramModeEnum {
    /** Follow the zone's own time program again — ends a switch to {@link Comfort} or {@link Eco}. */
    Program = 'program',
    /** Run at the user's comfort setpoint, regardless of the time program. */
    Comfort = 'comfort',
    /** Run at the user's eco / reduced setpoint, regardless of the time program. */
    Eco = 'eco',
}

/**
 * The modes a zone can be switched *to* with
 * {@link EnyoDataBusHeatpumpProgramSwitchV3} — every
 * {@link EnyoHeatpumpProgramModeEnum} except
 * {@link EnyoHeatpumpProgramModeEnum.Program}, which is always possible.
 */
export type EnyoHeatpumpOverrideProgramMode =
    | EnyoHeatpumpProgramModeEnum.Comfort
    | EnyoHeatpumpProgramModeEnum.Eco;

/**
 * One switching period of a {@link EnyoHeatpumpTimeProgram}.
 *
 * Times are local wall-clock times of the site in `HH:mm` notation — the way
 * heatpumps store them — not UTC. Consumers convert them to absolute times
 * using the site's timezone.
 */
export interface EnyoHeatpumpTimeProgramPeriod {
    /**
     * Days of the week the period applies to, `0` = Sunday … `6` = Saturday.
     * Must not be empty.
     *
     * For a period that wraps past midnight the day is evaluated against the
     * day the period **starts** — a Friday 22:00–06:00 period covers Friday
     * evening and the early hours of Saturday.
     */
    daysOfWeek: number[];
    /** Inclusive start of the period as local wall-clock time, `HH:mm` */
    startTimeOfDay: string;
    /**
     * Exclusive end of the period as local wall-clock time, `HH:mm`. `'24:00'`
     * marks the end of the day. May be **earlier** than {@link startTimeOfDay},
     * in which case the period wraps past midnight. Must differ from
     * {@link startTimeOfDay}.
     */
    endTimeOfDay: string;
    /** Level the zone runs at during this period */
    level: EnyoHeatpumpTimeProgramLevelEnum;
    /**
     * Explicit setpoint in °C for this period, for devices that store a
     * temperature per period. When omitted, the setpoint follows from
     * {@link EnyoHeatpumpTimeProgram.levelTemperaturesC} for {@link level}.
     */
    targetTemperatureC?: number;
}

/**
 * What a device accepts when its time program is written with
 * {@link EnyoDataBusSetHeatpumpTimeProgramV1}
 * ({@link EnyoHeatpumpTimeProgram.writeLimits}). Every field is optional;
 * an absent field means the device states no limit for it.
 *
 * {@link validateHeatpumpTimeProgramSchedule} answers a program that does not
 * fit `NotSupported`, so the energy manager builds the program within these
 * limits.
 */
export interface EnyoHeatpumpTimeProgramWriteLimits {
    /**
     * The most periods the device can store for one weekday (e.g. `3` for
     * three switching periods per day). A period counts on the day it starts.
     * A positive whole number.
     */
    maxPeriodsPerDay?: number;
    /**
     * The grid the device stores times on, in minutes (e.g. `15` or `30`):
     * every `startTimeOfDay` / `endTimeOfDay` written must be a multiple of it
     * after midnight. A positive whole number.
     */
    granularityMinutes?: number;
    /**
     * The levels the device accepts in periods and as `defaultLevel` (e.g.
     * `[Comfort, Reduced]` for a device without `Off` and `Boost`). Not empty.
     */
    levels?: EnyoHeatpumpTimeProgramLevelEnum[];
    /**
     * Whether {@link EnyoHeatpumpTimeProgram.levelTemperaturesC} can be
     * written. `false` means the setpoints per level stay as the device has
     * them: a write must carry the reported `levelTemperaturesC` unchanged (or
     * none).
     */
    levelTemperaturesWritable?: boolean;
}

/**
 * The weekly time program (Zeitprogramm) of a heating circuit or a
 * domestic-hot-water zone, as configured on the heatpump.
 *
 * Tells the EMS in advance when the heatpump will lower its room setpoint or
 * start charging its DHW tank, so the optimizer can plan around — or with —
 * the device's own schedule instead of reacting to it.
 *
 * Use {@link validateHeatpumpTimeProgram} to check a program before publishing it.
 */
export interface EnyoHeatpumpTimeProgram {
    /** Level the zone runs at outside of every {@link periods} entry */
    defaultLevel: EnyoHeatpumpTimeProgramLevelEnum;
    /**
     * The switching periods. Periods should not overlap on the same day; if
     * they do, consumers should treat the later entry in the array as winning.
     */
    periods: EnyoHeatpumpTimeProgramPeriod[];
    /**
     * Setpoint in °C per level, for devices that work with levels rather than a
     * temperature per period (e.g. `{Comfort: 21, Reduced: 18}`).
     */
    levelTemperaturesC?: Partial<Record<EnyoHeatpumpTimeProgramLevelEnum, number>>;
    /**
     * Whether the zone currently follows this program. `false` means the user
     * switched the zone to a manual / constant mode and the program is stored
     * but not in effect. Omitted means unknown.
     */
    active?: boolean;
    /** When the program was last read from the device, as epoch milliseconds */
    updatedAtMs?: number;
    /**
     * What the device accepts when the program is written with
     * {@link EnyoDataBusSetHeatpumpTimeProgramV1} — only meaningful with
     * {@link EnyoHeatpumpApplianceAvailableFeaturesEnum.TimeProgramSchedule}.
     * Absent means the device states no limit.
     */
    writeLimits?: EnyoHeatpumpTimeProgramWriteLimits;
}

/**
 * Where the room temperature of a heating circuit is measured.
 */
export enum EnyoHeatpumpRoomTemperatureSourceEnum {
    /** No room temperature is measured — the circuit runs purely on its heating curve */
    None = 'None',
    /** Measured by the heatpump's own room unit / sensor wired to the heatpump */
    Internal = 'Internal',
    /**
     * Measured by a separate temperature sensor known to enyo (see
     * {@link EnyoHeatpumpApplianceHeatingCircuit.roomTemperatureSensor}). If
     * the heatpump supports
     * {@link EnyoHeatpumpApplianceAvailableFeaturesEnum.RoomTemperatureInput},
     * the energy manager can forward the readings to it.
     */
    External = 'External',
}

/**
 * What a heating circuit's control steers by — independent of where the room
 * temperature is measured ({@link EnyoHeatpumpRoomTemperatureSourceEnum}).
 */
export enum EnyoHeatpumpHeatingControlReferenceEnum {
    /**
     * Weather-compensated: the flow temperature follows the outdoor
     * temperature along the heating curve. Raising the room setpoint shifts the
     * curve rather than closing a room-temperature loop.
     */
    Outdoor = 'Outdoor',
    /**
     * Room-controlled: the circuit regulates on the measured room temperature.
     * A room overheating then shows up directly as a higher room temperature.
     */
    Room = 'Room',
}

/**
 * Reference to a single sensor of a
 * {@link EnyoApplianceTypeEnum.TemperatureSensor} appliance.
 */
export interface EnyoHeatpumpRoomTemperatureSensorReference {
    /** ID of the temperature sensor appliance */
    applianceId: string;
    /** ID of the sensor within that appliance ({@link EnyoTemperatureSensor.id}) */
    sensorId: string;
}

/**
 * How far the energy manager lowers a heating curve at most, in Kelvin of flow
 * temperature — the same for every circuit, the customer does not choose it.
 * A device whose {@link EnyoHeatpumpApplianceHeatingCircuit.heatingCurveOffsetRangeK}
 * allows less caps it further. It starts with a first drop — larger for
 * radiators than for a floor, which answers slowly ({@link EnyoHeatpumpApplianceHeatingCircuit.type})
 * — and tunes from there.
 */
export const HEATPUMP_CURVE_OPTIMIZATION_MAX_LOWERING_K = 5;

/**
 * The target temperature of a room whose customer has not set one, in °C
 * ({@link EnyoRoom.targetTemperatureC}).
 */
export const HEATPUMP_CURVE_OPTIMIZATION_DEFAULT_TARGET_C = 21;

/**
 * The range of {@link EnyoDataBusSetHeatpumpHeatingCurveOffsetV1.data}
 * `offsetK` a heating circuit accepts, in Kelvin of flow temperature relative
 * to its {@link EnyoHeatpumpApplianceHeatingCircuit.initialHeatingCurve}.
 * Must contain `0`.
 */
export interface EnyoHeatpumpHeatingCurveOffsetRange {
    /** Lowest accepted offset in K (≤ 0), e.g. `-5`. A multiple of {@link stepK} when that is set. */
    minK: number;
    /** Highest accepted offset in K (≥ 0), e.g. `5`. A multiple of {@link stepK} when that is set. */
    maxK: number;
    /**
     * The step grid of the device in Kelvin of flow temperature, for devices
     * that shift the curve only in whole steps (e.g. `2.5` when one step of
     * the device's curve offset moves the flow temperature by about 2.5 K).
     * Omitted means the device takes any offset.
     *
     * When set:
     * - The energy manager sends only multiples of `stepK` — round with
     *   `roundHeatingCurveOffsetToStep()`. An offset off the grid is answered
     *   `Rejected`, so a sender that does not round gets an answer instead of
     *   waiting for a change that never comes.
     * - The integration converts with exactly this value (`offsetK / stepK`
     *   device steps) and reports
     *   {@link EnyoHeatpumpApplianceHeatingCircuit.activeHeatingCurveOffsetK}
     *   as `steps × stepK`, so it matches what was sent.
     *
     * Where the effect of a step varies (e.g. 2.5–3 K depending on the
     * outdoor temperature), declare the smaller value: the energy manager
     * then never lowers further than it planned.
     */
    stepK?: number;
}

/**
 * The room setpoints in °C a heatpump can hold for all its circuits while the
 * customer is away ({@link EnyoVacationHeatingEnum.Lowered}), see
 * {@link EnyoHeatpumpApplianceMetadata.vacationLoweredRangeC}.
 */
export interface EnyoHeatpumpVacationLoweredRange {
    /** Lowest setpoint the heatpump can hold in °C, e.g. `5` */
    minC: number;
    /** Highest setpoint the heatpump can hold in °C, e.g. `20` */
    maxC: number;
}

/**
 * What the customer chose for the room-temperature based optimisation of one
 * heating circuit's heating curve: the energy manager lowers the curve as far
 * as possible without any of the circuit's rooms falling below its own target,
 * using {@link EnyoDataBusSetHeatpumpHeatingCurveOffsetV1}.
 *
 * **Customer-owned.** Set in the enyo app, never by an integration: the host
 * keeps the customer's value whenever an integration saves the appliance.
 * Integrations and the energy manager only read it.
 */
export interface EnyoHeatpumpHeatingCurveOptimizationSettings {
    /**
     * Whether the customer turned the optimisation on. Off by default — the
     * energy manager changes the curve only after the customer actively agreed.
     * Turning it off makes the energy manager restore the initial curve
     * (`offsetK: 0`).
     *
     * An energy manager declaring
     * {@link EnergyManagerFeatureEnum.HeatpumpRecommendations} does not read
     * this field: for it, the mode of
     * {@link EnyoHeatpumpControlAreaEnum.HeatingCurve} in
     * {@link EnyoHeatpumpApplianceMetadata.controlModes} decides. The host
     * keeps it in sync for older energy managers as
     * `mode === `{@link EnyoHeatpumpControlModeEnum.Auto} (see
     * {@link deriveHeatpumpCurveOptimizationEnabled}) — not `mode !== Off`,
     * since an older energy manager would otherwise lower the curve on a heat
     * pump the customer only wants recommendations for.
     */
    enabled: boolean;
    /**
     * IDs of the rooms ({@link EnyoRoom.id}) this circuit heats — chosen by the
     * customer, whether or not a room has a temperature sensor. Read the rooms
     * with {@link EnergyAppRoom.getRoomsById} (or {@link curveOptimizationRooms}),
     * and {@link EnergyAppRoomTemperatures} gives their measured temperatures.
     * Every room counts, whatever its thermostat: the room furthest below its
     * target decides how low the curve may go; rooms without a sensor are left
     * out, and without any room that has one the optimisation cannot run. The
     * curve is lowered by at most {@link HEATPUMP_CURVE_OPTIMIZATION_MAX_LOWERING_K}.
     *
     * Stays the setup the curve needs under
     * {@link EnyoHeatpumpApplianceMetadata.controlModes} too: in
     * {@link EnyoHeatpumpControlModeEnum.Recommend} and
     * {@link EnyoHeatpumpControlModeEnum.Auto} alike the energy manager judges
     * the curve by these rooms.
     */
    roomIds?: string[];
}

/**
 * An area of a heat pump the energy manager can control, each with its own
 * {@link EnyoHeatpumpControlModeEnum | mode} chosen by the customer in
 * {@link EnyoHeatpumpApplianceMetadata.controlModes}.
 *
 * Which areas a heat pump offers follows from its features — see
 * {@link heatpumpControlAreas} and {@link availableHeatpumpControlModes}.
 */
export enum EnyoHeatpumpControlAreaEnum {
    /**
     * Hot water from solar power: the domestic-hot-water boost on PV surplus,
     * announcing the surplus to the heat pump
     * ({@link EnyoHeatpumpApplianceAvailableFeaturesEnum.PvSurplusSignal} /
     * {@link EnyoHeatpumpApplianceAvailableFeaturesEnum.AvailablePowerAnnouncement}),
     * and the heat pump's heating rod via `heatSource` on slots paid for with
     * solar power. The heating rod has no area of its own.
     */
    SolarHotWater = 'solar-hot-water',
    /**
     * Heating optimised for electricity cost: pre-heating (buffer tank, rooms,
     * available power) before heating starts, when that is cheaper or more
     * efficient, and eco in expensive hours via
     * {@link EnyoDataBusHeatpumpProgramSwitchV3}.
     *
     * Eco in expensive hours runs only when this area is
     * {@link EnyoHeatpumpControlModeEnum.Auto} **and**
     * {@link EnergyManagerSettingValues.heatpumpEcoModeInExpensiveTimes} is on.
     * Eco produces no recommendations.
     */
    CostOptimizedHeating = 'cost-optimized-heating',
    /**
     * The heating curve: lowering the curve of a heating circuit as far as its
     * rooms allow, via {@link EnyoDataBusSetHeatpumpHeatingCurveOffsetV1}. The
     * rooms are set up in
     * {@link EnyoHeatpumpApplianceHeatingCircuit.curveOptimization}.
     *
     * In `Recommend` it also carries the
     * {@link EnyoHeatpumpRecommendationTypeEnum.NightSetbackRemoval}: taking out
     * a circuit's night setback (its
     * {@link EnyoHeatpumpApplianceHeatingCircuit.timeProgram}), either by
     * writing the program without the setback via
     * {@link EnyoDataBusSetHeatpumpTimeProgramV1} or by holding the circuit on
     * comfort via {@link EnyoDataBusHeatpumpProgramSwitchV3} (see
     * {@link EnyoHeatpumpNightSetbackHoldEnum}). A night setback works against
     * the curve optimisation — it judges the curve by the rooms, and the
     * setback with its morning recovery spoils that and costs electricity — so
     * it is always offered for a circuit with `curveOptimization` rooms and a
     * night setback that can be held, and once accepted it stays until the
     * customer resets it. On the hand-over to `Auto` a written program stays
     * on the device, while a comfort hold is dropped and the curve
     * optimisation holds comfort itself.
     */
    HeatingCurve = 'heating-curve',
    /**
     * The weekly legionella program: moving its slot (e.g. Saturday 01:00) to
     * a time with solar power or cheaper electricity. Only the weekday and / or
     * time change, never the temperature or the weekly rhythm. Offered when a
     * domestic-hot-water zone reports
     * {@link EnyoHeatpumpApplianceDomesticHotWater.legionella}; `Auto` needs
     * {@link EnyoHeatpumpApplianceAvailableFeaturesEnum.LegionellaSchedule}.
     *
     * Also the only area of a heating rod
     * ({@link EnyoHeatingRodApplianceMetadata.controlModes}). Its default is
     * always {@link EnyoHeatpumpControlModeEnum.Recommend}: a hygiene setting
     * is not moved without the customer choosing `Auto`. Handled only by an
     * energy manager declaring
     * {@link EnergyManagerFeatureEnum.LegionellaProgram}.
     */
    LegionellaProgram = 'legionella-program',
}

/**
 * How the energy manager treats one {@link EnyoHeatpumpControlAreaEnum | area}
 * of a heat pump.
 */
export enum EnyoHeatpumpControlModeEnum {
    /** The heat pump runs as set on the device. The energy manager neither controls nor recommends anything. */
    Off = 'off',
    /**
     * The heat pump runs as set on the device. The energy manager still
     * computes and proposes changes via
     * {@link EnyoDataBusHeatpumpRecommendationsV1}; the customer decides. The
     * default for new customers.
     */
    Recommend = 'recommend',
    /** The energy manager controls this area itself. */
    Auto = 'auto',
}

/**
 * The customer's mode per {@link EnyoHeatpumpControlAreaEnum | area} — see
 * {@link EnyoHeatpumpApplianceMetadata.controlModes}. A missing area falls back
 * to its default ({@link resolveHeatpumpControlModes}).
 */
export type EnyoHeatpumpControlModes = Partial<Record<EnyoHeatpumpControlAreaEnum, EnyoHeatpumpControlModeEnum>>;

/**
 * A mode an integration may register as the default of an area:
 * {@link EnyoHeatpumpControlModeEnum.Off} or
 * {@link EnyoHeatpumpControlModeEnum.Recommend}. Never
 * {@link EnyoHeatpumpControlModeEnum.Auto} — letting the energy manager steer
 * the device is the customer's choice alone.
 */
export type EnyoHeatpumpControlModeDefault = EnyoHeatpumpControlModeEnum.Off | EnyoHeatpumpControlModeEnum.Recommend;

/**
 * The integration's default mode per {@link EnyoHeatpumpControlAreaEnum | area}
 * — see {@link EnyoHeatpumpApplianceMetadata.controlModeDefaults}.
 */
export type EnyoHeatpumpControlModeDefaults = Partial<Record<EnyoHeatpumpControlAreaEnum, EnyoHeatpumpControlModeDefault>>;

/**
 * A domestic-hot-water zone of the installation.
 *
 * In a combi installation
 * ({@link EnyoHeatpumpApplianceStorageTypeEnum.CombiStorage}) this describes the
 * DHW half of the shared cylinder, and the {@link EnyoHeatpumpApplianceBufferTank}
 * with the same {@link index} describes the buffer half of that same vessel.
 */
export interface EnyoHeatpumpApplianceDomesticHotWater {
    /**
     * Zero-based index of this DHW zone. Under
     * {@link EnyoHeatpumpApplianceStorageTypeEnum.CombiStorage} it also links
     * this zone to the buffer-tank entry sharing the same physical tank.
     */
    index: number;
    tankSizeLiter?: number;
    /**
     * Thermal energy required to raise this tank's temperature by 1 K, in
     * watt-hours per Kelvin (Wh/K).
     *
     * Turns a temperature band into an amount of storable energy: overheating
     * the tank from 50 °C to 60 °C absorbs `10 * whPerDegreeCelsius` watt-hours.
     * That is what lets an EMS weigh the tank against a battery when deciding
     * where to put PV surplus, and size an overheating run against
     * {@link maxTemperatureC} rather than guessing.
     *
     * For pure water the theoretical figure is ~1.163 Wh/(L·K), so a 300 L tank
     * sits near 350 Wh/K. Report the value that reflects the real installation
     * where it is known or measured — stratification, the usable share of the
     * volume and standing losses all pull it away from the ideal, and a value
     * derived from a calibration run beats one derived from
     * {@link tankSizeLiter}.
     *
     * This is **thermal** energy in the tank, not electricity drawn from the
     * grid. Divide by the heatpump's COP at the time to get the electrical
     * input; for a resistive heating rod the two are effectively equal (see
     * {@link EnyoHeatingRodApplianceMetadata.whPerDegreeCelsius}).
     */
    whPerDegreeCelsius?: number;
    targetTemperatureC: number;
    hysteresisK?: number;
    /**
     * Maximum temperature (in °C) the domestic hot water tank may be heated to.
     * Acts as an upper bound the EMS must not exceed (e.g. when overheating the
     * tank to store surplus energy).
     */
    maxTemperatureC?: number;    /**
     * The weekly time program of this DHW zone (when the tank is charged to
     * which temperature), if the heatpump reports one. See
     * {@link EnyoHeatpumpApplianceAvailableFeaturesEnum.TimeProgram}. With
     * {@link EnyoHeatpumpApplianceAvailableFeaturesEnum.TimeProgramSchedule}
     * the energy manager can write it via
     * {@link EnyoDataBusSetHeatpumpTimeProgramV1}; report the written program
     * here afterwards.
     */
    timeProgram?: EnyoHeatpumpTimeProgram;
    /**
     * The modes {@link EnyoDataBusHeatpumpProgramSwitchV3} can switch this
     * zone to. Switching back to {@link EnyoHeatpumpProgramModeEnum.Program}
     * is always possible and is not listed. Omitted or empty means the zone
     * cannot be switched. Needs
     * {@link EnyoHeatpumpApplianceAvailableFeaturesEnum.ProgramSwitch}.
     */
    supportedProgramModes?: EnyoHeatpumpOverrideProgramMode[];
    /**
     * The setpoint in °C each mode runs this zone at — the user's own comfort
     * and eco temperatures (e.g. `{comfort: 22, eco: 20}`). Lets the energy
     * manager estimate what a switch to eco saves. Read from the device even
     * when it cannot publish a full {@link timeProgram}.
     */
    programModeTemperaturesC?: Partial<Record<EnyoHeatpumpOverrideProgramMode, number>>;
    /**
     * The mode the zone runs in, as last read from the device — so the energy
     * manager notices when the user switched it by hand. Omitted means unknown.
     */
    activeProgramMode?: EnyoHeatpumpProgramModeEnum;
    /**
     * The weekly legionella program of this zone, when the heatpump reports
     * it. Makes the control area
     * {@link EnyoHeatpumpControlAreaEnum.LegionellaProgram} available; with
     * {@link EnyoHeatpumpApplianceAvailableFeaturesEnum.LegionellaSchedule}
     * the energy manager can also move the slot itself.
     */
    legionella?: EnyoLegionellaProgramMetadata;
}

/**
 * A heating buffer tank of the installation.
 *
 * In a combi installation
 * ({@link EnyoHeatpumpApplianceStorageTypeEnum.CombiStorage}) this describes the
 * buffer half of the shared cylinder — see
 * {@link EnyoHeatpumpApplianceMetadata.storageType}.
 */
export interface EnyoHeatpumpApplianceBufferTank {
    /**
     * Zero-based index of this buffer tank. Under
     * {@link EnyoHeatpumpApplianceStorageTypeEnum.CombiStorage} it also links
     * this tank to the DHW entry sharing the same physical vessel.
     */
    index: number;
    tankSizeLiter?: number;
    /**
     * Thermal energy required to raise this buffer tank's temperature by 1 K,
     * in watt-hours per Kelvin (Wh/K).
     *
     * The buffer-tank counterpart of
     * {@link EnyoHeatpumpApplianceDomesticHotWater.whPerDegreeCelsius}, and read
     * the same way: overheating the buffer by 5 K stores
     * `5 * whPerDegreeCelsius` watt-hours of thermal energy. Relevant to any
     * heatpump advertising
     * {@link EnyoHeatpumpApplianceAvailableFeaturesEnum.BufferTankOverheating},
     * which otherwise has no way to say how much energy an overheating run
     * actually absorbs.
     *
     * Thermal energy in the tank, not electrical input — divide by the current
     * COP for the latter.
     */
    whPerDegreeCelsius?: number;
    targetTemperatureC?: number;
    hysteresisK?: number;
}

export interface EnyoHeatpumpApplianceCompressor {
    index: number;
}

export interface EnyoHeatpumpApplianceHeatingCircuit {
    index: number;
    /** Target room temperature setpoint when heating (in °C) */
    targetRoomTemperatureC?: number;
    /** Target room temperature setpoint when cooling (in °C). Only meaningful for cooling-capable heatpumps. */
    targetCoolingRoomTemperatureC?: number;
    /** Type of heat emitter connected to this circuit (e.g. radiators or floor heating) */
    type?: EnyoHeatpumpApplianceHeatingCircuitTypeEnum;
    /** Optional custom name for the heating circuit, defined by the user (e.g. "Ground floor") */
    customName?: string;    /**
     * The heating curve of this circuit, if the heatpump reports it. See
     * {@link EnyoHeatpumpApplianceAvailableFeaturesEnum.HeatingCurve}.
     */
    heatingCurve?: EnyoHeatpumpApplianceHeatingCurve;
    /**
     * The weekly time program of this circuit (comfort / reduced periods), if
     * the heatpump reports it. See
     * {@link EnyoHeatpumpApplianceAvailableFeaturesEnum.TimeProgram}. With
     * {@link EnyoHeatpumpApplianceAvailableFeaturesEnum.TimeProgramSchedule}
     * the energy manager can write it via
     * {@link EnyoDataBusSetHeatpumpTimeProgramV1}; report the written program
     * here afterwards.
     */
    timeProgram?: EnyoHeatpumpTimeProgram;
    /**
     * Where the room temperature of this circuit is measured. Omitted means
     * unknown, not {@link EnyoHeatpumpRoomTemperatureSourceEnum.None}.
     */
    roomTemperatureSource?: EnyoHeatpumpRoomTemperatureSourceEnum;
    /**
     * The enyo temperature sensor measuring this circuit's room. Set together
     * with {@link roomTemperatureSource} =
     * {@link EnyoHeatpumpRoomTemperatureSourceEnum.External}; its readings can
     * be forwarded to the heatpump via
     * {@link EnyoDataBusSetHeatpumpRoomTemperatureV1} when the heatpump supports
     * {@link EnyoHeatpumpApplianceAvailableFeaturesEnum.RoomTemperatureInput}.
     */
    roomTemperatureSensor?: EnyoHeatpumpRoomTemperatureSensorReference;
    /**
     * What this circuit's control steers by — the outdoor temperature (heating
     * curve) or the room temperature. Tells the energy manager how a room
     * action of {@link EnyoDataBusHeatpumpControlV3} will play out.
     *
     * Not the same as {@link roomTemperatureSource}, which says where the room
     * temperature is measured: a circuit can measure the room and still steer
     * by the outdoor temperature. Omitted means unknown.
     */
    heatingControlReference?: EnyoHeatpumpHeatingControlReferenceEnum;
    /**
     * Outdoor temperature in °C above which this circuit stops space heating
     * (Heizgrenze / Sommerabschaltung) — a **setting of the heatpump**, read
     * from the device.
     *
     * Not the same as {@link EnyoHeatpumpApplianceBuildingModel.heatingLimitC},
     * which is learned from how the building behaves. The heatpump acts on its
     * own setting: above it, a room action of
     * {@link EnyoDataBusHeatpumpControlV3} cannot take effect (on e.g. Vaillant
     * it decides whether pre-heating works at all), so the energy manager
     * must not plan one, and the integration answers it `Rejected`. Omitted
     * means unknown.
     */
    heatingCutoffOutdoorTemperatureC?: number;
    /**
     * The modes {@link EnyoDataBusHeatpumpProgramSwitchV3} can switch this
     * zone to. Switching back to {@link EnyoHeatpumpProgramModeEnum.Program}
     * is always possible and is not listed. Omitted or empty means the zone
     * cannot be switched. Needs
     * {@link EnyoHeatpumpApplianceAvailableFeaturesEnum.ProgramSwitch}.
     */
    supportedProgramModes?: EnyoHeatpumpOverrideProgramMode[];
    /**
     * The setpoint in °C each mode runs this zone at — the user's own comfort
     * and eco temperatures (e.g. `{comfort: 22, eco: 20}`). Lets the energy
     * manager estimate what a switch to eco saves. Read from the device even
     * when it cannot publish a full {@link timeProgram}.
     */
    programModeTemperaturesC?: Partial<Record<EnyoHeatpumpOverrideProgramMode, number>>;
    /**
     * The mode the zone runs in, as last read from the device — so the energy
     * manager notices when the user switched it by hand. Omitted means unknown.
     */
    activeProgramMode?: EnyoHeatpumpProgramModeEnum;
    /**
     * The range of `offsetK` this circuit accepts in
     * {@link EnyoDataBusSetHeatpumpHeatingCurveOffsetV1}, in Kelvin of flow
     * temperature. Needs
     * {@link EnyoHeatpumpApplianceAvailableFeaturesEnum.HeatingCurveOffset};
     * without it, every offset other than `0` is rejected.
     */
    heatingCurveOffsetRangeK?: EnyoHeatpumpHeatingCurveOffsetRange;
    /**
     * The offset in Kelvin of flow temperature currently in effect, relative to
     * {@link initialHeatingCurve}, as read back from the device. `0` or omitted
     * means the curve is not shifted.
     *
     * Vendors shift in different units (some in K of room temperature, some in
     * steps); the integration converts and reports the effective flow
     * temperature shift here. The energy manager waits for this value to match
     * what it sent before it changes the offset again. With
     * {@link EnyoHeatpumpHeatingCurveOffsetRange.stepK} report
     * `steps × stepK`, a value on the grid.
     *
     * If the curve read from the device differs from
     * `initialHeatingCurve + activeHeatingCurveOffsetK` by more than 0.5 K at
     * any point (see `isHeatingCurveManuallyChanged`), someone changed it by
     * hand: the integration then stores the read curve as the new
     * {@link initialHeatingCurve}, sets this to `0` and logs it. The energy
     * manager sees the jump to `0` and restarts its controller.
     */
    activeHeatingCurveOffsetK?: number;
    /**
     * The heating curve as it was before the first
     * {@link EnyoDataBusSetHeatpumpHeatingCurveOffsetV1} changed it — what
     * `offsetK: 0` restores. Set and persisted by the integration on the first
     * offset other than `0`, so it survives restarts, updates and offline
     * periods; cleared when the curve is restored. Use
     * `ApplianceManager.rememberHeatpumpInitialHeatingCurve` /
     * `ApplianceManager.clearHeatpumpInitialHeatingCurve`.
     */
    initialHeatingCurve?: EnyoHeatpumpApplianceHeatingCurve;
    /**
     * What the customer chose for the room-temperature based optimisation of
     * this circuit's heating curve. Customer-owned: integrations must not set
     * it, the host keeps the customer's value. Omitted means the optimisation
     * is off.
     *
     * For an energy manager declaring
     * {@link EnergyManagerFeatureEnum.HeatpumpRecommendations}, the mode of
     * {@link EnyoHeatpumpControlAreaEnum.HeatingCurve} in
     * {@link EnyoHeatpumpApplianceMetadata.controlModes} decides what happens
     * to the curve; {@link EnyoHeatpumpHeatingCurveOptimizationSettings.roomIds}
     * stays the setup it needs.
     */
    curveOptimization?: EnyoHeatpumpHeatingCurveOptimizationSettings;
}

/**
 * The fitted thermal model of the building the heatpump heats.
 *
 * Produced by observing the installation rather than read from the device: an
 * app derives the coefficients from measured outdoor temperature, room
 * temperature and heat output over time, so the figures describe *this* house
 * as it actually behaves, not its design values. They are what lets an EMS
 * answer "how much heat does this building need at -5 °C" and "how long does it
 * coast once the compressor stops" — the two questions behind every
 * pre-heating, load-shifting or blocking decision.
 *
 * Treat the model as an estimate with an age: it drifts with the seasons, with
 * occupancy, and after any change to the envelope or the hydraulics. Weigh it
 * against {@link fittedAtMs} and re-fit rather than trusting an old fit
 * indefinitely.
 */
export interface EnyoHeatpumpApplianceBuildingModel {
    /**
     * Heat loss coefficient of the building in Watts per Kelvin (W/K) — the
     * steady-state heat output needed per Kelvin of difference between inside
     * and outside.
     *
     * Multiply by the temperature difference for the heat demand: a building at
     * 312 W/K holding 21 °C against an outdoor -5 °C needs roughly
     * `312 * 26 ≈ 8.1 kW` of heat. Divide by the COP for the electrical input.
     *
     * This is the whole-building figure including ventilation losses, as fitted
     * — not a per-square-metre or per-element U-value.
     */
    uaWPerK: number;
    /**
     * Heating limit temperature in °C (Heizgrenztemperatur) — the outdoor
     * temperature above which the building needs no space heating, because
     * solar and internal gains cover the losses on their own.
     *
     * Marks the boundary of the heating season for this building. Above it,
     * space-heating demand is effectively zero and only domestic hot water
     * remains, so an EMS should not plan pre-heating runs against a forecast
     * that stays above this value.
     */
    heatingLimitC: number;
    /**
     * Thermal time constant of the building in hours — how long it takes the
     * indoor temperature to fall to roughly 37 % (1/e) of an initial deviation
     * once heating stops.
     *
     * The building's thermal inertia, and therefore how long it can be blocked
     * before comfort suffers: a heavy house at 32 h coasts through an expensive
     * evening almost unharmed, a light one at 8 h does not. It also bounds how
     * far ahead pre-heating is worth placing — heat banked much earlier than
     * this has leaked away before it is needed.
     */
    timeConstantH: number;
    /**
     * When this model was fitted, as epoch milliseconds.
     *
     * Its age is part of the reading: coefficients fitted last winter may no
     * longer describe the building after insulation work, a new heating curve,
     * or a change in how the house is used. Consumers should prefer a recent
     * fit and may disregard a stale one.
     */
    fittedAtMs: number;
    /**
     * The heating curve this building actually needs, learned from the days on
     * which the room held the customer's target temperature — outdoor → flow
     * temperature pairs, sorted by strictly increasing outdoor temperature.
     *
     * Absent until enough days were observed. Informational: it shows the
     * customer and installer how far the curve set on the device could be
     * lowered; nothing writes it to the heatpump.
     */
    recommendedHeatingCurve?: EnyoHeatpumpApplianceHeatingCurvePoint[];
}

export interface EnyoHeatpumpApplianceMetadata {
    availableFeatures: EnyoHeatpumpApplianceAvailableFeaturesEnum[];
    mode?: EnyoHeatpumpApplianceModeEnum;
    domesticHotWater?: EnyoHeatpumpApplianceDomesticHotWater[];
    bufferTanks?: EnyoHeatpumpApplianceBufferTank[];
    compressors?: EnyoHeatpumpApplianceCompressor[];
    heatingCircuits?: EnyoHeatpumpApplianceHeatingCircuit[];
    /**
     * Optional indicator of how the package connects to the heatpump.
     * Helps consumers (UI, energy manager) understand the control surface
     * available — e.g. an SG-Ready connection is limited to four discrete
     * states, while an API connection typically allows direct read/write.
     */
    connectionType?: EnyoHeatpumpApplianceConnectionTypeEnum;
    /**
     * The SG Ready relays of the installation, 0 to n, each with the function
     * it acts on (space heating, buffer tank, DHW by heatpump, DHW by heating
     * rod). Omit or leave empty when no SG Ready input is wired.
     *
     * Independent of {@link connectionType}: an installation read through an
     * API can still have SG Ready relays wired for control. Validate with
     * `validateHeatpumpAdvancedMetadata()`.
     */
    sgReadyRelays?: EnyoHeatpumpApplianceSgReadyRelay[];
    /**
     * Whether the energy manager is allowed to actively control (steer) this
     * heatpump. When `false`, the heatpump is treated as read-only/monitor-only
     * and the EMS must not issue control commands to it. When omitted,
     * consumers should fall back to their configured default behaviour.
     *
     * This stays the integration's capability, also for an energy manager
     * declaring {@link EnergyManagerFeatureEnum.HeatpumpRecommendations}: with
     * `false`, {@link resolveHeatpumpControlModes} resolves every area to
     * {@link EnyoHeatpumpControlModeEnum.Off}, whatever the customer stored in
     * {@link controlModes} — no recommendations, no commands. Nobody derives or
     * overwrites it from the modes.
     */
    controlAllowed?: boolean;
    /**
     * The customer's {@link EnyoHeatpumpControlModeEnum | mode} per
     * {@link EnyoHeatpumpControlAreaEnum | area}: off, recommend or auto.
     *
     * **Customer-owned.** Set in the enyo app, never by an integration: the
     * host keeps the customer's value whenever an integration saves the
     * appliance. Integrations and the energy manager only read it. An
     * integration that wants another starting mode sets
     * {@link controlModeDefaults} instead.
     *
     * An area that is missing takes its default, and a mode the heat pump
     * cannot offer falls back — always read the field through
     * {@link resolveHeatpumpControlModes}, never directly.
     *
     * For an energy manager declaring
     * {@link EnergyManagerFeatureEnum.HeatpumpRecommendations}, the resolved
     * modes decide what it may do per area: the house-wide
     * {@link EnergyManagerSettingValues.heatpumpControl} only seeds the
     * defaults. {@link controlAllowed} still applies — a monitor-only heat pump
     * resolves to `Off` everywhere. The host keeps
     * {@link EnyoHeatpumpHeatingCurveOptimizationSettings.enabled} in sync (see
     * {@link deriveHeatpumpCurveOptimizationEnabled}) so an older energy
     * manager does not lower a curve the customer only wants recommended; it
     * never writes {@link controlAllowed}.
     */
    controlModes?: EnyoHeatpumpControlModes;
    /**
     * The mode per {@link EnyoHeatpumpControlAreaEnum | area} the integration
     * wants while the customer has stored none in {@link controlModes} —
     * {@link EnyoHeatpumpControlModeEnum.Off} or
     * {@link EnyoHeatpumpControlModeEnum.Recommend}, never `Auto`.
     *
     * **Integration-owned**, the opposite of {@link controlModes}: the
     * integration writes it, the host keeps it as written, the customer never
     * changes it. Use it when the device already does the job itself, e.g.
     * `{'legionella-program': 'off'}` for a heat pump whose own legionella
     * program should stay in charge until the customer opts in.
     *
     * {@link resolveHeatpumpControlModes} uses it per area only when the
     * customer stored no mode and the customer's earlier switches
     * (`heatpumpControl`, `curveOptimization.enabled`) do not resolve to
     * `Auto`; it replaces the SDK default `Recommend`. A default the area does
     * not offer falls back like a stored mode, and an `Auto` or unknown value
     * is ignored. Validate with `validateControlModeDefaults()` (part of
     * `validateHeatpumpAdvancedMetadata()`).
     */
    controlModeDefaults?: EnyoHeatpumpControlModeDefaults;
    /**
     * Additional heating devices present in the installation alongside the
     * heatpump (e.g. a heating rod or a solar thermal system).
     */
    additionalDevices?: EnyoHeatpumpApplianceAdditionalDeviceEnum[];
    /**
     * How the heating rod of the installation is used (e.g. as the only heat
     * source or only to further increase the temperature on top of the
     * compressor). Only meaningful if the heatpump has a heating rod
     * (see {@link EnyoHeatpumpApplianceAvailableFeaturesEnum.HeatingRod}).
     */
    heatingRodUsage?: EnyoHeatpumpApplianceHeatingRodUsageEnum;
    /**
     * How the installation stores thermal energy — separate buffer and DHW
     * tanks, a single combi storage serving both, or no store at all.
     *
     * Set it to {@link EnyoHeatpumpApplianceStorageTypeEnum.CombiStorage} for a
     * Kombispeicher and report the tank in both {@link bufferTanks} and
     * {@link domesticHotWater} under the same `index`: the two zones have
     * separate setpoints but share one body of water, so an EMS must plan them
     * as one store rather than adding their capacities together.
     *
     * Defaults to {@link EnyoHeatpumpApplianceStorageTypeEnum.SeparateTanks}
     * when omitted, so a combi installation has to declare itself — an
     * unreported Kombispeicher is planned as two independent stores.
     */
    storageType?: EnyoHeatpumpApplianceStorageTypeEnum;
    /**
     * The fitted thermal model of the building this heatpump heats — its heat
     * loss coefficient, heating limit and time constant, plus when the fit was
     * made.
     *
     * Optional and absent until an app has observed the installation long
     * enough to fit it; consumers must handle its absence rather than
     * substituting design values for an unknown building.
     */
    building?: EnyoHeatpumpApplianceBuildingModel;
    /**
     * The room setpoints in °C the heatpump can hold for all its circuits
     * while the customer is away ({@link EnyoVacationHeatingEnum.Lowered}).
     * Required when
     * {@link EnyoHeatpumpApplianceAvailableFeaturesEnum.VacationLowered} is
     * declared, omitted otherwise. The energy manager sends a lowered
     * vacation only with a `targetTemperatureC` inside it, and otherwise
     * falls back to eco via {@link EnyoDataBusHeatpumpProgramSwitchV3}.
     */
    vacationLoweredRangeC?: EnyoHeatpumpVacationLoweredRange;
}