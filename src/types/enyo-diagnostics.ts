import {EnergyAppApplianceTypeEnum} from "../energy-app-appliance-type.enum.js";
import {EnyoApplianceTypeEnum} from "./enyo-appliance.js";
import {EnyoCurrencyEnum} from "./enyo-currency.js";
import {EnyoChargeModeEnum, EnyoDataBusMessageEnum, EnyoGridOperatorLimitTypeEnum} from "./enyo-data-bus-value.js";
import type {EnyoDataBusCommandReason} from "./enyo-data-bus-value.js";
import {EnyoAirConditioningApplianceModeEnum} from "./enyo-air-conditioning-appliance.js";

// ─── Price table types ────────────────────────────────────

/** Energy source type for price table entries. */
export enum EnyoDiagnosticsPriceTableSourceEnum {
    Pv = "pv",
    Battery = "battery",
    Grid = "grid",
}

/** A single entry in a forecast bucket's price table. */
export interface EnyoDiagnosticsPriceTableEntry {
    /** The energy source type. */
    type: EnyoDiagnosticsPriceTableSourceEnum;
    /** Price per kilowatt-hour for this source. */
    pricePerKwh: number;
    /** Available power in Watts from this source. */
    availablePowerW: number;
}

// ─── Decision & state types ────────────────────────────────

/** Domestic hot water tank state. */
export type DhwState = "charging" | "discharging" | "idle";

/** Heating circuit state. */
export type HeatingState = "active" | "idle";

export interface EnyoDiagnosticsForecastInverterAppliance {
    type: EnyoApplianceTypeEnum.Inverter;
    applianceId: string;
    values: {
        powerW: number;
        lastUpdateIso: string;
    };
}

export interface EnyoDiagnosticsForecastStorageAppliance {
    type: EnyoApplianceTypeEnum.Storage;
    applianceId: string;
    values: {
        /** < 0 discharge, > 0 charging*/
        powerW: number;
        socPercent: number;
    };
}

export interface EnyoDiagnosticsForecastChargerAppliance {
    applianceId: string;
    type: EnyoApplianceTypeEnum.Charger;
    values: {
        chargingPowerW?: number;
        isCharging: boolean;
        chargeMode?: EnyoChargeModeEnum;
    };
}

export interface EnyoDiagnosticsForecastHeatpumpAppliance {
    type: EnyoApplianceTypeEnum.Heatpump;
    applianceId: string;
    values: {
        powerW?: number;
        flowTemperatureC?: number;
        roomTemperatureC?: number;
        dhwTemperatureC?: number;
        bufferTankTemperatureC?: number;
    };
}

/** Per-appliance forecast data for an air conditioning unit. */
export interface EnyoDiagnosticsForecastAirConditioningAppliance {
    type: EnyoApplianceTypeEnum.AirConditioning;
    applianceId: string;
    values: {
        /** Current power consumption in Watts. */
        powerW?: number;
        /** Current operating mode of the air conditioning unit. */
        operationMode?: EnyoAirConditioningApplianceModeEnum;
    };
}

export type EnyoDiagnosticsForecastAppliance = EnyoDiagnosticsForecastInverterAppliance
    | EnyoDiagnosticsForecastStorageAppliance
    | EnyoDiagnosticsForecastChargerAppliance
    | EnyoDiagnosticsForecastHeatpumpAppliance
    | EnyoDiagnosticsForecastAirConditioningAppliance;

/** Aggregated current state of the entire energy system. */
export interface EnyoDiagnosticsCurrentState {
    // System-level aggregates
    totalPvPowerW: number | undefined;
    totalBatteryPowerW: number | undefined;
    totalBatterySoCPercent: number | undefined;
    totalGridPowerW: number | undefined;
    totalHeatpumpPowerW: number | undefined;
    totalAirConditioningPowerW: number | undefined;
    totalChargerPowerW: number | undefined;
    // Per-appliance current state
    appliances: EnyoDiagnosticsCurrentStateAppliance[];
}

export type EnyoDiagnosticsCurrentStateAppliance =
    | EnyoDiagnosticsCurrentStateBatteryAppliance
    | EnyoDiagnosticsCurrentStateInverterAppliance
    | EnyoDiagnosticsCurrentStateHeatpumpAppliance
    | EnyoDiagnosticsCurrentStateChargerAppliance
    | EnyoDiagnosticsCurrentStateAirConditioningAppliance;

export interface EnyoDiagnosticsCurrentStateInverterAppliance {
    type: EnyoApplianceTypeEnum.Inverter;
    applianceId: string;
    values: {
        powerW: number;
        lastUpdateIso: string;
    };
}

export interface EnyoDiagnosticsCurrentStateBatteryAppliance {
    type: EnyoApplianceTypeEnum.Storage;
    applianceId: string;
    values: {
        /** < 0 discharge, > 0 charging*/
        powerW?: number;
        socPercent: number;
        capacityWh?: number;
    };
}

export interface EnyoDiagnosticsCurrentStateHeatpumpAppliance {
    type: EnyoApplianceTypeEnum.Heatpump;
    applianceId: string;
    values: {
        powerW?: number;
        roomTemperatureC?: number;
        dhwTemperatureC?: number;
        bufferTankTemperatureC?: number;
    };
}

export interface EnyoDiagnosticsCurrentStateChargerAppliance {
    applianceId: string;
    type: EnyoApplianceTypeEnum.Charger;
    values: {
        evConnected: boolean;
        requiredKwhToCharge: number | undefined;
        targetCompletionIso?: string;
        chargingPowerW: number | undefined;
        chargeMode?: EnyoChargeModeEnum;
    };
}

