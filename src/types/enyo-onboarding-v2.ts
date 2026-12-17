/**
 * Onboarding guide **v2** — the structured, multilingual **graph** authoring model
 * for enyo energy-app setup guides.
 *
 * This supersedes the linear v1 model (`EnyoOnboardingGuide` in
 * {@link ./enyo-onboarding.ts}). Where v1 is an ordered list of steps with
 * name-string routing, v2 is a **directed graph**: an energy app defines a guide
 * as a set of named steps connected by explicit {@link EnyoOnboardingV2Transition}s.
 * The installer walks it, branching on choices and device checks, and leaves through
 * one of its exits (success / enyo takeover / paused / support) — or jumps into
 * another start variant's flow.
 *
 * Every author-facing string is an {@link EnyoOnboardingTranslatedContent} array
 * (de/en), reusing the v1 translation primitive so the two models stay consistent.
 *
 * Pure type declarations (no runtime logic). Use `defineOnboardingGuideV2()` and the
 * block/target/transition helpers (see
 * `../implementations/onboarding-v2/define-onboarding-guide-v2.ts`) for ergonomic,
 * type-checked authoring, and `validateOnboardingGuideV2()`
 * (`../implementations/onboarding-v2/onboarding-v2-validators.ts`) to fail fast
 * before publishing.
 */

import type {EnyoOnboardingTranslatedContent} from './enyo-onboarding.js';
import type {EnyoEebusDeviceTypeEnum} from './enyo-eebus.js';
import type {EnyoNetworkDeviceDetectedAtEnum} from './enyo-network-device.js';
import type {EnyoOauthRedirectUrlFilter} from './enyo-authentication.js';
import type {EnyoSubscriptionMode} from './enyo-subscription.js';
import type {EnyoOnboardingV2ProgressPhase} from './enyo-onboarding-v2-progress.js';
import type {EnyoApplianceTypeEnum} from './enyo-appliance.js';
import type {EnergyAppPackageConnectionTypeEnum} from '../energy-app-package-definition.js';

// ---------------------------------------------------------------------------
// Enumerable string enums
// ---------------------------------------------------------------------------

/**
 * The situation a flow starts from. A vendor/model can have up to one guide per
 * variant; a branch can jump into another variant's flow
 * (see {@link EnyoOnboardingV2Target}).
 */
export enum EnyoOnboardingV2StartVariant {
    /** No network device was found — the installer must locate/connect it. */
    DeviceNotFound = 'device-not-found',
    /** The device is on the network but still needs configuration. */
    DeviceFoundConfig = 'device-found-config',
    /** Manual setup is required by the user (e.g. enter OCPP URL). */
    ManualSetup = 'manual-setup',
    /**
     * Maintenance on an appliance that already exists — the only variant that
     * does not start from an installation.
     *
     * The other three all describe a device on its way *into* the system: not
     * found yet, found but unconfigured, or set up by hand. This one starts from
     * the opposite situation — the appliance is installed, known and running,
     * and the installer is coming back to it to service, reconfigure or
     * reconnect it.
     *
     * Because the appliance is the subject of the run rather than its result, a
     * maintenance guide MUST name it: see
     * {@link EnyoOnboardingV2Guide.applianceId}, which
     * {@link validateOnboardingGuideV2} requires on this variant and on no
     * other. That binding is what fills the `applianceId` the host passes to
     * {@link EnyoOnboardingV2DynamicRequest} and
     * {@link EnyoOnboardingV2AdditionalSetupRequest} — on an installation
     * variant those are populated only once an appliance happens to exist,
     * whereas here they are known from the first step.
     */
    Maintenance = 'maintenance',
    /**
     * An appliance that used to work has stopped talking to us, and the
     * installer (or the customer) is reconnecting it.
     *
     * The second variant that starts from an existing appliance, and the
     * distinction from {@link Maintenance} is the situation, not the mechanics:
     * maintenance is planned work on an appliance we can still reach, while this
     * one starts from a broken connection — the device changed its IP after a
     * router swap, dropped off the WiFi, lost its cloud token, or had EEBUS
     * pairing cleared by a firmware update. The guide's job is to find it again
     * and re-bind it to the appliance that already exists, not to create a
     * second one.
     *
     * Given its own variant rather than folded into maintenance because the host
     * offers it in a different situation and an app usually wants a different
     * flow: a reconnect guide starts with a scan and a picker, whereas a
     * maintenance guide starts by talking to an appliance it can already reach.
     *
     * Shares maintenance's rules, since both are bound to something that already
     * exists: {@link EnyoOnboardingV2Guide.applianceId} is REQUIRED and names the
     * appliance being reconnected, and {@link EnyoOnboardingV2Guide.notifyUser}
     * is meaningful — an appliance offline long enough to need this is usually
     * one the customer has already noticed.
     *
     * A device-select or EEBUS picker in such a guide should re-bind rather than
     * duplicate: the registered handler is passed the run's existing
     * {@link EnyoOnboardingV2DeviceSelectRequest.applianceId} and should answer
     * with that same id once it has re-pointed the appliance at the device the
     * installer picked.
     */
    OfflineReconnect = 'offline-reconnect',
}

/**
 * Why an onboarding run left the flow through a {@link EnyoOnboardingV2TargetType.Pause}
 * target. The reason is not a footnote — it decides what the installer sees next
 * and how (or whether) the run is picked back up.
 */
export enum EnyoOnboardingV2PauseReason {
    /**
     * **enyo übernimmt** — a full hand-off, not a park.
     *
     * Despite living under `pause` on the wire (unchanged for compatibility),
     * this is a **terminal exit alongside `success` and `support`**: the
     * installer is done, enyo finishes the setup, and the app renders the
     * takeover screen instead of returning to the cockpit. Nothing is scheduled
     * for the installer to resume, so `resumeStepName` is meaningless here.
     *
     * A guide whose only end is this hand-off is complete and correct;
     * {@link validateOnboardingGuideV2} treats it as a completing exit and does
     * **not** warn about a missing `success` path. Never invent a fake success
     * branch to silence a warning — there is none to silence.
     */
    EnyoTodo = 'enyo-todo',
    /** The installer was contacted and follow-up is pending. */
    InstallerContacted = 'installer-contacted',
    /** Generic pause. */
    General = 'general',
}

/** Visual emphasis of a hint block. */
export enum EnyoOnboardingV2HintVariant {
    Important = 'important',
    Info = 'info',
    Warning = 'warning',
}

/**
 * A pre-defined dynamic value the host resolves at runtime against the device.
 * (Custom/free-form dynamic content is intentionally not supported.)
 */
export enum EnyoOnboardingV2DynamicKind {
    /** The device's OCPP / CSMS URL (copyable). */
    OcppUrl = 'ocpp-url',
    /** The device's local IP address / link to its UI. */
    DeviceIp = 'device-ip',
}

/** A host-app capability an `action` block triggers and branches on. */
export enum EnyoOnboardingV2ActionKind {
    /** Scan the local network for the device; outcomes: found / not-found. */
    NetworkScan = 'network-scan',
    /** Test the connection; outcomes: success / failure. */
    ConnectionCheck = 'connection-check',
    /**
     * Hand detected devices to the energy app for testing, and branch on whether
     * appliances were found or created.
     *
     * Unlike the other kinds this is not something the host can answer alone: it
     * calls the app's registered
     * {@link EnyoDeviceTestHandler} (see {@link EnergyAppDeviceTest}) and waits.
     * The outcomes of such a block MUST use {@link EnyoDeviceTestOutcomeEnum}
     * values, and {@link EnyoOnboardingV2ActionBlock.deviceSelection} decides
     * which devices are passed along.
     */
    DeviceTest = 'device-test',
    /**
     * Wait for an OCPP charger to dial into enyo's CSMS.
     *
     * Searches nothing: an OCPP wallbox is never on the LAN to be found, so
     * {@link NetworkScan} is not a substitute. The installer enters the dynamic
     * OCPP URL (see {@link EnyoOnboardingV2DynamicKind.OcppUrl}) in the
     * charger's own configuration; this block then waits for the resulting
     * inbound connection and branches on whether it arrived.
     *
     * Outcome `value`s MUST be {@link EnyoOnboardingV2OcppConnectOutcome}
     * members, and both of them must be wired — a charger that never calls home
     * is the common case, not an edge case.
     */
    OcppConnect = 'ocpp-connect',
}

/**
 * The possible results of an {@link EnyoOnboardingV2DeviceSelectBlock}.
 * Deliberately binary: either the run came away bound to a device or it did not.
 */
export enum EnyoOnboardingV2DeviceSelectOutcome {
    /** The installer picked a device; the run is now bound to it. */
    Selected = 'selected',
    /**
     * The run came away with no device — either discovery offered none, or the
     * installer looked at the list and none of them was theirs.
     *
     * One branch for both because the advice is the same: the device is off, on
     * another subnet, or not speaking to the network yet. Route it to
     * troubleshooting, not to a step that assumes a device exists.
     */
    NotFound = 'not-found',
}

/**
 * The possible results of an {@link EnyoOnboardingV2ApplianceSelectBlock}.
 * Binary like its network-device counterpart: either the installer picked an
 * existing appliance or the run came away without one.
 */
export enum EnyoOnboardingV2ApplianceSelectOutcome {
    /** The installer picked an appliance; it is recorded as the block's input value. */
    Selected = 'selected',
    /**
     * No appliance was picked — the site has none matching the filter, or the
     * installer looked at the list and theirs was not on it (for example a heat
     * pump that no energy app integrates yet).
     *
     * Route it to a step that creates the appliance itself or explains which
     * app has to be installed first — not to a step that assumes a pick.
     */
    NotFound = 'not-found',
}

/**
 * The possible results of an {@link EnyoOnboardingV2EebusDeviceSelectBlock}.
 *
 * Three, not two: the two ways pairing fails need different guidance. Nothing
 * was discovered at all is a different conversation from "you picked the right
 * device but the handshake never came up".
 */
export enum EnyoOnboardingV2EebusPairOutcome {
    /** The installer picked a peer and the SHIP connection came up. */
    Paired = 'paired',
    /**
     * Discovery turned up no EEBUS peer — the device is off, on another subnet,
     * or EEBUS is not enabled in its menu.
     */
    NotFound = 'not-found',
    /**
     * A peer was picked but the SHIP handshake did not complete — the pairing
     * was not confirmed on the device, or a PIN was rejected.
     */
    Failure = 'failure',
}

