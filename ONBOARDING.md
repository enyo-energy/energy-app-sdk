# Onboarding Flow Documentation

> **Deprecation notice.** Everything described below is the **v1** onboarding
> model (`EnyoOnboardingGuide`, linear steps + sections, name-string routing). It
> is **deprecated** in favour of the **v2 graph model** — see
> [v2 (graph model)](#v2-graph-model) at the end of this document. v1 stays
> supported for backward compatibility and will be removed in a future major;
> author new guides with `defineOnboardingGuideV2()`.

This document describes how the onboarding flow works in the Energy App SDK. The onboarding system provides a guided multi-step configuration experience for users when an app or appliance requires initial setup.

## Overview

Onboarding is a guided configuration system that walks users through setup steps when:
- A package's state is `ConfigurationRequired` (package-level onboarding)
- An appliance's state is `ConfigurationRequired` (appliance-specific onboarding)

The onboarding flow allows packages to collect user input, display information, and validate configuration before transitioning to the `Running` state.

## Core Concepts

### Onboarding Guide (`EnyoOnboardingGuide`)

The top-level container for an onboarding flow. Each guide has:
- `id` - Unique identifier for the guide
- `applianceId` - Optional; if set, this is an appliance-specific guide
- `steps` - Ordered array of steps the user progresses through

### Steps (`EnyoOnboardingStep`)

Individual screens in the onboarding flow. Each step contains:
- `name` - Internal identifier for the step (used in submission handling)
- `imageUrl` - Optional URL for an image displayed at the top
- `sections` - Array of content sections
- `nextButtonLabel` - Translated text for the continue button

### Sections (`EnyoOnboardingSection`)

Content blocks within a step. Each section has:
- `type` - The section type (determines rendering)
- `heading` - Translated heading text
- `content` - Translated content body

### Section Types (`EnyoOnboardingSectionType`)

| Type | Description |
|------|-------------|
| `Heading` | Large title text |
| `Text` | Body text/paragraph |
| `PasswordInput` | Secure text input field |
| `Credentials` | Read-only credential display |

## UI Components

This section describes how each section type appears in the app.

### Heading Section

Displays large, prominent title text. Use for major section headers or step titles.

```typescript
{
  type: EnyoOnboardingSectionType.Heading,
  heading: [{ language: 'en', value: 'Welcome to Setup' }],
  content: []
}
```

### Text Section

Displays body text for instructions or descriptions. Use for explanatory content.

```typescript
{
  type: EnyoOnboardingSectionType.Text,
  heading: [{ language: 'en', value: '' }],
  content: [{ language: 'en', value: 'Please follow the steps below to configure your device.' }],
  text: [{ language: 'en', value: 'Additional details here.' }]
}
```

### PasswordInput Section

Renders a secure text input field with a label. The `fieldName` identifies the value in form submissions.

```typescript
{
  type: EnyoOnboardingSectionType.PasswordInput,
  heading: [{ language: 'en', value: '' }],
  content: [{ language: 'en', value: '' }],
  password: {
    title: [{ language: 'en', value: 'Enter your API key' }],
    fieldName: 'apiKey'
  }
}
```

### Credentials Section

Displays read-only key-value pairs, such as generated API keys or usernames.

```typescript
{
  type: EnyoOnboardingSectionType.Credentials,
  heading: [{ language: 'en', value: 'Your Credentials' }],
  content: [{ language: 'en', value: '' }],
  credentials: [
    { title: [{ language: 'en', value: 'Username' }], value: 'user@example.com' },
    { title: [{ language: 'en', value: 'API Key' }], value: 'sk-abc123...' }
  ]
}
```

### Step Layout

Each step renders in this order:
1. **Image** (optional) - Displayed at the top if `imageUrl` is provided
2. **Sections** - Rendered sequentially from the `sections` array
3. **Next Button** - Displayed at the bottom with translated label

### Navigation

- Users tap the next button to submit the current step
- After successful validation, the app moves to the next step
- Users can navigate back to previous steps

### Error States

When a step submission fails, the error message is displayed to the user:
- Errors are provided as translated content (`EnyoOnboardingTranslatedContent[]`)
- The app displays the message in the user's preferred language
- The user remains on the current step until the error is resolved

## API Reference

Access the onboarding API via the SDK:

```typescript
const onboarding = sdk.useOnboarding();
```

### saveOnboardingGuide

Saves an onboarding guide for display. Call this when your package enters `ConfigurationRequired` state.

```typescript
saveOnboardingGuide(guide: EnyoOnboardingGuide, applianceId?: string): Promise<void>
```

**Parameters:**
- `guide` - The complete onboarding guide configuration
- `applianceId` - Optional; provide for appliance-specific onboarding

### removeOnboardingGuide

Removes a previously saved onboarding guide.

```typescript
removeOnboardingGuide(applianceId?: string): Promise<void>
```

**Parameters:**
- `applianceId` - Optional; omit to remove the package-level guide

### getCurrentStep

Returns the current step being displayed, or `null` if no onboarding is active.

```typescript
getCurrentStep(applianceId?: string): EnyoOnboardingStep | null
```

### listenForStepSubmission

Registers a callback to handle step submissions. This is called when users tap the next button.

```typescript
listenForStepSubmission(listener: EnyoOnboardingStepListener): void
```

The listener receives an `EnyoOnboardingStepSubmission` with:
- `stepName` - The name of the submitted step
- `applianceId` - Optional; present for appliance-specific onboarding
- `data` - Optional; form data from the step (e.g., password input values)

The listener must return a Promise resolving to `EnyoOnboardingStepResponse`:
- `{ state: 'success' }` - Step completed successfully
- `{ state: 'error', errorMessage: [...] }` - Validation failed with translated message
- `{ state: 'success', goToAuthentication: true }` - Step completed successfully and the host
  should route the user to the pending authentication request (created earlier via
  `requestAuthentication`). Typically used on the final step. This is fire-and-forget — the guide
  still completes regardless of the authentication outcome.

### respondToStepSubmission

Programmatically responds to a step (alternative to listener return value).

```typescript
respondToStepSubmission(
  stepName: string,
  response: EnyoOnboardingStepResponse,
  applianceId?: string
): Promise<void>
```

### moveToNextStep

Advances to the next step. No effect if already at the last step.

```typescript
moveToNextStep(applianceId?: string): Promise<void>
```

### moveToPreviousStep

Returns to the previous step. No effect if at the first step.

```typescript
moveToPreviousStep(applianceId?: string): Promise<void>
```

### addStep

Adds a new step to an existing guide at runtime. Use this when the next step can only be determined after the user submits the current one (e.g. a discovery step that finds N devices and needs N follow-up configuration steps). Combine with `moveToStep` to navigate into the freshly added step.

```typescript
addStep(
  guideName: string,
  step: EnyoOnboardingStep,
  options?: { after?: string }
): Promise<void>
```

**Parameters:**
- `guideName` - The guide to extend
- `step` - The step to add. Its `name` must be unique within the guide.
- `options.after` - Optional; insert immediately after the step with this `name`. Omit to append at the end.

```typescript
onboarding.listenForStepSubmission(async (submission) => {
  if (submission.stepName === 'discover-devices') {
    const devices = await scanForDevices();
    for (const device of devices) {
      await onboarding.addStep(submission.guideName, {
        name: `configure-${device.id}`,
        sections: buildSectionsFor(device),
        nextButtonLabel: [{ language: 'en', value: 'Continue' }],
      }, { after: 'discover-devices' });
    }
    await onboarding.moveToStep(submission.guideName, `configure-${devices[0].id}`);
    return { state: 'success' };
  }
  return { state: 'success' };
});
```

### completeOnboarding

Marks onboarding as complete and clears the `ConfigurationRequired` state.

```typescript
completeOnboarding(applianceId?: string): Promise<void>
```

## Complete Flow Diagram

```
┌─────────────────────────────────────────────────────────────────┐
│                        INITIALIZATION                           │
├─────────────────────────────────────────────────────────────────┤
│  1. Package starts in 'launching' state                         │
│  2. Package determines configuration is needed                  │
│  3. Package calls updateEnergyAppState(ConfigurationRequired)   │
│  4. Package calls saveOnboardingGuide(guide)                    │
└────────────────────────────┬────────────────────────────────────┘
                             │
                             ▼
┌─────────────────────────────────────────────────────────────────┐
│                     ONBOARDING ACTIVE                           │
├─────────────────────────────────────────────────────────────────┤
│  5. App displays first step to user                             │
│  6. User fills in fields and taps Next                          │
│  7. listenForStepSubmission callback fires                      │
└────────────────────────────┬────────────────────────────────────┘
                             │
                             ▼
┌─────────────────────────────────────────────────────────────────┐
│                      VALIDATION                                 │
├─────────────────────────────────────────────────────────────────┤
│  8. Package validates submission data                           │
│     ├── Success: return { state: 'success' }                    │
│     │   └── moveToNextStep() or continue to next step           │
│     └── Error: return { state: 'error', errorMessage: [...] }   │
│         └── User sees error, stays on current step              │
└────────────────────────────┬────────────────────────────────────┘
                             │
                             ▼
┌─────────────────────────────────────────────────────────────────┐
│                   REPEAT FOR EACH STEP                          │
├─────────────────────────────────────────────────────────────────┤
│  9. Steps 6-8 repeat until all steps complete                   │
└────────────────────────────┬────────────────────────────────────┘
                             │
                             ▼
┌─────────────────────────────────────────────────────────────────┐
│                      COMPLETION                                 │
├─────────────────────────────────────────────────────────────────┤
│  10. Package calls completeOnboarding()                         │
│  11. Package calls updateEnergyAppState(Running)                │
│  12. App exits onboarding, package operates normally            │
│      └── Optional: final step returns goToAuthentication: true  │
│          to route the user to a pending authentication request  │
└─────────────────────────────────────────────────────────────────┘
```

## Code Examples

### Basic Single-Step Onboarding

```typescript
import { EnyoEnergyAppSdk, EnergyAppStateEnum } from 'connect-ems-api';
import { EnyoOnboardingSectionType } from 'connect-ems-api/types/enyo-onboarding';

export function init(sdk: EnyoEnergyAppSdk) {
  sdk.register(async (packageName, version, channel) => {
    const storage = sdk.useStorage();
    const onboarding = sdk.useOnboarding();

    // Check if already configured
    const apiKey = await storage.get('apiKey');
    if (apiKey) {
      sdk.updateEnergyAppState(EnergyAppStateEnum.Running);
      return;
    }

    // Set up onboarding
    sdk.updateEnergyAppState(EnergyAppStateEnum.ConfigurationRequired);

    await onboarding.saveOnboardingGuide({
      id: 'api-key-setup',
      steps: [
        {
          name: 'enter-api-key',
          imageUrl: 'https://example.com/setup-image.png',
          sections: [
            {
              type: EnyoOnboardingSectionType.Heading,
              heading: [
                { language: 'en', value: 'API Key Required' },
                { language: 'de', value: 'API-Schlüssel erforderlich' }
              ],
              content: []
            },
            {
              type: EnyoOnboardingSectionType.Text,
              heading: [],
              content: [
                { language: 'en', value: 'Enter your API key to connect to the service.' },
                { language: 'de', value: 'Geben Sie Ihren API-Schlüssel ein, um eine Verbindung herzustellen.' }
              ]
            },
            {
              type: EnyoOnboardingSectionType.PasswordInput,
              heading: [],
              content: [],
              password: {
                title: [
                  { language: 'en', value: 'API Key' },
                  { language: 'de', value: 'API-Schlüssel' }
                ],
                fieldName: 'apiKey'
              }
            }
          ],
          nextButtonLabel: [
            { language: 'en', value: 'Continue' },
            { language: 'de', value: 'Weiter' }
          ]
        }
      ]
    });

    // Handle step submission
    onboarding.listenForStepSubmission(async (submission) => {
      if (submission.stepName === 'enter-api-key') {
        const key = submission.data?.apiKey;

        if (!key || key.length < 10) {
          return {
            state: 'error',
            errorMessage: [
              { language: 'en', value: 'Please enter a valid API key.' },
              { language: 'de', value: 'Bitte geben Sie einen gültigen API-Schlüssel ein.' }
            ]
          };
        }

        // Save and complete
        await storage.set('apiKey', key);
        await onboarding.completeOnboarding();
        sdk.updateEnergyAppState(EnergyAppStateEnum.Running);
      }

      return { state: 'success' };
    });
  });
}
```

### Requiring Authentication After Onboarding

Set up an authentication request during initialization, then route the user to it from the final
step's response using `goToAuthentication: true`. The guide completes normally; the host presents
the authentication request afterward, and its result is handled by `listenForAuthenticationResponse`.

```typescript
import { EnyoEnergyAppSdk, EnergyAppStateEnum } from 'connect-ems-api';
import { EnyoAuthenticationStateEnum } from 'connect-ems-api/types/enyo-authentication';

export function setupCloudOnboarding(sdk: EnyoEnergyAppSdk) {
  const onboarding = sdk.useOnboarding();
  const auth = sdk.useAuthentication();

  // Create the authentication request up front.
  auth.requestAuthentication({
    authenticationType: 'oauth',
    oneTimeAuthentication: true,
    oauth: {
      description: [{ language: 'en', value: 'Sign in to your cloud account.' }]
    }
  });

  // Store the credentials / mark the account authenticated when the user finishes auth.
  auth.listenForAuthenticationResponse(async (response) => {
    // ...persist tokens from response.oauth...
    return { state: EnyoAuthenticationStateEnum.Authenticated };
  });

  onboarding.listenForStepSubmission(async (submission) => {
    if (submission.stepName === 'finish') {
      await onboarding.completeOnboarding(submission.guideName);
      sdk.updateEnergyAppState(EnergyAppStateEnum.Running);
      // Route the user to the authentication request created above.
      return { state: 'success', goToAuthentication: true };
    }
    return { state: 'success' };
  });
}
```

### Multi-Step Appliance Onboarding

```typescript
import { EnyoEnergyAppSdk, EnergyAppStateEnum } from 'connect-ems-api';
import { EnyoOnboardingSectionType } from 'connect-ems-api/types/enyo-onboarding';
import { EnyoApplianceStateEnum } from 'connect-ems-api/types/enyo-appliance';

export function setupApplianceOnboarding(
  sdk: EnyoEnergyAppSdk,
  applianceId: string
) {
  const onboarding = sdk.useOnboarding();
  const appliances = sdk.useAppliances();

  onboarding.saveOnboardingGuide({
    id: 'inverter-setup',
    applianceId: applianceId,
    steps: [
      {
        name: 'welcome',
        imageUrl: 'https://example.com/inverter.png',
        sections: [
          {
            type: EnyoOnboardingSectionType.Heading,
            heading: [{ language: 'en', value: 'Inverter Setup' }],
            content: []
          },
          {
            type: EnyoOnboardingSectionType.Text,
            heading: [],
            content: [{ language: 'en', value: 'Follow these steps to configure your inverter.' }]
          }
        ],
        nextButtonLabel: [{ language: 'en', value: 'Start Setup' }]
      },
      {
        name: 'credentials',
        sections: [
          {
            type: EnyoOnboardingSectionType.Heading,
            heading: [{ language: 'en', value: 'Enter Credentials' }],
            content: []
          },
          {
            type: EnyoOnboardingSectionType.PasswordInput,
            heading: [],
            content: [],
            password: {
              title: [{ language: 'en', value: 'Inverter Password' }],
              fieldName: 'inverterPassword'
            }
          }
        ],
        nextButtonLabel: [{ language: 'en', value: 'Connect' }]
      },
      {
        name: 'confirmation',
        sections: [
          {
            type: EnyoOnboardingSectionType.Heading,
            heading: [{ language: 'en', value: 'Setup Complete' }],
            content: []
          },
          {
            type: EnyoOnboardingSectionType.Text,
            heading: [],
            content: [{ language: 'en', value: 'Your inverter is now connected and ready to use.' }]
          }
        ],
        nextButtonLabel: [{ language: 'en', value: 'Done' }]
      }
    ]
  }, applianceId);

  onboarding.listenForStepSubmission(async (submission) => {
    // Only handle this appliance's submissions
    if (submission.applianceId !== applianceId) {
      return { state: 'success' };
    }

    switch (submission.stepName) {
      case 'welcome':
        await onboarding.moveToNextStep(applianceId);
        return { state: 'success' };

      case 'credentials':
        const password = submission.data?.inverterPassword;
        const isValid = await validateInverterConnection(password);

        if (!isValid) {
          return {
            state: 'error',
            errorMessage: [
              { language: 'en', value: 'Could not connect. Please check the password.' }
            ]
          };
        }

        await onboarding.moveToNextStep(applianceId);
        return { state: 'success' };

      case 'confirmation':
        await onboarding.completeOnboarding(applianceId);
        // Update appliance state
        await appliances.updateAppliance(applianceId, {
          metadata: { state: EnyoApplianceStateEnum.Connected }
        });
        return { state: 'success' };

      default:
        return { state: 'success' };
    }
  });
}

async function validateInverterConnection(password: string): Promise<boolean> {
  // Implementation: attempt connection with provided password
  return password.length > 0;
}
```

### Error Handling Patterns

```typescript
onboarding.listenForStepSubmission(async (submission) => {
  try {
    // Attempt operation
    const result = await performSetup(submission.data);

    if (result.success) {
      return { state: 'success' };
    }

    // Handle known error cases
    return {
      state: 'error',
      errorMessage: [
        { language: 'en', value: result.errorMessage },
        { language: 'de', value: translateError(result.errorCode, 'de') }
      ]
    };
  } catch (error) {
    // Handle unexpected errors
    console.error('Onboarding error:', error);
    return {
      state: 'error',
      errorMessage: [
        { language: 'en', value: 'An unexpected error occurred. Please try again.' },
        { language: 'de', value: 'Ein unerwarteter Fehler ist aufgetreten. Bitte versuchen Sie es erneut.' }
      ]
    };
  }
});
```

## Type Reference

### EnyoOnboardingGuide

```typescript
interface EnyoOnboardingGuide {
  /** Unique identifier for this guide */
  id: string;
  /** Optional appliance ID if this is an appliance-specific guide */
  applianceId?: string;
  /** Ordered array of steps in the onboarding flow */
  steps: EnyoOnboardingStep[];
}
```

### EnyoOnboardingStep

```typescript
interface EnyoOnboardingStep {
  /** Internal name/identifier for this step */
  name: string;
  /** Optional URL for an image to display at the top of the step */
  imageUrl?: string;
  /** Array of content sections with headings and descriptions */
  sections: EnyoOnboardingSection[];
  /** Translated label for the next/continue button */
  nextButtonLabel: EnyoOnboardingTranslatedContent[];
}
```

### EnyoOnboardingSection

```typescript
interface EnyoOnboardingSection {
  /** The type of content this section displays */
  type: EnyoOnboardingSectionType;
  /** Translated heading for this section */
  heading: EnyoOnboardingTranslatedContent[];
  /** Translated content body for this section */
  content: EnyoOnboardingTranslatedContent[];
  /** Optional translated text content, used when type is 'text' */
  text?: EnyoOnboardingTranslatedContent[];
  /** Optional password input configuration, used when type is 'password-input' */
  password?: EnyoOnboardingSectionPassword;
  /** Optional credentials to display, used when type is 'credentials' */
  credentials?: EnyoOnboardingSectionCredential[];
}
```

### EnyoOnboardingSectionType

```typescript
enum EnyoOnboardingSectionType {
  Heading = "heading",
  Text = "text",
  PasswordInput = "password-input",
  Credentials = "credentials",
}
```

### EnyoOnboardingTranslatedContent

```typescript
interface EnyoOnboardingTranslatedContent {
  /** Language code for this translation */
  language: EnergyAppPackageLanguage;
  /** The translated text value */
  value: string;
}
```

### EnyoOnboardingSectionPassword

```typescript
interface EnyoOnboardingSectionPassword {
  /** Translated title for the password input */
  title: EnyoOnboardingTranslatedContent[];
  /** The field name used when submitting the password value */
  fieldName: string;
}
```

### EnyoOnboardingSectionCredential

```typescript
interface EnyoOnboardingSectionCredential {
  /** Translated title/label for the credential */
  title: EnyoOnboardingTranslatedContent[];
  /** The credential value to display */
  value: string;
}
```

### EnyoOnboardingStepSubmission

```typescript
interface EnyoOnboardingStepSubmission {
  /** Name of the step being submitted */
  stepName: string;
  /** Optional appliance ID if this is from appliance-specific onboarding */
  applianceId?: string;
  /** Optional data submitted with the step */
  data?: any;
}
```

### EnyoOnboardingStepResponse

```typescript
interface EnyoOnboardingStepResponse {
  /** State of the step submission - success or error */
  state: 'success' | 'error';
  /** Optional translated error message if state is 'error' */
  errorMessage?: EnyoOnboardingTranslatedContent[];
  /**
   * When true on a successful response, routes the user to the pending authentication
   * request (created separately via `requestAuthentication`) after this step completes.
   * Typically set on the final step. Fire-and-forget: the guide completes regardless of
   * the authentication outcome. Ignored when `state` is 'error'.
   */
  goToAuthentication?: boolean;
}
```

### EnyoOnboardingStepListener

```typescript
type EnyoOnboardingStepListener = (
  submission: EnyoOnboardingStepSubmission
) => Promise<EnyoOnboardingStepResponse>;
```

## Related Types

### EnergyAppStateEnum

Used for package-level state management:

```typescript
enum EnergyAppStateEnum {
  Launching = 'launching',
  Running = 'running',
  ConfigurationRequired = 'configuration-required',
  InternetConnectionRequired = 'internet-connection-required',
}
```

### EnyoApplianceStateEnum

Used for appliance-level state management:

```typescript
enum EnyoApplianceStateEnum {
  Connected = 'connected',
  ConnectionPending = 'connection-pending',
  Offline = 'offline',
  ConfigurationRequired = 'configuration-required',
}
```

## v2 (graph model)

The v2 model replaces v1's linear list of steps with a **directed graph**. It is
the authoring format used by the onboarding-guide editor, the runtime guide
executor, and the guide-authoring tooling.

### How v2 differs from v1

| | v1 (`EnyoOnboardingGuide`) | v2 (`EnyoOnboardingV2Guide`) |
|---|---|---|
| Structure | ordered `steps[]` | graph of `steps[]` reached via transitions |
| Step content | `sections[]` (heading/text/password/…) | typed `blocks[]` (text/headline/bullets/image/hint/dynamic/choice/action) |
| Routing | name-string routing (`branches.routes` → `targetStepName`) | explicit `transitions[]`: a source **handle** → a `target` |
| Exits | implicit (last step / complete) | explicit terminals: `success` \| `support` \| `pause` (incl. the `enyo-todo` hand-off) |
| Cross-flow | — | `start-variant` hand-off between a vendor/model's flows |
| Entry situation | — | `startVariant` (`device-not-found` \| `device-found-config` \| `manual-setup` \| `maintenance` \| `offline-reconnect`) + `requiresNetworkScan` |
| Lifecycle | **pushed** — the app saves/updates/removes guides, the host stores a copy | **pulled** — the app registers one handler, the host asks for the complete set |

Both models are **multilingual**: every author-facing string is an
`EnyoOnboardingTranslatedContent[]` (de/en). v2 reuses that v1 primitive.

### Authoring a v2 guide

Use `defineOnboardingGuideV2()` with the `onboardingV2Block`, `onboardingV2Target`
and `on*V2` transition factories, then validate with
`validateOnboardingGuideV2()` (or `assertValidOnboardingGuideV2()`, which throws).

```typescript
import {
  defineOnboardingGuideV2,
  EnyoOnboardingV2ActionKind,
  EnyoOnboardingV2StartVariant,
  onboardingV2Block,
  onboardingV2Target,
  onOutcomeV2,
  validateOnboardingGuideV2,
} from '@enyo-energy/energy-app-sdk';

const t = (de: string, en: string) => [
  {language: 'de' as const, value: de},
  {language: 'en' as const, value: en},
];

const guide = defineOnboardingGuideV2({
  title: t('Wechselrichter finden', 'Find the inverter'),
  startVariant: EnyoOnboardingV2StartVariant.DeviceNotFound,
  startStepId: 'scan',
  steps: [
    {
      id: 'scan',
      name: 'scan',
      title: t('Netzwerk scannen', 'Scan the network'),
      blocks: [
        onboardingV2Block.text('intro', t('Wir suchen das Gerät …', 'Searching for the device …')),
        onboardingV2Block.action('do-scan', EnyoOnboardingV2ActionKind.NetworkScan, t('Scannen', 'Scan'), [
          {id: 'found', value: 'found', label: t('Gefunden', 'Found')},
          {id: 'missing', value: 'not-found', label: t('Nicht gefunden', 'Not found')},
        ]),
      ],
      transitions: [
        onOutcomeV2('do-scan', 'found', onboardingV2Target.success()),
        onOutcomeV2('do-scan', 'missing', onboardingV2Target.support()),
      ],
    },
  ],
});

const {ok, errors, warnings} = validateOnboardingGuideV2(guide);
```

### Appliance-bound guides (`maintenance`, `offline-reconnect`)

Three of the five start variants describe a device on its way *into* the system:
not found yet (`device-not-found`), found but unconfigured (`device-found-config`),
or entered by hand (`manual-setup`). The other two start from the opposite
situation — the appliance is already installed and known — and share every rule
below:

- **`maintenance`** — planned work on an appliance we can still reach: servicing
  it, reconfiguring it, changing how it runs.
- **`offline-reconnect`** — an appliance that used to work has stopped talking to
  us, and someone is reconnecting it: the device changed its IP after a router
  swap, dropped off the WiFi, lost its cloud token, or had its EEBUS pairing
  cleared by a firmware update.

They are separate variants because the host offers them in different situations
and the flows differ: a reconnect guide starts with a scan and a picker, whereas a
maintenance guide starts by talking to an appliance it can already reach.

Because the appliance is the **input** to such a run rather than its result, both
variants must name it — `applianceId` is **required** on `maintenance` and
`offline-reconnect`, and ignored on every other variant:

```typescript
const guide = defineOnboardingGuideV2({
  title: t('Wallbox neu verbinden', 'Reconnect the wallbox'),
  startVariant: EnyoOnboardingV2StartVariant.Maintenance,
  applianceId: 'appliance-42',      // required here, ignored elsewhere
  notifyUser: true,                  // tell the customer this run is happening
  requiresNetworkScan: false,        // usually right: nothing to discover
  startStepId: 'check',
  steps: [/* … */],
});
```

`validateOnboardingGuideV2()` errors when an appliance-bound guide has no
`applianceId` (a blank string counts as missing) and warns when an installation
guide carries one.

`notifyUser` is the second field these two variants own. Such a run touches an
appliance the customer already lives with — it may take the wallbox offline for
a few minutes or change how the inverter behaves — so set it to `true` when the
customer should hear about it and the host sends them a notification for the
run. It defaults to `false`: a guide says nothing unless it asks to. An
installation guide has nobody to notify (there is no appliance yet, and the
installer is standing in front of the device), so setting it there is warned
about and ignored.

A reconnect guide usually **does** want the host's scan (`requiresNetworkScan` at
its default) and a `device-select` or `eebus-device-select` picker: finding the
device again is the whole job. What it must not do is create a second appliance
for it. The run's existing `applianceId` reaches the handler on every pick
(`EnyoOnboardingV2DeviceSelectRequest.applianceId`,
`EnyoOnboardingV2EebusDeviceSelectRequest.applianceId`) — re-point that appliance
at the device the installer picked and answer with the same id. A duplicate leaves
the customer with two entries in the app and a history split across both.