/** Current state snapshot for an air conditioning appliance. */
export interface EnyoDiagnosticsCurrentStateAirConditioningAppliance {
    type: EnyoApplianceTypeEnum.AirConditioning;
    applianceId: string;
    values: {
        /** Current power consumption in Watts. */
        powerW?: number;
        /** Current operating mode of the air conditioning unit. */
        operationMode?: EnyoAirConditioningApplianceModeEnum;
        /** Current room temperature in Celsius. */
        roomTemperatureC?: number;
        /** Target temperature in Celsius. */
        targetTemperatureC?: number;
    };
}

/** A single time bucket within a forecast. */
export interface EnyoDiagnosticsForecastBucket {
    timestampIso: string;
    relativeSeconds: number;
    gridConsumptionPricePerKwh: number;
    gridFeedInPricePerKwh: number;
    /** Optional per-source price and available power breakdown. */
    priceTable?: EnyoDiagnosticsPriceTableEntry[];
    // Home consumption (optional)
    homeConsumptionW?: number;
    homeConsumptionWh?: number;
    // PV (optional)
    pvProductionW?: number;
    pvProductionWh?: number;
    // Battery (optional)
    batterySoCPercent?: number;
    batteryPowerW?: number;
    // EV (optional)
    evChargingPowerW?: number;
    evChargingPowerWh?: number;
    carConnected?: boolean;
    // Heatpump (optional)
    heatpumpPowerW?: number;
    heatpumpPowerWh?: number;
    outdoorTemperatureC?: number;
    dhwTemperatureC?: number;
    dhwState?: DhwState;
    heatingState?: HeatingState;
    // Air conditioning (optional)
    airConditioningPowerW?: number;
    airConditioningPowerWh?: number;
}

/** Complete forecast with per-bucket data, appliance breakdowns, and cost totals. */
export interface EnyoDiagnosticsForecast {
    /** Time-series forecast buckets. */
    buckets: EnyoDiagnosticsForecastBucket[];
    /** Per-appliance forecast data. */
    applianceBuckets: EnyoDiagnosticsForecastAppliance[];
    /** Appliance types included in this forecast. */
    availableAppliances: EnyoApplianceTypeEnum[];
    /** ISO 8601 timestamp when this forecast was generated. */
    generatedAtIso: string;
    /** Total estimated cost in EUR. */
    totalCostEur: number;
    /** Total estimated grid import in kWh. */
    totalGridImportKwh: number;
    /** Total estimated grid export in kWh. */
    totalGridExportKwh: number;
}

// ─── Action-based control plan ──────────────────────────────

/**
 * Enum of all control plan action types.
 * Each value represents a specific action the energy manager can plan for an appliance.
 */
export enum EnyoDiagnosticsControlActionEnum {
    /** Block the battery from discharging. */
    BatteryBlockDischarge = 'battery_block_discharge',
    /** Charge the battery from the grid. */
    BatteryChargeFromGrid = 'battery_charge_from_grid',
    /** Force the battery to discharge. */
    BatteryForceDischarge = 'battery_force_discharge',
    /** Battery is charging from PV surplus (observational, not a command). */
    BatteryChargingFromPv = 'battery_charging_from_pv',
    /** Battery is discharging into the home (observational, not a command). */
    BatteryDischargingIntoHome = 'battery_discharging_into_home',
    /** Start charging the EV. */
    EvStartCharge = 'ev_start_charge',
    /** Pause charging the EV. */
    EvPauseCharge = 'ev_pause_charge',
    /** Boost domestic hot water production via heat pump. */
    HeatpumpDhwBoost = 'heatpump_dhw_boost',
    /** Address room overheating via heat pump. */
    HeatpumpRoomOverheating = 'heatpump_room_overheating',
    /** Boost buffer tank temperature via heat pump. */
    HeatpumpBufferTankBoost = 'heatpump_buffer_tank_boost',
    /** Announce available power to the heat pump. */
    HeatpumpAvailablePowerAnnouncement = 'heatpump_available_power_announcement',
    /** Start cooling via air conditioning. */
    AirConditioningStartCooling = 'air_conditioning_start_cooling',
    /** Stop cooling via air conditioning. */
    AirConditioningStopCooling = 'air_conditioning_stop_cooling',
    /** Start heating via air conditioning. */
    AirConditioningStartHeating = 'air_conditioning_start_heating',
    /** Stop heating via air conditioning. */
    AirConditioningStopHeating = 'air_conditioning_stop_heating',
}

/**
 * Enum of reason types explaining why an action was planned.
 * Used to attach context to actions for logging, debugging, and UI display.
 */
