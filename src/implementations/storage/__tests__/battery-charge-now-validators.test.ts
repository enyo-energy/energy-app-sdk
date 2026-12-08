import {describe, expect, it} from 'vitest';
import {
    EnyoBatteryChargeNowStateEnum,
    EnyoBatteryChargeNowStopReasonEnum,
    EnyoDataBusMessageEnum,
    EnyoDataBusRequestBatteryChargeNowV1,
} from '../../../types/enyo-data-bus-value.js';
import {EnyoBatteryFeature} from '../../../types/enyo-battery-appliance.js';
import {EnyoSourceEnum} from '../../../types/enyo-source.enum.js';
import {
    batteryChargeNowRunsUntilFull,
    resolveBatteryChargeNowTargetSoc,
    validateBatteryChargeNowRequest,
} from '../battery-charge-now-validators.js';

const {Accepted, Rejected} = EnyoBatteryChargeNowStateEnum;

function request(data: EnyoDataBusRequestBatteryChargeNowV1['data'] = {}): EnyoDataBusRequestBatteryChargeNowV1 {
    return {
        id: 'req-1',
        type: 'message',
        message: EnyoDataBusMessageEnum.RequestBatteryChargeNowV1,
        source: EnyoSourceEnum.Cloud,
        applianceId: 'battery-1',
        timestampIso: '2026-11-01T10:00:00.000Z',
        data,
    };
}

describe('validateBatteryChargeNowRequest', () => {
    it('accepts a bare request and charges to 100 %', () => {
        expect(validateBatteryChargeNowRequest(request())).toEqual({state: Accepted, effectiveTargetSocPercent: 100});
    });

    it.each([0, 101, NaN])('rejects targetSocPercent %s as invalid', (targetSocPercent) => {
        expect(validateBatteryChargeNowRequest(request({targetSocPercent}))).toEqual({
            state: Rejected,
            stopReason: EnyoBatteryChargeNowStopReasonEnum.InvalidRequest,
            effectiveTargetSocPercent: undefined,
        });
    });

    it.each([0, -5, Infinity])('rejects maxDurationMinutes %s as invalid', (maxDurationMinutes) => {
        expect(validateBatteryChargeNowRequest(request({maxDurationMinutes})).stopReason)
            .toBe(EnyoBatteryChargeNowStopReasonEnum.InvalidRequest);
    });

    it('rejects when control is not allowed', () => {
        expect(validateBatteryChargeNowRequest(request(), {controlAllowed: false}).stopReason)
            .toBe(EnyoBatteryChargeNowStopReasonEnum.ControlNotAllowed);
    });

    it('rejects when the features list has no charge feature', () => {
        const features = [EnyoBatteryFeature.ChargeLimitation, EnyoBatteryFeature.DischargeLimitation];
        expect(validateBatteryChargeNowRequest(request(), {features}).stopReason)
            .toBe(EnyoBatteryChargeNowStopReasonEnum.ControlNotAllowed);
    });

    it.each([
        EnyoBatteryFeature.ManualCharge,
        EnyoBatteryFeature.GridCharging,
        EnyoBatteryFeature.GridChargeFullPowerOnly,
    ])('accepts a battery that lists %s', (feature) => {
        expect(validateBatteryChargeNowRequest(request(), {features: [EnyoBatteryFeature.ChargeLimitation, feature]}).state)
            .toBe(Accepted);
    });

    it('accepts a battery without a features list', () => {
        expect(validateBatteryChargeNowRequest(request(), {}).state).toBe(Accepted);
    });

    it('caps the target at maxSoC', () => {
        expect(validateBatteryChargeNowRequest(request(), {maxSoC: 90, features: [EnyoBatteryFeature.ManualCharge]}))
            .toEqual({state: Accepted, effectiveTargetSocPercent: 90});
    });

    it('rejects when the battery already is at the effective target', () => {
        expect(validateBatteryChargeNowRequest(request({targetSocPercent: 80}), undefined, 80)).toEqual({
            state: Rejected,
            stopReason: EnyoBatteryChargeNowStopReasonEnum.AlreadyAtTarget,
            effectiveTargetSocPercent: 80,
        });
        expect(validateBatteryChargeNowRequest(request(), {maxSoC: 95}, 96).stopReason)
            .toBe(EnyoBatteryChargeNowStopReasonEnum.AlreadyAtTarget);
    });

    it('accepts when the battery is below the target', () => {
        expect(validateBatteryChargeNowRequest(request(), undefined, 42).state).toBe(Accepted);
    });
});

