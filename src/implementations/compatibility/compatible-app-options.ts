/**
 * Finds every way a device can be connected across several packages, so the
 * user can choose between them.
 *
 * A package only knows its own compatibility list. The enyo Store and
 * onboarding see all packages, and when two of them support the same model —
 * a cloud app and a local Modbus app, say — they present one option per
 * package and connection type. {@link findCompatibleAppOptions} is that logic,
 * exported so every consumer matches and orders the options the same way.
 */

import {
    EnergyAppPackageCompatibilityStatus,
    EnergyAppPackageConnectionTypeEnum,
} from '../../energy-app-package-definition.js';
import type {
    EnergyAppPackageCompatibilityModel,
    EnergyAppPackageCompatibilityVendor,
    EnergyAppPackageConnectionOption,
    EnergyAppPackageDefinition,
    EnergyAppModelFeatureNotes,
    EnergyAppModelRequirementNotes,
} from '../../energy-app-package-definition.js';
import type {
    EnergyAppModelFeatureEnum,
    EnergyAppModelGridOperatorControlInterfaceEnum,
    EnergyAppModelLimitationEnum,
    EnergyAppModelRequirementEnum,
    EnergyAppModelSystemTypeEnum,
    EnergyAppModelTemperatureEnum,
    EnergyAppModelVerificationEnum,
} from '../../energy-app-model-feature.enum.js';
import type {EnyoOnboardingTranslatedContent} from '../../types/enyo-onboarding.js';
import {isYearInCompatibilityRange} from './compatibility-validators.js';
import {normalizeCompatibilityName} from './compatibility-names.js';
import {
    ENERGY_APP_CONNECTION_TYPE_SCOPES,
    EnergyAppConnectionScopeEnum,
    getEffectiveConnectionTypes,
} from './connection-types.js';
import {EnergyAppGridOperatorControlSummaryEnum, getGridOperatorControlSummary} from './grid-operator-control.js';
import {EnergyAppModelOptimizationLevelEnum, getModelOptimizationLevel} from './optimization-level.js';

/** The parts of a package definition {@link findCompatibleAppOptions} reads. */
export type CompatibleAppSource = Pick<EnergyAppPackageDefinition, 'packageName' | 'compatibility'> &
    Partial<Pick<EnergyAppPackageDefinition, 'connectionTypes' | 'categories'>>;

/** The device the user wants to connect. */
export interface CompatibleAppQuery {
    /** The vendor, matched case-insensitively against `vendorName`. */
    vendorName: string;
    /**
     * The model, matched case-insensitively against `modelName`. Omit when the
     * user only knows the vendor: every package declaring the vendor is then
     * offered once per connection type, without model details.
     */
    modelName?: string;
    /**
     * The model year, matched against `modelYears` with
     * `isYearInCompatibilityRange()`. Omit to match every generation.
     */
    year?: number;
}