export enum EnyoDiagnosticsActionReasonTypeEnum {
    /** Action planned because the electricity price is below a configured threshold. */
    ElectricityPriceBelowThreshold = 'electricity-price-below-threshold',
    /** Action planned because the electricity price is above a configured threshold. */
    ElectricityPriceAboveThreshold = 'electricity-price-above-threshold',
    /** Action planned because PV surplus is available. */
    PvSurplusAvailable = 'pv-surplus-available',
    /** Action planned because PV surplus is unavailable. */
    PvSurplusUnavailable = 'pv-surplus-unavailable',
    /** Action planned because battery capacity is available. */
    BatteryCapacityAvailable = 'battery-capacity-available',
    /** Action planned because battery capacity is unavailable. */
    BatteryCapacityUnavailable = 'battery-capacity-unavailable',
    /** Action planned because the battery state of charge is low. */
    BatterySoCLow = 'battery-soc-low',
    /** Action planned because the battery state of charge is high. */
    BatterySoCHigh = 'battery-soc-high',
    /** Action planned based on the EV charging schedule. */
    EvChargingSchedule = 'ev-charging-schedule',
    /** Action planned because of a grid operator power limitation. */
    GridOperatorPowerLimitation = 'grid-operator-power-limitation',
    /** Action planned because the DHW temperature is low. */
    DhwTemperatureLow = 'dhw-temperature-low',
    /** Action planned because the room temperature is high. */
    RoomTemperatureHigh = 'room-temperature-high',
    /** Action planned because the buffer tank temperature is low. */
    BufferTankTemperatureLow = 'buffer-tank-temperature-low',
    /** Action planned because the home consumption is high. */
    HomeConsumptionHigh = 'home-consumption-high',
    /** Action planned because the room temperature is low. */
    RoomTemperatureLow = 'room-temperature-low',
}

/**
 * Structured reason explaining why an action was planned.
 * Provides context such as pricing information, capacity, power, or temperature values.
 */
export interface EnyoDiagnosticsActionReason {
    /** The reason type indicating why this action was planned. */
    type: EnyoDiagnosticsActionReasonTypeEnum;
    /** Electricity price per kWh that influenced this action. */
    electricityPricePerKwh?: number;
    /** Currency of the electricity price. */
    currency?: EnyoCurrencyEnum;
    /** Relevant capacity in kWh. */
    capacityKwh?: number;
    /** Relevant power in Watts. */
    powerW?: number;
    /** Relevant temperature in Celsius. */
    temperatureC?: number;
    /** Relevant state of charge as a percentage. */
    socPercent?: number;
}

/**
 * Base interface for all control plan actions.
 * Each specific action interface extends this with narrowed discriminant fields.
 */
export interface EnyoDiagnosticsControlActionBase {
    /** Discriminant identifying the specific action type. */
    action: EnyoDiagnosticsControlActionEnum;
    /** Appliance type this action applies to. */
    type: EnyoApplianceTypeEnum;
    /** Target appliance ID. */
    applianceId: string;
    /** ISO 8601 timestamp when this action starts. */
    timestampIso: string;
    /** Duration of this action in minutes. */
    durationInMinutes: number;
    /** Whether this action sends a command to hardware ({@code true}) or is observational ({@code false}). */
    isCommand: boolean;
    /** Reason why this action was planned. */
    reason: EnyoDiagnosticsActionReason;
}

// ─── Battery actions ────────────────────────────────────────

/** Battery action: block the battery from discharging. */
export interface EnyoDiagnosticsStorageBlockDischargeAction extends EnyoDiagnosticsControlActionBase {
    action: EnyoDiagnosticsControlActionEnum.BatteryBlockDischarge;
    type: EnyoApplianceTypeEnum.Storage;
    isCommand: true;
    /** Target power in Watts. */
    powerW: number;
    /** Optional target state of charge as a percentage. */
    targetSoCPercent?: number;
}

/** Battery action: charge the battery from the grid. */
export interface EnyoDiagnosticsStorageChargeFromGridAction extends EnyoDiagnosticsControlActionBase {
    action: EnyoDiagnosticsControlActionEnum.BatteryChargeFromGrid;
    type: EnyoApplianceTypeEnum.Storage;
    isCommand: true;
    /** Target power in Watts. */
    powerW: number;
    /** Optional target state of charge as a percentage. */
    targetSoCPercent?: number;
}

/** Battery action: force the battery to discharge. */
export interface EnyoDiagnosticsStorageForceDischargeAction extends EnyoDiagnosticsControlActionBase {
    action: EnyoDiagnosticsControlActionEnum.BatteryForceDischarge;
    type: EnyoApplianceTypeEnum.Storage;
    isCommand: true;
    /** Target power in Watts. */
    powerW: number;
    /** Optional target state of charge as a percentage. */
    targetSoCPercent?: number;
}

/** Battery action: battery is charging from PV surplus (observational, not a command). */
export interface EnyoDiagnosticsStorageChargingFromPvAction extends EnyoDiagnosticsControlActionBase {
    action: EnyoDiagnosticsControlActionEnum.BatteryChargingFromPv;
    type: EnyoApplianceTypeEnum.Storage;
    isCommand: false;
    /** Power in Watts being charged from PV. */
    powerW: number;
    /** Current state of charge as a percentage. */
    socPercent?: number;
}

/** Battery action: battery is discharging into the home (observational, not a command). */
export interface EnyoDiagnosticsStorageDischargingIntoHomeAction extends EnyoDiagnosticsControlActionBase {
    action: EnyoDiagnosticsControlActionEnum.BatteryDischargingIntoHome;
    type: EnyoApplianceTypeEnum.Storage;
    isCommand: false;
    /** Power in Watts being discharged into the home. */
    powerW: number;
    /** Current state of charge as a percentage. */
    socPercent?: number;
}

// ─── EV charger actions ─────────────────────────────────────

/** EV charger action: start charging the EV. */
export interface EnyoDiagnosticsChargerStartChargeAction extends EnyoDiagnosticsControlActionBase {
    action: EnyoDiagnosticsControlActionEnum.EvStartCharge;
    type: EnyoApplianceTypeEnum.Charger;
    isCommand: true;
    /** Charging power in Watts. */
    chargingPowerW: number;
    /** Optional charging limit in kW. */
    chargingLimitKw?: number;
}

