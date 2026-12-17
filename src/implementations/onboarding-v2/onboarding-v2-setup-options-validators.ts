/**
 * Client-side validation for an {@link EnyoOnboardingV2SetupOptionsResult} — the
 * choices an app supplies for a setup field at runtime.
 *
 * Unlike the options in a guide, these never pass the guide validator, so a
 * duplicate value or a missing label would otherwise first show up on an
 * installer's screen.
 */

import type {EnyoOnboardingV2SetupField, EnyoOnboardingV2SetupFieldOption} from '../../types/enyo-onboarding-v2.js';
import {EnyoOnboardingV2SetupFieldType} from '../../types/enyo-onboarding-v2.js';
import type {
    EnyoOnboardingV2SetupOptionsRequest,
    EnyoOnboardingV2SetupOptionsResult,
} from '../../types/enyo-onboarding-v2-setup-options.js';

/** The outcome of validating the options an app supplied. */
export interface OnboardingV2SetupOptionsValidationResult {
    /** True when there are no blocking `errors` (warnings are still allowed). */
    ok: boolean;
    /** Problems that make the host treat the options as unavailable. */
    errors: string[];
    /** Advisory problems — the options are shown, but probably not as meant. */
    warnings: string[];
}

/**
 * Checks a list of setup-field options, from a guide or from the app.
 *
 * Every option needs a value and a label, values are unique, and a single
 * `Select` preselects at most one.
 *
 * @param options - The options to check.
 * @param type - The type of the field they belong to; omit it when unknown.
 * @returns The problems found, each without a location prefix.
 */
export function findSetupFieldOptionProblems(
    options: EnyoOnboardingV2SetupFieldOption[],
    type?: EnyoOnboardingV2SetupFieldType,
): string[] {
    const problems: string[] = [];
    const values = new Set<string>();
    for (const [i, option] of options.entries()) {
        if (typeof option?.value !== 'string' || option.value === '') {
            problems.push(`option[${i}] has no value.`);
        } else if (values.has(option.value)) {
            problems.push(`option value "${option.value}" is used more than once.`);
        } else {
            values.add(option.value);
        }
        if (!option?.label?.length) problems.push(`option[${i}] (${option?.value || '?'}) has no label.`);
    }
    if (type === EnyoOnboardingV2SetupFieldType.Select && options.filter((option) => option?.selected).length > 1) {
        problems.push('a select field preselects more than one option; only a multi-select can.');
    }
    return problems;
}

/**
 * Validates the options an app is about to return for a setup field.
 *
 * @param result - The answer the handler is about to return.
 * @param request - Optional originating request; enables the `requestId` check.
 * @param field - Optional field the options are for; enables the check that a
 *   single `Select` preselects at most one.
 * @returns The {@link OnboardingV2SetupOptionsValidationResult}.
 *
 * @example
 * ```typescript
 * const answer = {requestId: request.requestId, options};
 * const {ok, errors} = validateOnboardingV2SetupOptionsResult(answer, request);
 * if (!ok) {
 *     console.error('setup options rejected', errors);
 *     return null;
 * }
 * return answer;
 * ```
 */
export function validateOnboardingV2SetupOptionsResult(
    result: EnyoOnboardingV2SetupOptionsResult | null | undefined,
    request?: EnyoOnboardingV2SetupOptionsRequest,
    field?: Pick<EnyoOnboardingV2SetupField, 'type'>,
): OnboardingV2SetupOptionsValidationResult {
    const errors: string[] = [];
    const warnings: string[] = [];

    if (!result) {
        errors.push('result is required — resolve the handler with `null` to say the options could not be read.');
        return {ok: false, errors, warnings};
    }
    if (!result.requestId) {
        errors.push('`requestId` is required.');
    } else if (request && result.requestId !== request.requestId) {
        errors.push(`\`requestId\` "${result.requestId}" does not match the request's "${request.requestId}".`);
    }
    if (!Array.isArray(result.options)) {
        errors.push('`options` must be an array; an empty one means there is nothing to choose.');
    } else {
        errors.push(...findSetupFieldOptionProblems(result.options, field?.type));
        if (result.options.length === 0 && !result.message?.length) {
            warnings.push('The list is empty and no `message` says why.');
        }
    }
    return {ok: errors.length === 0, errors, warnings};
}
