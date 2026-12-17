import {
    EnyoAppliance,
    EnyoApplianceBatteryState,
    EnyoApplianceErrorCode,
    EnyoApplianceSignalState,
    EnyoApplianceStateEnum,
    EnyoApplianceStatusEnum,
    EnyoApplianceTypeEnum
} from "./enyo-appliance.js";
import type {EnyoAutomationTriggerData} from "./enyo-automation.js";
import type {EnyoLegionellaRunStateEnum, EnyoLegionellaSlot} from "./enyo-legionella.js";
import {EnyoSourceEnum} from "./enyo-source.enum.js";
import {EnyoOcppRelativeSchedule} from "./enyo-ocpp.js";
import {
    EnyoChargerAppliancePhase,
    EnyoChargerApplianceStatusEnum,
    EnyoChargerApplianceSuspendedReasonEnum
} from "./enyo-charger-appliance.js";
import {
    PreviewChargingSchedule,
    PreviewChargingScheduleCostComparison,
    PreviewChargingScheduleUnavailableReasonEnum
} from "./enyo-energy-manager.js";
import type {EnergyManagerFeatureEnum} from "./enyo-energy-manager.js";
import type {EnyoBatteryFeature} from "./enyo-battery-appliance.js";
import {
    EnyoVehicleSocSourceEnum,
    EnyoVehicleSocUnavailableReasonEnum
} from "./enyo-vehicle.js";
import type {
    EnyoCalibrationRequestOriginEnum,
    EnyoCalibrationRun
} from "./enyo-calibration.js";
import {EnyoEnergyPrices} from "./enyo-energy-prices.js";
import {EnyoCurrencyEnum} from "./enyo-currency.js";
import {EnyoHeatpumpApplianceModeEnum, EnyoHeatpumpProgramModeEnum} from "./enyo-heatpump-appliance.js";
import type {EnyoHeatpumpTimeProgram} from "./enyo-heatpump-appliance.js";
import type {EnyoCascadeStatusEnum} from "./enyo-meter-cascade.js";
import type {
    EnyoFlexibilityHeatpumpTargetTypeEnum,
    EnyoFlexibilityPowerBand,
    EnyoFlexibilityProgress,
    EnyoFlexibilityTargetEnum,
    EnyoFlexibilityTargetPower
} from "./enyo-flexibility-announcement.js";
import {EnyoSmartPlugApplianceStateEnum} from "./enyo-smart-plug-appliance.js";
import {EnyoDryContactApplianceStateEnum} from "./enyo-dry-contact-appliance.js";
import type {EnyoRoomControlModeEnum} from "./enyo-temperature-sensor-appliance.js";
import {EnyoAirConditioningApplianceModeEnum, EnyoAirConditioningOptimizationModeEnum} from "./enyo-air-conditioning-appliance.js";
import {EnergyAppPackageCategory} from "../energy-app-package-definition.js";
import {EnyoPackageConfigurationTranslatedValue} from "./enyo-settings.js";
import type {EnyoEnergyDistributionSnapshot} from "./enyo-energy-distribution.js";
import type {EnergyManagerBatteryEvDischargeModeEnum} from "./enyo-energy-manager-settings.js";
import type {ForecastResolutionEnum} from "./enyo-forecasting.js";
import type {EnyoInverterApplianceAvailableFeaturesEnum} from "./enyo-inverter-appliance.js";
import type {EnyoApplianceSteeringReasonCodeEnum} from "./enyo-diagnostics.js";
import type {
    EnyoHeatpumpRecommendation,
    EnyoHeatpumpRecommendationAnswerEnum,
    EnyoHeatpumpRecommendationStateEnum,
    EnyoHeatpumpRecommendationStopReasonEnum,
} from "./enyo-heatpump-recommendation.js";

/**
 * Enum representing the reason type for why a data bus command was issued.
 * Used to attach context to commands for logging, debugging, and UI display.
 */
export enum EnyoDataBusCommandReasonTypeEnum {
    /**
     * Command issued because the electricity price is below a configured threshold.
     *
     * Says the *electricity* was cheap. When the slot was in fact ranked by
     * cost per kWh of delivered heat rather than by price alone, add
     * {@link EnyoDataBusCommandReasonContext.efficiency} so the arithmetic is
     * visible — a warm hour at a higher price can still be the cheaper heat.
     *
     * When a battery buys from the grid to cover a later peak, add
     * {@link EnyoDataBusCommandReasonContext.arbitrage} with the buy price and
     * the peak it is for (`sellStartIso`, `sellPricePerKwh`), so the text can
     * say what the buy is for: "Charging at 33.6 ct for the 17:00 peak at
     * 43.7 ct."
     */
    ElectricityPriceBelowThreshold = 'electricity-price-below-threshold',
    /** Command issued because the electricity price is above a configured threshold */
    ElectricityPriceAboveThreshold = 'electricity-price-above-threshold',
    /**
     * Command issued because PV surplus is available.
     *
     * Covers surplus banked into a thermal store as well as surplus consumed
     * right away; describe the store with
     * {@link EnyoDataBusCommandReasonContext.thermalStorage} when it was the
     * store's headroom, not the surplus, that bounded the block.
     */
    PvSurplusAvailable = 'pv-surplus-available',
    /** Command issued because PV surplus is unavailable */
    PvSurplusUnavailable = 'pv-surplus-unavailable',
    /**
     * Command issued because PV surplus exists but is allocated to another
     * appliance. Belongs to the
     * {@link EnyoDataBusCommandReasonCategoryEnum.PvSurplus} category. Set
     * {@link EnyoDataBusCommandReason.inFavourOfApplianceType} so the
     * end-user text can name the appliance that got the surplus instead of
     * saying "elsewhere".
     */
    PvSurplusAllocatedElsewhere = 'pv-surplus-allocated-elsewhere',
    /**
     * The PV surplus is fluctuating (e.g. clouds passing) and the energy manager
     * deliberately holds the appliance's power steady instead of following
     * every dip and peak — "Ladeleistung wird gehalten, solange Wolken
     * durchziehen." / "Charging power held steady while clouds pass."
     *
     * Says the command is a smoothing decision, not a reaction to the surplus
     * being there or gone: told apart from {@link PvSurplusAvailable} and
     * {@link PvSurplusUnavailable}. Set {@link EnyoDataBusCommandReason.powerW}
     * to the power being held. Category
     * {@link EnyoDataBusCommandReasonCategoryEnum.PvSurplus}.
     */
    PvSurplusFluctuating = 'pv-surplus-fluctuating',
    /** Command issued because battery capacity is available */
    BatteryCapacityAvailable = 'battery-capacity-available',
    /** Command issued because battery capacity is unavailable */
    BatteryCapacityUnavailable = 'battery-capacity-unavailable',
    /**
     * Command issued because a grid operator power limitation is active.
     *
     * Only for a limit the grid operator imposed. A cap set by the owner or
     * installer — the desired grid limit, the charger limit — is
     * {@link InstallationLimit}.
     */
    GridOperatorPowerLimitationActive = 'grid-operator-power-limitation-active',
    /** Command issued because a grid operator power limitation is inactive */
    GridOperatorPowerLimitationInactive = 'grid-operator-power-limitation-inactive',
    /** Command issued because the battery state of charge is low */
    BatterySoCLow = 'battery-soc-low',
    /** Command issued because the battery state of charge is high */
    BatterySoCHigh = 'battery-soc-high',
    /** Command issued to follow the planned EV charging schedule */
    EvChargingSchedule = 'ev-charging-schedule',
    /**
     * Command issued as part of a planned/scheduled optimization.
     *
     * The honest type for a proactive block placed by an optimizer — including
     * an efficiency-placed thermal pre-charge, where a store is charged ahead
     * of a forecast cold front and the slot is picked by price divided by COP
     * rather than by price alone.
     *
     * This enum is deliberately closed and coarse: there is no "thermal cost"
     * or "efficiency" member, and consumers must not synthesize one. Explain
     * such a command by pairing this type (category
     * {@link EnyoDataBusCommandReasonCategoryEnum.Schedule}) with
     * {@link EnyoDataBusCommandReason.context} — `forecast` for what was seen
     * coming, `efficiency` for why this slot won, `thermalStorage` for what
     * ends the block, `placement` for when it runs, `arbitrage` for the price
     * spread a battery block was placed for.
     *
     * Also the type for a battery held back (`Discharge 0`) so that stored
     * energy is kept for a later, dearer peak: set `arbitrage.sellStartIso`
     * and `arbitrage.sellPricePerKwh` so the text reads "Stored energy kept for
     * 17:00 (43.7 ct)." Not {@link ElectricityPriceBelowThreshold} — that
     * would say power is cheap for a command that stops the battery.
     */
    ScheduledOptimization = 'scheduled-optimization',
    /** Command issued because the user explicitly requested it */
    UserRequest = 'user-request',
    /**
     * Command issued to protect the device (e.g. overheating or safety limit).
     *
     * When the protection is a minimum on/off time — an appliance kept running
     * (or kept off) to avoid short-cycling its compressor — set
     * {@link EnyoDataBusCommandReasonContext.switching} so the text can say how
     * long the hold lasts instead of a generic "protecting the device". A hold
     * that keeps an appliance OFF after a stop has its own type,
     * {@link RestartDelay}; a session kept running because it must not be
     * paused at all has {@link CannotBePaused}.
     */
    DeviceProtection = 'device-protection',
    /**
     * Command issued because home consumption is high.
     *
     * When the energy manager holds the battery because home consumption — the
     * household plus untracked appliances, tracked appliances excluded — is
     * above the owner's `batteryDischargeBlockAboveHomeConsumptionW`, set
     * {@link EnyoDataBusCommandReasonContext.batteryDischargeBlock} with the
     * threshold, {@link EnyoDataBusCommandReason.powerW} to the current home
     * consumption and category
     * {@link EnyoDataBusCommandReasonCategoryEnum.BatteryState} — so the text
     * can say "Battery paused: home consumption is 13.2 kW, above your 11 kW
     * limit."
     */
    HomeConsumptionHigh = 'home-consumption-high',
    /**
     * Command issued to optimize self-consumption — e.g. a battery handed back
     * to its own logic so it stores PV surplus and covers the house load.
     *
     * Only true where there is something to self-consume. A battery on a site
     * without PV that is left on Auto because trading does not pay is
     * {@link PriceSpreadTooSmall}; do not use this type as the default for
     * every Auto hand-back.
     */
    SelfConsumptionOptimization = 'self-consumption-optimization',
    /**
     * Nothing left to deliver — the run's energy (or temperature, or state of
     * charge) target is met.
     *
     * STATED by whoever owns the goal, never inferred from a progress bar
     * reaching 100 %: a measured delivery can overshoot a target that was
     * revised mid-session, and a session can be complete while its last meter
     * reading still lags. Pair it with
     * {@link EnyoEnergyDistributionParticipant.progress} — this type is the only
     * thing that may put a participant into
     * {@link EnyoDistributionParticipantStateEnum.Complete}.
     */
    SessionComplete = 'session-complete',
    /**
     * The appliance itself is holding: a car that suspended the session because
     * its own battery is full, a heat pump that wants no heat.
     *
     * The appliance's own decision, not the energy manager's — told apart from
     * {@link SupplyExhausted} (the manager had nothing to give) and
     * {@link NothingConnected} (there is no load at all).
     */
    AppliancePaused = 'appliance-paused',
    /**
     * The appliance started drawing on its own initiative, outside the
     * allocation: a heat pump running a defrost cycle, an owner who plugged in
     * and pressed start by hand, an appliance following its own comfort logic.
     *
     * The mirror image of {@link AppliancePaused} — the appliance's own
     * decision, but to draw rather than to hold. The manager re-plans around
     * it, so the rows below it get less until it stops. This is the reason a
     * {@link EnyoDistributionParticipantStateEnum.DrawingOutsidePlan} row
     * states; set {@link EnyoDataBusCommandReason.powerW} to the draw the
     * manager is planning around.
     */
    ApplianceInitiatedDraw = 'appliance-initiated-draw',
    /**
     * Power was released for the appliance to use whenever it sees fit, and it
     * has not taken it up (yet) — "freigegeben, sie entscheidet selbst, wann".
     *
     * A statement about a permission the manager granted, not about scarcity:
     * told apart from {@link SupplyExhausted} and {@link OtherApplianceTurn},
     * which are refusals. This is the reason a
     * {@link EnyoDistributionParticipantStateEnum.Offered} row states; set
     * {@link EnyoDataBusCommandReason.powerW} to the power on offer, and
     * {@link EnyoEnergyDistributionParticipant.offerEndsAtIso} to when it
     * lapses.
     */
    PowerOffered = 'power-offered',
    /**
     * There is nothing to serve: no car on the cable, no load on the socket.
     *
     * Distinct from {@link AppliancePaused}, where a load exists and is holding.
     * A participant in this state has no goal, so it carries no progress.
     */
    NothingConnected = 'nothing-connected',
    /** Past the deadline this run was allowed to use — the window has closed. */
    DeadlinePassed = 'deadline-passed',
    /**
     * The plan deliberately deferred this slot's energy to a cheaper one it DID
     * schedule. Only a price-ranking planner may state this; set
     * {@link EnyoDataBusCommandReason.electricityPricePerKwh} to the price of the
     * slot being waited for so the text can name the saving.
     */
    WaitingForCheaperSlot = 'waiting-for-cheaper-slot',
    /**
     * The slot's price is above the limit the owner set for THIS appliance.
     *
     * Told apart from {@link ElectricityPriceAboveThreshold}, which is a
     * site-level or manager-level threshold: this one names the owner's own
     * per-appliance ceiling, and the sentence should say so.
     */
    AboveOwnPriceLimit = 'above-own-price-limit',
    /**
     * There is power available, but less than the appliance's minimum operating
     * point — switching it on would not be executable.
     *
     * Set {@link EnyoDataBusCommandReason.powerW} to the power that was
     * available and {@link EnyoDataBusCommandReason.minPowerW} to the minimum
     * the appliance needs to start, so the text can say "Only 4.1 kW left —
     * needs at least 4.2 kW to start."
     */
    BelowMinPower = 'below-min-power',
    /**
     * Another appliance of the same category holds the turn — two chargers
     * sharing one supply, and this one is waiting its go.
     */
    OtherApplianceTurn = 'other-appliance-turn',
    /**
     * The energy manager cut the ask because the supply it was allowed to draw
     * from ran out. The manager's own statement about scarcity, and never a
     * claim about price or sun.
     */
    SupplyExhausted = 'supply-exhausted',
    /**
     * Outside every window of the owner's schedule — the "Zeitplan" said not now.
     *
     * The owner's own rule, which is why it outranks price and surplus: if every
     * other constraint were lifted, the appliance would still stay off.
     */
    OutsideSchedule = 'outside-schedule',
    /**
     * The house battery is held (`Discharge 0`) so that stored energy does not
     * flow into a charging car.
     *
     * Stated by the decision maker that judged the owner's
     * `batteryEvDischargeMode`, never inferred by the battery's own command
     * path. Says WHY through {@link EnyoDataBusCommandReasonContext.batteryToEv}
     * — the owner blocked it, the SoC limit is reached, the watt-hour allowance
     * is spent, or the battery's power cannot be measured. Set
     * {@link EnyoDataBusCommandReason.socPercent} to the pack's current SoC.
     *
     * Told apart from {@link BatterySoCLow}: the pack is not low, it is at the
     * floor the owner chose for the car. Category
     * {@link EnyoDataBusCommandReasonCategoryEnum.BatteryState}.
     */
    BatteryReservedFromEv = 'battery-reserved-from-ev',
    /**
     * While a car charges, the house battery is left to self-manage
     * (`mode=Auto`) and may cover part of the car's draw — within what the
     * owner allowed.
     *
     * The counterpart of {@link BatteryReservedFromEv}. Set
     * {@link EnyoDataBusCommandReasonContext.batteryToEv} so the text can say
     * how far: down to an SoC limit, or how many watt-hours of the allowance
     * are left. A short re-check of an existing hold sets `batteryToEv.probe` —
     * consumers SHOULD NOT show a probe as a separate history entry. Category
     * {@link EnyoDataBusCommandReasonCategoryEnum.BatteryState}.
     */
    BatterySupportsEvCharging = 'battery-supports-ev-charging',
    /**
     * The car charges on energy from the house battery, within the owner's
     * battery-to-EV setting (`batteryEvDischargeMode`).
     *
     * Stated on the CHARGER's command by the decision maker that routed the
     * battery's energy into the car — never inferred from the battery's
     * measured discharge. The battery states its own side of the same decision
     * with {@link BatterySupportsEvCharging} (released) or
     * {@link BatteryReservedFromEv} (held); this reason is the car's side, and
     * the two are sent together.
     *
     * Fields:
     * - {@link EnyoDataBusCommandReason.powerW}: the battery's share of the
     *   charging setpoint, in W. The rest of the setpoint is solar. Never the
     *   whole setpoint.
     * - {@link EnyoDataBusCommandReason.socPercent}: the battery fleet's current
     *   SoC.
     * - {@link EnyoDataBusCommandReasonContext.batteryToEv}: the owner's mode and
     *   where the session stands against it — `socLimitPercent` under
     *   `SocLimit`, `allowanceWh` under `FixedWh`, `remainingWh` under both.
     *   `trigger` and `probe` are never set here: they describe a battery hold.
     * - {@link EnyoDataBusCommandReason.electricityPricePerKwh}: under
     *   `Intelligent` only, what the stored energy costs, which the car's own
     *   price limit was compared against. Absent under `SocLimit` / `FixedWh`,
     *   which feed the car at any stored price.
     *
     * Told apart from {@link BatteryCapacityAvailable}, which says only that a
     * battery can supply power and names no owner setting. Category
     * {@link EnyoDataBusCommandReasonCategoryEnum.BatteryState}.
     */
    EvChargingFromHomeBattery = 'ev-charging-from-home-battery',
    /**
     * The appliance was switched off a moment ago and is held off for its
     * declared minimum off-time, so it is not cycled on and off. Stated by the
     * energy manager's switching protection.
     *
     * Set {@link EnyoDataBusCommandReasonContext.switching} with
     * {@link EnyoSwitchingProtectionHoldEnum.KeptOff}, `minOffSeconds` and
     * `untilIso` — when it may restart, i.e. the last stop plus the minimum
     * off-time — and {@link EnyoDataBusCommandReason.powerW} to the power that
     * is waiting for it, so the text can say why it will start.
     *
     * The specific form of {@link DeviceProtection} for a hold after a stop;
     * a hold that keeps an appliance RUNNING stays `DeviceProtection` with
     * {@link EnyoSwitchingProtectionHoldEnum.KeptOn}. Category
     * {@link EnyoDataBusCommandReasonCategoryEnum.DeviceProtection} — it protects
     * the appliance from short-cycling and is not about price, sun or contention.
     */
    RestartDelay = 'restart-delay',
    /**
     * The appliance is kept running — at its minimum — although the plan would
     * pause it, because the session must not be paused once started: the
     * charger's {@link EnyoChargerApplianceMetadata.cannotBePaused} or the
     * car's {@link EnyoVehicle.cannotBePaused} is `true` (cars or chargers that
     * end the session, or do not resume on their own, after a setpoint `0`).
     *
     * Set {@link EnyoDataBusCommandReason.powerW} to the minimum power the
     * session is held at, so the text can say "Kept charging at the minimum
     * of 1.4 kW — this car cannot pause charging." It may be drawing grid
     * power meanwhile.
     *
     * Told apart from {@link DeviceProtection} with
     * {@link EnyoSwitchingProtectionHoldEnum.KeptOn}: that hold lasts only
     * for a minimum on-time and reads "Kept running for its minimum run time",
     * which is untrue here — this hold lasts until the session is complete and
     * carries no {@link EnyoDataBusCommandReasonContext.switching}. Category
     * {@link EnyoDataBusCommandReasonCategoryEnum.DeviceProtection}.
     */
    CannotBePaused = 'cannot-be-paused',
    /**
     * A PV-surplus consumer (EV on PV, heating rod, heat pump surplus boost,
     * surplus automation) is held back or reduced because the house battery is
     * charged first, up to the owner's `batteryPvPriorityTargetSocPercent`.
     *
     * Stated by the energy manager's surplus allocation on the consumer that
     * lost out, never on the battery itself. Set
     * {@link EnyoDataBusCommandReasonContext.batteryPvPriority} with the
     * target, {@link EnyoDataBusCommandReason.socPercent} to the pack's current
     * SoC, and {@link EnyoDataBusCommandReason.powerW} to the surplus the
     * battery is taking — so the text can say "The battery charges to 40 %
     * first (now 28 %)."
     *
     * Told apart from {@link PvSurplusAllocatedElsewhere}: the surplus did not
     * go to another appliance by the planner's choice, it went to the battery
     * because the owner asked for it. Category
     * {@link EnyoDataBusCommandReasonCategoryEnum.PvSurplus} — it is about who
     * got the sun.
     */
    BatteryPvPriority = 'battery-pv-priority',
    /**
     * The house battery is allowed to feed the heating rod, down to the
     * owner's `heatingRodBatteryDischargeSocLimitPercent`.
     *
     * Set {@link EnyoDataBusCommandReasonContext.batteryToHeatingRod} with the
     * floor, {@link EnyoDataBusCommandReason.socPercent} to the pack's current
     * SoC and {@link EnyoDataBusCommandReason.powerW} to the power the battery
     * contributes. Category
     * {@link EnyoDataBusCommandReasonCategoryEnum.BatteryState}.
     */
    BatterySupportsHeatingRod = 'battery-supports-heating-rod',
    /**
     * The house battery is held back from the heating rod because it has
     * reached the owner's floor (`heatingRodBatteryDischargeSocLimitPercent`).
     * The rod runs on PV surplus only — or, under boost, from the grid.
     *
     * The counterpart of {@link BatterySupportsHeatingRod}. Set
     * {@link EnyoDataBusCommandReasonContext.batteryToHeatingRod} and
     * {@link EnyoDataBusCommandReason.socPercent}. Told apart from
     * {@link BatterySoCLow}: the pack is not low, it is at the floor the owner
     * chose for the rod. Category
     * {@link EnyoDataBusCommandReasonCategoryEnum.BatteryState}.
     */
    BatteryReservedFromHeatingRod = 'battery-reserved-from-heating-rod',
    /**
     * The house battery is held back from one or more smart plugs the owner
     * selected in `batteryDischargeBlockedSmartPlugApplianceIds` — their draw
     * is covered by PV or the grid, not by the battery.
     *
     * Set {@link EnyoDataBusCommandReasonContext.batteryToSmartPlug} with the
     * blocked plugs that are drawing power right now, and
     * {@link EnyoDataBusCommandReason.powerW} to their combined draw — the
     * power the battery is not covering. Told apart from
     * {@link HomeConsumptionHigh}: the battery is not paused for the whole
     * house, only kept from feeding these plugs. Category
     * {@link EnyoDataBusCommandReasonCategoryEnum.BatteryState}.
     */
    BatteryReservedFromSmartPlug = 'battery-reserved-from-smart-plug',
    /**
     * A cost-optimised charging session was placed in — or is waiting for — a
     * low-load hour on the grid, because the owner switched on
     * `gridOptimizedEvCharging`. Covers both the "charging now" and the
     * "waiting" side of the decision.
     *
     * About relieving the grid, not about the customer's price: on a static or
     * time-of-use tariff the EPEX spot price that ranked the slot is not what
     * the customer pays, so the text must not promise a saving — which is why
     * this is its own type rather than
     * {@link ElectricityPriceBelowThreshold} or {@link WaitingForCheaperSlot}.
     *
     * Set {@link EnyoDataBusCommandReasonContext.placement} with the chosen
     * window and the session's deadline, and
     * {@link EnyoDataBusCommandReasonContext.gridLoad} with the spot price
     * behind it — so the text can say "Charging from 02:00, when the grid is
     * less busy — ready by 07:00." Category
     * {@link EnyoDataBusCommandReasonCategoryEnum.Schedule}.
     */
    GridLoadOptimized = 'grid-load-optimized',
    /**
     * Command issued to relieve a grid bottleneck the grid operator announced
     * ({@link EnyoDataBusGridOperatorGridBottleneckV1}) — EV charging reduced
     * or moved, the battery charged ahead of it or discharged during it. Only
     * while the owner enabled `gridOptimizedBehavior`.
     *
     * A voluntary reaction to a soft signal, told apart from
     * {@link GridOperatorPowerLimitationActive}, which is a binding §14a
     * limit. Set {@link EnyoDataBusCommandReasonContext.gridBottleneck} with
     * the bottleneck behind it, so the text can say "Charging reduced until
     * 19:00 to relieve the local grid." Category
     * {@link EnyoDataBusCommandReasonCategoryEnum.GridLimitation}.
     */
    GridBottleneck = 'grid-bottleneck',
    /**
     * The battery is left to its own logic because buying in the cheap hours
     * and using the energy in the dear ones would not pay back after storage
     * losses and wear. The trough is not "expensive" — the gap between trough
     * and peak is too small.
     *
     * Set {@link EnyoDataBusCommandReason.electricityPricePerKwh} to the buy
     * price and {@link EnyoDataBusCommandReasonContext.arbitrage} to the
     * figures behind the verdict. On a flat horizon — prices barely move, so
     * there is no cycle to weigh at all — send the type without `arbitrage`;
     * the text then says so without figures.
     *
     * Told apart from {@link ElectricityPriceAboveThreshold}, which claims the
     * price is over a level, and from {@link SelfConsumptionOptimization},
     * which stays the right type where PV makes Auto mean self-consumption.
     * Not {@link ScheduledOptimization}: nothing is placed, this is a refusal
     * to trade. Category {@link EnyoDataBusCommandReasonCategoryEnum.EnergyPrice}.
     */
    PriceSpreadTooSmall = 'price-spread-too-small',
    /**
     * PV export is held at 0 W because feeding in during this slot would cost
     * money: the owner set
     * {@link EnyoInverterApplianceMetadata.blockFeedInOnNegativePrices} and the
     * price that pays for feed-in is negative.
     *
     * Which price that is depends on the feed-in tariff: under a fixed feed-in
     * tariff the EPEX spot price, under a dynamic feed-in tariff (direct
     * marketing) the feed-in price from `getPrices(FeedIn)`. Set
     * {@link EnyoDataBusCommandReason.electricityPricePerKwh} to that price,
     * signed and in EUR/kWh (`-0.012`, not `-1.2`), so the text can say
     * "Feed-in paused: the price is -1.2 ct/kWh until 14:00." Send it on the
     * `SetInverterFeedInLimitV1` that sets the cap; the command that lifts it
     * again carries the reason that applies then (or none).
     *
     * Told apart from {@link ElectricityPriceBelowThreshold}, which says
     * buying power is cheap — here selling it is the problem — and from
     * {@link GridOperatorPowerLimitationActive}, which is a binding §14a
     * limit. Category {@link EnyoDataBusCommandReasonCategoryEnum.EnergyPrice}.
     */
    FeedInPriceNegative = 'feed-in-price-negative',
    /**
     * Power is capped by a limit the owner or installer set for the
     * installation — not by the grid operator.
     *
     * Set {@link EnyoDataBusCommandReason.powerW} to the ceiling and
     * {@link EnyoDataBusCommandReasonContext.installationLimit} to say which
     * limit it is, so the text can tell "your desired grid limit of 8 kW" from
     * "the charger limit of 11 kW set by your installer". Told apart from
     * {@link GridOperatorPowerLimitationActive}, which would be untrue here.
     * Category {@link EnyoDataBusCommandReasonCategoryEnum.Contention}.
     */
    InstallationLimit = 'installation-limit',
    /**
     * The appliance runs on its own control: the energy manager deliberately
     * leaves it alone and issues no setpoint — e.g. a heat pump left to its
     * own logic at night on a static tariff, where there is no cheaper hour to
     * shift into and no PV surplus to use.
     *
     * A statement that the manager chose not to steer, not that the appliance
     * overrode a plan: told apart from {@link ApplianceInitiatedDraw} (the
     * appliance drew outside an allocation) and {@link AppliancePaused} (the
     * appliance declined power it was given). Category
     * {@link EnyoDataBusCommandReasonCategoryEnum.Other}.
     */
    SelfManaged = 'self-managed',
    /**
     * On a site with more than one house battery, the energy manager steps in
     * so that one battery does not discharge into another — energy shuffled
     * between packs only loses efficiency and wears both.
     *
     * Stated on each battery's command by the decision maker that split the
     * power between the packs:
     * - **Charge with a share** — PV surplus is divided evenly, and
     *   {@link EnyoDataBusCommandReason.powerW} is this pack's share (e.g.
     *   `750`): "To keep the batteries from charging each other, each charges
     *   750 W from solar."
     * - **Charge 0** — there is no PV surplus to divide, so no pack charges:
     *   {@link EnyoDataBusCommandReason.powerW} is `0`.
     * - **Discharge 0** — this pack is held so it does not feed another:
     *   {@link EnyoDataBusCommandReason.powerW} is `0`.
     *
     * Set {@link EnyoDataBusCommandReasonContext.batteryTransfer} with the
     * command's `direction` — the two zero cases are otherwise
     * indistinguishable, and a consumer without it reads a `0` as Discharge 0
     * — and optionally `transferW`, the power that was moving between the
     * packs before the energy manager stepped in.
     *
     * Told apart from {@link BatterySoCLow} / {@link BatterySoCHigh} (the pack's
     * own state of charge is not the reason) and from
     * {@link BatteryCapacityUnavailable}. Category
     * {@link EnyoDataBusCommandReasonCategoryEnum.BatteryState}.
     */
    BatteryTransferPrevented = 'battery-transfer-prevented',
    /**
     * The car charges at full power because the vehicle's immediate reserve
     * (`immediateReserveKwh`, see {@link EnyoChargeModeEnum}) is not yet
     * delivered. The reserve runs ahead of every charge mode, so this reason
     * replaces the mode's own reason until the reserve is in.
     *
     * Set {@link EnyoDataBusCommandReasonContext.immediateReserve} with the
     * reserve size and what has gone in so far, so the text can say how much
     * is left: "Charging at full power: immediate reserve 10 kWh, 6 kWh to
     * go." / "Lädt sofort mit voller Leistung: Sofortreserve 10 kWh, noch
     * 6 kWh."
     *
     * Told apart from {@link UserRequest}: the driver did not press anything
     * for this session, the standing reserve setting applies. Category
     * {@link EnyoDataBusCommandReasonCategoryEnum.UserRequest} — it is the
     * owner's own setting.
     */
    ImmediateReserve = 'immediate-reserve',
    /**
     * The energy manager cannot steer this appliance at all — the owner
     * switched control off, the integration only monitors, the device offers
     * nothing to steer, or the vendor's interface cannot do what is needed.
     *
     * Set {@link EnyoDataBusCommandReasonContext.steering} with the
     * {@link EnyoApplianceSteeringReasonCodeEnum} and, where the vendor's
     * interface is the cause, its `vendorName`, so the text can name who is
     * responsible: "Can't be steered — the Daikin interface does not allow
     * it." / "Kann nicht gesteuert werden — liegt an der Schnittstelle von
     * Daikin."
     *
     * Stated whenever an appliance's
     * {@link EnyoEnergyManagerApplianceSteering.state} is
     * {@link EnyoEnergyManagerApplianceSteeringStateEnum.Blocked} or
     * {@link EnyoEnergyManagerApplianceSteeringStateEnum.SwitchedOff}, as its
     * {@link EnyoEnergyManagerApplianceSteering.ownerReason}. Told apart from
     * {@link SelfManaged}: there the manager *could* steer and chose not to;
     * here it cannot. Category {@link EnyoDataBusCommandReasonCategoryEnum.Other}.
     */
    ApplianceNotSteerable = 'appliance-not-steerable',
    /**
     * The appliance answered a command with a refusal — it was asked for a
     * power or a temperature and said no.
     *
     * Set {@link EnyoDataBusCommandReasonContext.outcome} with what was asked
     * and when, and what the appliance measurably did. The device's own error
     * message is not owner text: put it in
     * {@link EnyoDataBusCommandReason.technicalNote}, never in
     * {@link EnyoDataBusCommandReason.translation}.
     *
     * The reason a {@link EnyoDistributionParticipantStateEnum.NotFollowing}
     * row states when the appliance refused. Told apart from
     * {@link ApplianceDidNotRespond} (no answer at all) and
     * {@link AppliancePaused} (the appliance declined power it was offered,
     * not a command). Category {@link EnyoDataBusCommandReasonCategoryEnum.Other}.
     */
    ApplianceRejectedCommand = 'appliance-rejected-command',
    /**
     * The appliance was sent a command and, after waiting, shows no sign of
     * following it — no acknowledgement, or no measurable change in power.
     *
     * Set {@link EnyoDataBusCommandReasonContext.outcome} with what was asked,
     * when, how long the manager waited ({@link
     * EnyoDataBusCommandReasonOutcomeContext.waitedMinutes}) and what the
     * appliance measurably did, so the text can say "Asked to heat at 13:00,
     * still not running after 15 minutes."
     *
     * The reason a {@link EnyoDistributionParticipantStateEnum.NotFollowing}
     * row states when the appliance stayed silent. Told apart from
     * {@link ApplianceRejectedCommand} (an explicit refusal). Category
     * {@link EnyoDataBusCommandReasonCategoryEnum.Other}.
     */
    ApplianceDidNotRespond = 'appliance-did-not-respond',
    /**
     * The energy manager put back a device setting it had changed earlier —
     * the owner's own value applies again.
     *
     * Set {@link EnyoDataBusCommandReasonContext.deviceSetting} with
     * `restored: true`, the owner's value and the value being replaced:
     * "Hot water setpoint back to your 48 °C." / "Warmwasser wieder auf Ihre
     * 48 °C."
     *
     * Only the restore has a type of its own. The command that *changed* the
     * setting keeps its normal reason type (e.g.
     * {@link PvSurplusAvailable}) and carries
     * {@link EnyoDataBusCommandReasonContext.deviceSetting} alongside it.
     * Category {@link EnyoDataBusCommandReasonCategoryEnum.UserRequest} — it is
     * the owner's own setting.
     */
    OwnerSettingRestored = 'owner-setting-restored',
}

/**
 * Coarse, machine-readable grouping of why a data bus command was issued.
 * Intended for filtering, iconography, and analytics. The human-readable,
 * end-user explanation lives in {@link EnyoDataBusCommandReason.translation}.
 */
export enum EnyoDataBusCommandReasonCategoryEnum {
    /** Driven by the electricity price (cheap/expensive). */
    EnergyPrice = 'energy-price',
    /** Driven by available/unavailable PV surplus. */
    PvSurplus = 'pv-surplus',
    /** Driven by battery capacity or state of charge. */
    BatteryState = 'battery-state',
    /** Driven by a grid operator power limitation. */
    GridLimitation = 'grid-limitation',
    /** Driven by following a planned schedule. */
    Schedule = 'schedule',
    /** Driven by an explicit user request. */
    UserRequest = 'user-request',
    /** Driven by device protection / safety (e.g. overheating). */
    DeviceProtection = 'device-protection',
    /** Driven by a temperature condition (e.g. heatpump thermal control). */
    Temperature = 'temperature',
    /** Driven by self-consumption optimization. */
    SelfConsumptionOptimization = 'self-consumption-optimization',
    /**
     * Driven by where the run itself stands — finished, paused by the appliance,
     * nothing connected, or past its deadline. Says something about the JOB, not
     * about price, sun or the grid.
     */
    SessionState = 'session-state',
    /**
     * Driven by scarcity between appliances — the supply ran out, another
     * appliance holds the turn, or the power left is below this one's minimum.
     * Told apart from {@link PvSurplus}, which is specifically about who got the
     * sun.
     */
    Contention = 'contention',
    /** Any reason not covered by the categories above. */
    Other = 'other',
}

/**
 * Interface describing the reason why a data bus command was issued.
 * Provides context for commands such as pricing information, capacity, or power values.
 */
export interface EnyoDataBusCommandReason {
    /** The reason type indicating why this command was issued */
    type: EnyoDataBusCommandReasonTypeEnum;
    /** Coarse category for grouping, iconography, and analytics */
    category?: EnyoDataBusCommandReasonCategoryEnum;
    /**
     * Per-language, end-user-facing explanation of this reason.
     *
     * Owner-facing text only: no API names, no field or enum names, no raw
     * device error messages, and no English inside a non-English entry.
     * Anything meant for a developer goes in {@link technicalNote}.
     */
    translation?: EnyoPackageConfigurationTranslatedValue[];
    /**
     * Developer-facing caveat — an API limitation, a raw device error, the
     * vendor's status code. **Never shown to the owner.**
     *
     * Keeps technical detail out of {@link translation}, so support and
     * diagnostics still see it without it leaking into the app.
     */
    technicalNote?: string;
    /** Electricity price per kWh that triggered this command */
    electricityPricePerKwh?: number;
    /** Currency of the electricity price */
    currency?: EnyoCurrencyEnum;
    /** Relevant capacity in kWh */
    capacityKwh?: number;
    /** Relevant power in Watts */
    powerW?: number;
    /**
     * Minimum power, in Watts, the appliance needs to start or keep running.
     *
     * Set on {@link EnyoDataBusCommandReasonTypeEnum.BelowMinPower} alongside
     * {@link powerW} (the power that was available), so the text can contrast
     * the two: "Only 4.1 kW left — needs at least 4.2 kW to start."
     */
    minPowerW?: number;
    /** Relevant energy in Watt hours */
    powerWh?: number;
    /** Relevant temperature in Celsius (e.g. heatpump-driven reasons) */
    temperatureC?: number;
    /** Relevant state of charge as a percentage (battery-driven reasons) */
    socPercent?: number;
    /**
     * The appliance category the decision was made in favour of.
     *
     * Set on reasons that describe a trade-off between appliances — most
     * notably
     * {@link EnyoDataBusCommandReasonTypeEnum.PvSurplusAllocatedElsewhere} —
     * so the end-user text can name the winning appliance (e.g. "the battery")
     * rather than saying "elsewhere".
     */
    inFavourOfApplianceType?: EnyoApplianceTypeEnum;
    /**
     * Optional structured backing for the explanation — the numbers behind the
     * decision, so {@link translation} can make a claim a consumer is able to
     * verify and render rather than having to take on trust.
     *
     * Nested so further context keys can be added without growing the flat
     * field list above, mirroring `EnyoFlexibilityAnnouncementContext`.
     */
    context?: EnyoDataBusCommandReasonContext;
}

/**
 * When a command was planned to run, and by when it had to be done.
 *
 * Carries the *plan*, not the outcome: a command that is cut short or extended
 * later does not retroactively change the placement it was issued with.
 */
export interface EnyoDataBusCommandReasonPlacement {
    /** ISO 8601 timestamp the planned block starts at. */
    startIso?: string;
    /** ISO 8601 timestamp the planned block ends at. */
    endIso?: string;
    /**
     * Length of the planned block in minutes. May be given without
     * {@link startIso}/{@link endIso} when only the duration was decided
     * (e.g. "bank a 120-minute block of cheap heat").
     */
    durationMinutes?: number;
    /**
     * ISO 8601 timestamp the block had to be finished by — the event the
     * placement was pulled forward for, such as the hour a cold front or an
     * expensive price window starts. Distinct from {@link endIso}: the deadline
     * is the constraint, the end is what was chosen inside it.
     */
    deadlineIso?: string;
}

/**
 * Why *this* slot was chosen over a cheaper-looking one — the efficiency
 * arithmetic behind a placement.
 *
 * Exists because raw price alone misexplains an efficiency-placed command. A
 * heat pump delivers far more heat per kWh when it is warm outside, so a warm
 * midday hour at a higher electricity price can produce cheaper heat than a
 * cold night hour at a lower one. Without these fields a consumer reading only
 * {@link EnyoDataBusCommandReason.electricityPricePerKwh} would conclude the
 * optimizer picked the expensive hour by mistake.
 *
 * Costs here are per kWh of *delivered* energy (heat, for a heat pump), in
 * {@link EnyoDataBusCommandReason.currency}, whereas
 * {@link EnyoDataBusCommandReason.electricityPricePerKwh} is per kWh of
 * electricity drawn. The `compared*` fields describe a single rejected
 * alternative — the best slot that lost — so the trade-off can be shown to an
 * end user; they are not a dump of every candidate the solver evaluated.
 */
export interface EnyoDataBusCommandReasonEfficiencyContext {
    /**
     * Conversion efficiency assumed for the chosen slot — delivered energy per
     * unit of electrical energy. For a heat pump, the expected COP.
     */
    coefficientOfPerformance?: number;
    /**
     * Cost of one kWh of delivered energy in the chosen slot, in
     * {@link EnyoDataBusCommandReason.currency}. Effectively electricity price
     * divided by {@link coefficientOfPerformance} — the figure the placement
     * was actually ranked by.
     */
    effectiveCostPerKwhThermal?: number;
    /** Electricity price per kWh of the rejected alternative slot. */
    comparedElectricityPricePerKwh?: number;
    /** Conversion efficiency assumed for the rejected alternative slot. */
    comparedCoefficientOfPerformance?: number;
    /**
     * Cost of one kWh of delivered energy in the rejected alternative slot —
     * the number that made it lose despite a lower electricity price.
     */
    comparedEffectiveCostPerKwhThermal?: number;
    /** ISO 8601 timestamp the rejected alternative slot would have started at. */
    comparedStartIso?: string;
}

/**
 * How much heat the store being charged can still physically absorb — the
 * ceiling that ends a pre-charge regardless of how cheap the energy is.
 *
 * A thermal store is charged by overheating it above its normal setpoint, and
 * the appliance reports how much energy one Kelvin of overheat absorbs. That
 * makes the headroom a computable number rather than a guess, and it is the
 * honest answer to "why did it stop after 90 minutes when the cheap window was
 * three hours long?".
 */
export interface EnyoDataBusCommandReasonThermalStorageContext {
    /**
     * Which physical sink is being charged. Reuses the vocabulary of
     * {@link EnyoFlexibilityTargetEnum} — the same enum a flexibility
     * announcement and an available-power grant
     * ({@link EnyoAvailablePowerCommandData.targets}) name their targets with —
     * so a grant and its justification can be read against each other without a
     * mapping table.
     */
    target?: EnyoFlexibilityTargetEnum;
    /**
     * Energy the store absorbs per Kelvin of overheat, in kWh/K, as reported by
     * the appliance. The conversion factor behind {@link absorbableEnergyKwh}.
     */
    energyPerKelvinKwh?: number;
    /** Planned overheat above the normal setpoint, in Kelvin. */
    overheatKelvin?: number;
    /** Energy the command intends to bank into the store, in kWh. */
    plannedEnergyKwh?: number;
    /**
     * Energy the store can still take before it is physically full, in kWh.
     * When {@link plannedEnergyKwh} equals this, the store — not the price — is
     * what limited the block.
     */
    absorbableEnergyKwh?: number;
}

/**
 * The forecast that triggered a proactive command — what we saw coming, not
 * what we measured now.
 *
 * Set on commands whose trigger is ahead of them: a pre-charge placed because
 * the outdoor temperature is forecast to drop below a threshold later, for
 * instance, is not explained by any present measurement of the appliance.
 */
export interface EnyoDataBusCommandReasonForecastContext {
    /** Forecast outdoor temperature that triggered the command, in Celsius. */
    outdoorTemperatureC?: number;
    /**
     * Threshold the forecast crossed, in Celsius — the line that made
     * {@link outdoorTemperatureC} worth acting on.
     */
    thresholdTemperatureC?: number;
    /** ISO 8601 start of the forecast window that was inspected. */
    windowStartIso?: string;
    /** ISO 8601 end of the forecast window that was inspected. */
    windowEndIso?: string;
    /**
     * ISO 8601 timestamp inside the window at which the forecast condition
     * first holds — when the cold front actually arrives.
     */
    triggerTimestampIso?: string;
}

/**
 * Structured context backing a command reason: the numbers a consumer needs to
 * verify, re-render or audit the explanation carried in
 * {@link EnyoDataBusCommandReason.translation}.
 *
 * Every section is optional and purely additive; a reason that sets none of
 * them behaves exactly as before. Nothing here is a control instruction — it
 * explains a command, it never modifies it.
 *
 * It exists because {@link EnyoDataBusCommandReasonTypeEnum} is deliberately
 * closed and coarse. An efficiency-placed thermal pre-charge, for example, has
 * no type of its own and must not get one invented for it: it is issued as
 * {@link EnyoDataBusCommandReasonTypeEnum.ScheduledOptimization} (category
 * {@link EnyoDataBusCommandReasonCategoryEnum.Schedule}) and made
 * self-explanatory through {@link efficiency}, {@link thermalStorage},
 * {@link forecast} and {@link placement} instead.
 *
 * @example
 * ```typescript
 * // Buffer tank, charged ahead of a cold front, placed by price ÷ COP.
 * const reason: EnyoDataBusCommandReason = {
 *     type: EnyoDataBusCommandReasonTypeEnum.ScheduledOptimization,
 *     category: EnyoDataBusCommandReasonCategoryEnum.Schedule,
 *     electricityPricePerKwh: 0.30,
 *     currency: EnyoCurrencyEnum.EUR,
 *     context: {
 *         proactive: true,
 *         placement: {durationMinutes: 120, startIso: '2026-01-14T12:00:00Z', deadlineIso: '2026-01-14T21:00:00Z'},
 *         forecast: {outdoorTemperatureC: 6.5, thresholdTemperatureC: 10, triggerTimestampIso: '2026-01-14T21:00:00Z'},
 *         efficiency: {
 *             coefficientOfPerformance: 4.2,
 *             effectiveCostPerKwhThermal: 0.0714,
 *             comparedElectricityPricePerKwh: 0.20,
 *             comparedCoefficientOfPerformance: 2.4,
 *             comparedEffectiveCostPerKwhThermal: 0.0833,
 *             comparedStartIso: '2026-01-14T02:00:00Z',
 *         },
 *         thermalStorage: {
 *             target: EnyoFlexibilityTargetEnum.BufferTank,
 *             energyPerKelvinKwh: 1.2,
 *             overheatKelvin: 5,
 *             plannedEnergyKwh: 6.0,
 *             absorbableEnergyKwh: 6.1,
 *         },
 *     },
 * };
 * ```
 */
export interface EnyoDataBusCommandReasonContext {
    /**
     * Whether the command was triggered by something forecast rather than by a
     * present measurement. When `true`, {@link forecast} should say what was
     * seen coming.
     */
    proactive?: boolean;
    /** When the command was planned to run, and by when it had to be done. */
    placement?: EnyoDataBusCommandReasonPlacement;
    /** Why this slot beat a cheaper-looking one. */
    efficiency?: EnyoDataBusCommandReasonEfficiencyContext;
    /** How much the charged store can still physically absorb. */
    thermalStorage?: EnyoDataBusCommandReasonThermalStorageContext;
    /** The forecast that triggered a proactive command. */
    forecast?: EnyoDataBusCommandReasonForecastContext;
    /**
     * The owner's battery-to-EV setting (`batteryEvDischargeMode`) and where
     * the charging session stands against it. Set on
     * {@link EnyoDataBusCommandReasonTypeEnum.BatteryReservedFromEv} and
     * {@link EnyoDataBusCommandReasonTypeEnum.BatterySupportsEvCharging} (the
     * battery's command), and on
     * {@link EnyoDataBusCommandReasonTypeEnum.EvChargingFromHomeBattery} (the
     * charger's command).
     */
    batteryToEv?: EnyoDataBusCommandReasonBatteryToEvContext;
    /**
     * The minimum on/off time an appliance is being held to. Set on
     * {@link EnyoDataBusCommandReasonTypeEnum.RestartDelay} (kept off) and on
     * {@link EnyoDataBusCommandReasonTypeEnum.DeviceProtection} when the
     * protection is against short-cycling (kept on).
     */
    switching?: EnyoDataBusCommandReasonSwitchingContext;
    /**
     * The owner's battery-first target (`batteryPvPriorityTargetSocPercent`).
     * Set on {@link EnyoDataBusCommandReasonTypeEnum.BatteryPvPriority}.
     */
    batteryPvPriority?: EnyoDataBusCommandReasonBatteryPvPriorityContext;
    /**
     * The owner's battery-to-heating-rod floor
     * (`heatingRodBatteryDischargeSocLimitPercent`). Set on
     * {@link EnyoDataBusCommandReasonTypeEnum.BatterySupportsHeatingRod} and
     * {@link EnyoDataBusCommandReasonTypeEnum.BatteryReservedFromHeatingRod}.
     */
    batteryToHeatingRod?: EnyoDataBusCommandReasonBatteryToHeatingRodContext;
    /**
     * The owner's home-consumption threshold above which the battery may not
     * discharge (`batteryDischargeBlockAboveHomeConsumptionW`). Set on
     * {@link EnyoDataBusCommandReasonTypeEnum.HomeConsumptionHigh} when that
     * threshold is why the battery is held.
     */
    batteryDischargeBlock?: EnyoDataBusCommandReasonBatteryDischargeBlockContext;
    /**
     * The smart plugs the owner blocked from battery discharge
     * (`batteryDischargeBlockedSmartPlugApplianceIds`) that the battery is
     * being held back from. Set on
     * {@link EnyoDataBusCommandReasonTypeEnum.BatteryReservedFromSmartPlug}.
     */
    batteryToSmartPlug?: EnyoDataBusCommandReasonBatteryToSmartPlugContext;
    /**
     * Which direction the battery was steered in, and the power that was
     * moving from one house battery into another before the energy manager
     * stepped in. Set on
     * {@link EnyoDataBusCommandReasonTypeEnum.BatteryTransferPrevented}.
     */
    batteryTransfer?: EnyoDataBusCommandReasonBatteryTransferContext;
    /**
     * The EPEX spot price that stood in for grid load. Set on
     * {@link EnyoDataBusCommandReasonTypeEnum.GridLoadOptimized}.
     */
    gridLoad?: EnyoDataBusCommandReasonGridLoadContext;
    /**
     * The grid bottleneck the command reacts to. Set on
     * {@link EnyoDataBusCommandReasonTypeEnum.GridBottleneck}.
     */
    gridBottleneck?: EnyoDataBusCommandReasonGridBottleneckContext;
    /**
     * The trough-against-peak arithmetic behind a battery buy that was or was
     * not made. Set on {@link EnyoDataBusCommandReasonTypeEnum.PriceSpreadTooSmall},
     * and alongside {@link EnyoDataBusCommandReasonTypeEnum.ElectricityPriceBelowThreshold}
     * (a buy for a peak) or {@link EnyoDataBusCommandReasonTypeEnum.ScheduledOptimization}
     * (energy kept for a peak).
     */
    arbitrage?: EnyoDataBusCommandReasonArbitrageContext;
    /**
     * Which owner- or installer-set limit capped the power. Set on
     * {@link EnyoDataBusCommandReasonTypeEnum.InstallationLimit}.
     */
    installationLimit?: EnyoDataBusCommandReasonInstallationLimitContext;
    /**
     * The vehicle's immediate reserve and how much of it has been delivered.
     * Set on {@link EnyoDataBusCommandReasonTypeEnum.ImmediateReserve}.
     */
    immediateReserve?: EnyoDataBusCommandReasonImmediateReserveContext;
    /**
     * Why the appliance cannot be steered, and whose interface is the cause.
     * Set on {@link EnyoDataBusCommandReasonTypeEnum.ApplianceNotSteerable}.
     */
    steering?: EnyoDataBusCommandReasonSteeringContext;
    /**
     * What a command asked for against what the appliance measurably did. Set
     * on {@link EnyoDataBusCommandReasonTypeEnum.ApplianceRejectedCommand} and
     * {@link EnyoDataBusCommandReasonTypeEnum.ApplianceDidNotRespond}.
     */
    outcome?: EnyoDataBusCommandReasonOutcomeContext;
    /**
     * A device setting the owner can also change in the vendor's app, which
     * this command changes or restores. Set on every command that writes such
     * a setting, next to its normal reason type, and on
     * {@link EnyoDataBusCommandReasonTypeEnum.OwnerSettingRestored}.
     */
    deviceSetting?: EnyoDataBusCommandReasonDeviceSettingContext;
}

/**
 * The trough-against-peak arithmetic behind a battery buy that was or was not
 * made.
 *
 * Prices are per kWh of electricity in
 * {@link EnyoDataBusCommandReason.currency} — **EUR/kWh, not ct**, like
 * {@link EnyoDataBusCommandReason.electricityPricePerKwh}: `0.336`, not
 * `33.6`. Every field is optional so each use sets only what it states:
 *
 * - {@link EnyoDataBusCommandReasonTypeEnum.PriceSpreadTooSmall} — all of them.
 * - {@link EnyoDataBusCommandReasonTypeEnum.ElectricityPriceBelowThreshold} on
 *   a grid charge — the buy, and the peak it is for.
 * - {@link EnyoDataBusCommandReasonTypeEnum.ScheduledOptimization} on a hold —
 *   the peak the energy is kept for.
 *
 * @example
 * ```typescript
 * // No cycle charge: buying at 35.2 ct needs 52.7 ct to pay back, the peak averages 42.9 ct.
 * const refused: EnyoDataBusCommandReason = {
 *     type: EnyoDataBusCommandReasonTypeEnum.PriceSpreadTooSmall,
 *     category: EnyoDataBusCommandReasonCategoryEnum.EnergyPrice,
 *     electricityPricePerKwh: 0.352,
 *     currency: EnyoCurrencyEnum.EUR,
 *     context: {arbitrage: {
 *         buyPricePerKwh: 0.352,
 *         buyStartIso: '2026-10-13T11:00:00Z',
 *         buyEndIso: '2026-10-13T13:00:00Z',
 *         sellPricePerKwh: 0.429,
 *         sellStartIso: '2026-10-13T16:00:00Z',
 *         sellEndIso: '2026-10-13T19:00:00Z',
 *         breakEvenPricePerKwh: 0.527,
 *         roundTripEfficiency: 0.757,
 *     }},
 * };
 *
 * // Stored energy kept for the 17:00 peak:
 * const hold: EnyoDataBusCommandReason = {
 *     type: EnyoDataBusCommandReasonTypeEnum.ScheduledOptimization,
 *     category: EnyoDataBusCommandReasonCategoryEnum.Schedule,
 *     powerW: 0,
 *     currency: EnyoCurrencyEnum.EUR,
 *     context: {arbitrage: {sellStartIso: '2026-10-13T17:00:00Z', sellPricePerKwh: 0.437}},
 * };
 * ```
 */
export interface EnyoDataBusCommandReasonArbitrageContext {
    /** Average price, EUR/kWh, over the cheapest window the energy would be bought in. */
    buyPricePerKwh?: number;
    /** ISO 8601 start of the buy window. */
    buyStartIso?: string;
    /** ISO 8601 end of the buy window. */
    buyEndIso?: string;
    /** Average price, EUR/kWh, over the peak window the energy would be used in. */
    sellPricePerKwh?: number;
    /** ISO 8601 start of the peak window. */
    sellStartIso?: string;
    /** ISO 8601 end of the peak window. */
    sellEndIso?: string;
    /**
     * Price, EUR/kWh, the peak must reach for the buy to pay back — losses,
     * wear and margin included.
     */
    breakEvenPricePerKwh?: number;
    /** Round-trip efficiency the verdict assumed, as a fraction (0–1): `0.757`, not `75.7`. */
    roundTripEfficiency?: number;
}

/**
 * Which owner- or installer-set limit capped the power behind an
 * {@link EnyoDataBusCommandReasonTypeEnum.InstallationLimit}.
 */
export enum EnyoInstallationLimitSourceEnum {
    /**
     * The soft grid limit the user or installer would like import and export
     * to stay within — {@link EnyoGridConnectionPoint.desiredKwLimit}.
     */
    DesiredGridLimit = 'desired-grid-limit',
    /**
     * The installer's cap on the total power all wallboxes may draw —
     * {@link EnyoGridConnectionPoint.chargerLimitW}.
     */
    ChargerLimit = 'charger-limit',
}

/**
 * The limit behind an {@link EnyoDataBusCommandReasonTypeEnum.InstallationLimit}.
 *
 * @example
 * ```typescript
 * const reason: EnyoDataBusCommandReason = {
 *     type: EnyoDataBusCommandReasonTypeEnum.InstallationLimit,
 *     category: EnyoDataBusCommandReasonCategoryEnum.Contention,
 *     powerW: 11000,
 *     context: {installationLimit: {source: EnyoInstallationLimitSourceEnum.ChargerLimit, limitW: 11000}},
 * };
 * ```
 */
export interface EnyoDataBusCommandReasonInstallationLimitContext {
    /** Which limit applied. */
    source: EnyoInstallationLimitSourceEnum;
    /**
     * The limit, in **watts** — also for
     * {@link EnyoInstallationLimitSourceEnum.DesiredGridLimit}, whose
     * configured value `desiredKwLimit` is in kW: convert before setting it.
     */
    limitW: number;
}

/**
 * The market signal behind a
 * {@link EnyoDataBusCommandReasonTypeEnum.GridLoadOptimized} decision.
 *
 * The EPEX spot price is used as a proxy for how heavily the grid is loaded —
 * it is **not** what the customer pays, which is why it lives here and not in
 * {@link EnyoDataBusCommandReason.electricityPricePerKwh}.
 *
 * @example
 * ```typescript
 * // Waiting for the low-load hours from 02:00 to finish by 07:00:
 * const reason: EnyoDataBusCommandReason = {
 *     type: EnyoDataBusCommandReasonTypeEnum.GridLoadOptimized,
 *     category: EnyoDataBusCommandReasonCategoryEnum.Schedule,
 *     context: {
 *         placement: {
 *             startIso: '2026-10-13T02:00:00+02:00',
 *             endIso: '2026-10-13T04:30:00+02:00',
 *             deadlineIso: '2026-10-13T07:00:00+02:00',
 *         },
 *         gridLoad: {epexPricePerKwh: 0.042, currency: EnyoCurrencyEnum.EUR},
 *     },
 * };
 * ```
 */
export interface EnyoDataBusCommandReasonGridLoadContext {
    /** EPEX spot price per kWh of the chosen slot, in {@link currency} — a grid-load proxy. */
    epexPricePerKwh: number;
    /** Currency of {@link epexPricePerKwh}. */
    currency: EnyoCurrencyEnum;
}

/**
 * The bottleneck behind an
 * {@link EnyoDataBusCommandReasonTypeEnum.GridBottleneck} decision.
 *
 * @example
 * ```typescript
 * // EV charging reduced during an evening consumption bottleneck:
 * const reason: EnyoDataBusCommandReason = {
 *     type: EnyoDataBusCommandReasonTypeEnum.GridBottleneck,
 *     category: EnyoDataBusCommandReasonCategoryEnum.GridLimitation,
 *     powerW: 4200,
 *     context: {
 *         gridBottleneck: {
 *             bottleneckId: 'bn-2026-12-01-17',
 *             direction: EnyoGridOperatorLimitTypeEnum.Consumption,
 *             startIso: '2026-12-01T17:00:00+01:00',
 *             endIso: '2026-12-01T19:00:00+01:00',
 *         },
 *     },
 * };
 * ```
 */
export interface EnyoDataBusCommandReasonGridBottleneckContext {
    /** {@link EnyoGridBottleneck.bottleneckId} of the bottleneck reacted to. */
    bottleneckId: string;
    /** Whether the bottleneck is on the consumption or the production side. */
    direction: EnyoGridOperatorLimitTypeEnum;
    /** Start of the bottleneck, ISO 8601. */
    startIso: string;
    /** End of the bottleneck, ISO 8601. */
    endIso: string;
}

/**
 * The owner's home-consumption threshold
 * (`batteryDischargeBlockAboveHomeConsumptionW`) the battery is held under —
 * the structured backing of
 * {@link EnyoDataBusCommandReasonTypeEnum.HomeConsumptionHigh} when it blocks
 * the battery. The current home consumption travels in
 * {@link EnyoDataBusCommandReason.powerW}, measured like
 * {@link HomeConsumptionTimeseriesEntry.homeConsumptionW}: household plus
 * untracked appliances, tracked appliances excluded.
 *
 * @example
 * ```typescript
 * // Home consumption is 13.2 kW, above the owner's 11 kW threshold — hold the battery:
 * const reason: EnyoDataBusCommandReason = {
 *     type: EnyoDataBusCommandReasonTypeEnum.HomeConsumptionHigh,
 *     category: EnyoDataBusCommandReasonCategoryEnum.BatteryState,
 *     powerW: 13200,
 *     context: {batteryDischargeBlock: {thresholdW: 11000}},
 * };
 * ```
 */
export interface EnyoDataBusCommandReasonBatteryDischargeBlockContext {
    /** The home consumption, in W, above which the battery may not discharge. */
    thresholdW: number;
}

/**
 * The smart plugs the battery is held back from because the owner selected
 * them in `batteryDischargeBlockedSmartPlugApplianceIds` — the structured
 * backing of {@link EnyoDataBusCommandReasonTypeEnum.BatteryReservedFromSmartPlug}.
 * Their combined draw, the power the battery is not covering, travels in
 * {@link EnyoDataBusCommandReason.powerW}.
 *
 * @example
 * ```typescript
 * // The garage freezer plug draws 120 W — the battery does not cover it:
 * const reason: EnyoDataBusCommandReason = {
 *     type: EnyoDataBusCommandReasonTypeEnum.BatteryReservedFromSmartPlug,
 *     category: EnyoDataBusCommandReasonCategoryEnum.BatteryState,
 *     powerW: 120,
 *     context: {batteryToSmartPlug: {applianceIds: ['plug-garage-freezer']}},
 * };
 * ```
 */
export interface EnyoDataBusCommandReasonBatteryToSmartPlugContext {
    /**
     * The {@link EnyoAppliance.id}s of the blocked smart plugs drawing power
     * right now — a subset of the owner's selection, never empty.
     */
    applianceIds: string[];
}

/**
 * The vehicle's immediate reserve and where the session stands against it —
 * the structured backing of
 * {@link EnyoDataBusCommandReasonTypeEnum.ImmediateReserve}.
 *
 * Both values are in **Wh**, although the reserve is configured in kWh
 * (`immediateReserveKwh`). The energy still to go is
 * `reserveWh - deliveredWh`.
 *
 * @example
 * ```typescript
 * // Reserve of 10 kWh, 4 kWh delivered since plug-in — 6 kWh to go:
 * const reason: EnyoDataBusCommandReason = {
 *     type: EnyoDataBusCommandReasonTypeEnum.ImmediateReserve,
 *     category: EnyoDataBusCommandReasonCategoryEnum.UserRequest,
 *     context: {immediateReserve: {reserveWh: 10000, deliveredWh: 4000}},
 * };
 * ```
 */
export interface EnyoDataBusCommandReasonImmediateReserveContext {
    /** Size of the immediate reserve, in Wh. */
    reserveWh: number;
    /**
     * Energy delivered towards the reserve so far, in Wh — counted from the
     * state of charge at plug-in.
     */
    deliveredWh: number;
}

/**
 * Why the energy manager cannot steer an appliance — the structured backing of
 * {@link EnyoDataBusCommandReasonTypeEnum.ApplianceNotSteerable}.
 *
 * @example
 * ```typescript
 * // The Daikin interface does not expose what the energy manager needs:
 * const reason: EnyoDataBusCommandReason = {
 *     type: EnyoDataBusCommandReasonTypeEnum.ApplianceNotSteerable,
 *     category: EnyoDataBusCommandReasonCategoryEnum.Other,
 *     context: {steering: {code: EnyoApplianceSteeringReasonCodeEnum.InterfaceLimitation, vendorName: 'Daikin'}},
 * };
 * ```
 */
export interface EnyoDataBusCommandReasonSteeringContext {
    /** Why the appliance cannot be steered. */
    code: EnyoApplianceSteeringReasonCodeEnum;
    /**
     * The vendor whose interface is the cause, as the owner knows it (e.g.
     * `'Daikin'`). Set when the cause lies with the vendor — chiefly under
     * {@link EnyoApplianceSteeringReasonCodeEnum.InterfaceLimitation} — so the
     * text can say whose interface it is.
     */
    vendorName?: string;
}

/**
 * What a command asked an appliance to do, against what it measurably did —
 * the structured backing of
 * {@link EnyoDataBusCommandReasonTypeEnum.ApplianceRejectedCommand} and
 * {@link EnyoDataBusCommandReasonTypeEnum.ApplianceDidNotRespond}.
 *
 * Stated by the manager that sent the command, the only party holding both
 * the command and the measurement. Set the requested side that matches the
 * command — a power or a target temperature.
 *
 * @example
 * ```typescript
 * // Asked to draw 3 kW at 13:00, still at 0 W after 15 minutes:
 * const reason: EnyoDataBusCommandReason = {
 *     type: EnyoDataBusCommandReasonTypeEnum.ApplianceDidNotRespond,
 *     category: EnyoDataBusCommandReasonCategoryEnum.Other,
 *     context: {outcome: {commandedAtIso: '2026-11-16T13:00:00+01:00', requestedPowerW: 3000, measuredPowerW: 0, waitedMinutes: 15}},
 * };
 * ```
 */
export interface EnyoDataBusCommandReasonOutcomeContext {
    /** ISO 8601 timestamp the command was sent at. */
    commandedAtIso: string;
    /** The power the command asked for, in W. */
    requestedPowerW?: number;
    /** The target temperature the command asked for, in °C. */
    requestedTemperatureC?: number;
    /** The power the appliance measurably draws, in W. */
    measuredPowerW?: number;
    /**
     * How long the manager waited for the appliance to follow before calling
     * it {@link EnyoDataBusCommandReasonTypeEnum.ApplianceDidNotRespond}, in
     * minutes.
     */
    waitedMinutes?: number;
}

/**
 * A device setting the owner can also change in the vendor's own app.
 *
 * Named so a reason can say which of the owner's settings the energy manager
 * touched — the change the owner otherwise only discovers in the vendor app,
 * and reports as a fault.
 */
export enum EnyoDeviceSettingEnum {
    /** Domestic hot water setpoint, in °C. */
    DhwSetpoint = 'dhw-setpoint',
    /** Start time of the hygiene (legionella) program. */
    HygieneProgramStart = 'hygiene-program-start',
    /** Program mode of a heating circuit or DHW zone — see {@link EnyoHeatpumpProgramModeEnum}. */
    ProgramMode = 'program-mode',
    /** Offset of the heating curve, in K. */
    HeatingCurveOffset = 'heating-curve-offset',
    /** Room temperature setpoint, in °C. */
    RoomSetpoint = 'room-setpoint',
}

/**
 * One of the owner's device settings that a command changes or puts back —
 * set next to the command's normal reason type, or on
 * {@link EnyoDataBusCommandReasonTypeEnum.OwnerSettingRestored}.
 *
 * Values are in the setting's own unit: °C for a temperature, an ISO 8601
 * timestamp for a time, the enum string for a mode, K for a curve offset.
 *
 * @example
 * ```typescript
 * // Legionella protection moved from 03:00 to 12:00 because sun is expected:
 * const reason: EnyoDataBusCommandReason = {
 *     type: EnyoDataBusCommandReasonTypeEnum.PvSurplusAvailable,
 *     category: EnyoDataBusCommandReasonCategoryEnum.PvSurplus,
 *     context: {
 *         deviceSetting: {
 *             setting: EnyoDeviceSettingEnum.HygieneProgramStart,
 *             ownerValue: '2026-11-17T03:00:00+01:00',
 *             appliedValue: '2026-11-17T12:00:00+01:00',
 *             untilIso: '2026-11-17T14:00:00+01:00',
 *         },
 *     },
 * };
 * ```
 */
export interface EnyoDataBusCommandReasonDeviceSettingContext {
    /** Which of the owner's settings is changed or restored. */
    setting: EnyoDeviceSettingEnum;
    /** The owner's own value, before the energy manager touched it. */
    ownerValue: string | number;
    /**
     * The value this command writes. Equal to {@link ownerValue} when
     * {@link restored} is `true`.
     */
    appliedValue: string | number;
    /** ISO 8601 timestamp until which the changed value is meant to hold. */
    untilIso?: string;
    /** `true` when this command puts the owner's value back. */
    restored?: boolean;
}

/**
 * How a house battery was steered to keep it from charging another one, and
 * what was moving between the packs before the energy manager stepped in — the
 * structured backing of
 * {@link EnyoDataBusCommandReasonTypeEnum.BatteryTransferPrevented}. This
 * pack's own share travels in {@link EnyoDataBusCommandReason.powerW}.
 *
 * @example
 * ```typescript
 * // 1.2 kW was flowing from one pack into the other; PV surplus is now split
 * // evenly and this pack charges its 750 W share:
 * const reason: EnyoDataBusCommandReason = {
 *     type: EnyoDataBusCommandReasonTypeEnum.BatteryTransferPrevented,
 *     category: EnyoDataBusCommandReasonCategoryEnum.BatteryState,
 *     powerW: 750,
 *     context: {batteryTransfer: {direction: EnyoStorageControlDirectionEnum.Charge, transferW: 1200}},
 * };
 *
 * // This pack is held so it does not feed the other one:
 * const held: EnyoDataBusCommandReason = {
 *     type: EnyoDataBusCommandReasonTypeEnum.BatteryTransferPrevented,
 *     category: EnyoDataBusCommandReasonCategoryEnum.BatteryState,
 *     powerW: 0,
 *     context: {batteryTransfer: {direction: EnyoStorageControlDirectionEnum.Discharge}},
 * };
 * ```
 */
export interface EnyoDataBusCommandReasonBatteryTransferContext {
    /**
     * The direction this battery's command steers it in —
     * {@link EnyoStorageControlDirectionEnum.Charge} for a PV share or
     * Charge 0, {@link EnyoStorageControlDirectionEnum.Discharge} for
     * Discharge 0. Tells the two zero cases apart.
     */
    direction: EnyoStorageControlDirectionEnum.Charge | EnyoStorageControlDirectionEnum.Discharge;
    /**
     * The power, in W, that was flowing from one battery into another before
     * the energy manager stepped in. Positive. Omit when unknown.
     */
    transferW?: number;
}

/**
 * The owner's battery-to-heating-rod floor
 * (`heatingRodBatteryDischargeSocLimitPercent`) a decision was taken under —
 * the structured backing of
 * {@link EnyoDataBusCommandReasonTypeEnum.BatterySupportsHeatingRod} and
 * {@link EnyoDataBusCommandReasonTypeEnum.BatteryReservedFromHeatingRod}. The
 * pack's current SoC travels in {@link EnyoDataBusCommandReason.socPercent}.
 *
 * @example
 * ```typescript
 * // The battery reaches the owner's 80 % floor — the rod stops drawing from it:
 * const reason: EnyoDataBusCommandReason = {
 *     type: EnyoDataBusCommandReasonTypeEnum.BatteryReservedFromHeatingRod,
 *     category: EnyoDataBusCommandReasonCategoryEnum.BatteryState,
 *     socPercent: 80,
 *     context: {batteryToHeatingRod: {socLimitPercent: 80}},
 * };
 * ```
 */
export interface EnyoDataBusCommandReasonBatteryToHeatingRodContext {
    /** The SoC floor, in percent, the battery may feed the rod down to. */
    socLimitPercent: number;
}

/**
 * The owner's battery-first setting (`batteryPvPriorityTargetSocPercent`) a
 * PV-surplus consumer was held back under — the structured backing of
 * {@link EnyoDataBusCommandReasonTypeEnum.BatteryPvPriority}. The pack's
 * current SoC travels in {@link EnyoDataBusCommandReason.socPercent}.
 *
 * @example
 * ```typescript
 * // The wallbox gets no PV surplus while the battery charges to 40 %:
 * const reason: EnyoDataBusCommandReason = {
 *     type: EnyoDataBusCommandReasonTypeEnum.BatteryPvPriority,
 *     category: EnyoDataBusCommandReasonCategoryEnum.PvSurplus,
 *     socPercent: 28,
 *     powerW: 3200,
 *     context: {batteryPvPriority: {targetSocPercent: 40}},
 * };
 * ```
 */
export interface EnyoDataBusCommandReasonBatteryPvPriorityContext {
    /** The SoC, in percent, the battery is charged to before surplus is shared. */
    targetSocPercent: number;
}

/**
 * Which part of the owner's battery-to-EV setting
 * (`batteryEvDischargeMode`) caused a
 * {@link EnyoDataBusCommandReasonTypeEnum.BatteryReservedFromEv} hold.
 */
export enum EnyoBatteryToEvHoldTriggerEnum {
    /**
     * {@link EnergyManagerBatteryEvDischargeModeEnum.BlockDischarge}: the owner
     * never lets the battery charge the car.
     */
    OwnerBlocked = 'owner-blocked',
    /**
     * {@link EnergyManagerBatteryEvDischargeModeEnum.SocLimit}: the pack has
     * reached the owner's floor
     * ({@link EnyoDataBusCommandReasonBatteryToEvContext.socLimitPercent}).
     */
    SocLimitReached = 'soc-limit-reached',
    /**
     * {@link EnergyManagerBatteryEvDischargeModeEnum.FixedWh}: this session's
     * allowance ({@link EnyoDataBusCommandReasonBatteryToEvContext.allowanceWh})
     * has gone into the car.
     */
    AllowanceSpent = 'allowance-spent',
    /**
     * The pack's live power cannot be read, so it cannot be shown NOT to feed
     * the car. A fail-safe, stated out loud so that a site whose battery app
     * publishes no power is diagnosable.
     */
    NoMeasurement = 'no-measurement',
    /**
     * {@link EnergyManagerBatteryEvDischargeModeEnum.Intelligent}: only the
     * night reserve is left — the energy the house is expected to need from
     * dusk until PV covers it again. The rest of the pack is kept for the house
     * ({@link EnyoDataBusCommandReasonBatteryToEvContext.nightReserveWh}), e.g.
     * "The rest of the home battery (8.3 kWh) is kept for the house tonight,
     * until the sun is back."
     */
    NightReserve = 'night-reserve',
}

/**
 * The owner's battery-to-EV setting (`batteryEvDischargeMode`) and where
 * the current charging session stands against it — the structured backing of
 * {@link EnyoDataBusCommandReasonTypeEnum.BatteryReservedFromEv},
 * {@link EnyoDataBusCommandReasonTypeEnum.BatterySupportsEvCharging} and
 * {@link EnyoDataBusCommandReasonTypeEnum.EvChargingFromHomeBattery}.
 *
 * All energy values are in watt-hours (Wh).
 *
 * @example
 * ```typescript
 * // The pack reaches the owner's 50 % floor — hold it:
 * const hold: EnyoDataBusCommandReason = {
 *     type: EnyoDataBusCommandReasonTypeEnum.BatteryReservedFromEv,
 *     category: EnyoDataBusCommandReasonCategoryEnum.BatteryState,
 *     socPercent: 50,
 *     context: {batteryToEv: {
 *         mode: EnergyManagerBatteryEvDischargeModeEnum.SocLimit,
 *         trigger: EnyoBatteryToEvHoldTriggerEnum.SocLimitReached,
 *         socLimitPercent: 50,
 *         remainingWh: 0,
 *     }},
 * };
 *
 * // At 86 % the battery may still help:
 * const release: EnyoDataBusCommandReason = {
 *     type: EnyoDataBusCommandReasonTypeEnum.BatterySupportsEvCharging,
 *     category: EnyoDataBusCommandReasonCategoryEnum.BatteryState,
 *     socPercent: 86,
 *     context: {batteryToEv: {
 *         mode: EnergyManagerBatteryEvDischargeModeEnum.SocLimit,
 *         socLimitPercent: 50,
 *         remainingWh: 7272,
 *     }},
 * };
 *
 * // The charger's side of the same decision: 2.4 kW of the car's setpoint is
 * // the battery's, which may go on down to 50 %:
 * const charging: EnyoDataBusCommandReason = {
 *     type: EnyoDataBusCommandReasonTypeEnum.EvChargingFromHomeBattery,
 *     category: EnyoDataBusCommandReasonCategoryEnum.BatteryState,
 *     powerW: 2400,
 *     socPercent: 79,
 *     context: {batteryToEv: {
 *         mode: EnergyManagerBatteryEvDischargeModeEnum.SocLimit,
 *         socLimitPercent: 50,
 *         remainingWh: 3895,
 *     }},
 * };
 *
 * // Under Intelligent only the night reserve is left — keep it for the house:
 * const nightReserve: EnyoDataBusCommandReason = {
 *     type: EnyoDataBusCommandReasonTypeEnum.BatteryReservedFromEv,
 *     category: EnyoDataBusCommandReasonCategoryEnum.BatteryState,
 *     socPercent: 62,
 *     context: {batteryToEv: {
 *         mode: EnergyManagerBatteryEvDischargeModeEnum.Intelligent,
 *         trigger: EnyoBatteryToEvHoldTriggerEnum.NightReserve,
 *         nightReserveWh: 8300,
 *     }},
 * };
 *
 * // The periodic re-check of an existing hold — not a new decision:
 * const probe: EnyoDataBusCommandReason = {
 *     type: EnyoDataBusCommandReasonTypeEnum.BatterySupportsEvCharging,
 *     category: EnyoDataBusCommandReasonCategoryEnum.BatteryState,
 *     socPercent: 50,
 *     context: {batteryToEv: {
 *         mode: EnergyManagerBatteryEvDischargeModeEnum.SocLimit,
 *         socLimitPercent: 50,
 *         remainingWh: 0,
 *         probe: true,
 *     }},
 * };
 * ```
 */
export interface EnyoDataBusCommandReasonBatteryToEvContext {
    /** The owner's `batteryEvDischargeMode` this decision was taken under. */
    mode: EnergyManagerBatteryEvDischargeModeEnum;
    /**
     * Why the battery is held. Set on
     * {@link EnyoDataBusCommandReasonTypeEnum.BatteryReservedFromEv} only.
     * Never set on {@link EnyoDataBusCommandReasonTypeEnum.EvChargingFromHomeBattery}.
     */
    trigger?: EnyoBatteryToEvHoldTriggerEnum;
    /**
     * The owner's SoC floor, in percent. Set under
     * {@link EnergyManagerBatteryEvDischargeModeEnum.SocLimit}.
     */
    socLimitPercent?: number;
    /**
     * The owner's per-session allowance, in Wh. Set under
     * {@link EnergyManagerBatteryEvDischargeModeEnum.FixedWh}.
     */
    allowanceWh?: number;
    /**
     * The night reserve kept for the house, in Wh — the house load forecast
     * from dusk until PV covers it again. Set with trigger
     * {@link EnyoBatteryToEvHoldTriggerEnum.NightReserve} under
     * {@link EnergyManagerBatteryEvDischargeModeEnum.Intelligent}. This is the
     * reserve the plan keeps, not the energy stored in the pack; when the hold
     * starts the two are about the same, since it starts when only the reserve
     * is left.
     */
    nightReserveWh?: number;
    /**
     * What may still go from the battery into the car, in Wh. Absent when the
     * mode states no ceiling
     * ({@link EnergyManagerBatteryEvDischargeModeEnum.Intelligent}).
     */
    remainingWh?: number;
    /**
     * `true` for a short re-check of an existing hold: the battery is offered
     * `Auto` to see whether it still drains into the car. Not a change of
     * decision — consumers SHOULD NOT list it as a separate history entry.
     * Never set on {@link EnyoDataBusCommandReasonTypeEnum.EvChargingFromHomeBattery}.
     */
    probe?: boolean;
}

/**
 * Which way a short-cycling protection holds an appliance.
 */
export enum EnyoSwitchingProtectionHoldEnum {
    /**
     * Kept running although the plan would stop it, because it has not yet run
     * its minimum on-time — it may be drawing grid power meanwhile.
     */
    KeptOn = 'kept-on',
    /**
     * Kept off although the plan would start it, because it has not yet rested
     * its minimum off-time (e.g. the compressor gap between two starts). Goes
     * with {@link EnyoDataBusCommandReasonTypeEnum.RestartDelay}.
     */
    KeptOff = 'kept-off',
}

/**
 * A minimum on/off time an appliance is held to, to protect it from
 * short-cycling — the structured backing of
 * {@link EnyoDataBusCommandReasonTypeEnum.RestartDelay} (kept off) and of
 * {@link EnyoDataBusCommandReasonTypeEnum.DeviceProtection} (kept on).
 *
 * Lets the text say "Kept running for another 4 minutes to protect the
 * compressor" instead of "Protecting the device".
 *
 * @example
 * ```typescript
 * const reason: EnyoDataBusCommandReason = {
 *     type: EnyoDataBusCommandReasonTypeEnum.DeviceProtection,
 *     category: EnyoDataBusCommandReasonCategoryEnum.DeviceProtection,
 *     context: {switching: {
 *         hold: EnyoSwitchingProtectionHoldEnum.KeptOn,
 *         minOnSeconds: 900,
 *         untilIso: '2026-10-03T12:04:00Z',
 *     }},
 * };
 *
 * // A wallbox held off after a stop, 4.2 kW of surplus waiting for it:
 * const restartDelay: EnyoDataBusCommandReason = {
 *     type: EnyoDataBusCommandReasonTypeEnum.RestartDelay,
 *     category: EnyoDataBusCommandReasonCategoryEnum.DeviceProtection,
 *     powerW: 4200,
 *     context: {switching: {
 *         hold: EnyoSwitchingProtectionHoldEnum.KeptOff,
 *         minOffSeconds: 300,
 *         untilIso: '2026-10-03T11:15:00Z',
 *     }},
 * };
 * ```
 */
export interface EnyoDataBusCommandReasonSwitchingContext {
    /** Whether the appliance is kept running or kept off. */
    hold: EnyoSwitchingProtectionHoldEnum;
    /**
     * The minimum on-time the appliance declared, in seconds. Set with
     * {@link EnyoSwitchingProtectionHoldEnum.KeptOn}.
     */
    minOnSeconds?: number;
    /**
     * The minimum off-time the appliance declared, in seconds. Set with
     * {@link EnyoSwitchingProtectionHoldEnum.KeptOff}.
     */
    minOffSeconds?: number;
    /**
     * When the hold ends and the plan takes over again, ISO 8601. Omit when it
     * is not known.
     */
    untilIso?: string;
}

/**
 * Whether a grid operator power limitation caps power drawn from the grid
 * (consumption) or power fed into the grid (production).
 */
export enum EnyoGridOperatorLimitTypeEnum {
    /** Limitation of power drawn from the grid (§14a EnWG consumption cap, EEBUS LPC) */
    Consumption = 'consumption',
    /** Limitation of power fed into the grid (feed-in / production cap, EEBUS LPP) */
    Production = 'production',
}

/**
 * Snapshot of the grid operator power limitation (§14a EnWG) an appliance is
 * currently applying. Embedded as an optional field in appliance value-update
 * messages (inverter, heatpump, battery, air conditioning, charging) so
 * consumers can observe the active cap alongside live measurements, and reused
 * as the payload of {@link EnyoDataBusGridOperatorPowerLimitationExecutedV1}.
 * Omit the containing field entirely when no limitation is currently applied.
 */
export interface EnyoGridOperatorLimit {
    /** Whether this caps grid consumption or grid production (feed-in) */
    type: EnyoGridOperatorLimitTypeEnum;
    /** The actual active power limitation the appliance applied, in watts */
    appliedLimitationW: number;
    /** ISO 8601 timestamp when the applied limitation ends */
    endTimestampIso: string;
    /** Duration the limitation is applied for, in seconds */
    durationSeconds: number;
    /**
     * Optional ID of the triggering `GridOperatorPowerLimitationV1` message,
     * for correlation with the originating command.
     */
    commandMessageId?: string;
}

export enum EnyoBatteryStateEnum {
    Off = 'off',
    Empty = 'empty',
    Discharging = 'discharging',
    Charging = 'charging',
    Full = 'full',
    Holding = 'holding',
    Testing = 'testing'
}

export enum EnyoInverterStateEnum {
    Off = 'off',
    Sleeping = 'sleeping',
    Starting = 'starting',
    Mppt = 'mppt',
    Throttled = 'throttled',
    ShuttingDown = 'shutting-down',
    Fault = 'fault',
    Standby = 'standby'
}

/**
 * Whether the public grid is available at the site, as detected by an
 * appliance declaring
 * {@link EnyoInverterApplianceAvailableFeaturesEnum.GridOutageDetection}.
 * Reported on the data bus via {@link EnyoDataBusGridStatusUpdateV1}.
 */
export enum EnyoGridStatusEnum {
    /** The public grid is available and the site is connected to it */
    OnGrid = 'on-grid',
    /**
     * The public grid is not available (grid outage) — the site is
     * disconnected from it and, where supported, running in backup / island
     * operation
     */
    OffGrid = 'off-grid',
}

/**
 * Operating state of a heating rod as reported on the data bus via
 * {@link EnyoDataBusHeatingRodValuesV1}.
 *
 * This is the *observed* state of the element, not the configured mode: the
 * appliance metadata's {@link EnyoHeatingRodApplianceModeEnum} describes how the
 * heating rod is set up, while this enum says whether it is drawing power right
 * now.
 */
export enum EnyoHeatingRodStateEnum {
    /** The heating element is not energized and consumes (close to) no power */
    Idle = 'idle',
    /** The heating element is energized and heating */
    Running = 'running'
}

export enum EnyoStringStateEnum {
    Off = 'off',
    Sleeping = 'sleeping',
    Starting = 'starting',
    Mppt = 'mppt',
    Throttled = 'throttled',
    ShuttingDown = 'shutting-down',
    Fault = 'fault',
    Standby = 'standby',
    Test = ' Test'
}

/**
 * Charging meter value context defining when the measurement was taken
 */
export enum EnyoChargingMeterValueContext {
    /** Meter value at the start of a transaction */
    TransactionBegin = 'Transaction.Begin',
    /** Meter value at the end of a transaction */
    TransactionEnd = 'Transaction.End',
    /** Periodic sample during charging */
    SamplePeriodic = 'Sample.Periodic',
    /** Clock-aligned sample */
    SampleClock = 'Sample.Clock',
    /** Triggered by external request */
    Trigger = 'Trigger',
    /** Sample taken when charging is interrupted */
    InterruptionBegin = 'Interruption.Begin',
    /** Sample taken when charging resumes */
    InterruptionEnd = 'Interruption.End',
}

/**
 * Reason why a charging session was stopped
 */
export enum EnyoChargingStopReason {
    /** Session stopped by remote command */
    Remote = 'Remote',
    /** Session stopped due to power loss */
    PowerLoss = 'PowerLoss',
    /** Emergency stop was triggered */
    EmergencyStop = 'EmergencyStop',
    /** Electric vehicle was disconnected */
    EVDisconnected = 'EVDisconnected',
    /** Authorization was revoked */
    DeAuthorized = 'DeAuthorized',
    /** Session stopped for other reasons */
    Other = 'Other',
}

/**
 * Mode for a charging session.
 *
 * Three modes, one meaning each, identical with and without a dynamic tariff —
 * the tariff changes only what happens *inside* a mode, never which modes
 * exist. The user-facing German names map one to one:
 *
 * | UI | Member | Behaviour |
 * |---|---|---|
 * | Sofort laden | {@link Immediate} | full power, no optimisation |
 * | Nur Sonne | {@link PriceLimit} | strictly PV surplus, never imports |
 * | Sonne zuerst | {@link CostOptimized} | PV first, grid tops up by the deadline |
 *
 * **An immediate reserve runs ahead of every mode.** When the vehicle carries
 * `immediateReserveKwh > 0` (see `EnyoVehicle`), the session first charges at
 * full power until that much energy has gone in — counted from the state of
 * charge at plug-in — and only then hands over to the selected mode. This
 * applies to {@link PriceLimit} too: the point of the reserve is that the
 * driver may have to leave unexpectedly, and the sun is not a guarantee.
 */
export enum EnyoChargeModeEnum {
    /**
     * "Sofort laden" — charge at the highest power the car and the wallbox
     * jointly allow, immediately, with no optimisation and no deadline.
     */
    Immediate = 'immediate',
    /**
     * "Sonne zuerst" — PV surplus first; whatever is still missing by
     * `completeChargeAtIso` is imported from the grid, in the cheapest hours
     * with a dynamic tariff and as late as possible without one.
     *
     * This is the only mode that imports, so it is the only one a price
     * ceiling applies to: it takes an **optional**
     * {@link EnyoDataBusStartChargeV1.data.priceLimitCtPerKwh}, and no ceiling
     * is a normal answer rather than a missing one.
     */
    CostOptimized = 'cost-optimized',
    /**
     * "Nur Sonne" — strictly PV surplus. No grid energy, ever, for this
     * session. There is no deadline and the session never has to finish "in
     * time"; it charges what the sun delivers and stops when it does not.
     *
     * A price ceiling is meaningless here and must be ignored if one is sent.
     *
     * Strict PV-only is its own answer rather than "{@link CostOptimized} at
     * 0 ct" because the 0 ct spelling fails the moment wholesale prices go
     * negative — which is precisely when the customer would be glad to import.
     */
    PriceLimit = 'price-limit',
}

/**
 * How a price ceiling for grid energy is expressed.
 *
 * The two spellings answer the same question — "which grid energy is cheap
 * enough to charge from?" — in the two ways a user thinks about it, and they
 * are mutually exclusive: the mode says which of the accompanying values is
 * read, exactly as {@link EnergyManagerBatteryEvDischargeModeEnum} does for the
 * battery-to-vehicle parameters.
 *
 * No mode at all means **no ceiling**, which is a deliberate and common answer
 * ("Preisgrenze: Aus") rather than a missing value.
 *
 * Both spellings resolve to the same thing at planning time: an absolute price
 * per kWh above which the session does not import. A relative ceiling simply
 * resolves late, against the prices actually known for the day.
 *
 * A ceiling only applies under {@link EnyoChargeModeEnum.CostOptimized} — the
 * only mode that imports at all.
 */
export enum EnyoPriceLimitModeEnum {
    /**
     * Absolute ceiling: never import above `priceLimitCtPerKwh` cents per kWh.
     *
     * Says exactly what the user pays at most, and is independent of how the
     * rest of the day looks — on a uniformly expensive day it may mean the car
     * does not charge from the grid at all.
     */
    CtPerKwh = 'ct-per-kwh',
    /**
     * Relative ceiling: import only during the cheapest `priceLimitSharePercent`
     * of the day — `25` is the cheapest quarter.
     *
     * The intervals known for the day are ranked and the cheapest share is
     * treated as importable, the same rule
     * {@link EnyoAutomationCheapestShareOfDayTrigger} applies. Note "the day"
     * is the prices *known* at evaluation time: before the next day's prices
     * publish, the share is taken over a shorter horizon and the resulting
     * threshold moves when they arrive.
     *
     * Always yields some importable hours, which an absolute ceiling does not —
     * but it says nothing about what those hours cost.
     */
    CheapestShare = 'cheapest-share',
}

/**
 * Identifies who initiated a charging session.
 */
export enum EnyoChargeInitiatorEnum {
    /** Session was started from the enyo app (remote/user-driven start) */
    App = 'app',
    /** Session was started directly at the charger (e.g. plug-and-charge or local autostart) */
    Charger = 'charger',
}

export interface EnyoAggregatedStateApplianceValues {
    powerW?: number;
    batterySoC?: number;
    currentA?: number;
    voltageL1?: number;
    voltageL2?: number;
    voltageL3?: number;
}

export enum EnyoDataBusMessageEnum {
    InverterValuesUpdateV1 = 'InverterValuesUpdateV1',
    MeterValuesUpdateV1 = 'MeterValuesUpdateV1',
    BatteryValuesUpdateV1 = 'BatteryValuesUpdateV1',
    ApplianceFlexibilityAnnouncementV1 = 'ApplianceFlexibilityAnnouncementV1',
    /** Power-based flexibility: a draw the appliance offers inside a trigger window, with no fixed energy. */
    ApplianceFlexibilityAnnouncementV2 = 'ApplianceFlexibilityAnnouncementV2',
    ApplianceStateUpdateV1 = 'ApplianceStateUpdateV1',
    HeatpumpValuesUpdateV1 = 'HeatpumpValuesUpdateV1',
    /** A heat pump integration's forecast of when its heat pump will run, slot by slot. */
    HeatpumpOperationForecastV1 = 'HeatpumpOperationForecastV1',
    HeatingRodValuesUpdateV1 = 'HeatingRodValuesUpdateV1',
    ChargingStartedV1 = 'ChargingStartedV1',
    ChargingMeterValuesUpdateV1 = 'ChargingMeterValuesUpdateV1',
    ChargingStoppedV1 = 'ChargingStoppedV1',
    StartChargingFailedV1 = 'StartChargingFailedV1',
    PauseChargingV1 = 'PauseChargingV1',
    ResumeChargingV1 = 'ResumeChargingV1',
    /** @deprecated Use {@link EnyoDataBusMessageEnum.SetChargerAvailablePowerV2} instead, which carries an available/max power envelope in Watts. */
    ChangeChargingPowerV1 = 'ChangeChargingPowerV1',
    ChangeChargeModeV1 = 'ChangeChargeModeV1',
    SetChargingScheduleV1 = 'SetChargingScheduleV1',
    StartChargeV1 = 'StartChargeV1',
    StopChargeV1 = 'StopChargeV1',
    AggregatedStateUpdateV1 = 'AggregatedStateUpdateV1',
    EnergyTariffUpdateV1 = 'EnergyTariffUpdateV1',
    ChargeFinishedV1 = 'ChargeFinishedV1',
    ChargerStatusChangedV1 = 'ChargerStatusChangedV1',
    /** Recurring state of the charging energy app (phases in force, phase-switch availability, applied limit, last request's verdict) reported to the energy manager. */
    EnergyManagementChargingStateV1 = 'EnergyManagementChargingStateV1',
    RequestPreviewChargingScheduleV1 = 'RequestPreviewChargingScheduleV1',
    PreviewChargingScheduleResponseV1 = 'PreviewChargingScheduleResponseV1',
    /** Who the energy manager is serving in the current slot, in what order, how far each participant is toward its own goal, and why. */
    EnergyDistributionSnapshotV1 = 'EnergyDistributionSnapshotV1',
    PvForecastV1 = 'PvForecastV1',
    BatteryForecastV1 = 'BatteryForecastV1',
    HomeConsumptionForecastV1 = 'HomeConsumptionForecastV1',
    EvChargingForecastV1 = 'EvChargingForecastV1',
    HeatpumpConsumptionForecastV1 = 'HeatpumpConsumptionForecastV1',
    HeatpumpDhwTemperatureForecastV1 = 'HeatpumpDhwTemperatureForecastV1',
    AirConditioningConsumptionForecastV1 = 'AirConditioningConsumptionForecastV1',
    AirConditioningRoomTemperatureForecastV1 = 'AirConditioningRoomTemperatureForecastV1',
    AutomationTriggerV1 = 'AutomationTriggerV1',
    /** @deprecated Use {@link EnyoDataBusMessageEnum.SetStorageScheduleV1} instead. The schedule message subsumes start/stop/limit commands by carrying a sequence of `{seconds, direction, powerW}` setpoints. */
    StartStorageGridChargeV1 = 'StartStorageGridChargeV1',
    /** @deprecated Use {@link EnyoDataBusMessageEnum.SetStorageScheduleV1} with `mode: 'auto'` (or a schedule that returns control to the appliance) instead. */
    StopStorageGridChargeV1 = 'StopStorageGridChargeV1',
    /** @deprecated Use {@link EnyoDataBusMessageEnum.SetStorageScheduleV1} instead. */
    StartStorageGridDischargeV1 = 'StartStorageGridDischargeV1',
    /** @deprecated Use {@link EnyoDataBusMessageEnum.SetStorageScheduleV1} with `mode: 'auto'` (or a schedule that returns control to the appliance) instead. */
    StopStorageGridDischargeV1 = 'StopStorageGridDischargeV1',
    /** @deprecated Use {@link EnyoDataBusMessageEnum.SetStorageScheduleV1} instead — the schedule's `powerW` per entry replaces the standalone discharge cap. */
    SetStorageDischargeLimitV1 = 'SetStorageDischargeLimitV1',
    /** @deprecated Use {@link EnyoDataBusMessageEnum.SetStorageScheduleV1} instead — the schedule's `powerW` per entry replaces the standalone charge cap. */
    SetStorageChargeLimitV1 = 'SetStorageChargeLimitV1',
    SetStorageScheduleV1 = 'SetStorageScheduleV1',
    SetInverterFeedInLimitV1 = 'SetInverterFeedInLimitV1',
    /** An appliance capable of grid outage detection reports whether the site is on grid or off grid (grid outage). */
    GridStatusUpdateV1 = 'GridStatusUpdateV1',
    CommandAcknowledgeV1 = 'CommandAcknowledgeV1',
    TemperatureSensorValuesUpdateV1 = 'TemperatureSensorValuesUpdateV1',
    HeatpumpTemperaturesUpdateV1 = 'HeatpumpTemperaturesUpdateV1',
    MaxChargingPowerChangedV1 = 'MaxChargingPowerChangedV1',
    MaxDischargePowerChangedV1 = 'MaxDischargePowerChangedV1',
    GridOperatorPowerLimitationV1 = 'GridOperatorPowerLimitationV1',
    GridOperatorPowerProductionLimitationV1 = 'GridOperatorPowerProductionLimitationV1',
    GridOperatorPowerLimitationExecutedV1 = 'GridOperatorPowerLimitationExecutedV1',
    /**
     * enyo core announces, updates or disables one grid bottleneck the grid
     * operator reported for the site's region — a soft signal, not a binding
     * §14a limit. See {@link EnyoDataBusGridOperatorGridBottleneckV1}.
     */
    GridOperatorGridBottleneckV1 = 'GridOperatorGridBottleneckV1',
    ResetChargerV1 = 'ResetChargerV1',
    RebootChargerV1 = 'RebootChargerV1',
    RequestChargerLogsV1 = 'RequestChargerLogsV1',
    ClearChargingProfilesV1 = 'ClearChargingProfilesV1',
    /** @deprecated Use {@link EnyoDataBusMessageEnum.HeatpumpControlV3} instead, which carries power, power sources and per-action overheating in one session. */
    HeatpumpOverheatingV1 = 'HeatpumpOverheatingV1',
    /** @deprecated Use {@link EnyoDataBusMessageEnum.HeatpumpControlV3} instead. */
    HeatpumpAvailablePowerAnnouncementV1 = 'HeatpumpAvailablePowerAnnouncementV1',
    /** @deprecated Use {@link EnyoDataBusMessageEnum.SetHeatingRodAvailablePowerV2} instead. */
    HeatingRodAvailablePowerAnnouncementV1 = 'HeatingRodAvailablePowerAnnouncementV1',
    AirConditioningValuesUpdateV1 = 'AirConditioningValuesUpdateV1',
    AirConditioningTemperaturesUpdateV1 = 'AirConditioningTemperaturesUpdateV1',
    StartAirConditioningV1 = 'StartAirConditioningV1',
    StopAirConditioningV1 = 'StopAirConditioningV1',
    ChangeAirConditioningOptimizationModeV1 = 'ChangeAirConditioningOptimizationModeV1',
    SetAirConditioningTargetTemperatureV1 = 'SetAirConditioningTargetTemperatureV1',
    VehicleSocUpdateV1 = 'VehicleSocUpdateV1',
    /** Provide or update the usable traction battery capacity of a vehicle, in Wh. */
    VehicleBatterySizeUpdateV1 = 'VehicleBatterySizeUpdateV1',
    /** Request the current or estimated state of charge of a vehicle, by vehicle id. */
    RequestVehicleSocEstimateV1 = 'RequestVehicleSocEstimateV1',
    /** Answer to {@link RequestVehicleSocEstimateV1} — the estimate with its age and source, or why none could be given. */
    VehicleSocEstimateResponseV1 = 'VehicleSocEstimateResponseV1',
    /** Ask an app to start a calibration run on one of its appliances. */
    RequestCalibrationV1 = 'RequestCalibrationV1',
    /** A calibration run opened, advanced, or reached a verdict. */
    CalibrationStatusUpdateV1 = 'CalibrationStatusUpdateV1',
    /** V2 control command: announce the available/max power (W) envelope to a charger. Supersedes {@link EnyoDataBusMessageEnum.ChangeChargingPowerV1}. */
    SetChargerAvailablePowerV2 = 'SetChargerAvailablePowerV2',
    /**
     * V2 control command: announce the available/max power (W) envelope to a heatpump, with purpose and power-source context. Supersedes {@link EnyoDataBusMessageEnum.HeatpumpAvailablePowerAnnouncementV1}.
     * @deprecated Use {@link EnyoDataBusMessageEnum.HeatpumpControlV3} instead, which adds a session, a validity and per-action overheating.
     */
    SetHeatpumpAvailablePowerV2 = 'SetHeatpumpAvailablePowerV2',
    /** V2 control command: announce the available/max power (W) envelope to a heating rod. Supersedes {@link EnyoDataBusMessageEnum.HeatingRodAvailablePowerAnnouncementV1}. */
    SetHeatingRodAvailablePowerV2 = 'SetHeatingRodAvailablePowerV2',
    /** V2 control command: prescribe a single-setpoint control (mode + direction + power) to a battery/storage appliance. */
    SetStorageControlV2 = 'SetStorageControlV2',
    /** One-time user request: charge a battery appliance to full (or a target SoC) now. Handled by the energy manager. */
    RequestBatteryChargeNowV1 = 'RequestBatteryChargeNowV1',
    /** Cancel a running {@link EnyoDataBusMessageEnum.RequestBatteryChargeNowV1} request on a battery appliance. */
    CancelBatteryChargeNowV1 = 'CancelBatteryChargeNowV1',
    /** The energy manager reports how a {@link EnyoDataBusMessageEnum.RequestBatteryChargeNowV1} request progresses. */
    BatteryChargeNowStatusV1 = 'BatteryChargeNowStatusV1',
    /** The energy manager's complete list of open recommendations for a heat pump. Energy manager → host. */
    HeatpumpRecommendationsV1 = 'HeatpumpRecommendationsV1',
    /** The customer accepted or rejected a heat pump recommendation. Host → energy manager; never handled by the heat pump integration. */
    HeatpumpRecommendationAnswerV1 = 'HeatpumpRecommendationAnswerV1',
    /** The customer ends an accepted heat pump recommendation right away. Host → energy manager; never handled by the heat pump integration. */
    ResetHeatpumpRecommendationV1 = 'ResetHeatpumpRecommendationV1',
    /** The energy manager reports how an accepted heat pump recommendation progresses. Energy manager → host. */
    HeatpumpRecommendationStatusV1 = 'HeatpumpRecommendationStatusV1',
    /** Live values of a smart plug: relay state, power draw and energy meter reading. */
    SmartPlugValuesUpdateV1 = 'SmartPlugValuesUpdateV1',
    /** Control command: switch a smart plug / relay channel on or off. */
    SetSmartPlugSwitchV1 = 'SetSmartPlugSwitchV1',
    /** Live state of a dry contact (potential-free relay output). */
    DryContactValuesUpdateV1 = 'DryContactValuesUpdateV1',
    /** Control command: close or open a dry contact. */
    SetDryContactSwitchV1 = 'SetDryContactSwitchV1',
    /** Control command: write a measured room temperature into a heatpump that accepts it as control input. */
    SetHeatpumpRoomTemperatureV1 = 'SetHeatpumpRoomTemperatureV1',
    /** Control command: shift the heating curve of a heatpump heating circuit permanently, relative to its initial curve. Only for heatpumps declaring the `HeatingCurveOffset` feature. */
    SetHeatpumpHeatingCurveOffsetV1 = 'SetHeatpumpHeatingCurveOffsetV1',
    /**
     * Control command: one heatpump control session — how much power, from which sources, which zones to heat now (DHW / buffer tank / room) and until when. Only for heatpumps declaring the `ControlV3` feature.
     * Supersedes {@link EnyoDataBusMessageEnum.SetHeatpumpAvailablePowerV2} and {@link EnyoDataBusMessageEnum.HeatpumpOverheatingV1}.
     */
    HeatpumpControlV3 = 'HeatpumpControlV3',
    /** Control command: cancel a {@link EnyoDataBusMessageEnum.HeatpumpControlV3} session right away. */
    HeatpumpControlCancelV3 = 'HeatpumpControlCancelV3',
    /** A heatpump reports how the actions of a {@link EnyoDataBusMessageEnum.HeatpumpControlV3} session progress: waiting, running, completed, aborted. */
    HeatpumpControlStatusV3 = 'HeatpumpControlStatusV3',
    /** A heatpump offers, per zone, how far it can be raised right now, with which heat source at what power, and until when. Answered with {@link EnyoDataBusMessageEnum.HeatpumpControlV3}. */
    HeatpumpFlexibilityAnnouncementV3 = 'HeatpumpFlexibilityAnnouncementV3',
    /** Control command: switch a heating circuit or DHW zone to its comfort or eco setpoint regardless of the time program, or back to the program. Only for heatpumps declaring the `ProgramSwitch` feature. */
    HeatpumpProgramSwitchV3 = 'HeatpumpProgramSwitchV3',
    /** Control command: the customer is away — what the heatpump should do right now (heating while away, hot water pause). Idempotent, re-sent whenever the wanted state changes and at least hourly. Only for heatpumps declaring a vacation feature (`VacationFrostProtection`, `VacationLowered`, `VacationHotWaterPause`). */
    VacationStartedV1 = 'VacationStartedV1',
    /** Control command: the vacation is over (return, early return or removed) — restore everything. Accepted even when nothing runs. */
    VacationStoppedV1 = 'VacationStoppedV1',
    /** Control command: move the weekly legionella program of a heatpump's hot water zone or a heating rod to another slot, or put the owner's slot back. Only for appliances declaring the `LegionellaSchedule` feature. */
    SetLegionellaScheduleV1 = 'SetLegionellaScheduleV1',
    /** A heatpump or heating rod reports a run of its legionella program: scheduled, running, completed or failed. Optional; only from appliances declaring the `LegionellaRunStatus` feature. */
    LegionellaStatusV1 = 'LegionellaStatusV1',
    /** Control command: write the weekly time program of a heatpump's heating circuit or DHW zone into the device — a lasting change, or the owner's program put back. Only for heatpumps declaring the `TimeProgramSchedule` feature. */
    SetHeatpumpTimeProgramV1 = 'SetHeatpumpTimeProgramV1',
    /** Live split of the grid power between the household (primary meter) and the meter cascade. Published by the core. */
    CascadeSplitUpdateV1 = 'CascadeSplitUpdateV1',
    /** One finished compressor cycle of a heatpump — start, stop, run time and context. Published by the core. */
    HeatpumpCompressorCycleV1 = 'HeatpumpCompressorCycleV1',
    EnergyAppStartedV1 = 'EnergyAppStartedV1'
}

export type EnyoDataBusMessageResolution = '1s' | '10s' | '30s' | '1m' | '15m' | '1h' | '1d' | 'dynamic';

/**
 * Optional addressing information for a {@link EnyoDataBusMessage}. When omitted
 * the message is broadcast to all subscribers; when set, the message is only
 * delivered to packages that match the specified target. Broadcasting of an
 * untargeted message can additionally be suppressed by setting
 * {@link EnyoDataBusMessage.broadcast} to `false`.
 *
 * Exactly one of {@link cloudPackageId} or {@link categories} should be provided.
 * When both are set, consumers should treat them as an AND (the receiving package
 * must match the cloud package id **and** belong to at least one of the listed
 * categories). When neither is set, the target is treated as "all packages".
 */
export interface EnyoDataBusMessageTarget {
    /**
     * Target a single cloud-deployed energy app package by its package identifier.
     * Use this when a message is intended for one specific package instance.
     */
    cloudPackageId?: string;
    /**
     * Target every energy app package whose definition declares at least one of
     * the listed categories. Use this for category-scoped fan-out (e.g. send a
     * grid operator limitation only to inverter and battery-storage packages).
     */
    categories?: EnergyAppPackageCategory[];
}

export interface EnyoDataBusMessage {
    id: string;
    message: EnyoDataBusMessageEnum;
    type: 'message' | 'answer';
    source: EnyoSourceEnum;
    applianceId?: string;
    clockId?: string;
    timestampIso: string;
    /** If you just forward events that occur, use dynamic as resolution */
    resolution?: EnyoDataBusMessageResolution;
    /**
     * Optional delivery target. When omitted the message is broadcast to all
     * subscribers. Use this to restrict delivery to a specific cloud package or
     * to packages matching one or more energy app categories. See
     * {@link EnyoDataBusMessageTarget} for matching semantics.
     */
    target?: EnyoDataBusMessageTarget;
    /**
     * Whether this message may be broadcast to all subscribers on the bus.
     * Defaults to `true` when omitted (the message is eligible for broadcast).
     * Set to `false` to prevent the message from fanning out to all subscribers —
     * for example when it should only reach the recipients named by {@link target}.
     * This flag is independent of {@link target}: `target` narrows delivery, while
     * `broadcast` controls whether an untargeted message reaches every subscriber.
     */
    broadcast?: boolean;
    data: object;
}

export interface EnyoDataBusMessageAnswer extends EnyoDataBusMessage {
    type: 'answer';
    data: {
        status: 'accepted' | 'rejected' | 'not-applicable';
    }
}

export interface EnyoDataBusMeterValuesUpdateV1 extends EnyoDataBusMessage {
    type: 'message';
    message: EnyoDataBusMessageEnum.MeterValuesUpdateV1;
    /** ID of the appliance that delivered these values */
    applianceId: string;
    data: {
        /** Power from Grid (in Watt), negative: grid feed in, positive: grid consumption*/
        gridPowerW?: number;
        /** Power on phase L1 (in Watt), negative: grid feed in, positive: grid consumption */
        gridPowerPhase1W?: number;
        /** Power on phase L2 (in Watt), negative: grid feed in, positive: grid consumption */
        gridPowerPhase2W?: number;
        /** Power on phase L3 (in Watt), negative: grid feed in, positive: grid consumption */
        gridPowerPhase3W?: number;
        /** Grid Feed in (in Watt hours) */
        gridFeedInWh: number;
        /** Grid Consumption in (in Watt hours) */
        gridConsumptionWh: number;
        /** current self consumption (in Watt) */
        selfConsumptionW?: number;
        /** Self consumed energy (in Watt hours) */
        selfConsumptionWh?: number;
        /** Voltage of phase L1 to N measured at the meter (in Volt). Omit when the meter does not report it. */
        voltageL1V?: number;
        /** Voltage of phase L2 to N measured at the meter (in Volt). Omit when the meter does not report it. */
        voltageL2V?: number;
        /** Voltage of phase L3 to N measured at the meter (in Volt). Omit when the meter does not report it. */
        voltageL3V?: number;
        /**
         * RMS current on phase L1 measured at the meter (in Ampere). Always
         * non-negative: the direction (feed-in or consumption) is given by
         * {@link gridPowerPhase1W}. Omit when the meter does not report it —
         * do not send `0` for "unknown", since `0` means no current flows on
         * that phase.
         */
        currentL1A?: number;
        /** RMS current on phase L2 measured at the meter (in Ampere). Same rules as {@link currentL1A}. */
        currentL2A?: number;
        /** RMS current on phase L3 measured at the meter (in Ampere). Same rules as {@link currentL1A}. */
        currentL3A?: number;
        /**
         * Grid frequency measured at the meter (in Hertz, nominally 50 Hz in
         * Europe). Omit when the meter does not report it — do not send `0` as
         * a stand-in for "unknown".
         */
        gridFrequencyHz?: number;
    }
}

export interface EnyoDataBusHeatpumpValuesV1 extends EnyoDataBusMessage {
    type: 'message';
    message: EnyoDataBusMessageEnum.HeatpumpValuesUpdateV1;
    /** ID of the appliance that delivered these values */
    applianceId: string;
    data: {
        values: {
            operationMode: EnyoHeatpumpApplianceModeEnum;
            /** current power consumption in W */
            powerW?: number;
            /** Cumulative energy meter reading of the heatpump in Wh (meter value)*/
            meterValueWh?: number;
            /** Power consumption for heating in Wh (meter value)*/
            powerConsumptionHeatingWh?: number;
            /** Power consumption for domestic hot water in Wh (meter value)*/
            powerConsumptionDomesticHotWaterWh?: number;
            /** Power generation for heating in Wh (meter value)*/
            heatGenerationHeatingWh?: number;
            /** Power generation for domestic hot water in Wh (meter value)*/
            heatGenerationDomesticHotWaterWh?: number;
            /**
             * Whether the compressor is drawing power at this moment.
             *
             * Optional context for {@link powerW}: the same 4 kW draw means
             * something different depending on which heat source produced it,
             * and only the appliance knows which. A compressor's consumption
             * moves with its modulation band and is worth shifting in time; a
             * heating rod's does not.
             *
             * Omit when the appliance does not report it — `undefined` means
             * "not known", which is not the same as `false`.
             */
            compressorRunning?: boolean;
            /**
             * Whether the heat pump's integrated heating rod (backup /
             * auxiliary resistive element) is energized at this moment.
             *
             * May be `true` at the same time as {@link compressorRunning}:
             * bivalent operation runs the rod alongside the compressor when the
             * compressor alone cannot meet demand, and that combination is
             * usually the most expensive state the appliance can be in.
             *
             * This is the rod built into the heat pump. A heating rod that is a
             * separate appliance reports its own state through
             * {@link EnyoDataBusHeatingRodValuesV1} instead.
             *
             * Omit when the appliance does not report it — `undefined` means
             * "not known", which is not the same as `false`.
             */
            heatingRodRunning?: boolean;
        };
        /** Grid operator power limitation currently applied by the heatpump, if any */
        gridOperatorLimit?: EnyoGridOperatorLimit;
    }
}

/**
 * Live values of a heating rod (immersion / electric resistive heating
 * element), published by the integration that owns the appliance.
 *
 * Send this whenever the power draw or the operating state changes, so an
 * energy manager can account for the load and decide how much power to
 * announce back via {@link EnyoDataBusSetHeatingRodAvailablePowerV2}.
 */
export interface EnyoDataBusHeatingRodValuesV1 extends EnyoDataBusMessage {
    type: 'message';
    message: EnyoDataBusMessageEnum.HeatingRodValuesUpdateV1;
    /** ID of the appliance that delivered these values */
    applianceId: string;
    data: {
        /**
         * Current electrical power consumption of the heating rod in Watt.
         * Always positive (a heating rod only consumes). Omit when the
         * integration cannot measure it — do not send `0` as a stand-in for
         * "unknown", since a consumer cannot tell that apart from "off".
         */
        powerW?: number;
        /**
         * Current operating state of the heating element. Omit when the
         * integration cannot determine it.
         */
        state?: EnyoHeatingRodStateEnum;
    }
}

export interface EnyoDataBusBatteryValuesUpdateV1 extends EnyoDataBusMessage {
    type: 'message';
    message: EnyoDataBusMessageEnum.BatteryValuesUpdateV1;
    /** ID of the appliance that delivered these values */
    applianceId: string;
    data: {
        state?: EnyoBatteryStateEnum;
        /** Current Battery Power (in Watt). Positive = charging of the battery, Negative = Consumption from the Battery. */
        batteryPowerW?: number;
        /** DC String input power (in Watt) */
        dcStringInputPowerW?: number;
        /** Battery State of Charge. Value between 0 and 100 */
        batterySoC: number;
        /**
         * Current battery temperature, in degrees Celsius. Omit when the
         * integration cannot read it — do not send `0` as a stand-in for
         * "unknown".
         */
        batteryTemperatureC?: number;
        /** Grid operator power limitation currently applied by the battery, if any */
        gridOperatorLimit?: EnyoGridOperatorLimit;
    }
}

export interface EnyoDataBusInverterValuesV1String {
    index: number;
    name?: string;
    voltage?: number;
    powerW?: number;
    current?: number;
    state?: EnyoStringStateEnum;
    /** Cumulative energy meter reading for this DC string in Watt hours */
    meterValueWh?: number;
}

export interface EnyoDataBusInverterValuesV1 extends EnyoDataBusMessage {
    type: 'message';
    message: EnyoDataBusMessageEnum.InverterValuesUpdateV1;
    /** ID of the appliance that delivered these values */
    applianceId: string;
    data: {
        /** Operation State of the inverter */
        state?: EnyoInverterStateEnum;
        /** Current PV Production (in Watt) */
        pvPowerW: number;
        /** voltage of Phase L1 to N in V */
        voltageL1: number;
        /** voltage of Phase L2 to N in V */
        voltageL2?: number;
        /** voltage of Phase L3 to N in V */
        voltageL3?: number;
        /** Current of Phase L1 to N in A */
        currentL1?: number;
        /** Current of Phase L2 to N in A */
        currentL2?: number;
        /** Current of Phase L3 to N in A */
        currentL3?: number;
        /** DC Power in W */
        dcPowerW?: number;
        /** Active power Limitation of the Inverter */
        activePowerLimitationW?: number;
        /** Cumulative AC energy meter reading of the inverter in Watt hours */
        meterValueWh?: number;
        /** DC String values. Please only provide active strings */
        strings?: EnyoDataBusInverterValuesV1String[];
        /** Grid operator power limitation currently applied by the inverter, if any */
        gridOperatorLimit?: EnyoGridOperatorLimit;
    }
}

/**
 * Grid status of the site — on grid or off grid (grid outage) — as detected
 * by an appliance, typically an inverter declaring
 * {@link EnyoInverterApplianceAvailableFeaturesEnum.GridOutageDetection}.
 *
 * Publish this immediately whenever the detected status changes, and
 * additionally once on startup so consumers learn the current status without
 * having to wait for the next transition. Consumers such as an energy manager
 * can use it to suspend grid-dependent strategies (grid charging, feed-in
 * optimization, dynamic tariffs) while the site is
 * {@link EnyoGridStatusEnum.OffGrid}.
 */
export interface EnyoDataBusGridStatusUpdateV1 extends EnyoDataBusMessage {
    type: 'message';
    message: EnyoDataBusMessageEnum.GridStatusUpdateV1;
    /** ID of the appliance that detected the grid status */
    applianceId: string;
    data: {
        /** Detected grid status */
        gridStatus: EnyoGridStatusEnum;
        /**
         * ISO 8601 timestamp of when the appliance detected the transition into
         * the current {@link gridStatus}. Omit when the integration cannot tell
         * (e.g. the status was only read after startup).
         */
        sinceIso?: string;
        /**
         * Whether the appliance is currently supplying the site's loads in
         * backup / island operation. Only meaningful while
         * {@link EnyoGridStatusEnum.OffGrid}; omit when unknown or not
         * supported by the device.
         */
        backupPowerActive?: boolean;
    };
}


/**
 * An appliance announces how much energy it can shift, and until when.
 *
 * Optionally it can also say *what the energy is for and at which power* via
 * `data.flexibility.context.targets` — e.g. a heat pump splitting its draw
 * between the domestic hot water tank, the heating buffer tank, and the space
 * heating circuit. That breakdown is additive context for the decision maker;
 * `kWh` remains the authoritative total.
 *
 * For heatpumps declaring
 * {@link EnyoHeatpumpApplianceAvailableFeaturesEnum.FlexibilityAnnouncementV3},
 * superseded by {@link EnyoDataBusHeatpumpFlexibilityAnnouncementV3} (its
 * optional `required` covers energy owed by a deadline).
 *
 * @example
 * ```typescript
 * dataBus.sendMessage([{
 *     type: 'message',
 *     message: EnyoDataBusMessageEnum.ApplianceFlexibilityAnnouncementV1,
 *     applianceId: 'heatpump-1',
 *     data: {
 *         flexibility: {
 *             kWh: 4,
 *             availableUntilIsoTimestamp: '2025-10-01T14:00:00Z',
 *             context: {
 *                 targets: [
 *                     {target: EnyoFlexibilityTargetEnum.DomesticHotWater, powerW: 1500, kWh: 2.5},
 *                     {target: EnyoFlexibilityTargetEnum.BufferTank, powerW: 800, kWh: 1.5},
 *                 ],
 *             },
 *         },
 *     },
 * }]);
 * ```
 */
export interface EnyoDataBusApplianceFlexibilityAnnouncementV1 extends EnyoDataBusMessage {
    type: 'message';
    message: EnyoDataBusMessageEnum.ApplianceFlexibilityAnnouncementV1;
    /** ID of the appliance */
    applianceId: string;
    data: {
        flexibility: {
            kWh: number;
            /** Defines until the kWh flexibility can be shifted. If for Example 10 kWh can be shifted until 2025-10-01T14:00:00 (current time 2025-10-01T10:00:00), the control can shift the 10 kWh in the next 4 hours */
            availableUntilIsoTimestamp: string;
            /**
             * Optional extra context for the consumer of this announcement.
             * Nested so further context keys can be added without changing the
             * message shape again.
             */
            context?: {
                /**
                 * Breakdown of what the announced flexibility is for and at which
                 * power. May be partial — entries need not sum to the appliance's
                 * full draw — and a given target SHOULD appear at most once.
                 */
                targets: EnyoFlexibilityTargetPower[];
            };
        }
    }
}

/**
 * An appliance announces a *power* it can absorb inside a window, with no fixed
 * energy attached.
 *
 * The power-based counterpart to
 * {@link EnyoDataBusApplianceFlexibilityAnnouncementV1}. V1 answers "how much
 * energy do I owe, and by when" — the right shape for a charging session with a
 * target. This one answers "how much can I draw, when may you start me, and how
 * long may I run" — the right shape for a heat pump that can take surplus into a
 * tank without ever owing a particular number of kWh.
 *
 * Which to send is decided by the demand, not by preference:
 *
 * - **Energy is fixed, timing is not** → V1. The appliance owes `kWh` by a
 *   deadline and the decision maker schedules it.
 * - **Power is offered, energy falls out of it** → V2. There is no amount the
 *   appliance is owed; running it longer simply uses more.
 *
 * Deliberately no `kWh` field: an energy figure here would be read as
 * authoritative the moment it exists, and the announcement would collapse back
 * into V1 with extra fields. An appliance that knows its energy should send V1.
 *
 * For heatpumps declaring
 * {@link EnyoHeatpumpApplianceAvailableFeaturesEnum.FlexibilityAnnouncementV3},
 * superseded by {@link EnyoDataBusHeatpumpFlexibilityAnnouncementV3}, which
 * offers per zone in the vocabulary of `HeatpumpControlV3`.
 *
 * **The window is a trigger window, not a run window.**
 * {@link data.flexibility.availableFromIsoTimestamp} and
 * {@link data.flexibility.availableUntilIsoTimestamp} bound when the run may be
 * *started*; {@link data.flexibility.durationMinutes} says how long it then
 * runs, and a run started at the end of the window may finish well past it.
 *
 * @example
 * ```typescript
 * dataBus.sendMessage([{
 *     type: 'message',
 *     message: EnyoDataBusMessageEnum.ApplianceFlexibilityAnnouncementV2,
 *     applianceId: 'heatpump-1',
 *     data: {
 *         flexibility: {
 *             // Modulating compressor: 800 W to 2300 W in 100 W steps.
 *             power: {minWatt: 800, maxWatt: 2300, stepWatt: 100},
 *             // May be started any time this morning ...
 *             availableFromIsoTimestamp: '2025-10-01T10:00:00Z',
 *             availableUntilIsoTimestamp: '2025-10-01T14:00:00Z',
 *             // ... and then runs for up to 90 minutes, 20 at the very least.
 *             durationMinutes: 90,
 *             minDurationMinutes: 20,
 *             // What the power would go into.
 *             targets: [
 *                 {target: EnyoFlexibilityTargetEnum.DomesticHotWater, powerW: 1500},
 *                 {target: EnyoFlexibilityTargetEnum.BufferTank, powerW: 800},
 *             ],
 *         },
 *     },
 * }]);
 * ```
 */
export interface EnyoDataBusApplianceFlexibilityAnnouncementV2 extends EnyoDataBusMessage {
    type: 'message';
    message: EnyoDataBusMessageEnum.ApplianceFlexibilityAnnouncementV2;
    /** ID of the appliance */
    applianceId: string;
    data: {
        flexibility: {
            /**
             * Power envelope the appliance offers, in Watts — `minWatt`,
             * `maxWatt` and the `stepWatt` granularity between them.
             *
             * A band rather than a single figure because a modulating appliance
             * is placed, not switched: a decision maker with surplus to spend
             * needs to know it may run the compressor at 1200 W rather than
             * choosing between 2300 W and nothing. A fixed-power appliance
             * states the same value for both bounds and a `stepWatt` equal to
             * the band's width.
             */
            power: EnyoFlexibilityPowerBand;
            /**
             * Earliest the run may be triggered, ISO 8601. Omitted means it may
             * be triggered immediately.
             */
            availableFromIsoTimestamp?: string;
            /**
             * Latest the run may be triggered, ISO 8601.
             *
             * A trigger deadline, not a completion deadline — a run started one
             * minute before this may still be drawing power long afterwards.
             * See {@link durationMinutes} for how long.
             */
            availableUntilIsoTimestamp: string;
            /**
             * How long the run may last once triggered, in minutes.
             *
             * Omitted means the appliance sets no limit of its own and the
             * decision maker may run it for as long as the window and its own
             * budget allow — the appliance is expected to stop itself when the
             * tank, the room or the battery is satisfied.
             */
            durationMinutes?: number;
            /**
             * Shortest contiguous run still worth starting, in minutes.
             *
             * Below this the run costs more than it returns — a compressor that
             * spends its first ten minutes getting up to temperature gains
             * nothing from a five-minute slot, and a decision maker filling a
             * short gap should leave it alone rather than cycle it.
             */
            minDurationMinutes?: number;
            /**
             * What the offered power would go into, and how much of it each
             * target would draw — e.g. a heat pump splitting between the
             * domestic hot water tank and the heating buffer tank.
             *
             * Required here, unlike on
             * {@link EnyoDataBusApplianceFlexibilityAnnouncementV1} where it is
             * optional context beside an authoritative `kWh`: this message has
             * no energy figure, so the targets are the substance of the
             * announcement rather than a decoration on it. A given target
             * SHOULD appear at most once, and the entries' `powerW` SHOULD sit
             * inside {@link power}.
             */
            targets: EnyoFlexibilityTargetPower[];
            /**
             * Optional extra context for the consumer of this announcement.
             * Nested so further context keys can be added without changing the
             * message shape again.
             */
            context?: {
                /**
                 * For heat pumps: what the flexibility is aimed at. Narrower
                 * than {@link targets}, and shared with the category-level
                 * announcement so both surfaces speak one vocabulary.
                 */
                heatpumpTargetType?: EnyoFlexibilityHeatpumpTargetTypeEnum;
                /**
                 * What the run is driving toward and where it stands now — a
                 * tank at 38 °C heading for 50 °C.
                 *
                 * Worth setting precisely because this message carries no
                 * energy figure: without it a consumer cannot tell a run that
                 * has nearly finished from one that has barely started.
                 */
                progress?: EnyoFlexibilityProgress;
            };
        }
    }
}

/**
 * One slot of a {@link EnyoDataBusHeatpumpOperationForecastV1}: whether the heat
 * pump is expected to run in it, and at what outdoor temperature.
 *
 * Energy values are per slot — the energy expected over
 * `[timestampIso, timestampIso + resolution)` — not cumulative over the
 * forecast.
 */
export interface EnyoHeatpumpOperationForecastEntry {
    /** Start of the slot this entry applies to, in ISO format. */
    timestampIso: string;
    /** Forecasted outdoor temperature for this slot, in degrees Celsius. */
    outdoorTemperatureC: number;
    /**
     * Whether the heat pump is expected to run (compressor on) in this slot.
     * Always present; `false` slots tell a consumer the heat pump is expected
     * to stay off.
     */
    running: boolean;
    /** Forecasted flow temperature in this slot, in degrees Celsius. */
    flowTemperatureC?: number;
    /** Forecasted heat the heat pump generates in this slot, in watt-hours (Wh). */
    generatedHeatWh?: number;
    /**
     * Forecasted electrical energy the heat pump consumes in this slot, in
     * watt-hours (Wh).
     */
    consumptionWh?: number;
    /**
     * Forecasted average electrical power of the heat pump over this slot, in
     * watts (W). Averaged over the whole slot, so a heat pump running half of
     * a slot at 2000 W reports 1000 W.
     */
    averagePowerW?: number;
}

/**
 * A heat pump integration publishes its forecast of when the heat pump will run.
 *
 * The heat pump's own view of the coming hours, as its manufacturer's cloud or
 * controller predicts it — not a request for power and not a schedule the energy
 * manager has to follow. A consumer such as the energy manager uses it to plan
 * around the heat pump's expected load. To offer power the heat pump could
 * absorb, send an {@link EnyoDataBusApplianceFlexibilityAnnouncementV2} instead.
 *
 * Publish again whenever the forecast changes. Each message replaces the
 * previous forecast for the appliance; a consumer keeps the last one it saw.
 *
 * @example
 * ```typescript
 * dataBus.sendMessage([{
 *     type: 'message',
 *     message: EnyoDataBusMessageEnum.HeatpumpOperationForecastV1,
 *     applianceId: 'heatpump-1',
 *     data: {
 *         resolution: ForecastResolutionEnum.OneHour,
 *         entries: [
 *             {timestampIso: '2026-10-06T06:00:00Z', outdoorTemperatureC: 4.5, running: true,
 *              flowTemperatureC: 38, generatedHeatWh: 5200, consumptionWh: 1600, averagePowerW: 1600},
 *             {timestampIso: '2026-10-06T07:00:00Z', outdoorTemperatureC: 5.0, running: false},
 *         ],
 *     },
 * }]);
 * ```
 */
export interface EnyoDataBusHeatpumpOperationForecastV1 extends EnyoDataBusMessage {
    type: 'message';
    message: EnyoDataBusMessageEnum.HeatpumpOperationForecastV1;
    /** ID of the heat pump appliance this forecast is for. */
    applianceId: string;
    data: {
        /** Length of every slot in {@link entries}. */
        resolution: ForecastResolutionEnum;
        /**
         * The forecast slots, sorted ascending by `timestampIso` and aligned to
         * {@link resolution}.
         */
        entries: EnyoHeatpumpOperationForecastEntry[];
    };
}

/**
 * Message sent when an appliance's connectivity state and/or health status
 * changes. At least one of `state` or `status` should be set; both may be
 * provided together if they change in the same event. `errorCodes` carries
 * vendor- or protocol-specific codes that explain a transition into a
 * `warning` or `faulted` status; each entry's `severity` field indicates
 * which. A transition into `deactivated` is intentional and normally carries
 * no error codes.
 */
export interface EnyoDataBusApplianceStateUpdateV1 extends EnyoDataBusMessage {
    type: 'message';
    message: EnyoDataBusMessageEnum.ApplianceStateUpdateV1;
    /** ID of the appliance whose state and/or status changed */
    applianceId: string;
    data: {
        /** New connectivity state of the appliance, if it changed */
        state?: EnyoApplianceStateEnum;
        /** New health status of the appliance, if it changed */
        status?: EnyoApplianceStatusEnum;
        /**
         * Optional vendor- or protocol-specific error codes that explain the
         * current status. Each entry carries the raw code and may include
         * pre-translated messages for UI display, plus an optional `severity`
         * (`'error'` or `'warning'`). Typically populated when transitioning
         * into `warning` or `faulted`; omitted or empty when there is nothing
         * to report.
         */
        errorCodes?: EnyoApplianceErrorCode[];
        /**
         * New state of the appliance's own battery, for appliances declaring
         * {@link EnyoApplianceAvailableFeaturesEnum.BatteryPowered}.
         *
         * Publish it when the level changes meaningfully or the low flag
         * flips — not on every reading. A battery device that reports hourly
         * would otherwise fill the bus with a number that moves once a month.
         */
        batteryState?: EnyoApplianceBatteryState;
        /**
         * New state of the appliance's wireless link.
         *
         * Publish it when {@link EnyoApplianceSignalState.quality} changes —
         * not on every reading. Signal strength jitters by a few dB all the
         * time and would otherwise fill the bus with noise.
         */
        signalState?: EnyoApplianceSignalState;
    };
}

/**
 * Message emitted when an energy app package finishes startup and is now
 * actively driving its appliances. Carries the running package's identity
 * plus the full set of appliance ids it has registered against, so
 * consumers can correlate subsequent activity to this package instance
 * and learn which appliances are now under its influence.
 *
 * Broadcast (no `target`) — anyone observing the data bus may listen.
 * The base {@link EnyoDataBusMessage.applianceId} field is intentionally
 * left unset; this message scopes to *all* affected appliances via
 * `data.applianceIds` rather than a single one.
 */
export interface EnyoDataBusEnergyAppStartedV1 extends EnyoDataBusMessage {
    type: 'message';
    message: EnyoDataBusMessageEnum.EnergyAppStartedV1;
    data: {
        /**
         * Cloud-deployment id of the started package. Matches
         * {@link EnyoDataBusMessageTarget.cloudPackageId} so consumers
         * can address replies back at this package instance.
         */
        cloudPackageId: string;
        /**
         * Package slug from the started package's
         * {@link EnergyAppPackageDefinition.packageName}. Stable across
         * deployments of the same package, suitable for grouping
         * activity by package implementation rather than by instance.
         */
        packageName: string;
        /**
         * Ids of every appliance this package has registered against —
         * the appliances whose lifecycle is now influenced by the
         * running app. Empty array is legal (the package started but
         * has not yet resolved any appliances).
         */
        applianceIds: string[];
    };
}

export interface EnyoDataBusChargingStartedV1 extends EnyoDataBusMessage {
    type: 'message';
    message: EnyoDataBusMessageEnum.ChargingStartedV1;
    /** ID of the appliance (charger) that started the session */
    applianceId: string;
    data: {
        /** Connector ID on the charge point (usually 1) */
        connectorId: number;
        /** OCPP transaction identifier */
        transactionId: string;
        /** used charging card */
        chargingCardId?: string;
        /** Who initiated the charging session — the enyo app or the charger itself */
        initiator: EnyoChargeInitiatorEnum;
        /** The charge mode of the started charge. If initiated by wallbox, use either user settings or immediate as default */
        chargeMode: EnyoChargeModeEnum;
        /** ISO timestamp for target completion time (optional) */
        completeChargeAtIso?: string;
        /** vehicle that's charging */
        vehicleId?: string;
        /** Meter reading at session start in Watt hours */
        meterValueWh: number;
        /**
         * Number of phases the vehicle is charging over, when the charger
         * reports it. Defaults to 3 when omitted — a single-phase session left
         * unset is billed and forecast as if it drew three times the current it
         * really does.
         */
        numberOfPhases?: number;
    };
}

export interface EnyoDataBusChargingMeterValuesV1 extends EnyoDataBusMessage {
    type: 'message';
    message: EnyoDataBusMessageEnum.ChargingMeterValuesUpdateV1;
    /** ID of the appliance (charger) providing the meter values */
    applianceId: string;
    data: {
        /** Connector ID on the charge point */
        connectorId: number;
        /** OCPP transaction identifier */
        transactionId: string;
        /** Current cumulative meter reading in Watt hours */
        meterValueWh: number;
        /** Current charging power in Watts */
        chargingPowerW: number;
        /** Voltage on phase L1 */
        voltageL1: number;
        /** Voltage on phase L2 (optional for single-phase chargers) */
        voltageL2?: number;
        /** Voltage on phase L3 (optional for single/two-phase chargers) */
        voltageL3?: number;
        /**
         * Current drawn on phase L1 in amperes, as measured by the charger
         * (e.g. OCPP `Current.Import` for phase L1). Omit when the charger does
         * not measure it — do not send `0` for "unknown", since `0` means no
         * current flows on that phase.
         */
        currentL1?: number;
        /** Current drawn on phase L2 in amperes. Same rules as {@link currentL1}. */
        currentL2?: number;
        /** Current drawn on phase L3 in amperes. Same rules as {@link currentL1}. */
        currentL3?: number;
        /** Electric vehicle state of charge in percent (if available) */
        evStateOfChargePercent?: number;
        /** Total energy delivered since session start in Watt hours */
        energyDeliveredWh: number;
        /** Context indicating when this meter value was taken */
        context: EnyoChargingMeterValueContext;
        /** Grid operator power limitation currently applied by the charger, if any */
        gridOperatorLimit?: EnyoGridOperatorLimit;
    };
}

export interface EnyoDataBusChargingStoppedV1 extends EnyoDataBusMessage {
    type: 'message';
    message: EnyoDataBusMessageEnum.ChargingStoppedV1;
    /** ID of the appliance (charger) that handled the session */
    applianceId: string;
    data: {
        /** Connector ID on the charge point */
        connectorId: number;
        /** OCPP transaction identifier */
        transactionId: string;
        /** Final meter reading at session end in Watt hours */
        meterValueWh: number;
        /** Total energy delivered during the session in Watt hours */
        energyDeliveredWh: number;
        /** Reason why the charging session was stopped */
        stopReason: EnyoChargingStopReason;
    };
}

/**
 * Message sent when a charging session fails to start.
 * This message indicates that an attempt to start charging was unsuccessful.
 */
export interface EnyoDataBusStartChargingFailedV1 extends EnyoDataBusMessage {
    type: 'message';
    message: EnyoDataBusMessageEnum.StartChargingFailedV1;
    /** ID of the appliance (charger) where the start attempt failed */
    applianceId: string;
    data: {
        /** ID of the vehicle that attempted to start charging */
        vehicleId?: string;
        /** ID of the charging card used in the failed start attempt */
        chargingCardId?: string;
    };
}

export interface EnyoDataBusStopChargingFailedV1 extends EnyoDataBusMessage {
    type: 'message';
    message: EnyoDataBusMessageEnum.StartChargingFailedV1;
    /** ID of the appliance (charger) where the start attempt failed */
    applianceId: string;
    data: {
        transactionId: string;
        /** ID of the vehicle that attempted to start charging */
        vehicleId?: string;
        /** ID of the charging card used in the failed start attempt */
        chargingCardId?: string;
        reason?: string;
    };
}

/**
 * Live values of the site's meter cascade (see {@link EnyoMeterCascade}) as
 * part of {@link EnyoDataBusAggregatedStateValuesV1}.
 *
 * Powers use the same sign convention as the aggregated grid power: positive
 * means energy flowing from the primary meter into the cascade (consumption),
 * negative means energy flowing back out of it (feed-in).
 *
 * The cascade meter sits **behind** the primary meter, so everything it
 * measures is already contained in `gridPowerW`. Never add the two; to get the
 * part of the grid power billed on the site's own tariff, subtract the
 * cascade's share instead.
 */
export interface EnyoAggregatedStateCascadeValues {
    /** Appliance ID of the cascade meter. Absent when the cascade is {@link estimated}. */
    meterApplianceId?: string;
    /**
     * Whether the cascade is in effect, i.e. appliances behind it are billed on
     * the cascade's tariff and grid fee (see `useCascade().isActive()`).
     */
    active: boolean;
    /** Whether the cascade values are calculated from its appliances rather than measured by a meter */
    estimated?: boolean;
    /** Operating status of the cascade */
    status?: EnyoCascadeStatusEnum;
    /** Total power through the cascade meter (in Watt). Positive: consumption, negative: feed-in */
    powerW?: number;
    /** Power through the cascade meter on phase L1 (in Watt). Positive: consumption, negative: feed-in */
    powerPhase1W?: number;
    /** Power through the cascade meter on phase L2 (in Watt). Positive: consumption, negative: feed-in */
    powerPhase2W?: number;
    /** Power through the cascade meter on phase L3 (in Watt). Positive: consumption, negative: feed-in */
    powerPhase3W?: number;
    /** Consumption share of {@link powerW} (in Watt, always >= 0) */
    consumptionW?: number;
    /** Feed-in share of {@link powerW} (in Watt, always >= 0) */
    feedInW?: number;
    /**
     * Time resolution of the cascade power values. Use `'dynamic'` when the
     * values are forwarded as events occur.
     */
    resolution?: EnyoDataBusMessageResolution;
    /** IDs of the appliances behind the cascade meter (see `useCascade().getApplianceIds()`) */
    applianceIds?: string[];
}

/**
 * Live split of the site's grid power between the household (Z1) and the
 * meter cascade (Z2) — the same values the cockpit shows. Published by the
 * core whenever the split is recomputed, and only while a cascade is
 * configured. Subscribing requires the `SubscribeDataBus` permission.
 *
 * **Split rule.** PV and battery cover Z2 first; Z2 only pays the cascade
 * tariff for what Z1 imports from the grid at the same moment:
 *
 * - `cascadeGridW = min(max(subMeterPowerW − local supply, 0), Z1 import)`
 * - `cascadeSelfConsumedW = subMeterPowerW − cascadeGridW`
 * - `householdGridW = Z1 import − cascadeGridW`
 *
 * Example: Z1 imports 2 kW, the battery supplies 1 kW, Z2 draws 2 kW →
 * `cascadeGridW` 1 kW, `cascadeSelfConsumedW` 1 kW, `householdGridW` 1 kW.
 *
 * Because of this rule, `cascadeGridW` × the cascade price is what Z2 is
 * costing right now, and `cascadeSelfConsumedW` costs nothing. All powers are
 * in Watt and never negative; `householdGridW + cascadeGridW` is the site's
 * grid import. Feed-in always leaves through Z1 and is not part of the split.
 */
export interface EnyoDataBusCascadeSplitUpdateV1 extends EnyoDataBusMessage {
    type: 'message';
    message: EnyoDataBusMessageEnum.CascadeSplitUpdateV1;
    data: {
        /** Operating status of the cascade; the powers are only reliable when {@link EnyoCascadeStatusEnum.Live} */
        status: EnyoCascadeStatusEnum;
        /** Whether the cascade values are calculated from its appliances rather than measured by a meter */
        estimated: boolean;
        /** Grid import billed on the primary meter's (Z1) tariff — the household share */
        householdGridW?: number;
        /** Grid import billed on the cascade's (Z2) tariff */
        cascadeGridW?: number;
        /** Consumption behind the cascade meter covered locally (PV / battery) instead of the grid */
        cascadeSelfConsumedW?: number;
        /**
         * Power through the cascade sub-meter — `cascadeGridW +
         * cascadeSelfConsumedW`. Calculated from the appliances behind the
         * cascade when {@link estimated}.
         */
        subMeterPowerW?: number;
        /** Appliance ID of the cascade meter; absent when {@link estimated} */
        meterApplianceId?: string;
    };
}

/**
 * How the core decided that a heatpump's compressor was running, carried by
 * {@link EnyoDataBusHeatpumpCompressorCycleV1}.
 */
export enum EnyoHeatpumpCompressorCycleSourceEnum {
    /**
     * From {@link EnyoDataBusHeatpumpValuesV1} `compressorRunning`, which the
     * appliance reports itself. The preferred source.
     */
    CompressorFlag = 'compressor-flag',
    /**
     * From the heatpump's electrical power crossing a threshold, for appliances
     * that do not report `compressorRunning`. A heating rod built into the pump
     * that runs on its own can look like a compressor run here.
     */
    PowerThreshold = 'power-threshold',
}

/**
 * One finished compressor cycle of a heatpump: from the compressor starting
 * to it stopping again. Published by the core once the cycle has ended, for
 * every heatpump that reports `compressorRunning` or its power in
 * {@link EnyoDataBusHeatpumpValuesV1}. Subscribing requires the
 * `SubscribeDataBus` permission.
 *
 * A cycle counts compressor starts, not changes of the operating mode: a
 * modulating pump can stay in `Heating` while its compressor starts several
 * times, and every one of those starts is its own cycle. A heating rod
 * running without the compressor is no cycle.
 *
 * When the heatpump stops reporting while the compressor runs, the cycle is
 * closed at the last value received and marked {@link data.truncated}, so a
 * data gap never reads as a short cycle followed by a new start.
 *
 * @example
 * ```typescript
 * const msg: EnyoDataBusHeatpumpCompressorCycleV1 = {
 *     id: 'c0ffee00-0000-4000-8000-000000000001',
 *     type: 'message',
 *     message: EnyoDataBusMessageEnum.HeatpumpCompressorCycleV1,
 *     source: EnyoSourceEnum.Device,
 *     applianceId: 'heatpump-1',
 *     timestampIso: '2026-11-18T07:42:10.000Z',
 *     data: {
 *         startedAtIso: '2026-11-18T06:10:00.000Z',
 *         endedAtIso: '2026-11-18T07:42:10.000Z',
 *         runSeconds: 5530,
 *         pauseBeforeSeconds: 2410,
 *         operationMode: EnyoHeatpumpApplianceModeEnum.Heating,
 *         source: EnyoHeatpumpCompressorCycleSourceEnum.CompressorFlag,
 *         electricalEnergyWh: 1180,
 *         heatingRodActive: false,
 *         truncated: false,
 *     },
 * };
 * ```
 */
export interface EnyoDataBusHeatpumpCompressorCycleV1 extends EnyoDataBusMessage {
    type: 'message';
    message: EnyoDataBusMessageEnum.HeatpumpCompressorCycleV1;
    /** ID of the heatpump appliance the cycle belongs to */
    applianceId: string;
    data: {
        /** When the compressor started, as ISO 8601 timestamp */
        startedAtIso: string;
        /** When the compressor stopped, as ISO 8601 timestamp */
        endedAtIso: string;
        /** Run time of the compressor in seconds — `endedAtIso − startedAtIso` */
        runSeconds: number;
        /**
         * Seconds the compressor rested between the end of the previous cycle
         * and this start. Absent when the previous cycle is not known (first
         * cycle after the heatpump was added, or after a data gap).
         */
        pauseBeforeSeconds?: number;
        /**
         * The operating mode the heatpump reported for most of the run — what
         * the cycle was for. Absent when the heatpump reported no mode.
         */
        operationMode?: EnyoHeatpumpApplianceModeEnum;
        /** How the compressor state was determined */
        source: EnyoHeatpumpCompressorCycleSourceEnum;
        /**
         * Electrical energy the heatpump drew during the run in Watt-hours,
         * integrated from its reported power. Absent when it reports no power.
         */
        electricalEnergyWh?: number;
        /** Whether the heatpump's integrated heating rod was on at any time during the run */
        heatingRodActive: boolean;
        /**
         * `true` when the end of the run was not observed because the heatpump
         * stopped reporting; {@link endedAtIso} is then the last value received
         * while the compressor still ran.
         */
        truncated: boolean;
    };
}

export interface EnyoDataBusAggregatedStateValuesV1 extends EnyoDataBusMessage {
    type: 'message';
    message: EnyoDataBusMessageEnum.AggregatedStateUpdateV1;
    clockId: string;
    data: {
        /**
         * ID of the primary meter appliance whose readings the aggregated grid
         * power values are derived from. Omitted when no primary meter is
         * configured.
         */
        primaryMeterApplianceId?: string;
        /** Total grid power from all appliances (in Watt). Negative: grid feed in, positive: grid consumption */
        gridPowerW?: number;
        /** Grid power on phase L1 (in Watt). Negative: grid feed in, positive: grid consumption */
        gridPowerPhase1W?: number;
        /** Grid power on phase L2 (in Watt). Negative: grid feed in, positive: grid consumption */
        gridPowerPhase2W?: number;
        /** Grid power on phase L3 (in Watt). Negative: grid feed in, positive: grid consumption */
        gridPowerPhase3W?: number;
        /**
         * Time resolution of the aggregated grid power values (e.g. the sampling
         * interval the `gridPowerW` / `gridPowerPhaseXW` values were measured at).
         * Use `'dynamic'` when the values are forwarded as events occur.
         */
        gridPowerResolution: EnyoDataBusMessageResolution;
        gridConsumptionW?: number;
        gridFeedInW?: number;
        /**
         * Home consumption in Watt, excluding the managed appliances. Appliances
         * marked {@link EnyoAppliance.excludedFromEnergyBalance} are already
         * accounted for, so their power is not counted twice.
         */
        homeConsumptionW?: number;
        /**
         * Home consumption in Watt, including the managed appliances. Appliances
         * marked {@link EnyoAppliance.excludedFromEnergyBalance} are already
         * accounted for, so their power is not counted twice.
         */
        homeConsumptionWithAppliancesW?: number;
        /** battery power from all appliances (in Watt). Positive = consumption, negative = charging */
        batteryPowerW?: number;
        /** Total PV production from all appliances (in Watt) */
        pvProductionPowerW?: number;
        heatpumpPowerW?: number;
        chargerPowerW?: number;
        autarkyPercentage?: number;
        /**
         * Live values of the site's meter cascade — the meter behind the
         * primary meter with its own tariff and grid fee. Omitted when no
         * cascade is configured. Its power is already contained in
         * {@link gridPowerW}; never add the two.
         */
        cascade?: EnyoAggregatedStateCascadeValues;
        /** Array of all appliances with their individual values and current state */
        appliances: Array<{
            /** ID of the appliance */
            applianceId: string;
            /** Type of the appliance */
            type: EnyoApplianceTypeEnum;
            /** Current connection state of the appliance */
            state: EnyoApplianceStateEnum;
            /** the current state values of the appliance */
            values: EnyoAggregatedStateApplianceValues;
        }>;
    };
}

export interface EnyoDataBusPauseChargingV1 extends EnyoDataBusMessage {
    type: 'message';
    message: EnyoDataBusMessageEnum.PauseChargingV1;
    data: {
        applianceId: string;
        /** Optional reason why this command was issued */
        reason?: EnyoDataBusCommandReason;
    };
}

export interface EnyoDataBusResumeChargingV1 extends EnyoDataBusMessage {
    type: 'message';
    message: EnyoDataBusMessageEnum.ResumeChargingV1;
    data: {
        applianceId: string;
        maxChargingPowerKw: number;
        /** Optional reason why this command was issued */
        reason?: EnyoDataBusCommandReason;
    };
}

/**
 * @deprecated Use {@link EnyoDataBusSetChargerAvailablePowerV2} instead, which
 * carries the available/max power envelope in Watts (`powerW`) rather than
 * kilowatts.
 */
export interface EnyoDataBusChangeChargingPowerV1 extends EnyoDataBusMessage {
    type: 'message';
    message: EnyoDataBusMessageEnum.ChangeChargingPowerV1;
    applianceId: string;
    data: {
        maxChargingPowerKw: number;
        /** Optional reason why this command was issued */
        reason?: EnyoDataBusCommandReason;
    };
}

/**
 * Shared payload for the V2 "available/max power" command family
 * ({@link EnyoDataBusSetChargerAvailablePowerV2},
 * {@link EnyoDataBusSetHeatingRodAvailablePowerV2}, and — extended with
 * additional context — {@link EnyoDataBusSetHeatpumpAvailablePowerV2}).
 *
 * The energy manager tells the appliance the active-power envelope it may draw;
 * the appliance is free to consume up to (but not more than) `powerW`.
 */
export interface EnyoAvailablePowerCommandData {
    /**
     * Available / maximum active power the appliance may draw, in Watts.
     * Must be non-negative. The appliance must not exceed this envelope.
     */
    powerW: number;
    /**
     * Optional breakdown of what the granted envelope is meant for and at which
     * power — the same "how much watt for what" vocabulary an appliance uses to
     * announce its flexibility
     * ({@link EnyoDataBusApplianceFlexibilityAnnouncementV1}), so a grant can be
     * read against the announcement it answers.
     *
     * Advisory, and never a second limit: `powerW` alone bounds what the
     * appliance may draw. The shares SHOULD NOT exceed `powerW` in sum, may be
     * partial, and a given target SHOULD appear at most once. An appliance that
     * does not understand a target should fall back to spending the envelope as
     * it sees fit rather than refusing it.
     */
    targets?: EnyoFlexibilityTargetPower[];
    /** Optional reason why this command was issued */
    reason?: EnyoDataBusCommandReason;
}

/**
 * V2 command announcing the available / maximum active-power envelope (in
 * Watts) a charger may draw. Supersedes the deprecated
 * {@link EnyoDataBusChangeChargingPowerV1}, which carried the limit in
 * kilowatts.
 *
 * The receiving integration should answer with an
 * {@link EnyoDataBusCommandAcknowledgeV1} message referencing this message's
 * `id` to indicate whether the envelope was accepted, rejected, or is not
 * supported.
 */
export interface EnyoDataBusSetChargerAvailablePowerV2 extends EnyoDataBusMessage {
    type: 'message';
    message: EnyoDataBusMessageEnum.SetChargerAvailablePowerV2;
    /** ID of the charger appliance this power envelope applies to */
    applianceId: string;
    data: EnyoAvailablePowerCommandData;
}

/**
 * Command message to change the charge mode of an active or upcoming
 * charging session on a specific charger. Allows switching between e.g.
 * immediate, cost-optimized, or price-limit charging without stopping
 * and restarting the session.
 *
 * The receiving integration should answer with an
 * {@link EnyoDataBusCommandAcknowledgeV1} message that references this
 * message's `id` to indicate whether the mode change was accepted,
 * rejected, or is not supported.
 */
export interface EnyoDataBusChangeChargeModeV1 extends EnyoDataBusMessage {
    type: 'message';
    message: EnyoDataBusMessageEnum.ChangeChargeModeV1;
    /** ID of the charger appliance whose charge mode should be changed */
    applianceId: string;
    data: {
        /** The new charge mode to apply to the session */
        chargeMode: EnyoChargeModeEnum;
        /**
         * Optional ISO timestamp for target completion time. Relevant for
         * modes such as {@link EnyoChargeModeEnum.CostOptimized} or
         * {@link EnyoChargeModeEnum.PriceLimit} that need a deadline to
         * plan against.
         */
        completeChargeAtIso?: string;
        /**
         * New ceiling for grid energy in **cents per kWh**, with the same
         * meaning and the same unit as
         * {@link EnyoDataBusStartChargeV1.data.priceLimitCtPerKwh} — `25` is
         * 25 ct/kWh and negative values are legal. Only read while
         * {@link priceLimitMode} is {@link EnyoPriceLimitModeEnum.CtPerKwh}.
         *
         * Only the ceiling can change mid-session. There are deliberately no
         * `startSocPercent` / `targetSocPercent` counterparts here: the state
         * of charge at plug-in is fixed for the duration of a session, and a
         * mode change must never move it.
         */
        priceLimitCtPerKwh?: number;
        /**
         * Which ceiling field to read from now on, or omitted for **no
         * ceiling**.
         *
         * Omitting it here means the session continues without a ceiling — it
         * does not mean "keep the previous one". A mode change carries the
         * complete new ceiling or none at all, so the two are never ambiguous.
         */
        priceLimitMode?: EnyoPriceLimitModeEnum;
        /**
         * New relative ceiling — the cheapest share of the day to import in,
         * in percent, integer 1 to 100. Same meaning as
         * {@link EnyoDataBusStartChargeV1.data.priceLimitSharePercent}, and
         * only read while {@link priceLimitMode} is
         * {@link EnyoPriceLimitModeEnum.CheapestShare}.
         */
        priceLimitSharePercent?: number;
        /** Optional reason why this command was issued */
        reason?: EnyoDataBusCommandReason;
    };
}

export interface EnyoDataBusSetChargingScheduleV1 extends EnyoDataBusMessage {
    type: 'message';
    message: EnyoDataBusMessageEnum.SetChargingScheduleV1;
    applianceId: string;
    data: {
        /** If set, we set the charging profile bind to a transaction with TxProfile */
        transactionId?: string;
        relativeSchedule: EnyoOcppRelativeSchedule[];
        /** Optional reason why this command was issued */
        reason?: EnyoDataBusCommandReason;
        /**
         * What {@link relativeSchedule} describes:
         * - `'setpoint'` — entry 0 is the current limit (the behaviour so far);
         * - `'plan'` — the whole plan of the session, every planned block. Sent
         *   only to chargers declaring
         *   {@link EnyoChargerApplianceAvailableFeaturesEnum.FullChargingSchedule}.
         *
         * Omitted means `'setpoint'`.
         *
         * @default 'setpoint'
         */
        scheduleKind?: EnyoChargingScheduleKind;
        /**
         * Absolute anchor of {@link EnyoOcppRelativeSchedule.seconds}, as an
         * ISO timestamp: a whole-day plan must not shift by the delivery delay.
         * Omitted means the seconds count from the moment the command arrives.
         */
        startScheduleIso?: string;
        /**
         * End of the plan, as an ISO timestamp. After it nothing is planned —
         * the last entry does not hold forever. Omitted means the last entry
         * holds until the next command.
         */
        validUntilIso?: string;
        /**
         * Identifies the plan: the same id as before is a repeat (nothing to
         * write), a new id is a replan. Mainly used with
         * `scheduleKind: 'plan'`.
         */
        planId?: string;
        /**
         * Charge mode the plan was built for, as on
         * {@link ChargerForecast.chargeMode}. Omit when the sender does not
         * declare one; consumers should not infer a default.
         */
        chargeMode?: EnyoChargeModeEnum;
    };
}

/**
 * What a {@link EnyoDataBusSetChargingScheduleV1} schedule describes, see
 * {@link EnyoDataBusSetChargingScheduleV1.data.scheduleKind}:
 * - `'setpoint'` — entry 0 is the current limit;
 * - `'plan'` — the whole plan of the charging session.
 */
export type EnyoChargingScheduleKind = 'setpoint' | 'plan';

/**
 * Command message to start a charging session on a specific charger.
 * This message triggers the charge point to begin charging.
 */
export interface EnyoDataBusStartChargeV1 extends EnyoDataBusMessage {
    type: 'message';
    message: EnyoDataBusMessageEnum.StartChargeV1;
    applianceId: string;
    data: {
        /** OCPP idTag for authorization */
        idTag: string;
        /** Unique request identifier for tracking this start request */
        requestId: string;
        /** ID of the vehicle to charge (optional) */
        vehicleId?: string;
        /** ID of the charging card used (optional) */
        chargingCardId?: string;
        /** Mode for the charging session (optional) */
        chargeMode: EnyoChargeModeEnum;
        /** ISO timestamp for target completion time (optional) */
        completeChargeAtIso?: string;
        /**
         * State of charge the vehicle had when it was plugged in, in percent
         * (0-100).
         *
         * The host's estimate as the user corrected it. Fixed for the whole
         * session, because it describes a moment and not a preference — see
         * {@link EnyoDataBusChangeChargeModeV1}, which deliberately cannot
         * move it.
         *
         * Together with {@link targetSocPercent} and the vehicle's battery
         * size this is what tells a planner how much energy the session owes;
         * {@link completeChargeAtIso} only says by when.
         */
        startSocPercent?: number;
        /**
         * State of charge the session must reach, in percent (0-100).
         *
         * The vehicle's standing charge limit unless the user overrode it for
         * this one session. Omitted means the app should charge to whatever
         * limit it would otherwise apply.
         */
        targetSocPercent?: number;
        /**
         * Ceiling for grid energy in **cents per kWh** — `25` means
         * 25 ct/kWh, matching the figure the user types and every other
         * ct-native field in the settings vocabulary.
         *
         * Note this differs from the SDK's machine-readable price fields such
         * as {@link EnyoDiagnosticsActionReason.electricityPricePerKwh}, which
         * are in EUR/kWh. Divide by 100 when comparing the two — a unit mix-up
         * here is off by 100x and entirely plausible-looking on both sides.
         *
         * Negative values are legal: wholesale prices go negative, and "only
         * import when I am paid to" is a real preference.
         *
         * Only read while {@link priceLimitMode} is
         * {@link EnyoPriceLimitModeEnum.CtPerKwh}. Under
         * {@link EnyoChargeModeEnum.PriceLimit} it must be ignored — that mode
         * imports nothing at all.
         */
        priceLimitCtPerKwh?: number;
        /**
         * Which of the two ceiling fields to read, or omitted for **no
         * ceiling** — a deliberate and common answer rather than a missing
         * value.
         *
         * Only meaningful under {@link EnyoChargeModeEnum.CostOptimized}.
         */
        priceLimitMode?: EnyoPriceLimitModeEnum;
        /**
         * Relative ceiling: import only during the cheapest share of the day,
         * in percent — `25` is the cheapest quarter. Integer, 1 to 100.
         *
         * Only read while {@link priceLimitMode} is
         * {@link EnyoPriceLimitModeEnum.CheapestShare}. Rank the price
         * intervals known for the day and treat the cheapest `n` percent of
         * them as importable; the resulting threshold moves as later prices
         * publish, so re-evaluate rather than resolving it once at session
         * start.
         */
        priceLimitSharePercent?: number;
        /**
         * Charging power the user asked for, in **Watts**.
         *
         * Only meaningful under {@link EnyoChargeModeEnum.Immediate}, where how
         * fast to charge is the customer's call rather than the energy
         * manager's; the optimised modes derive their own power from the plan.
         *
         * Watts, matching {@link EnyoAvailablePowerCommandData.powerW} — the
         * SDK's other charging ceilings disagree on units
         * ({@link EnyoChargeScheduleEntry.limitAmpere} is Amperes, the
         * superseded {@link EnyoDataBusChangeChargingPowerV1} is kW), so do not
         * assume.
         *
         * **The opening figure, not a standing one.** The energy manager's
         * envelope ({@link EnyoDataBusSetChargerAvailablePowerV2}) still bounds
         * the session and overrides this as soon as it arrives; this is what
         * the user asked for within it. Omitted means "as fast as the car and
         * the wallbox jointly allow".
         */
        maxChargingPowerW?: number;
        /** Optional reason why this command was issued */
        reason?: EnyoDataBusCommandReason;
    };
}

/**
 * Command message to stop an active charging session.
 * When `transactionId` is provided the charge point ends that specific
 * transaction; when omitted the integration should end the currently
 * active session on the addressed appliance.
 */
export interface EnyoDataBusStopChargeV1 extends EnyoDataBusMessage {
    type: 'message';
    message: EnyoDataBusMessageEnum.StopChargeV1;
    applianceId: string;
    data: {
        /**
         * OCPP transaction identifier of the session to stop. Optional —
         * if omitted, the integration stops the currently active session
         * for {@link applianceId}.
         */
        transactionId?: string;
        /** Optional reason why this command was issued */
        reason?: EnyoDataBusCommandReason;
    };
}

/**
 * Energy tariff update message for communicating electricity pricing information.
 * Can be sent for specific appliances or system-wide tariff updates.
 */
export interface EnyoDataBusEnergyTariffUpdateV1 extends EnyoDataBusMessage {
    type: 'message';
    message: EnyoDataBusMessageEnum.EnergyTariffUpdateV1;
    /** Optional ID of the appliance this tariff applies to. If omitted, applies system-wide */
    applianceId?: string;
    data: {
        /** Complete energy tariff information including pricing structure and validity */
        energyPrices: EnyoEnergyPrices;
    };
}

/**
 * Summary message emitted when a charging session has been completed.
 * This message provides a comprehensive overview of the entire charging session,
 * including timing, energy delivered, and optional identification information.
 */
export interface EnyoDataBusChargeFinishedV1 extends EnyoDataBusMessage {
    type: 'message';
    message: EnyoDataBusMessageEnum.ChargeFinishedV1;
    /** ID of the appliance (charger) that handled the session */
    applianceId: string;
    data: {
        /** Unique identifier for this charge session */
        chargeId: string;
        /** OCPP transaction identifier for the charging session */
        transactionId: string;
        numberOfPhases?: number;
        /** ID of the vehicle that was charged (optional) */
        vehicleId?: string;
        /** ID of the charging card used for this session (optional) */
        chargingCardId?: string;
        /** ISO 8601 timestamp when the charging session started */
        startedAtIso: string;
        /** ISO 8601 timestamp when the charging session ended */
        endedAtIso: string;
        /** Total energy delivered during the session in Watt hours */
        energyDeliveredWh: number;
    };
}

/**
 * Message emitted when a charger's status changes.
 * This message reports the current OCPP status of the charger.
 */
export interface EnyoDataBusChargerStatusChangedV1 extends EnyoDataBusMessage {
    type: 'message';
    message: EnyoDataBusMessageEnum.ChargerStatusChangedV1;
    /** ID of the appliance (charger) reporting the status change */
    applianceId: string;
    data: {
        /** Current OCPP status of the charger */
        status: EnyoChargerApplianceStatusEnum;
        /** Connector ID on the charge point (optional, for multi-connector chargers) */
        connectorId?: number;
        /**
         * Detailed cause of the suspension. Only meaningful when
         * {@link status} is {@link EnyoChargerApplianceStatusEnum.Suspended};
         * distinguishes an EVSE-side suspension (OCPP `SuspendedEVSE`) from an
         * EV-side suspension (OCPP `SuspendedEV`). Omit when the charger is not
         * suspended or the cause is unknown.
         */
        suspendedReason?: EnyoChargerApplianceSuspendedReasonEnum;
    };
}

/**
 * What became of the last power/current limit the energy manager asked this
 * charging app for.
 *
 * A request is not the same as a limit in force: chargers round to their
 * ampere step, refuse values below their minimum current, and cap at their
 * nameplate. Reporting the verdict closes the loop — without it the energy
 * manager cannot tell a limit it set from a limit the charger quietly changed.
 */
export enum EnyoChargingLimitRequestResultEnum {
    /** Applied as requested. */
    Accepted = 'accepted',
    /** Applied, but at a different value than requested (rounded, floored, capped). */
    Clamped = 'clamped',
    /** Not applied at all; the previous limit stayed in force. */
    Rejected = 'rejected',
}

/**
 * The verdict on the last limit request, as a fact about what happened.
 *
 * Carries what was asked for and what the app did with it. The value actually
 * in force afterwards is not repeated here — it is
 * {@link EnyoDataBusEnergyManagementChargingStateV1.data.appliedCurrentLimitA}
 * in the same message.
 */
export interface EnyoChargingLimitRequestOutcome {
    /**
     * `id` of the {@link EnyoDataBusSetChargerAvailablePowerV2} (or other limit
     * command) this verdict belongs to, when the app tracked it. Lets the energy
     * manager match the verdict to its own request instead of guessing by time.
     */
    requestMessageId?: string;
    /** What the app did with the request. */
    result: EnyoChargingLimitRequestResultEnum;
    /** The active power that was requested, in Watts, as received. */
    requestedPowerW?: number;
    /** The current per phase that was requested, in Amperes, when the request was expressed that way. */
    requestedCurrentA?: number;
    /** ISO 8601 timestamp at which the app handled the request. */
    handledAtIso: string;
    /**
     * Short machine-readable cause when the request was clamped or rejected,
     * e.g. `below-minimum-current`, `above-nameplate`, `charger-offline`,
     * `ampere-step-rounding`. Never shown to end users verbatim.
     */
    reason?: string;
}

/**
 * Whether this charger can change its phase count right now, and if not, until
 * when.
 *
 * Two different facts: {@link supported} is about the hardware and the wiring
 * and does not change during operation; {@link available} is about this moment —
 * a contactor switch interrupts the session, so apps bar the next switch for a
 * cool-down after the last one, and refuse it outright while the charger is in
 * certain states.
 */
export interface EnyoChargingPhaseSwitchingState {
    /** Whether the charger can switch between one- and three-phase charging at all. */
    supported: boolean;
    /** Whether a phase switch can be performed right now. */
    available: boolean;
    /**
     * ISO 8601 timestamp from which switching becomes available again. Set when
     * {@link available} is `false` **and** the app knows the deadline — a
     * cool-down expiry, typically. Omitted when the block has no known end (the
     * charger is offline, switching is unsupported).
     */
    availableFromIso?: string;
    /** Whether a phase switch is in progress at this moment. */
    inProgress: boolean;
    /**
     * The phase count a switch in progress is heading for. Only present while
     * {@link inProgress} is `true`.
     */
    targetPhases?: EnyoChargerAppliancePhase;
    /** ISO 8601 timestamp of the last completed phase switch, when the app knows it. */
    lastSwitchedAtIso?: string;
    /**
     * Short machine-readable cause when {@link available} is `false`, e.g.
     * `cool-down`, `vehicle-charging`, `charger-error`, `user-pinned-phases`.
     * Never shown to end users verbatim.
     */
    unavailableReason?: string;
}

/**
 * The charging energy app's own state, reported to the energy manager.
 *
 * One **continuously updated state**, not an event: the app republishes the
 * complete picture whenever something in it changes (a phase switch starts or
 * finishes, a cool-down expires, a limit is applied) and periodically as a
 * heartbeat, so a manager that just started up or missed a message converges on
 * the current truth from the next one. Every message carries the full payload —
 * a field is omitted to mean "unknown", never "unchanged".
 *
 * The payload is **facts about the charger, never advice about what to do with
 * it**. It reports the phase count in force, whether a phase switch is possible
 * right now and until when it is not, the limit actually applied and the power
 * that limit implies, the verdict on the last request, and when all of this was
 * observed. It deliberately carries no recommended minimum power, no suggested
 * setpoint and nothing derived from the energy manager's own plan: the manager
 * owns the planning, and a second opinion travelling with the measurements only
 * competes with it. Static nameplate data (supported phase configurations,
 * ampere step, nameplate power) stays where it already lives, in
 * {@link EnyoChargerApplianceMetadata}.
 *
 * Publish it with `resolution: 'dynamic'`.
 */
export interface EnyoDataBusEnergyManagementChargingStateV1 extends EnyoDataBusMessage {
    type: 'message';
    message: EnyoDataBusMessageEnum.EnergyManagementChargingStateV1;
    /** ID of the charger appliance this state describes */
    applianceId: string;
    data: {
        /**
         * ISO 8601 timestamp at which this state was observed on the charger.
         * Distinct from {@link EnyoDataBusMessage.timestampIso}, which is when
         * the message was sent: a value polled from a charger every 30 s is
         * already that old when it is published, and the energy manager must be
         * able to tell a fresh reading from a stale one.
         */
        measuredAtIso: string;
        /**
         * The phase configuration in force right now — `1` or `3` while the
         * charger is drawing, `0` when it is not drawing at all.
         */
        activePhases: number;
        /**
         * How many phases actually carry current in the sample this message
         * describes (taken at {@link measuredAtIso}) — `1`, `2` or `3`.
         *
         * A phase counts when it carries more than 0.5 A. The sample counts
         * only when its strongest phase carries at least 5 A; below that the
         * draw is the car's electronics or a ramp, and the field is omitted.
         * Also omitted when the charger does not measure per-phase current.
         *
         * Measured, not rounded to a configuration the charger offers: a car
         * that charges on two phases at a three-phase box is `2`, while
         * {@link activePhases} stays the box's configuration in force (`3`).
         * A unitless count.
         */
        drawingPhases?: number;
        /** Whether a phase switch is possible right now, and if not, until when. */
        phaseSwitching: EnyoChargingPhaseSwitchingState;
        /**
         * The current limit per phase actually in force on the charger, in
         * Amperes — the value the charger is running with, not the one that was
         * asked for. Omitted when the app cannot read it back.
         */
        appliedCurrentLimitA?: number;
        /**
         * The active power {@link appliedCurrentLimitA} implies at the phase
         * count in force, in Watts. Reported alongside the current because the
         * conversion depends on {@link activePhases} and the mains voltage the
         * app measured — facts the energy manager would otherwise have to
         * assume.
         */
        appliedPowerW?: number;
        /**
         * What became of the last limit request the app received. Omitted when
         * it has not handled one in this session.
         */
        lastLimitRequest?: EnyoChargingLimitRequestOutcome;
        /** Connector ID on the charge point (optional, for multi-connector chargers) */
        connectorId?: number;
    };
}

/**
 * Request message to get a preview of the optimized charging schedule.
 * Sent when user wants to see the charging plan before starting.
 *
 * **How much energy to plan for** can be said three ways, and the energy
 * manager resolves them in this order:
 *
 * 1. {@link data.targetEnergyWh} — an explicit figure, used as given.
 * 2. {@link data.startSocPercent} and {@link data.targetSocPercent} together
 *    with the vehicle's `batterySizeKwh`, which is what the charging screen
 *    draws its progress bar from.
 * 3. {@link data.vehicleId} alone — the host falls back to the vehicle's own
 *    state of charge and standing charge limit.
 *
 * When none of them yields a figure the response carries
 * {@link PreviewChargingScheduleUnavailableReasonEnum.NoTargetEnergy}.
 *
 * **The price ceiling should match the one the session will actually run
 * under**, otherwise the preview shows a plan the real session will not follow.
 * It is spelled exactly as on {@link EnyoDataBusStartChargeV1}: a
 * {@link data.priceLimitMode} naming which of the two ceiling values is read,
 * or no mode at all for no ceiling.
 */
export interface EnyoDataBusRequestPreviewChargingScheduleV1 extends EnyoDataBusMessage {
    type: 'message';
    message: EnyoDataBusMessageEnum.RequestPreviewChargingScheduleV1;
    data: {
        /** ID of the appliance (charger) to get preview for */
        applianceId: string;
        /** Unique request identifier for correlating the response */
        requestId: string;
        /** Target energy to be delivered in Wh (optional) */
        targetEnergyWh?: number;
        /** Alternative vehicle id instead of targetEnergyWh*/
        vehicleId?: string;
        /**
         * State of charge to plan from, in percent (0-100) — the host's
         * estimate as the user corrected it on the charging screen.
         *
         * Only useful together with {@link targetSocPercent} and a
         * {@link vehicleId} whose `batterySizeKwh` is known: percent is not
         * energy until there is a battery size to multiply it by. A preview
         * asked with a start but no target cannot size the session and falls
         * back to the next resolution step.
         */
        startSocPercent?: number;
        /**
         * State of charge the previewed session should reach, in percent
         * (0-100). Defaults to the vehicle's standing charge limit when
         * omitted.
         */
        targetSocPercent?: number;
        /**
         * Which price ceiling to plan against, or omitted for **no ceiling**.
         * Same vocabulary as
         * {@link EnyoDataBusStartChargeV1.data.priceLimitMode}.
         *
         * Only affects the {@link EnyoChargeModeEnum.CostOptimized} result — it
         * is the only mode that imports, so it is the only one a ceiling can
         * change. The other modes' entries in
         * {@link PreviewChargingScheduleModeResult} are unaffected, which is
         * what makes the side-by-side comparison meaningful.
         */
        priceLimitMode?: EnyoPriceLimitModeEnum;
        /**
         * Absolute ceiling in **cents per kWh** to plan against. Only read
         * while {@link priceLimitMode} is
         * {@link EnyoPriceLimitModeEnum.CtPerKwh}.
         */
        priceLimitCtPerKwh?: number;
        /**
         * Relative ceiling — plan to import only during the cheapest share of
         * the day, in percent, integer 1 to 100. Only read while
         * {@link priceLimitMode} is
         * {@link EnyoPriceLimitModeEnum.CheapestShare}.
         *
         * A preview under a relative ceiling is a snapshot: the share is taken
         * over the prices known when the request is answered, so the plan
         * changes once the next day's prices publish. Do not cache it past the
         * price horizon.
         */
        priceLimitSharePercent?: number;
        /** Target completion time as ISO timestamp (optional) */
        completeByIso?: string;
        /** Charger max power setting in Watts for cost comparison (optional) */
        chargerMaxPowerW?: number;
        /** Whether to include cost comparison in response */
        includeCostComparison?: boolean;
    };
}

/**
 * Response message containing the preview charging schedule or indicating unavailability.
 * Sent by energy manager if available, or by device core if not.
 */
export interface EnyoDataBusPreviewChargingScheduleResponseV1 extends EnyoDataBusMessage {
    type: 'message';
    message: EnyoDataBusMessageEnum.PreviewChargingScheduleResponseV1;
    applianceId: string;
    data: {
        /** The request ID this response corresponds to */
        requestId: string;
        /** Whether a preview charging schedule is available */
        available: boolean;
        /** Preview charging schedule and cost comparison per charging mode. Each entry's costComparison compares against immediate charging. Only present if available=true. */
        chargingModeResults?: PreviewChargingScheduleModeResult[];
        /** Reason why preview is not available (only present if available=false) */
        unavailableReason?: PreviewChargingScheduleUnavailableReasonEnum;
    };
}

/**
 * The energy manager's picture of the current slot: every participant it serves,
 * in served order, with its own goal progress and the reason it is in the state
 * it is.
 *
 * Published by an energy manager through
 * `useEnergyManager().publishEnergyDistribution()` rather than by sending this
 * message by hand — the publisher validates the payload first. Consumers should
 * likewise prefer `getEnergyDistribution()` / `listenForEnergyDistribution()`;
 * this interface is the wire format they rest on.
 *
 * Site-wide, so it carries no `applianceId`: the appliance rows are inside
 * {@link EnyoEnergyDistributionSnapshot.participants}, alongside the household
 * and feed-in rows that belong to no appliance at all.
 */
export interface EnyoDataBusEnergyDistributionSnapshotV1 extends EnyoDataBusMessage {
    type: 'message';
    message: EnyoDataBusMessageEnum.EnergyDistributionSnapshotV1;
    data: EnyoEnergyDistributionSnapshot;
}

/**
 * Result for a single charging mode in a preview charging schedule response.
 * Contains the schedule and optional cost comparison for one specific charging mode.
 */
export interface PreviewChargingScheduleModeResult {
    /** The charging mode this result represents */
    chargeMode: EnyoChargeModeEnum;
    /** The preview charging schedule for this mode */
    schedule: PreviewChargingSchedule;
    /** Cost comparison of this mode vs immediate charging (only present if cost data is available) */
    costComparison?: PreviewChargingScheduleCostComparison;
}

/**
 * Available resolution options for forecast data points.
 */
export type EnyoForecastResolution = '10s' | '1m' | '5m' | '15m' | '1h';

/**
 * A single data point in a PV forecast, containing power and energy values.
 */
export interface EnyoPvForecastDataPoint {
    /** ISO 8601 timestamp for this forecast data point */
    timestampIso: string;
    /** Forecasted PV power in Watts */
    powerW: number;
    /** Forecasted PV energy in Watt hours for this interval */
    powerWh: number;
}

/**
 * A single data point in a battery forecast, containing capacity and state of charge values.
 */
export interface EnyoBatteryForecastDataPoint {
    /** ISO 8601 timestamp for this forecast data point */
    timestampIso: string;
    /** Forecasted battery capacity in Watt hours */
    capacityWh: number;
    /** Forecasted battery state of charge in percent (0-100) */
    socPercent: number;
}

/**
 * A single data point in a home consumption forecast, containing power and energy values.
 */
export interface EnyoHomeConsumptionForecastDataPoint {
    /** ISO 8601 timestamp for this forecast data point */
    timestampIso: string;
    /** Forecasted home consumption power in Watts */
    powerW: number;
    /** Forecasted home consumption energy in Watt hours for this interval */
    powerWh: number;
}

/**
 * A single data point in an EV charging forecast, containing power and energy values.
 */
export interface EnyoEvChargingForecastDataPoint {
    /** ISO 8601 timestamp for this forecast data point */
    timestampIso: string;
    /** Forecasted EV charging power in Watts */
    powerW: number;
    /** Forecasted EV charging energy in Watt hours for this interval */
    powerWh: number;
}

/**
 * A single data point in a heatpump consumption forecast, containing power and energy values.
 */
export interface EnyoHeatpumpConsumptionForecastDataPoint {
    /** ISO 8601 timestamp for this forecast data point */
    timestampIso: string;
    /** Forecasted heatpump consumption power in Watts */
    powerW: number;
    /** Forecasted heatpump consumption energy in Watt hours for this interval */
    powerWh: number;
}

/**
 * A single data point in a heatpump DHW temperature forecast.
 */
export interface EnyoHeatpumpDhwTemperatureForecastDataPoint {
    /** ISO 8601 timestamp for this forecast data point */
    timestampIso: string;
    /** Forecasted domestic hot water temperature in Celsius */
    temperatureC: number;
}

/**
 * A single data point in an air conditioning consumption forecast, containing
 * power and energy values.
 */
export interface EnyoAirConditioningConsumptionForecastDataPoint {
    /** ISO 8601 timestamp for this forecast data point */
    timestampIso: string;
    /** Forecasted air conditioning consumption power in Watts */
    powerW: number;
    /** Forecasted air conditioning consumption energy in Watt hours for this interval */
    powerWh: number;
}

/**
 * A single data point in an air conditioning room temperature forecast.
 */
export interface EnyoAirConditioningRoomTemperatureForecastDataPoint {
    /** ISO 8601 timestamp for this forecast data point */
    timestampIso: string;
    /** Forecasted room temperature in Celsius */
    temperatureC: number;
}

/**
 * Message for delivering PV production forecast data.
 * Contains forecasted power and energy values at the specified resolution.
 * Can be sent for a specific PV appliance or as a total across all PV systems.
 */
export interface EnyoDataBusPvForecastV1 extends EnyoDataBusMessage {
    type: 'message';
    message: EnyoDataBusMessageEnum.PvForecastV1;
    /** Optional ID of the specific PV appliance. Omit for total forecast. */
    applianceId?: string;
    data: {
        /** Resolution of the forecast data points */
        resolution: EnyoForecastResolution;
        /** Array of forecast data points */
        entries: EnyoPvForecastDataPoint[];
    };
}

/**
 * Message for delivering battery forecast data.
 * Contains forecasted capacity and state of charge values at the specified resolution.
 * Can be sent for a specific battery appliance or as a total across all batteries.
 */
export interface EnyoDataBusBatteryForecastV1 extends EnyoDataBusMessage {
    type: 'message';
    message: EnyoDataBusMessageEnum.BatteryForecastV1;
    /** Optional ID of the specific battery appliance. Omit for total forecast. */
    applianceId?: string;
    data: {
        /** Resolution of the forecast data points */
        resolution: EnyoForecastResolution;
        /** Array of forecast data points */
        entries: EnyoBatteryForecastDataPoint[];
    };
}

/**
 * Message for delivering home consumption forecast data.
 * Contains forecasted power and energy values at the specified resolution.
 * Always represents the total home consumption (no per-appliance breakdown).
 */
export interface EnyoDataBusHomeConsumptionForecastV1 extends EnyoDataBusMessage {
    type: 'message';
    message: EnyoDataBusMessageEnum.HomeConsumptionForecastV1;
    data: {
        /** Resolution of the forecast data points */
        resolution: EnyoForecastResolution;
        /** Array of forecast data points */
        entries: EnyoHomeConsumptionForecastDataPoint[];
    };
}

/**
 * Message for delivering EV charging forecast data.
 * Contains forecasted power and energy values at the specified resolution.
 * Can be sent for a specific charger appliance or as a total across all chargers.
 */
export interface EnyoDataBusEvChargingForecastV1 extends EnyoDataBusMessage {
    type: 'message';
    message: EnyoDataBusMessageEnum.EvChargingForecastV1;
    /** Optional ID of the specific charger appliance. Omit for total forecast. */
    applianceId?: string;
    data: {
        /** Resolution of the forecast data points */
        resolution: EnyoForecastResolution;
        /** Array of forecast data points */
        entries: EnyoEvChargingForecastDataPoint[];
    };
}

/**
 * Message for delivering heatpump consumption forecast data.
 * Contains forecasted power and energy values at the specified resolution.
 * Always sent for a specific heatpump appliance.
 */
export interface EnyoDataBusHeatpumpConsumptionForecastV1 extends EnyoDataBusMessage {
    type: 'message';
    message: EnyoDataBusMessageEnum.HeatpumpConsumptionForecastV1;
    /** ID of the heatpump appliance this forecast applies to */
    applianceId: string;
    data: {
        /** Resolution of the forecast data points */
        resolution: EnyoForecastResolution;
        /** Array of forecast data points */
        entries: EnyoHeatpumpConsumptionForecastDataPoint[];
    };
}

/**
 * Message for delivering heatpump domestic hot water temperature forecast data.
 * Contains forecasted temperature values at the specified resolution.
 * Always sent for a specific heatpump appliance.
 */
export interface EnyoDataBusHeatpumpDhwTemperatureForecastV1 extends EnyoDataBusMessage {
    type: 'message';
    message: EnyoDataBusMessageEnum.HeatpumpDhwTemperatureForecastV1;
    /** ID of the heatpump appliance this forecast applies to */
    applianceId: string;
    data: {
        /** Resolution of the forecast data points */
        resolution: EnyoForecastResolution;
        /** Array of forecast data points */
        entries: EnyoHeatpumpDhwTemperatureForecastDataPoint[];
    };
}

/**
 * Message for delivering air conditioning electrical consumption forecast data.
 * Contains forecasted power and energy values at the specified resolution.
 * Always sent for a specific air conditioning appliance.
 */
export interface EnyoDataBusAirConditioningConsumptionForecastV1 extends EnyoDataBusMessage {
    type: 'message';
    message: EnyoDataBusMessageEnum.AirConditioningConsumptionForecastV1;
    /** ID of the air conditioning appliance this forecast applies to */
    applianceId: string;
    data: {
        /** Resolution of the forecast data points */
        resolution: EnyoForecastResolution;
        /** Array of forecast data points */
        entries: EnyoAirConditioningConsumptionForecastDataPoint[];
    };
}

/**
 * Message for delivering air conditioning room temperature forecast data.
 * Contains forecasted temperature values at the specified resolution, either
 * for a single room or averaged across all rooms served by the appliance.
 * Always sent for a specific air conditioning appliance.
 */
export interface EnyoDataBusAirConditioningRoomTemperatureForecastV1 extends EnyoDataBusMessage {
    type: 'message';
    message: EnyoDataBusMessageEnum.AirConditioningRoomTemperatureForecastV1;
    /** ID of the air conditioning appliance this forecast applies to */
    applianceId: string;
    data: {
        /** Resolution of the forecast data points */
        resolution: EnyoForecastResolution;
        /**
         * Zero-based index of the room this forecast applies to. Omitted when
         * the forecast averages across all rooms of the appliance.
         */
        roomIndex?: number;
        /** Array of forecast data points */
        entries: EnyoAirConditioningRoomTemperatureForecastDataPoint[];
    };
}

/**
 * Message carrying the live state of a user-configured automation's trigger.
 * Published by the `EnergyManager` app that owns the trigger whenever the
 * condition changes (e.g. PV surplus crosses the configured threshold).
 * Consumers subscribe via {@link EnyoDataBusMessageEnum.AutomationTriggerV1}.
 */
export interface EnyoDataBusAutomationTriggerV1 extends EnyoDataBusMessage {
    type: 'message';
    message: EnyoDataBusMessageEnum.AutomationTriggerV1;
    /** Id of the automation this trigger state applies to. */
    automationId: string;
    data: {
        /** Whether the trigger condition is currently met. */
        active: boolean;
        /** Trigger-type-specific metadata (e.g. surplusW / thresholdW for PV surplus). */
        trigger: EnyoAutomationTriggerData;
    };
}

/**
 * Command message to start charging a storage/battery from the grid.
 * Instructs the battery system to begin drawing power from the grid up to the specified limit.
 *
 * @deprecated Use {@link EnyoDataBusSetStorageScheduleV1} instead. The
 * schedule message expresses "charge from the grid at N watts now" as
 * a single relative-schedule entry with `direction: 'charge'` and
 * `powerW: N` at `seconds: 0`. Maintained for backward compatibility;
 * new senders and receivers should switch to the schedule message.
 */
export interface EnyoDataBusStartStorageGridChargeV1 extends EnyoDataBusMessage {
    type: 'message';
    message: EnyoDataBusMessageEnum.StartStorageGridChargeV1;
    /** ID of the battery/storage appliance to charge */
    applianceId: string;
    data: {
        /** Maximum power in watts for grid-to-storage charging */
        powerLimitW: number;
        /** Optional reason why this command was issued */
        reason?: EnyoDataBusCommandReason;
    };
}

/**
 * Command message to stop charging a storage/battery from the grid.
 * Instructs the battery system to end grid-to-storage charging.
 *
 * @deprecated Use {@link EnyoDataBusSetStorageScheduleV1} with
 * `mode: 'auto'` to hand control back to the appliance, or send a
 * schedule whose first entry is `powerW: 0`. Maintained for backward
 * compatibility.
 */
export interface EnyoDataBusStopStorageGridChargeV1 extends EnyoDataBusMessage {
    type: 'message';
    message: EnyoDataBusMessageEnum.StopStorageGridChargeV1;
    /** ID of the battery/storage appliance to stop charging */
    applianceId: string;
    data: {
        /** Optional reason why this command was issued */
        reason?: EnyoDataBusCommandReason;
    };
}

/**
 * Command message to start discharging a storage/battery into the grid.
 * Instructs the battery system to begin feeding power into the grid up to the specified limit.
 *
 * @deprecated Use {@link EnyoDataBusSetStorageScheduleV1} instead — a
 * single relative-schedule entry with `direction: 'discharge'` and the
 * desired `powerW` at `seconds: 0` carries the same intent. Maintained
 * for backward compatibility.
 */
export interface EnyoDataBusStartStorageGridDischargeV1 extends EnyoDataBusMessage {
    type: 'message';
    message: EnyoDataBusMessageEnum.StartStorageGridDischargeV1;
    /** ID of the battery/storage appliance to discharge */
    applianceId: string;
    data: {
        /** Maximum power in watts for storage-to-grid discharging */
        powerLimitW: number;
        /** Optional reason why this command was issued */
        reason?: EnyoDataBusCommandReason;
    };
}

/**
 * Command message to stop discharging a storage/battery into the grid.
 * Instructs the battery system to end storage-to-grid discharging.
 *
 * @deprecated Use {@link EnyoDataBusSetStorageScheduleV1} with
 * `mode: 'auto'` to hand control back to the appliance, or send a
 * schedule whose first entry is `powerW: 0`. Maintained for backward
 * compatibility.
 */
export interface EnyoDataBusStopStorageGridDischargeV1 extends EnyoDataBusMessage {
    type: 'message';
    message: EnyoDataBusMessageEnum.StopStorageGridDischargeV1;
    /** ID of the battery/storage appliance to stop discharging */
    applianceId: string;
    data: {
        /** Optional reason why this command was issued */
        reason?: EnyoDataBusCommandReason;
    };
}

/**
 * Command message to limit the discharge rate of a storage/battery.
 * Sets the maximum discharge power as a percentage of the battery's maximum discharge capacity.
 *
 * @deprecated Use {@link EnyoDataBusSetStorageScheduleV1} instead — the
 * schedule's per-entry `powerW` (paired with `direction: 'discharge'`)
 * subsumes the standalone discharge cap. Maintained for backward
 * compatibility.
 */
export interface EnyoDataBusSetStorageDischargeLimitV1 extends EnyoDataBusMessage {
    type: 'message';
    message: EnyoDataBusMessageEnum.SetStorageDischargeLimitV1;
    /** ID of the battery/storage appliance to limit */
    applianceId: string;
    data: {
        /** Discharge limit in W to limit the battery's discharge power */
        dischargeLimitW: number;
        /** Optional reason why this command was issued */
        reason?: EnyoDataBusCommandReason;
    };
}

/**
 * Command message to limit the charge rate of a storage/battery.
 * Sets the maximum charge power in watts that the battery is allowed to draw while charging.
 *
 * @deprecated Use {@link EnyoDataBusSetStorageScheduleV1} instead — the
 * schedule's per-entry `powerW` (paired with `direction: 'charge'`)
 * subsumes the standalone charge cap. Maintained for backward
 * compatibility.
 */
export interface EnyoDataBusSetStorageChargeLimitV1 extends EnyoDataBusMessage {
    type: 'message';
    message: EnyoDataBusMessageEnum.SetStorageChargeLimitV1;
    /** ID of the battery/storage appliance to limit */
    applianceId: string;
    data: {
        /** Charge limit in W to limit the battery's charge power */
        chargeLimitW: number;
        /** Optional reason why this command was issued */
        reason?: EnyoDataBusCommandReason;
    };
}

/**
 * Storage control mode carried by {@link EnyoDataBusSetStorageScheduleV1}.
 *
 * - `Auto` returns full control to the appliance's own logic — the energy
 *   manager is no longer prescribing setpoints. Used to release a
 *   previously-issued schedule.
 * - `Schedule` instructs the appliance to follow the relative-schedule
 *   setpoint stream carried alongside the message.
 */
export enum EnyoStorageScheduleModeEnum {
    /** Hand control back to the appliance's own logic. */
    Auto = 'auto',
    /** Follow the relative schedule carried by the message. */
    Schedule = 'schedule',
}

/**
 * Direction of energy flow for one entry of a storage relative schedule.
 *
 * Direction is encoded as an explicit enum rather than a signed `powerW`
 * to keep schedule entries unambiguous on the wire: `powerW` is always
 * non-negative, and consumers never have to disambiguate `0` from
 * "direction-of-zero" or interpret sign conventions per integration.
 *
 * `Idle` hands the slot back to the battery's own logic — it does *not*
 * mean "no energy flow". To keep the battery still, use `Charge` or
 * `Discharge` with `powerW = 0`, which blocks that direction for the
 * duration of the entry. An `Idle` entry prescribes no setpoint, so it
 * must carry `powerW = 0`.
 */
export enum EnyoStorageScheduleDirectionEnum {
    /** Power should flow from the grid into the battery (charging). */
    Charge = 'charge',
    /** Power should flow from the battery into the grid / home (discharging). */
    Discharge = 'discharge',
    /**
     * Leave the slot to the battery's own logic — for the duration of
     * the entry the appliance decides itself whether to charge,
     * discharge or stand still (auto mode).
     *
     * This is *not* a "no energy flow" marker: to block charging or
     * discharging, use {@link EnyoStorageScheduleDirectionEnum.Charge}
     * respectively {@link EnyoStorageScheduleDirectionEnum.Discharge}
     * with `powerW = 0`. An `Idle` entry prescribes no setpoint, so its
     * `powerW` must be `0`.
     */
    Idle = 'idle',
}

/**
 * A single setpoint within a storage relative schedule. The setpoint
 * becomes active {@link seconds} after the receiving appliance processes
 * the carrying {@link EnyoDataBusSetStorageScheduleV1} message and stays
 * active until the next entry's `seconds` is reached, or — for the final
 * entry — until a new schedule arrives.
 */
export interface EnyoStorageScheduleEntry {
    /**
     * Seconds from the moment the appliance receives the schedule message
     * at which this setpoint becomes active. The first entry of a schedule
     * should have `seconds = 0` so the appliance has a setpoint for "right
     * now"; entries thereafter must be strictly increasing.
     */
    seconds: number;
    /**
     * Direction of energy flow for this setpoint
     * ({@link EnyoStorageScheduleDirectionEnum.Charge},
     * {@link EnyoStorageScheduleDirectionEnum.Discharge}, or
     * {@link EnyoStorageScheduleDirectionEnum.Idle}).
     */
    direction: EnyoStorageScheduleDirectionEnum;
    /**
     * Target power for this setpoint in Watts. Always non-negative —
     * direction is carried by {@link direction}, never by sign. A
     * `powerW` of `0` together with a `Charge` or `Discharge` direction
     * blocks that direction — the battery must not charge respectively
     * discharge until the next entry. Use that to keep the battery
     * still, *not* {@link EnyoStorageScheduleDirectionEnum.Idle}, which
     * hands control back to the appliance's own logic and prescribes no
     * setpoint at all (its `powerW` must be `0`).
     */
    powerW: number;
}

/**
 * Command message that prescribes a storage/battery's full control plan
 * over a short relative horizon.
 *
 * Replaces the legacy start / stop / limit message family
 * ({@link EnyoDataBusStartStorageGridChargeV1},
 * {@link EnyoDataBusStopStorageGridChargeV1},
 * {@link EnyoDataBusStartStorageGridDischargeV1},
 * {@link EnyoDataBusStopStorageGridDischargeV1},
 * {@link EnyoDataBusSetStorageDischargeLimitV1},
 * {@link EnyoDataBusSetStorageChargeLimitV1}) with a single shape that
 * carries the full control intent — direction + power — at every
 * scheduled instant.
 *
 * When {@link data.mode} is {@link EnyoStorageScheduleModeEnum.Auto} the
 * appliance regains full control of its own logic and the
 * {@link data.relativeSchedule} field is omitted. When `mode` is
 * {@link EnyoStorageScheduleModeEnum.Schedule} the appliance follows the
 * provided schedule; the schedule MUST be sorted ascending by
 * {@link EnyoStorageScheduleEntry.seconds} and SHOULD start at
 * `seconds = 0` so the appliance has an authoritative setpoint
 * immediately.
 *
 * A battery declaring {@link EnyoBatteryFeature.GridChargeFullPowerOnly} only
 * takes `Auto`, and schedules made of `Idle` entries and `Charge` entries at
 * its `maxChargingPowerW` or more; see that feature for the contract.
 *
 * The receiving integration should answer with an
 * {@link EnyoDataBusCommandAcknowledgeV1} message that references this
 * message's `id` to indicate whether the schedule was accepted, rejected,
 * or is not supported.
 */
export interface EnyoDataBusSetStorageScheduleV1 extends EnyoDataBusMessage {
    type: 'message';
    message: EnyoDataBusMessageEnum.SetStorageScheduleV1;
    /** ID of the battery/storage appliance the schedule applies to. */
    applianceId: string;
    data: {
        /**
         * Control mode. `Auto` releases the appliance back to its own
         * logic; `Schedule` instructs it to follow {@link relativeSchedule}.
         */
        mode: EnyoStorageScheduleModeEnum;
        /**
         * The relative schedule the appliance should follow, sorted
         * ascending by {@link EnyoStorageScheduleEntry.seconds}. Present
         * only when {@link mode} is
         * {@link EnyoStorageScheduleModeEnum.Schedule}; omitted when
         * `mode` is {@link EnyoStorageScheduleModeEnum.Auto}. The first
         * entry should be at `seconds = 0` so the appliance has a
         * setpoint for "right now".
         */
        relativeSchedule?: EnyoStorageScheduleEntry[];
        /** Optional reason why this command was issued. */
        reason?: EnyoDataBusCommandReason;
    };
}

/**
 * Control mode carried by {@link EnyoDataBusSetStorageControlV2}.
 *
 * - `Controlled` — the energy manager prescribes an explicit direction and
 *   power setpoint (see {@link EnyoDataBusSetStorageControlV2.data.control}).
 * - `Auto` — control is handed back to the battery's own logic; no setpoint is
 *   prescribed.
 */
export enum EnyoStorageControlModeEnum {
    /** The EMS prescribes direction + power via the `control` field. */
    Controlled = 'controlled',
    /** Hand control back to the battery's own logic. */
    Auto = 'auto',
}

/**
 * Direction of energy flow for a {@link EnyoDataBusSetStorageControlV2} setpoint.
 *
 * Direction is encoded explicitly (rather than via a signed `powerW`) so the
 * setpoint is unambiguous on the wire: `powerW` is always non-negative.
 */
export enum EnyoStorageControlDirectionEnum {
    /** Power should flow into the battery (charging). */
    Charge = 'charge',
    /** Power should flow out of the battery (discharging). */
    Discharge = 'discharge',
    /**
     * The battery should hold its current state-of-charge (no energy flow).
     * The accompanying `powerW` must be `0`.
     */
    Hold = 'hold',
}

/**
 * V2 command prescribing a single-setpoint control plan for a battery/storage
 * appliance — the immediate-control counterpart to the horizon-based
 * {@link EnyoDataBusSetStorageScheduleV1} (which remains available for
 * multi-setpoint plans).
 *
 * When {@link data.mode} is {@link EnyoStorageControlModeEnum.Auto} the battery
 * regains full control of its own logic and {@link data.control} is omitted.
 * When `mode` is {@link EnyoStorageControlModeEnum.Controlled} the appliance
 * must apply the prescribed {@link data.control} direction and power until a
 * new command arrives.
 *
 * A battery declaring {@link EnyoBatteryFeature.GridChargeFullPowerOnly} only
 * takes `Auto` and `Charge` at its `maxChargingPowerW` or more; see that
 * feature for the contract.
 *
 * The receiving integration should answer with an
 * {@link EnyoDataBusCommandAcknowledgeV1} message referencing this message's
 * `id`.
 */
export interface EnyoDataBusSetStorageControlV2 extends EnyoDataBusMessage {
    type: 'message';
    message: EnyoDataBusMessageEnum.SetStorageControlV2;
    /** ID of the battery/storage appliance the control applies to. */
    applianceId: string;
    data: {
        /**
         * Control mode. `Controlled` prescribes {@link control}; `Auto`
         * releases the appliance back to its own logic.
         */
        mode: EnyoStorageControlModeEnum;
        /**
         * The prescribed setpoint. Present only when {@link mode} is
         * {@link EnyoStorageControlModeEnum.Controlled}; omitted for
         * {@link EnyoStorageControlModeEnum.Auto}.
         */
        control?: {
            /** Direction of energy flow (charge / discharge / hold). */
            direction: EnyoStorageControlDirectionEnum;
            /**
             * Target power in Watts. Always non-negative — direction is carried
             * by {@link direction}, never by sign. Must be `0` when
             * {@link direction} is {@link EnyoStorageControlDirectionEnum.Hold}.
             */
            powerW: number;
        };
        /** Optional reason why this command was issued. */
        reason?: EnyoDataBusCommandReason;
    };
}

/**
 * One-time user request to charge a battery appliance to full — or to
 * {@link data.targetSocPercent} — right now ("Batterie jetzt voll laden").
 *
 * **Addressed to the battery appliance, handled by the energy manager.** The
 * battery integration does not act on this message itself: an energy manager
 * declaring {@link EnergyManagerFeatureEnum.BatteryChargeNow} picks it up and
 * charges the battery through its regular storage commands (typically
 * {@link EnyoDataBusSetStorageControlV2} with direction `Charge` at the
 * battery's maximum charging power and reason
 * {@link EnyoDataBusCommandReasonTypeEnum.UserRequest}). Routing it through the
 * energy manager is what keeps the next optimization cycle from overriding the
 * user's request.
 *
 * Energy manager contract:
 * - The request ranks above the regular optimization (price arbitrage, PV
 *   priority, EV discharge rules), but below a grid operator limitation
 *   (§14a EnWG) and device protection — while one of those caps the battery,
 *   the request keeps {@link EnyoBatteryChargeNowStateEnum.Running} and
 *   resumes once the cap lifts.
 * - It ends on its own when the battery reaches the target SoC (or its
 *   `maxSoC`, or reports full), when {@link data.maxDurationMinutes} has
 *   elapsed, or when a {@link EnyoDataBusCancelBatteryChargeNowV1} arrives.
 *   Afterwards the energy manager returns to its regular planning — it does not
 *   release the battery to `Auto` unless that is what its planning does anyway.
 * - At most one request per battery: a new request replaces a running one, and
 *   the replaced one ends with {@link EnyoBatteryChargeNowStopReasonEnum.Superseded}.
 * - Every state change is reported with {@link EnyoDataBusBatteryChargeNowStatusV1}
 *   referencing this message's `id`.
 */
export interface EnyoDataBusRequestBatteryChargeNowV1 extends EnyoDataBusMessage {
    type: 'message';
    message: EnyoDataBusMessageEnum.RequestBatteryChargeNowV1;
    /** ID of the battery/storage appliance to charge. */
    applianceId: string;
    data: {
        /**
         * State of charge in percent (1–100) to charge to. Defaults to `100`.
         * The energy manager stops earlier when the battery's `maxSoC` is
         * lower.
         */
        targetSocPercent?: number;
        /**
         * Whether the battery may be charged from the grid to fulfil the
         * request.
         *
         * Omitted or `true`: grid charging is allowed — the explicit request
         * overrides the energy manager's general `BatteryChargeFromGrid`
         * setting, since "charge full now" is rarely possible from PV alone.
         * It still needs a battery declaring {@link EnyoBatteryFeature.GridCharging}.
         * `false`: charge from PV surplus only, at the highest priority.
         */
        allowGridCharging?: boolean;
        /**
         * Safety stop: the request ends with
         * {@link EnyoBatteryChargeNowStopReasonEnum.MaxDurationReached} after
         * this many minutes even if the target was not reached. When omitted
         * the energy manager applies its own limit.
         *
         * Not applied on a battery whose charge runs until full
         * (`batteryChargeNowRunsUntilFull`): it cannot be stopped, so the
         * energy manager applies no duration limit and keeps the request
         * `Running` until it ends `Completed` at 100 % SoC.
         */
        maxDurationMinutes?: number;
        /** Optional reason why this request was issued, usually {@link EnyoDataBusCommandReasonTypeEnum.UserRequest}. */
        reason?: EnyoDataBusCommandReason;
    };
}

/**
 * Cancels a running {@link EnyoDataBusRequestBatteryChargeNowV1} request on a
 * battery appliance. Handled by the energy manager, which ends the request with
 * {@link EnyoBatteryChargeNowStateEnum.Cancelled} and returns to its regular
 * planning.
 *
 * Idempotent: cancelling when no request is running, or a request that already
 * ended, is not an error.
 *
 * A battery whose charge runs until full (`batteryChargeNowRunsUntilFull`)
 * cannot be stopped: the energy manager ignores the cancel, like a duration
 * limit, and keeps the request `Running` until it ends `Completed` at 100 % SoC. The app should not
 * offer to cancel on such a battery.
 */
export interface EnyoDataBusCancelBatteryChargeNowV1 extends EnyoDataBusMessage {
    type: 'message';
    message: EnyoDataBusMessageEnum.CancelBatteryChargeNowV1;
    /** ID of the battery/storage appliance whose request is cancelled. */
    applianceId: string;
    data: {
        /**
         * `id` of the {@link EnyoDataBusRequestBatteryChargeNowV1} message to
         * cancel. When given, only that request is cancelled, so a newer one
         * that replaced it is left alone. When omitted, whatever request is
         * running on the appliance is cancelled.
         */
        requestMessageId?: string;
        /** Optional reason why the request is cancelled. */
        reason?: EnyoDataBusCommandReason;
    };
}

/**
 * Where a {@link EnyoDataBusRequestBatteryChargeNowV1} request stands.
 *
 * `Accepted` and `Running` are intermediate; `Completed`, `Cancelled`,
 * `Aborted` and `Rejected` are final — no further status follows for that
 * request.
 */
export enum EnyoBatteryChargeNowStateEnum {
    /** The energy manager took the request on but is not charging yet. */
    Accepted = 'accepted',
    /**
     * The battery is being charged for the request — or would be, but a grid
     * operator limitation or device protection is capping it right now.
     */
    Running = 'running',
    /** The battery reached the target SoC (or its `maxSoC`, or reported full). Final. */
    Completed = 'completed',
    /** The request was cancelled via {@link EnyoDataBusCancelBatteryChargeNowV1}. Final. */
    Cancelled = 'cancelled',
    /** The request started but ended before reaching the target. See the stop reason. Final. */
    Aborted = 'aborted',
    /** The request was refused and never started. See the stop reason. Final. */
    Rejected = 'rejected',
}

/**
 * Why a {@link EnyoDataBusRequestBatteryChargeNowV1} request was
 * {@link EnyoBatteryChargeNowStateEnum.Rejected} or
 * {@link EnyoBatteryChargeNowStateEnum.Aborted}.
 */
export enum EnyoBatteryChargeNowStopReasonEnum {
    /** The request itself is malformed — e.g. `targetSocPercent` outside 1–100 or a non-positive `maxDurationMinutes`. */
    InvalidRequest = 'invalid-request',
    /** No battery appliance with the given `applianceId` exists. */
    ApplianceNotFound = 'appliance-not-found',
    /** The battery is offline / unreachable. */
    ApplianceOffline = 'appliance-offline',
    /**
     * The battery integration does not permit control (`controlAllowed` is
     * `false`), declares none of the features in `BATTERY_CHARGE_NOW_FEATURES`,
     * or cannot honour the request: a
     * {@link EnyoBatteryFeature.GridChargeFullPowerOnly} battery with
     * `allowGridCharging: false`, or with a `targetSocPercent` below 100 when
     * its charge cannot be stopped early.
     */
    ControlNotAllowed = 'control-not-allowed',
    /**
     * The user switched battery control off in the energy manager settings
     * (`BatteryControl`). Actionable: point the user at the setting.
     */
    ControlDisabledByUser = 'control-disabled-by-user',
    /**
     * Grid charging was allowed for the request but the battery does not
     * declare {@link EnyoBatteryFeature.GridCharging}, and there is no PV
     * surplus to charge from.
     */
    GridChargingNotSupported = 'grid-charging-not-supported',
    /** The battery already is at or above the target SoC (or its `maxSoC`). */
    AlreadyAtTarget = 'already-at-target',
    /**
     * {@link EnyoDataBusRequestBatteryChargeNowV1.data.maxDurationMinutes} (or the energy manager's own limit) elapsed.
     * Never used on a battery whose charge runs until full (`batteryChargeNowRunsUntilFull`).
     */
    MaxDurationReached = 'max-duration-reached',
    /** A newer request for the same battery replaced this one. */
    Superseded = 'superseded',
    /** The battery stopped accepting charge below the target (e.g. a device-side limit or fault). */
    BatteryStoppedCharging = 'battery-stopped-charging',
}

/**
 * Status of a {@link EnyoDataBusRequestBatteryChargeNowV1} request, published
 * by the energy manager on every state change — and, while
 * {@link EnyoBatteryChargeNowStateEnum.Running}, whenever the estimate changes
 * noticeably — so the app can show progress and the outcome.
 */
export interface EnyoDataBusBatteryChargeNowStatusV1 extends EnyoDataBusMessage {
    type: 'message';
    message: EnyoDataBusMessageEnum.BatteryChargeNowStatusV1;
    /** ID of the battery/storage appliance the request is for. */
    applianceId: string;
    data: {
        /** `id` of the {@link EnyoDataBusRequestBatteryChargeNowV1} message this status refers to. */
        requestMessageId: string;
        /** Where the request stands. */
        state: EnyoBatteryChargeNowStateEnum;
        /**
         * Why the request ended early. Set exactly when {@link state} is
         * {@link EnyoBatteryChargeNowStateEnum.Rejected} or
         * {@link EnyoBatteryChargeNowStateEnum.Aborted}.
         */
        stopReason?: EnyoBatteryChargeNowStopReasonEnum;
        /**
         * The target SoC in percent the energy manager actually charges to —
         * the requested target, lowered to the battery's `maxSoC` if needed.
         */
        effectiveTargetSocPercent?: number;
        /** The battery's current state of charge in percent, when known. */
        currentSocPercent?: number;
        /** Charging power in Watt currently applied for the request, when known. */
        chargingPowerW?: number;
        /** Estimated time the target SoC is reached, in ISO 8601 format. Only while running. */
        estimatedCompletionIso?: string;
    };
}

/**
 * The energy manager's **complete** list of open recommendations for one heat
 * pump. A recommendation missing from the list is withdrawn.
 *
 * Also sent for a heating rod whose
 * {@link EnyoHeatpumpControlAreaEnum.LegionellaProgram} resolves to
 * `Recommend` ({@link resolveHeatingRodControlModes}), addressed to the rod and
 * holding only {@link EnyoHeatpumpRecommendationTypeEnum.LegionellaProgramShift}
 * recommendations. Answer, reset and status work the same way.
 *
 * **Addressed to the heat pump appliance, sent by the energy manager to the
 * host.** The heat pump integration never handles it. Only an energy manager
 * declaring {@link EnergyManagerFeatureEnum.HeatpumpRecommendations} sends it.
 *
 * Energy manager contract:
 * - Recommendations only for areas whose mode resolves to
 *   {@link EnyoHeatpumpControlModeEnum.Recommend}
 *   ({@link resolveHeatpumpControlModes}).
 * - Evaluated at fixed times — 06:00 local time for today, 18:00 for
 *   tomorrow — and right away when an area switches to `Recommend`. Not on
 *   every re-plan, so the list does not flicker.
 * - Sent on every evaluation, with an empty list too, so the host can show
 *   when the heat pump was last evaluated.
 * - The customer's decisions (later, dismissed) are the host's: it keeps them
 *   by {@link EnyoHeatpumpRecommendation.id}. The energy manager simply keeps
 *   sending a recommendation as long as it holds.
 *
 * Validate with {@link validateHeatpumpRecommendationsMessage}.
 */
export interface EnyoDataBusHeatpumpRecommendationsV1 extends EnyoDataBusMessage {
    type: 'message';
    message: EnyoDataBusMessageEnum.HeatpumpRecommendationsV1;
    /**
     * ID of the heat pump appliance the recommendations are for — or of a
     * heating rod, which only gets
     * {@link EnyoHeatpumpRecommendationTypeEnum.LegionellaProgramShift}.
     */
    applianceId: string;
    data: {
        /** When the energy manager evaluated, ISO 8601. */
        evaluatedAtIso: string;
        /** Every open recommendation for this heat pump; ids are unique. Empty when there is none. */
        recommendations: EnyoHeatpumpRecommendation[];
    };
}

/**
 * The customer's answer to a recommendation of
 * {@link EnyoDataBusHeatpumpRecommendationsV1}: accepted or rejected.
 *
 * **Addressed to the heat pump appliance, sent by the host to the energy
 * manager.** The heat pump integration never handles it — it must neither act
 * on it nor answer it, not even with `Rejected` or `NotSupported`.
 *
 * {@link EnyoHeatpumpRecommendationAnswerEnum.Reject}: nothing runs and no
 * status follows. The energy manager may leave the id out of later lists; the
 * host keeps the customer's decision either way.
 *
 * {@link EnyoHeatpumpRecommendationAnswerEnum.Accept} does **not** change the
 * area's mode. What it means depends on the recommendation's
 * {@link EnyoHeatpumpRecommendation.execution}:
 * - {@link EnyoHeatpumpRecommendationExecutionEnum.OneTime}: carry it out once
 *   inside its window. The customer's acceptance is the release; the mode
 *   stays as it is.
 * - {@link EnyoHeatpumpRecommendationExecutionEnum.Permanent}: apply it and
 *   hold it until it is reset.
 * - {@link EnyoHeatpumpRecommendationExecutionEnum.Manual}: the customer made
 *   the change on the device; the energy manager computes with the new state
 *   from now on. This matters for the heating curve in shadow mode, so the
 *   energy manager does not correct the curve a second time.
 *
 * Energy manager contract on accept:
 * - Check the recommendation again before acting on it. If it no longer
 *   holds, report {@link EnyoHeatpumpRecommendationStateEnum.Rejected} with the
 *   reason ({@link EnyoHeatpumpRecommendationStopReasonEnum.NoLongerValid},
 *   `Expired`, `ModeOff`, `NotFound`, …).
 * - Report every state change with {@link EnyoDataBusHeatpumpRecommendationStatusV1}.
 * - Accepting an id that is already accepted or active is not an error: report
 *   the current state again.
 */
export interface EnyoDataBusHeatpumpRecommendationAnswerV1 extends EnyoDataBusMessage {
    type: 'message';
    message: EnyoDataBusMessageEnum.HeatpumpRecommendationAnswerV1;
    /** ID of the heat pump (or heating rod, see {@link EnyoDataBusHeatpumpRecommendationsV1}) the recommendation is for. */
    applianceId: string;
    data: {
        /** {@link EnyoHeatpumpRecommendation.id} of the answered recommendation. */
        recommendationId: string;
        /** Whether the customer accepted or rejected it. */
        answer: EnyoHeatpumpRecommendationAnswerEnum;
        /** Optional reason, usually {@link EnyoDataBusCommandReasonTypeEnum.UserRequest}. */
        reason?: EnyoDataBusCommandReason;
    };
}

/**
 * Ends an accepted recommendation right away; afterwards the heat pump runs
 * as before.
 *
 * **Addressed to the heat pump appliance, sent by the host to the energy
 * manager.** The heat pump integration never handles it — it must neither act
 * on it nor answer it.
 *
 * By {@link EnyoHeatpumpRecommendation.execution}:
 * - {@link EnyoHeatpumpRecommendationExecutionEnum.OneTime}: cancel it, e.g.
 *   with {@link EnyoDataBusHeatpumpControlCancelV3}, or by putting the owner's
 *   legionella slot back.
 * - {@link EnyoHeatpumpRecommendationExecutionEnum.Permanent}: restore the
 *   previous offset
 *   ({@link EnyoHeatpumpHeatingCurveLoweringParams.currentOffsetK} at the time
 *   of accepting), or put the owner's legionella slot back with
 *   {@link EnyoDataBusSetLegionellaScheduleV1} (`restored: true`), or — for a
 *   {@link EnyoHeatpumpRecommendationTypeEnum.NightSetbackRemoval} — undo it
 *   by its {@link EnyoHeatpumpNightSetbackRemovalParams.holdBy}:
 *   {@link EnyoHeatpumpNightSetbackHoldEnum.TimeProgram} writes the owner's
 *   program back with {@link EnyoDataBusSetHeatpumpTimeProgramV1}
 *   (`restored: true`) — unless the owner changed the program on the device
 *   meanwhile, then nothing is written;
 *   {@link EnyoHeatpumpNightSetbackHoldEnum.ProgramSwitch} drops the comfort
 *   hold, so the circuit follows its time program again
 *   ({@link EnyoDataBusHeatpumpProgramSwitchV3} `Program`, unless another
 *   switch of the energy manager is running). A night setback removal has no
 *   trial and the energy manager never undoes it on its own: this reset, the
 *   area switched to `Off` (undone the same way) or an owner change on the
 *   device (nothing undone) are the only ways it ends.
 * - {@link EnyoHeatpumpRecommendationExecutionEnum.Manual}: compute with the
 *   previous state again.
 *
 * The energy manager reports
 * {@link EnyoHeatpumpRecommendationStateEnum.Reset}. Idempotent like
 * {@link EnyoDataBusCancelBatteryChargeNowV1}: resetting a recommendation that
 * was never accepted or has already ended is not an error.
 */
export interface EnyoDataBusResetHeatpumpRecommendationV1 extends EnyoDataBusMessage {
    type: 'message';
    message: EnyoDataBusMessageEnum.ResetHeatpumpRecommendationV1;
    /** ID of the heat pump (or heating rod, see {@link EnyoDataBusHeatpumpRecommendationsV1}) the recommendation is for. */
    applianceId: string;
    data: {
        /** {@link EnyoHeatpumpRecommendation.id} of the recommendation to end. */
        recommendationId: string;
        /** Optional reason, usually {@link EnyoDataBusCommandReasonTypeEnum.UserRequest}. */
        reason?: EnyoDataBusCommandReason;
    };
}

/**
 * Status of an accepted recommendation, published by the energy manager on
 * every state change so the app can show progress and the outcome.
 *
 * **Addressed to the heat pump appliance, sent by the energy manager to the
 * host.** The heat pump integration never handles it.
 */
export interface EnyoDataBusHeatpumpRecommendationStatusV1 extends EnyoDataBusMessage {
    type: 'message';
    message: EnyoDataBusMessageEnum.HeatpumpRecommendationStatusV1;
    /** ID of the heat pump (or heating rod, see {@link EnyoDataBusHeatpumpRecommendationsV1}) the recommendation is for. */
    applianceId: string;
    data: {
        /** {@link EnyoHeatpumpRecommendation.id} this status refers to. */
        recommendationId: string;
        /** Where the recommendation stands. */
        state: EnyoHeatpumpRecommendationStateEnum;
        /**
         * Why it ended early. Set exactly when {@link state} is
         * {@link EnyoHeatpumpRecommendationStateEnum.Rejected} or
         * {@link EnyoHeatpumpRecommendationStateEnum.Aborted}.
         */
        stopReason?: EnyoHeatpumpRecommendationStopReasonEnum;
        /**
         * Until when it is in effect, ISO 8601. Set while
         * {@link EnyoHeatpumpRecommendationStateEnum.Active} for a
         * {@link EnyoHeatpumpRecommendationExecutionEnum.OneTime} recommendation;
         * omitted for `Permanent` and `Manual`, which last until reset.
         */
        activeUntilIso?: string;
    };
}

/**
 * Command message to set or reset the inverter's grid feed-in power limit.
 * When a limit is set, the inverter will not feed more than the specified power into the grid.
 * When set to null, the command's limit is lifted and the inverter returns to
 * its **own default limit** — e.g. the 60 % or 70 % cap it was commissioned
 * with — not to "unlimited".
 *
 * **What the limit is measured against** is told by the inverter's declared
 * {@link EnyoInverterApplianceAvailableFeaturesEnum} features, not by a
 * separate field:
 *
 * - `FeedInLimitation` — `feedInLimitW` caps the export at the grid
 *   connection point; the house load is still covered by PV. A sender may
 *   send `0` to block feed-in.
 * - only `PowerLimitation` — the device can only cap its own AC output (e.g.
 *   SunSpec model 123 `WMaxLimPct`), so `feedInLimitW` caps **production**.
 *   A sender that wants to cap export must follow the meter itself
 *   (`cap = production − export`) and must never send a flat `0`, which
 *   would also take the house load off PV.
 *
 * An app that handles this command declares
 * {@link EnyoApplianceAvailableFeaturesEnum.LimitPowerProduction} on the
 * appliance — energy managers only steer inverters with that feature — **and
 * exactly one** of `FeedInLimitation` or `PowerLimitation`, the one that
 * matches what its device does. If in doubt, declare `PowerLimitation`: a
 * sender that takes a production cap for an export cap blocks the house load
 * too, the other way round it only curtails less than it could.
 * `InverterIntegrationEnergyApp` warns once per appliance when this is not so
 * (`checkInverterFeedInLimitContract()`).
 *
 * The app further:
 * - answers `Accepted` only once the limit is written to the device, and
 *   `NotSupported` when it cannot write it;
 * - reports the limit actually in force in
 *   {@link EnyoInverterApplianceMetadata.activeProductionLimitationW}.
 */
export interface EnyoDataBusSetInverterFeedInLimitV1 extends EnyoDataBusMessage {
    type: 'message';
    message: EnyoDataBusMessageEnum.SetInverterFeedInLimitV1;
    /** ID of the inverter appliance to limit */
    applianceId: string;
    data: {
        /**
         * Limit in watts (export or production, see above), or `null` to lift
         * it and restore the device's own default limit (not "unlimited").
         */
        feedInLimitW: number | null;
        /** Optional reason why this command was issued */
        reason?: EnyoDataBusCommandReason;
    };
}

/**
 * Possible answers an appliance can give when acknowledging a command.
 */
export enum EnyoCommandAcknowledgeAnswerEnum {
    /** The command was accepted and will be executed */
    Accepted = 'Accepted',
    /** The command was rejected by the appliance */
    Rejected = 'Rejected',
    /** The command is not supported by this appliance */
    NotSupported = 'NotSupported'
}

/**
 * Acknowledgment message sent by an appliance in response to a command.
 * Contains the original message ID and the appliance's answer.
 */
export interface EnyoDataBusCommandAcknowledgeV1 extends EnyoDataBusMessage {
    type: 'answer';
    message: EnyoDataBusMessageEnum.CommandAcknowledgeV1;
    /** ID of the appliance acknowledging the command */
    applianceId: string;
    data: {
        /** ID of the original command message being acknowledged */
        messageId: string;
        /** The original message */
        acknowledgeMessage: EnyoDataBusMessageEnum;
        /** The appliance's acknowledgment answer */
        answer: EnyoCommandAcknowledgeAnswerEnum;
        /** Optional reason for rejection (relevant when answer is Rejected or NotSupported) */
        rejectionReason?: string;
        /**
         * Per-action answers, for commands that carry several actions — today
         * {@link EnyoDataBusHeatpumpControlV3}. One entry per action of the
         * command, matched by `target` and `index`.
         *
         * {@link answer} then speaks for the command as a whole (the power and
         * the session), and these say which of its actions were taken.
         */
        actionResults?: EnyoCommandAcknowledgeActionResult[];
    };
}

/**
 * The answer to one action of a multi-action command such as
 * {@link EnyoDataBusHeatpumpControlV3}, carried in
 * {@link EnyoDataBusCommandAcknowledgeV1.data.actionResults}.
 */
export interface EnyoCommandAcknowledgeActionResult {
    /** What the action raises — matches {@link EnyoHeatpumpControlAction.target}. */
    target: EnyoHeatpumpControlTargetEnum;
    /** Zone index — matches {@link EnyoHeatpumpControlAction.index}. */
    index?: number;
    /** Whether this action was accepted, rejected or is not supported. */
    answer: EnyoCommandAcknowledgeAnswerEnum;
    /** Why the action was rejected or is not supported. */
    rejectionReason?: string;
    /**
     * The setpoint actually written for an accepted action, in °C — the DHW,
     * buffer-tank or room setpoint. May be higher than the old setpoint plus
     * the requested `deltaK`, when the device needed more to start heating.
     */
    appliedTargetTemperatureC?: number;
    /**
     * The effective raise above the previous setpoint, in Kelvin, after
     * hysteresis and caps — `appliedTargetTemperatureC` minus the previous
     * setpoint. May exceed the requested `deltaK`.
     */
    appliedDeltaK?: number;
    /**
     * For a room action on an outdoor-controlled circuit: the heating-curve
     * shift actually written, in Kelvin of flow temperature (the room
     * `deltaK` translated by the integration).
     */
    appliedHeatingCurveShiftK?: number;
}

/**
 * A single temperature sensor reading within a temperature sensor values update.
 */
export interface EnyoTemperatureSensorValue {
    /** Unique sensor identifier */
    id: string;
    /** Current temperature in Celsius */
    temperatureC: number;
    /**
     * Setpoint in °C the device itself regulates to (thermostat setpoint).
     *
     * Not to be confused with {@link EnyoRoom.targetTemperatureC}, the
     * customer's comfort target for the room, which is not written to any
     * appliance. Omitted for sensors without a setpoint.
     */
    targetTemperatureC?: number;
    /**
     * Control mode the thermostat currently runs in.
     *
     * Omitted means "not reported" (the sensor has no control mode, or did not
     * report it this time), not any particular mode. Whether a sensor reports
     * it at all is declared once on
     * {@link EnyoTemperatureSensor.reportsControlMode}.
     */
    controlMode?: EnyoRoomControlModeEnum;
    /**
     * Whether the thermostat's boost (a temporary full-heat override) is
     * currently running. Omitted means "not reported", not `false`.
     */
    boostActive?: boolean;
    /**
     * Whether the thermostat currently detects an open window, either through
     * a window contact or by a temperature drop, and has lowered heating
     * for it. Omitted means "not reported", not `false`.
     */
    windowOpen?: boolean;
    /**
     * Current **relative** humidity in percent (0-100), for sensors that
     * measure it — not absolute humidity in g/m³.
     *
     * Omitted means the sensor does not report humidity, or did not this time.
     * Whether a sensor measures it at all is declared once on
     * {@link EnyoTemperatureSensor.measuresHumidity}, so a consumer can lay out
     * a humidity tile before the first reading arrives rather than inferring it
     * from a value's presence.
     */
    humidityPercent?: number;
}

/**
 * Data bus message for reporting temperature sensor values.
 * Contains an array of sensor readings from a temperature sensor appliance.
 */
export interface EnyoDataBusTemperatureSensorValuesV1 extends EnyoDataBusMessage {
    type: 'message';
    message: EnyoDataBusMessageEnum.TemperatureSensorValuesUpdateV1;
    /** ID of the temperature sensor appliance that delivered these values */
    applianceId: string;
    data: {
        /** Array of temperature sensor readings */
        sensors: EnyoTemperatureSensorValue[];
    };
}

/**
 * Data bus message for reporting heatpump-specific temperature values.
 * Contains outdoor temperature, domestic hot water temperatures, flow temperature,
 * heating circuit temperatures, and buffer tank temperature from a heatpump appliance.
 */
export interface EnyoDataBusHeatpumpTemperaturesV1 extends EnyoDataBusMessage {
    type: 'message';
    message: EnyoDataBusMessageEnum.HeatpumpTemperaturesUpdateV1;
    /** ID of the heatpump appliance that delivered these temperature values */
    applianceId: string;
    data: {
        /** Outdoor temperature in Celsius */
        outdoorTemperatureC?: number;
        /** Domestic hot water tank temperatures */
        domesticHotWater?: {
            /** Index of the domestic hot water tank */
            index: number;
            /**
             * Human-readable zone name (e.g. the `description` from SPINE
             * `Identification.identificationListData` for this zone index).
             * Omit when no identification is available.
             */
            name?: string;
            /** Target temperature in Celsius */
            targetTemperatureC: number;
            /** Current temperature in Celsius */
            temperatureC: number;
        }[];
        /** Heatpump flow (supply) temperature in Celsius */
        heatpumpFlowTemperatureC?: number;
        /** Target flow (supply) temperature of the heatpump in Celsius */
        heatpumpTargetFlowTemperatureC?: number;
        /** Heatpump return temperature in Celsius */
        heatpumpReturnTemperatureC?: number;
        /** Heating circuit temperatures */
        heatingCircuits?: {
            /** Index of the heating circuit */
            index: number;
            /**
             * Human-readable zone name (e.g. the `description` from SPINE
             * `Identification.identificationListData` for this zone index).
             * Omit when no identification is available.
             */
            name?: string;
            /**
             * Target temperature of the circuit in Celsius, as the device
             * reports it. Prefer the explicit {@link targetFlowTemperatureC}
             * and {@link targetRoomTemperatureC} where available — this field
             * does not say which of the two it is.
             */
            targetTemperatureC: number;
            /**
             * Current temperature of the circuit in Celsius, as the device
             * reports it. Prefer the explicit {@link flowTemperatureC} and
             * {@link roomTemperatureC} where available — this field does not
             * say which of the two it is.
             *
             * Optional, but every circuit must carry at least one current
             * temperature: this field, {@link roomTemperatureC},
             * {@link flowTemperatureC} or {@link returnTemperatureC}. See
             * {@link validateHeatpumpTemperatures}.
             */
            temperatureC?: number;
            /** Target room temperature in Celsius */
            targetRoomTemperatureC?: number;
            /**
             * Current (measured) room temperature in Celsius. See
             * {@link EnyoHeatpumpApplianceAvailableFeaturesEnum.RoomTemperature}.
             */
            roomTemperatureC?: number;
            /** Current flow (supply) temperature of this circuit in Celsius */
            flowTemperatureC?: number;
            /**
             * Target flow (supply) temperature of this circuit in Celsius —
             * typically the value the heating curve yields for the current
             * outdoor temperature.
             */
            targetFlowTemperatureC?: number;
            /** Current return temperature of this circuit in Celsius */
            returnTemperatureC?: number;
        }[];
        /** Buffer tank temperature */
        bufferTank?: {
            index: number;
            /** Current buffer tank temperature in Celsius */
            temperatureC: number;
        }[];
    };
}

/**
 * Informational message sent by an appliance when its maximum charging power has changed.
 * This allows the energy manager to adjust its optimization based on current appliance capabilities.
 */
export interface EnyoDataBusMaxChargingPowerChangedV1 extends EnyoDataBusMessage {
    type: 'message';
    message: EnyoDataBusMessageEnum.MaxChargingPowerChangedV1;
    /** ID of the appliance reporting the change */
    applianceId: string;
    data: {
        /** Maximum charging power in kilowatts */
        maxChargingPowerKw: number;
    };
}

/**
 * Informational message sent by an appliance when its maximum discharge power has changed.
 * This allows the energy manager to adjust its optimization based on current appliance capabilities.
 */
export interface EnyoDataBusMaxDischargePowerChangedV1 extends EnyoDataBusMessage {
    type: 'message';
    message: EnyoDataBusMessageEnum.MaxDischargePowerChangedV1;
    /** ID of the appliance reporting the change */
    applianceId: string;
    data: {
        /** Maximum discharge power in kilowatts */
        maxDischargePowerKw: number;
    };
}

/**
 * Command message for grid operator power limitations directed at the energy manager.
 * Communicates whether a power limitation is active, the power limit, and when it ends.
 * The energy manager should adjust its optimization strategy accordingly.
 */
export interface EnyoDataBusGridOperatorPowerLimitationV1 extends EnyoDataBusMessage {
    type: 'message';
    message: EnyoDataBusMessageEnum.GridOperatorPowerLimitationV1;
    data: {
        /** Whether the grid operator power limitation is currently active */
        active: boolean;
        /** The power limitation in watts */
        powerLimitationW: number;
        /** ISO 8601 timestamp when the limitation ends */
        endTimestampIso: string;
    };
}

/**
 * Command message for grid operator power production limitations directed at the energy manager.
 * Communicates whether a production-side power limitation (i.e. how much power may be fed into
 * the grid) is active, the power limit, and when it ends. The energy manager should adjust its
 * optimization strategy accordingly (e.g. curtail PV feed-in, prefer self-consumption, charge
 * batteries from surplus).
 */
export interface EnyoDataBusGridOperatorPowerProductionLimitationV1 extends EnyoDataBusMessage {
    type: 'message';
    message: EnyoDataBusMessageEnum.GridOperatorPowerProductionLimitationV1;
    data: {
        /** Whether the grid operator power production limitation is currently active */
        active: boolean;
        /** The power production limitation in watts (maximum allowed feed-in power) */
        powerLimitationW: number;
        /** ISO 8601 timestamp when the limitation ends */
        endTimestampIso: string;
    };
}

/**
 * Announcement message published by an appliance reporting the grid operator
 * power limitation it actually executed. Sent in response to a
 * `GridOperatorPowerLimitationV1` command (§14a EnWG) once the appliance has
 * applied the limit locally. Lets the energy manager, analytics and UI observe
 * the concrete cap that was enforced, when it ends and for how long.
 */
export interface EnyoDataBusGridOperatorPowerLimitationExecutedV1 extends EnyoDataBusMessage {
    type: 'message';
    message: EnyoDataBusMessageEnum.GridOperatorPowerLimitationExecutedV1;
    /** ID of the appliance that executed the limitation */
    applianceId: string;
    data: EnyoGridOperatorLimit & {
        /** Optional reason why this limitation was executed */
        reason?: EnyoDataBusCommandReason;
    };
}

/**
 * How strongly a grid operator asks for relief during a
 * {@link EnyoGridBottleneck}. Lets the energy manager weigh how much comfort
 * or cost it trades for grid relief.
 */
export enum EnyoGridBottleneckSeverityEnum {
    /** The grid is busy; shifting flexible load helps but is not urgent. */
    Low = 'low',
    /** The grid is near its capacity; reduce or shift what can be. */
    Medium = 'medium',
    /** The grid is at or over its capacity; a binding limit may follow. */
    High = 'high',
}

/**
 * One grid bottleneck a grid operator announced: a time window in which the
 * local grid is congested, on the consumption or the production side.
 *
 * It is a **soft** signal. Unlike a §14a limit
 * ({@link EnyoDataBusGridOperatorPowerLimitationV1}) nothing is enforced: an
 * energy manager whose owner enabled `gridOptimizedBehavior` voluntarily
 * relieves the grid, e.g.
 *
 * - **consumption bottleneck, ahead of it:** charge the battery from the grid
 *   a little more before it starts, so the home can run from the battery during it;
 * - **consumption bottleneck, during it:** reduce or postpone EV charging and
 *   other flexible loads, discharge the battery to cover the home;
 * - **production bottleneck:** keep battery room free beforehand and charge
 *   from PV during it instead of feeding in.
 *
 * A bottleneck whose {@link startIso} has passed is **current**; one that
 * starts later is **upcoming** (a forecast), which the energy manager plans
 * for. Read them with `useGridBottlenecks()`.
 */
export interface EnyoGridBottleneck {
    /**
     * Stable ID of this bottleneck. It stays the same when the grid operator
     * updates the bottleneck's window or severity, so a reaction can be
     * correlated and re-planned instead of started twice.
     */
    bottleneckId: string;
    /**
     * Whether the grid is congested by consumption (too much load — reduce
     * import) or by production (too much feed-in — reduce export).
     */
    direction: EnyoGridOperatorLimitTypeEnum;
    /** Start of the bottleneck, ISO 8601. In the past or now for a current one. */
    startIso: string;
    /** End of the bottleneck, ISO 8601. After {@link startIso}. */
    endIso: string;
    /** How strongly relief is asked for. Omit when the grid operator gives no level. */
    severity?: EnyoGridBottleneckSeverityEnum;
    /**
     * The power, in watts, the grid operator would like the site's grid import
     * ({@link EnyoGridOperatorLimitTypeEnum.Consumption}) or feed-in
     * ({@link EnyoGridOperatorLimitTypeEnum.Production}) to stay below during
     * the bottleneck — a target, not a limit. Omit when only the window is known.
     */
    targetPowerW?: number;
    /**
     * Optional note from the grid operator, translated — e.g. why the grid is
     * congested. Owner-facing; may be shown in the app as it is.
     */
    note?: EnyoPackageConfigurationTranslatedValue[];
}

/**
 * enyo core announces, updates or disables one grid bottleneck in the site's
 * region, directed at the energy manager.
 *
 * Core receives the grid operator's bottleneck notes, works out which sites
 * lie in the affected grid region, and sends one message per bottleneck to
 * each of them — so a message that reaches a site always concerns it, and
 * carries no region of its own. The same message serves all
 * three cases, keyed by {@link EnyoGridBottleneck.bottleneckId}:
 *
 * - **announce** — `active: true` with an ID not seen before; it may start now
 *   (a current bottleneck) or later (a forecast);
 * - **update** — `active: true` with a known ID; the new window, severity or
 *   target replace the old ones;
 * - **disable** — `active: false`; the grid operator lifted the bottleneck, and
 *   the energy manager stops reacting to it and drops what it planned for it.
 *
 * A bottleneck also ends on its own at {@link EnyoGridBottleneck.endIso}; no
 * `active: false` follows then. `useGridBottlenecks()` returns the bottlenecks
 * the host currently holds, so an app that starts late does not depend on
 * having seen every message.
 *
 * A soft signal: the energy manager reacts only while the owner enabled
 * `EnergyManagerSettingEnum.GridOptimizedBehavior`, and never at the cost of a
 * binding limit, a charge deadline or device protection. Commands it issues in
 * reaction carry {@link EnyoDataBusCommandReasonTypeEnum.GridBottleneck}.
 *
 * @example
 * ```typescript
 * // Announced by core for 17:00–19:00:
 * const announce: EnyoDataBusGridOperatorGridBottleneckV1 = {
 *     id: 'f0c1…',
 *     type: 'message',
 *     message: EnyoDataBusMessageEnum.GridOperatorGridBottleneckV1,
 *     source: EnyoSourceEnum.Cloud,
 *     timestampIso: '2026-12-01T09:12:00+01:00',
 *     data: {
 *         active: true,
 *         bottleneckId: 'bn-2026-12-01-17',
 *         direction: EnyoGridOperatorLimitTypeEnum.Consumption,
 *         startIso: '2026-12-01T17:00:00+01:00',
 *         endIso: '2026-12-01T19:00:00+01:00',
 *         severity: EnyoGridBottleneckSeverityEnum.Medium,
 *         targetPowerW: 5000,
 *     },
 * };
 *
 * // Lifted again by the grid operator:
 * const disable = {...announce, id: 'a7d2…', data: {...announce.data, active: false}};
 * ```
 */
export interface EnyoDataBusGridOperatorGridBottleneckV1 extends EnyoDataBusMessage {
    type: 'message';
    message: EnyoDataBusMessageEnum.GridOperatorGridBottleneckV1;
    data: EnyoGridBottleneck & {
        /**
         * `true` announces or updates the bottleneck; `false` disables it — the
         * grid operator lifted it before its end.
         */
        active: boolean;
    };
}

/**
 * Command message to reset a charger appliance.
 * Sends a reset command to the specified charger, which performs a soft reset
 * restoring the charger to its initial configuration without a full power cycle.
 */
export interface EnyoDataBusResetChargerV1 extends EnyoDataBusMessage {
    type: 'message';
    message: EnyoDataBusMessageEnum.ResetChargerV1;
    /** ID of the charger appliance to reset */
    applianceId: string;
    data: {
        /** Optional reason why this command was issued */
        reason?: EnyoDataBusCommandReason;
    };
}

/**
 * Command message to reboot a charger appliance.
 * Sends a reboot command to the specified charger, which performs a full power cycle
 * including hardware restart of the charger.
 */
export interface EnyoDataBusRebootChargerV1 extends EnyoDataBusMessage {
    type: 'message';
    message: EnyoDataBusMessageEnum.RebootChargerV1;
    /** ID of the charger appliance to reboot */
    applianceId: string;
    data: {
        /** Optional reason why this command was issued */
        reason?: EnyoDataBusCommandReason;
    };
}

/**
 * Command message to request diagnostic logs from a charger appliance for a specific day.
 * The charger should upload its logs to the provided upload URL.
 */
export interface EnyoDataBusRequestChargerLogsV1 extends EnyoDataBusMessage {
    type: 'message';
    message: EnyoDataBusMessageEnum.RequestChargerLogsV1;
    /** ID of the charger appliance to request logs from */
    applianceId: string;
    data: {
        /** URL where the charger should upload its logs */
        uploadUrl: string;
        /** Optional date for which to retrieve logs (format: yyyy-mm-dd). If omitted, the charger should upload all available logs. */
        date?: string;
    };
}

/**
 * Enum representing the type of charging profile to clear.
 * Maps to OCPP charging profile purpose types.
 */
export enum EnyoChargingProfileTypeEnum {
    /** Maximum charging profile for the entire charge point */
    ChargePointMaxProfile = 'ChargePointMaxProfile',
    /** Default charging profile for transactions */
    TxDefaultProfile = 'TxDefaultProfile',
    /** Charging profile for a specific transaction */
    TxProfile = 'TxProfile',
}

/**
 * Command message to clear charging profiles from a charger appliance.
 * Instructs the charger to remove one or more charging profiles, optionally filtered by profile type.
 */
export interface EnyoDataBusClearChargingProfilesV1 extends EnyoDataBusMessage {
    type: 'message';
    message: EnyoDataBusMessageEnum.ClearChargingProfilesV1;
    /** ID of the charger appliance to clear charging profiles from */
    applianceId: string;
    data: {
        /** Optional charging profile type to clear. If omitted, all charging profiles are cleared. */
        profileType?: EnyoChargingProfileTypeEnum;
    };
}

/**
 * Overheating configuration for a single zone (room, buffer tank, or DHW).
 * Defines the temperature delta and duration for which the heatpump should overheat.
 */
export interface EnyoHeatpumpOverheatingConfig {
    /** Temperature delta in Kelvin to overheat above the current target temperature */
    deltaK: number;
    /** Duration in minutes for which the overheating should be applied */
    durationMinutes: number;
    /** Optional index of the heating circuit or DHW tank this config applies to */
    index?: number;
}

/**
 * Command message to instruct a heatpump to overheat one or more zones.
 *
 * Supports room overheating (via heating circuits), buffer tank overheating,
 * and domestic hot water (DHW) overheating, each with their own temperature delta and duration.
 *
 * @deprecated Use {@link EnyoDataBusHeatpumpControlV3}, which carries the
 * overheating as per-action requests inside a control session with a validity.
 */
export interface EnyoDataBusHeatpumpOverheatingV1 extends EnyoDataBusMessage {
    type: 'message';
    message: EnyoDataBusMessageEnum.HeatpumpOverheatingV1;
    /** ID of the heatpump appliance to overheat */
    applianceId: string;
    data: {
        /** Optional room overheating configuration for a heating circuit */
        room?: EnyoHeatpumpOverheatingConfig;
        /** Optional buffer tank overheating configuration */
        bufferTank?: EnyoHeatpumpOverheatingConfig;
        /** Optional domestic hot water overheating configuration */
        dhw?: EnyoHeatpumpOverheatingConfig;
        /** Optional reason why this command was issued */
        reason?: EnyoDataBusCommandReason;
    };
}

/**
 * Command message writing a measured room temperature into a heatpump that
 * uses it as an input for its room-temperature control.
 *
 * Only send it to heatpumps that declare
 * {@link EnyoHeatpumpApplianceAvailableFeaturesEnum.RoomTemperatureInput}.
 * Typically the energy manager forwards the readings of the temperature sensor
 * linked via {@link EnyoHeatpumpApplianceHeatingCircuit.roomTemperatureSensor},
 * re-sending whenever a new reading arrives and well before
 * {@link validForSeconds} runs out.
 *
 * The receiving integration should answer with an
 * {@link EnyoDataBusCommandAcknowledgeV1} message referencing this message's
 * `id`.
 *
 * @example
 * ```ts
 * const msg: EnyoDataBusSetHeatpumpRoomTemperatureV1 = {
 *     id: 'msg-1',
 *     type: 'message',
 *     message: EnyoDataBusMessageEnum.SetHeatpumpRoomTemperatureV1,
 *     source: EnyoSourceEnum.Device,
 *     applianceId: 'heatpump-1',
 *     timestampIso: new Date().toISOString(),
 *     data: {heatingCircuitIndex: 0, roomTemperatureC: 20.6, validForSeconds: 900},
 * };
 * ```
 */
export interface EnyoDataBusSetHeatpumpRoomTemperatureV1 extends EnyoDataBusMessage {
    type: 'message';
    message: EnyoDataBusMessageEnum.SetHeatpumpRoomTemperatureV1;
    /** ID of the heatpump appliance to write the room temperature into */
    applianceId: string;
    data: {
        /** Index of the heating circuit whose room this temperature belongs to */
        heatingCircuitIndex: number;
        /** Measured room temperature in Celsius */
        roomTemperatureC: number;
        /** ID of the temperature sensor appliance the reading comes from, if any */
        sourceApplianceId?: string;
        /** ID of the sensor within {@link sourceApplianceId}, if any */
        sourceSensorId?: string;
        /**
         * How long the reading may be used, in seconds. After that the
         * heatpump should fall back to its own behaviour (e.g. its internal
         * sensor or pure heating-curve control) unless a newer reading arrived.
         * Omit to leave the fallback to the heatpump.
         */
        validForSeconds?: number;
    };
}

/**
 * Command message shifting the heating curve of one heating circuit in
 * parallel — permanently, until the next such message.
 *
 * Only send it to heatpumps that declare
 * {@link EnyoHeatpumpApplianceAvailableFeaturesEnum.HeatingCurveOffset}.
 *
 * - **No expiry.** The offset holds until a new one arrives.
 * - `offsetK` is always **relative to the initial curve**
 *   ({@link EnyoHeatpumpApplianceHeatingCircuit.initialHeatingCurve}), never to
 *   the current one, so the message is idempotent and may be re-sent.
 * - `offsetK: 0` restores the initial curve exactly (including vendor-specific
 *   parameters) and then clears `initialHeatingCurve`.
 * - Vendors shift in different units (K of room temperature, steps, …). The
 *   integration converts and reports the effective shift in K of flow
 *   temperature in
 *   {@link EnyoHeatpumpApplianceHeatingCircuit.activeHeatingCurveOffsetK}.
 * - **Step grid.** When the circuit's range declares
 *   {@link EnyoHeatpumpHeatingCurveOffsetRange.stepK}, `offsetK` must be a
 *   multiple of it — round with `roundHeatingCurveOffsetToStep()`; anything
 *   else is answered `Rejected`.
 * - Runs alongside {@link EnyoDataBusHeatpumpControlV3} (boost) and
 *   {@link EnyoDataBusHeatpumpProgramSwitchV3} (eco): those act **on top** of
 *   the offset, which becomes the new base.
 *
 * The receiving integration answers with an
 * {@link EnyoDataBusCommandAcknowledgeV1}: `Accepted` only once the curve is
 * written, `Rejected` with a reason (e.g. outside
 * {@link EnyoHeatpumpApplianceHeatingCircuit.heatingCurveOffsetRangeK}, or the
 * device is in a manual mode), `NotSupported` without the feature.
 *
 * @example
 * ```ts
 * const msg: EnyoDataBusSetHeatpumpHeatingCurveOffsetV1 = {
 *     id: 'msg-1',
 *     type: 'message',
 *     message: EnyoDataBusMessageEnum.SetHeatpumpHeatingCurveOffsetV1,
 *     source: EnyoSourceEnum.Device,
 *     applianceId: 'heatpump-1',
 *     timestampIso: new Date().toISOString(),
 *     data: {heatingCircuitIndex: 0, offsetK: -1.5},
 * };
 * ```
 */
export interface EnyoDataBusSetHeatpumpHeatingCurveOffsetV1 extends EnyoDataBusMessage {
    type: 'message';
    message: EnyoDataBusMessageEnum.SetHeatpumpHeatingCurveOffsetV1;
    /** ID of the heatpump appliance whose heating curve is shifted */
    applianceId: string;
    data: {
        /** Index of the heating circuit whose curve is shifted */
        heatingCircuitIndex: number;
        /**
         * Shift in Kelvin of flow temperature, relative to the initial curve
         * ({@link EnyoHeatpumpApplianceHeatingCircuit.initialHeatingCurve}).
         * Negative lowers the curve. `0` restores the initial curve. A
         * multiple of {@link EnyoHeatpumpHeatingCurveOffsetRange.stepK} when
         * the circuit declares one.
         */
        offsetK: number;
        /** Optional reason why this command was issued */
        reason?: EnyoDataBusCommandReason;
    };
}

/**
 * Data bus message announcing available power for a heatpump appliance.
 * Used to inform the heatpump about how much power is available for consumption.
 */
/**
 * @deprecated Use {@link EnyoDataBusSetHeatpumpAvailablePowerV2} instead, which
 * adds optional purpose and power-source context to the announced envelope.
 */
export interface EnyoDataBusHeatpumpAvailablePowerAnnouncementV1 extends EnyoDataBusMessage {
    type: 'message';
    message: EnyoDataBusMessageEnum.HeatpumpAvailablePowerAnnouncementV1;
    /** ID of the heatpump appliance */
    applianceId: string;
    data: {
        /** Available power for the heatpump to use (in Watt) */
        powerW: number;
        /** Optional reason why this announcement was issued */
        reason?: EnyoDataBusCommandReason;
    };
}

/**
 * The intended purpose a heatpump should apply an announced available-power
 * envelope to. Lets the appliance decide how to spend the granted power (e.g.
 * boost domestic hot water vs. pre-heat the building).
 */
export enum EnyoHeatpumpControlPurposeEnum {
    /** Use the power for normal space (room) heating */
    RoomHeating = 'room-heating',
    /** Use the power to boost the domestic hot water tank */
    DomesticHotWaterBoost = 'domestic-hot-water-boost',
    /** Use the power to pre-heat ahead of an anticipated demand or price rise */
    PreHeating = 'pre-heating',
    /** Use the power to charge a heating buffer tank */
    BufferTankCharge = 'buffer-tank-charge',
    /** Use the power for space cooling (reversible heatpumps) */
    Cooling = 'cooling',
}

/**
 * Which heat source an announced available-power envelope is meant to be spent
 * on.
 *
 * The two sources are not interchangeable: a compressor moves several units of
 * heat per unit of electricity and its draw is worth shifting in time, while a
 * heating rod is resistive and returns roughly one. Granting PV surplus without
 * saying which to use lets an appliance dump it into the rod, which is the
 * worst available answer for the same Watts.
 *
 * Reported back through {@link EnyoDataBusHeatpumpValuesV1}'s
 * `compressorRunning` / `heatingRodRunning`, so a sender can see whether the
 * target was honoured.
 */
export enum EnyoHeatpumpHeatSourceEnum {
    /**
     * Spend the power on the compressor. The integrated heating rod should stay
     * off for the duration of this envelope.
     */
    Compressor = 'compressor',
    /**
     * Spend the power on the integrated heating rod — for example to absorb a
     * surplus the compressor's modulation band cannot take, or when the
     * compressor is unavailable.
     */
    HeatingRod = 'heating-rod',
    /**
     * Either source, or both at once. Explicitly permits bivalent operation,
     * where the rod runs alongside the compressor to meet demand the compressor
     * alone cannot.
     */
    Both = 'both',
}

/**
 * Where an announced available-power envelope is expected to originate from.
 * Used to give appliances (and analytics) insight into whether the granted
 * power is PV surplus, battery discharge, or grid import.
 */
export enum EnyoPowerSourceEnum {
    /** Power originates from PV production surplus */
    Pv = 'pv',
    /** Power originates from battery discharge */
    Battery = 'battery',
    /** Power originates from grid import */
    Grid = 'grid',
}

/**
 * Per-source breakdown of an announced available-power envelope. The sum of all
 * shares' {@link powerW} should equal the command's total `powerW`.
 */
export interface EnyoPowerSourceShare {
    /** The source this share of power comes from */
    source: EnyoPowerSourceEnum;
    /** The amount of power attributed to this source, in Watts (non-negative) */
    powerW: number;
}

/**
 * V2 command announcing the available / maximum active-power envelope (in
 * Watts) a heatpump may draw, together with optional context describing what
 * the power should be used for ({@link EnyoHeatpumpControlPurposeEnum}), how it
 * splits across targets ({@link EnyoAvailablePowerCommandData.targets}), and
 * where it comes from ({@link EnyoPowerSourceShare}). Supersedes the deprecated
 * {@link EnyoDataBusHeatpumpAvailablePowerAnnouncementV1}.
 *
 * The receiving integration should answer with an
 * {@link EnyoDataBusCommandAcknowledgeV1} message referencing this message's
 * `id`.
 */
/**
 * @deprecated Use {@link EnyoDataBusHeatpumpControlV3}, which carries the
 * power and its sources together with what to raise and until when.
 */
export interface EnyoDataBusSetHeatpumpAvailablePowerV2 extends EnyoDataBusMessage {
    type: 'message';
    message: EnyoDataBusMessageEnum.SetHeatpumpAvailablePowerV2;
    /** ID of the heatpump appliance this power envelope applies to */
    applianceId: string;
    data: EnyoAvailablePowerCommandData & {
        /**
         * What the heatpump should use the announced power for (e.g. DHW boost,
         * pre-heating). Advisory — the appliance may still apply its own logic.
         *
         * This names a single intent for the whole envelope, and covers intents
         * that are not a heat sink at all ({@link
         * EnyoHeatpumpControlPurposeEnum.PreHeating}). To instead split the
         * envelope across sinks — "1500 W for hot water, 800 W for the buffer
         * tank" — use {@link EnyoAvailablePowerCommandData.targets}. The two may
         * be sent together; they are separate vocabularies and neither is derived
         * from the other.
         */
        purpose?: EnyoHeatpumpControlPurposeEnum;
        /**
         * Which heat source the announced power should be spent on — the
         * compressor, the integrated heating rod, or either.
         *
         * Where {@link purpose} says *what for*, this says *with what*. Set it
         * when the distinction matters to the sender: PV surplus is normally
         * worth far more through the compressor, while a rod is the right sink
         * for a surplus the compressor cannot absorb.
         *
         * Omit to leave the choice to the appliance — omission is not the same
         * as {@link EnyoHeatpumpHeatSourceEnum.Both}, which actively permits
         * running the rod alongside the compressor.
         *
         * Advisory, like {@link purpose}: the appliance may override it when
         * safety or comfort requires, for example to run a legionella cycle or
         * a defrost that needs the rod.
         */
        desiredTarget?: EnyoHeatpumpHeatSourceEnum;
        /**
         * Optional breakdown of the announced envelope by source (PV / battery /
         * grid). When present, the shares should sum to {@link data.powerW}.
         */
        powerSources?: EnyoPowerSourceShare[];
    };
}

/**
 * What a {@link EnyoHeatpumpControlAction} raises.
 */
export enum EnyoHeatpumpControlTargetEnum {
    /** A domestic-hot-water zone ({@link EnyoHeatpumpApplianceMetadata.domesticHotWater}). */
    Dhw = 'dhw',
    /** A heating buffer tank ({@link EnyoHeatpumpApplianceMetadata.bufferTanks}). */
    BufferTank = 'buffer-tank',
    /** The room temperature of a heating circuit ({@link EnyoHeatpumpApplianceMetadata.heatingCircuits}). */
    Room = 'room',
}

/**
 * One thing a {@link EnyoDataBusHeatpumpControlV3} session asks the heatpump
 * to do: **heat this zone now**, raised above its current setpoint.
 *
 * "Now" is the point — the energy manager uses actions to pull heating into a
 * cheap or sunny period (e.g. night tariff 0–5 h, PV surplus at noon). An
 * action is answered `Accepted` only when the device will actually start
 * heating within the session. Many heatpumps (e.g. Stiebel Eltron, Nibe) have
 * no "start a charge" command, only a setpoint, and only start once the
 * temperature has fallen a hysteresis below it: there the integration must set
 * the setpoint to at least `currentTemperature + hysteresisK`
 * ({@link EnyoHeatpumpApplianceDomesticHotWater.hysteresisK},
 * {@link EnyoHeatpumpApplianceBufferTank.hysteresisK}), even if that is more
 * than `deltaK` asks for — `computeHeatpumpSetpointRaise` does the arithmetic.
 * If the maximum temperature makes that impossible, the action is `Rejected`,
 * never `Accepted` with nothing happening. What was actually written is
 * reported back in {@link EnyoCommandAcknowledgeActionResult}.
 *
 * Needs the matching overheating feature —
 * {@link EnyoHeatpumpApplianceAvailableFeaturesEnum.DomesticHotWaterOverheating},
 * {@link EnyoHeatpumpApplianceAvailableFeaturesEnum.BufferTankOverheating} or
 * {@link EnyoHeatpumpApplianceAvailableFeaturesEnum.RoomOverheating}; without
 * it the action is answered `NotSupported`.
 */
export interface EnyoHeatpumpControlAction {
    /** What to heat. */
    target: EnyoHeatpumpControlTargetEnum;
    /**
     * Index of the DHW zone, buffer tank or heating circuit, as in
     * {@link EnyoHeatpumpOverheatingConfig.index}. Omit for the first (or only) one.
     */
    index?: number;
    /**
     * How far to raise above the zone's current setpoint, in Kelvin. Positive;
     * the minimum the energy manager asks for — the integration may raise
     * further to make the device start (see above), and reports the effective
     * raise as `appliedDeltaK`.
     *
     * **For {@link EnyoHeatpumpControlTargetEnum.Room} always Kelvin of room
     * temperature**, whatever the circuit steers by
     * ({@link EnyoHeatpumpApplianceHeatingCircuit.heatingControlReference}). On
     * an outdoor-controlled circuit the integration translates it into a
     * heating-curve shift, on a room-controlled one into a higher room
     * setpoint. The energy manager never sends a curve shift. Above the
     * circuit's {@link EnyoHeatpumpApplianceHeatingCircuit.heatingCutoffOutdoorTemperatureC}
     * a room action cannot take effect and is `Rejected`.
     *
     * For {@link EnyoHeatpumpControlTargetEnum.Dhw} the result must stay within
     * the zone's {@link EnyoHeatpumpApplianceDomesticHotWater.maxTemperatureC}:
     * setpoint + `deltaK` <= `maxTemperatureC`, or the action is rejected.
     *
     * Optional in the message; an integration decides what an action without
     * it means for its device (e.g. "raise as far as useful") or rejects it.
     */
    deltaK?: number;
    /**
     * Which heat source the action may use. {@link EnyoHeatpumpHeatSourceEnum.HeatingRod}
     * and {@link EnyoHeatpumpHeatSourceEnum.Both} are only allowed when the
     * session's `powerSources` consist of PV alone — the heating rod runs on
     * PV surplus only — and need
     * {@link EnyoHeatpumpApplianceAvailableFeaturesEnum.HeatingRodControllable}.
     * Omit to leave the choice to the heatpump.
     */
    heatSource?: EnyoHeatpumpHeatSourceEnum;
}

/**
 * One heatpump control session: how much power the heatpump has
 * ({@link data.availablePowerW}), where it comes from
 * ({@link data.powerSources}), which zones to heat now ({@link data.actions})
 * and how long that holds ({@link data.validUntilIso}).
 *
 * The preferred way to control a heatpump. Send it only to heatpumps
 * declaring {@link EnyoHeatpumpApplianceAvailableFeaturesEnum.ControlV3}; for
 * all others use the deprecated {@link EnyoDataBusSetHeatpumpAvailablePowerV2}
 * and {@link EnyoDataBusHeatpumpOverheatingV1}. An integration without V3
 * support answers `NotSupported`.
 *
 * **Sessions and liveness.** The energy manager repeats the message about every
 * 10 s with the same {@link data.sessionId} and a fresh
 * {@link data.validUntilIso} (about 60 s ahead). A repeat with the same session
 * and the same actions only updates the power; a new session or changed
 * actions are applied anew. If no repeat arrives by `validUntilIso`, the
 * heatpump returns to its own behaviour. A message with no actions and no
 * `availablePowerW` ends the session;
 * {@link EnyoDataBusHeatpumpControlCancelV3} cancels a named session right
 * away.
 *
 * **Answer and progress.** The receiving integration answers with an
 * {@link EnyoDataBusCommandAcknowledgeV1} carrying one
 * {@link EnyoCommandAcknowledgeActionResult} per action in `actionResults`,
 * including the values it actually wrote. The top-level `answer` speaks for
 * the session: `Accepted` as soon as the power or at least one action is
 * accepted, `NotSupported` only when nothing is supported, otherwise
 * `Rejected`. How the actions then progress — waiting, running, completed,
 * aborted — follows in {@link EnyoDataBusHeatpumpControlStatusV3}.
 *
 * @example
 * ```ts
 * const msg: EnyoDataBusHeatpumpControlV3 = {
 *     id: 'msg-1',
 *     type: 'message',
 *     message: EnyoDataBusMessageEnum.HeatpumpControlV3,
 *     source: EnyoSourceEnum.Device,
 *     applianceId: 'heatpump-1',
 *     timestampIso: '2026-10-14T11:00:00.000Z',
 *     data: {
 *         sessionId: 'pv-surplus-2026-10-14T11:00',
 *         validUntilIso: '2026-10-14T11:01:00.000Z',
 *         availablePowerW: 2400,
 *         powerSources: [{source: EnyoPowerSourceEnum.Pv, powerW: 2400}],
 *         actions: [{target: EnyoHeatpumpControlTargetEnum.Dhw, index: 0, deltaK: 8}],
 *         reason: {type: EnyoDataBusCommandReasonTypeEnum.PvSurplusAvailable},
 *     },
 * };
 * ```
 */
export interface EnyoDataBusHeatpumpControlV3 extends EnyoDataBusMessage {
    type: 'message';
    message: EnyoDataBusMessageEnum.HeatpumpControlV3;
    /** ID of the heatpump appliance this session applies to. */
    applianceId: string;
    data: {
        /** Identifies the session; stays the same across every repeat of the same control. */
        sessionId: string;
        /**
         * The {@link EnyoDataBusHeatpumpFlexibilityAnnouncementV3.data.offerId}
         * this session answers, if it answers one. When set and the heatpump
         * holds a current offer, every action is checked against that offer:
         * its zone must be offered, its `deltaK` must not exceed the offered
         * `maxDeltaK`, and its `heatSource` must be among the offered ones.
         */
        offerId?: string;
        /**
         * ISO 8601 timestamp the session lapses at unless a newer message
         * arrives — liveness, not the planned end. The energy manager repeats
         * about every 10 s with this roughly 60 s ahead.
         */
        validUntilIso: string;
        /**
         * Power the heatpump may draw, in Watts. Heatpumps declaring
         * {@link EnyoHeatpumpApplianceAvailableFeaturesEnum.PvSurplusSignal}
         * take it as a PV surplus signal (e.g. Lambda register 102).
         */
        availablePowerW?: number;
        /** Breakdown of {@link availablePowerW} by source (PV / battery / grid); should sum to it. */
        powerSources?: EnyoPowerSourceShare[];
        /** Which zones to heat now. Empty together with no {@link availablePowerW} ends the session. */
        actions: EnyoHeatpumpControlAction[];
        /** Optional reason why this command was issued. */
        reason?: EnyoDataBusCommandReason;
    };
}

/**
 * Cancels one {@link EnyoDataBusHeatpumpControlV3} session right away.
 *
 * Without it, the energy manager can only stop repeating a session and wait
 * for `validUntilIso` to lapse (up to ~60 s), or send an empty
 * `HeatpumpControlV3`, which ends whatever session is current. This message
 * names the session it cancels, so it withdraws exactly that control — e.g.
 * because the forecast changed — without touching a newer session that has
 * replaced it in the meantime.
 *
 * The heatpump returns to its own behaviour for that session. Stop repeating
 * the session before sending this: a later `HeatpumpControlV3` with the same
 * `sessionId` starts it again.
 *
 * **Answer.** The receiving integration answers with an
 * {@link EnyoDataBusCommandAcknowledgeV1}. Cancelling is idempotent: `Accepted`
 * also when the session is no longer running (it lapsed, ended or was replaced)
 * — the requested state holds either way. `Rejected` only when the heatpump
 * could not withdraw a control it still holds; `NotSupported` from heatpumps
 * without {@link EnyoHeatpumpApplianceAvailableFeaturesEnum.ControlV3}.
 *
 * @example
 * ```ts
 * const msg: EnyoDataBusHeatpumpControlCancelV3 = {
 *     id: 'msg-2',
 *     type: 'message',
 *     message: EnyoDataBusMessageEnum.HeatpumpControlCancelV3,
 *     source: EnyoSourceEnum.Device,
 *     applianceId: 'heatpump-1',
 *     timestampIso: '2026-10-14T10:30:00.000Z',
 *     data: {sessionId: 'night-tariff-2026-10-15'},
 * };
 * ```
 */
export interface EnyoDataBusHeatpumpControlCancelV3 extends EnyoDataBusMessage {
    type: 'message';
    message: EnyoDataBusMessageEnum.HeatpumpControlCancelV3;
    /** ID of the heatpump appliance whose session is cancelled. */
    applianceId: string;
    data: {
        /** The `sessionId` of the {@link EnyoDataBusHeatpumpControlV3} session to cancel. */
        sessionId: string;
        /** Optional reason why the session is cancelled. */
        reason?: EnyoDataBusCommandReason;
    };
}

/**
 * Where one action of a {@link EnyoDataBusHeatpumpControlV3} session stands.
 */
export enum EnyoHeatpumpControlActionStateEnum {
    /**
     * Accepted and written, but the device is not heating yet — e.g. a
     * compressor minimum off-time, a defrost, or another zone being served
     * first. Say why in {@link EnyoHeatpumpControlActionStatus.reason}.
     */
    Waiting = 'waiting',
    /** The device is heating the zone. */
    Running = 'running',
    /** The zone reached the target the action set. */
    Completed = 'completed',
    /**
     * The device stopped or refused the action before reaching the target —
     * e.g. an error, a safety cut-out, or the outdoor temperature crossing the
     * heating cut-off. Say why in {@link EnyoHeatpumpControlActionStatus.reason}.
     */
    Aborted = 'aborted',
}

/**
 * The progress of one action, carried by {@link EnyoDataBusHeatpumpControlStatusV3}.
 */
export interface EnyoHeatpumpControlActionStatus {
    /** The action's target — matches {@link EnyoHeatpumpControlAction.target}. */
    target: EnyoHeatpumpControlTargetEnum;
    /** The action's zone index — matches {@link EnyoHeatpumpControlAction.index}. */
    index?: number;
    /** Where the action stands. */
    state: EnyoHeatpumpControlActionStateEnum;
    /** The zone's measured temperature now, in °C. */
    currentTemperatureC?: number;
    /** The setpoint written for the action, in °C — as in {@link EnyoCommandAcknowledgeActionResult.appliedTargetTemperatureC}. */
    appliedTargetTemperatureC?: number;
    /** ISO 8601 timestamp the device started heating for the action. */
    startedAtIso?: string;
    /** ISO 8601 timestamp the action completed or was aborted. */
    endedAtIso?: string;
    /** Why the action is waiting or was aborted, in plain words (e.g. "defrost"). */
    reason?: string;
}

/**
 * A heatpump integration reports how the actions of a
 * {@link EnyoDataBusHeatpumpControlV3} session are progressing.
 *
 * The acknowledgment only says whether a control was accepted. Especially on
 * setpoint-only heatpumps, accepted is not yet heating: this message says when
 * the device actually starts (`Running`), when a zone is done (`Completed`) —
 * so the energy manager can end the session early — and when it is held up
 * (`Waiting`) or gave up (`Aborted`), so the energy manager can re-plan.
 *
 * Sent by integrations declaring
 * {@link EnyoHeatpumpApplianceAvailableFeaturesEnum.ControlV3} whenever an
 * action's state changes, and once more when the session ends. Each message
 * carries every action of the session. Advisory: all actions completed does
 * not end the session — that stays the energy manager's decision.
 *
 * @example
 * ```ts
 * const msg: EnyoDataBusHeatpumpControlStatusV3 = {
 *     id: 'msg-4',
 *     type: 'message',
 *     message: EnyoDataBusMessageEnum.HeatpumpControlStatusV3,
 *     source: EnyoSourceEnum.Device,
 *     applianceId: 'heatpump-1',
 *     timestampIso: '2026-10-15T00:02:00.000Z',
 *     data: {
 *         sessionId: 'night-tariff-2026-10-15',
 *         actions: [{
 *             target: EnyoHeatpumpControlTargetEnum.Dhw,
 *             index: 0,
 *             state: EnyoHeatpumpControlActionStateEnum.Running,
 *             currentTemperatureC: 46.5,
 *             appliedTargetTemperatureC: 55,
 *             startedAtIso: '2026-10-15T00:02:00.000Z',
 *         }],
 *     },
 * };
 * ```
 */
export interface EnyoDataBusHeatpumpControlStatusV3 extends EnyoDataBusMessage {
    type: 'message';
    message: EnyoDataBusMessageEnum.HeatpumpControlStatusV3;
    /** ID of the heatpump appliance the session runs on. */
    applianceId: string;
    data: {
        /** The `sessionId` of the {@link EnyoDataBusHeatpumpControlV3} session reported on. */
        sessionId: string;
        /** One entry per action of the session. */
        actions: EnyoHeatpumpControlActionStatus[];
    };
}

/**
 * Switches one heating circuit or DHW zone to its comfort or eco setpoint,
 * regardless of its time program, or back to the program — e.g. eco while
 * electricity is expensive, comfort while there is PV surplus.
 *
 * The temperatures are the user's own
 * ({@link EnyoHeatpumpApplianceHeatingCircuit.programModeTemperaturesC}): the
 * energy manager chooses only *which* of them applies. Send it only to
 * heatpumps declaring
 * {@link EnyoHeatpumpApplianceAvailableFeaturesEnum.ProgramSwitch}, and only
 * with a mode the zone lists in `supportedProgramModes`.
 *
 * **One zone per message.** To switch several zones, send one message each.
 *
 * **Ending and safety net.** `mode: Program` ends a switch; it is idempotent.
 * A switch to `Comfort` or `Eco` needs {@link data.untilIso}, at most
 * {@link HEATPUMP_PROGRAM_SWITCH_MAX_MINUTES} minutes ahead: when it passes
 * without a newer message, the zone returns to its program by itself. While
 * the switch should hold, the energy manager re-sends it about every 15 min
 * with a fresh `untilIso`. So if the energy manager or the app restarts, a
 * zone is back on its program after at most that long.
 *
 * **Price-driven eco needs the owner's consent.** Switch a zone to eco because
 * electricity is expensive only while the general setting
 * {@link EnergyManagerSettingValues.heatpumpEcoModeInExpensiveTimes} (and
 * {@link EnergyManagerSettingValues.heatpumpControl}) is `true`.
 *
 * **Together with {@link EnyoDataBusHeatpumpControlV3}.** The two run side by
 * side. The mode sets the base and an action raises above it: eco at 20 °C
 * plus a room action of +1 K gives 21 °C.
 *
 * **Short changes only.** A switch is for changes of minutes to hours (eco in
 * the expensive hours of a dynamic tariff, comfort on PV surplus). A lasting
 * change to the schedule (a removed night setback, fixed high-price windows)
 * is written into the device's program with
 * {@link EnyoDataBusSetHeatpumpTimeProgramV1} instead. Because a switch is
 * re-sent about every 15 minutes while it holds, integrations with a
 * rate-limited control path (e.g. a vendor cloud with a daily request quota)
 * should not declare `ProgramSwitch` and offer `TimeProgramSchedule`
 * instead.
 *
 * **Answer.** The receiving integration answers with an
 * {@link EnyoDataBusCommandAcknowledgeV1}: `Accepted` once the mode is
 * written, `Rejected` with a reason when the zone cannot be switched right
 * now (e.g. the user put the heatpump into a manual mode), `NotSupported` for
 * heatpumps without the feature or zones that do not list the mode.
 *
 * @example
 * ```ts
 * const msg: EnyoDataBusHeatpumpProgramSwitchV3 = {
 *     id: 'msg-5',
 *     type: 'message',
 *     message: EnyoDataBusMessageEnum.HeatpumpProgramSwitchV3,
 *     source: EnyoSourceEnum.Device,
 *     applianceId: 'heatpump-1',
 *     timestampIso: '2026-10-18T17:00:00.000Z',
 *     data: {
 *         target: EnyoHeatpumpControlTargetEnum.Room,
 *         index: 0,
 *         mode: EnyoHeatpumpProgramModeEnum.Eco,
 *         untilIso: '2026-10-18T17:30:00.000Z',
 *         reason: {type: EnyoDataBusCommandReasonTypeEnum.ElectricityPriceAboveThreshold},
 *     },
 * };
 * ```
 */
export interface EnyoDataBusHeatpumpProgramSwitchV3 extends EnyoDataBusMessage {
    type: 'message';
    message: EnyoDataBusMessageEnum.HeatpumpProgramSwitchV3;
    /** ID of the heatpump appliance whose zone is switched. */
    applianceId: string;
    data: {
        /** The kind of zone: a heating circuit's room or a DHW zone. */
        target: EnyoHeatpumpControlTargetEnum.Room | EnyoHeatpumpControlTargetEnum.Dhw;
        /**
         * Index of the heating circuit or DHW zone, as in
         * {@link EnyoHeatpumpApplianceHeatingCircuit.index}. Omit for the first
         * (or only) one.
         */
        index?: number;
        /** The mode to switch to; {@link EnyoHeatpumpProgramModeEnum.Program} ends the switch. */
        mode: EnyoHeatpumpProgramModeEnum;
        /**
         * ISO 8601 timestamp the zone returns to its program at, unless a newer
         * message arrives. Required for `Comfort` and `Eco`, at most
         * {@link HEATPUMP_PROGRAM_SWITCH_MAX_MINUTES} minutes ahead; ignored
         * for `Program`.
         */
        untilIso?: string;
        /** Why the zone is switched, e.g. `electricity-price-above-threshold` or `pv-surplus-available`. */
        reason?: EnyoDataBusCommandReason;
    };
}

/**
 * How the heatpump heats while the customer is away, as sent in
 * {@link EnyoDataBusVacationStartedV1} (`data.heatpump.heating.mode`). The
 * energy manager picks it from the customer's choice
 * ({@link EnyoVacation.heatpump})
 * and the vacation features the heatpump declares.
 */
export enum EnyoVacationHeatingEnum {
    /**
     * Keep the house from freezing — the device's own frost protection
     * (≈ {@link VACATION_FROST_PROTECTION_C}). Only for heatpumps declaring
     * {@link EnyoHeatpumpApplianceAvailableFeaturesEnum.VacationFrostProtection}.
     */
    FrostProtection = 'frost-protection',
    /**
     * Hold the rooms at `targetTemperatureC`. Only for heatpumps declaring
     * {@link EnyoHeatpumpApplianceAvailableFeaturesEnum.VacationLowered}, with
     * a target inside {@link EnyoHeatpumpApplianceMetadata.vacationLoweredRangeC}.
     */
    Lowered = 'lowered',
}

/**
 * The customer is away ({@link EnergyAppVacations}): what the appliance should
 * do right now, nested by appliance type (`heatpump`, `battery`). The
 * integration decides how to realise it — ideally with the device's own
 * holiday / absence mode, written with `returnIso` as its end.
 *
 * Send the `heatpump` part only to heatpumps declaring at least one of
 * {@link EnyoHeatpumpApplianceAvailableFeaturesEnum.VacationFrostProtection},
 * {@link EnyoHeatpumpApplianceAvailableFeaturesEnum.VacationLowered} or
 * {@link EnyoHeatpumpApplianceAvailableFeaturesEnum.VacationHotWaterPause};
 * other heatpumps get the eco fallback via
 * {@link EnyoDataBusHeatpumpProgramSwitchV3}.
 *
 * - **Idempotent; re-sent.** The energy manager re-sends it whenever the
 *   wanted state changes — e.g. heating resumes ahead of the return while hot
 *   water is still paused, so it is re-sent without `heatpump.heating` — and
 *   at least hourly. Each message describes the complete wanted state: what it
 *   leaves out runs as usual.
 * - **Ends by itself.** `returnIso` is the safety net: end everything by then
 *   on your own if no {@link EnyoDataBusVacationStoppedV1} arrives, e.g.
 *   because the energy manager stopped. Pre-heating for the return stays with
 *   the energy manager.
 * - **Precedence.** While a vacation heating state is active the energy manager
 *   sends no {@link EnyoDataBusHeatpumpProgramSwitchV3} and no
 *   {@link EnyoDataBusHeatpumpControlV3} room action for the heatpump; while
 *   `heatpump.domesticHotWater.pause` is set, no hot water boosts.
 *
 * **Answer.** The receiving integration answers with an
 * {@link EnyoDataBusCommandAcknowledgeV1}: `Accepted` once the state is
 * written, `Rejected` with a reason when it cannot be written right now (e.g.
 * the user put the heatpump into a manual mode), `NotSupported` when the
 * heatpump lacks the feature for the requested `heatpump.heating` mode or
 * `heatpump.domesticHotWater.pause`, or a lowered target lies outside its
 * `vacationLoweredRangeC`.
 *
 * @example
 * ```ts
 * const msg: EnyoDataBusVacationStartedV1 = {
 *     id: 'msg-6',
 *     type: 'message',
 *     message: EnyoDataBusMessageEnum.VacationStartedV1,
 *     source: EnyoSourceEnum.Device,
 *     applianceId: 'heatpump-1',
 *     timestampIso: '2026-12-01T08:00:00.000Z',
 *     data: {
 *         vacationId: 'vacation-1',
 *         returnIso: '2026-12-14T18:00:00.000Z',
 *         heatpump: {
 *             heating: {mode: EnyoVacationHeatingEnum.FrostProtection, targetTemperatureC: VACATION_FROST_PROTECTION_C},
 *             domesticHotWater: {pause: true},
 *         },
 *         reason: {type: EnyoDataBusCommandReasonTypeEnum.UserRequest},
 *     },
 * };
 * ```
 */
export interface EnyoDataBusVacationStartedV1 extends EnyoDataBusMessage {
    type: 'message';
    message: EnyoDataBusMessageEnum.VacationStartedV1;
    /** ID of the appliance the vacation applies to. */
    applianceId: string;
    data: {
        /** ID of the absence, as in {@link EnyoVacation.id}. */
        vacationId: string;
        /**
         * ISO 8601 timestamp of the customer's planned return — end everything
         * by then on your own if no {@link EnyoDataBusVacationStoppedV1}
         * arrives.
         */
        returnIso: string;
        /** What the heatpump should do while away. Absent: run as usual. */
        heatpump?: {
            /**
             * Heating while away. Absent: heat as usual — also when heating has
             * already resumed for the return.
             */
            heating?: {
                /** How to heat while away. */
                mode: EnyoVacationHeatingEnum;
                /**
                 * Room temperature in °C to hold: the frost protection
                 * temperature for {@link EnyoVacationHeatingEnum.FrostProtection},
                 * the customer's lowered temperature for
                 * {@link EnyoVacationHeatingEnum.Lowered}.
                 */
                targetTemperatureC: number;
            };
            /** Domestic hot water while away. Absent or `pause: false`: hot water as usual. */
            domesticHotWater?: {
                /** Do not reheat domestic hot water. Legionella protection keeps running. */
                pause: boolean;
            };
        };
        /**
         * For battery integrations with their own vacation handling; the enyo
         * energy manager steers batteries itself and does not send this today.
         */
        battery?: {
            /** Whether the battery may serve the grid while away (charge at cheap prices, feed in surplus). */
            gridServing: boolean;
            /** State of charge in % the battery holds at least at {@link returnIso}. */
            minSocAtReturnPercent: number;
        };
        /** Why, e.g. `user-request` for the customer's vacation. */
        reason?: EnyoDataBusCommandReason;
    };
}

/**
 * The vacation is over — the customer returned, returned early or removed the
 * absence: restore everything a {@link EnyoDataBusVacationStartedV1} changed,
 * so the heatpump follows its own time program again.
 *
 * **Answer.** An {@link EnyoDataBusCommandAcknowledgeV1}. It must be accepted
 * even when nothing runs; `Rejected` only when the device cannot be restored
 * right now.
 *
 * @example
 * ```ts
 * const msg: EnyoDataBusVacationStoppedV1 = {
 *     id: 'msg-7',
 *     type: 'message',
 *     message: EnyoDataBusMessageEnum.VacationStoppedV1,
 *     source: EnyoSourceEnum.Device,
 *     applianceId: 'heatpump-1',
 *     timestampIso: '2026-12-14T15:00:00.000Z',
 *     data: {vacationId: 'vacation-1', reason: {type: EnyoDataBusCommandReasonTypeEnum.UserRequest}},
 * };
 * ```
 */
export interface EnyoDataBusVacationStoppedV1 extends EnyoDataBusMessage {
    type: 'message';
    message: EnyoDataBusMessageEnum.VacationStoppedV1;
    /** ID of the heatpump appliance the vacation applied to. */
    applianceId: string;
    data: {
        /** ID of the absence that is over, as in {@link EnyoVacation.id}. */
        vacationId: string;
        /** Why, e.g. `user-request` for a return or removal. */
        reason?: EnyoDataBusCommandReason;
    };
}

/**
 * Moves the weekly legionella program of a heat pump's domestic-hot-water zone
 * or of a heating rod to another slot — or, with `restored`, puts the owner's
 * slot back. The device runs the program itself at the written slot; the
 * energy manager never starts or stops a run, and never changes the
 * temperature.
 *
 * Sent only to appliances declaring `LegionellaSchedule`
 * ({@link EnyoHeatpumpApplianceAvailableFeaturesEnum.LegionellaSchedule},
 * {@link EnyoHeatingRodApplianceAvailableFeaturesEnum.LegionellaSchedule}), by
 * an energy manager declaring
 * {@link EnergyManagerFeatureEnum.LegionellaProgram}: in
 * {@link EnyoHeatpumpControlModeEnum.Auto} on its own, in
 * {@link EnyoHeatpumpControlModeEnum.Recommend} once the customer accepted a
 * `LegionellaProgramShift` recommendation that the energy manager carries out.
 *
 * - **Written into the device.** Write {@link EnyoLegionellaSlot | slot} as the
 *   program's start, so the run happens even when the app or the energy
 *   manager is not running. Keep
 *   {@link EnyoLegionellaProgramMetadata.ownerSlot} as it is.
 * - **Idempotent.** The same slot again is not an error; answer `Accepted`.
 * - **Never skip a week.** The energy manager sends a slot whose next run
 *   (`nextRunIso`) lies in the future and, when the device reports
 *   `lastCompletedIso`, at most {@link LEGIONELLA_PROGRAM_MAX_GAP_HOURS} after
 *   it.
 * - **In time.** A move is sent at least
 *   {@link LEGIONELLA_PROGRAM_MIN_LEAD_MINUTES} before the owner's run it
 *   replaces (`ownerRunIso`). Once the owner's run of a week has passed, the
 *   energy manager does not move that week — a later slot would run twice.
 *   Compute both timestamps with {@link nextLegionellaRunIso}.
 * - **Remembered.** After an `Accepted` answer
 *   `HeatpumpIntegrationEnergyApp` stores the slot as
 *   {@link EnyoLegionellaProgramMetadata.energyManagerSlot} (cleared on
 *   `restored`), so a later change by the owner can be told apart — see
 *   {@link reconcileLegionellaProgram}. A heating rod app does that itself.
 * - **Restore.** After a one-time move the energy manager sends the owner's
 *   slot with `restored: true`. Also when the area goes back to `Off`.
 * - **Precedence.** The legionella run wins over a hot water pause
 *   ({@link EnyoDataBusVacationStartedV1}) and over eco.
 *
 * **Answer.** An {@link EnyoDataBusCommandAcknowledgeV1}: `Accepted` once the
 * slot is written; `Rejected` for malformed data, a next run in the past or too
 * far away, or when the device cannot be written right now; `NotSupported`
 * when the appliance lacks the feature, the zone reports no program, or the
 * slot changes what the device cannot (`TimeOnly` and another weekday, off the
 * `granularityMinutes` grid). Check it with
 * {@link validateHeatpumpLegionellaSchedule} /
 * {@link validateHeatingRodLegionellaSchedule}; `HeatpumpIntegrationEnergyApp`
 * does that before it calls `handleLegionellaSchedule`.
 *
 * @example
 * ```ts
 * // Move this week's run from Saturday 01:00 to Saturday 13:00 — sun expected:
 * const msg: EnyoDataBusSetLegionellaScheduleV1 = {
 *     id: 'msg-8',
 *     type: 'message',
 *     message: EnyoDataBusMessageEnum.SetLegionellaScheduleV1,
 *     source: EnyoSourceEnum.Device,
 *     applianceId: 'heatpump-1',
 *     timestampIso: '2026-11-27T18:00:00.000Z',
 *     data: {
 *         domesticHotWaterIndex: 0,
 *         slot: {dayOfWeek: 6, timeOfDay: '13:00'},
 *         nextRunIso: '2026-11-28T13:00:00+01:00',
 *         ownerRunIso: '2026-11-28T01:00:00+01:00',
 *         reason: {
 *             type: EnyoDataBusCommandReasonTypeEnum.PvSurplusAvailable,
 *             category: EnyoDataBusCommandReasonCategoryEnum.PvSurplus,
 *             context: {
 *                 deviceSetting: {
 *                     setting: EnyoDeviceSettingEnum.HygieneProgramStart,
 *                     ownerValue: '2026-11-28T01:00:00+01:00',
 *                     appliedValue: '2026-11-28T13:00:00+01:00',
 *                 },
 *             },
 *         },
 *     },
 * };
 * ```
 */
export interface EnyoDataBusSetLegionellaScheduleV1 extends EnyoDataBusMessage {
    type: 'message';
    message: EnyoDataBusMessageEnum.SetLegionellaScheduleV1;
    /** ID of the heat pump or heating rod appliance. */
    applianceId: string;
    data: {
        /**
         * {@link EnyoHeatpumpApplianceDomesticHotWater.index} of the heat
         * pump's zone. Omit for a heating rod, and for the first (or only)
         * zone of a heat pump.
         */
        domesticHotWaterIndex?: number;
        /** The slot to write: weekday and local time of the weekly start. */
        slot: EnyoLegionellaSlot;
        /**
         * When the next run starts with this slot, ISO 8601 — the absolute
         * time {@link slot} stands for, so integration and energy manager can
         * check it without knowing the site's timezone.
         */
        nextRunIso: string;
        /**
         * The owner's run this move replaces, ISO 8601 — the next occurrence
         * of {@link EnyoLegionellaProgramMetadata.ownerSlot} that
         * {@link nextRunIso} stands in for. A move must arrive at least
         * {@link LEGIONELLA_PROGRAM_MIN_LEAD_MINUTES} before it. With
         * `restored` it is the owner's next run and equals {@link nextRunIso}.
         */
        ownerRunIso: string;
        /**
         * `true` when this puts the owner's slot back
         * ({@link EnyoLegionellaProgramMetadata.ownerSlot}); {@link slot} then
         * equals it.
         */
        restored?: boolean;
        /**
         * Why — typically with a
         * {@link EnyoDataBusCommandReasonDeviceSettingContext} for
         * {@link EnyoDeviceSettingEnum.HygieneProgramStart}.
         */
        reason?: EnyoDataBusCommandReason;
    };
}

/**
 * Writes the weekly time program of a heat pump's heating circuit or
 * domestic-hot-water zone into the device — or, with `restored`, puts the
 * owner's own program back.
 *
 * A general-purpose command, not tied to one feature of the energy manager:
 * every lasting change to a zone's weekly schedule goes through it. The night
 * setback removal ({@link EnyoHeatpumpNightSetbackHoldEnum.TimeProgram}) is
 * one user; others are an eco window in fixed expensive hours or a DHW
 * charge window moved to cheap or sunny hours.
 *
 * **Sent by the energy manager to the heat pump integration**, only to heat
 * pumps declaring
 * {@link EnyoHeatpumpApplianceAvailableFeaturesEnum.TimeProgramSchedule} and
 * only for a zone that reports its
 * {@link EnyoHeatpumpApplianceHeatingCircuit.timeProgram} /
 * {@link EnyoHeatpumpApplianceDomesticHotWater.timeProgram}.
 *
 * - **Lasting changes.** Use it for changes that should hold for days or
 *   longer: the same program for the whole day (a removed night setback, see
 *   {@link EnyoHeatpumpNightSetbackHoldEnum.TimeProgram}), `Reduced`
 *   periods in fixed expensive windows of a time-variable tariff, or a DHW
 *   zone's charge window moved to cheap or sunny hours. For short
 *   changes — eco in the expensive hours of a dynamic tariff, comfort on PV
 *   surplus — {@link EnyoDataBusHeatpumpProgramSwitchV3} stays the tool: it
 *   ends by itself and needs no restore.
 * - **Written into the device.** The app writes the program into the
 *   device's own time program, so it holds even when the app or the energy
 *   manager is not running. It replaces the zone's whole program
 *   (`defaultLevel`, `periods` and, when given and writable,
 *   `levelTemperaturesC`).
 * - **Idempotent.** The same program again is not an error; answer
 *   `Accepted`.
 * - **Reported back.** Once written, the app reports the new program as the
 *   zone's `timeProgram` (read back from the device where it can), so the
 *   energy manager and the app see what the device now runs.
 * - **The owner's program stays with the energy manager.** The device keeps
 *   only one program, so the energy manager remembers the owner's program
 *   before its first write and sends it back with `restored: true` when its
 *   change ends, with the zone's current `levelTemperaturesC`. It compares
 *   only the schedule ({@link heatpumpTimeProgramSchedulesEqual}): a reported
 *   schedule equal to the written one means the write is in effect; equal to
 *   the owner's (or a reading older than the write) means it has not arrived
 *   yet — never an owner change; equal to neither means the owner changed the
 *   program on the device, so the energy manager ends its change and writes
 *   nothing back. A changed setpoint alone is not a program change.
 * - **Within the device's limits.** The program fits the zone's
 *   {@link EnyoHeatpumpTimeProgram.writeLimits} (periods per day, time grid,
 *   levels, writable level setpoints).
 *
 * **Answer.** An {@link EnyoDataBusCommandAcknowledgeV1}: `Accepted` once the
 * program is written; `Rejected` for malformed data or when the device cannot
 * be written right now; `NotSupported` when the heat pump lacks the feature,
 * the zone is unknown or reports no program, or the program lies outside the
 * zone's `writeLimits`. Check it with
 * {@link validateHeatpumpTimeProgramSchedule}; `HeatpumpIntegrationEnergyApp`
 * does that before it calls `handleTimeProgramSchedule`.
 *
 * @example
 * ```ts
 * // Take out the night setback of circuit 0: comfort around the clock.
 * const msg: EnyoDataBusSetHeatpumpTimeProgramV1 = {
 *     id: 'msg-9',
 *     type: 'message',
 *     message: EnyoDataBusMessageEnum.SetHeatpumpTimeProgramV1,
 *     source: EnyoSourceEnum.Device,
 *     applianceId: 'heatpump-1',
 *     timestampIso: '2026-12-17T06:00:00.000Z',
 *     data: {
 *         target: EnyoHeatpumpControlTargetEnum.Room,
 *         index: 0,
 *         timeProgram: {
 *             defaultLevel: EnyoHeatpumpTimeProgramLevelEnum.Comfort,
 *             periods: [],
 *             levelTemperaturesC: {Comfort: 20, Reduced: 16},
 *         },
 *         reason: {type: EnyoDataBusCommandReasonTypeEnum.UserRequest},
 *     },
 * };
 * ```
 */
export interface EnyoDataBusSetHeatpumpTimeProgramV1 extends EnyoDataBusMessage {
    type: 'message';
    message: EnyoDataBusMessageEnum.SetHeatpumpTimeProgramV1;
    /** ID of the heat pump appliance whose zone is written. */
    applianceId: string;
    data: {
        /** The kind of zone: a heating circuit's room or a DHW zone. */
        target: EnyoHeatpumpControlTargetEnum.Room | EnyoHeatpumpControlTargetEnum.Dhw;
        /**
         * Index of the heating circuit or DHW zone, as in
         * {@link EnyoHeatpumpApplianceHeatingCircuit.index} /
         * {@link EnyoHeatpumpApplianceDomesticHotWater.index}. Omit for the
         * first (or only) one.
         */
        index?: number;
        /**
         * The program to write: it replaces the zone's `defaultLevel` and
         * `periods`, and its `levelTemperaturesC` when given. Without
         * `levelTemperaturesC` the device keeps its setpoints per level.
         */
        timeProgram: Pick<EnyoHeatpumpTimeProgram, 'defaultLevel' | 'periods' | 'levelTemperaturesC'>;
        /**
         * `true` when this puts the owner's own program back — the one the
         * zone reported before the energy manager's first write.
         */
        restored?: boolean;
        /** Why, e.g. {@link EnyoDataBusCommandReasonTypeEnum.UserRequest} for an accepted recommendation. */
        reason?: EnyoDataBusCommandReason;
    };
}

/**
 * A heat pump (per hot water zone) or heating rod reports one run of its
 * legionella program. **Optional:** only appliances declaring
 * `LegionellaRunStatus`
 * ({@link EnyoHeatpumpApplianceAvailableFeaturesEnum.LegionellaRunStatus},
 * {@link EnyoHeatingRodApplianceAvailableFeaturesEnum.LegionellaRunStatus})
 * send it. Without it, the energy manager assumes a run is done
 * `estimatedDurationMinutes` after `nextRunIso`.
 *
 * Sent by the integration to the energy manager and the host:
 * - the energy manager puts the owner's slot back on
 *   {@link EnyoLegionellaRunStateEnum.Completed} or
 *   {@link EnyoLegionellaRunStateEnum.Failed}, and ends a
 *   `LegionellaProgramShift` recommendation as completed or aborted;
 * - the host shows the next run, whether the energy manager moved it, and its
 *   outcome — also in `Auto`, where no recommendation exists.
 *
 * Send it on every state change, and `Scheduled` again whenever the slot
 * changes. It is not a command: nobody acknowledges it. A device that cannot
 * tell a run apart from normal heating can use {@link LegionellaRunDetector}.
 * Build it with {@link buildLegionellaStatusMessage} (or
 * `HeatpumpIntegrationEnergyApp.publishLegionellaStatus`) and check it with
 * {@link validateLegionellaStatusMessage}.
 *
 * @example
 * ```ts
 * const msg: EnyoDataBusLegionellaStatusV1 = {
 *     id: 'msg-9',
 *     type: 'message',
 *     message: EnyoDataBusMessageEnum.LegionellaStatusV1,
 *     source: EnyoSourceEnum.Device,
 *     applianceId: 'heatpump-1',
 *     timestampIso: '2026-11-28T13:20:00.000Z',
 *     data: {
 *         domesticHotWaterIndex: 0,
 *         state: EnyoLegionellaRunStateEnum.Completed,
 *         slot: {dayOfWeek: 6, timeOfDay: '13:00'},
 *         movedByEnergyManager: true,
 *         startedIso: '2026-11-28T12:00:00.000Z',
 *         completedIso: '2026-11-28T13:20:00.000Z',
 *         reachedTemperatureC: 61,
 *     },
 * };
 * ```
 */
export interface EnyoDataBusLegionellaStatusV1 extends EnyoDataBusMessage {
    type: 'message';
    message: EnyoDataBusMessageEnum.LegionellaStatusV1;
    /** ID of the heat pump or heating rod appliance. */
    applianceId: string;
    data: {
        /** The heat pump's hot water zone; omitted for a heating rod and the first zone. */
        domesticHotWaterIndex?: number;
        /** Where the run stands. */
        state: EnyoLegionellaRunStateEnum;
        /** The slot this run belongs to. */
        slot: EnyoLegionellaSlot;
        /**
         * `true` when {@link slot} is one the energy manager wrote
         * ({@link EnyoLegionellaProgramMetadata.energyManagerSlot}), `false`
         * for the owner's own slot.
         */
        movedByEnergyManager: boolean;
        /** When the run starts, ISO 8601. Required for `Scheduled`. */
        nextRunIso?: string;
        /** When heating for the run started, ISO 8601. Required for `Running`, `Completed`, `Failed`. */
        startedIso?: string;
        /** When the target had been held long enough, ISO 8601. Required for `Completed`. */
        completedIso?: string;
        /** The highest tank temperature of the run, in °C, when measured. */
        reachedTemperatureC?: number;
        /** Why the run failed, e.g. `60 °C not reached within 3 h`. Required for `Failed`. */
        failureReason?: string;
    };
}

/**
 * One heat source a {@link EnyoHeatpumpFlexibilityOption} can be raised with,
 * and the power it would draw.
 */
export interface EnyoHeatpumpFlexibilityHeatSource {
    /**
     * The compressor or the heating rod. Offer them as separate entries — their
     * power profiles differ (a modulating compressor vs. a usually fixed-power
     * rod), and the energy manager picks one per control action. A heating rod
     * needs {@link EnyoHeatpumpApplianceAvailableFeaturesEnum.HeatingRodControllable}
     * and is only ever run on PV surplus.
     */
    heatSource: EnyoHeatpumpHeatSourceEnum.Compressor | EnyoHeatpumpHeatSourceEnum.HeatingRod;
    /** Electrical power band this source would draw, in Watts. A fixed-power rod states min = max. */
    power: EnyoFlexibilityPowerBand;
    /**
     * Electrical energy, in kWh, needed to raise the zone by the full
     * {@link EnyoHeatpumpFlexibilityOption.maxDeltaK} with this source —
     * electricity drawn, not heat stored. Lets the energy manager weigh the
     * zone against a battery; a compressor needs a fraction of what a rod
     * needs for the same Kelvin.
     */
    estimatedElectricalKwh?: number;
}

/**
 * One zone a heatpump offers to raise — the offer-side mirror of a
 * {@link EnyoHeatpumpControlAction}: same {@link target} and {@link index}, a
 * {@link maxDeltaK} the action's `deltaK` may not exceed, and the heat sources
 * its `heatSource` may choose from.
 */
export interface EnyoHeatpumpFlexibilityOption {
    /** What can be raised — the same vocabulary as {@link EnyoHeatpumpControlAction.target}. */
    target: EnyoHeatpumpControlTargetEnum;
    /** Index of the DHW zone, buffer tank or heating circuit. Omit for the first (or only) one. */
    index?: number;
    /** The zone's measured temperature now, in °C. */
    currentTemperatureC?: number;
    /** The zone's current setpoint, in °C — what a control action's `deltaK` is added to. */
    setpointC?: number;
    /**
     * How far the zone can be raised above its setpoint right now, in Kelvin
     * — for {@link EnyoHeatpumpControlTargetEnum.Room} in Kelvin of room
     * temperature, as in {@link EnyoHeatpumpControlAction.deltaK}. For DHW,
     * `setpointC + maxDeltaK` must stay within
     * {@link EnyoHeatpumpApplianceDomesticHotWater.maxTemperatureC}. Do not
     * offer a room above the circuit's heating cut-off.
     */
    maxDeltaK: number;
    /**
     * The smallest raise that actually makes the device start heating now, in
     * Kelvin — e.g. the hysteresis still separating the current temperature
     * from a setpoint that would trigger a charge. A control action asking for
     * less is raised to this by the integration. Must not exceed
     * {@link maxDeltaK}; omitted means any positive raise starts it.
     */
    minDeltaK?: number;
    /** The heat sources the zone can be raised with. At least one. */
    heatSources: EnyoHeatpumpFlexibilityHeatSource[];
    /** Earliest the raise may be triggered, ISO 8601. Omitted means immediately. */
    earliestStartIso?: string;
    /**
     * Latest the raise may be triggered, ISO 8601 — a trigger deadline, not a
     * completion deadline. Omitted means for as long as the offer is valid.
     */
    latestStartIso?: string;
    /** Shortest contiguous run still worth starting, in minutes. */
    minDurationMinutes?: number;
    /**
     * Optional: a raise that **must** happen — e.g. the hot water drops below
     * comfort at 18:00 — with only its timing left to the energy manager. Turns
     * the option from "may" into "must, by then". Its `deltaK` must not exceed
     * {@link maxDeltaK}.
     */
    required?: {
        /** The raise that must be reached, in Kelvin above the setpoint. */
        deltaK: number;
        /** ISO 8601 timestamp by which it must be reached. */
        byIso: string;
    };
    /** Where the zone stands, e.g. a tank at 38 °C heading for 50 °C. */
    progress?: EnyoFlexibilityProgress;
}

/**
 * A heatpump's offer: per zone, how far it can be raised right now, with which
 * heat source at what power, and until when.
 *
 * The heat-pump counterpart of the generic
 * {@link EnyoDataBusApplianceFlexibilityAnnouncementV1} /
 * {@link EnyoDataBusApplianceFlexibilityAnnouncementV2}, built in the
 * vocabulary of {@link EnyoDataBusHeatpumpControlV3}: the energy manager
 * answers each offered zone with one control action (same `target` and
 * `index`, `deltaK` ≤ `maxDeltaK`, a `heatSource` from the offered ones) and
 * names the offer in `HeatpumpControlV3.data.offerId`. Sent by heatpumps that
 * declare {@link EnyoHeatpumpApplianceAvailableFeaturesEnum.FlexibilityAnnouncementV3};
 * for them it supersedes V1 and V2.
 *
 * **Lifecycle.** The latest message per appliance replaces the previous one.
 * The offer holds until {@link data.validUntilIso}; the sender repeats it
 * before then (`HeatpumpIntegrationEnergyApp.publishHeatpumpFlexibility` does
 * so automatically). A lapsed offer, or one with no {@link data.options}, means
 * the heatpump offers nothing.
 *
 * @example
 * ```ts
 * const msg: EnyoDataBusHeatpumpFlexibilityAnnouncementV3 = {
 *     id: 'msg-3',
 *     type: 'message',
 *     message: EnyoDataBusMessageEnum.HeatpumpFlexibilityAnnouncementV3,
 *     source: EnyoSourceEnum.Device,
 *     applianceId: 'heatpump-1',
 *     timestampIso: '2026-10-14T10:00:00.000Z',
 *     data: {
 *         offerId: 'a1b2c3d4',
 *         validUntilIso: '2026-10-14T10:15:00.000Z',
 *         options: [{
 *             target: EnyoHeatpumpControlTargetEnum.Dhw,
 *             index: 0,
 *             currentTemperatureC: 47,
 *             setpointC: 50,
 *             maxDeltaK: 10,
 *             heatSources: [
 *                 {heatSource: EnyoHeatpumpHeatSourceEnum.Compressor, power: {minWatt: 800, maxWatt: 2300, stepWatt: 100}, estimatedElectricalKwh: 1.4},
 *                 {heatSource: EnyoHeatpumpHeatSourceEnum.HeatingRod, power: {minWatt: 3000, maxWatt: 3000, stepWatt: 3000}, estimatedElectricalKwh: 4.1},
 *             ],
 *             required: {deltaK: 3, byIso: '2026-10-14T18:00:00.000Z'},
 *         }],
 *     },
 * };
 * ```
 */
export interface EnyoDataBusHeatpumpFlexibilityAnnouncementV3 extends EnyoDataBusMessage {
    type: 'message';
    message: EnyoDataBusMessageEnum.HeatpumpFlexibilityAnnouncementV3;
    /** ID of the heatpump appliance making the offer. */
    applianceId: string;
    data: {
        /**
         * Identifies the offer's substance. Stays the same across repeats and
         * measured-value updates, changes when what is offered changes.
         */
        offerId: string;
        /** ISO 8601 timestamp the offer lapses at unless repeated. */
        validUntilIso: string;
        /** One entry per zone, at most one per `target` and `index`. Empty means nothing is offered. */
        options: EnyoHeatpumpFlexibilityOption[];
    };
}

/**
 * Data bus message announcing available power for a heating rod appliance.
 * Used to inform the heating rod about how much power is available for consumption.
 */
/**
 * @deprecated Use {@link EnyoDataBusSetHeatingRodAvailablePowerV2} instead.
 */
export interface EnyoDataBusHeatingRodAvailablePowerAnnouncementV1 extends EnyoDataBusMessage {
    type: 'message';
    message: EnyoDataBusMessageEnum.HeatingRodAvailablePowerAnnouncementV1;
    /** ID of the heating rod appliance */
    applianceId: string;
    data: {
        /** Available power for the heating rod to use (in Watt) */
        powerW: number;
        /** Optional reason why this announcement was issued */
        reason?: EnyoDataBusCommandReason;
    };
}

/**
 * V2 command announcing the available / maximum active-power envelope (in
 * Watts) a heating rod may draw. Supersedes the deprecated
 * {@link EnyoDataBusHeatingRodAvailablePowerAnnouncementV1}.
 *
 * The receiving integration should answer with an
 * {@link EnyoDataBusCommandAcknowledgeV1} message referencing this message's
 * `id`.
 */
export interface EnyoDataBusSetHeatingRodAvailablePowerV2 extends EnyoDataBusMessage {
    type: 'message';
    message: EnyoDataBusMessageEnum.SetHeatingRodAvailablePowerV2;
    /** ID of the heating rod appliance this power envelope applies to */
    applianceId: string;
    data: EnyoAvailablePowerCommandData;
}

/**
 * Data bus message for reporting air conditioning power values.
 * Contains the current operating mode and power consumption.
 */
export interface EnyoDataBusAirConditioningValuesV1 extends EnyoDataBusMessage {
    type: 'message';
    message: EnyoDataBusMessageEnum.AirConditioningValuesUpdateV1;
    /** ID of the air conditioning appliance that delivered these values */
    applianceId: string;
    data: {
        values: {
            /** Current operating mode of the air conditioning unit */
            operationMode: EnyoAirConditioningApplianceModeEnum;
            /** Current power consumption in Watts */
            powerW?: number;
            /** Cumulative energy consumed by the air conditioning unit in Watt-hours */
            meterValueWh?: number;
        };
        /** Grid operator power limitation currently applied by the air conditioning unit, if any */
        gridOperatorLimit?: EnyoGridOperatorLimit;
    };
}

/**
 * Data bus message for reporting air conditioning temperature values.
 * Contains per-room temperature readings from an air conditioning appliance.
 */
export interface EnyoDataBusAirConditioningTemperaturesV1 extends EnyoDataBusMessage {
    type: 'message';
    message: EnyoDataBusMessageEnum.AirConditioningTemperaturesUpdateV1;
    /** ID of the air conditioning appliance that delivered these temperature values */
    applianceId: string;
    data: {
        /** Room temperature readings, indexed per room */
        rooms?: {
            /** Index of the room */
            index: number;
            /** Target temperature in Celsius */
            targetTemperatureC: number;
            /** Current temperature in Celsius */
            temperatureC: number;
        }[];
    };
}

/**
 * Command message to start an air conditioning appliance in a specified mode.
 * This message instructs the air conditioning unit to begin operating in
 * either heating or cooling mode.
 */
export interface EnyoDataBusStartAirConditioningV1 extends EnyoDataBusMessage {
    type: 'message';
    message: EnyoDataBusMessageEnum.StartAirConditioningV1;
    /** ID of the air conditioning appliance to start */
    applianceId: string;
    data: {
        /** The operating mode to start the air conditioning unit in (Heating or Cooling) */
        mode: EnyoAirConditioningApplianceModeEnum;
        /**
         * The room ({@link EnyoAirConditioningApplianceRoom.index}) to start,
         * for a unit serving several rooms. Absent means the whole unit.
         */
        roomIndex?: number;
        /**
         * Optional reason why this command was issued. For an energy manager:
         * {@link EnyoDataBusCommandReasonTypeEnum.PvSurplusAvailable} on surplus,
         * {@link EnyoDataBusCommandReasonTypeEnum.ElectricityPriceBelowThreshold}
         * in a cheap hour, and
         * {@link EnyoDataBusCommandReasonTypeEnum.ScheduledOptimization} with
         * `context.efficiency` / `context.forecast` for a run placed because it
         * is more efficient now than later.
         */
        reason?: EnyoDataBusCommandReason;
    };
}

/**
 * Command message to stop an air conditioning appliance.
 * This message instructs the air conditioning unit to stop operating.
 * The mode indicates which operating mode (heating or cooling) should be stopped.
 */
export interface EnyoDataBusStopAirConditioningV1 extends EnyoDataBusMessage {
    type: 'message';
    message: EnyoDataBusMessageEnum.StopAirConditioningV1;
    /** ID of the air conditioning appliance to stop */
    applianceId: string;
    data: {
        /** The operating mode to stop (Heating or Cooling) */
        mode: EnyoAirConditioningApplianceModeEnum;
        /**
         * The room ({@link EnyoAirConditioningApplianceRoom.index}) to stop,
         * for a unit serving several rooms. Absent means the whole unit.
         */
        roomIndex?: number;
        /**
         * Optional reason why this command was issued. For an energy manager:
         * {@link EnyoDataBusCommandReasonTypeEnum.PvSurplusUnavailable} or
         * {@link EnyoDataBusCommandReasonTypeEnum.ElectricityPriceAboveThreshold}
         * when the reason for running is gone,
         * {@link EnyoDataBusCommandReasonTypeEnum.SessionComplete} when the
         * boost target is reached.
         */
        reason?: EnyoDataBusCommandReason;
    };
}

/**
 * Command message to set the target room temperature of an air conditioning
 * unit in one operating mode.
 *
 * How the energy manager boosts: it raises the heating setpoint (pre-heating)
 * or lowers the cooling setpoint (pre-cooling) while PV surplus, a cheap price
 * or an efficient hour make storing heat or cold in the room worthwhile, and
 * sets the customer's setpoint back afterwards. Only sent to units declaring
 * {@link EnyoAirConditioningApplianceAvailableFeaturesEnum.TemperatureControllable}.
 */
export interface EnyoDataBusSetAirConditioningTargetTemperatureV1 extends EnyoDataBusMessage {
    type: 'message';
    message: EnyoDataBusMessageEnum.SetAirConditioningTargetTemperatureV1;
    /** ID of the air conditioning appliance */
    applianceId: string;
    data: {
        /** The operating mode the setpoint belongs to (Heating or Cooling) */
        mode: EnyoAirConditioningApplianceModeEnum;
        /** The target room temperature in °C */
        targetTemperatureC: number;
        /**
         * The room ({@link EnyoAirConditioningApplianceRoom.index}) to set, for
         * a unit serving several rooms. Absent means the whole unit.
         */
        roomIndex?: number;
        /**
         * Optional reason — as for {@link EnyoDataBusStartAirConditioningV1}
         * while boosting, and
         * {@link EnyoDataBusCommandReasonTypeEnum.SessionComplete} when the
         * customer's setpoint is restored.
         */
        reason?: EnyoDataBusCommandReason;
    };
}

/**
 * Command message to change the energy-optimization mode of an air conditioning
 * appliance (e.g. between PV surplus and boost). This controls how the unit is
 * driven with respect to available energy, independent of its physical
 * operating mode.
 */
export interface EnyoDataBusChangeAirConditioningOptimizationModeV1 extends EnyoDataBusMessage {
    type: 'message';
    message: EnyoDataBusMessageEnum.ChangeAirConditioningOptimizationModeV1;
    /** ID of the air conditioning appliance whose optimization mode should change */
    applianceId: string;
    data: {
        /** The optimization mode to switch to (e.g. PV surplus, boost) */
        optimizationMode: EnyoAirConditioningOptimizationModeEnum;
        /** Optional reason why this command was issued */
        reason?: EnyoDataBusCommandReason;
    };
}

/**
 * Informational message reporting the state of charge of an electric vehicle,
 * optionally with its remaining driving range.
 *
 * **This message is the write path for a state of charge.** `EnergyAppVehicle`
 * is read-only by design — there is no `vehicles.update()` — so an app that can
 * read the car (a wallbox speaking ISO 15118, a manufacturer integration, an
 * OCPP charge point reporting SoC in its meter values) publishes what it knows
 * here and the host ingests it. Reading it back is
 * `useVehicle().getSoc(vehicleId)`, which answers with the reading and its age
 * or with `undefined` when nothing is known.
 *
 * Publish one whenever an updated reading becomes available — typically while
 * the vehicle is plugged in, or when a connected service reports it.
 *
 * ```typescript
 * energyApp.useDataBus().sendMessage([{
 *     type: 'message',
 *     message: 'VehicleSocUpdateV1',
 *     data: {
 *         vehicleId,
 *         socPercent: 62,
 *         rangeKm: 280, // optional, when the source reports it
 *         measuredAtIso: new Date().toISOString(),
 *     },
 * }]);
 * ```
 *
 * Requires the `SendDataBusValues` permission.
 */
export interface EnyoDataBusVehicleSocUpdateV1 extends EnyoDataBusMessage {
    type: 'message';
    message: EnyoDataBusMessageEnum.VehicleSocUpdateV1;
    data: {
        /** ID of the vehicle the SoC reading belongs to */
        vehicleId: string;
        /** Current state of charge of the vehicle's traction battery in percent (0-100) */
        socPercent: number;
        /**
         * Remaining driving range in kilometres at this state of charge, as the
         * vehicle or its cloud API estimates it — e.g. the `range` Smartcar's
         * battery endpoint returns alongside the percentage. Convert from miles
         * before sending, and omit it rather than deriving one from
         * {@link socPercent}: a range depends on the car's consumption, which
         * only the car knows.
         */
        rangeKm?: number;
        /** Total usable capacity of the vehicle's traction battery in kWh, if known */
        batterySizeKwh?: number;
        /**
         * When the reading was actually taken, ISO 8601. Omitted means "as of
         * now" and the host stamps its receive time.
         *
         * Set it whenever the value did not come straight off the wire — a
         * cloud integration polling on an interval, a cached value replayed
         * after a reconnect. A reading whose age is wrong is worse than no
         * reading: it is presented to the user as current and a planner sizes
         * the session against it.
         */
        measuredAtIso?: string;
        /**
         * Where this reading came from. Set it when you know — a value the car
         * reported and one derived from energy delivered since plug-in are not
         * interchangeable, and the app tells the user which it is showing.
         */
        source?: EnyoVehicleSocSourceEnum;
    };
}

/**
 * Provides or updates the usable capacity of a vehicle's traction battery.
 *
 * **This message is the write path for a vehicle's battery size.**
 * `EnergyAppVehicle` is read-only, so an app that knows the capacity — a
 * manufacturer or Smartcar cloud integration, a wallbox reading it over
 * ISO 15118 — publishes it here and the host stores it on the vehicle. It is
 * read back as `EnyoVehicle.batterySizeKwh` (the value divided by 1000).
 *
 * Unlike {@link EnyoDataBusVehicleSocUpdateV1.data.batterySizeKwh}, which only
 * travels with one reading, this updates the vehicle itself and replaces the
 * value stored on it — including one the user entered — because it is what
 * every charging plan for the car is sized against. Send it when the app first
 * learns the capacity and whenever it changes (e.g. the vendor reports a
 * degraded usable capacity); there is no need to repeat an unchanged value.
 *
 * Only send a value you actually read. An invented or rounded-up capacity is
 * planned against as if it were measured, and the car is charged short.
 *
 * ```typescript
 * energyApp.useDataBus().sendMessage([{
 *     type: 'message',
 *     message: 'VehicleBatterySizeUpdateV1',
 *     data: {
 *         vehicleId,
 *         batterySizeWh: 75_000,
 *     },
 * }]);
 * ```
 *
 * Requires the `SendDataBusValues` permission.
 */
export interface EnyoDataBusVehicleBatterySizeUpdateV1 extends EnyoDataBusMessage {
    type: 'message';
    message: EnyoDataBusMessageEnum.VehicleBatterySizeUpdateV1;
    data: {
        /** ID of the vehicle the battery size belongs to */
        vehicleId: string;
        /**
         * Usable (net) capacity of the traction battery in watt-hours — what
         * can actually be charged, not the gross capacity on the spec sheet.
         * Must be greater than 0.
         */
        batterySizeWh: number;
        /**
         * Where the value came from. A manufacturer or Smartcar cloud reading
         * is {@link EnyoVehicleSocSourceEnum.Vehicle}.
         */
        source?: EnyoVehicleSocSourceEnum;
    };
}

/**
 * Request the current or estimated state of charge of a vehicle, by id.
 *
 * The pull counterpart to {@link EnyoDataBusVehicleSocUpdateV1}: that message
 * is published when a source happens to have a new reading, which is the wrong
 * shape for "the user just opened the charging screen and needs a number now".
 * Whoever can answer replies with a
 * {@link EnyoDataBusVehicleSocEstimateResponseV1} carrying the same
 * {@link data.requestId}.
 *
 * A responder may answer from a stored reading or go and fetch a fresh one —
 * the request says how old a value the caller will accept, not how to obtain
 * it.
 *
 * ```typescript
 * energyApp.useDataBus().sendMessage([{
 *     type: 'message',
 *     message: 'RequestVehicleSocEstimateV1',
 *     data: {requestId, vehicleId, maxAgeMs: 15 * 60 * 1000, targetSocPercent: 80},
 * }]);
 * ```
 */
export interface EnyoDataBusRequestVehicleSocEstimateV1 extends EnyoDataBusMessage {
    type: 'message';
    message: EnyoDataBusMessageEnum.RequestVehicleSocEstimateV1;
    data: {
        /** Unique request identifier the response must echo back. */
        requestId: string;
        /** ID of the vehicle whose state of charge is wanted. */
        vehicleId: string;
        /**
         * Oldest reading the caller will accept, in milliseconds. A stored
         * value older than this is not returned — the responder answers
         * {@link EnyoVehicleSocUnavailableReasonEnum.ReadingTooOld} instead, or
         * fetches a fresh one if it can.
         *
         * Omitted means any age is acceptable; the caller judges for itself
         * from {@link EnyoDataBusVehicleSocEstimateResponseV1.data.measuredAtIso}.
         * A planner sizing a session wants minutes; a screen showing a
         * last-known figure is happy with hours.
         */
        maxAgeMs?: number;
        /**
         * ID of the charger the vehicle is plugged into, when known. Lets a
         * responder that can only read the car over the cable — a wallbox
         * speaking ISO 15118, a charge point reporting SoC in its meter
         * values — find the right one without guessing.
         */
        applianceId?: string;
        /**
         * State of charge the caller is planning towards, in percent (0-100) —
         * the session's target as in
         * {@link EnyoDataBusStartChargeV1.data.targetSocPercent}, not
         * a limit on the answer.
         *
         * Told to the responder because what the estimate is *for* changes how
         * much trouble is worth taking to get it: a stored reading already at
         * or above the target answers the question without waking the car,
         * while one far below it justifies a fresh fetch. Omitted means the
         * responder decides on its own; the reading returned is the same
         * either way.
         */
        targetSocPercent?: number;
    };
}

/**
 * Answer to a {@link EnyoDataBusRequestVehicleSocEstimateV1}.
 *
 * Shaped like the preview response: {@link data.available} says whether there
 * is an answer at all, and the reading or the reason follows. **No answer is an
 * ordinary outcome**, not an error — plenty of vehicles have no source that can
 * report their charge, and a caller has to cope without one rather than assume
 * a number.
 */
export interface EnyoDataBusVehicleSocEstimateResponseV1 extends EnyoDataBusMessage {
    type: 'message';
    message: EnyoDataBusMessageEnum.VehicleSocEstimateResponseV1;
    data: {
        /** The {@link EnyoDataBusRequestVehicleSocEstimateV1.data.requestId} this answers. */
        requestId: string;
        /** ID of the vehicle the answer is about. */
        vehicleId: string;
        /** Whether a state of charge could be given. */
        available: boolean;
        /**
         * State of charge of the traction battery in percent (0-100). Only
         * present while {@link available} is `true`.
         */
        socPercent?: number;
        /**
         * When {@link socPercent} was taken, ISO 8601 — not when this response
         * was sent. Always set alongside a value: a percentage without an age
         * cannot be aged out, and is shown to the user as current however old
         * it is.
         */
        measuredAtIso?: string;
        /** Where the reading came from, when the responder can attribute it. */
        source?: EnyoVehicleSocSourceEnum;
        /**
         * Total usable capacity of the traction battery in kWh, if known.
         * Included because a percentage is not energy without it, and the
         * caller would otherwise need a second round trip to size a session.
         */
        batterySizeKwh?: number;
        /**
         * Why no value could be given. Only present while {@link available} is
         * `false`; see {@link EnyoVehicleSocUnavailableReasonEnum} for which of
         * them are worth retrying.
         */
        unavailableReason?: EnyoVehicleSocUnavailableReasonEnum;
    };
}

/**
 * Ask an app to start a calibration run on one of its appliances.
 *
 * The bus counterpart of {@link EnyoCalibrationHandler}: the cockpit's
 * "calibrate now", an onboarding step, or the host refreshing a result it
 * marked stale. The app answers by opening a run and publishing
 * {@link EnyoDataBusCalibrationStatusUpdateV1} messages for it — there is no
 * separate acceptance message on the bus, because a run appearing in
 * {@link EnyoCalibrationStatusEnum.Running} *is* the acceptance, and a refusal
 * shows up as a status carrying unsatisfied requirements.
 */
export interface EnyoDataBusRequestCalibrationV1 extends EnyoDataBusMessage {
    type: 'message';
    message: EnyoDataBusMessageEnum.RequestCalibrationV1;
    /** ID of the appliance to calibrate. */
    applianceId: string;
    data: {
        /** Correlates this request with the run that answers it. */
        requestId: string;
        /** Who asked. */
        origin: EnyoCalibrationRequestOriginEnum;
        /**
         * Whether a user is at the device and can be asked to act. A run
         * needing someone to plug a car in is worth offering during onboarding
         * and pointless in the background.
         */
        userPresent?: boolean;
        /** Optional reason why this command was issued */
        reason?: EnyoDataBusCommandReason;
    };
}

/**
 * A calibration run opened, advanced, or reached a verdict.
 *
 * Published by the owning app on every transition, so the cockpit and the
 * energy manager see a long run progress rather than only its outcome. The
 * whole run travels each time rather than a delta: a subscriber that joins
 * mid-run, or misses a message, still has the complete picture.
 */
export interface EnyoDataBusCalibrationStatusUpdateV1 extends EnyoDataBusMessage {
    type: 'message';
    message: EnyoDataBusMessageEnum.CalibrationStatusUpdateV1;
    /** ID of the appliance the run is about. */
    applianceId: string;
    data: {
        /** The run as it now stands. */
        run: EnyoCalibrationRun;
        /**
         * The {@link EnyoDataBusRequestCalibrationV1} this run answers, when it
         * was started by a request rather than by the app itself.
         */
        requestId?: string;
    };
}

/**
 * Live values of a smart plug / switchable relay channel, published by the
 * integration that owns the appliance.
 *
 * Send this whenever the relay state or the measured power changes, so an
 * energy manager can account for the load and decide whether to switch the plug
 * via {@link EnyoDataBusSetSmartPlugSwitchV1}.
 */
export interface EnyoDataBusSmartPlugValuesV1 extends EnyoDataBusMessage {
    type: 'message';
    message: EnyoDataBusMessageEnum.SmartPlugValuesUpdateV1;
    /** ID of the smart plug appliance that delivered these values */
    applianceId: string;
    data: {
        /**
         * Current relay state of the plug. Omit when the integration cannot
         * determine it — `undefined` means "not known", which is not the same
         * as {@link EnyoSmartPlugApplianceStateEnum.Off}.
         */
        state?: EnyoSmartPlugApplianceStateEnum;
        /**
         * Current active power drawn by the connected load in Watt. Normally
         * positive (a plug powers a consumer). Omit when the plug cannot
         * measure it — do not send `0` as a stand-in for "unknown", since a
         * consumer cannot tell that apart from "nothing is drawing power".
         */
        powerW?: number;
        /** Cumulative energy meter reading of the plug in Watt hours */
        meterValueWh?: number;
        /** Voltage measured at the plug in V, when reported */
        voltageV?: number;
        /** Current measured at the plug in A, when reported */
        currentA?: number;
    };
}

/**
 * Command switching a smart plug / relay channel on or off.
 *
 * Only valid for appliances that list
 * {@link EnyoSmartPlugApplianceAvailableFeaturesEnum.Switching} and whose
 * metadata does not set `controlAllowed: false`. The receiving integration
 * should answer with an {@link EnyoDataBusCommandAcknowledgeV1} message
 * referencing this message's `id`, and reflect the resulting relay state in the
 * next {@link EnyoDataBusSmartPlugValuesV1}.
 */
export interface EnyoDataBusSetSmartPlugSwitchV1 extends EnyoDataBusMessage {
    type: 'message';
    message: EnyoDataBusMessageEnum.SetSmartPlugSwitchV1;
    /** ID of the smart plug appliance to switch */
    applianceId: string;
    data: {
        /** Target relay state: `On` closes the relay, `Off` opens it */
        state: EnyoSmartPlugApplianceStateEnum;
        /**
         * Minimum time in minutes the requested state should be held before the
         * plug may be switched again, to protect the connected load from
         * short-cycling. When omitted, the integration should fall back to the
         * appliance's `minOnDurationMinutes` / `minOffDurationMinutes`
         * metadata, and otherwise switch immediately.
         */
        minDurationMinutes?: number;
        /** Optional reason why this command was issued */
        reason?: EnyoDataBusCommandReason;
    };
}

/**
 * Live state of a dry contact, published by the integration that owns the
 * {@link EnyoApplianceTypeEnum.DryContact} appliance.
 *
 * Send this whenever the contact state changes, including changes not caused
 * by {@link EnyoDataBusSetDryContactSwitchV1} (e.g. switched by hand).
 */
export interface EnyoDataBusDryContactValuesV1 extends EnyoDataBusMessage {
    type: 'message';
    message: EnyoDataBusMessageEnum.DryContactValuesUpdateV1;
    /** ID of the dry-contact appliance that delivered these values */
    applianceId: string;
    data: {
        /**
         * Current state of the contact. Omit when the integration cannot
         * determine it — `undefined` means "not known", which is not the same
         * as {@link EnyoDryContactApplianceStateEnum.Open}.
         */
        state?: EnyoDryContactApplianceStateEnum;
    };
}

/**
 * Command closing or opening a dry contact.
 *
 * Only valid for {@link EnyoApplianceTypeEnum.DryContact} appliances whose
 * metadata does not set `controlAllowed: false`. The receiving integration
 * should answer with an {@link EnyoDataBusCommandAcknowledgeV1} message
 * referencing this message's `id`, and reflect the resulting state in the next
 * {@link EnyoDataBusDryContactValuesV1}.
 */
export interface EnyoDataBusSetDryContactSwitchV1 extends EnyoDataBusMessage {
    type: 'message';
    message: EnyoDataBusMessageEnum.SetDryContactSwitchV1;
    /** ID of the dry-contact appliance to switch */
    applianceId: string;
    data: {
        /** Target state of the contact */
        state: EnyoDryContactApplianceStateEnum;
        /** Optional reason why this command was issued */
        reason?: EnyoDataBusCommandReason;
    };
}