/** EV charger action: pause charging the EV. */
export interface EnyoDiagnosticsChargerPauseChargeAction extends EnyoDiagnosticsControlActionBase {
    action: EnyoDiagnosticsControlActionEnum.EvPauseCharge;
    type: EnyoApplianceTypeEnum.Charger;
    isCommand: true;
}

// ─── Heatpump actions ───────────────────────────────────────

/** Heatpump action: boost domestic hot water production. */
export interface EnyoDiagnosticsHeatpumpDhwBoostAction extends EnyoDiagnosticsControlActionBase {
    action: EnyoDiagnosticsControlActionEnum.HeatpumpDhwBoost;
    type: EnyoApplianceTypeEnum.Heatpump;
    isCommand: true;
    /** Target power in Watts. */
    powerW: number;
    /** Optional target temperature in Celsius. */
    targetTempC?: number;
    /** Optional current domestic hot water temperature in Celsius. */
    currentTemperatureC?: number;
    /** Optional current outdoor temperature in Celsius. */
    outdoorTemperatureC?: number;
}

/** Heatpump action: address room overheating. */
export interface EnyoDiagnosticsHeatpumpRoomOverheatingAction extends EnyoDiagnosticsControlActionBase {
    action: EnyoDiagnosticsControlActionEnum.HeatpumpRoomOverheating;
    type: EnyoApplianceTypeEnum.Heatpump;
    isCommand: true;
    /** Target power in Watts. */
    powerW: number;
    /** Optional target temperature in Celsius. */
    targetTempC?: number;
    /** Optional current room temperature in Celsius. */
    currentTemperatureC?: number;
    /** Optional current outdoor temperature in Celsius. */
    outdoorTemperatureC?: number;
}

/** Heatpump action: boost buffer tank temperature. */
export interface EnyoDiagnosticsHeatpumpBufferTankBoostAction extends EnyoDiagnosticsControlActionBase {
    action: EnyoDiagnosticsControlActionEnum.HeatpumpBufferTankBoost;
    type: EnyoApplianceTypeEnum.Heatpump;
    isCommand: true;
    /** Target power in Watts. */
    powerW: number;
    /** Optional target temperature in Celsius. */
    targetTempC?: number;
    /** Optional current room temperature in Celsius. */
    currentTemperatureC?: number;
    /** Optional current outdoor temperature in Celsius. */
    outdoorTemperatureC?: number;
}

/** Heatpump action: announce available power to the heat pump. */
export interface EnyoDiagnosticsHeatpumpAvailablePowerAnnouncementAction extends EnyoDiagnosticsControlActionBase {
    action: EnyoDiagnosticsControlActionEnum.HeatpumpAvailablePowerAnnouncement;
    type: EnyoApplianceTypeEnum.Heatpump;
    isCommand: true;
    /** Available power in Watts. */
    powerW: number;
}

// ─── Air conditioning actions ──────────────────────────────

/** Air conditioning action: start cooling. */
export interface EnyoDiagnosticsAirConditioningStartCoolingAction extends EnyoDiagnosticsControlActionBase {
    action: EnyoDiagnosticsControlActionEnum.AirConditioningStartCooling;
    type: EnyoApplianceTypeEnum.AirConditioning;
    isCommand: true;
    /** Target power in Watts. */
    powerW?: number;
    /** Optional target temperature in Celsius. */
    targetTempC?: number;
    /** Optional current room temperature in Celsius. */
    currentTemperatureC?: number;
    /** Optional current outdoor temperature in Celsius. */
    outdoorTemperatureC?: number;
}

/** Air conditioning action: stop cooling. */
export interface EnyoDiagnosticsAirConditioningStopCoolingAction extends EnyoDiagnosticsControlActionBase {
    action: EnyoDiagnosticsControlActionEnum.AirConditioningStopCooling;
    type: EnyoApplianceTypeEnum.AirConditioning;
    isCommand: true;
}

/** Air conditioning action: start heating. */
export interface EnyoDiagnosticsAirConditioningStartHeatingAction extends EnyoDiagnosticsControlActionBase {
    action: EnyoDiagnosticsControlActionEnum.AirConditioningStartHeating;
    type: EnyoApplianceTypeEnum.AirConditioning;
    isCommand: true;
    /** Target power in Watts. */
    powerW?: number;
    /** Optional target temperature in Celsius. */
    targetTempC?: number;
    /** Optional current room temperature in Celsius. */
    currentTemperatureC?: number;
    /** Optional current outdoor temperature in Celsius. */
    outdoorTemperatureC?: number;
}

/** Air conditioning action: stop heating. */
export interface EnyoDiagnosticsAirConditioningStopHeatingAction extends EnyoDiagnosticsControlActionBase {
    action: EnyoDiagnosticsControlActionEnum.AirConditioningStopHeating;
    type: EnyoApplianceTypeEnum.AirConditioning;
    isCommand: true;
}

// ─── Control plan ───────────────────────────────────────────

