import {afterEach, describe, expect, it, vi} from 'vitest';
import {EnergyApp} from '../../../energy-app.js';
import {NoOpForecastAccuracy} from '../no-op-forecast-accuracy.js';
import type {EnergyAppForecastAccuracy} from '../../../packages/energy-app-forecast-accuracy.js';
import {
    EnyoForecastAccuracyTypeEnum,
    EnyoForecastLeadEnum,
    EnyoForecastScoreUnitEnum,
} from '../../../types/enyo-forecast-accuracy.js';

function setRuntime(runtime: Record<string, unknown>): void {
    (globalThis as Record<string, unknown>).energyAppSdkInstance = runtime;
}

describe('EnergyApp.useForecastAccuracy', () => {
    afterEach(() => {
        delete (globalThis as Record<string, unknown>).energyAppSdkInstance;
        vi.restoreAllMocks();
    });

    it('delegates to the platform when it provides the package', () => {
        const platform: EnergyAppForecastAccuracy = {publishDayScores: vi.fn(), publishHeatingCurveDays: vi.fn()};
        setRuntime({useForecastAccuracy: () => platform});

        const accuracy = new EnergyApp().useForecastAccuracy();
        accuracy.publishDayScores([]);

        expect(accuracy).toBe(platform);
        expect(platform.publishDayScores).toHaveBeenCalledWith([]);
    });

    it('returns a no-op on an older platform without the package', () => {
        const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
        setRuntime({useDiagnostics: () => ({})});
        const app = new EnergyApp();

        const accuracy = app.useForecastAccuracy();

        expect(accuracy).toBeInstanceOf(NoOpForecastAccuracy);
        expect(() => accuracy.publishDayScores([{
            forecastType: EnyoForecastAccuracyTypeEnum.PvProduction,
            day: 20261201,
            lead: EnyoForecastLeadEnum.DayAhead,
            unit: EnyoForecastScoreUnitEnum.Wh,
            slots: 1,
            forecastSum: 1, actualSum: 1, absErrorSum: 0, hourlyErrorSum: new Array(24).fill(0),
            hourlyCount: new Array(24).fill(0), scorerVersion: '1',
        }])).not.toThrow();
        expect(() => accuracy.publishHeatingCurveDays([])).not.toThrow();
        expect(app.useForecastAccuracy()).toBe(accuracy);
        expect(warn).toHaveBeenCalledTimes(1);
    });
});