/**
 * The possible results of an {@link EnyoOnboardingV2ZigbeePairingBlock}.
 *
 * Three, like EEBUS pairing, because the two failures need different guidance:
 * nothing joined at all is a "reset the device and put it in pairing mode"
 * conversation, a device that joined but could not be interviewed is a "bring it
 * closer and try again" one.
 */
export enum EnyoOnboardingV2ZigbeePairOutcome {
    /** At least one matching device joined and was interviewed; the installer confirmed it. */
    Paired = 'paired',
    /**
     * The pairing window closed without a matching device joining — the device
     * was not reset into pairing mode, is out of range, or the installer found
     * none of the joined devices to be theirs.
     */
    NotFound = 'not-found',
    /**
     * A matching device joined but its interview failed, or the host could not
     * open the network at all (no Zigbee radio, missing `ZigbeePairing`
     * permission).
     */
    Failure = 'failure',
}

/**
 * The possible results of an {@link EnyoOnboardingV2ActionKind.OcppConnect}
 * block. Deliberately binary: either the charger reached our CSMS or it did not.
 */
export enum EnyoOnboardingV2OcppConnectOutcome {
    /** The charger opened an OCPP connection to enyo's CSMS. */
    Connected = 'connected',
    /** No connection arrived within the host's waiting window. */
    Timeout = 'timeout',
}

/**
 * What an {@link EnyoOnboardingV2InputBlock} asks the installer for. Drives the
 * keyboard the app shows, the format check it applies and the seeded texts.
 */
export enum EnyoOnboardingV2InputValueType {
    /** Free text; any non-empty value is accepted. */
    Text = 'text',
    /** An IPv4 address. This is the only type the host actually checks. */
    IpAddress = 'ip-address',
    /** A number; `,` and `.` are both accepted as the decimal separator. */
    Number = 'number',
    /**
     * A secret — a device password, a WiFi key, an API token.
     *
     * Behaves like {@link Text} for routing (no format check, positive outcome),
     * but the installer app masks the field and the host never renders the value
     * back into the step on resume. Use it for anything an installer would not
     * want standing on screen while they photograph the setup.
     *
     * Masking is a display property, not storage: the value is still recorded in
     * the run state like any other input.
     */
    Password = 'password',
}

/**
 * Which devices a {@link EnyoOnboardingV2ActionKind.DeviceTest} block hands to
 * the app.
 */
export enum EnyoOnboardingV2DeviceSelection {
    /** Everything the preceding `network-scan` in this run turned up. */
    Detected = 'detected',
    /** Only the single device the run is already bound to. */
    Current = 'current',
    /** The installer picks from the detected devices before the test runs. */
    UserSelected = 'user-selected',
}

/** Icon shown for the guide in the library (falls back to `Connector`). */
export enum EnyoOnboardingV2IconKey {
    Grid = 'grid',
    Meter = 'meter',
    Solar = 'solar',
    Connector = 'connector',
}

/** How a choice block is rendered. */
export enum EnyoOnboardingV2ChoiceLayout {
    Buttons = 'buttons',
    List = 'list',
}

// ---------------------------------------------------------------------------
// Content & interactive blocks
// ---------------------------------------------------------------------------

/** Discriminator for the {@link EnyoOnboardingV2Block} union. */
export enum EnyoOnboardingV2BlockType {
    Text = 'text',
    Headline = 'headline',
    Bullets = 'bullets',
    Image = 'image',
    Hint = 'hint',
    Dynamic = 'dynamic',
    Choice = 'choice',
    Action = 'action',
    Link = 'link',
    Input = 'input',
    Auth = 'auth',
    AdditionalSetup = 'additional-setup',
    Credentials = 'credentials',
    Select = 'select',
    DeviceSelect = 'device-select',
    EebusDeviceSelect = 'eebus-device-select',
    ZigbeePairing = 'zigbee-pairing',
    ApplianceSelect = 'appliance-select',
    SubscriptionOffer = 'subscription-offer',
    Consent = 'consent',
}

/** Fields shared by every content/interactive block. */
export interface EnyoOnboardingV2BlockBase {
    /**
     * Stable id, unique within the guide. Referenced by transitions for
     * `Choice`/`Action` blocks.
     */
    id: string;
}

/** One or more paragraphs (a blank line starts a new paragraph). */
export interface EnyoOnboardingV2TextBlock extends EnyoOnboardingV2BlockBase {
    type: EnyoOnboardingV2BlockType.Text;
    /** Translated body text (de/en). */
    text: EnyoOnboardingTranslatedContent[];
}

/** A sub-heading inside a step. */
export interface EnyoOnboardingV2HeadlineBlock extends EnyoOnboardingV2BlockBase {
    type: EnyoOnboardingV2BlockType.Headline;
    /** Translated heading text (de/en). */
    text: EnyoOnboardingTranslatedContent[];
}

/** A bulleted list; each bullet is independently translated. */
export interface EnyoOnboardingV2BulletsBlock extends EnyoOnboardingV2BlockBase {
    type: EnyoOnboardingV2BlockType.Bullets;
    /** One translated entry per bullet (non-empty). */
    items: EnyoOnboardingTranslatedContent[][];
}

/**
 * An image with an optional caption.
 *
 * The image is addressed in one of two ways, and exactly one of them must be
 * set:
 *
 * - {@link file} — the `name` of an entry in the declaring package's
 *   `files` ({@link EnergyAppPackagePublicFile}). Preferred: the image lives in
 *   the app repository next to the guide, the enyo CLI uploads it on release,
 *   and enyo resolves the name to a URL when the guide is rendered.
 * - {@link url} — a ready-made public URL, for an image hosted elsewhere (a
 *   vendor's own CDN). Nothing uploads or mirrors it, so the guide is only as
 *   available as that host.
 */
export interface EnyoOnboardingV2ImageBlock extends EnyoOnboardingV2BlockBase {
    type: EnyoOnboardingV2BlockType.Image;
    /**
     * A public asset URL (not translated). Set this for an externally hosted
     * image; leave it unset when {@link file} is used, in which case enyo fills
     * it in with the resolved upload URL.
     */
    url?: string;
    /**
     * Name of a file declared in the package's `files`
     * ({@link EnergyAppPackagePublicFile.name}), e.g. `'dip-switches'`. Resolved
     * to a public URL by enyo; a name matching no declaration is a validation
     * error, not a broken image in the field.
     */
    file?: string;
    /** Optional translated caption (de/en). */
    caption?: EnyoOnboardingTranslatedContent[];
}

/** A callout (important / info / warning). */
export interface EnyoOnboardingV2HintBlock extends EnyoOnboardingV2BlockBase {
    type: EnyoOnboardingV2BlockType.Hint;
    variant: EnyoOnboardingV2HintVariant;
    /** Translated callout text (de/en). */
    text: EnyoOnboardingTranslatedContent[];
}

/**
 * One label/value pair shown by an {@link EnyoOnboardingV2CredentialsBlock}.
 */
export interface EnyoOnboardingV2Credential {
    /** Translated label for the value, e.g. "Benutzername" / "Username" (de/en). */
    label: EnyoOnboardingTranslatedContent[];
    /**
     * The value to display, not translated — a username, a generated password,
     * an API key, a server URL the installer types into the device.
     */
    value: string;
    /**
     * Mask the value behind a reveal control. Defaults to `false`.
     *
     * Set it for anything that should not sit on screen while an installer is
     * photographing the setup or sharing a screen. Masking is a display choice
     * only: the value still travels in the guide, so it is not a substitute for
     * withholding a secret that this installer should not have.
     */
    secret?: boolean;
}

/**
 * Values the installer must read out of the guide and enter somewhere else —
 * the credentials a device needs to talk to us, or the ones we generated for it.
 *
 * The v2 equivalent of the v1 `credentials` section. Passive content: it
 * produces no routing handle, so a step whose only non-content block is a
 * credentials block still routes through its single `continue` handle.
 *
 * Values are supplied by the app, not translated, and are usually per-install —
 * guides are pulled from the app's handler at render time, so the handler can
 * mint or look up the values as it builds the guide.
 *
 * Prefer {@link EnyoOnboardingV2DynamicBlock} where a dynamic kind already
 * exists ({@link EnyoOnboardingV2DynamicKind.OcppUrl},
 * {@link EnyoOnboardingV2DynamicKind.DeviceIp}): the host resolves those itself
 * and keeps them correct. Use this block for everything else.
 */
export interface EnyoOnboardingV2CredentialsBlock extends EnyoOnboardingV2BlockBase {
    type: EnyoOnboardingV2BlockType.Credentials;
    /** Optional translated heading above the pairs (de/en). */
    title?: EnyoOnboardingTranslatedContent[];
    /** The label/value pairs to display. At least one. */
    credentials: EnyoOnboardingV2Credential[];
    /**
     * Show a copy-to-clipboard button per value. Defaults to `true` — these
     * exist to be transcribed, and retyping a generated password by hand is how
     * an onboarding fails.
     */
    copyable?: boolean;
    /** Optional translated note below the pairs (de/en). */
    description?: EnyoOnboardingTranslatedContent[];
}

/** One option of an {@link EnyoOnboardingV2SelectBlock}. */
export interface EnyoOnboardingV2SelectOption {
    /**
     * The value recorded when this option is picked. Not translated — this is
     * what the app reads back, so it must be stable across releases.
     */
    value: string;
    /** Translated option label shown in the dropdown (de/en). */
    label: EnyoOnboardingTranslatedContent[];
}

/**
 * A dropdown that **records** the installer's answer without branching on it —
 * "which model is this?", "which phase is it wired to?".
 *
 * The counterpart to {@link EnyoOnboardingV2ChoiceBlock}, and the distinction
 * matters: a choice is a routing control, so every option needs its own outgoing
 * transition. Expressing "pick one of forty inverter models, we just need to
 * know which" as a choice would mean forty transitions to the same step. This
 * block routes nothing, so the step keeps its single `continue` handle no matter
 * how many options it offers.
 *
 * The picked value is persisted per block in the run state and handed back on
 * resume/back, exactly like an {@link EnyoOnboardingV2InputBlock}'s value, and a
 * finished run says which option was chosen under this block's id.
 */
