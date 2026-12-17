import type {EnyoHeatpumpControlAreaEnum, EnyoHeatpumpTimeProgramPeriod} from './enyo-heatpump-appliance.js';
import type {EnyoLegionellaSlot} from './enyo-legionella.js';

/**
 * What an {@link EnyoHeatpumpRecommendation} proposes. Each type belongs to
 * exactly one {@link EnyoHeatpumpControlAreaEnum | area} and carries its own
 * `params`.
 */
export enum EnyoHeatpumpRecommendationTypeEnum {
    /** Heat domestic hot water in the solar window. Area {@link EnyoHeatpumpControlAreaEnum.SolarHotWater}. */
    SolarHotWaterBoost = 'solar-hot-water-boost',
    /** Pre-heat before heating starts. Area {@link EnyoHeatpumpControlAreaEnum.CostOptimizedHeating}. */
    PreHeat = 'pre-heat',
    /** Lower the heating curve of a heating circuit. Area {@link EnyoHeatpumpControlAreaEnum.HeatingCurve}. */
    HeatingCurveLowering = 'heating-curve-lowering',
    /**
     * Move the weekly legionella program to a better slot. Area
     * {@link EnyoHeatpumpControlAreaEnum.LegionellaProgram}. The only type a
     * heating rod gets.
     */
    LegionellaProgramShift = 'legionella-program-shift',
    /**
     * Take out the night setback of a heating circuit's time program: the
     * circuit runs at its comfort setpoint around the clock, so the heat pump
     * no longer has to heat the rooms back up hard every morning, and the
     * heating-curve optimisation can judge the curve by the rooms. Area
     * {@link EnyoHeatpumpControlAreaEnum.HeatingCurve}. Once accepted it stays
     * until the customer resets it; the energy manager never puts the setback
     * back by itself. How it holds the circuit on comfort is
     * {@link EnyoHeatpumpNightSetbackRemovalParams.holdBy}.
     */
    NightSetbackRemoval = 'night-setback-removal',
}

/**
 * Why the energy manager recommends something — the category the app shows
 * for an {@link EnyoHeatpumpRecommendation}.
 */
export enum EnyoHeatpumpRecommendationCauseEnum {
    /** Solar power is expected that would otherwise be fed into the grid. */
    SolarSurplus = 'solar-surplus',
    /** Cold weather is coming. */
    ColdWeather = 'cold-weather',
    /** Electricity is cheap in some hours. */
    CheapHours = 'cheap-hours',
    /** The rooms are warm enough to need less heat. */
    RoomsWarmEnough = 'rooms-warm-enough',
    /**
     * The heating circuit lowers the rooms at times (e.g. a night setback), and
     * that works against the heating-curve optimisation: the optimisation
     * judges the curve by the room temperatures, and the setback with the
     * heat pump heating the rooms back up hard every morning spoils that and
     * costs electricity.
     */
    SetbackRecovery = 'setback-recovery',
}

/**
 * The customer's answer to an {@link EnyoHeatpumpRecommendation}, sent with
 * {@link EnyoDataBusHeatpumpRecommendationAnswerV1}.
 */
export enum EnyoHeatpumpRecommendationAnswerEnum {
    /** Carry it out — see {@link EnyoHeatpumpRecommendationExecutionEnum}. */
    Accept = 'accept',
    /** The customer does not want it. Nothing runs and no status follows. */
    Reject = 'reject',
}

/**
 * What accepting an {@link EnyoHeatpumpRecommendation} does
 * ({@link EnyoDataBusHeatpumpRecommendationAnswerV1}).
 */
export enum EnyoHeatpumpRecommendationExecutionEnum {
    /**
     * The energy manager carries it out once inside
     * {@link EnyoHeatpumpRecommendationBase.window}; afterwards everything runs
     * as before.
     */
    OneTime = 'one-time',
    /**
     * The energy manager applies it and holds it until it is reset — the
     * heating curve on a heat pump declaring
     * {@link EnyoHeatpumpApplianceAvailableFeaturesEnum.HeatingCurveOffset},
     * or a legionella slot on an appliance declaring `LegionellaSchedule`.
     */
    Permanent = 'permanent',
    /**
     * The customer changes it on the device. Accepting means "I did it on the
     * device"; the energy manager computes with the new state from then on.
     */
    Manual = 'manual',
}

