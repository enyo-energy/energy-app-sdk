/**
 * Whether, and how, the energy manager may steer a PV inverter.
 *
 * The answer comes from two places — the inverter's own metadata
 * (`controlAllowed`, `blockFeedInOnNegativePrices`, the declared features) and
 * the house-wide energy manager setting `pvControl`. These pure functions combine
 * them, so the cockpit, the energy manager and the inverter app reach the same
 * answer.
 */

import {EnyoApplianceAvailableFeaturesEnum} from '../../types/enyo-appliance.js';
import type {EnyoAppliance} from '../../types/enyo-appliance.js';
import {EnyoInverterApplianceAvailableFeaturesEnum} from '../../types/enyo-inverter-appliance.js';
import type {EnyoInverterApplianceMetadata} from '../../types/enyo-inverter-appliance.js';
import type {EnergyManagerSettingValues} from '../../types/enyo-energy-manager-settings.js';

/** The setting values these functions read. */
export type PvControlSettings = Pick<EnergyManagerSettingValues, 'pvControl'>;

/**
 * Whether the energy manager may steer this inverter for optimisation.
 *
 * A §14a production limitation is not an optimisation and is executed
 * regardless — do not gate it on this.
 *
 * @param metadata - The inverter's metadata; `undefined` when it has none.
 * @param settings - The energy manager settings (or just the PV ones).
 * @returns `true` unless the inverter forbids control (`controlAllowed` is
 *   `false`) or the owner switched PV control off (`pvControl` is `false`).
 *   An unset `pvControl` counts as `true`.
 *
 * @example
 * ```typescript
 * isPvControlled({controlAllowed: true}, {});                   // true
 * isPvControlled({controlAllowed: false}, {pvControl: true});   // false
 * isPvControlled({}, {pvControl: false});                       // false
 * ```
 */
export function isPvControlled(
    metadata: Pick<EnyoInverterApplianceMetadata, 'controlAllowed'> | undefined,
    settings: PvControlSettings | undefined,
): boolean {
    return metadata?.controlAllowed !== false && settings?.pvControl !== false;
}

/**
 * Whether feed-in of this inverter is to be held at 0 W while the price that
 * pays for feed-in is negative.
 *
 * `true` when the inverter's own
 * {@link EnyoInverterApplianceMetadata.blockFeedInOnNegativePrices} is `true`
 * and the energy manager may steer it ({@link isPvControlled}).
 *
 * Says nothing about the price itself, nor about whether the inverter can
 * follow the command — check `LimitPowerProduction` and
 * {@link checkInverterFeedInLimitContract} for that.
 *
 * @param metadata - The inverter's metadata; `undefined` when it has none.
 * @param settings - The energy manager settings (or just `pvControl`).
 * @returns `true` when feed-in is to be blocked at negative prices.
 *
 * @example
 * ```typescript
 * isInverterFeedInBlockedOnNegativePrices({blockFeedInOnNegativePrices: true}, {});                  // true
 * isInverterFeedInBlockedOnNegativePrices({blockFeedInOnNegativePrices: true}, {pvControl: false});  // false
 * ```
 */
export function isInverterFeedInBlockedOnNegativePrices(
    metadata: Pick<EnyoInverterApplianceMetadata, 'controlAllowed' | 'blockFeedInOnNegativePrices'> | undefined,
    settings: PvControlSettings | undefined,
): boolean {
    return isPvControlled(metadata, settings) && metadata?.blockFeedInOnNegativePrices === true;
}

/**
 * Checks an inverter appliance against the `SetInverterFeedInLimitV1`
 * contract: an app that handles the command declares
 * {@link EnyoApplianceAvailableFeaturesEnum.LimitPowerProduction} and exactly
 * one of {@link EnyoInverterApplianceAvailableFeaturesEnum.FeedInLimitation}
 * or {@link EnyoInverterApplianceAvailableFeaturesEnum.PowerLimitation}.
 *
 * Without `LimitPowerProduction` energy managers never send the command;
 * without one of the two limitation features they cannot tell whether `0`
 * blocks only the export or the whole production.
 *
 * @param appliance - The inverter appliance as the app publishes it.
 * @returns Human-readable warnings; empty when the contract is met.
 *
 * @example
 * ```typescript
 * const warnings = checkInverterFeedInLimitContract(appliance);
 * warnings.forEach((w) => console.warn(w));
 * ```
 */
export function checkInverterFeedInLimitContract(
    appliance: Pick<EnyoAppliance, 'id' | 'availableFeatures' | 'inverter'>,
): string[] {
    const warnings: string[] = [];
    if (!appliance.availableFeatures?.includes(EnyoApplianceAvailableFeaturesEnum.LimitPowerProduction)) {
        warnings.push(
            `Inverter ${appliance.id} handles SetInverterFeedInLimitV1 but does not declare ` +
                '`LimitPowerProduction` — energy managers will never send it the command.',
        );
    }
    const features = appliance.inverter?.availableFeatures ?? [];
    const feedIn = features.includes(EnyoInverterApplianceAvailableFeaturesEnum.FeedInLimitation);
    const power = features.includes(EnyoInverterApplianceAvailableFeaturesEnum.PowerLimitation);
    if (!feedIn && !power) {
        warnings.push(
            `Inverter ${appliance.id} handles SetInverterFeedInLimitV1 but declares neither ` +
                '`FeedInLimitation` nor `PowerLimitation` — a sender cannot tell whether the limit caps ' +
                'export or production. If in doubt, declare `PowerLimitation`.',
        );
    } else if (feedIn && power) {
        warnings.push(
            `Inverter ${appliance.id} declares both \`FeedInLimitation\` and \`PowerLimitation\` — declare ` +
                'exactly one, the one that matches what SetInverterFeedInLimitV1 caps on this device.',
        );
    }
    return warnings;
}
