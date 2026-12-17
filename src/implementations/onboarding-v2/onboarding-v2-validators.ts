/**
 * Client-side validator for the onboarding-guide **v2** graph model
 * ({@link EnyoOnboardingV2Guide}). Mirrors the backend's strict check so an
 * energy app can fail fast locally before publishing.
 *
 * `errors` block publishing; `warnings` are advisory (e.g. unreachable step, no
 * path to a completing exit). Use {@link validateOnboardingGuideV2} for the
 * non-throwing result, or {@link assertValidOnboardingGuideV2} to throw on the
 * first failure.
 *
 * A run completes either through a `success` target **or** through the
 * "enyo übernimmt" hand-off (`pause` with reason
 * {@link EnyoOnboardingV2PauseReason.EnyoTodo}) — both count, so a guide that
 * legitimately ends in a hand-off is not nagged about a missing success path.
 */

import {findSetupFieldOptionProblems} from './onboarding-v2-setup-options-validators.js';
import {
    EnyoOnboardingV2ActionKind,
    EnyoOnboardingV2DeviceSelectOutcome,
    EnyoOnboardingV2ApplianceSelectOutcome,
    EnyoOnboardingV2EebusPairOutcome,
    EnyoOnboardingV2ZigbeePairOutcome,
    EnyoOnboardingV2SubscriptionOfferOutcome,
    EnyoOnboardingV2ConsentOutcome,
    EnyoOnboardingV2BlockType,
    EnyoOnboardingV2DeviceSelection,
    EnyoOnboardingV2SetupFieldType,
    EnyoOnboardingV2InputValueType,
    EnyoOnboardingV2OcppConnectOutcome,
    EnyoOnboardingV2PauseReason,
    EnyoOnboardingV2StartVariant,
    EnyoOnboardingV2TargetType,
    EnyoOnboardingV2TransitionSourceKind,
} from '../../types/enyo-onboarding-v2.js';
import type {
    EnyoOnboardingV2ActionBlock,
    EnyoOnboardingV2AdditionalSetupBlock,
    EnyoOnboardingV2Block,
    EnyoOnboardingV2ConsentBlock,
    EnyoOnboardingV2DeviceSelectBlock,
    EnyoOnboardingV2EebusDeviceSelectBlock,
    EnyoOnboardingV2ZigbeePairingBlock,
    EnyoOnboardingV2ApplianceSelectBlock,
    EnyoOnboardingV2Guide,
    EnyoOnboardingV2Step,
    EnyoOnboardingV2Transition,
} from '../../types/enyo-onboarding-v2.js';
import {EnyoDeviceTestOutcomeEnum} from '../../types/enyo-device-test.js';
import {EnyoOauthRedirectUrlPatternEnum} from '../../types/enyo-authentication.js';
import {ENYO_ONBOARDING_V2_SETUP_FAILED_OUTCOME} from '../../types/enyo-onboarding-v2-additional-setup.js';
import {EnyoSubscriptionModeEnum} from '../../types/enyo-subscription.js';
import type {EnergyAppPackagePublicFile} from '../../energy-app-package-definition.js';
import {EnergyAppPackageConnectionTypeEnum} from '../../energy-app-package-definition.js';
import {EnyoApplianceTypeEnum} from '../../types/enyo-appliance.js';
import type {EnergyAppPackageConsent} from '../../types/enyo-consent.js';
import {ENYO_ONBOARDING_V2_SETUP_MAX_DURATION_MS} from '../../types/enyo-onboarding-v2-progress.js';
import type {EnyoOnboardingV2ProgressPhase} from '../../types/enyo-onboarding-v2-progress.js';
import {isImagePublicFile} from '../files/public-file-validators.js';
import {resolvePublicFile} from '../files/define-public-file.js';

/**
 * Thrown by {@link assertValidOnboardingGuideV2} when a guide fails validation.
 * The message lists every blocking error so callers can surface them directly.
 */
export class OnboardingV2ValidationError extends Error {
    /** The individual blocking errors that caused the failure. */
    public readonly errors: string[];

    /**
     * @param errors - The blocking validation errors.
     */
    constructor(errors: string[]) {
        super(`Invalid onboarding guide (v2):\n- ${errors.join('\n- ')}`);
        this.name = 'OnboardingV2ValidationError';
        this.errors = errors;
    }
}

/**
 * Optional surroundings a guide is validated against.
 *
 * A guide is authored inside a package but stored independently of it, so the
 * things it references by name — today a package file behind an image block —
 * can only be checked when the declaring package is at hand. Pass it here and a
 * mistyped name becomes a blocking error; omit it and the same reference is
 * merely reported as unverified.
 */
export interface OnboardingV2ValidationContext {
    /**
     * The declaring package's public files
     * ({@link EnergyAppPackageDefinition.files}), used to resolve image-block
     * `file` references.
     */
    files?: EnergyAppPackagePublicFile[];
    /**
     * The declaring package's consents
     * ({@link EnergyAppPackageDefinition.consents}), used to resolve the
     * `consentKeys` of consent and additional-setup blocks. Without it a key is
     * only checked for its shape — a typo surfaces as a step the host cannot
     * render.
     */
    consents?: EnergyAppPackageConsent[];
}

/** The outcome of validating a v2 guide. */
export interface OnboardingV2ValidationResult {
    /** True when there are no blocking `errors` (warnings are still allowed). */
    ok: boolean;
    /** Blocking problems — these must be fixed before publishing. */
    errors: string[];
    /** Advisory problems — allowed, but usually worth fixing. */
    warnings: string[];
}

const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/** Every {@link EnergyAppPackageConnectionTypeEnum} value. */
const CONNECTION_TYPES: ReadonlySet<string> = new Set(Object.values(EnergyAppPackageConnectionTypeEnum));

/**
 * Structural + plausibility validation of a v2 guide graph. `errors` block
 * publishing; `warnings` are advisory (e.g. unreachable step, no path to a
 * completing exit — `success` or the `enyo-todo` hand-off).
 *
 * @param guide - The v2 guide to validate.
 * @param context - Optional {@link OnboardingV2ValidationContext} the guide is
 *   checked against — pass the declaring package's `files` to have image
 *   references resolved rather than only reported.
 * @returns The {@link OnboardingV2ValidationResult}.
 */
export function validateOnboardingGuideV2(
    guide: EnyoOnboardingV2Guide,
    context?: OnboardingV2ValidationContext,
): OnboardingV2ValidationResult {
    const errors: string[] = [];
    const warnings: string[] = [];

    if (!guide.steps?.length) {
        return {ok: false, errors: ['`steps` must be a non-empty array.'], warnings};
    }

    const stepIds = new Set<string>();
    const stepNames = new Set<string>();
    for (const [i, step] of guide.steps.entries()) {
        const at = `steps[${i}] (${step.name || '?'})`;
        if (!step.id) errors.push(`${at}: id is required.`);
        else if (stepIds.has(step.id)) errors.push(`${at}: duplicate id "${step.id}".`);
        else stepIds.add(step.id);

        if (!step.name || !SLUG_RE.test(step.name)) {
            errors.push(`${at}: name must be a kebab-case slug.`);
        } else if (stepNames.has(step.name)) {
            errors.push(`${at}: duplicate internal name "${step.name}".`);
        } else {
            stepNames.add(step.name);
        }
        if (!step.title?.length) warnings.push(`${at}: empty title.`);
        if (!step.blocks?.length) warnings.push(`${at}: no content blocks.`);

        validateActionBlocks(step, at, errors, warnings);
        validatePickerBlocks(step, at, errors, warnings);
        validateLinkBlocks(step, at, errors, warnings);
        validateCredentialsBlocks(step, at, errors, warnings);
        validateSelectBlocks(step, at, errors, warnings);
        validateImageBlocks(step, at, errors, warnings, context);
        validateInputBlocks(step, at, errors, warnings);
        validateAuthBlocks(step, at, errors, warnings);
        validateSubscriptionOfferBlocks(step, at, errors, warnings);
        validateAdditionalSetupBlocks(step, at, errors, warnings, context);
        validateConsentBlocks(step, at, errors, warnings, context);
    }

    if (!guide.startStepId || !stepIds.has(guide.startStepId)) {
        errors.push('`startStepId` must reference an existing step.');
    }

    if (guide.connectionType !== undefined && !CONNECTION_TYPES.has(guide.connectionType)) {
        errors.push(
            `\`connectionType\` "${String(guide.connectionType)}" is not an EnergyAppPackageConnectionTypeEnum member.`,
        );
    }

    let hasCompletingExit = false;
    for (const [i, step] of guide.steps.entries()) {
        const at = `steps[${i}] (${step.name})`;
        const required = requiredHandleKeys(step);
        const wired = new Set<string>();

        for (const t of step.transitions ?? []) {
            const key = sourceKey(t.source);
            if (!required.has(key)) errors.push(`${at}: transition source "${key}" matches no option/outcome.`);
            if (wired.has(key)) errors.push(`${at}: source "${key}" wired more than once.`);
            wired.add(key);

            const tg = t.target;
            if (tg.type === EnyoOnboardingV2TargetType.Success) hasCompletingExit = true;
            else if (tg.type === EnyoOnboardingV2TargetType.Step && !stepIds.has(tg.stepId)) {
                errors.push(`${at}: transition targets missing step "${tg.stepId}".`);
            } else if (tg.type === EnyoOnboardingV2TargetType.Pause) {
                // "enyo übernimmt" is a terminal hand-off, not a park: it completes
                // the run for the installer, so it satisfies the completion check
                // and has nothing to resume at.
                if (tg.reason === EnyoOnboardingV2PauseReason.EnyoTodo) {
                    hasCompletingExit = true;
                    if (tg.resumeStepName) {
                        warnings.push(
                            `${at}: pause reason "${EnyoOnboardingV2PauseReason.EnyoTodo}" is a hand-off to enyo, ` +
                                `not a resumable park — resumeStepName "${tg.resumeStepName}" is ignored.`,
                        );
                    }
                } else if (tg.resumeStepName && !stepNames.has(tg.resumeStepName)) {
                    errors.push(`${at}: pause resumeStepName "${tg.resumeStepName}" is unknown.`);
                }
            } else if (
                tg.type === EnyoOnboardingV2TargetType.StartVariant &&
                tg.variant === guide.startVariant
            ) {
                warnings.push(`${at}: links to the guide's own start variant.`);
            }
        }
        for (const key of required) {
            if (!wired.has(key)) errors.push(`${at}: routing handle "${key}" has no transition (dead branch).`);
        }
    }

    // reachability
    if (guide.startStepId && stepIds.has(guide.startStepId)) {
        const reachable = reachableFrom(guide, guide.startStepId);
        for (const step of guide.steps) {
            if (!reachable.has(step.id)) warnings.push(`step "${step.name}" is unreachable from the start.`);
        }
    }
    if (!hasCompletingExit) {
        warnings.push(
            'No branch reaches a completing exit — wire a `success` target, or a `pause` with reason ' +
                `"${EnyoOnboardingV2PauseReason.EnyoTodo}" when enyo takes the setup over.`,
        );
    }

    validateNetworkScanFlag(guide, warnings);
    validateApplianceBinding(guide, errors, warnings);
    validateUserNotification(guide, warnings);
    validateCatalogBindings(guide, warnings);
    validateGuideName(guide, errors, warnings);

    return {ok: errors.length === 0, errors, warnings};
}