The binding is what the host passes on: `applianceId` reaches the app as
`EnyoOnboardingV2DynamicRequest.applianceId`,
`EnyoOnboardingV2AdditionalSetupRequest.applianceId` and
`EnyoOnboardingV2DeviceSelectRequest.applianceId` from the first step onwards.
On an installation variant those fields are populated only once an appliance
happens to exist during the run; on an appliance-bound run they are known up
front.

### Serving guides: the host pulls, the app never publishes

There is no `saveOnboardingGuideV2`, and that is deliberate. A v2 guide is never
published, updated or deleted. The app registers **one handler** and the host
calls it — "give me your v2 onboarding guides" — and the app answers with **all
of them or with nothing**.

```typescript
import {
  validateOnboardingV2GuidesResult,
} from '@enyo-energy/energy-app-sdk';

await energyApp.useOnboardingV2().registerOnboardingGuidesHandler(async (request) => {
  const result = {requestId: request.requestId, guides: buildGuides()};

  const {ok, errors, warnings} = validateOnboardingV2GuidesResult(result, {
    files: packageDefinition.files,
  });
  warnings.forEach((w) => console.warn('onboarding guides:', w));
  if (!ok) {
    console.error('onboarding guides invalid', errors);
    return null;   // keep whatever the host already has
  }

  return result;
});
```

