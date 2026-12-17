/**
 * Types for reporting how well an energy app's forecasts matched what actually happened.
 *
 * An energy app scores its own forecasts (it knows which slots are meaningful, e.g. that a
 * curtailed PV slot cannot judge a PV forecast) and reports one {@link EnyoForecastDayScore}
 * per series, local day and lead time. The platform stores the scores and evaluates them
 * across the whole fleet.
 */

/** The forecasts whose accuracy an energy app can report. */
export enum EnyoForecastAccuracyTypeEnum {
    /** PV production per inverter, scored in {@link EnyoForecastDayScore.pvForecast}. */
    PvProduction = 'pv-production',
    /** Household base load without managed appliances, house-wide, scored in {@link EnyoForecastDayScore.homeConsumptionForecast}. */
    HomeConsumption = 'home-consumption',
    /** Electrical consumption per heat pump, scored in {@link EnyoForecastDayScore.heatpumpConsumptionForecast}. */
    HeatpumpConsumption = 'heatpump-consumption',
    /** Planned against measured state of charge per battery, scored in {@link EnyoForecastDayScore.batterySocForecast}. */
    BatterySoc = 'battery-soc',
    /**
     * Forecast against measured room temperature per heat pump, scored in {@link EnyoForecastDayScore.roomTemperatureForecast}.
     * One series per heat pump (`applianceId`): settle each slot with the room temperature of the heating circuit the
     * forecast models (enyo-control: the pump's first circuit), not a mix of several circuits. An app that forecasts
     * every circuit on its own keys one series per circuit, e.g. `${applianceId}:${circuitIndex}`.
     */
    RoomTemperature = 'room-temperature',
}

/** How far ahead of a slot the scored forecast was made. */
export enum EnyoForecastLeadEnum {
    /** The forecast in force when the slot's local day began (the newest one issued before that midnight), i.e. the forecast for the whole next day 00:00–23:59. */
    DayAhead = 'day-ahead',
    /** The forecast in force when the slot was 24 hours ahead (rolling, unlike day-ahead). */
    TwentyFourHours = '24h',
    /** The forecast in force when the slot was twelve hours ahead. */
    TwelveHours = '12h',
    /** The forecast in force when the slot was six hours ahead. */
    SixHours = '6h',
    /** The forecast in force when the slot was one hour ahead. */
    OneHour = '1h',
    /** The forecast in force when the slot was fifteen minutes ahead. */
    FifteenMinutes = '15min',
}

/**
 * The largest deviation of one day in one direction for an energy forecast: the slot's mean power,
 * actual minus forecast, signed (positive when more happened than forecast).
 */
export interface EnyoForecastPowerExtreme {
    /** Actual minus forecast in kW, signed. */
    deviationKw: number;
    /** Start of the slot the deviation happened in, ISO 8601. */
    atIso: string;
}

/** The largest deviation of one day in one direction for a state-of-charge forecast. */
export interface EnyoForecastSocExtreme {
    /** Actual minus planned state of charge in percentage points, signed. */
    deviationPercentPoints: number;
    /** Start of the slot the deviation happened in, ISO 8601. */
    atIso: string;
}

/** The largest deviation of one day in one direction for a room temperature forecast. */
export interface EnyoForecastTemperatureExtreme {
    /** Measured minus forecast room temperature in kelvin, signed. */
    deviationKelvin: number;
    /** Start of the slot the deviation happened in, ISO 8601. */
    atIso: string;
}

/** One day of the PV production forecast of one inverter. */
export interface EnyoPvForecastScore {
    /** Forecast PV production over the scored slots, kWh. */
    forecastedPvProductionKwh: number;
    /** Measured PV production over the scored slots, kWh. */
    actualPvProductionKwh: number;
    /** Sum of the absolute deviations per slot, kWh. */
    absoluteErrorKwh: number;
    /** The slot where production exceeded the forecast the most; omitted when none did. */
    largestOverForecast?: EnyoForecastPowerExtreme;
    /** The slot where production fell short of the forecast the most; omitted when none did. */
    largestUnderForecast?: EnyoForecastPowerExtreme;
    /** 24 values, one per local hour: summed signed deviation (actual − forecast) of the scored slots starting in that hour, kWh. */
    hourlyErrorKwh: number[];
}