/**
 * Like {@link validateOnboardingGuideV2}, but throws
 * {@link OnboardingV2ValidationError} when there are blocking errors. Warnings
 * never throw; the validated guide is returned on success for chaining.
 *
 * @param guide - The v2 guide to validate.
 * @param context - Optional {@link OnboardingV2ValidationContext}, as for
 *   {@link validateOnboardingGuideV2}.
 * @returns The same guide when it has no blocking errors.
 * @throws {OnboardingV2ValidationError} When validation produces any error.
 */
export function assertValidOnboardingGuideV2(
    guide: EnyoOnboardingV2Guide,
    context?: OnboardingV2ValidationContext,
): EnyoOnboardingV2Guide {
    const {ok, errors} = validateOnboardingGuideV2(guide, context);
    if (!ok) throw new OnboardingV2ValidationError(errors);
    return guide;
}

/** Every {@link EnyoDeviceTestOutcomeEnum} value, for outcome-value checks. */
const DEVICE_TEST_OUTCOMES: ReadonlySet<string> = new Set(Object.values(EnyoDeviceTestOutcomeEnum));

/**
 * Validates the action blocks of a step.
 *
 * A `device-test` block is checked more strictly than the other action kinds
 * because its outcomes are not free-form: they are the verdicts the energy app's
 * {@link EnyoDeviceTestHandler} can return, so an unknown `value` is an outcome
 * that can never fire and a missing `failed` is an installer stranded on a step
 * with no exit the moment anything goes wrong.
 */
function validateActionBlocks(
    step: EnyoOnboardingV2Step,
    at: string,
    errors: string[],
    warnings: string[],
): void {
    for (const block of step.blocks ?? []) {
        if (block.type !== EnyoOnboardingV2BlockType.Action) continue;

        if (block.action !== EnyoOnboardingV2ActionKind.DeviceTest) {
            if (block.deviceSelection) {
                warnings.push(
                    `${at}: block "${block.id}" sets deviceSelection but is not a device-test action; it is ignored.`,
                );
            }
            if (block.action === EnyoOnboardingV2ActionKind.OcppConnect) {
                validateOcppConnectOutcomes(block, at, errors);
            }
            continue;
        }

        const values = new Set<string>();
        for (const outcome of block.outcomes ?? []) {
            if (!DEVICE_TEST_OUTCOMES.has(outcome.value)) {
                errors.push(
                    `${at}: device-test block "${block.id}" has outcome value "${outcome.value}", which is not an EnyoDeviceTestOutcomeEnum member.`,
                );
            } else if (values.has(outcome.value)) {
                errors.push(
                    `${at}: device-test block "${block.id}" wires outcome value "${outcome.value}" more than once.`,
                );
            }
            values.add(outcome.value);
        }

        if (!values.has(EnyoDeviceTestOutcomeEnum.Failed)) {
            errors.push(
                `${at}: device-test block "${block.id}" has no "${EnyoDeviceTestOutcomeEnum.Failed}" outcome; every breakdown lands there, so the installer would have no exit.`,
            );
        }
        for (const outcome of DEVICE_TEST_OUTCOMES) {
            if (!values.has(outcome)) {
                warnings.push(
                    `${at}: device-test block "${block.id}" does not handle outcome "${outcome}".`,
                );
            }
        }
    }
}

/** An absolute `http(s)` URL — the only scheme a link block may carry. */
const HTTP_URL_RE = /^https?:\/\/\S+$/i;

/**
 * Validates the link blocks of a step.
 *
 * The scheme check is **security-relevant, not cosmetic**: the installer app
 * renders a link block as a tap target, so this keeps `javascript:`, `data:` and
 * `file:` payloads out of it. connect-core enforces the identical rule
 * server-side and the app re-checks before opening — three gates, deliberately.
 * Do not relax it to a generic "looks like a URL" test.
 *
 * @param step - The step whose blocks are checked.
 * @param at - Human-readable location prefix for messages.
 * @param errors - Collector for blocking problems.
 * @param warnings - Collector for advisory problems.
 */
function validateLinkBlocks(
    step: EnyoOnboardingV2Step,
    at: string,
    errors: string[],
    warnings: string[],
): void {
    for (const block of step.blocks ?? []) {
        if (block.type !== EnyoOnboardingV2BlockType.Link) continue;

        if (!block.url?.trim()) {
            errors.push(`${at}: link block "${block.id}" has no url.`);
        } else if (!HTTP_URL_RE.test(block.url.trim())) {
            errors.push(
                `${at}: link block "${block.id}" url must be an absolute http(s) URL.`,
            );
        }
        if (!block.label?.length) {
            warnings.push(
                `${at}: link block "${block.id}" has no label — the raw URL is shown instead.`,
            );
        }
    }
}

/**
 * Validates the select blocks of a step.
 *
 * A select records an answer rather than routing on one, so the failures that
 * matter are the ones that make the recorded value ambiguous or unreachable:
 * duplicate option values (the app cannot tell which was picked) and a
 * `defaultValue` naming no option (nothing is pre-selected, silently).
 */
function validateSelectBlocks(
    step: EnyoOnboardingV2Step,
    at: string,
    errors: string[],
    warnings: string[],
): void {
    for (const block of step.blocks ?? []) {
        if (block.type !== EnyoOnboardingV2BlockType.Select) continue;

        if (!block.label?.length) {
            warnings.push(`${at}: select block "${block.id}" has no label.`);
        }
        if (!block.options?.length) {
            errors.push(`${at}: select block "${block.id}" has no options.`);
            continue;
        }
        if (block.options.length === 1) {
            warnings.push(
                `${at}: select block "${block.id}" offers a single option — ` +
                `there is nothing for the installer to choose.`,
            );
        }

        const seen = new Set<string>();
        block.options.forEach((option, index) => {
            if (!option.value?.trim()) {
                errors.push(`${at}: select block "${block.id}" option ${index} has no value.`);
                return;
            }
            if (seen.has(option.value)) {
                errors.push(
                    `${at}: select block "${block.id}" uses the option value ` +
                    `"${option.value}" more than once.`,
                );
            }
            seen.add(option.value);
            if (!option.label?.length) {
                warnings.push(
                    `${at}: select block "${block.id}" option "${option.value}" has no label.`,
                );
            }
        });

        if (block.defaultValue !== undefined && !seen.has(block.defaultValue)) {
            errors.push(
                `${at}: select block "${block.id}" defaultValue "${block.defaultValue}" ` +
                `matches no option.`,
            );
        }
    }
}

/**
 * Validates the credentials blocks of a step.
 *
 * A pair with no value is the failure that matters: it renders as an empty row,
 * and the installer has nothing to type into the device. An untranslated label
 * only degrades the display, so it is a warning.
 */
function validateCredentialsBlocks(
    step: EnyoOnboardingV2Step,
    at: string,
    errors: string[],
    warnings: string[],
): void {
    for (const block of step.blocks ?? []) {
        if (block.type !== EnyoOnboardingV2BlockType.Credentials) continue;

        if (!block.credentials?.length) {
            errors.push(`${at}: credentials block "${block.id}" has no credentials.`);
            continue;
        }
        block.credentials.forEach((credential, index) => {
            if (!credential.value?.trim()) {
                errors.push(
                    `${at}: credentials block "${block.id}" entry ${index} has no value — ` +
                    `it would render as an empty row.`,
                );
            }
            if (!credential.label?.length) {
                warnings.push(
                    `${at}: credentials block "${block.id}" entry ${index} has no label.`,
                );
            }
        });
    }
}

/** An image-block `file` reference — the slug shape a package file is named with. */
const FILE_NAME_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/**
 * Validates the image blocks of a step.
 *
 * An image is addressed either by `file` — the name of a file declared in the
 * package and uploaded by the CLI — or by `url` for an externally hosted image,
 * and the two are mutually exclusive: a block carrying both hides which one is
 * authoritative once enyo has filled in the resolved URL, and a block carrying
 * neither renders as a hole in the guide.
 *
 * `url` gets the same scheme check as a link block, for the same reason: an
 * image URL is fetched and rendered by the installer app, so `data:` and
 * `javascript:` have no business in it.
 *
 * A `file` reference is only resolved when the declaring package's files are
 * supplied via {@link OnboardingV2ValidationContext}; without them the name is
 * reported as unverified rather than assumed wrong, since the guide may well be
 * validated in isolation.
 *
 * @param step - The step whose blocks are checked.
 * @param at - Human-readable location prefix for messages.
 * @param errors - Collector for blocking problems.
 * @param warnings - Collector for advisory problems.
 * @param context - Optional surroundings to resolve `file` references against.
 */