/** One way to connect the queried device: a package with one connection type. */
export interface CompatibleAppOption<T extends CompatibleAppSource = CompatibleAppSource> {
    /** The package's `packageName`. */
    packageName: string;
    /** The package definition the option comes from, as passed in. */
    definition: T;
    /**
     * The connection type of this option. Absent when the package declares no
     * connection type for the device; it then yields a single option.
     */
    connectionType?: EnergyAppPackageConnectionTypeEnum;
    /** Local or cloud, from `ENERGY_APP_CONNECTION_TYPE_SCOPES`; absent with {@link connectionType}. */
    scope?: EnergyAppConnectionScopeEnum;
    /**
     * Whether the package marks this connection as `recommended` for the
     * device. Recommended options come first. `false` without a connection
     * type.
     */
    recommended: boolean;
    /** The matching vendor entry. */
    vendor: EnergyAppPackageCompatibilityVendor;
    /**
     * The matching model entry. Absent when the query names no model, or when
     * the vendor is declared brand-wide (an empty `models` list).
     */
    model?: EnergyAppPackageCompatibilityModel;
    /** The effective status: the model's, else the vendor's, else compatible. */
    status: EnergyAppPackageCompatibilityStatus;
    /**
     * The model's features that work over this connection: the model's
     * `features` without the connection option's `unsupportedFeatures`.
     * Empty without a model.
     */
    features: EnergyAppModelFeatureEnum[];
    /**
     * The features that do not work: the model's `unsupportedFeatures` plus
     * the connection option's. The option's count even without a model.
     */
    unsupportedFeatures: EnergyAppModelFeatureEnum[];
    /** How the model's declaration was verified; absent when not declared or without a model. */
    verification?: EnergyAppModelVerificationEnum;
    /** The model's translated note for customers and sales; absent when not declared or without a model. */
    customerNote?: EnyoOnboardingTranslatedContent[];
    /**
     * How far the energy manager can optimise the model, from
     * `getModelOptimizationLevel()` with the package's categories.
     */
    optimizationLevel: EnergyAppModelOptimizationLevelEnum;
    /** The model's requirements plus the connection option's, each once. */
    requirements: EnergyAppModelRequirementEnum[];
    /** The model's limitations plus the connection option's, each once. */
    limitations: EnergyAppModelLimitationEnum[];
    /**
     * The model's §14a interfaces; `undefined` when not declared or without a
     * model, empty when the model cannot be dimmed under §14a.
     */
    gridOperatorControlInterfaces?: EnergyAppModelGridOperatorControlInterfaceEnum[];
    /** {@link gridOperatorControlInterfaces} as one displayable value, from `getGridOperatorControlSummary()`. */
    gridOperatorControl: EnergyAppGridOperatorControlSummaryEnum;
    /** Whether the package is the vendor's `defaultEnergyApp`. */
    defaultEnergyApp: boolean;
    /** The temperatures the app reads from the model; absent when not declared or without a model. */
    readableTemperatures?: EnergyAppModelTemperatureEnum[];
    /**
     * How often fresh values arrive, in seconds: the connection option's
     * `readingIntervalSeconds`, else the model's; absent when neither declares one.
     */
    readingIntervalSeconds?: number;
    /** The model's short note per feature; absent when not declared or without a model. */
    featureNotes?: EnergyAppModelFeatureNotes;
    /**
     * The working {@link features} that need an extra accessory: the model's
     * `featuresRequiringAccessory` limited to this option's {@link features},
     * so never a feature the option does not offer. Empty when none is
     * declared or without a model.
     */
    featuresRequiringAccessory: EnergyAppModelFeatureEnum[];
    /**
     * The short note per requirement: the model's, overridden per requirement
     * by the connection option's; absent when neither declares one.
     */
    requirementNotes?: EnergyAppModelRequirementNotes;
    /** The model's PV / storage system type; absent when not declared or without a model. */
    systemType?: EnergyAppModelSystemTypeEnum;
}

/**
 * Lists every package and connection type that can connect the queried
 * device, best option first.
 *
 * Matching: the vendor by name; with a `modelName`, every model entry of that
 * name whose `modelYears` contain `year` (all generations without a year). A
 * vendor with an empty `models` list is brand-wide and matches every model. A
 * package that declares the vendor but not the model yields nothing for it.
 *
 * Each match yields one option per effective connection option (see
 * `getEffectiveConnectionTypes()`), or one option without a connection type
 * when none is declared. A connection option's `requirements`, `limitations`
 * and `unsupportedFeatures` are merged into the model's; its
 * `readingIntervalSeconds` and `requirementNotes` override the model's.
 *
 * Order:
 * 1. compatible before not compatible;
 * 2. `recommended` before the rest — across packages;
 * 3. without a `modelName`: the vendor's `defaultEnergyApp` first;
 * 4. more working features first;
 * 5. local before cloud, then options without a connection type;
 * 6. the vendor's `defaultEnergyApp` first (when a model was queried);
 * 7. by package name and connection type, so the order is stable.
 *
 * @param definitions - All candidate packages.
 * @param query - The device to connect; see {@link CompatibleAppQuery}.
 * @returns The options, best first; empty when no package declares the device.
 *
 * @example
 * ```typescript
 * const options = findCompatibleAppOptions(allPackages, {vendorName: 'Daikin', modelName: 'Altherma 3 H'});
 * // [{packageName: 'daikin-modbus', connectionType: 'modbus-tcp', scope: 'local', recommended: true, ...},
 * //  {packageName: 'daikin-cloud', connectionType: 'cloud', scope: 'cloud', recommended: false, ...}]
 * ```
 */
