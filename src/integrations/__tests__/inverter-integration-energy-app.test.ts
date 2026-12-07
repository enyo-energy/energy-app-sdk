import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import {
    EnyoCommandAcknowledgeAnswerEnum,
    EnyoDataBusCommandAcknowledgeV1,
    EnyoDataBusMessage,
    EnyoDataBusMessageEnum,
    EnyoDataBusSetInverterFeedInLimitV1,
} from '../../types/enyo-data-bus-value.js';
import {EnyoApplianceAvailableFeaturesEnum, EnyoApplianceTypeEnum} from '../../types/enyo-appliance.js';
import {EnyoInverterApplianceAvailableFeaturesEnum} from '../../types/enyo-inverter-appliance.js';
import {EnyoSourceEnum} from '../../types/enyo-source.enum.js';
import {InverterIntegrationEnergyApp} from '../inverter-integration-energy-app.js';
import {IntegrationCommandResponse} from '../integration-types.js';

// The base class checks the SetInverterFeedInLimitV1 contract on the first
// command per appliance: it warns at most once, never blocks the command, and
// passes the handler's answer through unchanged.

const {Accepted, Rejected} = EnyoCommandAcknowledgeAnswerEnum;
const INVERTER = 'inv-1';

/** What the stubbed `useAppliances().getById` does. */
type GetById = (id: string) => Promise<unknown>;

/**
 * Installs a fake SDK on `globalThis`, as the integration base classes read it.
 *
 * @param getById - The appliance lookup the app will see.
 * @returns The sent messages, the subscribed listeners and the lookup spy.
 */
function installSdk(getById: GetById) {
    const sent: EnyoDataBusMessage[] = [];
    const listeners: Array<{types: EnyoDataBusMessageEnum[]; cb: (m: EnyoDataBusMessage) => void}> = [];
    const lookup = vi.fn(getById);
    (globalThis as Record<string, unknown>).energyAppSdkInstance = {
        useDataBus: () => ({
            listenForMessages: (types: EnyoDataBusMessageEnum[], cb: (m: EnyoDataBusMessage) => void) => {
                listeners.push({types, cb});
                return `listener-${listeners.length}`;
            },
            sendMessage: (messages: EnyoDataBusMessage[]) => sent.push(...messages),
            unsubscribe: () => undefined,
        }),
        useAppliances: () => ({getById: lookup}),
    };
    return {sent, listeners, lookup};
}

type Sdk = ReturnType<typeof installSdk>;

/** Hands `message` to every listener subscribed to its type, as the data bus would. */
function deliver(sdk: Sdk, message: EnyoDataBusMessage): void {
    for (const listener of sdk.listeners) {
        if (listener.types.includes(message.message)) listener.cb(message);
    }
}

/** Lets the fire-and-forget dispatch of a delivered message run to completion. */
const settle = () => new Promise<void>((resolve) => setTimeout(resolve, 0));

/** The acknowledgments the app sent. */
const acks = (sdk: Sdk) => sdk.sent.filter(
    (m): m is EnyoDataBusCommandAcknowledgeV1 => m.message === EnyoDataBusMessageEnum.CommandAcknowledgeV1,
);

let counter = 0;
/** A `SetInverterFeedInLimitV1` for {@link INVERTER}, with a fresh message id. */
const feedInLimit = (feedInLimitW: number | null = 0): EnyoDataBusSetInverterFeedInLimitV1 => ({
    id: `feed-in-${++counter}`,
    type: 'message',
    message: EnyoDataBusMessageEnum.SetInverterFeedInLimitV1,
    source: EnyoSourceEnum.Device,
    applianceId: INVERTER,
    timestampIso: new Date().toISOString(),
    data: {feedInLimitW},
});

/** An inverter app that records each command and answers with {@link response}. */
class TestInverter extends InverterIntegrationEnergyApp {
    readonly handled: EnyoDataBusSetInverterFeedInLimitV1[] = [];
    response: IntegrationCommandResponse = {answer: Accepted};

    constructor() {
        super({source: EnyoSourceEnum.Device, applianceIds: [INVERTER], autoStart: false, autoStopOnShutdown: false});
    }

    protected handleSetInverterFeedInLimit(
        message: EnyoDataBusSetInverterFeedInLimitV1,
    ): Promise<IntegrationCommandResponse> {
        this.handled.push(message);
        return Promise.resolve(this.response);
    }

    protected handleGridOperatorPowerLimitation(): Promise<IntegrationCommandResponse> {
        return Promise.resolve({answer: Accepted});
    }
}

/** An inverter appliance that breaks the contract: no `LimitPowerProduction`. */
const NON_COMPLIANT = {
    id: INVERTER,
    type: EnyoApplianceTypeEnum.Inverter,
    inverter: {availableFeatures: [EnyoInverterApplianceAvailableFeaturesEnum.PowerLimitation]},
};

describe('InverterIntegrationEnergyApp — SetInverterFeedInLimitV1 contract check', () => {
    let app: TestInverter;
    let warn: ReturnType<typeof vi.spyOn>;

    beforeEach(() => {
        warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    });

    afterEach(() => {
        app?.stop();
        warn.mockRestore();
    });

    /**
     * Starts a fresh app against an SDK whose lookup behaves as given.
     *
     * @param getById - The appliance lookup.
     * @returns The fake SDK.
     */
    function start(getById: GetById): Sdk {
        const sdk = installSdk(getById);
        app = new TestInverter();
        app.start();
        return sdk;
    }

    it('warns once per appliance, handles every command and passes the answer through', async () => {
        const sdk = start(async () => NON_COMPLIANT);

        deliver(sdk, feedInLimit(0));
        await settle();
        app.response = {answer: Rejected, rejectionReason: 'register write failed'};
        deliver(sdk, feedInLimit(null));
        await settle();

        expect(warn).toHaveBeenCalledTimes(1);
        expect(String(warn.mock.calls[0][0])).toContain('LimitPowerProduction');
        expect(sdk.lookup).toHaveBeenCalledTimes(1);

        expect(app.handled.map((m) => m.data.feedInLimitW)).toEqual([0, null]);
        expect(acks(sdk).map((a) => [a.applianceId, a.data.answer, a.data.rejectionReason])).toEqual([
            [INVERTER, Accepted, undefined],
            [INVERTER, Rejected, 'register write failed'],
        ]);
    });

    it('does not warn when the appliance meets the contract', async () => {
        const sdk = start(async () => ({
            ...NON_COMPLIANT,
            availableFeatures: [EnyoApplianceAvailableFeaturesEnum.LimitPowerProduction],
        }));

        deliver(sdk, feedInLimit());
        await settle();

        expect(warn).not.toHaveBeenCalled();
        expect(acks(sdk).map((a) => a.data.answer)).toEqual([Accepted]);
    });

    it('still handles and acknowledges the command when the lookup rejects', async () => {
        const sdk = start(async () => {
            throw new Error('appliance store unavailable');
        });

        deliver(sdk, feedInLimit());
        await settle();

        expect(warn).not.toHaveBeenCalled();
        expect(app.handled).toHaveLength(1);
        expect(acks(sdk).map((a) => a.data.answer)).toEqual([Accepted]);
    });

    it('still handles and acknowledges the command when the appliance is unknown', async () => {
        const sdk = start(async () => null);

        deliver(sdk, feedInLimit());
        await settle();

        expect(warn).not.toHaveBeenCalled();
        expect(app.handled).toHaveLength(1);
        expect(acks(sdk).map((a) => a.data.answer)).toEqual([Accepted]);
    });
});