function validateImageBlocks(
    step: EnyoOnboardingV2Step,
    at: string,
    errors: string[],
    warnings: string[],
    context?: OnboardingV2ValidationContext,
): void {
    for (const block of step.blocks ?? []) {
        if (block.type !== EnyoOnboardingV2BlockType.Image) continue;

        const url = block.url?.trim();
        const file = block.file?.trim();

        if (url && file) {
            errors.push(
                `${at}: image block "${block.id}" sets both url and file — use one.`,
            );
            continue;
        }
        if (!url && !file) {
            errors.push(`${at}: image block "${block.id}" has neither url nor file.`);
            continue;
        }

        if (url) {
            if (!HTTP_URL_RE.test(url)) {
                errors.push(
                    `${at}: image block "${block.id}" url must be an absolute http(s) URL.`,
                );
            }
            continue;
        }

        if (!FILE_NAME_RE.test(file!)) {
            errors.push(
                `${at}: image block "${block.id}" file "${file}" must be a kebab-case ` +
                    `package file name — pass a url for an externally hosted image.`,
            );
            continue;
        }
        if (!context?.files) {
            warnings.push(
                `${at}: image block "${block.id}" references package file "${file}", ` +
                    `which cannot be checked without the package's files.`,
            );
            continue;
        }
        const declared = resolvePublicFile(context.files, file!);
        if (!declared) {
            errors.push(
                `${at}: image block "${block.id}" references unknown package file "${file}".`,
            );
        } else if (!isImagePublicFile(declared)) {
            errors.push(
                `${at}: image block "${block.id}" references package file "${file}", ` +
                    `which is not an image.`,
            );
        }
    }
}

/** Every valid {@link EnyoOnboardingV2InputValueType} value. */
const INPUT_VALUE_TYPES: ReadonlySet<string> = new Set(Object.values(EnyoOnboardingV2InputValueType));

/**
 * Outcome values the host treats as "the check succeeded" — mirrors the
 * runtime's own positive-outcome set, `paired` included, so an EEBUS or
 * Zigbee pairing result is not read as a failure.
 */
const POSITIVE_INPUT_OUTCOMES: ReadonlySet<string> = new Set([
    'reachable',
    'success',
    'found',
    EnyoOnboardingV2EebusPairOutcome.Paired,
    EnyoOnboardingV2ZigbeePairOutcome.Paired,
]);

/**
 * The {@link EnyoDeviceTestOutcomeEnum} verdicts that collapse onto a positive
 * input outcome; every other verdict collapses onto a negative one.
 */
const POSITIVE_DEVICE_TEST_OUTCOMES: ReadonlySet<string> = new Set([
    EnyoDeviceTestOutcomeEnum.AppliancesCreated,
    EnyoDeviceTestOutcomeEnum.AppliancesAlreadyExisted,
    EnyoDeviceTestOutcomeEnum.DeviceConfirmedNoAppliance,
]);

/** True when `value` routes a successful check (exact verdict or binary key). */
function isPositiveInputOutcomeValue(value: string): boolean {
    return POSITIVE_INPUT_OUTCOMES.has(value) || POSITIVE_DEVICE_TEST_OUTCOMES.has(value);
}

/**
 * Validates the input blocks of a step.
 *
 * An {@link EnyoOnboardingV2InputValueType.IpAddress} block is checked more
 * strictly than the other value types because it is the only one the host
 * actually runs a check for: a one-sided outcome set there is a step the
 * installer can enter and never leave, so both "no positive" and "no negative"
 * are errors rather than warnings. Unlike a device test there is no `failed`
 * verdict the host can fall back to.
 *
 * @param step - The step whose blocks are checked.
 * @param at - Human-readable location prefix for messages.
 * @param errors - Collector for blocking problems.
 * @param warnings - Collector for advisory problems.
 */
function validateInputBlocks(
    step: EnyoOnboardingV2Step,
    at: string,
    errors: string[],
    warnings: string[],
): void {
    for (const block of step.blocks ?? []) {
        if (block.type !== EnyoOnboardingV2BlockType.Input) continue;

        if (!INPUT_VALUE_TYPES.has(block.valueType)) {
            errors.push(
                `${at}: input block "${block.id}" has an unknown valueType "${block.valueType}".`,
            );
        }
        if (!block.label?.length) errors.push(`${at}: input block "${block.id}" has no label.`);
        if (!block.submitLabel?.length) {
            errors.push(`${at}: input block "${block.id}" has no submitLabel.`);
        }

        if (block.validated && block.valueType === EnyoOnboardingV2InputValueType.IpAddress) {
            errors.push(
                `${at}: input block "${block.id}" sets validated on an ip-address input — ` +
                `the device test already produces the app's own verdict.`,
            );
        }

        const outcomes = block.outcomes ?? [];
        if (outcomes.length < 2) {
            errors.push(`${at}: input block "${block.id}" needs at least 2 outcomes.`);
        }

        const ids = new Set<string>();
        const values = new Set<string>();
        for (const outcome of outcomes) {
            if (ids.has(outcome.id)) {
                errors.push(
                    `${at}: input block "${block.id}" has a duplicate outcome id "${outcome.id}".`,
                );
            }
            ids.add(outcome.id);

            if (values.has(outcome.value)) {
                errors.push(
                    `${at}: input block "${block.id}" wires outcome value "${outcome.value}" more than once.`,
                );
            }
            values.add(outcome.value);
        }

        if (block.valueType === EnyoOnboardingV2InputValueType.IpAddress) {
            if (![...values].some(isPositiveInputOutcomeValue)) {
                errors.push(
                    `${at}: input block "${block.id}" has no outcome for a successful check — ` +
                        `wire "reachable" (or an EnyoDeviceTestOutcomeEnum success member).`,
                );
            }
            if (![...values].some((v) => !isPositiveInputOutcomeValue(v))) {
                errors.push(
                    `${at}: input block "${block.id}" has no outcome for a failed check — ` +
                        `the installer would be stranded when the device does not answer.`,
                );
            }
        } else if (outcomes.length > 1) {
            warnings.push(
                `${at}: input block "${block.id}" has valueType "${block.valueType}", which runs no check — ` +
                    `only the positive outcome can ever fire, so its other ${outcomes.length - 1} outcome(s) are dead branches.`,
            );
        }
    }
}

/** Every {@link EnyoOnboardingV2OcppConnectOutcome} value. */
const OCPP_CONNECT_OUTCOMES: ReadonlySet<string> = new Set(
    Object.values(EnyoOnboardingV2OcppConnectOutcome),
);

/**
 * Validates the outcomes of an {@link EnyoOnboardingV2ActionKind.OcppConnect}
 * block.
 *
 * The block waits for the charger to dial into our CSMS; it can only ever report
 * that the connection arrived or that it did not, so its outcome `value`s are
 * closed over {@link EnyoOnboardingV2OcppConnectOutcome}. Both must be wired: a
 * charger that never calls home — wrong URL typed, no mobile coverage in the
 * garage — is the *common* case, and a guide without a `timeout` branch strands
 * the installer on a spinner.
 *
 * @param block - The ocpp-connect action block being checked.
 * @param at - Human-readable location prefix for messages.
 * @param errors - Collector for blocking problems.
 */
function validateOcppConnectOutcomes(
    block: EnyoOnboardingV2ActionBlock,
    at: string,
    errors: string[],
): void {
    const values = new Set<string>();
    for (const outcome of block.outcomes ?? []) {
        if (!OCPP_CONNECT_OUTCOMES.has(outcome.value)) {
            errors.push(
                `${at}: ocpp-connect block "${block.id}" has outcome value "${outcome.value}", which is not an EnyoOnboardingV2OcppConnectOutcome member.`,
            );
        } else if (values.has(outcome.value)) {
            errors.push(
                `${at}: ocpp-connect block "${block.id}" wires outcome value "${outcome.value}" more than once.`,
            );
        }
        values.add(outcome.value);
    }
    for (const required of OCPP_CONNECT_OUTCOMES) {
        if (!values.has(required)) {
            errors.push(
                `${at}: ocpp-connect block "${block.id}" has no "${required}" outcome; both results must be routed.`,
            );
        }
    }
}

/** Every {@link EnyoOnboardingV2DeviceSelectOutcome} value. */
const DEVICE_SELECT_OUTCOMES: ReadonlySet<string> = new Set(
    Object.values(EnyoOnboardingV2DeviceSelectOutcome),
);

/**
 * Validates the outcomes of an {@link EnyoOnboardingV2DeviceSelectBlock}.
 *
 * The block reports one of two things — the installer picked a device, or the
 * run came away without one — so its outcome `value`s are closed over
 * {@link EnyoOnboardingV2DeviceSelectOutcome}. Anything else is an outcome that
 * can never fire.
 *
 * A missing `selected` branch strands every successful pick, and a missing
 * `not-found` branch strands the installer whose device is not in the list —
 * both warnings rather than errors, so a guide can be staged step by step.
 *
 * @param block - The device-select block being checked.
 * @param at - Human-readable location prefix for messages.
 * @param errors - Collector for blocking problems.
 * @param warnings - Collector for advisory problems.
 */
function validateDeviceSelectOutcomes(
    block: EnyoOnboardingV2DeviceSelectBlock,
    at: string,
    errors: string[],
    warnings: string[],
): void {
    const values = new Set<string>();
    for (const outcome of block.outcomes ?? []) {
        if (!DEVICE_SELECT_OUTCOMES.has(outcome.value)) {
            errors.push(
                `${at}: device-select block "${block.id}" has outcome value "${outcome.value}", which is not an EnyoOnboardingV2DeviceSelectOutcome member.`,
            );
        } else if (values.has(outcome.value)) {
            errors.push(
                `${at}: device-select block "${block.id}" wires outcome value "${outcome.value}" more than once.`,
            );
        }
        values.add(outcome.value);
    }

    if (!values.has(EnyoOnboardingV2DeviceSelectOutcome.Selected)) {
        warnings.push(
            `${at}: device-select block "${block.id}" has no "${EnyoOnboardingV2DeviceSelectOutcome.Selected}" outcome — ` +
                'a picked device would have nowhere to go.',
        );
    }
    if (!values.has(EnyoOnboardingV2DeviceSelectOutcome.NotFound)) {
        warnings.push(
            `${at}: device-select block "${block.id}" has no "${EnyoOnboardingV2DeviceSelectOutcome.NotFound}" outcome — ` +
                'an installer whose device is not in the list would be stranded.',
        );
    }
}

