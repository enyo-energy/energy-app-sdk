/**
 * Ergonomic authoring helpers for the onboarding-guide **v2** graph model
 * ({@link EnyoOnboardingV2Guide}).
 *
 * The `defineOnboardingGuideV2()` identity helper plus the block / target /
 * transition factories keep authoring type-checked and terse — mirroring the
 * SDK's `defineEnergyAppPackage()` pattern. All content strings are supplied as
 * {@link EnyoOnboardingTranslatedContent} arrays (de/en). Pair with
 * `validateOnboardingGuideV2()` (`./onboarding-v2-validators.ts`) to fail fast
 * before publishing.
 */

import type {EnyoOnboardingTranslatedContent} from '../../types/enyo-onboarding.js';
import type {EnyoOauthRedirectUrlFilter} from '../../types/enyo-authentication.js';
import type {EnyoSubscriptionMode} from '../../types/enyo-subscription.js';
import type {EnyoOnboardingV2ProgressPhase} from '../../types/enyo-onboarding-v2-progress.js';
import {
    EnyoOnboardingV2ActionKind,
    EnyoOnboardingV2BlockType,
    EnyoOnboardingV2Credential,
    EnyoOnboardingV2SelectOption,
    EnyoOnboardingV2ChoiceLayout,
    EnyoOnboardingV2DeviceSelection,
    EnyoOnboardingV2PauseReason,
    EnyoOnboardingV2TargetType,
    EnyoOnboardingV2TransitionSourceKind,
} from '../../types/enyo-onboarding-v2.js';
import type {
    EnyoOnboardingV2ActionOutcome,
    EnyoOnboardingV2AuthOutcome,
    EnyoOnboardingV2SetupField,
    EnyoOnboardingV2SetupOutcome,
    EnyoOnboardingV2SetupSkipHandle,
    EnyoOnboardingV2Block,
    EnyoOnboardingV2ChoiceOption,
    EnyoOnboardingV2DeviceSelectBlock,
    EnyoOnboardingV2EebusDeviceSelectBlock,
    EnyoOnboardingV2ZigbeePairingBlock,
    EnyoOnboardingV2ApplianceSelectBlock,
    EnyoOnboardingV2DynamicKind,
    EnyoOnboardingV2Guide,
    EnyoOnboardingV2HintVariant,
    EnyoOnboardingV2InputOutcome,
    EnyoOnboardingV2InputValueType,
    EnyoOnboardingV2StartVariant,
    EnyoOnboardingV2Target,
    EnyoOnboardingV2Transition,
} from '../../types/enyo-onboarding-v2.js';

// ---------------------------------------------------------------------------
// define
// ---------------------------------------------------------------------------

/**
 * Identity helper that type-checks a v2 guide literal at definition time
 * (mirrors `defineEnergyAppPackage`). Prefer this over a bare object literal so
 * mistakes surface where the guide is written.
 *
 * @param guide - The complete v2 guide graph to author.
 * @returns The same guide, typed as {@link EnyoOnboardingV2Guide}.
 */
export function defineOnboardingGuideV2(
    guide: EnyoOnboardingV2Guide,
): EnyoOnboardingV2Guide {
    return guide;
}

// ---------------------------------------------------------------------------
// Block factories
// ---------------------------------------------------------------------------

/**
 * Typed factories for each content/interactive block. Each returns the
 * corresponding {@link EnyoOnboardingV2Block}, so blocks can be composed inline
 * inside a step's `blocks` array.
 */
