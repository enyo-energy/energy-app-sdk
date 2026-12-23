/**
 * Options for {@link EnergyAppIdentity.getToken}.
 */
export interface EnyoAppTokenOptions {
    /**
     * The app's own fields, signed into the token as `app_claims`.
     *
     * Keys: letters, digits and `_`, at most 64 characters. Values: string, finite number or
     * boolean. At most 20 fields and 2 KB. enyo signs them as "this app on this Box asserted
     * them"; it does not check their content.
     */
    customClaims?: Record<string, string | number | boolean>;
}

/**
 * The app's current token, as returned by {@link EnergyAppIdentity.getToken}.
 */
export interface EnyoAppToken {
    /** The app token: a JWT signed by enyo, sent as `Authorization: Bearer <token>`. */
    token: string;
    /** When the token expires, as an ISO 8601 timestamp. */
    expiresAt: string;
}

/**
 * The app's signed identity: lets an energy app prove to any REST API (a vendor's or enyo's)
 * that a call comes from **enyo Box `<deviceId>`**, **app `<packageName>` version n**.
 *
 * The app gets one token (a JWT signed by enyo, valid 14 days) and sends it as a bearer token.
 * Needs no permission and no manifest entry.
 *
 * @example
 * ```typescript
 * const {token} = await energyApp.useAppIdentity().getToken({customClaims: {customer_id: 'C-17'}});
 *
 * await fetch('https://api.vendor.example/v1/readings', {
 *     method: 'POST',
 *     headers: {Authorization: `Bearer ${token}`, 'Content-Type': 'application/json'},
 *     body: JSON.stringify({readings}),
 * });
 * ```
 */
export interface EnergyAppIdentity {
    /**
     * Returns the app's current token. Call it per request and do not cache it: the Box replaces
     * the token when enyo rotates its key or revokes tokens. It is answered on the Box, without a
     * cloud round trip.
     *
     * With `customClaims` the token carries them as `app_claims`. The same fields again return the
     * cached token; other fields make the Box fetch a new one.
     *
     * @param options - Optional own fields to sign into the token.
     * @returns The token and its expiry
     * @throws Rejects when the Box has no valid token (never enrolled, offline longer than the
     *         token lives, revoked) or the custom fields are invalid.
     */
    getToken(options?: EnyoAppTokenOptions): Promise<EnyoAppToken>;
}