/** Union of all control plan action types. */
export type EnyoDiagnosticsControlAction =
    | EnyoDiagnosticsStorageBlockDischargeAction
    | EnyoDiagnosticsStorageChargeFromGridAction
    | EnyoDiagnosticsStorageForceDischargeAction
    | EnyoDiagnosticsStorageChargingFromPvAction
    | EnyoDiagnosticsStorageDischargingIntoHomeAction
    | EnyoDiagnosticsChargerStartChargeAction
    | EnyoDiagnosticsChargerPauseChargeAction
    | EnyoDiagnosticsHeatpumpDhwBoostAction
    | EnyoDiagnosticsHeatpumpRoomOverheatingAction
    | EnyoDiagnosticsHeatpumpBufferTankBoostAction
    | EnyoDiagnosticsHeatpumpAvailablePowerAnnouncementAction
    | EnyoDiagnosticsAirConditioningStartCoolingAction
    | EnyoDiagnosticsAirConditioningStopCoolingAction
    | EnyoDiagnosticsAirConditioningStartHeatingAction
    | EnyoDiagnosticsAirConditioningStopHeatingAction;

/** Complete control plan with duration-based actions and cost estimates. */
export interface EnyoDiagnosticsControlPlan {
    /** Sequence of planned actions, each with its own duration. */
    actions: EnyoDiagnosticsControlAction[];
    /** ISO 8601 timestamp when this plan was generated. */
    generatedAtIso: string;
    /** Total estimated cost in EUR. */
    totalEstimatedCostEur: number;
    /** Total estimated grid import in kWh. */
    totalGridImportKwh: number;
    /** Total estimated grid export in kWh. */
    totalGridExportKwh: number;
    /** Total estimated savings in EUR. */
    totalEstimatedSavingsEur?: number;
}

// ─── Energy-manager cycle diagnostics ───────────────────────────────────────
//
// Operational telemetry for the energy manager's planning loop. One
// `EnyoEnergyManagerCycleDiagnostics` is published per cycle via
// `EnergyAppDiagnostics.publishCycleDiagnostics` and answers the four
// real ops questions:
//   liveness            — outcome + timestamps
//   latency             — durations
//   throughput & success — commands issued + acknowledgements
//   failure modes       — issues
//
// The shape is deliberately separate from `EnyoDiagnosticsControlPlan`
// (which describes *what* the EM decided to do, published via
// `EnergyAppEnergyManager.publishForecast`) — this surface describes
// *how the EM's planning loop performed*.

/**
 * Outcome of a single energy-manager planning cycle.
 *
 * - `Completed` — the cycle ran end-to-end and dispatched its plan.
 * - `Skipped` — the cycle was intentionally short-circuited (e.g. nothing
 *   to do, prerequisites missing). `outcomeReason` should explain.
 * - `Failed` — the cycle aborted because of an unrecoverable error.
 *   `outcomeReason` should explain.
 */
export enum EnyoEnergyManagerCycleOutcomeEnum {
    /** Cycle ran end-to-end and dispatched its plan. */
    Completed = 'completed',
    /** Cycle was intentionally short-circuited; `outcomeReason` explains why. */
    Skipped = 'skipped',
    /** Cycle aborted because of an unrecoverable error; `outcomeReason` explains. */
    Failed = 'failed',
}

/**
 * What started an energy-manager cycle, reported in
 * {@link EnyoEnergyManagerCycleDiagnostics.trigger}. When several causes
 * coincide, report the one that made the cycle run now rather than later.
 */
export enum EnyoEnergyManagerCycleTriggerEnum {
    /** The regular planning interval elapsed. */
    Timer = 'timer',
    /** First cycle after the energy manager started. */
    Startup = 'startup',
    /** New or changed electricity prices arrived. */
    PriceUpdate = 'price-update',
    /** An appliance appeared, disappeared, or changed state or settings (e.g. a car plugged in). */
    ApplianceChange = 'appliance-change',
    /** The user asked for something, e.g. a charge-now request or a changed energy-manager setting. */
    UserRequest = 'user-request',
    /** A grid operator limitation started, changed or ended. */
    GridLimitationChange = 'grid-limitation-change',
}

/**
 * The discrete phases an energy-manager cycle progresses through. Each
 * phase's wall-clock duration is reported in
 * {@link EnyoEnergyManagerPhaseDuration}.
 */
export enum EnyoEnergyManagerCyclePhaseEnum {
    /** Snapshot the current state of appliances, grid, and tariffs. */
    LoadCurrentState = 'load-current-state',
    /** Fetch / refresh all forecasts needed by the optimizer. */
    FetchForecasts = 'fetch-forecasts',
    /** Run the optimization / planning step. */
    Optimize = 'optimize',
    /** Translate the plan into data-bus commands and dispatch them. */
    DispatchCommands = 'dispatch-commands',
    /** Publish the resulting control plan / forecasts to subscribers. */
    Publish = 'publish',
}

/**
 * Identifies which forecaster a {@link EnyoEnergyManagerForecastUsage}
 * entry refers to. Mirrors the forecaster accessors on
 * `EnergyAppEnergyManager`.
 */
export enum EnyoEnergyManagerForecastTypeEnum {
    /** PV production forecast. */
    PvProduction = 'pv-production',
    /** Battery state-of-charge trajectory forecast. */
    Battery = 'battery',
    /** Whole-home consumption forecast. */
    HomeConsumption = 'home-consumption',
    /** EV charging forecast. */
    EvCharging = 'ev-charging',
    /** Heatpump electrical consumption forecast. */
    HeatpumpConsumption = 'heatpump-consumption',
    /** Heatpump DHW (domestic-hot-water) temperature trajectory forecast. */
    HeatpumpDhwTemperature = 'heatpump-dhw-temperature',
}