/** Every {@link EnyoOnboardingV2ApplianceSelectOutcome} value. */
const APPLIANCE_SELECT_OUTCOMES: ReadonlySet<string> = new Set(
    Object.values(EnyoOnboardingV2ApplianceSelectOutcome),
);

/** Every {@link EnyoApplianceTypeEnum} value. */
const APPLIANCE_TYPES: ReadonlySet<string> = new Set(Object.values(EnyoApplianceTypeEnum));

/**
 * Validates an {@link EnyoOnboardingV2ApplianceSelectBlock} beyond the shared
 * picker rules: its outcomes and its type filter.
 *
 * Outcome `value`s are closed over {@link EnyoOnboardingV2ApplianceSelectOutcome};
 * a value wired twice is an error. A missing `selected` or `not-found` branch
 * is a warning. An empty or unknown `applianceTypes` entry is an error — an
 * empty filter matches nothing, and an unknown type can never match.
 *
 * @param block - The appliance-select block being checked.
 * @param at - Human-readable location prefix for messages.
 * @param errors - Collector for blocking problems.
 * @param warnings - Collector for advisory problems.
 */
function validateApplianceSelectBlock(
    block: EnyoOnboardingV2ApplianceSelectBlock,
    at: string,
    errors: string[],
    warnings: string[],
): void {
    const label = `appliance-select block "${block.id}"`;
    const values = new Set<string>();
    for (const outcome of block.outcomes ?? []) {
        if (!APPLIANCE_SELECT_OUTCOMES.has(outcome.value)) {
            errors.push(
                `${at}: ${label} has outcome value "${outcome.value}", which is not an EnyoOnboardingV2ApplianceSelectOutcome member.`,
            );
        } else if (values.has(outcome.value)) {
            errors.push(`${at}: ${label} wires outcome value "${outcome.value}" more than once.`);
        }
        values.add(outcome.value);
    }

    if (!values.has(EnyoOnboardingV2ApplianceSelectOutcome.Selected)) {
        warnings.push(
            `${at}: ${label} has no "${EnyoOnboardingV2ApplianceSelectOutcome.Selected}" outcome — ` +
                'a picked appliance would have nowhere to go.',
        );
    }
    if (!values.has(EnyoOnboardingV2ApplianceSelectOutcome.NotFound)) {
        warnings.push(
            `${at}: ${label} has no "${EnyoOnboardingV2ApplianceSelectOutcome.NotFound}" outcome — ` +
                'an installer whose appliance is not in the list would be stranded.',
        );
    }

    if (block.applianceTypes && block.applianceTypes.length === 0) {
        errors.push(
            `${at}: ${label} has an empty \`applianceTypes\` filter, which matches no appliance — ` +
                'omit the property to offer appliances of every type.',
        );
    }
    for (const type of block.applianceTypes ?? []) {
        if (!APPLIANCE_TYPES.has(type)) {
            errors.push(`${at}: ${label} filters on unknown appliance type "${String(type)}".`);
        }
    }
}

/** Every {@link EnyoOnboardingV2EebusPairOutcome} value. */
const EEBUS_PAIR_OUTCOMES: ReadonlySet<string> = new Set(
    Object.values(EnyoOnboardingV2EebusPairOutcome),
);

/**
 * Validates the outcomes of an {@link EnyoOnboardingV2EebusDeviceSelectBlock}.
 *
 * The block reports one of three things — a peer was picked and the SHIP
 * handshake came up, discovery found nothing, or the handshake failed — so its
 * outcome `value`s are closed over {@link EnyoOnboardingV2EebusPairOutcome}.
 * Anything else is an outcome that can never fire.
 *
 * The missing `paired` branch is a warning rather than an error: it strands
 * every successful pairing, but an author staging a guide step by step may
 * legitimately not have wired it yet.
 *
 * @param block - The EEBUS device-select block being checked.
 * @param at - Human-readable location prefix for messages.
 * @param errors - Collector for blocking problems.
 * @param warnings - Collector for advisory problems.
 */
function validateEebusPairOutcomes(
    block: EnyoOnboardingV2EebusDeviceSelectBlock,
    at: string,
    errors: string[],
    warnings: string[],
): void {
    const values = new Set<string>();
    for (const outcome of block.outcomes ?? []) {
        if (!EEBUS_PAIR_OUTCOMES.has(outcome.value)) {
            errors.push(
                `${at}: eebus-device-select block "${block.id}" has outcome value "${outcome.value}", which is not an EnyoOnboardingV2EebusPairOutcome member.`,
            );
        } else if (values.has(outcome.value)) {
            errors.push(
                `${at}: eebus-device-select block "${block.id}" wires outcome value "${outcome.value}" more than once.`,
            );
        }
        values.add(outcome.value);
    }

    if (!values.has(EnyoOnboardingV2EebusPairOutcome.Paired)) {
        warnings.push(
            `${at}: eebus-device-select block "${block.id}" has no "${EnyoOnboardingV2EebusPairOutcome.Paired}" outcome — ` +
                'a successful pairing would have nowhere to go.',
        );
    }
}

/** Every {@link EnyoOnboardingV2ZigbeePairOutcome} value. */
const ZIGBEE_PAIR_OUTCOMES: ReadonlySet<string> = new Set(
    Object.values(EnyoOnboardingV2ZigbeePairOutcome),
);

/** Upper bound of {@link EnyoOnboardingV2ZigbeePairingBlock.durationSeconds} — the Zigbee permit-join maximum. */
const ZIGBEE_MAX_PAIRING_SECONDS = 254;

/** Upper bound of {@link EnyoOnboardingV2ZigbeePairingBlock.maxDevices}. */
const ZIGBEE_MAX_DEVICES = 50;

/**
 * Validates an {@link EnyoOnboardingV2ZigbeePairingBlock} beyond the shared
 * picker rules: its outcomes, its pairing window, its device count, and its
 * filters.
 *
 * Outcome `value`s are closed over {@link EnyoOnboardingV2ZigbeePairOutcome}.
 * A missing `paired` branch is a warning (an author may be staging the guide);
 * a missing `not-found` branch is a warning too, since a device that never
 * joins is the common case and would strand the installer. Out-of-range
 * numbers and empty filters are errors — they can never behave as written.
 *
 * @param block - The Zigbee pairing block being checked.
 * @param at - Human-readable location prefix for messages.
 * @param errors - Collector for blocking problems.
 * @param warnings - Collector for advisory problems.
 */
function validateZigbeePairingBlock(
    block: EnyoOnboardingV2ZigbeePairingBlock,
    at: string,
    errors: string[],
    warnings: string[],
): void {
    const label = `zigbee-pairing block "${block.id}"`;
    const values = new Set<string>();
    for (const outcome of block.outcomes ?? []) {
        if (!ZIGBEE_PAIR_OUTCOMES.has(outcome.value)) {
            errors.push(
                `${at}: ${label} has outcome value "${outcome.value}", which is not an EnyoOnboardingV2ZigbeePairOutcome member.`,
            );
        } else if (values.has(outcome.value)) {
            errors.push(`${at}: ${label} wires outcome value "${outcome.value}" more than once.`);
        }
        values.add(outcome.value);
    }

    if (!values.has(EnyoOnboardingV2ZigbeePairOutcome.Paired)) {
        warnings.push(
            `${at}: ${label} has no "${EnyoOnboardingV2ZigbeePairOutcome.Paired}" outcome — ` +
                'a successful pairing would have nowhere to go.',
        );
    }
    if (!values.has(EnyoOnboardingV2ZigbeePairOutcome.NotFound)) {
        warnings.push(
            `${at}: ${label} has no "${EnyoOnboardingV2ZigbeePairOutcome.NotFound}" outcome — ` +
                'an installer whose device never joins would be stranded.',
        );
    }

    const {durationSeconds, maxDevices} = block;
    if (
        durationSeconds !== undefined &&
        (!Number.isInteger(durationSeconds) || durationSeconds < 1 || durationSeconds > ZIGBEE_MAX_PAIRING_SECONDS)
    ) {
        errors.push(
            `${at}: ${label} has durationSeconds ${durationSeconds} — it must be a whole number from 1 to ${ZIGBEE_MAX_PAIRING_SECONDS}.`,
        );
    }
    if (
        maxDevices !== undefined &&
        (!Number.isInteger(maxDevices) || maxDevices < 1 || maxDevices > ZIGBEE_MAX_DEVICES)
    ) {
        errors.push(
            `${at}: ${label} has maxDevices ${maxDevices} — it must be a whole number from 1 to ${ZIGBEE_MAX_DEVICES}.`,
        );
    }

    if (block.manufacturerNames && block.manufacturerNames.length === 0) {
        errors.push(
            `${at}: ${label} has an empty \`manufacturerNames\` filter, which matches no device — ` +
                'omit the property to offer devices of every manufacturer.',
        );
    }
    if (block.modelIds && block.modelIds.length === 0) {
        errors.push(
            `${at}: ${label} has an empty \`modelIds\` filter, which matches no device — ` +
                'omit the property to offer devices of every model.',
        );
    }
}

/** The redirect-URL patterns an auth block's `redirectUrlFilter` may name. */
const REDIRECT_URL_PATTERNS: ReadonlySet<string> = new Set<string>(
    Object.values(EnyoOauthRedirectUrlPatternEnum),
);

/**
 * Every block type that owns a decision — a picker shares a step with none of
 * them.
 */
const DECISION_BLOCK_TYPES: ReadonlySet<string> = new Set<string>([
    EnyoOnboardingV2BlockType.Action,
    EnyoOnboardingV2BlockType.Choice,
    EnyoOnboardingV2BlockType.Input,
    EnyoOnboardingV2BlockType.Auth,
    EnyoOnboardingV2BlockType.AdditionalSetup,
    EnyoOnboardingV2BlockType.DeviceSelect,
    EnyoOnboardingV2BlockType.EebusDeviceSelect,
    EnyoOnboardingV2BlockType.ZigbeePairing,
    EnyoOnboardingV2BlockType.ApplianceSelect,
    EnyoOnboardingV2BlockType.SubscriptionOffer,
    EnyoOnboardingV2BlockType.Consent,
]);

