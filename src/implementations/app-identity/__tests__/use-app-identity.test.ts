import {afterEach, describe, expect, it, vi} from 'vitest';
import {EnergyApp} from '../../../energy-app.js';
import {UnsupportedAppIdentity} from '../unsupported-app-identity.js';
import type {EnergyAppIdentity} from '../../../packages/energy-app-identity.js';

/**
 * Installs the given object as the host runtime the {@link EnergyApp} talks to.
 * @param runtime - The fake host runtime.
 */
function setRuntime(runtime: Record<string, unknown>): void {
    (globalThis as Record<string, unknown>).energyAppSdkInstance = runtime;
}

describe('EnergyApp.useAppIdentity', () => {
    afterEach(() => {
        delete (globalThis as Record<string, unknown>).energyAppSdkInstance;
    });

    it('delegates to the enyo Box when it provides the hook', async () => {
        const token = {token: 'jwt', expiresAt: '2027-01-06T00:00:00Z'};
        const platform: EnergyAppIdentity = {getToken: vi.fn(async () => token)};
        setRuntime({useAppIdentity: () => platform});

        const identity = new EnergyApp().useAppIdentity();

        expect(identity).toBe(platform);
        await expect(identity.getToken({customClaims: {customer_id: 'C-17'}})).resolves.toEqual(token);
        expect(platform.getToken).toHaveBeenCalledWith({customClaims: {customer_id: 'C-17'}});
    });

    it('returns an identity that rejects on an older enyo Box without the hook', async () => {
        setRuntime({});

        const identity = new EnergyApp().useAppIdentity();

        expect(identity).toBeInstanceOf(UnsupportedAppIdentity);
        await expect(identity.getToken()).rejects.toThrow(/does not support useAppIdentity/);
    });
});