export interface EnyoOnboardingV2SelectBlock extends EnyoOnboardingV2BlockBase {
    type: EnyoOnboardingV2BlockType.Select;
    /** Translated field label, e.g. "Wechselrichter-Modell" (de/en). */
    label: EnyoOnboardingTranslatedContent[];
    /** The selectable options. At least one; unique `value`s. */
    options: EnyoOnboardingV2SelectOption[];
    /**
     * `value` of the option pre-selected when the step is first rendered. Must
     * match one of {@link options}. Omit to start with nothing selected.
     */
    defaultValue?: string;
    /** Optional translated help text — where the installer finds the answer (de/en). */
    help?: EnyoOnboardingTranslatedContent[];
    /**
     * Require an answer before the step may be left. Defaults to `false`.
     *
     * Since the block produces no routing handle, a required select gates the
     * step's `continue` handle rather than branching.
     */
    required?: boolean;
}

/** A pre-defined dynamic value resolved at runtime from the device. */
export interface EnyoOnboardingV2DynamicBlock extends EnyoOnboardingV2BlockBase {
    type: EnyoOnboardingV2BlockType.Dynamic;
    kind: EnyoOnboardingV2DynamicKind;
}

/**
 * A single answer of an {@link EnyoOnboardingV2ChoiceBlock}; each option is a
 * routing handle.
 */
export interface EnyoOnboardingV2ChoiceOption {
    /** Stable id, unique within the block; referenced by a transition. */
    id: string;
    /** The translated button/label text shown to the installer (de/en). */
    label: EnyoOnboardingTranslatedContent[];
}

/**
 * A button group / single-select. The installer picks exactly one option, which
 * routes the flow. Each option MUST have exactly one outgoing transition.
 */
export interface EnyoOnboardingV2ChoiceBlock extends EnyoOnboardingV2BlockBase {
    type: EnyoOnboardingV2BlockType.Choice;
    /** Optional translated question shown above the options (de/en). */
    prompt?: EnyoOnboardingTranslatedContent[];
    layout: EnyoOnboardingV2ChoiceLayout;
    options: EnyoOnboardingV2ChoiceOption[];
}

/**
 * A possible result of an {@link EnyoOnboardingV2ActionBlock}; each outcome is a
 * routing handle.
 */
export interface EnyoOnboardingV2ActionOutcome {
    /** Stable id, unique within the block; referenced by a transition. */
    id: string;
    /** Semantic key (e.g. `found`, `not-found`, `success`, `failure`); not translated. */
    value: string;
    /** Translated display label for the outcome (de/en). */
    label: EnyoOnboardingTranslatedContent[];
}

/**
 * A host capability the installer triggers (or the app runs), branching on the
 * result. Each outcome MUST have exactly one outgoing transition.
 */
export interface EnyoOnboardingV2ActionBlock extends EnyoOnboardingV2BlockBase {
    type: EnyoOnboardingV2BlockType.Action;
    action: EnyoOnboardingV2ActionKind;
    /** Translated trigger button text, e.g. "Netzwerk scannen" (de/en). */
    label: EnyoOnboardingTranslatedContent[];
    outcomes: EnyoOnboardingV2ActionOutcome[];
    /**
     * Which devices to hand to the app. Only meaningful for
     * {@link EnyoOnboardingV2ActionKind.DeviceTest} and ignored by the other
     * kinds. Defaults to {@link EnyoOnboardingV2DeviceSelection.Detected}.
     */
    deviceSelection?: EnyoOnboardingV2DeviceSelection;
}

/**
 * Fields shared by the picker blocks
 * ({@link EnyoOnboardingV2DeviceSelectBlock},
 * {@link EnyoOnboardingV2EebusDeviceSelectBlock},
 * {@link EnyoOnboardingV2ZigbeePairingBlock}).
 *
 * Both answer the same question — "which of these is it?" — and both own the
 * screen they sit on rather than hiding behind a trigger button, which is why
 * they carry their own {@link headline} and {@link description} instead of
 * borrowing the step's title and a neighbouring text block.
 */
export interface EnyoOnboardingV2PickerBlockBase extends EnyoOnboardingV2BlockBase {
    /**
     * Translated heading of the picker screen (de/en), e.g. "Gerät auswählen".
     *
     * Optional: a step whose {@link EnyoOnboardingV2Step.title} already says it
     * does not need to say it twice. Prefer setting it here over adding a
     * separate headline block — a picker that is skipped
     * ({@link autoSelectSingleMatch}) takes its own headline with it, whereas a
     * neighbouring block would be left explaining a list nobody sees.
     */
    headline?: EnyoOnboardingTranslatedContent[];
    /**
     * Translated explanation shown above the list (de/en) — how the installer
     * tells the right entry from the wrong one, and what to do when theirs is
     * missing.
     *
     * Same reasoning as {@link headline}: it belongs to the picker, so it
     * disappears with it when the picker is skipped.
     */
    description?: EnyoOnboardingTranslatedContent[];
    /**
     * Translated caption of the confirm control (de/en), e.g. "Übernehmen".
     *
     * Optional, and **not** a gate: the list is rendered as soon as the step is
     * entered. This only names the button that commits the highlighted entry,
     * and the host falls back to its own caption when it is absent.
     */
    label?: EnyoOnboardingTranslatedContent[];
    /**
     * Skip the screen when exactly one candidate matches. Defaults to `true`.
     *
     * With one match the host binds it, fires the positive outcome and never
     * renders the step — asking someone to confirm the only answer is a screen
     * that teaches them to tap through screens. Two rules make that safe to
     * rely on:
     *
     * - **Nothing else is skipped.** A skipped device-select still calls the
     *   registered {@link EnyoOnboardingV2DeviceSelectHandler} (an EEBUS pick
     *   still pairs and still calls
     *   {@link EnyoOnboardingV2EebusDeviceSelectHandler}), and the run is still
     *   bound to the result. Skipping is a rendering decision, not a semantic
     *   one; the handler sees
     *   {@link EnyoOnboardingV2DeviceSelectRequest.autoSelected} to tell the two
     *   apart.
     * - **No match never skips.** With nothing to pick the step renders its
     *   empty state and the installer leaves through the `not-found` branch.
     *   Auto-advancing there would flash troubleshooting past someone who never
     *   saw why.
     *
     * Set it to `false` for a device the installer must positively identify —
     * one of two identical meters on different circuits, say — where confirming
     * the only candidate is the point.
     */
    autoSelectSingleMatch?: boolean;
    /**
     * The results; each is a routing handle needing exactly one outgoing
     * transition.
     */
    outcomes: EnyoOnboardingV2ActionOutcome[];
}

/**
 * A picker screen: every network device the run has found, so the installer can
 * say which one is being onboarded.
 *
 * A {@link EnyoOnboardingV2ActionKind.NetworkScan} answers "is anything there?";
 * this answers "which of these is it?". A scan branches on found/not-found but
 * binds nothing, so a house with a dozen devices on the LAN leaves the run
 * without knowing which one the installer is standing in front of — a decision
 * only they can make, since two identical inverters differ by little more than
 * their address.
 *
 * The pick **binds the run**: it is recorded as the block's input value under
 * the block's id, and it is what later steps resolve against —
 * {@link EnyoOnboardingV2DeviceSelection.Current} on a
 * {@link EnyoOnboardingV2ActionKind.DeviceTest}, and
 * {@link EnyoOnboardingV2DynamicKind.DeviceIp} on a dynamic block.
 *
 * Binding is an address, not an appliance. To have the pick become something
 * the energy manager can read or control, register an
 * {@link EnyoOnboardingV2DeviceSelectHandler}: the host hands it the picked
 * devices, awaits the appliance ids it answers with, and binds the run to them.
 * Without a handler the block still works — the run takes `selected` and stays
 * bound to the device — it just produces no appliance.
 *
 * The list is what discovery turned up, so the guide must have scanned: either
 * it keeps {@link EnyoOnboardingV2Guide.requiresNetworkScan} at its default, or
 * it carries a {@link EnyoOnboardingV2ActionKind.NetworkScan} block ahead of
 * this one — otherwise the picker opens on an empty list.
 *
 * Outcome `value`s MUST be {@link EnyoOnboardingV2DeviceSelectOutcome} members.
 *
 * **Give it a step of its own.** It is a screen, not a widget: a second
 * decision block beside it offers a way past the pick, and
 * {@link validateOnboardingGuideV2} rejects that combination.
 */
export interface EnyoOnboardingV2DeviceSelectBlock extends EnyoOnboardingV2PickerBlockBase {
    type: EnyoOnboardingV2BlockType.DeviceSelect;
    /**
     * Offer only devices discovered through at least one of these channels;
     * everything else is left out of the list and does not count towards
     * {@link EnyoOnboardingV2PickerBlockBase.autoSelectSingleMatch}.
     *
     * Matched against {@link EnyoNetworkDevice.detectedAt}, which is a list — a
     * device seen over both mDNS and Modbus matches a filter naming either. Omit
     * the property to offer everything the run has found; an **empty array**
     * filters everything out and is a validation error rather than a picker
     * nobody can use.
     */
    detectedAt?: EnyoNetworkDeviceDetectedAtEnum[];
}

/**
 * A picker screen: the EEBUS peers discovered on the local network, so the
 * installer can pick the one to trust.
 *
 * EEBUS is the third way a device reaches us: it is neither typed in as an IP
 * address ({@link EnyoOnboardingV2InputValueType.IpAddress}) nor dialling out to
 * our CSMS ({@link EnyoOnboardingV2ActionKind.OcppConnect}). Heat pumps and
 * wallboxes announce themselves over mDNS/SHIP and are addressed by their
 * **SKI**, so pairing means *choosing one of the announced peers* — a decision
 * only the installer standing in front of the device can make, since two
 * identical heat pumps in one house differ only by manufacturer, model and the
 * last bytes of their SKI.
 *
 * The SKI the installer picked is recorded as the block's input value, so a
 * finished run says *which* peer was paired, and later steps — a
 * {@link EnyoOnboardingV2ActionKind.DeviceTest}, for instance — can read it back
 * under the block's id. Register an
 * {@link EnyoOnboardingV2EebusDeviceSelectHandler} to turn the paired peer into
 * appliances, exactly as {@link EnyoOnboardingV2DeviceSelectBlock} does for a
 * network device.
 *
 * Most EEBUS devices only announce themselves once pairing is enabled in their
 * own menu or portal, and many ask for a confirmation there while the handshake
 * runs. That instruction belongs in a text/hint block on the preceding step —
 * the app cannot do it for the installer.
 *
 * Because the list comes from discovery, the guide must have scanned: either it
 * keeps {@link EnyoOnboardingV2Guide.requiresNetworkScan} at its default, or it
 * carries a {@link EnyoOnboardingV2ActionKind.NetworkScan} block ahead of this
 * one.
 *
 * Outcome `value`s MUST be {@link EnyoOnboardingV2EebusPairOutcome} members.
 * Route `not-found` to troubleshooting and `failure` to a step describing the
 * confirmation on the device; a retry must lead into a *second* picker step,
 * since a back-edge onto the same step reads as a loop and ends the run.
 *
 * **Give it a step of its own**, for the same reason as its network-device
 * counterpart.
 */
