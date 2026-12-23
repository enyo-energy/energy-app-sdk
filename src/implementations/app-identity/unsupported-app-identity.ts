import type {EnergyAppIdentity, EnyoAppToken, EnyoAppTokenOptions} from '../../packages/energy-app-identity.js';

/**
 * {@link EnergyAppIdentity} for an enyo Box that is older than the app-identity feature.
 *
 * `EnergyApp.useAppIdentity()` returns it there, so the hook itself never throws. `getToken()`
 * rejects, just like on a newer Box without a valid token, so an app handles both the same way.
 */
export class UnsupportedAppIdentity implements EnergyAppIdentity {
    /**
     * Always rejects: an older Box has no app token.
     *
     * @param _options - Ignored.
     * @returns A rejected promise
     */
    getToken(_options?: EnyoAppTokenOptions): Promise<EnyoAppToken> {
        return Promise.reject(new Error('This enyo Box does not support useAppIdentity() yet: it has no app token. Update the enyo Box.'));
    }
}