/** The picker block types, as a type guard over the block union. */
function isPickerBlock(
    block: EnyoOnboardingV2Block,
): block is
    | EnyoOnboardingV2DeviceSelectBlock
    | EnyoOnboardingV2EebusDeviceSelectBlock
    | EnyoOnboardingV2ZigbeePairingBlock
    | EnyoOnboardingV2ApplianceSelectBlock {
    return (
        block.type === EnyoOnboardingV2BlockType.DeviceSelect ||
        block.type === EnyoOnboardingV2BlockType.EebusDeviceSelect ||
        block.type === EnyoOnboardingV2BlockType.ZigbeePairing ||
        block.type === EnyoOnboardingV2BlockType.ApplianceSelect
    );
}

/**
 * Validates the picker blocks of a step —
 * {@link EnyoOnboardingV2DeviceSelectBlock},
 * {@link EnyoOnboardingV2EebusDeviceSelectBlock},
 * {@link EnyoOnboardingV2ZigbeePairingBlock} and
 * {@link EnyoOnboardingV2ApplianceSelectBlock}.
 *
 * Three things are checked beyond the per-kind outcome rules:
 *
 * - **A picker owns its step.** It renders a full screen and may skip that
 *   screen entirely when one candidate matches; a second decision block beside
 *   it would either be skipped along with it or offer a way past the pick. Both
 *   are errors rather than warnings, because there is no reading of the step
 *   that behaves sensibly.
 * - **An empty filter is not a filter.** `detectedAt: []` / `deviceTypes: []` /
 *   `vendors: []` match nothing, so the picker can only ever reach its
 *   `not-found` branch. Omitting the property is how "no filter" is expressed.
 * - **A picker that renders should say something.** With neither a headline of
 *   its own nor a step title, the installer gets a bare list — a warning, since
 *   the host has a default caption.
 *
 * @param step - The step whose blocks are checked.
 * @param at - Human-readable location prefix for messages.
 * @param errors - Collector for blocking problems.
 * @param warnings - Collector for advisory problems.
 */
function validatePickerBlocks(
    step: EnyoOnboardingV2Step,
    at: string,
    errors: string[],
    warnings: string[],
): void {
    const blocks = (step.blocks ?? []).filter(isPickerBlock);
    if (!blocks.length) return;

    const label = (block: EnyoOnboardingV2Block): string => `${block.type} block "${block.id}"`;

    if (blocks.length > 1) {
        errors.push(
            `${at}: ${label(blocks[0]!)} shares the step with ${blocks.length - 1} other picker block(s) — ` +
                'each picker is a screen of its own, and two on one step cannot both be shown or both be skipped.',
        );
    }

    const others = (step.blocks ?? []).filter(
        (b) => !isPickerBlock(b) && DECISION_BLOCK_TYPES.has(b.type),
    );
    if (others.length) {
        errors.push(
            `${at}: ${label(blocks[0]!)} shares the step with ${others.length} other decision block(s) — ` +
                'a picker owns its step, and a block beside it offers a way past the selection ' +
                '(or vanishes with the picker when it is skipped).',
        );
    }

    for (const block of blocks) {
        if (block.type === EnyoOnboardingV2BlockType.DeviceSelect) {
            validateDeviceSelectOutcomes(block, at, errors, warnings);
            if (block.detectedAt && block.detectedAt.length === 0) {
                errors.push(
                    `${at}: ${label(block)} has an empty \`detectedAt\` filter, which matches no device — ` +
                        'omit the property to offer every device the run found.',
                );
            }
        } else if (block.type === EnyoOnboardingV2BlockType.ZigbeePairing) {
            validateZigbeePairingBlock(block, at, errors, warnings);
        } else if (block.type === EnyoOnboardingV2BlockType.ApplianceSelect) {
            validateApplianceSelectBlock(block, at, errors, warnings);
        } else {
            validateEebusPairOutcomes(block, at, errors, warnings);
            if (block.deviceTypes && block.deviceTypes.length === 0) {
                errors.push(
                    `${at}: ${label(block)} has an empty \`deviceTypes\` filter, which matches no peer — ` +
                        'omit the property to offer every discovered peer.',
                );
            }
            if (block.vendors && block.vendors.length === 0) {
                errors.push(
                    `${at}: ${label(block)} has an empty \`vendors\` filter, which matches no peer — ` +
                        'omit the property to offer peers of every vendor.',
                );
            }
        }

        if (!block.headline?.length && !step.title?.length) {
            warnings.push(
                `${at}: ${label(block)} has no headline and sits on a step with no title — ` +
                    'the installer is shown a bare list of devices.',
            );
        }
    }
}

/**
 * Validates the auth blocks of a step.
 *
 * An auth block has exactly one handle, and the **server** decides when it
 * fires — there is no failure branch to author, because a failed login keeps the
 * installer on the step to retry. So the checks are about the handle existing and
 * being routable at all, and about the step not pretending the login is optional:
 * a second decision block next to it would offer a way past a gate the client is
 * not allowed to skip.
 *
 * @param step - The step whose blocks are checked.
 * @param at - Human-readable location prefix for messages.
 * @param errors - Collector for blocking problems.
 * @param warnings - Collector for advisory problems.
 */
function validateAuthBlocks(
    step: EnyoOnboardingV2Step,
    at: string,
    errors: string[],
    warnings: string[],
): void {
    const authBlocks = (step.blocks ?? []).filter(
        (b) => b.type === EnyoOnboardingV2BlockType.Auth,
    );

    for (const block of authBlocks) {
        if (!block.label?.length) errors.push(`${at}: auth block "${block.id}" has no label.`);
        if (!block.outcome?.id) {
            errors.push(
                `${at}: auth block "${block.id}" has no outcome id — its success handle cannot be routed.`,
            );
        }
        if (!block.outcome?.label?.length) {
            warnings.push(`${at}: auth block "${block.id}" outcome has no label.`);
        }

        const filter = block.redirectUrlFilter;
        if (filter !== undefined) {
            if (typeof filter !== 'object') {
                errors.push(`${at}: auth block "${block.id}" redirectUrlFilter must be an object.`);
            } else {
                if (filter.webOnly !== undefined && typeof filter.webOnly !== 'boolean') {
                    errors.push(
                        `${at}: auth block "${block.id}" redirectUrlFilter.webOnly must be a boolean.`,
                    );
                }
                if (
                    filter.pattern !== undefined &&
                    !REDIRECT_URL_PATTERNS.has(filter.pattern)
                ) {
                    errors.push(
                        `${at}: auth block "${block.id}" redirectUrlFilter.pattern is invalid: ${filter.pattern}. ` +
                            `Allowed values: ${[...REDIRECT_URL_PATTERNS].join(', ')}.`,
                    );
                }
                if (
                    block.requiresWebAuthentication === true &&
                    filter.webOnly === false
                ) {
                    warnings.push(
                        `${at}: auth block "${block.id}" sets requiresWebAuthentication but redirectUrlFilter.webOnly is false — ` +
                            'the filter wins; drop the deprecated flag.',
                    );
                }
            }
        }
    }

    if (authBlocks.length > 1) {
        errors.push(`${at}: more than one auth block; a step can hold at most one login.`);
    }
    if (authBlocks.length === 1) {
        const others = (step.blocks ?? []).filter(
            (b) =>
                b.type === EnyoOnboardingV2BlockType.Choice ||
                b.type === EnyoOnboardingV2BlockType.Action ||
                b.type === EnyoOnboardingV2BlockType.DeviceSelect ||
                b.type === EnyoOnboardingV2BlockType.EebusDeviceSelect ||
                b.type === EnyoOnboardingV2BlockType.ZigbeePairing ||
                b.type === EnyoOnboardingV2BlockType.ApplianceSelect ||
                b.type === EnyoOnboardingV2BlockType.Input,
        );
        if (others.length) {
            warnings.push(
                `${at}: auth block "${authBlocks[0]!.id}" shares the step with ${others.length} other decision block(s) — ` +
                    'those give the installer a way past a login the server gates.',
            );
        }
    }
}


/** Every {@link EnyoOnboardingV2SubscriptionOfferOutcome} value. */
const SUBSCRIPTION_OFFER_OUTCOMES: ReadonlySet<string> = new Set(
    Object.values(EnyoOnboardingV2SubscriptionOfferOutcome),
);

/** Every {@link EnyoSubscriptionModeEnum} value. */
const SUBSCRIPTION_MODES: ReadonlySet<string> = new Set(Object.values(EnyoSubscriptionModeEnum));

/**
 * Validates the subscription offer blocks of a step.
 *
 * `subscribed` is always required — without it a purchase has nowhere to go.
 * `declined` follows the mode: a `required` offer must not have it (there is
 * no way on without a plan), any other offer must, because a package that
 * declares `optional` gets the free option from the host. Like an auth block,
 * the step holds no other decision — the server gates `subscribed`, and a
 * block beside it would be a way round it.
 *
 * Whether the {@link EnyoOnboardingV2SubscriptionOfferBlock.planKeys} name
 * declared plans cannot be checked here: a guide is registered at runtime,
 * apart from the package definition. Use the plans' own key constants.
 *
 * @param step - The step whose blocks are checked.
 * @param at - Human-readable location prefix for messages.
 * @param errors - Collector for blocking problems.
 * @param warnings - Collector for advisory problems.
 */