/** The unit of {@link EnyoHeatpumpRecommendationBenefit.value}. */
export enum EnyoHeatpumpRecommendationBenefitKindEnum {
    /** Solar power used in addition, in kWh. */
    SolarEnergyKwh = 'solar-energy-kwh',
    /** Less electricity used, in percent (0–100). */
    LessElectricityPercent = 'less-electricity-percent',
}

/** What a {@link EnyoHeatpumpRecommendationTypeEnum.PreHeat} recommendation heats. */
export enum EnyoHeatpumpPreHeatTargetEnum {
    /** The heating buffer tank. Same value as {@link EnyoHeatpumpControlTargetEnum.BufferTank}. */
    BufferTank = 'buffer-tank',
    /** The rooms of a heating circuit. Same value as {@link EnyoHeatpumpControlTargetEnum.Room}. */
    Room = 'room',
    /**
     * Whatever the heat pump chooses, by announcing available power
     * ({@link EnyoHeatpumpApplianceAvailableFeaturesEnum.PvSurplusSignal} /
     * {@link EnyoHeatpumpApplianceAvailableFeaturesEnum.AvailablePowerAnnouncement}).
     */
    AvailablePower = 'available-power',
}

/**
 * Where an accepted {@link EnyoHeatpumpRecommendation} stands, reported with
 * {@link EnyoDataBusHeatpumpRecommendationStatusV1}.
 *
 * `Accepted` and `Active` are intermediate; `Completed`, `Reset`, `Rejected`
 * and `Aborted` are final — no further status follows for that acceptance.
 */
export enum EnyoHeatpumpRecommendationStateEnum {
    /** Accepted, waiting for its window. */
    Accepted = 'accepted',
    /**
     * In effect right now. `activeUntilIso` is set for
     * {@link EnyoHeatpumpRecommendationExecutionEnum.OneTime}, and omitted for
     * {@link EnyoHeatpumpRecommendationExecutionEnum.Permanent} /
     * {@link EnyoHeatpumpRecommendationExecutionEnum.Manual}, which last until reset.
     */
    Active = 'active',
    /** Done; the heat pump runs as before again. Final. */
    Completed = 'completed',
    /** Ended by {@link EnyoDataBusResetHeatpumpRecommendationV1}. Final. */
    Reset = 'reset',
    /** Refused and never started. See the stop reason. Final. */
    Rejected = 'rejected',
    /** Started but ended early. See the stop reason. Final. */
    Aborted = 'aborted',
}

/**
 * Why an accepted {@link EnyoHeatpumpRecommendation} was
 * {@link EnyoHeatpumpRecommendationStateEnum.Rejected} or
 * {@link EnyoHeatpumpRecommendationStateEnum.Aborted}.
 */
export enum EnyoHeatpumpRecommendationStopReasonEnum {
    /** The energy manager does not know a recommendation with this id. */
    NotFound = 'not-found',
    /** Its `validUntilIso` (or its window) has passed. */
    Expired = 'expired',
    /** Checked again before acting, it no longer holds (e.g. the forecast changed). */
    NoLongerValid = 'no-longer-valid',
    /** Its area was switched to {@link EnyoHeatpumpControlModeEnum.Off} meanwhile. */
    ModeOff = 'mode-off',
    /** The heat pump is offline / unreachable. */
    ApplianceOffline = 'appliance-offline',
    /** The heat pump refused or cannot carry out the control it needs. */
    ControlNotPossible = 'control-not-possible',
    /** A newer recommendation for the same heat pump and area replaced it. */
    Superseded = 'superseded',
    /**
     * The owner changed the setting on the device meanwhile — e.g. set another
     * legionella slot by hand ({@link reconcileLegionellaProgram}).
     */
    ChangedOnDevice = 'changed-on-device',
    /** The device ran it but it did not succeed, e.g. a legionella run that did not reach its temperature. */
    Failed = 'failed',
    /**
     * @deprecated Since 1.97.0 no recommendation is rolled back for saving
     * nothing any more — a {@link EnyoHeatpumpRecommendationTypeEnum.NightSetbackRemoval}
     * stays until the customer resets it. Never reported any more; the member
     * stays so code that still compares against it keeps compiling.
     */
    NoSavings = 'no-savings',
}