Why the inversion: a guide lives in the app's source next to the code it
describes, so shipping a package version ships the corrected guide with it. No
separate publish step to forget, no stored copy to drift, and the set can be
*computed* — return a different variant per supported firmware, or omit a guide
for hardware the app no longer handles, with no host-side bookkeeping.

**Every call replaces the host's whole picture** of what this app offers. A guide
is retired by leaving it out of the array; there is nothing to delete.

**`null` and `[]` mean different things.** This is the one thing to get right:

| Answer | Meaning | Host does |
|---|---|---|
| `{requestId, guides: [...]}` | this is my complete set | replaces its cached guides with it |
| `{requestId, guides: []}` | I genuinely have no guides | drops the guides it cached |
| `null` (or a rejected promise) | I cannot answer right now | keeps what it cached |
| no answer within `timeoutMs` | — | keeps what it cached |

Use `null` for the transient case — a build that failed validation, a dependency
not ready during startup. Returning `[]` there would retire every guide the app
has for as long as the condition lasts.

**Answer from memory.** The host owns the clock and stops waiting after
`request.timeoutMs`; an abandoned handler is never told. Build the guides
in-process — a handler that goes to the network on every call is eventually the
reason an installer sees no guide. `request.origin` says who is asking
(`catalog-sync` | `onboarding-start` | `user-request`); `onboarding-start` is on
the critical path of a screen.