/**
 * Severity of an {@link EnyoEnergyManagerIssue} encountered during a
 * cycle.
 *
 * - `Warning` — the cycle continued; this is informational / degraded.
 * - `Error` — the cycle aborted or had to drop work on the floor.
 */
export enum EnyoEnergyManagerIssueSeverityEnum {
    /** Informational / degraded; the cycle continued. */
    Warning = 'warning',
    /** The cycle aborted or had to drop work on the floor. */
    Error = 'error',
}

/**
 * Wall-clock duration spent in one cycle phase.
 */
export interface EnyoEnergyManagerPhaseDuration {
    /** Which phase this measurement belongs to. */
    phase: EnyoEnergyManagerCyclePhaseEnum;
    /** Wall-clock duration spent in the phase, in milliseconds. */
    durationMs: number;
}

/**
 * One forecaster call the cycle made — useful to spot which forecaster
 * is slow or failing.
 */
export interface EnyoEnergyManagerForecastUsage {
    /** Which forecaster was called. */
    forecastType: EnyoEnergyManagerForecastTypeEnum;
    /** Appliance the forecaster was scoped to, when applicable (e.g. per-battery). */
    applianceId?: string;
    /** Wall-clock duration of the forecaster call, in milliseconds. */
    durationMs: number;
    /** Whether the call succeeded. `false` should be paired with an entry in `issues`. */
    ok: boolean;
    /**
     * Age of the forecast the cycle used, in seconds: time from when the
     * forecast was computed to the cycle's start. Large values mean the cycle
     * planned on an old forecast, e.g. because the forecaster serves a cache or
     * its last refresh failed. Omit when unknown.
     */
    ageSeconds?: number;
}

/**
 * Number of commands of a given data-bus message kind that the energy
 * manager issued during the cycle.
 */
export interface EnyoEnergyManagerCommandCount {
    /** Data-bus message kind issued (e.g. `EnyoDataBusMessageEnum.SetStorageScheduleV1`). */
    messageType: EnyoDataBusMessageEnum;
    /** How many commands of this type the cycle issued. Non-negative integer. */
    count: number;
}

/**
 * Aggregated acknowledgement outcomes (since the previous cycle) for a
 * given data-bus message kind. Counts come from
 * `EnyoDataBusCommandAcknowledgeV1.answer`.
 *
 * Reported per cycle as a *delta* — the counts cover acknowledgements
 * received between the end of the previous cycle and this one — so
 * dashboards can chart rejection rates aligned to cycle boundaries.
 */
export interface EnyoEnergyManagerCommandAcknowledgement {
    /** Data-bus message kind these acks correspond to. */
    messageType: EnyoDataBusMessageEnum;
    /** Number of acks that came back `Accepted`. Non-negative integer. */
    accepted: number;
    /** Number of acks that came back `Rejected`. Non-negative integer. */
    rejected: number;
    /** Number of acks that came back `NotSupported`. Non-negative integer. */
    notSupported: number;
}

/**
 * Number of appliances of one type with an open request in a cycle.
 *
 * @deprecated Report each appliance in
 * {@link EnyoEnergyManagerCycleDiagnostics.applianceSteering} instead.
 */
export interface EnyoEnergyManagerApplianceCount {
    /** Which appliance type this count is for. */
    applianceType: EnyoApplianceTypeEnum;
    /** How many appliances of this type had an open request this cycle. Non-negative integer. */
    count: number;
}

/**
 * Whether the energy manager steers an appliance, as reported in
 * {@link EnyoEnergyManagerApplianceSteering.state}.
 */
export enum EnyoEnergyManagerApplianceSteeringStateEnum {
    /** The energy manager is steering the appliance: it has an open request or command this cycle. */
    Active = 'active',
    /** The appliance can be steered, but the energy manager has nothing for it to do this cycle. */
    Idle = 'idle',
    /**
     * The energy manager cannot steer the appliance, e.g. the integration does not allow
     * control, the appliance declares no feature the energy manager can control, or the grid
     * operator blocks it via SG Ready. `reasonCode` and `reasonCodeEnum` say why.
     */
    Blocked = 'blocked',
    /** The user switched off energy-manager control for this appliance or its category. */
    SwitchedOff = 'switched-off',
}

/**
 * Why the energy manager cannot steer an appliance, as a closed set — the
 * owner-facing counterpart of the free-form
 * {@link EnyoEnergyManagerApplianceSteering.reasonCode}.
 *
 * Reported in {@link EnyoEnergyManagerApplianceSteering.reasonCodeEnum} and in
 * the context of {@link EnyoDataBusCommandReasonTypeEnum.ApplianceNotSteerable}.
 */
export enum EnyoApplianceSteeringReasonCodeEnum {
    /** The owner switched off energy-manager control for this appliance or its category. */
    ControlSwitchedOffByOwner = 'control-switched-off-by-owner',
    /** The integration only monitors the appliance — its `controlAllowed` is `false`. */
    MonitorOnly = 'monitor-only',
    /** The appliance declares no feature the energy manager can steer. */
    NoControllableFeature = 'no-controllable-feature',
    /** The appliance reports it can take 0 W right now. */
    ApplianceStatesZeroPower = 'appliance-states-zero-power',
    /** The grid operator blocks the appliance via the SG Ready block relay. */
    SgReadyBlocked = 'sg-ready-blocked',
    /** The vendor's interface cannot do what steering needs. */
    InterfaceLimitation = 'interface-limitation',
}

