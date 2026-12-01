/**
 * Answer to "does this model support feature X?": yes, only with an accessory,
 * checked and no, or not declared.
 *
 * A model's `features` only list what works, so a missing feature is
 * ambiguous. `unsupportedFeatures` lists what has been checked and does not
 * work, and `featuresRequiringAccessory` marks features that only work with
 * an extra accessory. {@link getModelFeatureSupport} combines the three lists,
 * so sales, the enyo Store, comparisons and onboarding show ✓ / ◐ / ✗ / ? the
 * same way.
 */

import {
    EnergyAppModelFeatureEnum,
    EnergyAppModelFeatureSupportEnum,
} from '../../energy-app-model-feature.enum.js';
import type {EnergyAppPackageCompatibilityModel} from '../../energy-app-package-definition.js';

/**
 * Tells whether a model supports a feature.
 *
 * @param model - The model entry (or just its feature lists); `undefined`
 *   when no model is known.
 * @param feature - The feature asked about.
 * @returns `RequiresAccessory` when it is in `features` and
 *   `featuresRequiringAccessory`, `Supported` when it is in `features` only,
 *   `Unsupported` when it is in `unsupportedFeatures`, else `Unknown`.
 *   `features` wins should a malformed declaration list it in both
 *   `features` and `unsupportedFeatures`; an accessory entry without the
 *   feature in `features` is ignored.
 *
 * @example
 * ```typescript
 * const battery = {features: [], unsupportedFeatures: [EnergyAppModelFeatureEnum.BatteryChargingFromGrid]};
 * getModelFeatureSupport(battery, EnergyAppModelFeatureEnum.BatteryChargingFromGrid);
 * // EnergyAppModelFeatureSupportEnum.Unsupported
 * getModelFeatureSupport(battery, EnergyAppModelFeatureEnum.BatteryHold);
 * // EnergyAppModelFeatureSupportEnum.Unknown
 * ```
 */
export function getModelFeatureSupport(
    model: Partial<Pick<EnergyAppPackageCompatibilityModel, 'features' | 'unsupportedFeatures' | 'featuresRequiringAccessory'>> | undefined,
    feature: EnergyAppModelFeatureEnum,
): EnergyAppModelFeatureSupportEnum {
    if (Array.isArray(model?.features) && model.features.includes(feature)) {
        return Array.isArray(model.featuresRequiringAccessory) && model.featuresRequiringAccessory.includes(feature)
            ? EnergyAppModelFeatureSupportEnum.RequiresAccessory
            : EnergyAppModelFeatureSupportEnum.Supported;
    }
    if (Array.isArray(model?.unsupportedFeatures) && model.unsupportedFeatures.includes(feature)) {
        return EnergyAppModelFeatureSupportEnum.Unsupported;
    }
    return EnergyAppModelFeatureSupportEnum.Unknown;
}