**Never fill in `vendorId` or `modelIds`.** They exist on `EnyoOnboardingV2Guide`
because the same interface describes a guide *as enyo stores it*, where the
bindings exist — but an app is not the side that decides what its guide applies
to. enyo derives the binding from the package serving the guide and from the
vendor catalog, and attaches it when the guide is registered. A value an app sets
is overwritten: at best it is noise, at worst it is a catalog id that was renamed
two releases ago and now disagrees with the binding actually used.
`validateOnboardingGuideV2()` warns when either is set. To make a guide apply to
a different vendor or model, change the registration — not the guide. Two models
that need different instructions are two guides, told apart by their `name`.

Registering the handler needs no permission. One handler per package: registering
again replaces the previous one. `refreshOnboardingGuides()` asks the host to
re-pull immediately when the set changed after startup;
`deregisterOnboardingGuidesHandler()` stops the host asking, and deliberately
leaves the cached guides in place — it is not a way to retire them.


### Naming a guide, and acting on one (`name`)

Guides carry no id. They are pulled, the answer *is* the set, and a guide is
identified by what it binds to — which is enough right up until the app needs to
say something about **one** guide without restating all of them.

`name` is that handle. It is optional; a guide that never needs to be addressed
does not need one:

```typescript
defineOnboardingGuideV2({
  name: 'wallbox-ocpp-setup',      // stable handle, unique within the answer
  title: t('Wallbox über OCPP', 'Wallbox via OCPP'),
  startVariant: EnyoOnboardingV2StartVariant.ManualSetup,
  startStepId: 'enter-url',
  steps: [/* … */],
});
```

Treat it like a step's `name`: **stable once shipped**. A run in progress is
anchored to it, so renaming a guide between package versions strands whatever was
paused inside it. Name the flow, not the hardware it currently applies to
(`wallbox-ocpp-setup`, not `acme-ac22`), and keep the name when the bindings
change. `validateOnboardingV2GuidesResult()` rejects an answer with two guides
sharing a name, and a guide whose `name` is present but blank.

Three calls take a name. Which one to reach for depends on whether the *flow* or
one *walk of it* is over:

| Call | Ends | Use when |
|---|---|---|
| `removeOnboardingGuide(name)` | the guide, for the next installer | the app can no longer serve this flow at all |
| `completeOnboardingRun(name, selector?)` | one run, **as a success** | the goal was met outside the guide |
| `removeOnboardingRun(name, selector?)` | one run, as abandoned | the run cannot continue and achieved nothing |

```typescript
const onboarding = energyApp.useOnboardingV2();

// The wallbox connected on its own — the installer never reached the last step.
await onboarding.completeOnboardingRun('wallbox-ocpp-setup');

// The appliance this maintenance flow services was deleted.
await onboarding.removeOnboardingRun('wallbox-service', {applianceId});

// The vendor account was unlinked — withdraw the flow before someone starts it.
await onboarding.removeOnboardingGuide('vendor-cloud-setup');
```

`completeOnboardingRun` and `removeOnboardingRun` are **not interchangeable**:
completing a run reports a finished installation, so using it for an abandoned
setup is how a broken installation looks fine on a dashboard.

`removeOnboardingGuide()` drops the guide from the host's cache but does not stop
the handler offering it — if `buildGuides()` still returns it, the next pull
brings it back. Remove it from what the handler builds as well. It also leaves
runs already inside the guide alone: a guide is retired for the *next* installer,
and pulling a flow out from under one mid-installation would strand them.

The `selector` picks between runs when a guide can have more than one open, which
in practice means a maintenance guide: its runs live one per appliance, so pass
`{applianceId}`. Omit it everywhere else. Every one of these calls is a no-op
when it names nothing — an unknown guide, a run already finished — rather than an
error, and none of them is permission-gated: a name resolves within the calling
package, so an app can only reach its own guides.


### Filling dynamic blocks (`ocpp-url`, `device-ip`)

A guide declares a **slot**, never a value:

```typescript
onboardingV2Block.dynamic('url', EnyoOnboardingV2DynamicKind.OcppUrl)
```

The block carries no `url` field, and that is deliberate — guides are pulled once
and cached, so a value baked in at build time would be a snapshot served to every
installation afterwards.

Who fills the slot is the app, when it registers a dynamic-value handler. The app
usually knows better than the host: it opened the OCPP endpoint, and it knows which
of a device's addresses is worth typing.

```typescript
await energyApp.useOnboardingV2().registerDynamicValueHandler(async (request) => {
  if (request.kind !== EnyoOnboardingV2DynamicKind.OcppUrl) return null;

  const {cloud, local} = await energyApp.useOcpp().getAvailableConnectionDetails();
  const endpoint = cloud ?? local;
  if (!endpoint) return null;

  const value = {requestId: request.requestId, kind: request.kind, value: endpoint.url};
  const {ok, errors} = validateOnboardingV2DynamicResult(value, request);
  if (!ok) {
    console.error('dynamic value rejected', errors);
    return null;              // unavailable beats wrong
  }
  return value;
});
```

**`null` means "not available", and it is a normal answer.** Return it for a kind
the app does not serve, or when the run carries no device to answer about (an OCPP
`manual-setup` run has no `networkDeviceId` at all). A dynamic block is passive
content with no routing handle, so an unresolved value never strands a run: the host
falls back to its own resolution, and failing that renders the step without the
value. A rejected promise is treated as `null`; so is exceeding
`request.timeoutMs`.

**The app's answer wins over the host's.** Answering means taking responsibility for
being right, and this is a failure that surfaces late and blind — the installer
copies a plausible URL into a wallbox and it shows up minutes later as an
`ocpp-connect` timeout with nothing to point at. Prefer `null` to a guess.

The request carries `kind`, `blockId`, `stepName`, the optional `networkDeviceId` /
`applianceId` the run is bound to, and `timeoutMs`. One handler serves every kind —
switch on `request.kind`. An installer is watching the screen this fills, so answer
from state the app already holds rather than making a vendor-cloud round trip.

`validateOnboardingV2DynamicResult()` checks what fails late otherwise:

| Check | Verdict |
|---|---|
| empty `value` | error — return `null` instead |
| leading/trailing or embedded whitespace | error — it is a copy target, not prose |
| `kind` answering a different slot than requested | error |
| `ocpp-url` that is not an absolute `ws`/`wss`/`http(s)` URL | error |
| `ocpp-url` on a plaintext scheme | warning — a production CSMS hands out `wss://` |
| `device-ip` that is neither IPv4 nor an `http(s)` URL | warning — a hostname may be intended |

Registering the handler is optional and needs no permission; an app whose guides use
no dynamic blocks registers nothing.

### Content blocks

| Block | Factory | Purpose |
|---|---|---|
| `text` / `headline` | `onboardingV2Block.text` / `.headline` | prose / sub-heading |
| `bullets` | `onboardingV2Block.bullets` | bulleted list (each bullet translated) |
| `image` | `onboardingV2Block.imageFile` / `.image` | image + optional caption; by package file name, or by external URL |
| `hint` | `onboardingV2Block.hint` | callout (`important` \| `info` \| `warning`) |
| `dynamic` | `onboardingV2Block.dynamic` | runtime-resolved value (`ocpp-url` \| `device-ip`) |
| `choice` | `onboardingV2Block.choice` | single-select decision; each option is a routing handle |
| `action` | `onboardingV2Block.action` | host capability (`network-scan` \| `connection-check` \| `device-test` \| `ocpp-connect`); each outcome is a routing handle |
| `action` (device test) | `onboardingV2Block.deviceTest` | hand detected devices to the energy app and branch on whether appliances were found or created |
| `action` (OCPP) | `onboardingV2Block.ocppConnect` | wait for an OCPP charger to dial into enyo's CSMS; branches `connected` \| `timeout` |
| `device-select` | `onboardingV2Block.deviceSelect` | its own screen: pick the network device being onboarded; skips itself when one device matches; branches `selected` \| `not-found` |
| `eebus-device-select` | `onboardingV2Block.eebusDeviceSelect` | its own screen: pick a discovered EEBUS peer and trust its SKI, filtered by device type and/or vendor; skips itself when one peer matches; branches `paired` \| `not-found` \| `failure` |
| `zigbee-pairing` | `onboardingV2Block.zigbeePairing` | its own screen: open the Zigbee network, list matching devices live as they join, confirm them; filtered by manufacturer and/or model; no network scan needed; branches `paired` \| `not-found` \| `failure` |
| `subscription-offer` | `onboardingV2Block.subscriptionOffer` | shows the package's own subscription offer (offer screen, plan cards, free tier) in the step and runs the checkout there; `mode` required \| optional (default: the package's `subscriptionMode`); branches `subscribed` (server-decided) \| `declined` (optional offers only) |
| `link` | `onboardingV2Block.link` | a fixed `http(s)` URL to open or copy (passive — no routing handle) |
| `input` | `onboardingV2Block.input` | the installer types a value, the host checks it and branches |
| `auth` | `onboardingV2Block.auth` | sign into the energy app's account system; one server-decided success handle |
| `additional-setup` | `onboardingV2Block.additionalSetup` | collect fields (incl. passwords/tokens), call the app, branch on **its** verdict |

### Images from the app repository

An image block is addressed **either** by `file` — the name of a file declared in the
package definition's `files` — **or** by `url` for an image hosted elsewhere. Exactly
one of the two; the validator rejects a block carrying both or neither.

Prefer `file`. The image then lives in the app repository next to the guide that uses
it, is reviewed in the same pull request, and is uploaded by the enyo CLI during
`enyo release`; enyo resolves the name to a public URL when the guide is rendered, so
no URL is ever hard-coded in a guide.