export interface EnyoOnboardingV2EebusDeviceSelectBlock extends EnyoOnboardingV2PickerBlockBase {
    type: EnyoOnboardingV2BlockType.EebusDeviceSelect;
    /**
     * Offer only peers announcing one of these EEBUS device types; everything
     * else is left out of the list and does not count towards
     * {@link EnyoOnboardingV2PickerBlockBase.autoSelectSingleMatch}.
     *
     * This is what makes the skip useful in a real house: a heat-pump guide that
     * filters on {@link EnyoEebusDeviceTypeEnum.HeatPumpAppliance} sees one
     * candidate where the unfiltered list would show the wallbox and the
     * inverter too, and so skips a screen instead of asking a question with an
     * obvious answer.
     *
     * Matched against the SHIP device type the peer announced
     * ({@link EebusDiscoveredDevice.deviceType}). A peer that announces nothing,
     * or a type this SDK does not know, is treated as *some other type*: it
     * survives an omitted filter and is excluded by any filter present, so a
     * guide can never pair something it did not ask for. Omit the property to
     * offer every discovered peer; an **empty array** filters everything out and
     * is a validation error.
     */
    deviceTypes?: EnyoEebusDeviceTypeEnum[];
    /**
     * Offer only peers announcing one of these vendors; everything else is left
     * out of the list and does not count towards
     * {@link EnyoOnboardingV2PickerBlockBase.autoSelectSingleMatch}.
     *
     * The companion of {@link deviceTypes} for the case that filter cannot
     * separate: a house with two EEBUS heat pumps, or a guide that is written
     * for one manufacturer's device and would otherwise offer a competitor's as
     * a candidate for its own pairing flow. Both filters are **conjunctive** —
     * a peer must satisfy every filter present to be offered.
     *
     * Matched against the vendor the peer announced
     * ({@link EebusDiscoveredDevice.brand}, the SHIP `brand` TXT key),
     * **case-insensitively and ignoring surrounding whitespace**, since the
     * spelling is whatever the firmware ships. It is otherwise an exact match,
     * not a substring one: `KEBA` does not match `KEBA AG`, so list the
     * spellings a vendor is known to announce rather than hoping for one.
     *
     * A peer that announces no vendor is treated the same way an unknown device
     * type is: it survives an omitted filter and is excluded by any filter
     * present, so a guide can never pair something it did not ask for. Omit the
     * property to offer peers of every vendor; an **empty array** filters
     * everything out and is a validation error.
     */
    vendors?: string[];
}

/**
 * A pairing screen: the host opens its Zigbee network, lists devices as they
 * join, and the installer confirms which are theirs.
 *
 * Zigbee is a fourth way a device reaches us, and unlike the other pickers there
 * is nothing to discover beforehand: a Zigbee device is not on the LAN and does
 * not announce itself until the network is opened *and* the device is put into
 * pairing mode (usually a factory reset — holding a button, power-cycling a
 * bulb several times). So this block **opens the network when the step is
 * entered**, shows a countdown and a live list of matching devices as they join
 * and finish their interview, and **closes the network when the step is left**.
 * It needs no network scan; it works with
 * {@link EnyoOnboardingV2Guide.requiresNetworkScan} set to `false`.
 *
 * Putting the device into pairing mode is the installer's job, and how is
 * device-specific — say it in a text/hint/image block on the preceding step.
 *
 * Devices confirmed on this screen belong to the app running the guide.
 * Register an {@link EnyoOnboardingV2ZigbeePairingHandler} to turn them into
 * appliances, exactly as for the other pickers. The app needs the
 * `ZigbeePairing` permission; without it, or on a box without a Zigbee radio
 * (check `EnergyApp.isZigbeeSupported()` before offering the guide), the block
 * takes its `failure` branch.
 *
 * {@link EnyoOnboardingV2PickerBlockBase.autoSelectSingleMatch} means here: with
 * {@link maxDevices} reached by matching devices, the host confirms them without
 * waiting for the installer.
 *
 * Outcome `value`s MUST be {@link EnyoOnboardingV2ZigbeePairOutcome} members.
 * Route `not-found` to a step explaining how to reset the device and `failure`
 * to troubleshooting; a retry must lead into a *second* pairing step, since a
 * back-edge onto the same step reads as a loop and ends the run.
 *
 * **Give it a step of its own**, like every picker.
 */
export interface EnyoOnboardingV2ZigbeePairingBlock extends EnyoOnboardingV2PickerBlockBase {
    type: EnyoOnboardingV2BlockType.ZigbeePairing;
    /**
     * How long the network stays open, in seconds (1–254). Defaults to 180.
     * When it runs out with nothing confirmed, the block takes its `not-found`
     * branch; the installer may also leave earlier.
     */
    durationSeconds?: number;
    /**
     * How many devices may be confirmed on this screen (1–50). Defaults to 1.
     *
     * Raise it for a guide that pairs a set of sensors in one go; every
     * confirmed device is handed to the handler in one request.
     */
    maxDevices?: number;
    /**
     * Offer only devices whose Basic-cluster manufacturer name is one of these;
     * everything else that joins is not shown and not assigned to the app.
     *
     * Matched against {@link EnyoZigbeeDevice.manufacturerName}
     * **case-insensitively and ignoring surrounding whitespace**, otherwise
     * exactly — list every spelling a vendor ships. A device reporting no
     * manufacturer name survives an omitted filter and is excluded by any
     * filter present, so a guide can never pair something it did not ask for.
     * Omit the property to offer every device; an **empty array** filters
     * everything out and is a validation error.
     */
    manufacturerNames?: string[];
    /**
     * Offer only devices whose Basic-cluster model identifier is one of these.
     * Same matching rules as {@link manufacturerNames}; both filters are
     * **conjunctive** — a device must satisfy every filter present.
     */
    modelIds?: string[];
}

/**
 * A picker screen: the appliances that already exist on the site, so the
 * installer can say which one this app works with.
 *
 * The other pickers pick *hardware* the run discovered — a network device, an
 * EEBUS peer, a Zigbee device. This one picks an *appliance* the site already
 * has, usually created by another energy app. It exists for apps that steer a
 * device through something other than the device itself: a dry-contact relay
 * (e.g. a Shelly) wired to a heat pump's SG Ready inputs or a wallbox's enable
 * input. Such an app owns the relay, but it has to know which heat pump or
 * wallbox the relay acts on — and only the installer standing in front of the
 * wiring can say that. The host shows the list, so the app needs neither the
 * permission for `useAppliances().listAll()` nor a select block of its own
 * that goes stale when appliances change.
 *
 * The pick is recorded as the block's input value (the appliance id) under the
 * block's id. To act on it, register an
 * {@link EnyoOnboardingV2ApplianceSelectHandler}: the host hands it the picked
 * appliance, and the app links itself to it — by saving a heat pump with an
 * `sgReadyRelays` entry or a wallbox with a `contactRelays` entry that links
 * the app's own dry contacts — and answers with its own
 * appliance ids, which the run binds to. Without a handler the block still
 * works: the run takes `selected` and the pick stays readable as an input
 * value.
 *
 * Unlike the device pickers it needs no network scan: the list comes from the
 * site's appliances, not from discovery.
 *
 * Outcome `value`s MUST be {@link EnyoOnboardingV2ApplianceSelectOutcome}
 * members. Route `not-found` to a step that creates the appliance itself or
 * explains which app has to be installed first.
 *
 * **Give it a step of its own**, for the same reason as the other pickers.
 * Interactive only: it cannot appear in the package's static guide.
 *
 * @example
 * ```typescript
 * onboardingV2Block.applianceSelect('heatpump', {
 *     headline: t('Wärmepumpe auswählen', 'Select the heat pump'),
 *     description: t('An welche Wärmepumpe ist das Relais angeschlossen?', 'Which heat pump is the relay wired to?'),
 *     applianceTypes: [EnyoApplianceTypeEnum.Heatpump],
 *     outcomes: [
 *         {id: 'ok',   value: EnyoOnboardingV2ApplianceSelectOutcome.Selected, label: t('Ausgewählt', 'Selected')},
 *         {id: 'none', value: EnyoOnboardingV2ApplianceSelectOutcome.NotFound, label: t('Nicht dabei', 'Not listed')},
 *     ],
 * });
 * ```
 */
export interface EnyoOnboardingV2ApplianceSelectBlock extends EnyoOnboardingV2PickerBlockBase {
    type: EnyoOnboardingV2BlockType.ApplianceSelect;
    /**
     * Offer only appliances of these types (e.g. `Heatpump`, `Charger`);
     * everything else is left out of the list and does not count towards
     * {@link EnyoOnboardingV2PickerBlockBase.autoSelectSingleMatch}.
     *
     * Omit the property to offer every appliance; an **empty array** filters
     * everything out and is a validation error.
     */
    applianceTypes?: EnyoApplianceTypeEnum[];
    /**
     * Whether the app's own appliances are offered too. Defaults to `false`:
     * the usual pick is a device another app integrates, and the app's own
     * relays would only clutter the list.
     */
    includeOwnAppliances?: boolean;
}

/**
 * A fixed URL the installer opens or copies — a vendor portal, a manual, a
 * firmware download.
 *
 * Passive content: it produces no routing handle, so a step whose only
 * non-content block is a link still routes through its single `continue`
 * handle. Unlike {@link EnyoOnboardingV2DynamicBlock}, the URL is the same for
 * every installer — nothing is resolved per device.
 */
export interface EnyoOnboardingV2LinkBlock extends EnyoOnboardingV2BlockBase {
    type: EnyoOnboardingV2BlockType.Link;
    /**
     * Absolute `http(s)` URL, not translated. Any other scheme is rejected by
     * the validator and by the host: the installer app renders this as a tap
     * target.
     */
    url: string;
    /** Translated link text (de/en). Falls back to the raw URL when empty. */
    label: EnyoOnboardingTranslatedContent[];
    /** Optional translated context line below the link (de/en). */
    description?: EnyoOnboardingTranslatedContent[];
    /**
     * Show a copy-to-clipboard button. Defaults to `true` — on a phone it is the
     * more useful affordance of the two.
     */
    copyable?: boolean;
}

