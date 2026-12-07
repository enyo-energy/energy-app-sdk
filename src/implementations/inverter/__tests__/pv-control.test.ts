import {describe, expect, it} from 'vitest';
import {EnyoApplianceAvailableFeaturesEnum} from '../../../types/enyo-appliance.js';
import {EnyoInverterApplianceAvailableFeaturesEnum} from '../../../types/enyo-inverter-appliance.js';
import {
    checkInverterFeedInLimitContract,
    isInverterFeedInBlockedOnNegativePrices,
    isPvControlled,
} from '../pv-control.js';

describe('isPvControlled', () => {
    it('is on unless the inverter or the owner says no', () => {
        expect(isPvControlled(undefined, undefined)).toBe(true);
        expect(isPvControlled({}, {})).toBe(true);
        expect(isPvControlled({controlAllowed: true}, {pvControl: true})).toBe(true);
        expect(isPvControlled({controlAllowed: false}, {pvControl: true})).toBe(false);
        expect(isPvControlled({controlAllowed: true}, {pvControl: false})).toBe(false);
    });
});

describe('isInverterFeedInBlockedOnNegativePrices', () => {
    it('follows the inverter flag', () => {
        expect(isInverterFeedInBlockedOnNegativePrices({blockFeedInOnNegativePrices: true}, {})).toBe(true);
        expect(isInverterFeedInBlockedOnNegativePrices({blockFeedInOnNegativePrices: false}, {})).toBe(false);
        expect(isInverterFeedInBlockedOnNegativePrices({}, {})).toBe(false);
        expect(isInverterFeedInBlockedOnNegativePrices(undefined, {})).toBe(false);
    });

    it('never blocks an inverter that may not be steered', () => {
        const flagged = {blockFeedInOnNegativePrices: true};
        expect(isInverterFeedInBlockedOnNegativePrices({...flagged, controlAllowed: false}, {})).toBe(false);
        expect(isInverterFeedInBlockedOnNegativePrices(flagged, {pvControl: false})).toBe(false);
        expect(isInverterFeedInBlockedOnNegativePrices(flagged, {pvControl: true})).toBe(true);
    });
});

describe('checkInverterFeedInLimitContract', () => {
    const appliance = (
        features: EnyoApplianceAvailableFeaturesEnum[] | undefined,
        inverterFeatures: EnyoInverterApplianceAvailableFeaturesEnum[] | undefined,
    ) => ({id: 'inv-1', availableFeatures: features, inverter: {availableFeatures: inverterFeatures}});
    const LPP = [EnyoApplianceAvailableFeaturesEnum.LimitPowerProduction];

    it('passes with LimitPowerProduction and exactly one limitation feature', () => {
        expect(checkInverterFeedInLimitContract(
            appliance(LPP, [EnyoInverterApplianceAvailableFeaturesEnum.FeedInLimitation]),
        )).toEqual([]);
        expect(checkInverterFeedInLimitContract(
            appliance(LPP, [EnyoInverterApplianceAvailableFeaturesEnum.PowerLimitation]),
        )).toEqual([]);
    });

    it('warns without LimitPowerProduction', () => {
        const warnings = checkInverterFeedInLimitContract(
            appliance(undefined, [EnyoInverterApplianceAvailableFeaturesEnum.PowerLimitation]),
        );
        expect(warnings).toHaveLength(1);
        expect(warnings[0]).toContain('LimitPowerProduction');
    });

    it('warns with neither or both limitation features', () => {
        expect(checkInverterFeedInLimitContract(appliance(LPP, undefined))[0]).toContain('neither');
        expect(checkInverterFeedInLimitContract(appliance(LPP, [
            EnyoInverterApplianceAvailableFeaturesEnum.FeedInLimitation,
            EnyoInverterApplianceAvailableFeaturesEnum.PowerLimitation,
        ]))[0]).toContain('both');
    });
});
