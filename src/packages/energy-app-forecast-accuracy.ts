import type {EnyoForecastDayScore, EnyoHeatingCurveDay} from "../types/enyo-forecast-accuracy.js";

/**
 * Interface for reporting how well an energy app's forecasts and optimisations work.
 *
 * The app scores its own forecasts once per local day and publishes the result here; the
 * platform forwards it to the cloud with delivery guarantees and evaluates it across the
 * fleet. Use {@link ForecastDayScorer} to build the scores from the forecasts and
 * measurements the app already has.
 *
 * On a platform that does not offer this package yet, the methods do nothing.
 *
 * @deprecated Use `energyApp.useDiagnostics()`: its `publishForecastAccuracy()` and
 *   `publishHeatCurveOptimizationAccuracy()` with `EnyoAccuracyReportModeEnum.DailySummary`
 *   do the same. Kept so existing apps keep working.
 */
export interface EnergyAppForecastAccuracy {
    /**
     * Publishes scored forecast days. Publishing the same series, day and lead again replaces
     * the earlier score, so re-sending after a restart is safe.
     *
     * @param scores - One entry per forecast series, local day and lead time.
     *
     * @example
     * ```typescript
     * const accuracy = energyApp.useForecastAccuracy();
     * accuracy.publishDayScores(scorer.takeCompletedDays(Date.now()));
     * ```
     */
    publishDayScores(scores: EnyoForecastDayScore[]): void;

    /**
     * Publishes the daily report of the heating-curve optimisation, one entry per heating
     * circuit and local day. Publishing the same circuit and day again replaces the earlier entry.
     *
     * @param days - One entry per heating circuit and local day.
     */
    publishHeatingCurveDays(days: EnyoHeatingCurveDay[]): void;
}
