import {EnyoTariffPricingTypeEnum} from "./enyo-electricity-tariff.js";


/**
 * Represents complete energy tariff information carried on the data bus by
 * `EnergyTariffUpdateV1`.
 *
 * Predates {@link EnergyAppElectricityTariff.publishPrices}, which is the
 * supported way to publish prices for a tariff slot. This shape still carries a
 * `tariffId`, a concept the tariff API no longer has — the two are not
 * interchangeable, and new code should publish through the tariff API.
 */
export interface EnyoEnergyPrices {
    /**
     * Identifier of the tariff stored now. Like {@link type}, it does not change
     * for a window in the past.
     */
    tariffId: string;
    /**
     * Pricing type of the tariff stored now. For a window in the past, the tariff
     * that applied to a slot may have been a different one — see
     * {@link EnyoEnergyPriceEntry.tariffType}.
     */
    type: EnyoTariffPricingTypeEnum;
    /** Pricing data structure */
    prices: EnyoEnergyPriceEntry[];
}

export interface EnyoEnergyPriceEntry {
    /** Start time of this 15-minute interval in ISO format */
    timestampIso: string;
    /** Price per kWh for electricity consumption during this interval */
    consumptionPricePerKwh: number;
    /** Optional price per kWh for grid feed-in during this interval */
    feedInPricePerKwh?: number;
    currency: string;
    /**
     * Pricing type of the tariff that priced THIS slot: the tariff that applied at
     * the slot's start, which for a past slot may differ from the tariff stored
     * today ({@link EnyoEnergyPrices.type}). Absent where the host has no record of
     * which tariff applied — treat the slot as priced by {@link EnyoEnergyPrices.type}.
     *
     * Only this shape carries it: the tariff API's
     * `useElectricityTariff().getPrices(direction, range)` prices every slot by the
     * tariff stored now and states no per-slot tariff.
     */
    tariffType?: EnyoTariffPricingTypeEnum;
}