import {describe, expect, it} from 'vitest';
import {
    EnyoOnboardingV2SetupFieldType,
    EnyoOnboardingV2StartVariant,
    type EnyoOnboardingV2SetupField,
} from '../../../types/enyo-onboarding-v2.js';
import type {EnyoOnboardingV2SetupOptionsRequest} from '../../../types/enyo-onboarding-v2-setup-options.js';
import {
    defineOnboardingGuideV2,
    onboardingV2Block,
    onboardingV2Target,
    onOutcomeV2,
} from '../define-onboarding-guide-v2.js';
import {validateOnboardingGuideV2} from '../onboarding-v2-validators.js';
import {validateOnboardingV2SetupOptionsResult} from '../onboarding-v2-setup-options-validators.js';

const t = (value: string) => [
    {language: 'de' as const, value},
    {language: 'en' as const, value},
];
const option = (value: string, selected?: boolean) => ({value, label: t(value), selected});

/** Validates a one-step guide whose setup block carries just this field. */
function validateField(field: Partial<EnyoOnboardingV2SetupField>) {
    return validateOnboardingGuideV2(
        defineOnboardingGuideV2({
            title: t('Setup'),
            startVariant: EnyoOnboardingV2StartVariant.ManualSetup,
            requiresNetworkScan: false,
            startStepId: 's1',
            steps: [
                {
                    id: 's1',
                    name: 'connect',
                    title: t('Connect'),
                    blocks: [
                        onboardingV2Block.additionalSetup('connect', 'connect-wallboxes', {
                            cta: t('Connect'),
                            description: t('Choose'),
                            fields: [
                                {
                                    name: 'wallboxes',
                                    type: EnyoOnboardingV2SetupFieldType.MultiSelect,
                                    label: t('Wallboxes'),
                                    ...field,
                                },
                            ],
                            outcomes: [
                                {id: 'ok', value: 'connected', label: t('Connected')},
                                {id: 'failed', value: 'failed', label: t('Failed')},
                            ],
                        }),
                    ],
                    transitions: [
                        onOutcomeV2('connect', 'ok', onboardingV2Target.success()),
                        onOutcomeV2('connect', 'failed', onboardingV2Target.support('setup')),
                    ],
                },
            ],
        }),
    );
}

describe('multi-select setup fields in a guide', () => {
    it('accepts options loaded from the app, without a warning', () => {
        expect(validateField({optionsFromApp: true})).toMatchObject({ok: true, errors: [], warnings: []});
        expect(validateField({type: EnyoOnboardingV2SetupFieldType.Select, optionsFromApp: true}).errors).toEqual([]);
    });

    it('accepts declared options, several of them preselected', () => {
        expect(validateField({options: [option('a', true), option('b', true)]}).errors).toEqual([]);
        expect(validateField({options: [option('a')]}).errors).toEqual([]);
    });

    it('takes a loading text with app options, and warns where it would never be shown', () => {
        const loadingText = t('Loading wallboxes…');
        expect(validateField({optionsFromApp: true, loadingText})).toMatchObject({errors: [], warnings: []});
        const declared = validateField({options: [option('a')], loadingText});
        expect(declared.errors).toEqual([]);
        expect(declared.warnings.join()).toContain('never shown without optionsFromApp');
    });

    it('rejects a multi-select that has no options from anywhere', () => {
        expect(validateField({}).errors.join()).toContain('needs options, or optionsFromApp');
    });

    it('rejects options from both places, and on other field types', () => {
        expect(validateField({optionsFromApp: true, options: [option('a')]}).errors.join()).toContain('use one of them');
        const text = validateField({type: EnyoOnboardingV2SetupFieldType.Text, optionsFromApp: true});
        expect(text.errors.join()).toContain('only meaningful on a select field or a multi-select');
    });

    it('rejects duplicate values on a multi-select, but only warns on a select that worked before', () => {
        const options = [option('a'), option('a')];
        expect(validateField({options}).errors.join()).toContain('used more than once');
        const select = validateField({type: EnyoOnboardingV2SetupFieldType.Select, options});
        expect(select.errors).toEqual([]);
        expect(select.warnings.join()).toContain('used more than once');
    });
});

describe('validateOnboardingV2SetupOptionsResult', () => {
    const request: EnyoOnboardingV2SetupOptionsRequest = {
        requestId: 'r1',
        setupKey: 'connect-wallboxes',
        blockId: 'connect',
        stepName: 'connect',
        fieldName: 'wallboxes',
        timeoutMs: 15_000,
    };

    it('accepts a list, and an empty one that says why', () => {
        expect(validateOnboardingV2SetupOptionsResult({requestId: 'r1', options: [option('a')]}, request).ok).toBe(true);
        const empty = {requestId: 'r1', options: [], message: t('None')};
        expect(validateOnboardingV2SetupOptionsResult(empty, request)).toEqual({ok: true, errors: [], warnings: []});
    });

    it('warns about an empty list without a message', () => {
        const {ok, warnings} = validateOnboardingV2SetupOptionsResult({requestId: 'r1', options: []}, request);
        expect(ok).toBe(true);
        expect(warnings).toHaveLength(1);
    });

    it('rejects a missing answer, a foreign request id, and broken options', () => {
        expect(validateOnboardingV2SetupOptionsResult(null).ok).toBe(false);
        expect(validateOnboardingV2SetupOptionsResult({requestId: 'r2', options: []}, request).ok).toBe(false);
        const broken = {requestId: 'r1', options: [option('a'), option('a'), {value: '', label: []}]};
        expect(validateOnboardingV2SetupOptionsResult(broken, request).errors).toHaveLength(3);
    });

    it('allows several preselected options only on a multi-select', () => {
        const answer = {requestId: 'r1', options: [option('a', true), option('b', true)]};
        const check = (type: EnyoOnboardingV2SetupFieldType) =>
            validateOnboardingV2SetupOptionsResult(answer, request, {type}).ok;
        expect(check(EnyoOnboardingV2SetupFieldType.MultiSelect)).toBe(true);
        expect(check(EnyoOnboardingV2SetupFieldType.Select)).toBe(false);
    });
});