/**
 * Steering state of one appliance in an energy-manager cycle: whether the energy manager
 * steers it, why not, and since when.
 *
 * Reported per appliance, not per category, so a site with two appliances of one type
 * shows each of them. Together with {@link sinceIso} it answers questions like "which
 * heatpumps have been blocked for more than 7 days, and why" with a single read, without
 * counting cycles or parsing messages.
 */
export interface EnyoEnergyManagerApplianceSteering {
    /** ID of the appliance. Each appliance appears at most once per cycle. */
    applianceId: string;
    /** Type of the appliance. */
    applianceType: EnyoApplianceTypeEnum;
    /** Whether the energy manager steers the appliance this cycle. */
    state: EnyoEnergyManagerApplianceSteeringStateEnum;
    /**
     * Short, stable kebab-case code for why the appliance is in this state, for grouping in
     * fleet queries and dashboards. Required when {@link state} is
     * {@link EnyoEnergyManagerApplianceSteeringStateEnum.Blocked}; optional otherwise.
     *
     * Use the same code for the same cause across all appliance types, e.g.
     * `'control-not-allowed'`, `'no-controllable-feature'`, `'sg-ready-blocked'`,
     * `'appliance-offline'` or `'control-disabled-by-user'`.
     */
    reasonCode?: string;
    /**
     * Optional human-readable detail, e.g. the decision's own explanation.
     * English, for diagnostics only — never shown to the owner; that is
     * {@link ownerReason}.
     */
    reason?: string;
    /**
     * Why the appliance cannot be steered, from the closed
     * {@link EnyoApplianceSteeringReasonCodeEnum} set. Set whenever
     * {@link state} is
     * {@link EnyoEnergyManagerApplianceSteeringStateEnum.Blocked} or
     * {@link EnyoEnergyManagerApplianceSteeringStateEnum.SwitchedOff}.
     *
     * When set, use the same string as {@link reasonCode}, so fleet queries
     * grouping by the free-form code keep working.
     */
    reasonCodeEnum?: EnyoApplianceSteeringReasonCodeEnum;
    /**
     * The owner-facing explanation, shaped like a command reason so the app
     * renders it the same way. Its type is
     * {@link EnyoDataBusCommandReasonTypeEnum.ApplianceNotSteerable}, with
     * `context.steering` matching {@link reasonCodeEnum}. Set whenever
     * {@link state} is
     * {@link EnyoEnergyManagerApplianceSteeringStateEnum.Blocked} or
     * {@link EnyoEnergyManagerApplianceSteeringStateEnum.SwitchedOff}.
     */
    ownerReason?: EnyoDataBusCommandReason;
    /**
     * ISO 8601 timestamp when the appliance entered this {@link state} (with this
     * {@link reasonCode}). Carry it over unchanged from cycle to cycle while state and reason
     * code stay the same, and reset it when either changes. Must not be after the cycle's
     * `cycleCompletedAtIso`.
     */
    sinceIso: string;
}

/**
 * A single problem encountered while running the cycle — a forecast
 * fetch failure, a constraint violation, an appliance that had to be
 * skipped, etc.
 *
 * `code` is a short, stable, kebab-case identifier (e.g.
 * `'forecast-fetch-failed'`, `'no-storage-headroom'`) intended for
 * grouping in dashboards / alerts; `message` is the human-readable
 * detail. Implementations SHOULD cap the per-cycle list at a sensible
 * upper bound (e.g. 50) to keep the payload small.
 */
export interface EnyoEnergyManagerIssue {
    /** Severity — controls whether the issue is a warning or an error. */
    severity: EnyoEnergyManagerIssueSeverityEnum;
    /** Short, stable kebab-case identifier suitable for grouping in dashboards. */
    code: string;
    /** Human-readable detail. */
    message: string;
    /** Optional appliance the issue is scoped to. */
    applianceId?: string;
    /**
     * How often this issue (same `severity`, `code` and `applianceId`)
     * occurred in the cycle, when the publisher merged repeats into one entry.
     * Positive integer; omitted means `1`. Merging keeps the list short under
     * the per-cycle cap.
     */
    count?: number;
}

/**
 * How current the inputs of an energy-manager cycle were when it started —
 * reported in {@link EnyoEnergyManagerCycleDiagnostics.inputFreshness}, so a
 * plan built on stale data can be told apart from a bad plan.
 *
 * Forecast ages are reported per forecaster call in
 * {@link EnyoEnergyManagerForecastUsage.ageSeconds}. Every field is optional:
 * omit what the energy manager does not track.
 */
export interface EnyoEnergyManagerInputFreshness {
    /**
     * Age of the electricity prices the cycle used, in seconds: time from when
     * the energy manager last received prices to the cycle's start.
     */
    pricesAgeSeconds?: number;
    /**
     * ISO 8601 end of the last price period known at the cycle's start. When
     * it lies before the end of the planning horizon, the later part of the
     * plan had no prices to work with.
     */
    pricesKnownUntilIso?: string;
    /**
     * The appliance whose state was the oldest the cycle used (e.g. the last
     * meter or SoC reading), and how old it was. Only the single oldest one is
     * reported; omit it when every state was current.
     */
    stalestApplianceState?: EnyoEnergyManagerStaleApplianceState;
}

/**
 * The oldest appliance state an energy-manager cycle planned with, see
 * {@link EnyoEnergyManagerInputFreshness.stalestApplianceState}.
 */