/** A time window, as two ISO 8601 timestamps. */
export interface EnyoHeatpumpRecommendationTimeWindow {
    /** Inclusive start, ISO 8601. */
    startIso: string;
    /** Exclusive end, ISO 8601. Later than {@link startIso}. */
    endIso: string;
}

/** What an {@link EnyoHeatpumpRecommendation} gains — a number the app turns into text. */
export interface EnyoHeatpumpRecommendationBenefit {
    /** The unit of {@link value}. */
    kind: EnyoHeatpumpRecommendationBenefitKindEnum;
    /**
     * Finite and greater than `0`; at most `100` for
     * {@link EnyoHeatpumpRecommendationBenefitKindEnum.LessElectricityPercent}.
     */
    value: number;
}

/**
 * The timeline "so far / sun / new" the app draws for an
 * {@link EnyoHeatpumpRecommendation}.
 */
export interface EnyoHeatpumpRecommendationTimeline {
    /**
     * When the heat pump runs today, without the recommendation. Optional,
     * since the energy manager does not always know it (e.g. the
     * domestic-hot-water time program).
     */
    baseline?: EnyoHeatpumpRecommendationTimeWindow[];
    /** The solar window, when the recommendation is about solar power. */
    solar?: EnyoHeatpumpRecommendationTimeWindow;
    /** When the heat pump would run with the recommendation. */
    proposed: EnyoHeatpumpRecommendationTimeWindow[];
}

/**
 * The fields every {@link EnyoHeatpumpRecommendation} has, whatever its
 * {@link EnyoHeatpumpRecommendationTypeEnum | type}.
 *
 * **No texts.** The energy manager sends type and parameters, the app builds
 * the texts from them — nothing is localised on the device. There are no
 * fields for a title or description, and no amounts of money.
 */
export interface EnyoHeatpumpRecommendationBase {
    /**
     * Built **deterministically** by the energy manager from the heat pump,
     * the type and the window — or, for the heating curve, the circuit and the
     * step. The same recommendation keeps the same id across evaluations; the
     * host remembers the customer's decision (later, dismissed) by it.
     */
    id: string;
    /** The area this recommendation belongs to; fixed by the {@link EnyoHeatpumpRecommendation | type}. */
    area: EnyoHeatpumpControlAreaEnum;
    /** What it proposes. */
    type: EnyoHeatpumpRecommendationTypeEnum;
    /** Why — the category the app shows. */
    cause: EnyoHeatpumpRecommendationCauseEnum;
    /** What accepting it does; fixed or narrowed by the type. */
    execution: EnyoHeatpumpRecommendationExecutionEnum;
    /**
     * When it takes effect. Required for
     * {@link EnyoHeatpumpRecommendationExecutionEnum.OneTime}.
     */
    window?: EnyoHeatpumpRecommendationTimeWindow;
    /** After this ISO 8601 timestamp the recommendation has expired and can no longer be accepted. */
    validUntilIso: string;
    /**
     * What it gains. Required for every type except
     * {@link EnyoHeatpumpRecommendationTypeEnum.NightSetbackRemoval}, where it
     * is omitted when the energy manager has no estimate
     * ({@link EnyoHeatpumpNightSetbackRemovalRecommendation.benefit}).
     */
    benefit: EnyoHeatpumpRecommendationBenefit;
    /** Data for the timeline "so far / sun / new". */
    timeline?: EnyoHeatpumpRecommendationTimeline;
    /**
     * Security of supply in °C, e.g. "the tank does not fall below 42 °C".
     * Omitted when there is nothing to promise.
     */
    floorTemperatureC?: number;
}

/** The parameters of a {@link EnyoHeatpumpRecommendationTypeEnum.SolarHotWaterBoost}. */
export interface EnyoHeatpumpSolarHotWaterBoostParams {
    /** The domestic-hot-water temperature in °C to heat to. */
    targetTemperatureC: number;
}

/** The parameters of a {@link EnyoHeatpumpRecommendationTypeEnum.PreHeat}. */
export interface EnyoHeatpumpPreHeatParams {
    /** What is pre-heated. */
    target: EnyoHeatpumpPreHeatTargetEnum;
    /** The temperature in °C to pre-heat to, when the target has one. */
    targetTemperatureC?: number;
    /** How far the target is raised, in Kelvin, when that is the clearer number. */
    deltaK?: number;
    /** The outdoor temperature in °C expected at {@link heatingOnsetIso}, when that is the cause. */
    outdoorTemperatureC?: number;
    /** When heating would start without the recommendation, ISO 8601. */
    heatingOnsetIso: string;
}