function validateSubscriptionOfferBlocks(
    step: EnyoOnboardingV2Step,
    at: string,
    errors: string[],
    warnings: string[],
): void {
    const offerBlocks = (step.blocks ?? []).filter(
        (b) => b.type === EnyoOnboardingV2BlockType.SubscriptionOffer,
    );

    for (const block of offerBlocks) {
        const label = `subscription-offer block "${block.id}"`;
        if (block.planKeys !== undefined) {
            if (!Array.isArray(block.planKeys) || block.planKeys.length === 0) {
                errors.push(`${at}: ${label} has an empty \`planKeys\` list — omit it to offer every plan.`);
            } else {
                if (block.planKeys.some((key) => typeof key !== 'string' || key.trim() === '')) {
                    errors.push(`${at}: ${label} has an empty plan key.`);
                }
                if (new Set(block.planKeys).size !== block.planKeys.length) {
                    errors.push(`${at}: ${label} lists a plan key more than once.`);
                }
            }
        }
        if (block.mode !== undefined && !SUBSCRIPTION_MODES.has(block.mode)) {
            errors.push(
                `${at}: ${label} has mode "${block.mode}". Allowed values: ${[...SUBSCRIPTION_MODES].join(', ')}.`,
            );
        }

        const values = new Set<string>();
        for (const outcome of block.outcomes ?? []) {
            if (!SUBSCRIPTION_OFFER_OUTCOMES.has(outcome.value)) {
                errors.push(
                    `${at}: ${label} has outcome value "${outcome.value}", which is not an EnyoOnboardingV2SubscriptionOfferOutcome member.`,
                );
            } else if (values.has(outcome.value)) {
                errors.push(`${at}: ${label} wires outcome value "${outcome.value}" more than once.`);
            }
            values.add(outcome.value);
            if (!outcome.label?.length) warnings.push(`${at}: ${label} outcome "${outcome.id}" has no label.`);
        }
        if (!values.has(EnyoOnboardingV2SubscriptionOfferOutcome.Subscribed)) {
            errors.push(
                `${at}: ${label} has no "${EnyoOnboardingV2SubscriptionOfferOutcome.Subscribed}" outcome — a purchase would have nowhere to go.`,
            );
        }
        const required = block.mode === EnyoSubscriptionModeEnum.Required;
        const declined = values.has(EnyoOnboardingV2SubscriptionOfferOutcome.Declined);
        if (required && declined) {
            errors.push(
                `${at}: ${label} is required but has a "${EnyoOnboardingV2SubscriptionOfferOutcome.Declined}" outcome — ` +
                    'a required plan has no way on without it.',
            );
        }
        if (!required && !declined) {
            errors.push(
                `${at}: ${label} has no "${EnyoOnboardingV2SubscriptionOfferOutcome.Declined}" outcome — ` +
                    'an optional offer needs a way on without a plan (set mode: required if there is none).',
            );
        }
    }

    if (offerBlocks.length > 1) {
        errors.push(`${at}: more than one subscription-offer block; a step can offer one plan.`);
    }
    if (offerBlocks.length === 1) {
        const others = (step.blocks ?? []).filter(
            (b) => b.type !== EnyoOnboardingV2BlockType.SubscriptionOffer && DECISION_BLOCK_TYPES.has(b.type),
        );
        if (others.length) {
            errors.push(
                `${at}: subscription-offer block "${offerBlocks[0]!.id}" shares the step with ${others.length} other decision block(s) — ` +
                    'the offer owns its step; put the next decision on the step it leads to.',
            );
        }
    }
}

/** Slug used for `setupKey` and field `name`s. */
const SETUP_SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/**
 * Above this many fields, a setup block is a form — and a form on a phone, in a
 * basement, with a torch in the other hand, is its own failure mode. Advisory
 * only: some vendors genuinely need that much.
 */
const SETUP_FIELD_COUNT_WARN_ABOVE = 6;

/** Field types whose value is a credential. Secrecy is derived, never declared. */
const SECRET_FIELD_TYPES: ReadonlySet<string> = new Set([
    EnyoOnboardingV2SetupFieldType.Password,
    EnyoOnboardingV2SetupFieldType.Token,
]);

/** Every {@link EnyoOnboardingV2SetupFieldType} value. */
const SETUP_FIELD_TYPES: ReadonlySet<string> = new Set(Object.values(EnyoOnboardingV2SetupFieldType));

/**
 * Validates the additional-setup blocks of a step.
 *
 * The rules that matter most are the two that cannot be caught later:
 *
 * - **A mandatory `failed` outcome.** Guide and handler are linked only by
 *   app-defined strings that nothing checks against each other, so a typo
 *   between them is a live possibility. `failed` is also where a rejection, a
 *   timeout and a missing handler land. Without it, any of those strands the
 *   installer on a spinner.
 * - **At least two outcomes.** A setup that can only succeed has nowhere to send
 *   a wrong password.
 *
 * Consent keys and progress phases are checked by
 * {@link validateConsentKeys} and {@link validateProgressPhases}; the duration
 * must be a positive whole number of milliseconds no larger than
 * {@link ENYO_ONBOARDING_V2_SETUP_MAX_DURATION_MS}.
 *
 * @param step - The step whose blocks are checked.
 * @param at - Human-readable location prefix for messages.
 * @param errors - Collector for blocking problems.
 * @param warnings - Collector for advisory problems.
 * @param context - Optional surroundings; its `consents` resolve `consentKeys`.
 */
function validateAdditionalSetupBlocks(
    step: EnyoOnboardingV2Step,
    at: string,
    errors: string[],
    warnings: string[],
    context?: OnboardingV2ValidationContext,
): void {
    const setupBlocks = (step.blocks ?? []).filter(
        (b): b is EnyoOnboardingV2AdditionalSetupBlock =>
            b.type === EnyoOnboardingV2BlockType.AdditionalSetup,
    );

    for (const block of setupBlocks) {
        const where = `${at}: additional-setup block "${block.id}"`;

        if (!block.setupKey || !SETUP_SLUG_RE.test(block.setupKey)) {
            errors.push(`${where} needs a kebab-case setupKey; the handler switches on it.`);
        }
        if (!block.cta?.length) errors.push(`${where} has no cta caption.`);
        if (!block.description?.length) errors.push(`${where} has no description.`);

        // ── fields ──────────────────────────────────────────────────────────
        const fieldNames = new Set<string>();
        const fields = block.fields ?? [];
        for (const [i, field] of fields.entries()) {
            const fieldAt = `${where} field[${i}] (${field.name || '?'})`;

            if (!field.name || !SETUP_SLUG_RE.test(field.name)) {
                errors.push(`${fieldAt}: name must be a kebab-case slug.`);
            } else if (fieldNames.has(field.name)) {
                errors.push(`${fieldAt}: duplicate name "${field.name}".`);
            } else {
                fieldNames.add(field.name);
            }

            if (!SETUP_FIELD_TYPES.has(field.type)) {
                errors.push(`${fieldAt}: unknown type "${field.type}".`);
            }
            if (!field.label?.length) errors.push(`${fieldAt}: has no label.`);

            const isSelect = field.type === EnyoOnboardingV2SetupFieldType.Select;
            const isMultiSelect = field.type === EnyoOnboardingV2SetupFieldType.MultiSelect;
            if (!isSelect && !isMultiSelect) {
                if (field.options?.length || field.optionsFromApp) {
                    errors.push(`${fieldAt}: options are only meaningful on a select field or a multi-select field.`);
                }
            } else if (field.optionsFromApp) {
                if (field.options !== undefined) {
                    errors.push(`${fieldAt}: declares options and optionsFromApp; use one of them.`);
                }
            } else {
                const options = field.options ?? [];
                if (isSelect && options.length < 2) {
                    errors.push(`${fieldAt}: a select field needs at least 2 options.`);
                }
                if (isMultiSelect && options.length < 1) {
                    errors.push(`${fieldAt}: a multi-select field needs options, or optionsFromApp.`);
                }
                const problems = findSetupFieldOptionProblems(options, field.type);
                // Select options were never checked before this rule existed;
                // an error would make hosts drop guides that work today.
                (isMultiSelect ? errors : warnings).push(...problems.map((problem) => `${fieldAt}: ${problem}`));
            }

            if (field.loadingText !== undefined && !field.optionsFromApp) {
                warnings.push(`${fieldAt}: loadingText is never shown without optionsFromApp.`);
            }

            if (SECRET_FIELD_TYPES.has(field.type) && field.required === false) {
                warnings.push(
                    `${fieldAt}: an optional secret usually means the block wants a skip handle — ` +
                        'half-submitted credentials fail inside the handler rather than on screen.',
                );
            }
        }
        if (fields.length > SETUP_FIELD_COUNT_WARN_ABOVE) {
            warnings.push(
                `${where} collects ${fields.length} fields; consider splitting it across steps.`,
            );
        }

        // ── outcomes ────────────────────────────────────────────────────────
        const outcomes = block.outcomes ?? [];
        if (outcomes.length < 2) {
            errors.push(
                `${where} needs at least 2 outcomes; one that can only succeed has nowhere ` +
                    'to send a rejected credential.',
            );
        }

        const outcomeIds = new Set<string>();
        const outcomeValues = new Set<string>();
        for (const outcome of outcomes) {
            if (!outcome.id) errors.push(`${where} has an outcome without an id.`);
            else if (outcomeIds.has(outcome.id)) {
                errors.push(`${where} has a duplicate outcome id "${outcome.id}".`);
            } else outcomeIds.add(outcome.id);

            if (!outcome.value) errors.push(`${where} has an outcome without a value.`);
            else if (outcomeValues.has(outcome.value)) {
                errors.push(`${where} wires outcome value "${outcome.value}" more than once.`);
            } else outcomeValues.add(outcome.value);

            if (!outcome.label?.length) {
                warnings.push(`${where} outcome "${outcome.id}" has no label.`);
            }
        }

        if (!outcomeValues.has(ENYO_ONBOARDING_V2_SETUP_FAILED_OUTCOME)) {
            errors.push(
                `${where} has no "${ENYO_ONBOARDING_V2_SETUP_FAILED_OUTCOME}" outcome. A rejected ` +
                    'handler, an exceeded budget, a missing registration and an unrecognised ' +
                    'outcome value all land there.',
            );
        }

        // ── skip ────────────────────────────────────────────────────────────
        if (block.skip) {
            if (!block.skip.id) {
                errors.push(`${where} has a skip handle without an id.`);
            } else if (outcomeIds.has(block.skip.id)) {
                errors.push(
                    `${where} skip id "${block.skip.id}" collides with an outcome id; ` +
                        'the two would produce the same routing handle.',
                );
            }
            if (!block.skip.label?.length) {
                warnings.push(`${where} skip handle has no label.`);
            }
        }

        // ── consents, progress, duration ────────────────────────────────────
        if (block.consentKeys !== undefined) {
            validateConsentKeys(block.consentKeys, where, errors, context);
        }
        if (block.progressPhases !== undefined) {
            validateProgressPhases(block.progressPhases, where, errors, warnings);
        }
        if (block.maxDurationMs !== undefined) {
            const ms = block.maxDurationMs;
            if (typeof ms !== 'number' || !Number.isInteger(ms) || ms <= 0) {
                errors.push(`${where} maxDurationMs must be a positive whole number of milliseconds.`);
            } else if (ms > ENYO_ONBOARDING_V2_SETUP_MAX_DURATION_MS) {
                errors.push(
                    `${where} maxDurationMs ${ms} exceeds the limit of ${ENYO_ONBOARDING_V2_SETUP_MAX_DURATION_MS} ms — ` +
                        'an installer is waiting in front of the screen.',
                );
            }
        }
    }

    if (setupBlocks.length > 1) {
        errors.push(
            `${at}: more than one additional-setup block; a step can hold at most one, ` +
                "or the step's routing cannot be read.",
        );
    }
    if (setupBlocks.length === 1) {
        const others = (step.blocks ?? []).filter(
            (b) =>
                b.type === EnyoOnboardingV2BlockType.Choice ||
                b.type === EnyoOnboardingV2BlockType.Action ||
                b.type === EnyoOnboardingV2BlockType.DeviceSelect ||
                b.type === EnyoOnboardingV2BlockType.EebusDeviceSelect ||
                b.type === EnyoOnboardingV2BlockType.ZigbeePairing ||
                b.type === EnyoOnboardingV2BlockType.ApplianceSelect ||
                b.type === EnyoOnboardingV2BlockType.Input ||
                b.type === EnyoOnboardingV2BlockType.Auth,
        );
        if (others.length) {
            warnings.push(
                `${at}: additional-setup block "${setupBlocks[0]!.id}" shares the step with ` +
                    `${others.length} other decision block(s); keep one decision per step.`,
            );
        }
    }
}