export const onboardingV2Block = {
    /**
     * A text block (one or more paragraphs).
     * @param id - Stable block id, unique within the guide.
     * @param text - Translated body text (de/en).
     */
    text: (id: string, text: EnyoOnboardingTranslatedContent[]): EnyoOnboardingV2Block => ({
        id,
        type: EnyoOnboardingV2BlockType.Text,
        text,
    }),
    /**
     * A sub-heading block.
     * @param id - Stable block id, unique within the guide.
     * @param text - Translated heading text (de/en).
     */
    headline: (id: string, text: EnyoOnboardingTranslatedContent[]): EnyoOnboardingV2Block => ({
        id,
        type: EnyoOnboardingV2BlockType.Headline,
        text,
    }),
    /**
     * A bulleted list block.
     * @param id - Stable block id, unique within the guide.
     * @param items - One translated entry per bullet (de/en).
     */
    bullets: (
        id: string,
        items: EnyoOnboardingTranslatedContent[][],
    ): EnyoOnboardingV2Block => ({id, type: EnyoOnboardingV2BlockType.Bullets, items}),
    /**
     * A select block — a dropdown whose answer is recorded, not branched on.
     *
     * Use this, not {@link block.choice}, when the answer is data rather than a
     * route: a choice needs one outgoing transition per option, so forty models
     * would mean forty transitions to the same step.
     *
     * @param id - Stable block id, unique within the guide.
     * @param label - Translated field label (de/en).
     * @param options - The selectable options; unique values, at least one.
     * @param opts - Optional `defaultValue`, `help` and `required`.
     *
     * @example
     * ```typescript
     * block.select('model', t('Modell', 'Model'), [
     *     {value: 'sb-3-0', label: t('Sunny Boy 3.0', 'Sunny Boy 3.0')},
     *     {value: 'sb-5-0', label: t('Sunny Boy 5.0', 'Sunny Boy 5.0')},
     * ], {required: true})
     * ```
     */
    select: (
        id: string,
        label: EnyoOnboardingTranslatedContent[],
        options: EnyoOnboardingV2SelectOption[],
        opts?: {
            defaultValue?: string;
            help?: EnyoOnboardingTranslatedContent[];
            required?: boolean;
        },
    ): EnyoOnboardingV2Block => ({
        id,
        type: EnyoOnboardingV2BlockType.Select,
        label,
        options,
        ...(opts?.defaultValue !== undefined ? {defaultValue: opts.defaultValue} : {}),
        ...(opts?.help ? {help: opts.help} : {}),
        ...(opts?.required !== undefined ? {required: opts.required} : {}),
    }),
    /**
     * A credentials block — label/value pairs the installer transcribes into the
     * device or a vendor portal.
     *
     * Passive content: it routes nothing, so a step whose only non-content block
     * is this one still leaves through its single `continue` handle.
     *
     * @param id - Stable block id, unique within the guide.
     * @param credentials - The label/value pairs. At least one.
     * @param options - Optional heading, note, and copy-button toggle.
     *
     * @example
     * ```typescript
     * block.credentials('creds', [
     *     {label: t('Benutzername', 'Username'), value: 'enyo'},
     *     {label: t('Passwort', 'Password'), value: generated, secret: true},
     * ], {title: t('Zugangsdaten', 'Credentials')})
     * ```
     */
    credentials: (
        id: string,
        credentials: EnyoOnboardingV2Credential[],
        options?: {
            title?: EnyoOnboardingTranslatedContent[];
            description?: EnyoOnboardingTranslatedContent[];
            copyable?: boolean;
        },
    ): EnyoOnboardingV2Block => ({
        id,
        type: EnyoOnboardingV2BlockType.Credentials,
        credentials,
        copyable: options?.copyable ?? true,
        ...(options?.title ? {title: options.title} : {}),
        ...(options?.description ? {description: options.description} : {}),
    }),
    /**
     * An image block addressing an externally hosted image by URL.
     *
     * Prefer {@link block.imageFile} for an image that lives in the app
     * repository: nothing mirrors the URL passed here, so the guide is only as
     * available as the host serving it.
     *
     * @param id - Stable block id, unique within the guide.
     * @param url - Public asset URL.
     * @param caption - Optional translated caption (de/en).
     */
    image: (
        id: string,
        url: string,
        caption?: EnyoOnboardingTranslatedContent[],
    ): EnyoOnboardingV2Block => ({id, type: EnyoOnboardingV2BlockType.Image, url, caption}),
    /**
     * An image block addressing a file shipped with the package.
     *
     * The file must be declared in the package definition's `files`
     * ({@link EnergyAppPackagePublicFile}); the enyo CLI uploads it on release
     * and enyo resolves the name to a public URL when the guide is rendered.
     * Pass the package's declarations to `validateOnboardingGuideV2()` to have
     * a mistyped name rejected before publishing.
     *
     * @param id - Stable block id, unique within the guide.
     * @param file - Name of the declared package file, e.g. `'dip-switches'`.
     * @param caption - Optional translated caption (de/en).
     *
     * @example
     * ```typescript
     * block.imageFile('dip', 'dip-switches', [
     *     {language: 'de', value: 'DIP-Schalter hinter der Frontblende'},
     *     {language: 'en', value: 'DIP switches behind the front cover'}
     * ])
     * ```
     */
    imageFile: (
        id: string,
        file: string,
        caption?: EnyoOnboardingTranslatedContent[],
    ): EnyoOnboardingV2Block => ({id, type: EnyoOnboardingV2BlockType.Image, file, caption}),
    /**
     * A hint/callout block.
     * @param id - Stable block id, unique within the guide.
     * @param variant - Visual emphasis (important / info / warning).
     * @param text - Translated callout text (de/en).
     */
    hint: (
        id: string,
        variant: EnyoOnboardingV2HintVariant,
        text: EnyoOnboardingTranslatedContent[],
    ): EnyoOnboardingV2Block => ({id, type: EnyoOnboardingV2BlockType.Hint, variant, text}),
    /**
     * A pre-defined dynamic value block (resolved at runtime from the device).
     * @param id - Stable block id, unique within the guide.
     * @param kind - Which dynamic value to embed (`OcppUrl` | `DeviceIp`).
     */
    dynamic: (id: string, kind: EnyoOnboardingV2DynamicKind): EnyoOnboardingV2Block => ({
        id,
        type: EnyoOnboardingV2BlockType.Dynamic,
        kind,
    }),
    /**
     * A choice block (single-select routing decision).
     * @param id - Stable block id, unique within the guide.
     * @param options - The selectable options; each is a routing handle.
     * @param opts - Optional translated `prompt` and `layout` (defaults to `Buttons`).
     */
    choice: (
        id: string,
        options: EnyoOnboardingV2ChoiceOption[],
        opts?: {prompt?: EnyoOnboardingTranslatedContent[]; layout?: EnyoOnboardingV2ChoiceLayout},
    ): EnyoOnboardingV2Block => ({
        id,
        type: EnyoOnboardingV2BlockType.Choice,
        prompt: opts?.prompt,
        layout: opts?.layout ?? EnyoOnboardingV2ChoiceLayout.Buttons,
        options,
    }),
    /**
     * An action block (host capability that branches on its outcome).
     * @param id - Stable block id, unique within the guide.
     * @param action - Which host capability to run (`NetworkScan` | `ConnectionCheck`).
     * @param label - Translated trigger button text (de/en).
     * @param outcomes - The possible results; each is a routing handle.
     */
    action: (
        id: string,
        action: EnyoOnboardingV2ActionKind,
        label: EnyoOnboardingTranslatedContent[],
        outcomes: EnyoOnboardingV2ActionOutcome[],
    ): EnyoOnboardingV2Block => ({id, type: EnyoOnboardingV2BlockType.Action, action, label, outcomes}),
    /**
     * A device-test action block: hand devices to the energy app and branch on
     * whether appliances were found or created.
     *
     * A convenience wrapper over {@link onboardingV2Block.action} that pins the
     * action kind and carries the device selection. Outcome `value`s must be
     * {@link EnyoDeviceTestOutcomeEnum} members — the validator enforces that,
     * and that `failed` is wired, since every breakdown lands there.
     *
     * @param id - Stable block id, unique within the guide.
     * @param label - Translated trigger button text (de/en).
     * @param outcomes - The possible verdicts; each is a routing handle.
     * @param deviceSelection - Which devices to test (defaults to `Detected`).
     */
    deviceTest: (
        id: string,
        label: EnyoOnboardingTranslatedContent[],
        outcomes: EnyoOnboardingV2ActionOutcome[],
        deviceSelection: EnyoOnboardingV2DeviceSelection = EnyoOnboardingV2DeviceSelection.Detected,
    ): EnyoOnboardingV2Block => ({
        id,
        type: EnyoOnboardingV2BlockType.Action,
        action: EnyoOnboardingV2ActionKind.DeviceTest,
        label,
        outcomes,
        deviceSelection,
    }),
    /**
     * An OCPP-connect action block: wait for the charger to dial into enyo's
     * CSMS after the installer has entered the dynamic OCPP URL in it.
     *
     * A convenience wrapper over {@link onboardingV2Block.action} that pins the
     * action kind. Nothing is searched — an OCPP wallbox is never on the LAN, so
     * {@link EnyoOnboardingV2ActionKind.NetworkScan} is not a substitute. Pair it
     * with an {@link onboardingV2Block.dynamic} `ocpp-url` block on the same or a
     * preceding step.
     *
     * Outcome `value`s must be {@link EnyoOnboardingV2OcppConnectOutcome} members
     * and both must be wired — the validator enforces that, since a charger that
     * never calls home is the common case.
     *
     * @param id - Stable block id, unique within the guide.
     * @param label - Translated trigger button text (de/en).
     * @param outcomes - The `connected` / `timeout` results; each is a routing handle.
     */
    ocppConnect: (
        id: string,
        label: EnyoOnboardingTranslatedContent[],
        outcomes: EnyoOnboardingV2ActionOutcome[],
    ): EnyoOnboardingV2Block => ({
        id,
        type: EnyoOnboardingV2BlockType.Action,
        action: EnyoOnboardingV2ActionKind.OcppConnect,
        label,
        outcomes,
    }),
    /**
     * A device-select picker: its own screen listing the network devices the run
     * has found, so the installer can say which one is being onboarded.
     *
     * Use it whenever a scan can turn up more than one candidate. A
     * {@link onboardingV2Block.networkScan} branches on found/not-found but binds
     * nothing, so without this the run does not know *which* device it is working
     * on — and {@link EnyoOnboardingV2DeviceSelection.Current} and
     * {@link EnyoOnboardingV2DynamicKind.DeviceIp} have nothing to resolve
     * against.
     *
     * The block owns the step: give it one of its own, put the screen's wording
     * in `headline`/`description` rather than in neighbouring blocks, and let it
     * disappear when it has nothing to ask — with `autoSelectSingleMatch` left at
     * its default, a single matching device is bound without rendering anything.
     *
     * The list is what discovery found, so the guide must have scanned: keep
     * {@link EnyoOnboardingV2Guide.requiresNetworkScan} at its default, or place a
     * {@link onboardingV2Block.networkScan} ahead of this one.
     *
     * Outcome `value`s must be {@link EnyoOnboardingV2DeviceSelectOutcome}
     * members; route `not-found` to troubleshooting rather than to a step that
     * assumes a device exists.
     *
     * Register an {@link EnyoOnboardingV2DeviceSelectHandler}
     * ({@link EnergyAppOnboardingV2.registerDeviceSelectHandler}) to turn the pick
     * into appliances — the host awaits it and binds the run to the ids it
     * returns, whether or not the screen was shown. Without one the pick binds an
     * address and nothing more.
     *
     * @param id - Stable block id, unique within the guide.
     * @param options - Screen wording, optional `detectedAt` filter, skip
     *   behaviour, and the `selected` / `not-found` routing handles.
     * @returns The device-select block.
     *
     * @example
     * ```ts
     * onboardingV2Block.deviceSelect('pick', {
     *     headline: t('Gerät auswählen', 'Select the device'),
     *     description: t(
     *         'Vergleichen Sie die Seriennummer auf dem Typenschild.',
     *         'Compare the serial number on the type plate.',
     *     ),
     *     detectedAt: [EnyoNetworkDeviceDetectedAtEnum.Modbus],
     *     outcomes: [
     *         {id: 'ok',   value: EnyoOnboardingV2DeviceSelectOutcome.Selected, label: t('Ausgewählt', 'Selected')},
     *         {id: 'none', value: EnyoOnboardingV2DeviceSelectOutcome.NotFound, label: t('Nicht dabei', 'Not listed')},
     *     ],
     * });
     * ```
     */
    deviceSelect: (
        id: string,
        options: Omit<EnyoOnboardingV2DeviceSelectBlock, 'id' | 'type'>,
    ): EnyoOnboardingV2Block => ({
        id,
        type: EnyoOnboardingV2BlockType.DeviceSelect,
        ...options,
    }),
    /**
     * An EEBUS device-select picker: its own screen listing the discovered EEBUS
     * peers, so the installer can pick the one to trust — the host pairs it and
     * records its SKI.
     *
     * Filter it. `deviceTypes` is what turns this from "here are the six EEBUS
     * devices in the house" into "here is your heat pump", and with one match it
     * skips the screen entirely instead of asking a question with one possible
     * answer. `vendors` narrows it further, by the `brand` a peer announces —
     * use it where the device type cannot separate the candidates (two EEBUS
     * heat pumps in one house), or where the guide is written for one
     * manufacturer and must not offer a competitor's device. The two filters are
     * conjunctive: a peer must satisfy both to be offered.
     *
     * The picker is drawn from what mDNS discovery found, so the guide must have
     * scanned — keep {@link EnyoOnboardingV2Guide.requiresNetworkScan} at its
     * default or place a {@link onboardingV2Block.networkScan} ahead of this one.
     *
     * Most EEBUS devices only announce themselves once pairing is enabled in
     * their own menu or portal, and many ask for a confirmation there while the
     * handshake runs, so put that instruction in a text/hint block on the
     * preceding step — the app cannot do it for the installer.
     *
     * Outcome `value`s must be {@link EnyoOnboardingV2EebusPairOutcome} members;
     * route `not-found` to troubleshooting and `failure` to a step describing the
     * confirmation on the device. A retry must lead into a *second* picker step:
     * a back-edge onto the same step reads as a loop and ends the run.
     *
     * Register an {@link EnyoOnboardingV2EebusDeviceSelectHandler}
     * ({@link EnergyAppOnboardingV2.registerEebusDeviceSelectHandler}) to turn the
     * paired peer into appliances.
     *
     * @param id - Stable block id, unique within the guide.
     * @param options - Screen wording, optional `deviceTypes` and `vendors`
     *   filters, skip behaviour, and the `paired` / `not-found` / `failure`
     *   routing handles.
     * @returns The EEBUS device-select block.
     *
     * @example
     * ```ts
     * onboardingV2Block.eebusDeviceSelect('pair', {
     *     headline: t('Wärmepumpe auswählen', 'Select the heat pump'),
     *     deviceTypes: [EnyoEebusDeviceTypeEnum.HeatPumpAppliance],
     *     vendors: ['Vaillant'],
     *     outcomes: [
     *         {id: 'ok',    value: EnyoOnboardingV2EebusPairOutcome.Paired,   label: t('Gekoppelt', 'Paired')},
     *         {id: 'none',  value: EnyoOnboardingV2EebusPairOutcome.NotFound, label: t('Nichts gefunden', 'Nothing found')},
     *         {id: 'error', value: EnyoOnboardingV2EebusPairOutcome.Failure,  label: t('Kopplung fehlgeschlagen', 'Pairing failed')},
     *     ],
     * });
     * ```
     */
    eebusDeviceSelect: (
        id: string,
        options: Omit<EnyoOnboardingV2EebusDeviceSelectBlock, 'id' | 'type'>,
    ): EnyoOnboardingV2Block => ({
        id,
        type: EnyoOnboardingV2BlockType.EebusDeviceSelect,
        ...options,
    }),
    /**
     * A Zigbee pairing screen: the host opens its Zigbee network when the step
     * is entered, lists matching devices live as they join, and closes the
     * network when the step is left.
     *
     * No network scan is needed — Zigbee devices are not on the LAN — so the
     * guide may set {@link EnyoOnboardingV2Guide.requiresNetworkScan} to
     * `false`. Tell the installer how to put the device into pairing mode
     * (usually a factory reset) on the preceding step.
     *
     * Filter it with `manufacturerNames` / `modelIds` so a neighbour's device
     * that happens to join is not offered. Raise `maxDevices` to pair several
     * devices on one screen.
     *
     * Outcome `value`s must be {@link EnyoOnboardingV2ZigbeePairOutcome} members;
     * route `not-found` to a step explaining the reset and `failure` to
     * troubleshooting. The app needs the `ZigbeePairing` permission.
     *
     * Register an {@link EnyoOnboardingV2ZigbeePairingHandler}
     * ({@link EnergyAppOnboardingV2.registerZigbeePairingHandler}) to turn the
     * paired devices into appliances.
     *
     * @param id - Stable block id, unique within the guide.
     * @param options - Screen wording, pairing window, filters, skip behaviour,
     *   and the `paired` / `not-found` / `failure` routing handles.
     * @returns The Zigbee pairing block.
     *
     * @example
     * ```ts
     * onboardingV2Block.zigbeePairing('pair', {
     *     headline: t('Zwischenstecker koppeln', 'Pair the smart plug'),
     *     durationSeconds: 120,
     *     manufacturerNames: ['ACME'],
     *     outcomes: [
     *         {id: 'ok',    value: EnyoOnboardingV2ZigbeePairOutcome.Paired,   label: t('Gekoppelt', 'Paired')},
     *         {id: 'none',  value: EnyoOnboardingV2ZigbeePairOutcome.NotFound, label: t('Nichts gefunden', 'Nothing found')},
     *         {id: 'error', value: EnyoOnboardingV2ZigbeePairOutcome.Failure,  label: t('Kopplung fehlgeschlagen', 'Pairing failed')},
     *     ],
     * });
     * ```
     */
    zigbeePairing: (
        id: string,
        options: Omit<EnyoOnboardingV2ZigbeePairingBlock, 'id' | 'type'>,
    ): EnyoOnboardingV2Block => ({
        id,
        type: EnyoOnboardingV2BlockType.ZigbeePairing,
        ...options,
    }),
    /**
     * An appliance picker: the appliances that already exist on the site
     * (usually created by other energy apps), so the installer can say which
     * one this app works with — e.g. the heat pump or wallbox a dry-contact
     * relay is wired to.
     *
     * No network scan is needed; the list comes from the site's appliances.
     * Filter it with `applianceTypes`; the app's own appliances are left out
     * unless `includeOwnAppliances` is set.
     *
     * Outcome `value`s must be {@link EnyoOnboardingV2ApplianceSelectOutcome}
     * members; route `not-found` to a step that creates the appliance itself
     * or explains which app has to be installed first.
     *
     * Register an {@link EnyoOnboardingV2ApplianceSelectHandler}
     * ({@link EnergyAppOnboardingV2.registerApplianceSelectHandler}) to link
     * the app to the picked appliance.
     *
     * @param id - Stable block id, unique within the guide.
     * @param options - Screen wording, filters, skip behaviour, and the
     *   `selected` / `not-found` routing handles.
     * @returns The appliance-select block.
     *
     * @example
     * ```ts
     * onboardingV2Block.applianceSelect('heatpump', {
     *     headline: t('Wärmepumpe auswählen', 'Select the heat pump'),
     *     applianceTypes: [EnyoApplianceTypeEnum.Heatpump],
     *     outcomes: [
     *         {id: 'ok',   value: EnyoOnboardingV2ApplianceSelectOutcome.Selected, label: t('Ausgewählt', 'Selected')},
     *         {id: 'none', value: EnyoOnboardingV2ApplianceSelectOutcome.NotFound, label: t('Nicht dabei', 'Not listed')},
     *     ],
     * });
     * ```
     */
    applianceSelect: (
        id: string,
        options: Omit<EnyoOnboardingV2ApplianceSelectBlock, 'id' | 'type'>,
    ): EnyoOnboardingV2Block => ({
        id,
        type: EnyoOnboardingV2BlockType.ApplianceSelect,
        ...options,
    }),
    /**
     * An auth block: the installer signs into the energy app's own account
     * system (OAuth / vendor portal).
     *
     * Exactly one routing handle, and it means "the login succeeded". The server
     * decides when it fires, so the installer cannot skip it; there is no failure
     * branch to author — a failed attempt simply keeps them on the step. Route
     * the handle with {@link onOutcomeV2}, passing `outcome.id`.
     *
     * @param id - Stable block id, unique within the guide.
     * @param label - Translated sign-in button text (de/en).
     * @param outcome - The single success handle (`{id, label}`).
     * @param opts - Optional translated `help` naming the account that is needed,
     *   and `redirectUrlFilter` to constrain the enyo callback URL the host
     *   generates — `webOnly` when the provider rejects a custom-scheme redirect
     *   such as `enyoapp://`, `pattern` when its OAuth app was registered with a
     *   redirect URI that carries the request id as a path segment rather than a
     *   query parameter. `requiresWebAuthentication` is the deprecated spelling
     *   of `redirectUrlFilter.webOnly`.
     */
    auth: (
        id: string,
        label: EnyoOnboardingTranslatedContent[],
        outcome: EnyoOnboardingV2AuthOutcome,
        opts?: {
            help?: EnyoOnboardingTranslatedContent[];
            /** @deprecated Use `redirectUrlFilter.webOnly`. */
            requiresWebAuthentication?: boolean;
            redirectUrlFilter?: EnyoOauthRedirectUrlFilter;
        },
    ): EnyoOnboardingV2Block => ({
        id,
        type: EnyoOnboardingV2BlockType.Auth,
        label,
        outcome,
        help: opts?.help,
        requiresWebAuthentication: opts?.requiresWebAuthentication,
        redirectUrlFilter: opts?.redirectUrlFilter,
    }),
    /**
     * A subscription offer block: the package's own offer — offer screen, plan
     * cards, free tier — shown in the step, with a branch for "bought" and,
     * on an optional offer, one for "went on without".
     *
     * Route each outcome with {@link onOutcomeV2}. The server decides
     * `subscribed`; `declined` exists only when the offer is optional.
     *
     * @param id - Stable block id, unique within the guide.
     * @param outcomes - `subscribed`, plus `declined` unless `mode` is `required`.
     * @param opts - `planKeys` to offer (default: every plan of the package) and
     *   `mode` (default: the package's `subscriptionMode`).
     */
    subscriptionOffer: (
        id: string,
        outcomes: EnyoOnboardingV2ActionOutcome[],
        opts?: {planKeys?: string[]; mode?: EnyoSubscriptionMode},
    ): EnyoOnboardingV2Block => ({
        id,
        type: EnyoOnboardingV2BlockType.SubscriptionOffer,
        outcomes,
        planKeys: opts?.planKeys,
        mode: opts?.mode,
    }),
    /**
     * A link block: a fixed URL the installer opens or copies.
     *
     * Passive content — it produces no routing handle, so a step whose only
     * non-content block is a link still routes through `continue`.
     *
     * @param id - Stable block id, unique within the guide.
     * @param url - Absolute `http(s)` URL. Other schemes are rejected by the validator.
     * @param label - Translated link text (de/en).
     * @param opts - Optional translated `description` and `copyable` (defaults to `true`).
     */
    link: (
        id: string,
        url: string,
        label: EnyoOnboardingTranslatedContent[],
        opts?: {description?: EnyoOnboardingTranslatedContent[]; copyable?: boolean},
    ): EnyoOnboardingV2Block => ({
        id,
        type: EnyoOnboardingV2BlockType.Link,
        url,
        label,
        description: opts?.description,
        copyable: opts?.copyable ?? true,
    }),
    /**
     * An input block: the installer types a value and the host checks it,
     * producing the branch.
     *
     * For {@link EnyoOnboardingV2InputValueType.IpAddress} the host runs this
     * app's registered device-test handler against the typed address; see
     * {@link EnyoOnboardingV2InputBlock} for how a verdict picks an outcome.
     * Route the outcomes with {@link onOutcomeV2} — there is no separate helper.
     *
     * @param id - Stable block id, unique within the guide.
     * @param valueType - What is asked for (`Text` | `IpAddress` | `Number`).
     * @param label - Translated field label (de/en).
     * @param submitLabel - Translated submit button text (de/en).
     * @param outcomes - The possible verdicts; each is a routing handle.
     * @param opts - Optional translated `placeholder` and `help`.
     */
    input: (
        id: string,
        valueType: EnyoOnboardingV2InputValueType,
        label: EnyoOnboardingTranslatedContent[],
        submitLabel: EnyoOnboardingTranslatedContent[],
        outcomes: EnyoOnboardingV2InputOutcome[],
        opts?: {
            placeholder?: EnyoOnboardingTranslatedContent[];
            help?: EnyoOnboardingTranslatedContent[];
        },
    ): EnyoOnboardingV2Block => ({
        id,
        type: EnyoOnboardingV2BlockType.Input,
        valueType,
        label,
        submitLabel,
        outcomes,
        placeholder: opts?.placeholder,
        help: opts?.help,
    }),
    /**
     * An additional-setup block: collect zero or more values, hand them to this
     * energy app, and branch on the verdict the app returns.
     *
     * The only interactive block the app itself judges — use it for a vendor API
     * key, a service token, an installer code. Keep
     * {@link onboardingV2Block.auth} for the app's own OAuth session, whose
     * server gating this cannot replace.
     *
     * `outcomes` must contain at least two entries, one of them valued `failed`
     * ({@link ENYO_ONBOARDING_V2_SETUP_FAILED_OUTCOME}) — every breakdown lands
     * there, including an outcome the handler returns that no branch declares.
     * Route each outcome with {@link onOutcomeV2} and the optional skip with
     * {@link onSkipV2}.
     *
     * `Password` and `Token` fields are treated as secrets: masked, never logged,
     * never prefilled, and not persisted in run state.
     *
     * A `MultiSelect` field shows a list to tick. Set `optionsFromApp` on it (or
     * on a `Select`) when the choices exist only at runtime, and supply them with
     * `EnergyAppOnboardingV2.registerSetupOptionsHandler()`.
     *
     * For a setup that takes minutes, declare its `progressPhases` and a
     * `maxDurationMs`, and report from the handler with
     * `EnergyAppOnboardingV2.reportSetupProgress()`. For a setup the customer
     * must allow first, list the package consents to ask for in `consentKeys`.
     *
     * @param id - Stable block id, unique within the guide.
     * @param setupKey - App-facing key the handler switches on; may repeat across guides.
     * @param opts - `cta` and `description` (both translated, both required),
     *   optional `fields`, the `outcomes`, an optional `skip` handle, and the
     *   optional `consentKeys`, `progressPhases` and `maxDurationMs`.
     *
     * @example
     * ```typescript
     * onboardingV2Block.additionalSetup('cloud', 'vendor-cloud-token', {
     *     cta: t('Cloud verbinden', 'Connect the cloud'),
     *     description: t('Optional: bessere Prognosen.', 'Optional: better forecasts.'),
     *     fields: [{
     *         name: 'api-token',
     *         type: EnyoOnboardingV2SetupFieldType.Token,
     *         label: t('API-Token', 'API token'),
     *     }],
     *     outcomes: [
     *         {id: 'ok',     value: 'connected', label: t('Verbunden', 'Connected')},
     *         {id: 'failed', value: 'failed',    label: t('Fehlgeschlagen', 'Failed')},
     *     ],
     *     skip: {id: 'later', label: t('Später', 'Later')},
     * })
     * ```
     */
    additionalSetup: (
        id: string,
        setupKey: string,
        opts: {
            cta: EnyoOnboardingTranslatedContent[];
            description: EnyoOnboardingTranslatedContent[];
            fields?: EnyoOnboardingV2SetupField[];
            outcomes: EnyoOnboardingV2SetupOutcome[];
            skip?: EnyoOnboardingV2SetupSkipHandle;
            consentKeys?: string[];
            progressPhases?: EnyoOnboardingV2ProgressPhase[];
            maxDurationMs?: number;
        },
    ): EnyoOnboardingV2Block => ({
        id,
        type: EnyoOnboardingV2BlockType.AdditionalSetup,
        setupKey,
        cta: opts.cta,
        description: opts.description,
        fields: opts.fields,
        outcomes: opts.outcomes,
        skip: opts.skip,
        consentKeys: opts.consentKeys,
        progressPhases: opts.progressPhases,
        maxDurationMs: opts.maxDurationMs,
    }),
    /**
     * A consent block: asks for package consents by key and branches on
     * whether every required one was given.
     *
     * The consents — checkbox line, legal text, required or voluntary, who may
     * give them — are declared in the package definition's `consents`. Route
     * the outcomes with {@link onOutcomeV2}: `given` always, `declined`
     * optionally.
     *
     * @param id - Stable block id, unique within the guide.
     * @param consentKeys - The consent keys to ask for, in display order.
     * @param opts - The translated `cta` and the `outcomes`.
     *
     * @example
     * ```typescript
     * onboardingV2Block.consent('terms', ['terms-of-use', 'share-usage-data'], {
     *     cta: t('Zustimmen und weiter', 'Agree and continue'),
     *     outcomes: [
     *         {id: 'given', value: EnyoOnboardingV2ConsentOutcome.Given, label: t('Zugestimmt', 'Agreed')},
     *     ],
     * })
     * ```
     */
    consent: (
        id: string,
        consentKeys: string[],
        opts: {
            cta: EnyoOnboardingTranslatedContent[];
            outcomes: EnyoOnboardingV2ActionOutcome[];
        },
    ): EnyoOnboardingV2Block => ({
        id,
        type: EnyoOnboardingV2BlockType.Consent,
        consentKeys,
        cta: opts.cta,
        outcomes: opts.outcomes,
    }),
};

