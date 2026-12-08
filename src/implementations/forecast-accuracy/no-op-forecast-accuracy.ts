import type {EnergyAppForecastAccuracy} from '../../packages/energy-app-forecast-accuracy.js';
import type {EnyoForecastDayScore, EnyoHeatingCurveDay} from '../../types/enyo-forecast-accuracy.js';

/**
 * {@link EnergyAppForecastAccuracy} that drops everything it is given.
 *
 * `EnergyApp.useForecastAccuracy()` returns it when the platform the app runs on is older than the
 * forecast-accuracy package, so an app can always publish its scores without checking the
 * platform version first. Also handy as a stand-in in tests.
 */
export class NoOpForecastAccuracy implements EnergyAppForecastAccuracy {
    /**
     * Does nothing.
     *
     * @param _scores - Ignored.
     */
    publishDayScores(_scores: EnyoForecastDayScore[]): void {
        // the platform cannot receive scores — nothing to do
    }

    /**
     * Does nothing.
     *
     * @param _days - Ignored.
     */
    publishHeatingCurveDays(_days: EnyoHeatingCurveDay[]): void {
        // the platform cannot receive heating-curve days — nothing to do
    }
}