/**
 * A possible verdict of an {@link EnyoOnboardingV2InputBlock}'s check; each
 * outcome is a routing handle.
 */
export interface EnyoOnboardingV2InputOutcome {
    /** Stable id, unique within the block; referenced by a transition. */
    id: string;
    /**
     * Semantic key, not translated. Either an {@link EnyoDeviceTestOutcomeEnum}
     * member (routed exactly) or one of the binary keys the host collapses
     * onto — `reachable` / `unreachable`. See {@link EnyoOnboardingV2InputBlock}
     * for the full mapping.
     */
    value: string;
    /** Translated display label for the verdict (de/en). */
    label: EnyoOnboardingTranslatedContent[];
}

/**
 * The installer types a value and the **host** checks it, producing the branch —
 * unlike {@link EnyoOnboardingV2ChoiceBlock}, where the installer picks the
 * branch directly.
 *
 * For {@link EnyoOnboardingV2InputValueType.IpAddress} the host pairs the typed
 * address with this energy app (creating the network device when the scan never
 * discovered it) and runs the app's registered {@link EnyoDeviceTestHandler}
 * against it, so the verdict is the app's own — it confirms *your* device, not
 * merely a live host. `Text` and `Number` are recorded and take the positive
 * branch; there is nothing the host could check about them.
 *
 * Each outcome MUST have exactly one outgoing transition.
 *
 * **How a verdict picks an outcome**
 *
 * 1. *Exact match wins.* An outcome whose `value` is an
 *    {@link EnyoDeviceTestOutcomeEnum} member receives that verdict verbatim —
 *    so a guide can route `authentication-required` to a credentials step and
 *    `user-action-required` to a "press the pairing button" step.
 * 2. *Otherwise it collapses to a binary pair.* `appliances-created`,
 *    `appliances-already-existed` and `device-confirmed-no-appliance` go to the
 *    first outcome valued `reachable` / `success` / `found`; everything else
 *    (`unreachable`, `not-supported`, `authentication-required`,
 *    `access-not-granted`, `user-action-required`, `failed`) goes to the first
 *    outcome valued `unreachable` / `failure` / `failed` / `not-found`.
 * 3. `Text` and `Number` run no check: the value is recorded and the flow takes
 *    the positive outcome (first `reachable`/`success`/`found`, else the first
 *    outcome). Any further outcome on such a block can never fire.
 * 4. An offline hub, a package that is not installed, or no energy app linked to
 *    the vendor/model all resolve to the **negative** branch — never an error.
 *    The guide always gets an outcome to route on.
 *
 * The typed value is persisted per block in the run state and handed back on
 * resume/back, so a typo is corrected rather than retyped. Values may be secrets
 * (a device password typed into a `Text` input): the host logs outcome keys
 * only, never the value itself.
 *
 * @example
 * ```ts
 * onboardingV2Block.input(
 *     'b3',
 *     EnyoOnboardingV2InputValueType.IpAddress,
 *     t('IP-Adresse des Geräts', 'Device IP address'),
 *     t('Gerät prüfen', 'Check device'),
 *     [
 *         {id: 'ok', value: 'reachable', label: t('Gerät erreichbar', 'Device reachable')},
 *         {
 *             id: 'auth',
 *             value: EnyoDeviceTestOutcomeEnum.AuthenticationRequired,
 *             label: t('Passwort nötig', 'Password required'),
 *         },
 *         {id: 'no', value: 'unreachable', label: t('Nicht erreichbar', 'Not reachable')},
 *     ],
 *     {placeholder: t('z. B. 192.168.1.42', 'e.g. 192.168.1.42')},
 * );
 * ```
 */
export interface EnyoOnboardingV2InputBlock extends EnyoOnboardingV2BlockBase {
    type: EnyoOnboardingV2BlockType.Input;
    /** What is asked for; drives keyboard, format check and seeded texts. */
    valueType: EnyoOnboardingV2InputValueType;
    /** Translated field label, e.g. "IP-Adresse des Geräts" (de/en). */
    label: EnyoOnboardingTranslatedContent[];
    /** Optional translated placeholder, e.g. "z. B. 192.168.1.42" (de/en). */
    placeholder?: EnyoOnboardingTranslatedContent[];
    /** Optional translated help text — where the installer finds the value (de/en). */
    help?: EnyoOnboardingTranslatedContent[];
    /** Translated submit button text, e.g. "Gerät prüfen" (de/en). */
    submitLabel: EnyoOnboardingTranslatedContent[];
    /** The possible verdicts; each is a routing handle. At least 2. */
    outcomes: EnyoOnboardingV2InputOutcome[];
    /**
     * Hand the typed value to the app's registered
     * {@link EnyoOnboardingV2ValidationHandler} before the flow moves on, so a
     * wrong serial number or API token is caught on the step that asked for it.
     * Defaults to `false`.
     *
     * Not a branch: a rejected value keeps the installer on the step with the
     * app's message shown, and produces no outcome. Turning this on therefore
     * never changes a guide's graph or its transitions.
     *
     * Meaningless on {@link EnyoOnboardingV2InputValueType.IpAddress}, which
     * already gets the app's own verdict from its
     * {@link EnyoDeviceTestHandler}; the validator rejects the combination
     * rather than running two app round trips for one value.
     */
    validated?: boolean;
}

/**
 * The single routing handle of an {@link EnyoOnboardingV2AuthBlock}.
 *
 * There is exactly one, and it means "the login succeeded" — the block has no
 * failure branch by design: an installer who cannot log in stays on the step and
 * retries.
 */
export interface EnyoOnboardingV2AuthOutcome {
    /** Stable id, unique within the block; referenced by a transition. */
    id: string;
    /** Translated display label for the successful login (de/en). */
    label: EnyoOnboardingTranslatedContent[];
}

/**
 * The installer logs into the energy app's own account system — the OAuth /
 * vendor-portal sign-in an app like Solarweb or iSolarCloud needs before it can
 * see any device.
 *
 * This is not a device test with an
 * {@link EnyoDeviceTestOutcomeEnum.AuthenticationRequired} verdict: that outcome
 * *routes to* a credentials step, it cannot *be* the login. An auth block is the
 * login itself, which is what lets an OAuth app author its own onboarding.
 *
 * **The server decides whether it passed.** The block exposes one success handle
 * ({@link EnyoOnboardingV2AuthBlock.outcome}) and the host only fires it once the
 * backend confirms a valid session for this app and installation — a client
 * cannot skip past it by pretending, and there is no "continue anyway" branch to
 * author around it. Until then the installer stays on the step and may retry.
 *
 * @example
 * ```ts
 * onboardingV2Block.auth(
 *     'login',
 *     t('Bei Solarweb anmelden', 'Sign in to Solarweb'),
 *     {id: 'ok', label: t('Angemeldet', 'Signed in')},
 *     {help: t('Zugangsdaten des Anlagenbetreibers nutzen.', "Use the plant owner's credentials.")},
 * );
 * ```
 */
export interface EnyoOnboardingV2AuthBlock extends EnyoOnboardingV2BlockBase {
    type: EnyoOnboardingV2BlockType.Auth;
    /** Translated sign-in button text, e.g. "Bei Solarweb anmelden" (de/en). */
    label: EnyoOnboardingTranslatedContent[];
    /** Optional translated help text — which account is needed (de/en). */
    help?: EnyoOnboardingTranslatedContent[];
    /**
     * Force the login to run in a web browser rather than an in-app / native
     * flow. Defaults to `false` — the host picks whatever it would normally use.
     *
     * Set it when the provider will not accept a custom-scheme redirect. Many
     * OAuth providers reject anything that is not `https`, so a redirect of
     * `enyoapp://…` fails at the authorization server with a generic
     * "invalid redirect_uri" — before the installer has typed a password, and
     * with nothing on screen that points at the cause. Declaring the constraint
     * here makes the host hand out an `https` redirect URL instead.
     *
     * This is a property of the *provider*, not of a preference: turn it on
     * because the vendor's OAuth app rejects custom schemes, not because a
     * browser seems tidier. The native flow is the better experience where it
     * works — it keeps the installer inside the app.
     *
     * The requirement travels with the request the app receives, as
     * {@link EnyoOauthAuthenticationStart.requiresWebAuthentication}, so an app
     * that registers its own redirect handler can confirm which mode it got
     * rather than inferring it from the URL's scheme.
     *
     * @deprecated Use {@link redirectUrlFilter}`.webOnly`, which expresses the
     * same constraint and sits next to the URL-pattern one. Setting this flag
     * stays supported and is equivalent to `{webOnly: true}`; when both are
     * given, {@link redirectUrlFilter} wins.
     */
    requiresWebAuthentication?: boolean;
    /**
     * Constraints on the enyo callback URL the host generates for this login —
     * `https`-only (`webOnly`) and/or the URL pattern the provider's OAuth app
     * was registered with (`pattern`).
     *
     * Declare it when the provider is picky about `redirect_uri`: a mismatch
     * fails at the authorization server with a generic "invalid redirect_uri",
     * after the installer has already typed a password and with nothing on
     * screen that points at the cause. The host applies the filter before the
     * request reaches the app and reports what it applied as
     * {@link EnyoOauthAuthenticationStart.redirectUrlFilter}.
     */
    redirectUrlFilter?: EnyoOauthRedirectUrlFilter;
    /** The one success handle; routed like any other outcome. */
    outcome: EnyoOnboardingV2AuthOutcome;
}

/**
 * The possible results of an {@link EnyoOnboardingV2SubscriptionOfferBlock}.
 *
 * `subscribed` is always wired. `declined` is wired exactly when the offer is
 * optional: a required plan has no way on without it.
 */
export enum EnyoOnboardingV2SubscriptionOfferOutcome {
    /**
     * The device has a valid subscription of one of the offered plans — bought
     * on this step or already before it. Fired by the host only, never by the
     * client.
     */
    Subscribed = 'subscribed',
    /** The customer went on with the free base. Only on an optional offer. */
    Declined = 'declined',
}