/** Every {@link EnyoOnboardingV2ConsentOutcome} value. */
const CONSENT_OUTCOMES: ReadonlySet<string> = new Set(Object.values(EnyoOnboardingV2ConsentOutcome));

/**
 * Checks a list of consent keys, as used by a consent block and by an
 * additional-setup block's `consentKeys`: non-empty, kebab-case, no duplicates,
 * and — when the package's consents are in the context — each one declared.
 *
 * @param keys - The consent keys to check.
 * @param where - Human-readable location prefix for messages.
 * @param errors - Collector for blocking problems.
 * @param context - Optional surroundings; its `consents` resolve the keys.
 */
function validateConsentKeys(
    keys: string[],
    where: string,
    errors: string[],
    context?: OnboardingV2ValidationContext,
): void {
    if (!Array.isArray(keys) || keys.length === 0) {
        errors.push(`${where} has an empty consentKeys list — name at least one consent, or omit the list.`);
        return;
    }
    const seen = new Set<string>();
    const declared = context?.consents ? new Set(context.consents.map((c) => c.consentKey)) : undefined;
    for (const key of keys) {
        if (typeof key !== 'string' || !SLUG_RE.test(key)) {
            errors.push(`${where} has consent key "${String(key)}", which is not a kebab-case slug.`);
            continue;
        }
        if (seen.has(key)) errors.push(`${where} lists consent key "${key}" more than once.`);
        seen.add(key);
        if (declared && !declared.has(key)) {
            errors.push(`${where} asks for consent "${key}", which the package does not declare.`);
        }
    }
}

/**
 * Checks the progress phases a setup block declares: at least two (one phase
 * is a spinner with a caption), kebab-case keys unique within the block, and a
 * label for each.
 *
 * @param phases - The declared phases.
 * @param where - Human-readable location prefix for messages.
 * @param errors - Collector for blocking problems.
 * @param warnings - Collector for advisory problems.
 */
function validateProgressPhases(
    phases: EnyoOnboardingV2ProgressPhase[],
    where: string,
    errors: string[],
    warnings: string[],
): void {
    if (!Array.isArray(phases) || phases.length < 2) {
        errors.push(
            `${where} declares fewer than 2 progressPhases — a single phase is a spinner with a caption; ` +
                'omit the list instead.',
        );
        return;
    }
    const keys = new Set<string>();
    for (const [i, phase] of phases.entries()) {
        const phaseAt = `${where} progressPhases[${i}] (${phase?.key || '?'})`;
        if (!phase?.key || !SLUG_RE.test(phase.key)) {
            errors.push(`${phaseAt}: key must be a kebab-case slug.`);
        } else if (keys.has(phase.key)) {
            errors.push(`${phaseAt}: duplicate key "${phase.key}".`);
        } else {
            keys.add(phase.key);
        }
        if (!phase?.label?.length) warnings.push(`${phaseAt}: has no label.`);
    }
}

/**
 * Validates the consent blocks of a step.
 *
 * - The keys follow {@link validateConsentKeys}.
 * - `given` is mandatory — an agreement with nowhere to go strands the run —
 *   and every outcome value is an {@link EnyoOnboardingV2ConsentOutcome}
 *   member, wired at most once. `declined` is optional.
 * - When the package's consents are known and none of the asked ones is
 *   required, `declined` can never fire, which is worth a warning.
 * - Like an auth or subscription-offer block, a consent block owns its step:
 *   a second decision beside it would be a way round the consent.
 *
 * @param step - The step whose blocks are checked.
 * @param at - Human-readable location prefix for messages.
 * @param errors - Collector for blocking problems.
 * @param warnings - Collector for advisory problems.
 * @param context - Optional surroundings; its `consents` resolve the keys.
 */
function validateConsentBlocks(
    step: EnyoOnboardingV2Step,
    at: string,
    errors: string[],
    warnings: string[],
    context?: OnboardingV2ValidationContext,
): void {
    const consentBlocks = (step.blocks ?? []).filter(
        (b): b is EnyoOnboardingV2ConsentBlock => b.type === EnyoOnboardingV2BlockType.Consent,
    );

    for (const block of consentBlocks) {
        const where = `${at}: consent block "${block.id}"`;
        validateConsentKeys(block.consentKeys, where, errors, context);
        if (!block.cta?.length) errors.push(`${where} has no cta caption.`);

        const values = new Set<string>();
        for (const outcome of block.outcomes ?? []) {
            if (!CONSENT_OUTCOMES.has(outcome.value)) {
                errors.push(
                    `${where} has outcome value "${outcome.value}", which is not an EnyoOnboardingV2ConsentOutcome member.`,
                );
            } else if (values.has(outcome.value)) {
                errors.push(`${where} wires outcome value "${outcome.value}" more than once.`);
            }
            values.add(outcome.value);
            if (!outcome.label?.length) warnings.push(`${where} outcome "${outcome.id}" has no label.`);
        }
        if (!values.has(EnyoOnboardingV2ConsentOutcome.Given)) {
            errors.push(
                `${where} has no "${EnyoOnboardingV2ConsentOutcome.Given}" outcome — an agreement would have nowhere to go.`,
            );
        }

        if (context?.consents && values.has(EnyoOnboardingV2ConsentOutcome.Declined)) {
            const asked = new Set(block.consentKeys ?? []);
            const anyRequired = context.consents.some((c) => asked.has(c.consentKey) && c.required);
            if (!anyRequired) {
                warnings.push(
                    `${where} asks only for voluntary consents, so its "${EnyoOnboardingV2ConsentOutcome.Declined}" ` +
                        'outcome can never fire.',
                );
            }
        }
    }

    if (consentBlocks.length > 1) {
        errors.push(`${at}: more than one consent block; list every consent in one block instead.`);
    }
    if (consentBlocks.length === 1) {
        const others = (step.blocks ?? []).filter(
            (b) => b.type !== EnyoOnboardingV2BlockType.Consent && DECISION_BLOCK_TYPES.has(b.type),
        );
        if (others.length) {
            errors.push(
                `${at}: consent block "${consentBlocks[0]!.id}" shares the step with ${others.length} other decision block(s) — ` +
                    'the consent owns its step. To ask right before a setup runs, use its consentKeys instead.',
            );
        }
    }
}

/**
 * Checks {@link EnyoOnboardingV2Guide.applianceId} against the guide's
 * {@link EnyoOnboardingV2Guide.startVariant}.
 *
 * The binding is required on the two appliance-bound variants —
 * {@link EnyoOnboardingV2StartVariant.Maintenance} and
 * {@link EnyoOnboardingV2StartVariant.OfflineReconnect} — and meaningless
 * everywhere else. Both run against an appliance that already exists (servicing
 * it, or reconnecting one that went offline), so a guide that does not name one
 * cannot be bound to anything — that is a blocking error, not advice. The
 * reverse is only a warning: an installation guide carrying an appliance id is
 * harmless, the host ignores it, but it is a sign the wrong variant was chosen.
 *
 * @param guide - The guide being validated.
 * @param errors - Collector for blocking problems.
 * @param warnings - Collector for advisory problems.
 */
function validateApplianceBinding(
    guide: EnyoOnboardingV2Guide,
    errors: string[],
    warnings: string[],
): void {
    const isApplianceBound = APPLIANCE_BOUND_VARIANTS.has(guide.startVariant);
    const applianceId = typeof guide.applianceId === 'string' ? guide.applianceId.trim() : undefined;

    if (isApplianceBound) {
        if (!applianceId) {
            errors.push(
                '`applianceId` is required on a `' +
                    `${guide.startVariant}` +
                    '` guide — the run works on an appliance that already exists, so the guide must ' +
                    'name it.',
            );
        }
        return;
    }

    if (applianceId) {
        warnings.push(
            '`applianceId` is set on a `' +
                `${guide.startVariant}` +
                '` guide and is ignored — only a `' +
                `${EnyoOnboardingV2StartVariant.Maintenance}` +
                '` or `' +
                `${EnyoOnboardingV2StartVariant.OfflineReconnect}` +
                '` guide binds an existing appliance.',
        );
    }
}