/** The parameters of a {@link EnyoHeatpumpRecommendationTypeEnum.HeatingCurveLowering}. */
export interface EnyoHeatpumpHeatingCurveLoweringParams {
    /** The {@link EnyoHeatpumpApplianceHeatingCircuit.index} of the circuit. */
    heatingCircuitIndex: number;
    /**
     * The target offset in Kelvin of flow temperature relative to the
     * circuit's {@link EnyoHeatpumpApplianceHeatingCircuit.initialHeatingCurve}.
     * Negative, and at least
     * `-`{@link HEATPUMP_CURVE_OPTIMIZATION_MAX_LOWERING_K}. On the circuit's
     * step grid ({@link EnyoHeatpumpHeatingCurveOffsetRange.stepK}) when it
     * declares one, also for `Manual` — the customer can only set whole steps.
     */
    offsetK: number;
    /** The offset in Kelvin currently in effect, same reference as {@link offsetK}. */
    currentOffsetK: number;
}

/** The parameters of a {@link EnyoHeatpumpRecommendationTypeEnum.LegionellaProgramShift}. */
export interface EnyoLegionellaProgramShiftParams {
    /**
     * {@link EnyoHeatpumpApplianceDomesticHotWater.index} of the heat pump's
     * zone. Omitted for a heating rod and for the first (or only) zone.
     */
    domesticHotWaterIndex?: number;
    /** The slot the device holds now — usually the owner's. */
    currentSlot: EnyoLegionellaSlot;
    /** The proposed slot. Differs from {@link currentSlot}. */
    proposedSlot: EnyoLegionellaSlot;
    /**
     * When the next run would start with {@link proposedSlot}, ISO 8601. For
     * {@link EnyoHeatpumpRecommendationExecutionEnum.OneTime} it lies inside
     * the recommendation's `window`.
     */
    nextRunIso: string;
    /** The temperature the run heats to, in °C, when known. */
    targetTemperatureC?: number;
}

/**
 * How the energy manager holds a circuit on comfort for an accepted
 * {@link EnyoHeatpumpRecommendationTypeEnum.NightSetbackRemoval}
 * ({@link EnyoHeatpumpNightSetbackRemovalParams.holdBy}).
 *
 * The rule: {@link TimeProgram} when the heat pump declares
 * {@link EnyoHeatpumpApplianceAvailableFeaturesEnum.TimeProgramSchedule}
 * (and the circuit reports its `timeProgram`); otherwise
 * {@link ProgramSwitch} when it declares
 * {@link EnyoHeatpumpApplianceAvailableFeaturesEnum.ProgramSwitch} and the
 * circuit lists `Comfort`; otherwise the recommendation is not offered.
 */