```typescript
// package definition — declare the asset once
import {definePublicFile, validatePackageFiles} from '@enyo-energy/energy-app-sdk';

const packageDef = defineEnergyAppPackage({
  // ...
  files: [
    definePublicFile({name: 'dip-switches', path: './assets/onboarding/dip-switches.png'}),
    definePublicFile({name: 'wiring', path: './assets/onboarding/wiring.jpg'}),
  ],
});

// guide — refer to it by name
onboardingV2Block.imageFile('show-dips', 'dip-switches', [
  {language: 'de', value: 'DIP-Schalter hinter der Frontblende'},
  {language: 'en', value: 'DIP switches behind the front cover'},
]);

// external image, when the vendor already hosts it
onboardingV2Block.image('vendor-shot', 'https://cdn.vendor.example/ac22.png');
```

Pass the package's declarations when validating and a mistyped name becomes a blocking
error instead of a missing image on an installer's screen:

```typescript
const {ok, errors} = validateOnboardingGuideV2(guide, {files: packageDef.files});
```

Without them the reference cannot be resolved, and the validator says so as a warning
rather than assuming the worst. Validate the declarations themselves with
`validatePackageFiles(packageDef.files)`.

**Everything in `files` is public** — served from an unauthenticated URL so the
installer app can show it before the energy app runs anywhere. Ship vendor material
only: diagrams, wiring photos, product shots. Never customer data or credentials.

`choice`, `action`, `input` and `auth` are the graph's **decision points**: every option/outcome
must be wired by exactly one transition (`onOptionV2` / `onOutcomeV2`); a step with
no decision block is wired by a single `onContinueV2`. The validator enforces this
along with unique ids/slugs, resolvable targets, and reachability warnings.

### Testing devices from a guide (`device-test`)

`network-scan` finds a box at an IP. It cannot tell you whether that box is *your*
inverter — only the energy app knows the register map, the auth handshake and the
model fingerprint — and it cannot create the appliance. That is what the
`device-test` action is for: the host hands the detected devices to the app's
registered handler (`useDeviceTest()`, see the SDK README) and branches on the
verdict.

Its outcome `value`s are **not free-form**: they must be members of
`EnyoDeviceTestOutcomeEnum`, because they are exactly what the handler can return.

```typescript
onboardingV2Block.deviceTest(
  'probe',
  t('Gerät prüfen', 'Test the device'),
  [
    {id: 'created', value: EnyoDeviceTestOutcomeEnum.AppliancesCreated, label: t('Eingerichtet', 'Set up')},
    {id: 'known',   value: EnyoDeviceTestOutcomeEnum.AppliancesAlreadyExisted, label: t('Bereits bekannt', 'Already known')},
    {id: 'auth',    value: EnyoDeviceTestOutcomeEnum.AuthenticationRequired, label: t('Passwort nötig', 'Password needed')},
    {id: 'failed',  value: EnyoDeviceTestOutcomeEnum.Failed, label: t('Fehlgeschlagen', 'Failed')},
  ],
  EnyoOnboardingV2DeviceSelection.Detected,
)
```

`deviceSelection` decides which devices are passed along: `detected` (everything
the preceding `network-scan` turned up, the default), `current` (the single device
the run is bound to), or `user-selected` (the installer picks first).

The validator adds three rules on top of the normal wiring checks:

- every outcome `value` must be an `EnyoDeviceTestOutcomeEnum` member — an unknown
  value is a branch that can never fire;
- `failed` **must** be wired. Every breakdown lands there, including a handler the
  host gave up waiting for, so a guide without it strands the installer on a step
  with no exit;
- each outcome the block does not handle is reported as a warning, so dropping one
  is a decision rather than an oversight.

### Exits: success, support, and "enyo übernimmt"

A run leaves the graph through a `target` that is not a step:

| Target | Factory | Meaning |
|---|---|---|
| `success` | `onboardingV2Target.success()` | onboarding succeeded; hand back to the app |
| `support` | `onboardingV2Target.support(reason?)` | escalate to enyo support |
| `pause` (`enyo-todo`) | `onboardingV2Target.enyoTakeover()` | **enyo übernimmt** — the installer is done, enyo finishes the setup |
| `pause` (other reasons) | `onboardingV2Target.pause(reason, resumeStepName?)` | park the run, resumable |
| `start-variant` | `onboardingV2Target.variant(v)` | jump into another start variant's flow |

`enyo-todo` still travels on the wire as a `pause` reason — nothing migrates — but
it is **a terminal exit alongside `success` and `support`**, not a park: the app
renders the takeover screen instead of bouncing to the cockpit, and there is
nothing for the installer to resume (a `resumeStepName` on it is warned about and
ignored).

The validator counts it accordingly: a guide completes if any branch reaches
`success` **or** the `enyo-todo` hand-off. A guide that legitimately ends in a
hand-off no longer draws a "can never complete" warning, so there is never a
reason to author a fake success path to silence one.

`support` takes an optional `reason` — a short internal key such as
`firmware-too-old`, never shown to the installer — so a hand-off can say what
failed:

```typescript
onOutcomeV2('probe', 'failed', onboardingV2Target.support('device-unreachable-after-retry'))
```

### Signing into the energy app (`auth`)

An OAuth app (Solarweb, iSolarCloud, …) sees nothing until the installer signs
into the vendor account. The `authentication-required` device-test outcome cannot
serve as that login — it *routes to* a credentials step, it cannot *be* one. The
`auth` block is the login itself.

```typescript
onboardingV2Block.auth(
  'login',
  t('Bei Solarweb anmelden', 'Sign in to Solarweb'),
  {id: 'ok', label: t('Angemeldet', 'Signed in')},
  {help: t('Zugangsdaten des Anlagenbetreibers nutzen.', "Use the plant owner's credentials.")},
)
// transitions: [onOutcomeV2('login', 'ok', onboardingV2Target.step('pick-plant'))]
```

It exposes exactly **one** handle, and it means "the login succeeded". The
**server** decides when that fires — only a backend-confirmed session for this app
and installation releases the step — so a client cannot skip past it, and there is
no failure branch to author: a failed attempt simply keeps the installer on the
step to retry.

The validator requires the handle to be wired, allows at most one `auth` block per
step, and warns when another decision block sits next to it, since that would
offer a way past a gate the client is not allowed to skip.

#### Forcing a browser login (`requiresWebAuthentication`)

Many OAuth providers accept only `https` redirect URIs. Against those, enyo's
custom-scheme redirect (`enyoapp://…`) is rejected by the authorization server
with a generic *invalid redirect_uri* — before a password has been typed, and with
nothing on screen that points at the cause.

Declare the constraint on the block and the host hands out an `https` redirect
instead, running the login in a web browser:

```typescript
onboardingV2Block.auth(
  'login',
  t('Bei Solarweb anmelden', 'Sign in to Solarweb'),
  {id: 'ok', label: t('Angemeldet', 'Signed in')},
  {
    help: t('Zugangsdaten des Anlagenbetreibers nutzen.', "Use the plant owner's credentials."),
    requiresWebAuthentication: true,
  },
)
```

Defaults to `false`, which leaves the choice to the host. **Set it because the
provider rejects custom schemes, not because a browser looks tidier** — the native
flow is the better experience where it works, since it keeps the installer inside
the app.

The requirement travels with the request the package receives:
`EnyoOauthAuthenticationStart.requiresWebAuthentication` is `true` for such a run,
so a package that builds the provider's authorize URL itself can select the
matching registered OAuth client, or fail fast with a useful message. Read that
flag rather than sniffing the scheme of `enyoRedirectUrl`.


### App-defined setups (`additional-setup`)

The other three interactive blocks are judged by someone else: `input` by the host,
`auth` by the server, `action` by a closed set of host capabilities. `additional-setup`
is the one **the app** judges — for a vendor API key that unlocks forecasts, a service
token for an optional feature, an installer code checked against the app's own backend.

It also closes a v1 regression. v1 could collect a password
(`EnyoOnboardingSectionType.PasswordInput`) and route the submission to the package,
which returned success or error. v2 had no equivalent: its `input` block takes a single
value and, for `valueType: Text`, **runs no check at all** and always takes the positive
branch — so a password typed into one today is simply waved through.

```typescript
onboardingV2Block.additionalSetup('cloud', 'vendor-cloud-token', {
  cta: t('Cloud verbinden', 'Connect the cloud'),
  description: t('Optional: bessere Prognosen.', 'Optional: better forecasts.'),
  fields: [{
    name: 'api-token',
    type: EnyoOnboardingV2SetupFieldType.Token,
    label: t('API-Token', 'API token'),
    help: t('Portal → Einstellungen → API', 'Portal → Settings → API'),
  }],
  outcomes: [
    {id: 'ok',     value: 'connected', label: t('Verbunden', 'Connected')},
    {id: 'bad',    value: 'invalid',   label: t('Token ungültig', 'Invalid token')},
    {id: 'failed', value: 'failed',    label: t('Fehlgeschlagen', 'Failed')},
  ],
  skip: {id: 'later', label: t('Später einrichten', 'Set up later')},
})
// transitions: onOutcomeV2('cloud', 'ok', …), … plus onSkipV2('cloud', 'later', …)
```

**Keep using `auth` for the app's own OAuth session.** Its server gating is a security
property an app cannot self-assert, and a handler here answering "logged in" is only
the app's word for it.

#### The handler

```typescript
await energyApp.useOnboardingV2().registerAdditionalSetupHandler(async (request) => {
  if (request.setupKey !== 'vendor-cloud-token') {
    return {requestId: request.requestId, outcome: 'failed'};
  }
  const token = request.values.find((v) => v.name === 'api-token')?.value;
  const accepted = token ? await vendorCloud.verify(token) : false;   // never log `token`
  if (!accepted) {
    return {
      requestId: request.requestId,
      outcome: 'invalid',
      message: t('Token wurde abgelehnt.', 'The token was rejected.'),
    };
  }
  await energyApp.useSecretManager().saveSecret('vendor-cloud', {token});
  return {requestId: request.requestId, outcome: 'connected'};
});
```

One handler serves every setup block in every guide — switch on `setupKey`, which is
stable across guides, not on `blockId`, which is not. That is why the two are separate
fields.