export function findCompatibleAppOptions<T extends CompatibleAppSource>(
    definitions: readonly T[],
    query: CompatibleAppQuery,
): CompatibleAppOption<T>[] {
    const vendorKey = normalizeCompatibilityName(query.vendorName);
    const modelKey = query.modelName !== undefined ? normalizeCompatibilityName(query.modelName) : undefined;
    const options: CompatibleAppOption<T>[] = [];

    for (const definition of definitions) {
        for (const vendor of definition.compatibility ?? []) {
            if (typeof vendor?.vendorName !== 'string' || normalizeCompatibilityName(vendor.vendorName) !== vendorKey) {
                continue;
            }
            for (const model of matchModels(vendor, modelKey, query.year)) {
                options.push(...toOptions(definition, vendor, model));
            }
        }
    }

    return options.sort((a, b) => compareOptions(a, b, modelKey !== undefined));
}

/**
 * The model entries of a vendor that match the query.
 *
 * @param vendor - The vendor entry.
 * @param modelKey - The normalized model name, or `undefined` for a vendor-only query.
 * @param year - The queried year, if any.
 * @returns The matching models; `[undefined]` for a vendor-level match without a model.
 */
function matchModels(
    vendor: EnergyAppPackageCompatibilityVendor,
    modelKey: string | undefined,
    year: number | undefined,
): (EnergyAppPackageCompatibilityModel | undefined)[] {
    const models = Array.isArray(vendor.models) ? vendor.models : [];
    if (modelKey === undefined || models.length === 0) return [undefined];
    return models.filter((model) =>
        typeof model?.modelName === 'string' &&
        normalizeCompatibilityName(model.modelName) === modelKey &&
        (year === undefined || isYearInCompatibilityRange(model.modelYears, year)),
    );
}

/**
 * Builds the options of one matched vendor / model: one per connection option,
 * with the option's requirements, limitations and unsupported features merged
 * into the model's.
 *
 * @param definition - The package.
 * @param vendor - The matched vendor entry.
 * @param model - The matched model entry, if any.
 * @returns The options.
 */
function toOptions<T extends CompatibleAppSource>(
    definition: T,
    vendor: EnergyAppPackageCompatibilityVendor,
    model: EnergyAppPackageCompatibilityModel | undefined,
): CompatibleAppOption<T>[] {
    const base = {
        packageName: definition.packageName,
        definition,
        vendor,
        model,
        status: model?.status ?? vendor.status ?? EnergyAppPackageCompatibilityStatus.Compatible,
        verification: model?.verification,
        customerNote: model?.customerNote,
        optimizationLevel: getModelOptimizationLevel(model, {
            packageCategories: definition.categories,
            vendorStatus: vendor.status,
        }),
        gridOperatorControlInterfaces: model?.gridOperatorControlInterfaces !== undefined
            ? [...model.gridOperatorControlInterfaces]
            : undefined,
        gridOperatorControl: getGridOperatorControlSummary(model),
        defaultEnergyApp: vendor.defaultEnergyApp === true,
        readableTemperatures: model?.readableTemperatures !== undefined ? [...model.readableTemperatures] : undefined,
        featureNotes: model?.featureNotes,
        systemType: model?.systemType,
    };
    const connectionOptions = getEffectiveConnectionTypes(definition, vendor, model);
    if (connectionOptions.length === 0) {
        return [{...base, recommended: false, ...mergeConnection(model, undefined)}];
    }
    return connectionOptions.map((option) => ({
        ...base,
        connectionType: option.type,
        scope: ENERGY_APP_CONNECTION_TYPE_SCOPES[option.type],
        recommended: option.recommended === true,
        ...mergeConnection(model, option),
    }));
}

