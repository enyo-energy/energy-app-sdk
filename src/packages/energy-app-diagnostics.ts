import {EnyoEnergyManagerCycleDiagnostics} from "../types/enyo-diagnostics.js";
import {EnyoCategoryFlexibilityDiagnostics} from "../types/enyo-flexibility-announcement.js";
import type {
    EnyoForecastAccuracyReport,
    EnyoHeatCurveOptimizationAccuracyReport,
} from "../types/enyo-forecast-accuracy.js";

/**
 * Interface for submitting operational diagnostics, forwarded by the
 * platform to the cloud for fleet monitoring. Every diagnostics publisher
 * lives here, each with its own typed payload:
 *
 * - {@link publishCycleDiagnostics}: the health of the energy manager's planning loop.
 * - {@link publishCategoryFlexibility}: the flexibility negotiation behind the plan.
 * - {@link publishForecastAccuracy}: how well an app's forecasts matched the measurements.
 * - {@link publishHeatCurveOptimizationAccuracy}: how the heating-curve optimisation did.
 *
 * Both accuracy methods take a daily summary of finished days or a live
 * report of the day still running, see `EnyoAccuracyReportModeEnum`.
 *
 * This interface is intentionally complementary to
 * `EnergyAppEnergyManager.publishForecast`, which ships the *plan*
 * (what the EM decided to do). The methods on `EnergyAppDiagnostics`
 * ship the *health of the planning loop* — how long it took, what it
 * dispatched, what went wrong.
 */
export interface EnergyAppDiagnostics {
    /**
     * Publishes one energy-manager cycle's operational telemetry.
     *
     * Call once per cycle, ideally at the very end of the cycle so the
     * timings carried by {@link EnyoEnergyManagerCycleDiagnostics} are
     * final. The payload aggregates the cycle's outcome, per-phase
     * durations, forecast-call timings, dispatched-command counts,
     * acknowledgement deltas, and any issues encountered while
     * running.
     *
     * For the *plan itself* (the schedule of actions the cycle decided
     * to apply), use `EnergyAppEnergyManager.publishForecast` —
     * diagnostics intentionally does not re-publish that payload.
     *
     * @param cycle - The cycle's operational telemetry. See
     *   {@link EnyoEnergyManagerCycleDiagnostics} for the field-by-field
     *   contract.
     *
     * @example
     * ```typescript
     * const diagnostics = energyApp.useDiagnostics();
     * diagnostics.publishCycleDiagnostics({
     *     cycleStartedAtIso: cycleStart.toISOString(),
     *     cycleCompletedAtIso: cycleEnd.toISOString(),
     *     outcome: EnyoEnergyManagerCycleOutcomeEnum.Completed,
     *     totalDurationMs: 842,
     *     phaseDurations: [
     *         {phase: EnyoEnergyManagerCyclePhaseEnum.LoadCurrentState, durationMs: 32},
     *         {phase: EnyoEnergyManagerCyclePhaseEnum.FetchForecasts,   durationMs: 411},
     *         {phase: EnyoEnergyManagerCyclePhaseEnum.Optimize,         durationMs: 318},
     *         {phase: EnyoEnergyManagerCyclePhaseEnum.DispatchCommands, durationMs: 58},
     *         {phase: EnyoEnergyManagerCyclePhaseEnum.Publish,          durationMs: 23},
     *     ],
     *     forecastsConsumed: [
     *         {forecastType: EnyoEnergyManagerForecastTypeEnum.PvProduction, durationMs: 120, ok: true},
     *         {forecastType: EnyoEnergyManagerForecastTypeEnum.Battery,      applianceId: 'battery-1', durationMs: 90, ok: true},
     *     ],
     *     commandsIssued: [
     *         {messageType: EnyoDataBusMessageEnum.SetStorageScheduleV1, count: 1},
     *     ],
     *     commandAcknowledgements: [
     *         {messageType: EnyoDataBusMessageEnum.SetStorageScheduleV1, accepted: 1, rejected: 0, notSupported: 0},
     *     ],
     *     appliancesManaged: [
     *         {applianceType: EnyoApplianceTypeEnum.Storage, count: 1},
     *     ],
     *     applianceSteering: [
     *         {applianceId: 'battery-1', applianceType: EnyoApplianceTypeEnum.Storage,
     *          state: EnyoEnergyManagerApplianceSteeringStateEnum.Active, sinceIso: '2026-11-14T06:00:00.000Z'},
     *         {applianceId: 'heatpump-1', applianceType: EnyoApplianceTypeEnum.Heatpump,
     *          state: EnyoEnergyManagerApplianceSteeringStateEnum.Blocked, reasonCode: 'no-controllable-feature',
     *          sinceIso: '2026-10-23T08:00:00.000Z'},
     *     ],
     *     plannedHorizonMinutes: 360,
     *     trigger: EnyoEnergyManagerCycleTriggerEnum.Timer,
     *     cycleSequence: 1287,
     *     strategyVersion: '2026.12-a',
     *     inputFreshness: {
     *         pricesAgeSeconds: 2400,
     *         pricesKnownUntilIso: '2026-11-15T23:00:00.000Z',
     *         stalestApplianceState: {applianceId: 'battery-1', ageSeconds: 40},
     *     },
     *     gridLimitations: [],
     *     issues: [],
     * });
     * ```
     */
    publishCycleDiagnostics(cycle: EnyoEnergyManagerCycleDiagnostics): void;