export enum EnyoHeatpumpNightSetbackHoldEnum {
    /**
     * The energy manager writes the circuit's time program with the setback
     * taken out, via {@link EnyoDataBusSetHeatpumpTimeProgramV1}: every period
     * at `Reduced` / `Off` becomes `Comfort`, and so does a `defaultLevel` of
     * `Reduced` / `Off`; everything else (other periods, setpoints) is kept.
     * The device then runs comfort around the clock on its own, also without
     * the energy manager. Needs
     * {@link EnyoHeatpumpApplianceAvailableFeaturesEnum.TimeProgramSchedule}
     * and a circuit reporting its
     * {@link EnyoHeatpumpApplianceHeatingCircuit.timeProgram}.
     *
     * The energy manager remembers the owner's program and writes it back with
     * `restored: true` (with the zone's current setpoints) when the customer
     * resets the recommendation or switches the area to
     * {@link EnyoHeatpumpControlModeEnum.Off}. When the area goes to
     * {@link EnyoHeatpumpControlModeEnum.Auto}, the written program stays on
     * the device — nothing is undone, like any hand-over to `Auto`. When the
     * owner changes the program on the device meanwhile (the reported schedule
     * equals neither the written nor the owner's, see
     * {@link heatpumpTimeProgramSchedulesEqual} — a reading still showing the
     * owner's schedule only means the write has not arrived yet, and a changed
     * setpoint is no program change), the energy manager ends the
     * recommendation as `Aborted` with
     * {@link EnyoHeatpumpRecommendationStopReasonEnum.ChangedOnDevice} and
     * writes nothing back — the owner's new program stays.
     *
     * The device's program **is** changed: the app's texts must not say that
     * the program stays as it is.
     */
    TimeProgram = 'time-program',
    /**
     * The energy manager holds the circuit on comfort with
     * {@link EnyoDataBusHeatpumpProgramSwitchV3} wherever its time program
     * would lower it, re-sent about every 15 minutes. The device's time program
     * itself is not changed. Needs
     * {@link EnyoHeatpumpApplianceAvailableFeaturesEnum.ProgramSwitch} and a
     * circuit listing {@link EnyoHeatpumpProgramModeEnum.Comfort} in its
     * `supportedProgramModes`.
     *
     * The hold is dropped when the customer resets the recommendation, when
     * the area goes to {@link EnyoHeatpumpControlModeEnum.Off}, and when it
     * goes to {@link EnyoHeatpumpControlModeEnum.Auto} — there the
     * heating-curve optimisation holds the circuit on comfort itself.
     */
    ProgramSwitch = 'program-switch',
}

/** The parameters of a {@link EnyoHeatpumpRecommendationTypeEnum.NightSetbackRemoval}. */
export interface EnyoHeatpumpNightSetbackRemovalParams {
    /** The {@link EnyoHeatpumpApplianceHeatingCircuit.index} of the circuit. */
    heatingCircuitIndex: number;
    /**
     * How the energy manager holds the circuit on comfort once accepted —
     * by writing the time program without the setback
     * ({@link EnyoHeatpumpNightSetbackHoldEnum.TimeProgram}, preferred when
     * possible) or by a comfort switch
     * ({@link EnyoHeatpumpNightSetbackHoldEnum.ProgramSwitch}). The app picks
     * its texts by it.
     */
    holdBy: EnyoHeatpumpNightSetbackHoldEnum;
    /**
     * The times the circuit runs below comfort, worked out from its
     * {@link EnyoHeatpumpApplianceHeatingCircuit.timeProgram} (which must be in
     * effect, `active !== false`), and that it runs at comfort instead: the
     * program's periods at {@link EnyoHeatpumpTimeProgramLevelEnum.Reduced} /
     * {@link EnyoHeatpumpTimeProgramLevelEnum.Off}, and — for a program whose
     * `defaultLevel` is `Reduced` or `Off` with `Comfort` periods during the
     * day — the gaps between those comfort periods, at the default level. Not
     * empty; each has level `Reduced` or `Off`.
     */
    setbackPeriods: EnyoHeatpumpTimeProgramPeriod[];
    /** The circuit's comfort setpoint in °C, when the device reports it. */
    comfortTemperatureC?: number;
    /**
     * The circuit's setpoint in °C during the setback, when the device reports
     * it. Below {@link comfortTemperatureC} when both are known.
     */
    setbackTemperatureC?: number;
    /**
     * @deprecated Since 1.97.0 there is no trial any more: the removal stays
     * until the customer resets it. Ignored when set. It was required in
     * 1.96.0, so code that reads it as a number has to handle `undefined` now
     * (a type change for strict readers, see the README on night setback).
     */
    trialDays?: number;
}

/** Heat domestic hot water in the solar window — carried out once. */
export interface EnyoHeatpumpSolarHotWaterBoostRecommendation extends EnyoHeatpumpRecommendationBase {
    type: EnyoHeatpumpRecommendationTypeEnum.SolarHotWaterBoost;
    area: EnyoHeatpumpControlAreaEnum.SolarHotWater;
    execution: EnyoHeatpumpRecommendationExecutionEnum.OneTime;
    window: EnyoHeatpumpRecommendationTimeWindow;
    params: EnyoHeatpumpSolarHotWaterBoostParams;
}