/**
 * Merges a connection option's differences into the model's lists.
 *
 * @param model - The matched model, if any.
 * @param option - The connection option, if any.
 * @returns The working features (and those of them needing an accessory),
 *   unsupported features, requirements and limitations, the reading interval (the option's, else the model's) and the
 *   requirement notes (the option's overriding the model's per requirement).
 */
function mergeConnection(
    model: EnergyAppPackageCompatibilityModel | undefined,
    option: EnergyAppPackageConnectionOption | undefined,
): Pick<CompatibleAppOption,
    'features' | 'unsupportedFeatures' | 'requirements' | 'limitations' | 'readingIntervalSeconds' | 'requirementNotes'
    | 'featuresRequiringAccessory'> {
    const blocked = new Set(option?.unsupportedFeatures ?? []);
    const features = (model?.features ?? []).filter((feature) => !blocked.has(feature));
    const requirementNotes = model?.requirementNotes !== undefined || option?.requirementNotes !== undefined
        ? {...model?.requirementNotes, ...option?.requirementNotes}
        : undefined;
    return {
        features,
        featuresRequiringAccessory: (model?.featuresRequiringAccessory ?? []).filter((feature) => features.includes(feature)),
        unsupportedFeatures: unique([...(model?.unsupportedFeatures ?? []), ...blocked]),
        requirements: unique([...(model?.requirements ?? []), ...(option?.requirements ?? [])]),
        limitations: unique([...(model?.limitations ?? []), ...(option?.limitations ?? [])]),
        readingIntervalSeconds: option?.readingIntervalSeconds ?? model?.readingIntervalSeconds,
        requirementNotes,
    };
}

/**
 * Removes duplicates, keeping the first occurrence.
 *
 * @param values - The values.
 * @returns A new array with each value once.
 */
function unique<V>(values: V[]): V[] {
    return [...new Set(values)];
}

/** Sort rank of a scope: local first, then cloud, then no connection type. */
const SCOPE_RANK: Record<EnergyAppConnectionScopeEnum, number> = {
    [EnergyAppConnectionScopeEnum.Local]: 0,
    [EnergyAppConnectionScopeEnum.Cloud]: 1,
};

/**
 * Compares two options for {@link findCompatibleAppOptions}'s order.
 *
 * @param a - The first option.
 * @param b - The second option.
 * @param modelQueried - Whether the query named a model.
 * @returns A negative number when `a` comes first, positive when `b` does.
 */
function compareOptions(a: CompatibleAppOption, b: CompatibleAppOption, modelQueried: boolean): number {
    const notCompatible = (o: CompatibleAppOption) => (o.status === EnergyAppPackageCompatibilityStatus.NotCompatible ? 1 : 0);
    const notRecommended = (o: CompatibleAppOption) => (o.recommended ? 0 : 1);
    const notDefault = (o: CompatibleAppOption) => (o.defaultEnergyApp ? 0 : 1);
    const scopeRank = (o: CompatibleAppOption) => (o.scope !== undefined ? SCOPE_RANK[o.scope] : 2);

    return notCompatible(a) - notCompatible(b)
        || notRecommended(a) - notRecommended(b)
        || (modelQueried ? 0 : notDefault(a) - notDefault(b))
        || b.features.length - a.features.length
        || scopeRank(a) - scopeRank(b)
        || notDefault(a) - notDefault(b)
        || a.packageName.localeCompare(b.packageName)
        || (a.connectionType ?? '').localeCompare(b.connectionType ?? '');
}

/** Two or more packages recommending a connection for the same device. */
export interface ConnectionRecommendationConflict {
    /** The vendor, as declared by the first package. */
    vendorName: string;
    /** The model, as declared by the first package; absent for a brand-wide vendor entry. */
    modelName?: string;
    /** The recommending packages and the connection type each recommends, in input order. */
    recommendations: {packageName: string; connectionType: EnergyAppPackageConnectionTypeEnum}[];
}