    /**
     * Publishes the category-level flexibility exchange of one planning
     * round: the flexibility the appliance managers *announced*, and the
     * flexibility the decision maker *granted* back.
     *
     * Call once per round, after the decision maker has answered, so a
     * single payload carries both sides of the exchange. Announcements
     * are aggregated per appliance category (all chargers, all batteries,
     * …) — the per-appliance breakdown stays inside the manager and is
     * intentionally not part of this surface.
     *
     * Both lists are complete snapshots, not deltas. Publishing a grant
     * with no matching announcement (or vice versa) is allowed — it
     * simply means the two sides were out of step when the snapshot was
     * taken — but grants SHOULD pair with an announcement by `category` +
     * `flexibilityAnnouncementType`.
     *
     * This is complementary to {@link publishCycleDiagnostics} (the
     * *health* of the planning loop) and to
     * `EnergyAppEnergyManager.publishForecast` (the resulting *plan*):
     * this method ships the *negotiation* that produced the plan.
     *
     * @param flexibility - The announced and granted category flexibility.
     *   See {@link EnyoCategoryFlexibilityDiagnostics} for the
     *   field-by-field contract.
     *
     * @example
     * ```typescript
     * const diagnostics = energyApp.useDiagnostics();
     * diagnostics.publishCategoryFlexibility({
     *     generatedAtIso: new Date().toISOString(),
     *     announced: [
     *         {
     *             id: 'charger:flexible-kwh',
     *             category: EnyoApplianceTypeEnum.Charger,
     *             flexibilityAnnouncementType:
     *                 EnyoFlexibilityAnnouncementTypeEnum.FlexibleKwhTarget,
     *             flexibleKwhTarget: {
     *                 rangeStart: windowStart,
     *                 rangeEnd: windowEnd,
     *                 kwh: 22,
     *                 target: EnyoFlexibilityTimingTargetEnum.Earliest,
     *                 power: {minWatt: 1380, maxWatt: 11040, stepWatt: 230},
     *             },
     *         },
     *         {
     *             id: 'storage:flexible-discharge',
     *             applianceId: 'battery-1',
     *             category: EnyoApplianceTypeEnum.Storage,
     *             flexibilityAnnouncementType:
     *                 EnyoFlexibilityAnnouncementTypeEnum.FlexibleDischarge,
     *             flexibleDischarge: {
     *                 rangeStart: windowStart,
     *                 rangeEnd: windowEnd,
     *                 kwh: 8,
     *                 power: {minWatt: 0, maxWatt: 5000, stepWatt: 100},
     *                 marginalCostEurPerKwh: 0.08,
     *             },
     *         },
     *     ],
     *     granted: [
     *         {
     *             announcementId: 'charger:flexible-kwh',
     *             category: EnyoApplianceTypeEnum.Charger,
     *             flexibilityAnnouncementType:
     *                 EnyoFlexibilityAnnouncementTypeEnum.FlexibleKwhTarget,
     *             status: EnyoCategoryFlexibilityGrantStatusEnum.PartiallyGranted,
     *             grantedRange: {rangeStart: windowStart, rangeEnd: windowEnd},
     *             grantedPower: {minWatt: 1380, maxWatt: 7360, stepWatt: 230},
     *             grantedKwh: 16,
     *             reason: 'grid connection point limit',
     *         },
     *         {
     *             announcementId: 'storage:flexible-discharge',
     *             category: EnyoApplianceTypeEnum.Storage,
     *             flexibilityAnnouncementType:
     *                 EnyoFlexibilityAnnouncementTypeEnum.FlexibleDischarge,
     *             status: EnyoCategoryFlexibilityGrantStatusEnum.Denied,
     *             reason: 'discharge more expensive than grid import',
     *         },
     *     ],
     * });
     * ```
     */
    publishCategoryFlexibility(flexibility: EnyoCategoryFlexibilityDiagnostics): void;

    /**
     * Publishes how well the app's forecasts matched what was measured, one
     * score per forecast series, local day and lead time. Build the scores
     * with `ForecastDayScorer`.
     *
     * - `mode: DailySummary`: the final scores of finished days, from
     *   `takeCompletedDays()`. Re-sending replaces the earlier scores, so it is
     *   safe after a restart.
     * - `mode: Live`: the day still running, from `peekCurrentDay()`, with
     *   `asOfIso`. Republish as often as useful (e.g. hourly); the daily
     *   summary replaces it once the day is over.
     *
     * Open to every app that forecasts, not only the energy manager.
     *
     * @param report - The scores and whether they are final or live.
     *
     * @example
     * ```typescript
     * const diagnostics = energyApp.useDiagnostics();
     * const now = Date.now();
     * const finished = scorer.takeCompletedDays(now);
     * if (finished.length > 0) {
     *     diagnostics.publishForecastAccuracy({mode: EnyoAccuracyReportModeEnum.DailySummary, scores: finished});
     * }
     * diagnostics.publishForecastAccuracy({
     *     mode: EnyoAccuracyReportModeEnum.Live,
     *     scores: scorer.peekCurrentDay(now),
     *     asOfIso: new Date(now).toISOString(),
     * });
     * ```
     */
    publishForecastAccuracy(report: EnyoForecastAccuracyReport): void;

    /**
     * Publishes how the heating-curve optimisation did, one entry per heating
     * circuit and local day: the offset heated with, room against target,
     * outdoor temperature and estimated saving.
     *
     * - `mode: DailySummary`: the final entries of finished days. Re-sending
     *   replaces the earlier entries.
     * - `mode: Live`: the day still running, judged on the part of the day so
     *   far, with `asOfIso`. The daily summary replaces it once the day is over.
     *
     * @param report - The entries and whether they are final or live.
     */
    publishHeatCurveOptimizationAccuracy(report: EnyoHeatCurveOptimizationAccuracyReport): void;
}