/** Pre-heat before heating starts — carried out once. */
export interface EnyoHeatpumpPreHeatRecommendation extends EnyoHeatpumpRecommendationBase {
    type: EnyoHeatpumpRecommendationTypeEnum.PreHeat;
    area: EnyoHeatpumpControlAreaEnum.CostOptimizedHeating;
    execution: EnyoHeatpumpRecommendationExecutionEnum.OneTime;
    window: EnyoHeatpumpRecommendationTimeWindow;
    params: EnyoHeatpumpPreHeatParams;
}

/**
 * Lower the heating curve of a circuit — applied and held by the energy
 * manager ({@link EnyoHeatpumpRecommendationExecutionEnum.Permanent}, needs
 * {@link EnyoHeatpumpApplianceAvailableFeaturesEnum.HeatingCurveOffset}), or
 * changed by the customer on the device
 * ({@link EnyoHeatpumpRecommendationExecutionEnum.Manual}).
 */
export interface EnyoHeatpumpHeatingCurveLoweringRecommendation extends EnyoHeatpumpRecommendationBase {
    type: EnyoHeatpumpRecommendationTypeEnum.HeatingCurveLowering;
    area: EnyoHeatpumpControlAreaEnum.HeatingCurve;
    execution: EnyoHeatpumpRecommendationExecutionEnum.Permanent | EnyoHeatpumpRecommendationExecutionEnum.Manual;
    params: EnyoHeatpumpHeatingCurveLoweringParams;
}

/**
 * Move the weekly legionella program of a heat pump's hot water zone or a
 * heating rod to a better slot. By `execution`:
 * - {@link EnyoHeatpumpRecommendationExecutionEnum.OneTime}: the energy manager
 *   moves only the next run (inside `window`) and puts the owner's slot back
 *   afterwards. Needs the feature `LegionellaSchedule`.
 * - {@link EnyoHeatpumpRecommendationExecutionEnum.Permanent}: the energy
 *   manager writes {@link EnyoLegionellaProgramShiftParams.proposedSlot} and
 *   holds it until reset; a reset puts the owner's slot back. Needs the
 *   feature `LegionellaSchedule`.
 * - {@link EnyoHeatpumpRecommendationExecutionEnum.Manual}: the customer sets
 *   the new slot on the device — for devices without the feature.
 */
export interface EnyoLegionellaProgramShiftRecommendation extends EnyoHeatpumpRecommendationBase {
    type: EnyoHeatpumpRecommendationTypeEnum.LegionellaProgramShift;
    area: EnyoHeatpumpControlAreaEnum.LegionellaProgram;
    execution:
        | EnyoHeatpumpRecommendationExecutionEnum.OneTime
        | EnyoHeatpumpRecommendationExecutionEnum.Permanent
        | EnyoHeatpumpRecommendationExecutionEnum.Manual;
    params: EnyoLegionellaProgramShiftParams;
}