/** One day of the household base-load forecast (managed appliances excluded), house-wide. */
export interface EnyoHomeConsumptionForecastScore {
    /** Forecast base load over the scored slots, kWh. */
    forecastedHomeConsumptionKwh: number;
    /** Measured base load over the scored slots, kWh. */
    actualHomeConsumptionKwh: number;
    /** Sum of the absolute deviations per slot, kWh. */
    absoluteErrorKwh: number;
    /** The slot where consumption exceeded the forecast the most; omitted when none did. */
    largestOverForecast?: EnyoForecastPowerExtreme;
    /** The slot where consumption fell short of the forecast the most; omitted when none did. */
    largestUnderForecast?: EnyoForecastPowerExtreme;
    /** 24 values, one per local hour: summed signed deviation (actual − forecast), kWh. */
    hourlyErrorKwh: number[];
}

/** One day of the electrical consumption forecast of one heat pump. */
export interface EnyoHeatpumpConsumptionForecastScore {
    /** Forecast electrical consumption over the scored slots, kWh. */
    forecastedHeatpumpConsumptionKwh: number;
    /** Measured electrical consumption over the scored slots, kWh. */
    actualHeatpumpConsumptionKwh: number;
    /** Sum of the absolute deviations per slot, kWh. */
    absoluteErrorKwh: number;
    /** The slot where consumption exceeded the forecast the most; omitted when none did. */
    largestOverForecast?: EnyoForecastPowerExtreme;
    /** The slot where consumption fell short of the forecast the most; omitted when none did. */
    largestUnderForecast?: EnyoForecastPowerExtreme;
    /** 24 values, one per local hour: summed signed deviation (actual − forecast), kWh. */
    hourlyErrorKwh: number[];
}

/** One day of the planned state of charge of one battery against the measured one. */
export interface EnyoBatterySocForecastScore {
    /** Mean planned state of charge over the scored slots, percent. */
    plannedSocPercent: number;
    /** Mean measured state of charge over the scored slots, percent. */
    actualSocPercent: number;
    /** Mean absolute deviation per scored slot, percentage points. */
    meanAbsoluteErrorPercentPoints: number;
    /** The slot where the state of charge was highest above plan; omitted when none was. */
    largestOverForecast?: EnyoForecastSocExtreme;
    /** The slot where the state of charge was lowest below plan; omitted when none was. */
    largestUnderForecast?: EnyoForecastSocExtreme;
    /** 24 values, one per local hour: summed signed deviation (actual − planned) of the scored slots starting in that hour, percentage points. */
    hourlyErrorPercentPoints: number[];
}

/**
 * One day of the room temperature forecast of one heat pump against the room temperature measured in the heating circuit
 * the forecast models (see {@link EnyoForecastAccuracyTypeEnum.RoomTemperature} for several circuits).
 */
export interface EnyoRoomTemperatureForecastScore {
    /** Mean forecast room temperature over the scored slots, °C. */
    forecastedRoomTemperatureC: number;
    /** Mean measured room temperature over the scored slots, °C. */
    actualRoomTemperatureC: number;
    /** Mean absolute deviation per scored slot, kelvin. */
    meanAbsoluteErrorKelvin: number;
    /** The slot where the room was warmer than forecast the most; omitted when none was. */
    largestOverForecast?: EnyoForecastTemperatureExtreme;
    /** The slot where the room was colder than forecast the most; omitted when none was. */
    largestUnderForecast?: EnyoForecastTemperatureExtreme;
    /** 24 values, one per local hour: summed signed deviation (measured − forecast) of the scored slots starting in that hour, kelvin. */
    hourlyErrorKelvin: number[];
}

/**
 * One day of one forecast series at one lead time, scored against what was measured.
 *
 * Exactly one of the forecast blocks is set: the one that matches `forecastType`
 * (`pvForecast` for {@link EnyoForecastAccuracyTypeEnum.PvProduction}, and so on).
 */
export interface EnyoForecastDayScore {
    /** Which forecast is scored; names the block that is set. */
    forecastType: EnyoForecastAccuracyTypeEnum;
    /** The appliance the series belongs to; omitted for a house-wide series. */
    applianceId?: string;
    /** The local calendar day of the site as a number `YYYYMMDD`, e.g. `20261204`. */
    day: number;
    /** How far ahead the scored forecast was made. */
    lead: EnyoForecastLeadEnum;
    /** Number of scored slots. Slots the app judged not meaningful are not counted. */
    scoredSlots: number;
    /** 24 values, one per local hour of the day: how many scored slots started in that hour. */
    hourlyScoredSlots: number[];
    /** Set for {@link EnyoForecastAccuracyTypeEnum.PvProduction}. */
    pvForecast?: EnyoPvForecastScore;
    /** Set for {@link EnyoForecastAccuracyTypeEnum.HomeConsumption}. */
    homeConsumptionForecast?: EnyoHomeConsumptionForecastScore;
    /** Set for {@link EnyoForecastAccuracyTypeEnum.HeatpumpConsumption}. */
    heatpumpConsumptionForecast?: EnyoHeatpumpConsumptionForecastScore;
    /** Set for {@link EnyoForecastAccuracyTypeEnum.BatterySoc}. */
    batterySocForecast?: EnyoBatterySocForecastScore;
    /** Set for {@link EnyoForecastAccuracyTypeEnum.RoomTemperature}. */
    roomTemperatureForecast?: EnyoRoomTemperatureForecastScore;
    /** Version of the scoring logic, so a change in how scores are made can be told apart from a change in forecast quality. */
    scorerVersion: string;
}