/**
 * Finds devices for which more than one package marks a connection as
 * `recommended`. A package can only check its own list, so this runs over all
 * packages — e.g. in the enyo Store's release check. With such a conflict
 * {@link findCompatibleAppOptions} still lists every recommended option first
 * and orders them by its other rules, but the recommendation no longer tells
 * the user which one to take.
 *
 * Devices are compared by vendor and model name (case-insensitive); model
 * years are not compared, so two generations count as one device. A
 * brand-wide vendor entry (no models) covers every model of that vendor, so
 * its recommendation is compared with the model entries of other packages,
 * and brand-wide entries are also compared with each other (reported without
 * a `modelName`). Not compatible entries are ignored.
 *
 * @param definitions - All packages.
 * @returns One entry per device with two or more recommending packages; empty when there is none.
 *
 * @example
 * ```typescript
 * findConnectionRecommendationConflicts([daikinModbus, daikinCloud]);
 * // [{vendorName: 'Daikin', modelName: 'Altherma 3 H', recommendations: [
 * //     {packageName: 'daikin-modbus', connectionType: 'modbus-tcp'},
 * //     {packageName: 'daikin-cloud', connectionType: 'cloud'}]}]
 * ```
 */
export function findConnectionRecommendationConflicts(
    definitions: readonly CompatibleAppSource[],
): ConnectionRecommendationConflict[] {
    /** One recommending entry; `modelKey` is `undefined` for a brand-wide vendor entry. */
    interface Recommendation {
        vendorName: string;
        modelName?: string;
        modelKey?: string;
        packageName: string;
        connectionType: EnergyAppPackageConnectionTypeEnum;
    }
    // Recommendations per normalized vendor name, in input order.
    const vendors = new Map<string, Recommendation[]>();

    for (const definition of definitions) {
        for (const vendor of definition.compatibility ?? []) {
            if (typeof vendor?.vendorName !== 'string' || vendor.status === EnergyAppPackageCompatibilityStatus.NotCompatible) continue;
            const models = Array.isArray(vendor.models) ? vendor.models : [];
            const entries = models.length === 0 ? [undefined] : models;
            for (const model of entries) {
                if (model?.status === EnergyAppPackageCompatibilityStatus.NotCompatible) continue;
                if (model !== undefined && typeof model?.modelName !== 'string') continue;
                const recommended = getEffectiveConnectionTypes(definition, vendor, model).find((o) => o.recommended === true);
                if (!recommended) continue;
                const vendorKey = normalizeCompatibilityName(vendor.vendorName);
                const list = vendors.get(vendorKey) ?? [];
                list.push({
                    vendorName: vendor.vendorName,
                    ...(model !== undefined && {modelName: model.modelName, modelKey: normalizeCompatibilityName(model.modelName)}),
                    packageName: definition.packageName,
                    connectionType: recommended.type,
                });
                vendors.set(vendorKey, list);
            }
        }
    }

    /**
     * Builds the conflict for one device from its recommendations, keeping the
     * first recommendation per package.
     *
     * @param device - The recommendations that apply to the device, in input order.
     * @param modelName - The model name to report, if any.
     * @returns The conflict, or `undefined` when fewer than two packages recommend.
     */
    const toConflict = (device: Recommendation[], modelName: string | undefined): ConnectionRecommendationConflict | undefined => {
        const recommendations: ConnectionRecommendationConflict['recommendations'] = [];
        for (const r of device) {
            if (!recommendations.some((x) => x.packageName === r.packageName)) {
                recommendations.push({packageName: r.packageName, connectionType: r.connectionType});
            }
        }
        if (recommendations.length < 2) return undefined;
        return {vendorName: device[0].vendorName, ...(modelName !== undefined && {modelName}), recommendations};
    };

    const conflicts: ConnectionRecommendationConflict[] = [];
    for (const recommendations of vendors.values()) {
        const brandWide = toConflict(recommendations.filter((r) => r.modelKey === undefined), undefined);
        if (brandWide) conflicts.push(brandWide);

        const modelKeys = [...new Set(recommendations.flatMap((r) => (r.modelKey !== undefined ? [r.modelKey] : [])))];
        for (const modelKey of modelKeys) {
            const device = recommendations.filter((r) => r.modelKey === undefined || r.modelKey === modelKey);
            const conflict = toConflict(device, recommendations.find((r) => r.modelKey === modelKey)?.modelName);
            if (conflict) conflicts.push(conflict);
        }
    }
    return conflicts;
}