/**
 * Take out the night setback of a heating circuit — applied and held by the
 * energy manager ({@link EnyoHeatpumpRecommendationExecutionEnum.Permanent}).
 *
 * **Why.** A night setback and the heating-curve optimisation work against
 * each other: the optimisation judges the curve by the room temperatures, and
 * a nightly setback with the recovery every morning spoils that and costs
 * electricity. So the energy manager always offers it, for every heating
 * circuit whose heating-curve optimisation is set up
 * ({@link EnyoHeatpumpApplianceHeatingCircuit.curveOptimization} with rooms)
 * while the {@link EnyoHeatpumpControlAreaEnum.HeatingCurve} area is in
 * {@link EnyoHeatpumpControlModeEnum.Recommend}, that has a night setback in
 * its time program, and that can be held (see below). There is no further
 * condition — no season, no data, no estimate — and no pause after a reject,
 * a reset or a
 * {@link EnyoHeatpumpRecommendationStopReasonEnum.ChangedOnDevice}.
 *
 * **No trial.** Once accepted it stays `Active` until the customer resets it;
 * the energy manager never puts the setback back by itself. It ends only by a
 * reset ({@link EnyoDataBusResetHeatpumpRecommendationV1}), by the area
 * switched to {@link EnyoHeatpumpControlModeEnum.Off} (the owner's program is
 * written back / the hold is dropped, stop reason
 * {@link EnyoHeatpumpRecommendationStopReasonEnum.ModeOff}), or by
 * {@link EnyoHeatpumpRecommendationStopReasonEnum.ChangedOnDevice} (nothing is
 * written back).
 *
 * It is held in one of two ways
 * ({@link EnyoHeatpumpNightSetbackRemovalParams.holdBy}):
 * - {@link EnyoHeatpumpNightSetbackHoldEnum.TimeProgram}: it writes the
 *   circuit's time program with the setback taken out via
 *   {@link EnyoDataBusSetHeatpumpTimeProgramV1} and writes the owner's program
 *   back (`restored: true`) on a reset or when the area goes to `Off`. Needs
 *   {@link EnyoHeatpumpApplianceAvailableFeaturesEnum.TimeProgramSchedule} and
 *   a circuit reporting its `timeProgram`. An owner change of the program on
 *   the device ends it as `Aborted` /
 *   {@link EnyoHeatpumpRecommendationStopReasonEnum.ChangedOnDevice}, with
 *   nothing written back.
 * - {@link EnyoHeatpumpNightSetbackHoldEnum.ProgramSwitch}: it switches the
 *   circuit to comfort with {@link EnyoDataBusHeatpumpProgramSwitchV3}
 *   wherever its time program would lower it. Needs
 *   {@link EnyoHeatpumpApplianceAvailableFeaturesEnum.ProgramSwitch} and a
 *   circuit listing {@link EnyoHeatpumpProgramModeEnum.Comfort}. The device's
 *   time program itself is not changed. The energy manager decides one mode
 *   per circuit: the hold replaces `Program`; eco in expensive hours and a
 *   vacation keep their precedence. A reset or the area going to `Off` drops
 *   only the hold, so it never ends another switch on the circuit.
 *
 * Which way: `TimeProgram` where the heat pump declares `TimeProgramSchedule`
 * (and the circuit reports its `timeProgram`); otherwise `ProgramSwitch`
 * where it declares `ProgramSwitch` and the circuit lists `Comfort`;
 * otherwise the recommendation is not offered. With `TimeProgram`, eco in
 * expensive hours and a vacation still switch the circuit with
 * {@link EnyoDataBusHeatpumpProgramSwitchV3} on top of the written program,
 * and `Program` afterwards returns it to that program — comfort around the
 * clock.
 *
 * **Hand-over to `Auto`.** When the customer switches the area to
 * {@link EnyoHeatpumpControlModeEnum.Auto}, nothing is undone with
 * `TimeProgram`: the written program stays on the device, like any hand-over
 * to `Auto`. With `ProgramSwitch` the hold is dropped and the heating-curve
 * optimisation holds the circuit on comfort itself.
 *
 * **Benefit.** {@link benefit} is optional for this type only: it is omitted
 * when the energy manager has no estimate of the saving.
 *
 * Adjusting the setback (a smaller setback instead of none) is not part of
 * this type; writing `levelTemperaturesC` with
 * {@link EnyoDataBusSetHeatpumpTimeProgramV1} makes it possible later.
 */
export interface EnyoHeatpumpNightSetbackRemovalRecommendation extends Omit<EnyoHeatpumpRecommendationBase, 'benefit'> {
    type: EnyoHeatpumpRecommendationTypeEnum.NightSetbackRemoval;
    area: EnyoHeatpumpControlAreaEnum.HeatingCurve;
    execution: EnyoHeatpumpRecommendationExecutionEnum.Permanent;
    /**
     * What it saves, when the energy manager has an estimate (usually
     * {@link EnyoHeatpumpRecommendationBenefitKindEnum.LessElectricityPercent}).
     * Omitted when there is no estimate; the app then shows no number.
     */
    benefit?: EnyoHeatpumpRecommendationBenefit;
    params: EnyoHeatpumpNightSetbackRemovalParams;
}

/**
 * One open proposal of the energy manager for a heat pump, sent in
 * {@link EnyoDataBusHeatpumpRecommendationsV1}. A discriminated union over
 * `type`: narrowing on it types `area`, `execution`, `window` and `params`.
 *
 * Validate with {@link validateHeatpumpRecommendation}.
 */
export type EnyoHeatpumpRecommendation =
    | EnyoHeatpumpSolarHotWaterBoostRecommendation
    | EnyoHeatpumpPreHeatRecommendation
    | EnyoHeatpumpHeatingCurveLoweringRecommendation
    | EnyoLegionellaProgramShiftRecommendation
    | EnyoHeatpumpNightSetbackRemovalRecommendation;
