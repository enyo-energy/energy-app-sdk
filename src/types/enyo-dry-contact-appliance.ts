/**
 * Dry-contact appliance — one potential-free relay output (German
 * "potentialfreier Schaltkontakt", e.g. one channel of a Shelly) wired to a
 * control input of another device, such as a heat pump's SG Ready inputs or a
 * wallbox's enable input.
 *
 * Unlike a {@link EnyoApplianceTypeEnum.SmartPlug}, a dry contact does not
 * power a load: it only signals a device by opening or closing a contact, so
 * it carries no power or energy readings.
 *
 * Pure type declarations (no runtime logic).
 */

import type {EnyoAppliance} from './enyo-appliance.js';

/**
 * Switching state of a dry contact.
 */
export enum EnyoDryContactApplianceStateEnum {
    /** The contact is closed (conducting). */
    Closed = 'Closed',
    /** The contact is open (not conducting). */
    Open = 'Open',
}

/**
 * Type-specific metadata for a dry-contact appliance
 * ({@link EnyoApplianceTypeEnum.DryContact}).
 *
 * A relay device with several independently switchable outputs is modelled as
 * one {@link EnyoAppliance} of type {@link EnyoApplianceTypeEnum.DryContact}
 * per output, each carrying its own {@link channel} index.
 *
 * What the contact acts on is not stored here but on the steered appliance: an
 * `sgReadyRelays` entry on a heat pump or a `contactRelays` entry on a wallbox
 * whose `applianceId` names this appliance. The energy manager then switches
 * the contact with {@link EnyoDataBusSetDryContactSwitchV1}. The owning app
 * reads that link with `useAppliances().getDryContactLink()`.
 *
 * A contact that no appliance links is free: the owning app lists
 * {@link EnyoAutomationActionTypeEnum.DryContactSwitch} in
 * {@link EnyoAppliance.supportedAutomationActions}, so the user can switch it
 * with an automation. Once it is linked, it is reserved for the energy
 * manager — see {@link EnyoAutomationDryContactSwitchAction}.
 *
 * @example
 * ```typescript
 * const relay: EnyoAppliance = {
 *     id: 'shelly-ch-0',
 *     type: EnyoApplianceTypeEnum.DryContact,
 *     name: [{language: 'de', name: 'SG Ready Kontakt 1'}],
 *     networkDeviceIds: ['shelly-pro-2'],
 *     dryContact: {channel: 0, state: EnyoDryContactApplianceStateEnum.Open},
 * };
 * ```
 */
export interface EnyoDryContactApplianceMetadata {
    /**
     * Current state of the contact, when known. Omit when the integration
     * cannot determine it — `undefined` means "not known", which is not the
     * same as {@link EnyoDryContactApplianceStateEnum.Open}.
     */
    state?: EnyoDryContactApplianceStateEnum;
    /**
     * Zero-based output index within the physical relay device, for devices
     * that expose more than one contact. Omit for single-contact devices.
     */
    channel?: number;
    /**
     * Whether the energy manager is allowed to switch this contact. When
     * `false`, the contact is monitor-only and the energy manager must not send
     * {@link EnyoDataBusSetDryContactSwitchV1} to it. When omitted, consumers
     * fall back to their configured default behaviour.
     */
    controlAllowed?: boolean;
}

/**
 * The appliance a dry contact is wired to, as returned by
 * `useAppliances().getDryContactLink()` and `listDryContactLinks()`: the heat
 * pump or wallbox whose `sgReadyRelays` / `contactRelays` entry names the
 * contact in its `applianceId`.
 *
 * This is how an SG Ready app finds the heat pump its relays switch, even
 * though that heat pump belongs to another app (e.g. a vendor-cloud
 * integration) — without the `AllAppliances` permission.
 *
 * @example
 * ```typescript
 * // SG Ready app: which heat pump do my relays switch?
 * const link = await energyApp.useAppliances().getDryContactLink('shelly-ch-0');
 * if (link?.appliance.type === EnyoApplianceTypeEnum.Heatpump) {
 *     const heatpump = link.appliance;
 *     const relay = heatpump.heatpump?.sgReadyRelays?.find(r => r.index === link.relayIndex);
 * }
 * ```
 */
export interface EnyoDryContactLink {
    /** ID of the dry-contact appliance (of the calling app) the link starts at. */
    dryContactApplianceId: string;
    /**
     * The linked appliance, as stored now — a
     * {@link EnyoApplianceTypeEnum.Heatpump} or
     * {@link EnyoApplianceTypeEnum.Charger}. Usually owned by another energy
     * app.
     */
    appliance: EnyoAppliance;
    /**
     * `index` of the relay entry that names the contact: an entry of
     * `appliance.heatpump.sgReadyRelays` for a heat pump, of
     * `appliance.charger.contactRelays` for a wallbox.
     */
    relayIndex: number;
}
