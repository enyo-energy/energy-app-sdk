/**
 * Onboarding guide **v2 setup options** — the host asking an energy app for the
 * choices of a setup field while the guide is being played.
 *
 * A guide is built before the installer signs in and is frozen for the run, so
 * it can only carry choices known up front. The wallboxes on a vendor account
 * are not: they exist for the app only after the sign-in. A field that sets
 * {@link EnyoOnboardingV2SetupField.optionsFromApp} therefore declares no
 * options; the host opens the step, shows that it is loading, asks the app, and
 * renders the answer.
 *
 * Pure type declarations (no runtime logic). Register the handler through
 * {@link EnergyAppOnboardingV2} (`../packages/energy-app-onboarding-v2.ts`) and
 * check an answer before returning it with
 * `validateOnboardingV2SetupOptionsResult()`
 * (`../implementations/onboarding-v2/onboarding-v2-setup-options-validators.ts`).
 */

import type {EnyoOnboardingTranslatedContent} from './enyo-onboarding.js';
import type {EnyoOnboardingV2SetupFieldOption} from './enyo-onboarding-v2.js';
import type {EnergyAppPackageConnectionTypeEnum} from '../energy-app-package-definition.js';

/**
 * How long the host waits for one answer, in milliseconds. Long enough for a
 * vendor-cloud read, because the step is already on screen and shows that it is
 * loading.
 */
export const ENYO_ONBOARDING_V2_SETUP_OPTIONS_DURATION_MS = 15_000;

/**
 * One "which options does this field have?" request from the host.
 *
 * Raised each time the step is opened and each time the installer taps
 * "Erneut laden", so answer with the current list every time.
 */
export interface EnyoOnboardingV2SetupOptionsRequest {
    /** Correlates this request with its result. Unique per request. */
    requestId: string;
    /** The block's {@link EnyoOnboardingV2AdditionalSetupBlock.setupKey}. Switch on this first. */
    setupKey: string;
    /** The {@link EnyoOnboardingV2AdditionalSetupBlock.id} the field belongs to. */
    blockId: string;
    /** The {@link EnyoOnboardingV2Step.name} the block sits on. */
    stepName: string;
    /** The {@link EnyoOnboardingV2SetupField.name} whose options are wanted. */
    fieldName: string;
    /** The network device the run is bound to, when there is one. */
    networkDeviceId?: string;
    /** The appliance the run is bound to, when one exists already. */
    applianceId?: string;
    /**
     * The connection type the user chose for this run (from the options built
     * by `findCompatibleAppOptions()`). Absent when the package declares no
     * connection type or the run did not start from such a choice.
     */
    connectionType?: EnergyAppPackageConnectionTypeEnum;
    /**
     * The budget for this request, in milliseconds. The host owns the clock:
     * once it is spent the host treats the options as unavailable, and the
     * handler is not told.
     */
    timeoutMs: number;
}

/**
 * An app's answer to one {@link EnyoOnboardingV2SetupOptionsRequest}.
 *
 * Resolve the handler with `null` instead when the options could not be read —
 * see {@link EnyoOnboardingV2SetupOptionsHandler}.
 */
export interface EnyoOnboardingV2SetupOptionsResult {
    /** The {@link EnyoOnboardingV2SetupOptionsRequest.requestId} this answers. */
    requestId: string;
    /**
     * The options in display order, each `value` unique.
     *
     * Preselect with {@link EnyoOnboardingV2SetupFieldOption.selected}. An empty
     * array is a real answer: it was read and there is nothing to choose. Never
     * use it to say "could not read" — that is `null`.
     */
    options: EnyoOnboardingV2SetupFieldOption[];
    /**
     * Optional translated line shown with the list (de/en), e.g. "In diesem
     * Konto sind 36 Wallboxen. Wähle die in diesem Zuhause." Most useful with an
     * empty list, where it says why. Rendered on screen: never put a credential
     * in it.
     */
    message?: EnyoOnboardingTranslatedContent[];
    /** Untranslated technical detail for support. Not shown to users, and never a credential. */
    detail?: string;
}

/**
 * Handler the host calls for the options of every setup field that sets
 * {@link EnyoOnboardingV2SetupField.optionsFromApp}.
 *
 * One handler serves all of them — switch on `setupKey`, then on `fieldName`.
 *
 * What the host does with each answer:
 *
 * - **Options** — renders them, with the `selected` ones preselected. What the
 *   installer already picked on this visit is kept where the value still exists.
 * - **An empty list** — shows `message` and leaves the CTA enabled even for a
 *   required field, so the setup handler can answer with its own outcome
 *   ("no wallbox on this account") instead of the installer being stuck.
 * - **`null`, a rejection, a timeout, or no handler** — says that the list could
 *   not be loaded and offers to load it again. The CTA stays disabled until it
 *   was loaded; the block's `skip`, if it has one, keeps working. While the app
 *   is still starting the host keeps loading instead of failing at once.
 *
 * The list is only what was on screen. Check the picks again in the setup
 * handler: the account may have changed in between.
 *
 * Registering a handler requires no permission.
 *
 * @param request - Which field of which setup is being shown.
 * @returns A promise resolving to the options, or `null` when they could not be read.
 *
 * @example
 * ```typescript
 * const onboarding = energyApp.useOnboardingV2();
 * // Hosts older than SDK 1.96 do not have this method.
 * if (typeof onboarding.registerSetupOptionsHandler === 'function') {
 *     await onboarding.registerSetupOptionsHandler(async (request) => {
 *         if (request.setupKey !== 'connect-wallboxes') return null;
 *         const wallboxes = await vendorCloud.listWallboxes();
 *         return {
 *             requestId: request.requestId,
 *             options: wallboxes.map((wallbox) => ({
 *                 value: wallbox.serialNumber,
 *                 label: [
 *                     {language: 'de', value: wallbox.name},
 *                     {language: 'en', value: wallbox.name},
 *                 ],
 *                 description: [
 *                     {language: 'de', value: wallbox.serialNumber},
 *                     {language: 'en', value: wallbox.serialNumber},
 *                 ],
 *                 selected: wallboxes.length < 3,
 *             })),
 *         };
 *     });
 * }
 * ```
 */
export type EnyoOnboardingV2SetupOptionsHandler = (
    request: EnyoOnboardingV2SetupOptionsRequest,
) => Promise<EnyoOnboardingV2SetupOptionsResult | null>;