#### `failed` is mandatory

Every block must declare an outcome valued `failed`, and the validator errors without
one. It absorbs everything that is not a verdict:

- the handler rejected,
- it exceeded `request.timeoutMs`,
- **no handler is registered**,
- it returned an `outcome` matching no declared branch.

That last case is why this is not optional: guide and handler are linked only by
app-defined strings, and nothing checks them against each other at compile time. A typo
between the two is a live possibility, and without `failed` it strands the installer on
a spinner. The validator also requires **at least two** outcomes — a setup that can only
succeed has nowhere to send a rejected credential.

#### Secrets

`Password` and `Token` fields are treated as secrets, derived from the type — there is no
separate flag to forget.

- **Not persisted in run state.** The opposite of an `input` block, whose value is kept so
  back/resume does not force a retype. Leaving the step clears a secret; returning asks
  again. That costs a retype, which is less than a credential outliving the session.
- **Never logged.** The host logs `setupKey`, field *names* and the outcome key — never
  values. Do not echo one into `message` (rendered on screen) or `detail` (goes to support).
- **Never prefilled.** Guides are pulled and cached, so a default has nowhere safe to live.
- **Persist via `EnergyAppSecretManager`**, not the app's own storage.

#### Picking from a list: multi-select and options from the app

A `MultiSelect` field shows a list to tick. Its options can be declared on the field, or —
with `optionsFromApp` — loaded from your app when the step opens. Use the second for
choices that exist only at runtime: a guide is built before the sign-in and frozen for the
run, so it cannot know the wallboxes on the account.

```typescript
onboardingV2Block.additionalSetup('connect', 'connect-wallboxes', {
  cta: t('Verbinden', 'Connect'),
  description: t('Wähle die Wallboxen in diesem Zuhause.', 'Choose the wallboxes in this home.'),
  fields: [{
    name: 'wallboxes',
    type: EnyoOnboardingV2SetupFieldType.MultiSelect,
    label: t('Wallboxen', 'Wallboxes'),
    optionsFromApp: true,
    loadingText: t('Wallboxen werden geladen…', 'Loading wallboxes…'),
  }],
  outcomes: [
    {id: 'ok',     value: 'connected', label: t('Verbunden', 'Connected')},
    {id: 'none',   value: 'none',      label: t('Keine Wallbox im Konto', 'No wallbox on the account')},
    {id: 'failed', value: 'failed',    label: t('Fehlgeschlagen', 'Failed')},
  ],
})

// Hosts older than SDK 1.96 do not have this method.
if (typeof onboarding.registerSetupOptionsHandler === 'function') {
  await onboarding.registerSetupOptionsHandler(async (request) => {
    if (request.setupKey !== 'connect-wallboxes') return null;
    const wallboxes = await vendorCloud.listWallboxes();
    return {
      requestId: request.requestId,
      options: wallboxes.map((box) => ({
        value: box.serialNumber,
        label: t(box.name, box.name),
        description: t(box.serialNumber, box.serialNumber),
        selected: wallboxes.length < 3,
      })),
    };
  });
}
```

In the setup handler, read the picks from `values`, not `value`:

```typescript
const picked = request.values.find((v) => v.name === 'wallboxes')?.values ?? [];
```

The step opens at once and loads the list by itself; your app does nothing for the loading
state. `loadingText` is optional — without it the host shows a general text.

| Your answer | What the installer sees |
| --- | --- |
| none yet, or the app is still starting | the loading state with your `loadingText`; the button is disabled |
| options | the list, with the `selected` ones ticked |
| an empty list | your `message`; the button stays enabled, so your setup handler can answer `none` |
| `null`, a rejection, a timeout, no handler | "could not be loaded" and a way to load it again; the button stays disabled |

Check an answer with `validateOnboardingV2SetupOptionsResult()`. Check the picks again in the
setup handler, because the account may have changed since the list was shown.

**Hosts older than SDK 1.96** have no `registerSetupOptionsHandler`, so check for it before
calling it, as above. They still accept the guide, but show the field differently:

| Field | On a host older than SDK 1.96 |
| --- | --- |
| `MultiSelect` | a text field; what is typed there arrives in `value`, and `values` is absent |
| `Select` with `optionsFromApp` | an empty dropdown; a required field then blocks the button |

If your app still has to run there, serve a guide without a `Select` that uses
`optionsFromApp` when the method is missing. `validateOnboardingGuideV2()` from an SDK older
than 1.96 reports both fields as errors, so validate with the SDK the guide is built with.

#### Optional features and `skip`

A `skip` handle lets the installer leave without a verdict — nothing is collected and the
handler is never called. Declare one on anything genuinely optional, so a failing bonus
feature does not block an otherwise finished onboarding. It is explicit rather than
automatic: a mandatory setup should look mandatory in the source. Route it with
`onSkipV2()`.

The validator additionally errors on: a non-slug `setupKey`, an empty `cta` or
`description`, duplicate field names, a `select` with fewer than two options, a
`multi-select` without options, options on any other field, `options` together with
`optionsFromApp`, a skip id colliding with an outcome id, and more than one setup block per
step. It warns on an optional secret field (that usually wants a block-level `skip`), more
than six fields, and a setup block sharing a step with another decision block.

#### Long-running setups: progress phases

Some setups take minutes and move through stages the installer should be able to follow —
connecting a smart-home gateway, for instance: back it up, switch on its developer mode,
install the plugin, restart it, verify the connection. Declare the phases on the block and
raise its time budget; the host then shows a progress bar with the list of phases under it,
each line done, running or still to come.

```typescript
onboardingV2Block.additionalSetup('connect', 'connect-hcu', {
  cta: t('HCU verbinden', 'Connect the HCU'),
  description: t('enyo richtet die HCU ein.', 'enyo sets up the HCU.'),
  outcomes: [
    {id: 'ok',     value: 'connected', label: t('Verbunden', 'Connected')},
    {id: 'failed', value: 'failed',    label: t('Fehlgeschlagen', 'Failed')},
  ],
  consentKeys: ['hcu-backup-and-developer-mode'],   // see "Asking for consent" below
  progressPhases: [
    {key: 'backup',         label: t('Backup wird erstellt', 'Creating a backup')},
    {key: 'developer-mode', label: t('Entwicklermodus wird eingeschaltet', 'Switching on developer mode')},
    {key: 'plugin',         label: t('Plugin wird installiert', 'Installing the plugin')},
    {key: 'restart',        label: t('HCU startet neu', 'Restarting the HCU')},
    {key: 'verify',         label: t('Verbindung wird geprüft', 'Verifying the connection')},
  ],
  maxDurationMs: 10 * 60_000,
})
```

The handler moves through the phases with `reportSetupProgress()`. **Resolving the handler
is the end:** the host marks every phase done and the guide moves on along the returned
outcome — to the next step on success, to the `failed` branch otherwise.

```typescript
const onboarding = energyApp.useOnboardingV2();
await onboarding.registerAdditionalSetupHandler(async (request) => {
  const report = (phaseKey: string, percent: number) =>
    onboarding.reportSetupProgress(request.requestId, {phaseKey, percent});

  await report('backup', 0);         await hcu.createBackup();
  await report('developer-mode', 30); await hcu.enableDeveloperMode();
  await report('plugin', 50);         await hcu.installPlugin();
  await report('restart', 70);        await hcu.restartAndWait();
  await report('verify', 90);
  const ok = await hcu.verifyConnection();

  return {requestId: request.requestId, outcome: ok ? 'connected' : 'failed'};
});
```

- **The running phase is named by `phaseKey`**; every phase before it counts as done.
  Phases only move forward, and `percent` (overall, 0–100) only rises — a report that goes
  back is ignored. Omit `percent` when you cannot estimate it honestly; the host then shows
  an indeterminate bar.
- **Phases known only at runtime** (number of devices to migrate, a firmware update needed
  first) are sent with the first report as `phases`, which replaces the declared list.
- **`message`** adds a detail line under the bar, e.g. "Gerät 2 von 5".
- **Reports never fail a setup** and do not extend the budget. A setup that needs longer
  than the default 60 s declares `maxDurationMs` (at most 15 minutes).
  `validateOnboardingV2SetupProgress()` shows during development why a report was dropped.

The validator errors on fewer than two phases, duplicate or non-slug phase keys, and a
`maxDurationMs` that is not a positive whole number or exceeds 15 minutes.

### Asking for consent (`consent`, `consentKeys`)

Consents are **declared once in the package definition** and asked for by key wherever they
are needed. Each declaration carries the checkbox line, the legal text, whether it is
required or voluntary, and who may give it:

```typescript
defineEnergyAppPackage({
  // …
  consents: [{
    consentKey: 'hcu-backup-and-developer-mode',
    version: '1',
    required: true,
    grantableBy: [EnyoConsentGrantorEnum.Customer, EnyoConsentGrantorEnum.Installer],
    label: t('Ich erlaube enyo, ein Backup der HCU zu erstellen und den Entwicklermodus einzuschalten.',
             'I allow enyo to back up the HCU and switch on its developer mode.'),
    title: t('Backup und Entwicklermodus', 'Backup and developer mode'),
    legalText: {
      sections: [
        {heading: t('1. Backup', '1. Backup'),                   content: t('…', '…')},
        {heading: t('2. Entwicklermodus', '2. Developer mode'), content: t('…', '…')},
      ],
      urls: [   // optional
        {language: 'de', url: 'https://example.com/de/agb'},
        {language: 'en', url: 'https://example.com/en/terms'},
      ],
    },
  }, {
    consentKey: 'share-usage-data',
    version: '1',
    required: false,                       // voluntary
    grantableBy: [EnyoConsentGrantorEnum.Customer],
    // …
  }],
});
```

- **The legal text is the sections**, translated heading and content per section, shipped
  with the release. The URLs are an optional addition shown as links; a web page can change
  without the version changing, so it is never the only copy.
- **`version`** is what an answer is recorded against. Change it when the meaning changes:
  earlier answers stop counting and the person is asked again.
- **`grantableBy`** decides whether the installer, the customer or both may agree. A person
  in another role sees the text but cannot tick it; the run waits on that step until
  someone allowed has agreed — typically the customer in their own enyo app. enyo records
  the role of the person who did.