export interface EnyoEnergyManagerStaleApplianceState {
    /** ID of the appliance. */
    applianceId: string;
    /** Age of its latest state at the cycle's start, in seconds. */
    ageSeconds: number;
}

/**
 * A grid operator limitation the energy manager planned around in a cycle
 * (§14a EnWG consumption cap, or a feed-in cap), reported in
 * {@link EnyoEnergyManagerCycleDiagnostics.gridLimitations}. It mirrors the
 * `GridOperatorPowerLimitationV1` / `GridOperatorPowerProductionLimitationV1`
 * command the energy manager received, so a plan that looks too cautious can
 * be traced to the limit that caused it.
 */
export interface EnyoEnergyManagerGridLimitation {
    /** Whether the limit caps grid consumption or feed-in. */
    type: EnyoGridOperatorLimitTypeEnum;
    /** The limit in watts, as received from the grid operator (`powerLimitationW`). */
    limitW: number;
    /** ISO 8601 timestamp when the limit came into force, if known. */
    sinceIso?: string;
    /** ISO 8601 timestamp when the limit ends, as received (`endTimestampIso`). */
    untilIso?: string;
    /** ID of the command message that set the limit, for correlation. */
    commandMessageId?: string;
}

/**
 * Operational telemetry for one energy-manager cycle — published once
 * per cycle (typically at the end of the cycle so timings are final)
 * via `EnergyAppDiagnostics.publishCycleDiagnostics`.
 *
 * Intentionally complementary to `EnergyAppEnergyManager.publishForecast`:
 * `publishForecast` ships the *plan* (what the EM decided to do);
 * `publishCycleDiagnostics` ships the *health of the planning loop*
 * (how long it took, what it dispatched, what went wrong).
 */
export interface EnyoEnergyManagerCycleDiagnostics {
    /** ISO 8601 timestamp when the cycle started. */
    cycleStartedAtIso: string;
    /** ISO 8601 timestamp when the cycle completed. MUST be ≥ `cycleStartedAtIso`. */
    cycleCompletedAtIso: string;
    /** Overall cycle outcome. */
    outcome: EnyoEnergyManagerCycleOutcomeEnum;
    /** Required when `outcome` is `Skipped` or `Failed`; explains the reason. */
    outcomeReason?: string;
    /** What started this cycle. Optional so older publishers stay valid. */
    trigger?: EnyoEnergyManagerCycleTriggerEnum;
    /**
     * Number of this cycle since the energy manager started: `1` for the first
     * cycle, counting up by one per cycle. A gap means published diagnostics
     * were lost; a drop back to `1` means a restart.
     */
    cycleSequence?: number;
    /**
     * Version of the energy manager's planning logic, e.g. `'2026.12-a'`, so
     * the fleet can compare behaviour before and after a change. Bump it when
     * the planning behaviour changes; the host already records the app version
     * separately.
     */
    strategyVersion?: string;

    /** Total wall-clock duration of the cycle, in milliseconds. Non-negative finite. */
    totalDurationMs: number;
    /**
     * Per-phase wall-clock durations. May be a partial set when an early
     * phase aborted the cycle. The sum of `phaseDurations[].durationMs`
     * MUST NOT exceed `totalDurationMs`.
     */
    phaseDurations: EnyoEnergyManagerPhaseDuration[];

    /** One entry per forecaster call the cycle performed. */
    forecastsConsumed: EnyoEnergyManagerForecastUsage[];

    /** Commands issued this cycle, aggregated by data-bus message kind. */
    commandsIssued: EnyoEnergyManagerCommandCount[];
    /**
     * Acknowledgements received between the previous cycle and this one,
     * aggregated by data-bus message kind. Reported as a per-cycle delta
     * (NOT a running total) so dashboards can chart rejection rates
     * aligned to cycle boundaries.
     */
    commandAcknowledgements: EnyoEnergyManagerCommandAcknowledgement[];

    /**
     * Per appliance type, how many appliances had an open request this cycle.
     *
     * @deprecated Use {@link applianceSteering}, which reports every appliance with its state,
     * reason and since when. Still required so existing consumers keep working.
     */
    appliancesManaged: EnyoEnergyManagerApplianceCount[];
    /**
     * Steering state of every appliance the energy manager knows, one entry per appliance:
     * whether it is steered (`active`), could be steered but has nothing to do (`idle`),
     * cannot be steered (`blocked`), or was switched off by the user (`switched-off`).
     *
     * Optional so older publishers stay valid. A publisher that throttles or deduplicates
     * diagnostics must treat a change of any entry's `state` or `reasonCode` as a change and
     * publish it, so a newly blocked appliance shows up without waiting for the next
     * periodic publish.
     */
    applianceSteering?: EnyoEnergyManagerApplianceSteering[];
    /**
     * Length of the planning horizon the cycle actually produced a plan
     * for, in minutes. `0` is allowed (e.g. when `outcome` is `Skipped`
     * or `Failed`).
     */
    plannedHorizonMinutes: number;

    /** How current the cycle's inputs were when it started. Optional. */
    inputFreshness?: EnyoEnergyManagerInputFreshness;
    /**
     * Grid operator limitations in force during the cycle. An empty array
     * means none was in force; omitted means the publisher does not report it.
     */
    gridLimitations?: EnyoEnergyManagerGridLimitation[];

    /**
     * Issues encountered while running this cycle. Bounded by the
     * publisher — implementations SHOULD cap at a sensible upper bound
     * (e.g. 50) to keep the payload small.
     */
    issues: EnyoEnergyManagerIssue[];
}