/**
 * The start variants whose run is bound to an appliance that already exists, and
 * which therefore require {@link EnyoOnboardingV2Guide.applianceId} and give
 * {@link EnyoOnboardingV2Guide.notifyUser} a meaning.
 */
const APPLIANCE_BOUND_VARIANTS: ReadonlySet<string> = new Set<string>([
    EnyoOnboardingV2StartVariant.Maintenance,
    EnyoOnboardingV2StartVariant.OfflineReconnect,
]);

/**
 * Checks {@link EnyoOnboardingV2Guide.name} is usable as a handle.
 *
 * The property is optional — a guide that never needs to be addressed does not
 * need one, and the host falls back to a name derived from the guide's
 * bindings. But a name that is *present* and blank is worse than absent: it
 * looks like a handle at the call site and matches nothing, so
 * `removeOnboardingGuide('')` would silently do nothing. That is an error.
 *
 * Whitespace around a name is trimmed by the host before it is compared, so
 * `" setup "` and `"setup"` are the same handle; a name carrying padding is
 * only warned about, since it works but will not look like what the author
 * typed in a log line.
 *
 * @param guide - The guide being validated.
 * @param errors - Collector for blocking problems.
 * @param warnings - Collector for advisory problems.
 */
function validateGuideName(
    guide: EnyoOnboardingV2Guide,
    errors: string[],
    warnings: string[],
): void {
    if (guide.name === undefined) return;

    if (typeof guide.name !== 'string' || guide.name.trim() === '') {
        errors.push(
            '`name` is present but blank — a guide either carries a handle an app can address ' +
                'it by or omits the property entirely; an empty name matches nothing.',
        );
        return;
    }

    if (guide.name !== guide.name.trim()) {
        warnings.push(
            `\`name\` "${guide.name}" has leading or trailing whitespace, which the host trims — ` +
                'the guide is addressed as `' + guide.name.trim() + '`.',
        );
    }
}

/**
 * Checks {@link EnyoOnboardingV2Guide.notifyUser} against the guide's
 * {@link EnyoOnboardingV2Guide.startVariant}.
 *
 * The flag asks the host to tell the end customer that something is happening on
 * their appliance, so it only means anything on the appliance-bound variants
 * ({@link EnyoOnboardingV2StartVariant.Maintenance},
 * {@link EnyoOnboardingV2StartVariant.OfflineReconnect}). An installation guide
 * has nobody to notify — the appliance does not exist yet and the installer is
 * standing in front of the device — so setting it there is a warning, not an
 * error: the host ignores the value, but it is a sign the wrong variant was
 * chosen. Leaving it unset is always fine; it defaults to `false`.
 *
 * @param guide - The guide being validated.
 * @param warnings - Collector for advisory problems.
 */
function validateUserNotification(guide: EnyoOnboardingV2Guide, warnings: string[]): void {
    if (guide.notifyUser === undefined) return;
    if (APPLIANCE_BOUND_VARIANTS.has(guide.startVariant)) return;

    warnings.push(
        '`notifyUser` is set on a `' +
            `${guide.startVariant}` +
            '` guide and is ignored — only a `' +
            `${EnyoOnboardingV2StartVariant.Maintenance}` +
            '` or `' +
            `${EnyoOnboardingV2StartVariant.OfflineReconnect}` +
            '` guide notifies the end customer about the run.',
    );
}

/**
 * Checks that a guide does not try to bind itself to a vendor or a model.
 *
 * {@link EnyoOnboardingV2Guide.vendorId} and
 * {@link EnyoOnboardingV2Guide.modelIds} describe a guide *as enyo stores it*:
 * the bindings are derived from the package the guide is served by and from the
 * vendor catalog, and they are attached when the guide is registered. An app
 * that fills them in is not choosing what its guide applies to — the values are
 * overwritten — it is only planting a catalog id that will disagree with the
 * real binding once the catalog moves on.
 *
 * A warning rather than an error: the guide is publishable and behaves
 * correctly, the fields are simply ignored.
 *
 * @param guide - The guide being validated.
 * @param warnings - Collector for advisory problems.
 */
function validateCatalogBindings(guide: EnyoOnboardingV2Guide, warnings: string[]): void {
    if (guide.vendorId !== undefined) {
        warnings.push(
            '`vendorId` is set and is ignored — enyo attaches the vendor binding when the guide is ' +
                'registered. Change the registration, not the guide.',
        );
    }
    if (guide.modelIds !== undefined) {
        warnings.push(
            '`modelIds` is set and is ignored — enyo attaches the model bindings when the guide is ' +
                'registered. Two models that need different instructions are two guides, not one ' +
                'guide naming both.',
        );
    }
}

/**
 * Checks {@link EnyoOnboardingV2Guide.requiresNetworkScan} against what the guide
 * actually does.
 *
 * Opting out means "don't search, start here" — right for a device that is never
 * on the LAN (an OCPP wallbox), wrong if the guide then relies on scan results.
 * Both mismatches are warnings, not errors: the flag describes the host's
 * behaviour before the guide runs, and an author may have a reason.
 *
 * @param guide - The guide being validated.
 * @param warnings - Collector for advisory problems.
 */
function validateNetworkScanFlag(guide: EnyoOnboardingV2Guide, warnings: string[]): void {
    if (guide.requiresNetworkScan !== false) return;

    const blocks = guide.steps.flatMap((s) => s.blocks ?? []);
    const scansItself = blocks.some(
        (b) =>
            b.type === EnyoOnboardingV2BlockType.Action &&
            b.action === EnyoOnboardingV2ActionKind.NetworkScan,
    );
    if (scansItself) return;

    const dependsOnDetected = blocks.some(
        (b) =>
            b.type === EnyoOnboardingV2BlockType.Action &&
            b.action === EnyoOnboardingV2ActionKind.DeviceTest &&
            (b.deviceSelection ?? EnyoOnboardingV2DeviceSelection.Detected) !==
                EnyoOnboardingV2DeviceSelection.Current,
    );
    if (dependsOnDetected) {
        warnings.push(
            'requiresNetworkScan is false, but a device-test block selects from detected devices — ' +
                'nothing was scanned, so it has nothing to test. Use deviceSelection "current", or run a ' +
                'network-scan action inside the guide.',
        );
    }

    const picks = blocks.some(
        (b) =>
            b.type === EnyoOnboardingV2BlockType.DeviceSelect ||
            b.type === EnyoOnboardingV2BlockType.EebusDeviceSelect,
    );
    if (picks) {
        warnings.push(
            'requiresNetworkScan is false, but a device-select or eebus-device-select block asks the ' +
                'installer to pick a discovered device — nothing was scanned, so the picker would open ' +
                'on an empty list and route straight to its not-found branch. Run a network-scan action ' +
                'inside the guide ahead of it.',
        );
    }
}

/**
 * The set of routing-handle keys a step must wire exactly once: one per
 * choice option / action outcome / input outcome, or the single `continue`
 * handle when the step has no interactive block.
 *
 * A `Link` block contributes nothing — it is passive content.
 */
function requiredHandleKeys(step: EnyoOnboardingV2Step): Set<string> {
    const keys = new Set<string>();
    for (const b of step.blocks ?? []) {
        if (b.type === EnyoOnboardingV2BlockType.Choice) {
            for (const o of b.options) keys.add(`choice:${b.id}:${o.id}`);
        } else if (
            b.type === EnyoOnboardingV2BlockType.Action ||
            b.type === EnyoOnboardingV2BlockType.Input ||
            b.type === EnyoOnboardingV2BlockType.DeviceSelect ||
            b.type === EnyoOnboardingV2BlockType.EebusDeviceSelect ||
            b.type === EnyoOnboardingV2BlockType.ZigbeePairing ||
            b.type === EnyoOnboardingV2BlockType.ApplianceSelect ||
            b.type === EnyoOnboardingV2BlockType.SubscriptionOffer ||
            b.type === EnyoOnboardingV2BlockType.Consent
        ) {
            for (const o of b.outcomes ?? []) keys.add(`outcome:${b.id}:${o.id}`);
        } else if (b.type === EnyoOnboardingV2BlockType.Auth && b.outcome?.id) {
            keys.add(`outcome:${b.id}:${b.outcome.id}`);
        } else if (b.type === EnyoOnboardingV2BlockType.AdditionalSetup) {
            for (const o of b.outcomes ?? []) keys.add(`outcome:${b.id}:${o.id}`);
            if (b.skip?.id) keys.add(`skip:${b.id}:${b.skip.id}`);
        }
    }
    if (keys.size === 0) keys.add('continue');
    return keys;
}

/** The canonical handle key for a transition source. */
function sourceKey(s: EnyoOnboardingV2Transition['source']): string {
    if (s.kind === EnyoOnboardingV2TransitionSourceKind.Continue) return 'continue';
    if (s.kind === EnyoOnboardingV2TransitionSourceKind.Choice) return `choice:${s.blockId}:${s.optionId}`;
    if (s.kind === EnyoOnboardingV2TransitionSourceKind.Skip) return `skip:${s.blockId}:${s.skipId}`;
    return `outcome:${s.blockId}:${s.outcomeId}`;
}

/** Breadth-first set of step ids reachable from `startId` via `step` targets. */
function reachableFrom(guide: EnyoOnboardingV2Guide, startId: string): Set<string> {
    const byId = new Map(guide.steps.map((s) => [s.id, s]));
    const seen = new Set<string>();
    const queue = [startId];
    while (queue.length) {
        const id = queue.shift()!;
        if (seen.has(id)) continue;
        seen.add(id);
        for (const t of byId.get(id)?.transitions ?? []) {
            if (t.target.type === EnyoOnboardingV2TargetType.Step && !seen.has(t.target.stepId)) {
                queue.push(t.target.stepId);
            }
        }
    }
    return seen;
}
