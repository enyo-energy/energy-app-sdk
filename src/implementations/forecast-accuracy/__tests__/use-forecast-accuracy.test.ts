import {afterEach, describe, expect, it, vi} from 'vitest';
import {EnergyApp} from '../../../energy-app.js';
import {NoOpForecastAccuracy} from '../no-op-forecast-accuracy.js';
import type {EnergyAppForecastAccuracy} from '../../../packages/energy-app-forecast-accuracy.js';
import type {EnergyAppDiagnostics} from '../../../packages/energy-app-diagnostics.js';
import {
    EnyoAccuracyReportModeEnum,
    EnyoForecastAccuracyTypeEnum,
    EnyoForecastLeadEnum,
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
            scoredSlots: 1,
            hourlyScoredSlots: new Array(24).fill(0),
            pvForecast: {
                forecastedPvProductionKwh: 1, actualPvProductionKwh: 1, absoluteErrorKwh: 0,
                hourlyErrorKwh: new Array(24).fill(0),
            },
            scorerVersion: '1',
        }])).not.toThrow();
        expect(() => accuracy.publishHeatingCurveDays([])).not.toThrow();
        expect(app.useForecastAccuracy()).toBe(accuracy);
        expect(warn).toHaveBeenCalledTimes(1);
    });
});

describe('EnergyApp.useDiagnostics accuracy methods', () => {
    afterEach(() => {
        delete (globalThis as Record<string, unknown>).energyAppSdkInstance;
        vi.restoreAllMocks();
    });

    const {DailySummary, Live} = EnyoAccuracyReportModeEnum;

    it('returns the platform diagnostics when it has the accuracy methods', () => {
        const platform: EnergyAppDiagnostics = {
            publishCycleDiagnostics: vi.fn(),
            publishCategoryFlexibility: vi.fn(),
            publishForecastAccuracy: vi.fn(),
            publishHeatCurveOptimizationAccuracy: vi.fn(),
        };
        setRuntime({useDiagnostics: () => platform});

        expect(new EnergyApp().useDiagnostics()).toBe(platform);
    });

    it('forwards daily summaries to the forecast-accuracy package on an older platform and drops live reports', () => {
        const older = {publishCycleDiagnostics: vi.fn(), publishCategoryFlexibility: vi.fn()};
        const accuracy: EnergyAppForecastAccuracy = {publishDayScores: vi.fn(), publishHeatingCurveDays: vi.fn()};
        setRuntime({useDiagnostics: () => older, useForecastAccuracy: () => accuracy});

        const diagnostics = new EnergyApp().useDiagnostics();
        diagnostics.publishForecastAccuracy({mode: DailySummary, scores: []});
        diagnostics.publishHeatCurveOptimizationAccuracy({mode: DailySummary, days: []});
        diagnostics.publishForecastAccuracy({mode: Live, scores: [], asOfIso: '2026-12-01T12:00:00.000Z'});
        diagnostics.publishHeatCurveOptimizationAccuracy({mode: Live, days: [], asOfIso: '2026-12-01T12:00:00.000Z'});
        diagnostics.publishCategoryFlexibility({generatedAtIso: '2026-12-01T00:00:00.000Z', announced: [], granted: []});

        expect(accuracy.publishDayScores).toHaveBeenCalledTimes(1);
        expect(accuracy.publishDayScores).toHaveBeenCalledWith([]);
        expect(accuracy.publishHeatingCurveDays).toHaveBeenCalledTimes(1);
        expect(older.publishCategoryFlexibility).toHaveBeenCalledTimes(1);
    });

    it('drops accuracy reports on a platform with neither', () => {
        const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
        setRuntime({useDiagnostics: () => ({publishCycleDiagnostics: vi.fn(), publishCategoryFlexibility: vi.fn()})});

        const diagnostics = new EnergyApp().useDiagnostics();

        expect(() => diagnostics.publishForecastAccuracy({mode: DailySummary, scores: []})).not.toThrow();
        expect(() => diagnostics.publishHeatCurveOptimizationAccuracy({mode: DailySummary, days: []})).not.toThrow();
        expect(warn).toHaveBeenCalledTimes(1);
    });
});
