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
    /** PV production per inverter, unit {@link EnyoForecastScoreUnitEnum.Wh}. */
    PvProduction = 'pv-production',
    /** Household base load without managed appliances, house-wide, unit {@link EnyoForecastScoreUnitEnum.Wh}. */
    HomeConsumption = 'home-consumption',
    /** Electrical consumption per heat pump, unit {@link EnyoForecastScoreUnitEnum.Wh}. */
    HeatpumpConsumption = 'heatpump-consumption',
    /** Planned against measured state of charge per battery, unit {@link EnyoForecastScoreUnitEnum.Percent}. */
    BatterySoc = 'battery-soc',
}

/** How far ahead of a slot the scored forecast was made. */
export enum EnyoForecastLeadEnum {
    /** The first forecast the slot had on its own local day (normally the one in force at midnight). */
    DayAhead = 'day-ahead',
    /** The forecast in force when the slot was twelve hours ahead. */
    TwelveHours = '12h',
    /** The forecast in force when the slot was six hours ahead. */
    SixHours = '6h',
    /** The forecast in force when the slot was one hour ahead. */
    OneHour = '1h',
    /** The forecast in force when the slot was fifteen minutes ahead. */
    FifteenMinutes = '15min',
}

/** The unit of {@link EnyoForecastDayScore} sums. */
export enum EnyoForecastScoreUnitEnum {
    /** Energy forecasts: slot values are mean power in W, sums are watt-hours. */
    Wh = 'Wh',
    /** A state of charge: slot values and sums are percent. */
    Percent = 'percent',
}

/**
 * The largest deviation of one day in one direction.
 *
 * `value` is actual minus forecast, signed: positive when more happened than forecast.
 * For energy forecasts it is the slot's mean power in watts, for `battery-soc` percentage points.
 */
export interface EnyoForecastExtreme {
    /** Actual minus forecast, signed. W for energy forecasts, percentage points for `battery-soc`. */
    value: number;
    /** Start of the slot the deviation happened in, ISO 8601. */
    atIso: string;
}

/** One day of one forecast series at one lead time, scored against what was measured. */
export interface EnyoForecastDayScore {
    /** Which forecast is scored. */
    forecastType: EnyoForecastAccuracyTypeEnum;
    /** The appliance the series belongs to; omitted for a house-wide series. */
    applianceId?: string;
    /** The local calendar day of the site as a number `YYYYMMDD`, e.g. `20261204`. */
    day: number;
    /** How far ahead the scored forecast was made. */
    lead: EnyoForecastLeadEnum;
    /** Unit of `forecastSum`, `actualSum` and `absErrorSum`. */
    unit: EnyoForecastScoreUnitEnum;
    /** Number of scored slots. Slots the app judged not meaningful are not counted. */
    slots: number;
    /** Sum of the forecast over the scored slots (Wh, or percent summed per slot). */
    forecastSum: number;
    /** Sum of the measured values over the scored slots (Wh, or percent summed per slot). */
    actualSum: number;
    /** Sum of the absolute deviations over the scored slots (Wh, or percentage points summed per slot). */
    absErrorSum: number;
    /** The slot where the measurement exceeded the forecast the most; omitted when none did. */
    maxOver?: EnyoForecastExtreme;
    /** The slot where the measurement fell short of the forecast the most; omitted when none did. */
    maxUnder?: EnyoForecastExtreme;
    /**
     * 24 values, one per local hour of the day: the summed signed deviation (actual minus forecast)
     * of the scored slots starting in that hour, in the unit of the sums.
     */
    hourlyErrorSum: number[];
    /** 24 values, one per local hour of the day: how many scored slots started in that hour. */
    hourlyCount: number[];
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