// ---------------------------------------------------------------------------
// Target factories
// ---------------------------------------------------------------------------

/** Typed factories for each transition {@link EnyoOnboardingV2Target}. */
export const onboardingV2Target = {
    /**
     * Go to another step in this guide.
     * @param stepId - The target step's id.
     */
    step: (stepId: string): EnyoOnboardingV2Target => ({type: EnyoOnboardingV2TargetType.Step, stepId}),
    /** Exit: onboarding succeeded (hand back to the app). */
    success: (): EnyoOnboardingV2Target => ({type: EnyoOnboardingV2TargetType.Success}),
    /**
     * Exit: escalate to enyo support.
     * @param reason - Optional short internal key describing what failed, e.g.
     * `firmware-too-old`. Never shown to the installer; it travels with the
     * hand-off so support knows why it arrived.
     */
    support: (reason?: string): EnyoOnboardingV2Target => ({
        type: EnyoOnboardingV2TargetType.Support,
        reason,
    }),
    /**
     * Exit: pause the run (resumable) with a reason.
     *
     * For {@link EnyoOnboardingV2PauseReason.EnyoTodo} prefer
     * {@link onboardingV2Target.enyoTakeover} — that reason is a terminal
     * hand-off, not a park, and `resumeStepName` does not apply to it.
     *
     * @param reason - Why the run is parked.
     * @param resumeStepName - Optional step `name` to resume at.
     */
    pause: (
        reason: EnyoOnboardingV2PauseReason,
        resumeStepName?: string,
    ): EnyoOnboardingV2Target => ({type: EnyoOnboardingV2TargetType.Pause, reason, resumeStepName}),
    /**
     * Exit: **enyo übernimmt** — the installer is done and enyo finishes the
     * setup. A terminal exit alongside `success` and `support`: the app shows the
     * takeover screen rather than returning to the cockpit.
     *
     * Emits the unchanged wire shape (`pause` with reason `enyo-todo`), and
     * counts as a completing exit for {@link validateOnboardingGuideV2} — a guide
     * that only ends here needs no `success` branch.
     */
    enyoTakeover: (): EnyoOnboardingV2Target => ({
        type: EnyoOnboardingV2TargetType.Pause,
        reason: EnyoOnboardingV2PauseReason.EnyoTodo,
    }),
    /**
     * Jump into another start variant's flow for the same vendor/model.
     * @param variant - The start variant to hand off to.
     */
    variant: (variant: EnyoOnboardingV2StartVariant): EnyoOnboardingV2Target => ({
        type: EnyoOnboardingV2TargetType.StartVariant,
        variant,
    }),
};