Ask for consents in one of two places:

1. **A `consent` block** on a step of its own — for terms, data sharing, anything not tied
   to one action. It branches on `given` (every required consent in force; mandatory) and
   optionally `declined`. Without `declined`, a person who will not agree leaves the guide
   and the run resumes on this step.

   ```typescript
   onboardingV2Block.consent('terms', ['terms-of-use', 'share-usage-data'], {
     cta: t('Zustimmen und weiter', 'Agree and continue'),
     outcomes: [
       {id: 'given',    value: EnyoOnboardingV2ConsentOutcome.Given,    label: t('Zugestimmt', 'Agreed')},
       {id: 'declined', value: EnyoOnboardingV2ConsentOutcome.Declined, label: t('Abgelehnt', 'Declined')},
     ],
   })
   // transitions: onOutcomeV2('terms', 'given', …), onOutcomeV2('terms', 'declined', onboardingV2Target.support())
   ```

2. **`consentKeys` on an `additional-setup` block** — for an action the person must allow
   first, on the same screen ("I allow enyo to …" → *Connect*). The checkboxes sit above
   the CTA, which stays disabled until every required consent is ticked. Pressing it records
   the answers and then calls the handler with them in `request.consents`.

The host renders one checkbox per consent, each with a link that opens its legal text in a
dialog, marks voluntary ones as optional and never pre-ticks them. enyo records every answer
(key, version, role, time) before `given` fires or the handler is called — the app cannot
assert a consent itself. Read the answers with `energyApp.useConsent()` and switch off what
depends on a voluntary consent as soon as it is withdrawn:

```typescript
const consent = energyApp.useConsent();
const apply = (s: EnyoConsentState) => {
  if (s.consentKey === 'share-usage-data') usageSharing.setEnabled(s.granted);
};
(await consent.getConsents()).forEach(apply);
consent.listenForConsentChanges(apply);
```

Validate the declarations with `validatePackageConsents()`, and pass `consents` in the
guide validation context (`validateOnboardingV2GuidesResult(result, {files, consents})`) so
unknown keys are errors rather than unverified. A consent block owns its step and cannot
appear in the static package guide (`onboardingGuide`).

### Waiting for an OCPP charger (`ocpp-connect`)

An OCPP wallbox is never on the LAN to be found, so `network-scan` is not a
substitute — it searches for something that is not there and then frames the
result as a failure. `ocpp-connect` searches nothing: the installer enters the
dynamic OCPP URL (`onboardingV2Block.dynamic(..., EnyoOnboardingV2DynamicKind.OcppUrl)`)
in the charger's own configuration, and this block waits for the charger to dial
into enyo's CSMS.

```typescript
onboardingV2Block.ocppConnect('await-ocpp', t('Auf Verbindung warten', 'Wait for the connection'), [
  {id: 'up',   value: EnyoOnboardingV2OcppConnectOutcome.Connected, label: t('Verbunden', 'Connected')},
  {id: 'none', value: EnyoOnboardingV2OcppConnectOutcome.Timeout,   label: t('Keine Verbindung', 'No connection')},
])
```

Outcome `value`s are closed over `EnyoOnboardingV2OcppConnectOutcome`, and **both**
must be wired: a charger that never calls home — wrong URL typed, no coverage in
the garage — is the common case, and a guide without a `timeout` branch strands
the installer on a spinner.

### Picking the device (`device-select`)

A scan answers "is anything there?"; a picker answers "which of these is it?". The
run needs the second answer as much as the first: `network-scan` branches on
found/not-found but binds nothing, so a house with a dozen devices on the LAN
leaves the run not knowing which one the installer is standing in front of — and
`deviceSelection: 'current'` and the `device-ip` dynamic block have nothing to
resolve against.

A `device-select` block is a **screen, not a button**. It carries its own
`headline` and `description`, the list renders as soon as the step is entered, and
it belongs on a step of its own — `validateOnboardingGuideV2()` rejects a second
decision block beside it.

```typescript
onboardingV2Block.deviceSelect('pick', {
  headline: t('Wechselrichter auswählen', 'Select the inverter'),
  description: t(
    'Vergleichen Sie die Seriennummer mit dem Typenschild am Gerät.',
    'Compare the serial number with the type plate on the device.',
  ),
  detectedAt: [EnyoNetworkDeviceDetectedAtEnum.Modbus],   // optional filter
  outcomes: [
    {id: 'ok',   value: EnyoOnboardingV2DeviceSelectOutcome.Selected, label: t('Ausgewählt', 'Selected')},
    {id: 'none', value: EnyoOnboardingV2DeviceSelectOutcome.NotFound, label: t('Nicht dabei', 'Not listed')},
  ],
})
```

**It skips itself when there is nothing to ask.** With `autoSelectSingleMatch` at
its default (`true`) and exactly one device matching `detectedAt`, the host binds
that device, fires `selected`, and never renders the step. Two rules make that
safe to rely on:

- **Nothing else is skipped.** The registered `EnyoOnboardingV2DeviceSelectHandler`
  still runs and the run is still bound to the appliance ids it returns; the
  request carries `autoSelected: true` so a support log can say whether a human
  confirmed this device or the system inferred it.
- **No match never skips.** With nothing to pick, the step renders its empty state
  and the installer leaves through `not-found`. Auto-advancing there would flash
  troubleshooting past someone who never saw why.

Set `autoSelectSingleMatch: false` where confirming the only candidate *is* the
point — one of two identical meters on different circuits, say.

An empty `detectedAt: []` matches nothing and is a validation **error**; omit the
property to offer everything the run found.

The pick binds an **address**, not an appliance. Register
`registerDeviceSelectHandler()` to turn it into something the energy manager can
read or control:

```typescript
await energyApp.useOnboardingV2().registerDeviceSelectHandler(async (request) => ({
  requestId: request.requestId,
  // On an offline-reconnect run, re-point the existing appliance and answer with
  // request.applianceId — do not create a second one.
  applianceIds: await adoptDevices(request.devices, request.applianceId),
}));
```

### Picking an EEBUS device (`eebus-device-select`)

A heat pump or wallbox speaking EEBUS is neither typed in as an IP address nor
dialling out to our CSMS: it announces itself over mDNS/SHIP and is addressed by
its **SKI**. Pairing therefore means *picking one of the discovered peers* — a
decision only the installer standing in front of the device can make, since two
identical heat pumps in one house differ only by manufacturer, model and the last
bytes of their SKI.

```typescript
onboardingV2Block.eebusDeviceSelect('pair', {
  headline: t('Wärmepumpe auswählen', 'Select the heat pump'),
  description: t(
    'Geben Sie die Kopplung am Gerät frei und bestätigen Sie dort die Anfrage.',
    'Enable pairing on the device and confirm the request there.',
  ),
  deviceTypes: [EnyoEebusDeviceTypeEnum.HeatPumpAppliance],
  vendors: ['Vaillant'],
  outcomes: [
    {id: 'ok',    value: EnyoOnboardingV2EebusPairOutcome.Paired,   label: t('Gerät gekoppelt', 'Device paired')},
    {id: 'none',  value: EnyoOnboardingV2EebusPairOutcome.NotFound, label: t('Kein EEBUS-Gerät gefunden', 'No EEBUS device found')},
    {id: 'error', value: EnyoOnboardingV2EebusPairOutcome.Failure,  label: t('Kopplung fehlgeschlagen', 'Pairing failed')},
  ],
})
```

**Filter by device type.** `deviceTypes` matches the SHIP `type` a peer announces
in its discovery record (`EnyoEebusDeviceTypeEnum`), which is the only thing that
tells a heat pump apart from the wallbox and the inverter before anything is
paired. It is what makes the skip useful in a real house: a filtered heat-pump
guide sees one candidate where the unfiltered list shows three, and skips the
screen instead of asking a question with an obvious answer. A peer announcing
nothing, or a type this SDK does not know, is treated as *some other type* — it
survives an omitted filter and is excluded by any filter present, so a guide can
never pair something it did not ask for. An empty `deviceTypes: []` is a
validation **error**.

**Filter by vendor.** `vendors` matches the SHIP `brand` a peer announces,
case-insensitively and ignoring surrounding whitespace, but otherwise exactly —
`KEBA` does not match `KEBA AG`, so list the spellings a vendor is known to
announce. Use it where the device type cannot separate the candidates (a house
with two EEBUS heat pumps) or where a guide written for one manufacturer would
otherwise offer a competitor's device to its own pairing flow. It combines with
`deviceTypes` **conjunctively** — a peer must satisfy every filter present — and
a peer announcing no vendor is excluded by any `vendors` filter, the same way an
unknown device type is. An empty `vendors: []` is a validation **error**.

The vendor a peer announced is passed on to the handler as `request.peer.brand`,
so an app serving several manufacturers does not have to re-read discovery to
decide what kind of appliance to build.

Three outcomes, not two, because the two failure modes need different guidance:
`not-found` means discovery turned up nothing (device off, other subnet, EEBUS not
enabled in its menu) and usually leads to troubleshooting or an `enyo-todo`
hand-off; `failure` means a peer *was* picked and the SHIP handshake did not come
up (the pairing was not confirmed on the device, or a PIN was rejected). Outcome
`value`s are closed over `EnyoOnboardingV2EebusPairOutcome`, and a block without a
`paired` branch is warned about — a successful pairing would have nowhere to go.

Pairing is the host's job; turning the paired peer into appliances is the app's.
Register a **separate** handler for it — an EEBUS peer is not an
`EnyoNetworkDevice`, and neither handler is a fallback for the other:

```typescript
await energyApp.useOnboardingV2().registerEebusDeviceSelectHandler(async (request) => ({
  requestId: request.requestId,
  applianceIds: await adoptEebusPeer(request.peer, request.applianceId),
}));
```

The handler is called only after the SHIP handshake has succeeded; a handshake
that fails takes the `failure` branch without the app being asked. Throwing, or
answering with `[]`, leaves the peer paired and the run on `paired` but unbound.

Two authoring rules follow from how the list is produced:

- **A scan must have happened.** Either keep `requiresNetworkScan` at its default,
  or place a `network-scan` action ahead of the picker; otherwise it opens on an
  empty list, and the validator warns.
- **Put the device-side release in the step before.** Most EEBUS devices only
  announce themselves once pairing is enabled in their own menu or portal, and
  many ask for a confirmation there while the handshake runs. That belongs in a
  `text`/`hint` block — the app cannot do it for the installer.

Retries are separate steps: a back-edge from `not-found` onto the same step reads
as a loop and ends the run, so wire it to a "prüfen und erneut suchen" step that
leads into a *second* picker step, exactly as `ocpp-connect` does.

### Offering a subscription plan (`subscription-offer`)

An app that sells plans can offer them where they make sense in the setup —
after pairing, say — instead of in front of it:

```typescript
onboardingV2Block.subscriptionOffer('offer-cloud', [
    {id: 'booked',  value: EnyoOnboardingV2SubscriptionOfferOutcome.Subscribed, label: t('Gebucht', 'Booked')},
    {id: 'skipped', value: EnyoOnboardingV2SubscriptionOfferOutcome.Declined,   label: t('Ohne Abo weiter', 'Continue without')},
], {planKeys: [VAILLANT_CLOUD_PLAN_KEY], mode: EnyoSubscriptionModeEnum.Optional});
```

The host shows the offer the package declares — `subscriptionOfferScreen`,
the plan cards with prices from `subscriptionPlans` and the free tier — right
in the step, below the step's own blocks, and runs the checkout from there.
Prices and features are never written into the guide. `planKeys` narrows the
plans shown; left out, all of them are offered.

**Required or optional.** `mode` decides whether the customer may go on
without a plan; left out, the package's `subscriptionMode` decides. A package
that declares `required` cannot be loosened by a guide. On a required offer
there is no `declined` branch: a customer who does not buy leaves the guide,
and the run resumes on this step.

**Outcomes.** `subscribed` fires only once enyo holds a valid subscription of
one of the offered plans for the device — the server decides, like on an
`auth` step, and a device that already has one takes it straight away.
`declined` exists exactly on optional offers. The offer owns its step: no
other decision block beside it.

**Per-unit plans.** A plan billed per appliance can only be bought once the
appliance exists — put the offer after the step that creates it.

### Pairing Zigbee devices (`zigbee-pairing`)

A Zigbee device is not on the LAN and announces nothing until two things happen
at once: the host opens its Zigbee network, and the device is put into pairing
mode (usually a factory reset — holding a button, power-cycling a bulb a few
times). So this block **opens the network when the step is entered**, shows a
countdown and a live list of matching devices as they join and finish their
interview, and **closes the network when the step is left**.

```typescript
onboardingV2Block.zigbeePairing('pair', {
  headline: t('Zwischenstecker koppeln', 'Pair the smart plug'),
  description: t(
    'Halten Sie die Taste am Stecker 5 Sekunden gedrückt, bis die LED blinkt.',
    'Hold the button on the plug for 5 seconds until the LED flashes.',
  ),
  durationSeconds: 120,          // 1–254, default 180
  maxDevices: 1,                 // 1–50, default 1
  manufacturerNames: ['ACME'],
  modelIds: ['PLUG-1'],
  outcomes: [
    {id: 'ok',    value: EnyoOnboardingV2ZigbeePairOutcome.Paired,   label: t('Gerät gekoppelt', 'Device paired')},
    {id: 'none',  value: EnyoOnboardingV2ZigbeePairOutcome.NotFound, label: t('Kein Gerät gefunden', 'No device found')},
    {id: 'error', value: EnyoOnboardingV2ZigbeePairOutcome.Failure,  label: t('Kopplung fehlgeschlagen', 'Pairing failed')},
  ],
})
```

**No scan needed.** Set `requiresNetworkScan: false` on a Zigbee-only guide —
the block brings its own discovery, and the validator does not warn about it.

**Filter it.** An open network lets *any* device in range join, so
`manufacturerNames` / `modelIds` (the Basic-cluster values, matched
case-insensitively but otherwise exactly) keep a neighbour's motion sensor out of
your smart-plug flow. Non-matching devices are not shown and not assigned to the
app. Filters are conjunctive; an empty array is a validation **error**.

**Skipping.** With `autoSelectSingleMatch` left on, the host confirms on the
installer's behalf as soon as `maxDevices` matching devices have joined.

**Outcomes.** `paired` — at least one device joined and was confirmed;
`not-found` — the window closed with nothing confirmed (route to a step
explaining the reset); `failure` — a device joined but its interview failed, or
the host could not open the network (no Zigbee radio, missing `ZigbeePairing`
permission). Missing `paired` or `not-found` branches are warned about.

**Requirements.** The app needs the `ZigbeePairing` permission (and `Zigbee` to
do anything with the devices afterwards). Not every box has a Zigbee radio —
only offer the guide when `energyApp.isZigbeeSupported()` resolves `true`.

Turning the devices into appliances is the app's job, through a separate handler:

```typescript
await energyApp.useOnboardingV2().registerZigbeePairingHandler(async (request) => ({
  requestId: request.requestId,
  applianceIds: await adoptZigbeeDevices(request.devices, request.applianceId),
}));
```

The confirmed devices belong to the app and are also delivered to
`useZigbee().listenForDeviceJoined` — create appliances in one place only.
Throwing, or answering with `[]`, leaves the devices joined and the run on
`paired` but unbound. Store `metadata.zigbee = {ieeeAddress, endpoint}` on each
appliance you create, and link back with `useZigbee().updateDevice(ieeeAddress,
{applianceId})`.

As with the other pickers, give the block a step of its own, and lead a retry
into a *second* pairing step rather than back onto the same one.

### Picking an existing appliance (`appliance-select`)

Some apps steer a device through something other than the device itself — a
dry-contact relay (a Shelly, say) wired to a heat pump's SG Ready inputs or a
wallbox's enable input. The app owns the relay, but only the installer knows
which heat pump or wallbox it is wired to. This block lists the appliances that
**already exist on the site** (usually created by other apps) and lets the
installer pick one. The app needs no `listAll()` permission for it.

```typescript
onboardingV2Block.applianceSelect('heatpump', {
  headline: t('Wärmepumpe auswählen', 'Select the heat pump'),
  description: t('An welche Wärmepumpe ist das Relais angeschlossen?', 'Which heat pump is the relay wired to?'),
  applianceTypes: [EnyoApplianceTypeEnum.Heatpump], // omit for every type; [] is an error
  includeOwnAppliances: false,                       // default: only other apps' appliances
  outcomes: [
    {id: 'ok',   value: EnyoOnboardingV2ApplianceSelectOutcome.Selected, label: t('Ausgewählt', 'Selected')},
    {id: 'none', value: EnyoOnboardingV2ApplianceSelectOutcome.NotFound, label: t('Nicht dabei', 'Not listed')},
  ],
})
```

**No scan needed.** The list comes from the site's appliances, not from discovery.

**Outcomes.** `selected` — the installer picked an appliance, recorded as the
block's input value; `not-found` — nothing matched, or theirs was not listed.
Route `not-found` to a step that creates the appliance itself or explains which
app has to be installed first. Missing branches are warned about; unknown
outcome values and unknown or empty `applianceTypes` are errors.

Linking is the app's job, through a separate handler. It gets the picked
appliance and answers with its own appliances, which the run binds to:

```typescript
await energyApp.useOnboardingV2().registerApplianceSelectHandler(async (request) => {
  await linkRelay(request.appliance, myRelayId); // add an sgReadyRelays / contactRelays entry with applianceId
  return {requestId: request.requestId, applianceIds: [myRelayId]};
});
```

Change only what a second app may change on someone else's appliance: an
`sgReadyRelays` entry on a heat pump or a `contactRelays` entry on a wallbox
whose `applianceId` names one of your own appliances. Throwing, or answering with `[]`, leaves the run on `selected` but
unbound. Like every picker, the block owns its step, and it cannot appear in the
package's static guide.

### Guides per connection type (`connectionType`)

A package that connects in more than one way (`connectionTypes` in the package
definition, e.g. cloud and Modbus TCP) is offered once per connection type, and
the user picks one. Two things carry that choice into onboarding:

- **`connectionType` on a guide.** The host offers the guide only for runs where
  the user chose that type, so a cloud-login guide and a Modbus guide can share
  vendor, models and start variant. Omit it for a guide that fits every type.
  An unknown value is a validation error.
- **`connectionType` on every request of the run** — dynamic, additional-setup,
  input-validation, device-select, eebus-device-select, zigbee-pairing and
  appliance-select requests. It is absent when the package declares no
  connection type or the run did not start from such a choice. Record it on the
  appliances the app creates (`metadata.packageConnectionType`), so the app
  knows later how each appliance is connected.

```typescript
await energyApp.useOnboardingV2().registerAdditionalSetupHandler(async (request) => {
  if (request.connectionType === EnergyAppPackageConnectionTypeEnum.Cloud) {
    return connectCloud(request);
  }
  return connectModbus(request);
});
```

### Skipping the host's network scan (`requiresNetworkScan`)

`requiresNetworkScan` defaults to `true`: before entering the guide, the host scans
the local network and frames what follows around what it found. That is right for a
LAN device and wrong for one that is never there — an OCPP wallbox, a cloud-only
inverter. Setting it to `false` means *don't search, start here*: the run opens at
`startStepId` instead of spending ~20 s on a scan that must fail and showing "we
couldn't find your device".

```typescript
defineOnboardingGuideV2({
  title: t('Wallbox über OCPP', 'Wallbox via OCPP'),
  startVariant: EnyoOnboardingV2StartVariant.ManualSetup,
  requiresNetworkScan: false,
  startStepId: 'enter-url',
  steps: [/* … */],
});
```

A guide that opts out has no scan results to work with, so `deviceSelection:
'detected'` has nothing to select from — the validator warns about that
combination unless the guide runs its own `network-scan` action first. The same
applies to a `device-select` or `eebus-device-select` block: without a scan the
picker opens on an empty list and can only reach its `not-found` branch.