/**
 * Shows the package's subscription offer inside a guide step and branches on
 * whether a plan was bought.
 *
 * The host renders the offer the package declares — `subscriptionOfferScreen`
 * (hero, comparison, hints), the plan cards with their prices from
 * `subscriptionPlans`, and the free tier from `subscriptionFreeTier` — right in
 * the step, below the step's own blocks, and runs the checkout from there. The
 * guide only says which plans to show and where each outcome leads; prices and
 * features are never written into the guide.
 *
 * **Required or optional.** {@link mode} decides whether the customer may go on
 * without a plan. Left out, the package's `subscriptionMode` decides. A package
 * that declares `required` cannot be made optional here — the host offers the
 * free base only where the release declares it — but an optional package may
 * require a plan on one particular path.
 *
 * **The server decides whether it was bought**, as it decides an
 * {@link EnyoOnboardingV2AuthBlock}: the
 * {@link EnyoOnboardingV2SubscriptionOfferOutcome.Subscribed} handle only fires
 * once enyo holds a valid subscription of one of the offered plans for this
 * device, so a client cannot pretend a purchase. A device that already has one
 * takes that handle straight away. A customer who will not buy a required plan
 * leaves the guide; the run stays open and resumes on this step.
 *
 * Offer a `per-unit` plan billed per appliance only after the step that
 * creates the appliance (a pairing step) — before, there is nothing to bill.
 *
 * @example
 * ```ts
 * onboardingV2Block.subscriptionOffer('offer-cloud', [
 *     {id: 'booked', value: EnyoOnboardingV2SubscriptionOfferOutcome.Subscribed, label: t('Gebucht', 'Booked')},
 *     {id: 'skipped', value: EnyoOnboardingV2SubscriptionOfferOutcome.Declined, label: t('Ohne Abo', 'Without plan')},
 * ], {planKeys: ['vaillant-cloud'], mode: EnyoSubscriptionModeEnum.Optional});
 * ```
 */
export interface EnyoOnboardingV2SubscriptionOfferBlock extends EnyoOnboardingV2BlockBase {
    type: EnyoOnboardingV2BlockType.SubscriptionOffer;
    /**
     * The plans to offer, by `planKey` from the package definition's
     * `subscriptionPlans`. Omit to offer all of them; an empty list is invalid.
     */
    planKeys?: string[];
    /**
     * Whether the customer may go on without a plan. Omit to follow the
     * package's `subscriptionMode`.
     */
    mode?: EnyoSubscriptionMode;
    /**
     * `subscribed` always; `declined` only when the offer is optional — the
     * validator rejects it on a `required` block and asks for it otherwise.
     */
    outcomes: EnyoOnboardingV2ActionOutcome[];
}

/**
 * The possible results of an {@link EnyoOnboardingV2ConsentBlock}.
 *
 * `given` is always wired. `declined` is optional: wire it to give a person who
 * will not agree somewhere to go (support, a pause, another variant). Without
 * it, a person who will not agree simply leaves the guide; the run stays open
 * and resumes on the consent step.
 */
export enum EnyoOnboardingV2ConsentOutcome {
    /**
     * Every required consent of the block is in force — agreed to on this step,
     * or already before it for the current version. Voluntary consents may be
     * either way. Fired by the host once enyo has recorded the answers, never by
     * the client alone.
     */
    Given = 'given',
    /** The person chose not to agree to a required consent. */
    Declined = 'declined',
}

/**
 * Asks for one or more of the package's consents and branches on whether every
 * required one was given.
 *
 * The consents themselves — the checkbox line, the legal text, whether each is
 * required or voluntary and who may give it — are declared once in the package
 * definition ({@link EnergyAppPackageDefinition.consents}); the block only
 * names them by key. The host renders one checkbox per consent in the given
 * order, each with a link that opens its full legal text in a dialog, marks the
 * voluntary ones as optional, and enables the CTA once every required one is
 * ticked. Voluntary checkboxes always start unticked. Consents already in force
 * for their current version are shown ticked.
 *
 * **Who may agree is the declaration's call.** A consent only the customer may
 * give cannot be ticked by the installer: the host shows the installer that the
 * customer has to agree, and the run waits on this step until they have —
 * typically in their own enyo app.
 *
 * **enyo records, the server decides.** Pressing the CTA records every answer
 * with the consent's version, the role of the person and the time; only then
 * does `given` fire. The app reads the answers through {@link EnergyAppConsent},
 * including the voluntary ones.
 *
 * Like an auth or subscription-offer block, a consent block owns its step: a
 * second decision beside it would be a way round it. To ask for a consent right
 * before the app does something that needs it, use
 * {@link EnyoOnboardingV2AdditionalSetupBlock.consentKeys} instead — that puts
 * the checkboxes above the setup's own CTA.
 *
 * @example
 * ```ts
 * onboardingV2Block.consent('terms', ['terms-of-use', 'share-usage-data'], {
 *     cta: t('Zustimmen und weiter', 'Agree and continue'),
 *     outcomes: [
 *         {id: 'given', value: EnyoOnboardingV2ConsentOutcome.Given, label: t('Zugestimmt', 'Agreed')},
 *         {id: 'declined', value: EnyoOnboardingV2ConsentOutcome.Declined, label: t('Abgelehnt', 'Declined')},
 *     ],
 * });
 * ```
 */
export interface EnyoOnboardingV2ConsentBlock extends EnyoOnboardingV2BlockBase {
    type: EnyoOnboardingV2BlockType.Consent;
    /**
     * The consents to ask for, by {@link EnergyAppPackageConsent.consentKey}, in
     * display order. At least one, no duplicates.
     */
    consentKeys: string[];
    /** Translated CTA caption (de/en), e.g. "Zustimmen und weiter". */
    cta: EnyoOnboardingTranslatedContent[];
    /**
     * `given` always, `declined` optionally — values from
     * {@link EnyoOnboardingV2ConsentOutcome}. Each is a routing handle.
     */
    outcomes: EnyoOnboardingV2ActionOutcome[];
}

/**
 * What an {@link EnyoOnboardingV2SetupField} collects. Drives the keyboard, the
 * masking, and — for {@link Password} and {@link Token} — whether the value is
 * treated as a secret.
 *
 * Secrecy is **derived from the type** rather than declared separately: one
 * fewer thing to get wrong, and a field holding a credential is exactly the
 * field that should be masked.
 */
export enum EnyoOnboardingV2SetupFieldType {
    /** Free text; any non-empty value is accepted. */
    Text = 'text',
    /** A number; `,` and `.` are both accepted as the decimal separator. */
    Number = 'number',
    /** One of {@link EnyoOnboardingV2SetupField.options}. */
    Select = 'select',
    /**
     * Any number of {@link EnyoOnboardingV2SetupField.options}, shown as a list
     * to tick. The picks arrive in {@link EnyoOnboardingV2SetupFieldValue.values}.
     *
     * A host older than SDK 1.96 does not know this type and shows a text field.
     */
    MultiSelect = 'multi-select',
    /** A password. Masked, and handled as a secret — see {@link EnyoOnboardingV2AdditionalSetupBlock}. */
    Password = 'password',
    /** An API token or key. Masked, paste-friendly, and handled as a secret. */
    Token = 'token',
}

/**
 * One choice of a {@link EnyoOnboardingV2SetupFieldType.Select} or
 * {@link EnyoOnboardingV2SetupFieldType.MultiSelect} field.
 */
export interface EnyoOnboardingV2SetupFieldOption {
    /** The value handed to the handler when this option is picked; not translated. */
    value: string;
    /** The translated label shown to the installer (de/en). */
    label: EnyoOnboardingTranslatedContent[];
    /**
     * Optional translated second line (de/en) that tells similar options apart,
     * e.g. a serial number. Shown in a multi-select list.
     */
    description?: EnyoOnboardingTranslatedContent[];
    /**
     * Whether the option is picked when the list appears. Defaults to `false`.
     * At most one on a `Select` field.
     */
    selected?: boolean;
}

/**
 * One value an {@link EnyoOnboardingV2AdditionalSetupBlock} collects before
 * calling the app.
 */
export interface EnyoOnboardingV2SetupField {
    /**
     * App-defined key, unique within the block and echoed back to the handler as
     * {@link EnyoOnboardingV2SetupFieldValue.name}. Kebab-case.
     */
    name: string;
    /** What this field collects. */
    type: EnyoOnboardingV2SetupFieldType;
    /** Translated field label (de/en). */
    label: EnyoOnboardingTranslatedContent[];
    /** Optional translated placeholder (de/en). */
    placeholder?: EnyoOnboardingTranslatedContent[];
    /** Optional translated help text — where the installer finds the value (de/en). */
    help?: EnyoOnboardingTranslatedContent[];
    /**
     * Whether the installer must fill this in before the CTA is enabled.
     * Defaults to `true`. On a multi-select: tick at least one.
     *
     * An optional secret is usually a sign the *block* wants a
     * {@link EnyoOnboardingV2AdditionalSetupBlock.skip} instead: half-submitted
     * credentials fail inside the handler rather than on screen, which is a
     * worse place to explain the problem.
     */
    required?: boolean;
    /**
     * The options, when they are known while the guide is built. Only on a
     * {@link EnyoOnboardingV2SetupFieldType.Select} (at least 2) or
     * {@link EnyoOnboardingV2SetupFieldType.MultiSelect} (at least 1) field.
     */
    options?: EnyoOnboardingV2SetupFieldOption[];
    /**
     * Load the options from the app when the step opens, instead of declaring
     * {@link options} — for choices that exist only at runtime, such as the
     * devices on the vendor account the installer has just signed in to.
     *
     * The host shows the step at once, with a loading state, and asks the
     * handler registered with
     * {@link EnergyAppOnboardingV2.registerSetupOptionsHandler}. Only on a
     * `Select` or `MultiSelect` field, and never together with {@link options}.
     *
     * Since SDK 1.96. An older host shows a `Select` with this flag as an empty
     * dropdown, so a required one blocks the CTA there; a `MultiSelect` becomes
     * a text field.
     */
    optionsFromApp?: boolean;
    /**
     * Optional translated line shown while the options load (de/en), e.g.
     * "Wallboxen werden geladen…". Only together with {@link optionsFromApp};
     * the host shows a general text when it is omitted.
     */
    loadingText?: EnyoOnboardingTranslatedContent[];
}

/**
 * A possible verdict of an {@link EnyoOnboardingV2AdditionalSetupBlock}; each is
 * a routing handle.
 */