/** Whether a heating-curve controller sends its offset to the heat pump or only recommends it. */
export enum EnyoHeatingCurveModeEnum {
    /** The offset is sent to the heat pump. */
    Active = 'active',
    /** The offset is only recommended (shadow mode). */
    Shadow = 'shadow',
}

/** One day of one heating circuit under heating-curve optimisation. */
export interface EnyoHeatingCurveDay {
    /** The heat pump appliance the circuit belongs to. */
    heatpumpApplianceId: string;
    /** Index of the heating circuit on that heat pump. */
    circuitIndex: number;
    /** The local calendar day of the site as a number `YYYYMMDD`, e.g. `20261204`. */
    day: number;
    /** Whether the offset was sent to the heat pump or only recommended. */
    mode: EnyoHeatingCurveModeEnum;
    /** The flow offset the day was heated with, in kelvin, relative to the initial curve (negative = lowered). */
    offsetK: number;
    /** The offset the controller holds for cold days (the curve's slope), in kelvin. */
    coldOffsetK: number;
    /** The offset the controller holds for mild days (the curve's level), in kelvin. */
    mildOffsetK: number;
    /** The coldest linked room's mean temperature over the judged stretch of the day, °C. */
    roomEvalC: number;
    /** The room's target temperature, °C. */
    targetC: number;
    /** Outdoor mean temperature over the 24 hours before the judgement, °C. */
    outdoorMeanC: number;
    /** Estimated saving of heating electricity from the lowered curve, in percent. */
    estimatedSavingPercent: number;
}

/**
 * Whether an accuracy report covers finished days or the day still running.
 * Used by `EnergyAppDiagnostics.publishForecastAccuracy` and
 * `EnergyAppDiagnostics.publishHeatCurveOptimizationAccuracy`.
 */
export enum EnyoAccuracyReportModeEnum {
    /**
     * Final report of a local day that is over. Publish it once per day;
     * re-sending replaces the earlier report, so it is safe after a restart.
     * It also replaces any live report of the same day.
     */
    DailySummary = 'daily-summary',
    /**
     * The day still running, scored so far — same shape as the daily summary,
     * but not final. Republish it as often as useful (e.g. hourly); each live
     * report replaces the previous one of the same day, and the daily summary
     * replaces it after the day ends. A live report for a day that already has
     * a daily summary is ignored.
     */
    Live = 'live',
}

/**
 * Forecast accuracy, as published with
 * `EnergyAppDiagnostics.publishForecastAccuracy`: either the final scores of
 * finished days, or the scores of the day still running. Build the scores with
 * `ForecastDayScorer` — `takeCompletedDays()` for a daily summary,
 * `peekCurrentDay()` for a live report.
 */
export type EnyoForecastAccuracyReport =
    | {
        /** Final scores of finished local days. */
        mode: EnyoAccuracyReportModeEnum.DailySummary;
        /** One score per forecast series, finished local day and lead time. */
        scores: EnyoForecastDayScore[];
    }
    | {
        /** Scores of the day still running, not final. */
        mode: EnyoAccuracyReportModeEnum.Live;
        /** One score per forecast series, running local day and lead time, covering the slots measured so far. */
        scores: EnyoForecastDayScore[];
        /** ISO 8601 timestamp up to which the scores are current. */
        asOfIso: string;
    };

/**
 * Heating-curve optimisation accuracy, as published with
 * `EnergyAppDiagnostics.publishHeatCurveOptimizationAccuracy`: either the final
 * report of finished days, or the day still running.
 */
export type EnyoHeatCurveOptimizationAccuracyReport =
    | {
        /** Final report of finished local days. */
        mode: EnyoAccuracyReportModeEnum.DailySummary;
        /** One entry per heating circuit and finished local day. */
        days: EnyoHeatingCurveDay[];
    }
    | {
        /** The day still running, not final. */
        mode: EnyoAccuracyReportModeEnum.Live;
        /**
         * One entry per heating circuit for the running local day, judged on
         * the part of the day so far (e.g. `roomEvalC` is the mean up to `asOfIso`).
         */
        days: EnyoHeatingCurveDay[];
        /** ISO 8601 timestamp up to which the entries are current. */
        asOfIso: string;
    };