// ---------------------------------------------------------------------------
// Transition factories (deterministic ids from the source handle)
// ---------------------------------------------------------------------------

/**
 * Route the step's plain "continue" button (steps with no interactive block).
 * @param to - Where the continue button leads.
 * @param note - Optional author note.
 */
export function onContinueV2(
    to: EnyoOnboardingV2Target,
    note?: string,
): EnyoOnboardingV2Transition {
    return {id: 'continue', source: {kind: EnyoOnboardingV2TransitionSourceKind.Continue}, target: to, note};
}

/**
 * Route a `Choice` option.
 * @param blockId - The choice block's id.
 * @param optionId - The chosen option's id.
 * @param to - Where picking this option leads.
 * @param note - Optional author note.
 */
export function onOptionV2(
    blockId: string,
    optionId: string,
    to: EnyoOnboardingV2Target,
    note?: string,
): EnyoOnboardingV2Transition {
    return {
        id: `choice:${blockId}:${optionId}`,
        source: {kind: EnyoOnboardingV2TransitionSourceKind.Choice, blockId, optionId},
        target: to,
        note,
    };
}

/**
 * Route the skip handle of an `AdditionalSetup` block.
 *
 * Only an optional setup has one. It leaves the block without a verdict, so
 * nothing is collected and the handler is never called — which is what keeps a
 * failing bonus feature from blocking an otherwise finished onboarding.
 *
 * @param blockId - The additional-setup block's id.
 * @param skipId - The skip handle's id.
 * @param to - Where skipping leads.
 * @param note - Optional author note.
 */
export function onSkipV2(
    blockId: string,
    skipId: string,
    to: EnyoOnboardingV2Target,
    note?: string,
): EnyoOnboardingV2Transition {
    return {
        id: `skip:${blockId}:${skipId}`,
        source: {kind: EnyoOnboardingV2TransitionSourceKind.Skip, blockId, skipId},
        target: to,
        note,
    };
}

/**
 * Route an `Action` outcome.
 * @param blockId - The action block's id.
 * @param outcomeId - The fired outcome's id.
 * @param to - Where this outcome leads.
 * @param note - Optional author note.
 */
export function onOutcomeV2(
    blockId: string,
    outcomeId: string,
    to: EnyoOnboardingV2Target,
    note?: string,
): EnyoOnboardingV2Transition {
    return {
        id: `outcome:${blockId}:${outcomeId}`,
        source: {kind: EnyoOnboardingV2TransitionSourceKind.Outcome, blockId, outcomeId},
        target: to,
        note,
    };
}