describe('validateBatteryChargeNowRequest for a full-power-only battery', () => {
    const {GridChargeFullPowerOnly, GridChargeFullPowerStoppable} = EnyoBatteryFeature;
    const unstoppable = {features: [GridChargeFullPowerOnly], maxChargingPowerW: 5000, maxSoC: 90};
    const stoppable = {features: [GridChargeFullPowerOnly, GridChargeFullPowerStoppable], maxChargingPowerW: 5000, maxSoC: 90};

    it('accepts a bare request and charges to 100 %, ignoring maxSoC', () => {
        expect(validateBatteryChargeNowRequest(request(), unstoppable, 50))
            .toEqual({state: Accepted, effectiveTargetSocPercent: 100});
    });

    it('rejects a target below 100 when the charge cannot be stopped', () => {
        expect(validateBatteryChargeNowRequest(request({targetSocPercent: 80}), unstoppable, 50).stopReason)
            .toBe(EnyoBatteryChargeNowStopReasonEnum.ControlNotAllowed);
        expect(validateBatteryChargeNowRequest(request({targetSocPercent: 100}), unstoppable, 50).state)
            .toBe(Accepted);
    });

    it.each([unstoppable, stoppable])('rejects allowGridCharging: false', (metadata) => {
        expect(validateBatteryChargeNowRequest(request({allowGridCharging: false}), metadata, 50).stopReason)
            .toBe(EnyoBatteryChargeNowStopReasonEnum.ControlNotAllowed);
    });

    it('accepts a target below 100 and caps at maxSoC when the charge can be stopped', () => {
        expect(validateBatteryChargeNowRequest(request({targetSocPercent: 80}), stoppable, 50))
            .toEqual({state: Accepted, effectiveTargetSocPercent: 80});
        expect(validateBatteryChargeNowRequest(request(), stoppable, 50))
            .toEqual({state: Accepted, effectiveTargetSocPercent: 90});
    });

    it('accepts maxDurationMinutes, which the energy manager does not apply', () => {
        expect(validateBatteryChargeNowRequest(request({maxDurationMinutes: 30}), unstoppable, 20))
            .toEqual({state: Accepted, effectiveTargetSocPercent: 100});
        expect(batteryChargeNowRunsUntilFull(unstoppable)).toBe(true);
    });

    it('rejects as already at target only when full', () => {
        expect(validateBatteryChargeNowRequest(request(), unstoppable, 95).state).toBe(Accepted);
        expect(validateBatteryChargeNowRequest(request(), unstoppable, 100).stopReason)
            .toBe(EnyoBatteryChargeNowStopReasonEnum.AlreadyAtTarget);
    });
});

describe('batteryChargeNowRunsUntilFull', () => {
    it('is true only for a full-power-only battery that is not stoppable', () => {
        const {GridChargeFullPowerOnly, GridChargeFullPowerStoppable, ManualCharge} = EnyoBatteryFeature;
        expect(batteryChargeNowRunsUntilFull({features: [GridChargeFullPowerOnly]})).toBe(true);
        expect(batteryChargeNowRunsUntilFull({features: [GridChargeFullPowerOnly, GridChargeFullPowerStoppable]})).toBe(false);
        expect(batteryChargeNowRunsUntilFull({features: [ManualCharge]})).toBe(false);
        expect(batteryChargeNowRunsUntilFull({})).toBe(false);
        expect(batteryChargeNowRunsUntilFull(undefined)).toBe(false);
    });
});

describe('resolveBatteryChargeNowTargetSoc', () => {
    it('defaults to 100 and takes the lower of target and maxSoC', () => {
        expect(resolveBatteryChargeNowTargetSoc(undefined)).toBe(100);
        expect(resolveBatteryChargeNowTargetSoc(70, {maxSoC: 90})).toBe(70);
        expect(resolveBatteryChargeNowTargetSoc(undefined, {maxSoC: 90})).toBe(90);
    });

    it('is 100 for a battery whose charge runs until full', () => {
        const features = [EnyoBatteryFeature.GridChargeFullPowerOnly];
        expect(resolveBatteryChargeNowTargetSoc(70, {features, maxSoC: 90})).toBe(100);
    });
});