export interface EnyoOnboardingV2SetupOutcome {
    /** Stable id, unique within the block; referenced by a transition. */
    id: string;
    /**
     * App-defined key the handler returns to select this branch; not translated.
     *
     * `failed` is reserved and **mandatory** on every block. It absorbs a
     * rejected handler, one that exceeded its budget, a package with no handler
     * registered, and a returned value matching no declared outcome. Guide and
     * handler are linked only by these strings — nothing checks them against
     * each other at compile time — so a typo between the two is a live
     * possibility, and `failed` is what stops it stranding the installer.
     */
    value: string;
    /** Translated display label for the verdict (de/en). */
    label: EnyoOnboardingTranslatedContent[];
}

/**
 * The handle for leaving an {@link EnyoOnboardingV2AdditionalSetupBlock} without
 * running it at all.
 *
 * Present only on a genuinely optional setup, and it is what keeps a failing
 * bonus feature from blocking an otherwise finished onboarding.
 */
export interface EnyoOnboardingV2SetupSkipHandle {
    /** Stable id, unique within the block; referenced by a transition. */
    id: string;
    /** Translated label, e.g. "Später einrichten" (de/en). */
    label: EnyoOnboardingTranslatedContent[];
}

/**
 * An app-defined setup: collect zero or more values, hand them to the energy
 * app, and branch on the verdict **the app** returns.
 *
 * The fourth interactive block, and the only one the app itself judges. The
 * others each answer a different question:
 *
 * - {@link EnyoOnboardingV2InputBlock} — one value, checked by the **host**.
 *   Note that `Text` and `Number` run no check at all and always take the
 *   positive branch, so a password typed into one is simply waved through. That
 *   gap is what this block exists to close.
 * - {@link EnyoOnboardingV2AuthBlock} — the app's own OAuth session, gated by the
 *   **server**. Keep using it for that: server gating is a security property an
 *   app cannot self-assert, and no handler here substitutes for it.
 * - {@link EnyoOnboardingV2ActionBlock} — a **closed** set of host capabilities.
 *
 * Use this for what none of those cover: a vendor API key that unlocks
 * forecasts, a service token for an optional feature, an installer code checked
 * against the app's own backend.
 *
 * **Secrets.** A {@link EnyoOnboardingV2SetupFieldType.Password} or
 * {@link EnyoOnboardingV2SetupFieldType.Token} field is deliberately **not**
 * persisted in run state — the opposite of {@link EnyoOnboardingV2InputBlock},
 * whose value is kept so back/resume does not force a retype. Leaving the step
 * clears it; returning asks again. That costs the installer a retype, which is
 * less than a credential outliving the session in run state. The host logs field
 * names and the resulting outcome key, never values, and an app should persist
 * what it receives through {@link EnergyAppSecretManager} rather than its own
 * storage. A secret field carries no default and is never prefilled: guides are
 * pulled and cached, so there is nowhere safe for one to live.
 *
 * Each outcome and the skip handle MUST have exactly one outgoing transition.
 *
 * @example
 * ```ts
 * onboardingV2Block.additionalSetup('cloud', 'vendor-cloud-token', {
 *     cta: t('Cloud verbinden', 'Connect the cloud'),
 *     description: t(
 *         'Optional: verbindet das Hersteller-Portal für genauere Prognosen.',
 *         'Optional: connects the vendor portal for better forecasts.',
 *     ),
 *     fields: [
 *         {
 *             name: 'api-token',
 *             type: EnyoOnboardingV2SetupFieldType.Token,
 *             label: t('API-Token', 'API token'),
 *             help: t('Portal → Einstellungen → API', 'Portal → Settings → API'),
 *         },
 *     ],
 *     outcomes: [
 *         {id: 'ok',     value: 'connected', label: t('Verbunden', 'Connected')},
 *         {id: 'bad',    value: 'invalid',   label: t('Token ungültig', 'Invalid token')},
 *         {id: 'failed', value: 'failed',    label: t('Fehlgeschlagen', 'Failed')},
 *     ],
 *     skip: {id: 'later', label: t('Später einrichten', 'Set up later')},
 * });
 * ```
 */
export interface EnyoOnboardingV2AdditionalSetupBlock extends EnyoOnboardingV2BlockBase {
    type: EnyoOnboardingV2BlockType.AdditionalSetup;
    /**
     * App-defined key naming *which* setup this is, passed to the handler
     * verbatim. Kebab-case.
     *
     * Deliberately distinct from {@link EnyoOnboardingV2BlockBase.id}: the id is
     * a routing handle unique to one guide, while this is the app-facing
     * identity and may repeat across guides. One handler switches on it instead
     * of carrying a branch per guide.
     */
    setupKey: string;
    /** Translated CTA caption — the button the installer presses (de/en). */
    cta: EnyoOnboardingTranslatedContent[];
    /** Translated description of what this unlocks, and why it is worth doing (de/en). */
    description: EnyoOnboardingTranslatedContent[];
    /** What to collect before calling the app. Omit for a pure "do it now" action. */
    fields?: EnyoOnboardingV2SetupField[];
    /**
     * The verdicts; each is a routing handle. At least 2, and exactly one of them
     * MUST be valued `failed`.
     */
    outcomes: EnyoOnboardingV2SetupOutcome[];
    /** Optional escape hatch. Present only on a genuinely optional setup. */
    skip?: EnyoOnboardingV2SetupSkipHandle;
    /**
     * Consents to ask for right above the CTA, by
     * {@link EnergyAppPackageConsent.consentKey} — for a setup that does
     * something the person must allow first (back up a gateway, switch on its
     * developer mode).
     *
     * The host renders them as on an {@link EnyoOnboardingV2ConsentBlock}:
     * the CTA stays disabled until every required one is ticked, by someone
     * allowed to give it. Pressing the CTA records the answers, and only then
     * calls the handler, passing the result in
     * {@link EnyoOnboardingV2AdditionalSetupRequest.consents} so the app also
     * sees the voluntary ones. Declining is leaving the step — through
     * {@link skip}, or out of the guide.
     */
    consentKeys?: string[];
    /**
     * The phases of a long-running setup, shown as a list under a progress bar
     * once the CTA is pressed — each line done, running or still to come.
     *
     * The app moves through them with
     * {@link EnergyAppOnboardingV2.reportSetupProgress}; when the handler
     * resolves, every phase is marked done and the guide routes on the outcome.
     * At least 2 phases. Omit for a setup that answers within seconds, or when
     * the phases are only known at runtime — the app can then send them with
     * its first report.
     */
    progressPhases?: EnyoOnboardingV2ProgressPhase[];
    /**
     * How long the host waits for the handler, in milliseconds, instead of
     * {@link ENYO_ONBOARDING_V2_SETUP_DEFAULT_DURATION_MS}. At most
     * {@link ENYO_ONBOARDING_V2_SETUP_MAX_DURATION_MS}.
     *
     * Raise it for a setup that genuinely takes minutes, and pair it with
     * {@link progressPhases} so the installer can see it is still moving.
     * Progress reports do not extend the budget: once it is spent, the run is
     * routed to `failed` like any other timeout.
     */
    maxDurationMs?: number;
}

/** Any block that can appear in a step's `blocks`. */
export type EnyoOnboardingV2Block =
    | EnyoOnboardingV2TextBlock
    | EnyoOnboardingV2HeadlineBlock
    | EnyoOnboardingV2BulletsBlock
    | EnyoOnboardingV2ImageBlock
    | EnyoOnboardingV2HintBlock
    | EnyoOnboardingV2DynamicBlock
    | EnyoOnboardingV2ChoiceBlock
    | EnyoOnboardingV2ActionBlock
    | EnyoOnboardingV2LinkBlock
    | EnyoOnboardingV2InputBlock
    | EnyoOnboardingV2AuthBlock
    | EnyoOnboardingV2AdditionalSetupBlock
    | EnyoOnboardingV2CredentialsBlock
    | EnyoOnboardingV2SelectBlock
    | EnyoOnboardingV2DeviceSelectBlock
    | EnyoOnboardingV2EebusDeviceSelectBlock
    | EnyoOnboardingV2ZigbeePairingBlock
    | EnyoOnboardingV2ApplianceSelectBlock
    | EnyoOnboardingV2SubscriptionOfferBlock
    | EnyoOnboardingV2ConsentBlock;

/**
 * Blocks that produce routing handles (a step's decision points).
 *
 * {@link EnyoOnboardingV2LinkBlock}, {@link EnyoOnboardingV2CredentialsBlock}
 * and {@link EnyoOnboardingV2SelectBlock} are deliberately absent: they are
 * content, and route nothing. A select records an answer without branching on
 * it — see its own docs for why that is not a choice block.
 */
export type EnyoOnboardingV2InteractiveBlock =
    | EnyoOnboardingV2ChoiceBlock
    | EnyoOnboardingV2ActionBlock
    | EnyoOnboardingV2InputBlock
    | EnyoOnboardingV2AuthBlock
    | EnyoOnboardingV2AdditionalSetupBlock
    | EnyoOnboardingV2DeviceSelectBlock
    | EnyoOnboardingV2EebusDeviceSelectBlock
    | EnyoOnboardingV2ZigbeePairingBlock
    | EnyoOnboardingV2ApplianceSelectBlock
    | EnyoOnboardingV2SubscriptionOfferBlock
    | EnyoOnboardingV2ConsentBlock;

// ---------------------------------------------------------------------------
// Routing: transitions & targets
// ---------------------------------------------------------------------------

/** Discriminator for the {@link EnyoOnboardingV2TransitionSource} union. */
export enum EnyoOnboardingV2TransitionSourceKind {
    /** The step's plain "continue" button (steps with no interactive block). */
    Continue = 'continue',
    /** A specific option of a `Choice` block was picked. */
    Choice = 'choice',
    /** A specific outcome of an `Action` or `Input` block fired. */
    Outcome = 'outcome',
    /** The installer skipped an `AdditionalSetup` block without running it. */
    Skip = 'skip',
}

/** Where a transition leaves from within a step. */
export type EnyoOnboardingV2TransitionSource =
    /** The step's plain "continue" button (steps with no interactive block). */
    | {kind: EnyoOnboardingV2TransitionSourceKind.Continue}
    /** A specific option of a `Choice` block was picked. */
    | {kind: EnyoOnboardingV2TransitionSourceKind.Choice; blockId: string; optionId: string}
    /** A specific outcome of an `Action` or `Input` block fired. */
    | {kind: EnyoOnboardingV2TransitionSourceKind.Outcome; blockId: string; outcomeId: string}
    /** An `AdditionalSetup` block was skipped, leaving without a verdict. */
    | {kind: EnyoOnboardingV2TransitionSourceKind.Skip; blockId: string; skipId: string};

/** Discriminator for the {@link EnyoOnboardingV2Target} union. */
export enum EnyoOnboardingV2TargetType {
    /** Go to another step in this guide. */
    Step = 'step',
    /** Exit: onboarding succeeded (hand back to the app). */
    Success = 'success',
    /** Exit: escalate to enyo support (optionally with a `reason`). */
    Support = 'support',
    /**
     * Exit: leave the flow with an {@link EnyoOnboardingV2PauseReason}. Usually
     * a resumable park — except {@link EnyoOnboardingV2PauseReason.EnyoTodo},
     * which is the terminal "enyo übernimmt" hand-off.
     */
    Pause = 'pause',
    /** Jump into the flow of another start variant for the same vendor/model. */
    StartVariant = 'start-variant',
}

/** Where a transition goes. */
export type EnyoOnboardingV2Target =
    /** Go to another step in this guide. */
    | {type: EnyoOnboardingV2TargetType.Step; stepId: string}
    /** Exit: onboarding succeeded (hand back to the app). */
    | {type: EnyoOnboardingV2TargetType.Success}
    /**
     * Exit: escalate to enyo support, optionally recording what failed in
     * `reason` — a short internal key, never shown to the installer.
     */
    | {type: EnyoOnboardingV2TargetType.Support; reason?: string}
    /**
     * Exit: leave the flow with a reason. Resumable at `resumeStepName`, except
     * for the terminal {@link EnyoOnboardingV2PauseReason.EnyoTodo} hand-off.
     */
    | {type: EnyoOnboardingV2TargetType.Pause; reason: EnyoOnboardingV2PauseReason; resumeStepName?: string}
    /** Jump into the flow of another start variant for the same vendor/model. */
    | {type: EnyoOnboardingV2TargetType.StartVariant; variant: EnyoOnboardingV2StartVariant};

/**
 * A directed edge from a handle within a step to an
 * {@link EnyoOnboardingV2Target}.
 */
export interface EnyoOnboardingV2Transition {
    /** Stable id, unique within the step. */
    id: string;
    source: EnyoOnboardingV2TransitionSource;
    target: EnyoOnboardingV2Target;
    /** Optional author note / free-text condition (internal, not shown to users). */
    note?: string;
}

// ---------------------------------------------------------------------------
// Steps & guide
// ---------------------------------------------------------------------------

/** A node in the guide graph. */
export interface EnyoOnboardingV2Step {
    /** Stable id, unique within the guide; referenced by step transitions. */
    id: string;
    /**
     * Unique internal name (kebab-case slug). Stable across title edits — this is
     * the pause/resume anchor, so keep it constant once shipped.
     */
    name: string;
    /** Translated human-facing heading (de/en). */
    title: EnyoOnboardingTranslatedContent[];
    /** Ordered content, 1..n blocks. */
    blocks: EnyoOnboardingV2Block[];
    /** Outgoing edges — one per interactive handle, or a single `Continue`. */
    transitions: EnyoOnboardingV2Transition[];
}

/**
 * A complete onboarding guide graph authored by an energy app.
 *
 * The vendor and model bindings ({@link EnyoOnboardingV2Guide.vendorId},
 * {@link EnyoOnboardingV2Guide.modelIds}) are **not** an app's to fill in — see
 * their own docs. An app authors the flow; enyo decides what it applies to.
 */
export interface EnyoOnboardingV2Guide {
    /**
     * Stable handle for this guide — the name the app calls it by when it wants
     * to act on it later.
     *
     * A guide is normally never addressed: guides are pulled, the app's answer
     * is the complete set, and a guide is retired by leaving it out. This exists
     * for the cases where an app has to say something *about one specific
     * guide* instead of restating the whole set — retiring it with
     * {@link EnergyAppOnboardingV2.removeOnboardingGuide}, or completing or
     * removing the run walking it
     * ({@link EnergyAppOnboardingV2.completeOnboardingRun},
     * {@link EnergyAppOnboardingV2.removeOnboardingRun}).
     *
     * **Stable once shipped, like a step's `name`.** A run in progress is
     * anchored to it, so renaming a guide between two package versions strands
     * whatever was paused inside it. Choose a kebab-case slug that describes the
     * flow rather than the hardware it currently applies to
     * (`wallbox-ocpp-setup`, not `acme-ac22`), and keep it when the bindings
     * change.
     *
     * Unique within the app's answer — two guides sharing a name cannot be told
     * apart, and {@link validateOnboardingV2GuidesResult} rejects the answer.
     *
     * Optional. Omit it and the host files the guide under a name derived from
     * what it binds to (vendor, models, start variant, and the appliance on a
     * maintenance guide) exactly as before — that keeps working, it just cannot
     * be named by an app that never chose a name.
     */
    name?: string;
    /** Translated display title (de/en). */
    title: EnyoOnboardingTranslatedContent[];
    /** Which start situation this guide covers. */
    startVariant: EnyoOnboardingV2StartVariant;
    /**
     * Whether the host runs its local network scan before entering this guide.
     *
     * Defaults to `true` — the historic behaviour, and the right one for a
     * LAN device. Set it to `false` for a guide whose device is never on the
     * LAN to be found (an OCPP wallbox, a cloud-only inverter): the run then
     * starts at {@link startStepId} directly instead of spending ~20 s on a scan
     * that must fail and framing the result as "we couldn't find your device".
     *
     * A guide that opts out cannot rely on scan results, so
     * {@link EnyoOnboardingV2DeviceSelection.Detected} has nothing to select from
     * unless the guide runs its own
     * {@link EnyoOnboardingV2ActionKind.NetworkScan} block first, and a
     * {@link EnyoOnboardingV2DeviceSelectBlock} or
     * {@link EnyoOnboardingV2EebusDeviceSelectBlock} would open on an empty
     * list.
     */
    requiresNetworkScan?: boolean;
    /**
     * The connection type this guide covers, for a package that connects in
     * more than one way (see `EnergyAppPackageDefinition.connectionTypes`).
     *
     * When several apps or connection types can connect a device, the user
     * picks one (enyo builds the choice with `findCompatibleAppOptions()`).
     * The host then offers this guide only for runs where the user chose this
     * connection type, and passes the choice on to the app as `connectionType`
     * on every request of the run. A guide for a cloud login and one for a
     * Modbus setup can so share vendor, models and start variant.
     *
     * Omit it for a guide that applies to every connection type of the package
     * — the only sensible value for a package with one type. An unknown value
     * is rejected by {@link validateOnboardingGuideV2}.
     */
    connectionType?: EnergyAppPackageConnectionTypeEnum;
    /** Optional translated summary shown in the library (de/en). */
    summary?: EnyoOnboardingTranslatedContent[];
    /** Library icon (defaults to `Connector`). */
    iconKey?: EnyoOnboardingV2IconKey;
    /** Voraussetzungen — things needed before starting; each entry translated. */
    prerequisites?: EnyoOnboardingTranslatedContent[][];
    /** Benötigtes Werkzeug — tools the installer needs; each entry translated. */
    tools?: EnyoOnboardingTranslatedContent[][];
    /** The entry node — an id present in `steps`. */
    startStepId: string;
    /** The graph nodes (a set, not an ordered list). */
    steps: EnyoOnboardingV2Step[];
    /**
     * The appliance this guide is bound to — **required on**
     * {@link EnyoOnboardingV2StartVariant.Maintenance} and
     * {@link EnyoOnboardingV2StartVariant.OfflineReconnect}, and meaningless on
     * every other variant.
     *
     * Those two variants run against an appliance that already exists, so the
     * appliance is an input to the run rather than something it produces: the
     * host binds the run to this id and passes it on as
     * {@link EnyoOnboardingV2DynamicRequest.applianceId},
     * {@link EnyoOnboardingV2AdditionalSetupRequest.applianceId} and
     * {@link EnyoOnboardingV2DeviceSelectRequest.applianceId} from the first
     * step onwards. The installation variants have nothing to bind — their
     * appliance is created by the run, if it is created at all — and a guide
     * that sets this anyway is warned about and the value ignored.
     *
     * Optional in the type because one interface serves all four variants; the
     * variant-dependent requirement is enforced by
     * {@link validateOnboardingGuideV2} instead of by the compiler.
     */
    applianceId?: string;
    /**
     * Whether the end customer is told about this run — **only meaningful on**
     * {@link EnyoOnboardingV2StartVariant.Maintenance} and
     * {@link EnyoOnboardingV2StartVariant.OfflineReconnect}, and ignored on every
     * other variant.
     *
     * Both touch an appliance the customer already lives with: the run may take
     * the wallbox offline for a few minutes, change how the inverter behaves, or
     * simply happen while nobody is watching. Set this to `true` when the
     * customer should hear about it — the host sends them a notification for the
     * run — and leave it unset when the work is invisible to them and a message
     * would only be noise.
     *
     * Defaults to `false`: a guide says nothing unless it asks to. The
     * installation variants have no customer to notify — there is no appliance
     * yet, and the installer is standing in front of the device — so a guide
     * that sets this anyway is warned about and the value ignored.
     *
     * Optional in the type because one interface serves all four variants; the
     * variant-dependent meaning is enforced by
     * {@link validateOnboardingGuideV2} instead of by the compiler.
     */
    notifyUser?: boolean;
    /**
     * Vendor binding (catalog id) — **do not set this.**
     *
     * Present on the type because the same interface describes a guide *as enyo
     * stores it*, where the binding exists. An app authoring a guide is not the
     * side that decides what it applies to: the binding is derived from the
     * package the guide is served by and from the vendor catalog, and it is
     * attached when the guide is registered. A value an app puts here is
     * overwritten by that binding, so at best it is noise and at worst it is a
     * catalog id that was renamed two releases ago, silently disagreeing with
     * the one the host actually used.
     *
     * {@link validateOnboardingGuideV2} warns when it is set. To make a guide
     * apply to a different vendor, change the registration — not the guide.
     */
    vendorId?: string;
    /**
     * Model bindings (catalog ids) — **do not set these.** Same reasoning as
     * {@link vendorId}: enyo attaches the model bindings when the guide is
     * registered, an app-supplied list is overwritten, and
     * {@link validateOnboardingGuideV2} warns about it.
     *
     * A guide is written for a flow, not for a model list. When two models
     * genuinely need different instructions, that is two guides, told apart by
     * their {@link name} — not one guide trying to name the models it covers.
     */
    modelIds?: string[];
}
