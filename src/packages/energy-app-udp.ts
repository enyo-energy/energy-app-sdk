import {isIPv4, isIPv6} from 'node:net';

/**
 * Address family of a UDP socket: `'IPv4'` or `'IPv6'`. Same values as
 * {@link EnergyAppUdpSocket.address}'s `family`.
 */
export type UdpAddressFamily = 'IPv4' | 'IPv6';

/**
 * Options used when binding a UDP socket via {@link EnergyAppUdp.bind}.
 *
 * **IPv6.** Set {@link family} to `'IPv6'` to get an IPv6 socket. The app
 * never needs the box's network interface names: for a link-local address
 * (`fe80::/10`) or a link-local multicast group (`ff02::/16`) given without an
 * interface suffix (`%wlan0`), the host uses the box's LAN interface — for
 * multicast joins, for sends and for the default multicast interface.
 */
export interface UdpBindOptions {
    /** Bind port. 0 selects an ephemeral port. */
    port: number;
    /**
     * Address family of the socket. Defaults to `'IPv4'`.
     *
     * `'IPv6'` opens an **IPv6-only** socket (no IPv4-mapped addresses):
     * it sends to and receives from IPv6 peers only. An app that talks to both
     * IPv4 and IPv6 peers binds one socket per family.
     *
     * The family decides which addresses the socket accepts in
     * {@link multicastGroups}, {@link EnergyAppUdpSocket.send} and
     * {@link EnergyAppUdpSocket.addMembership}, and which family
     * {@link EnergyAppUdpSocket.address} reports.
     *
     * {@link EnergyAppUdp.bind} rejects with {@link EnergyAppUdpBindError}
     * when the host cannot open an IPv6 socket (no IPv6 on the box).
     */
    family?: UdpAddressFamily;
    /**
     * When `true`, sets `SO_REUSEADDR` on the underlying socket so multiple
     * sockets may bind to the same address/port. Maps to the `reuseAddr`
     * option of `node:dgram`'s `createSocket`.
     *
     * Particularly useful in combination with {@link multicastGroups} so
     * that multiple processes on the same host can receive the same
     * multicast stream.
     *
     * Defaults to `false`.
     */
    reuseAddr?: boolean;
    /**
     * Multicast group addresses to join after the socket is bound, in the
     * socket's {@link family}:
     *
     * - IPv4: a dotted-quad in `224.0.0.0/4` (first octet 224–239).
     * - IPv6: an address in `ff00::/8`, e.g. `ff02::158`. A link-local group
     *   (`ff02::/16`) without an interface suffix is joined on the box's LAN
     *   interface.
     *
     * {@link isUdpMulticastGroup} checks an entry. The runtime joins every
     * listed group on the socket once the `listening` event fires; if any
     * join fails or any entry is not a valid multicast address of the
     * socket's family, the socket is closed and {@link EnergyAppUdp.bind}
     * rejects with {@link EnergyAppUdpBindError}.
     *
     * Typical use: SMA Speedwire receivers join `239.12.255.254`.
     *
     * Defaults to `undefined` (no multicast membership — unicast bind only).
     */
    multicastGroups?: string[];
    /**
     * Optional local interface to bind the multicast membership(s) to, and to
     * send multicast datagrams from. Most callers should leave this
     * `undefined`.
     *
     * - IPv4: a local interface address (dotted-quad). When omitted, the
     *   operating system selects an interface — usually the one carrying the
     *   default route.
     * - IPv6: an interface in Node's scope form, `'::%<interface>'` (e.g.
     *   `'::%wlan0'`). When omitted, the host uses the box's LAN interface,
     *   so the app does not need to know interface names.
     *
     * Only meaningful in combination with {@link multicastGroups} or
     * multicast sends.
     */
    multicastInterface?: string;
    /**
     * When `true`, sends are not run in parallel on this socket: consecutive
     * {@link EnergyAppUdpSocket.send} calls are serialized through an internal operation chain and
     * run sequentially in call order, so a chain of datagrams cannot be interleaved with sends
     * from concurrent callers. Use this when a request/response exchange requires a strict send
     * ordering. Defaults to `false` (sends may execute concurrently).
     */
    noParallelRequests?: boolean;
    /**
     * Optional delay, in milliseconds, to wait between two consecutive sends. Only applies when
     * {@link noParallelRequests} is `true`; ignored otherwise. Useful for peers that need a short
     * gap between datagrams. Defaults to `0` (no delay).
     */
    waitBetweenMessagesMs?: number;
}

/**
 * A single inbound datagram delivered to a handler registered with
 * {@link EnergyAppUdpSocket.onMessage}.
 */
export interface UdpInboundMessage {
    /** Raw payload bytes of the datagram. */
    data: Buffer;
    /** Remote port the datagram originated from. */
    remotePort: number;
    /**
     * Remote address the datagram originated from, in the socket's family:
     * an IPv4 dotted-quad, or an IPv6 address in textual form.
     *
     * An IPv6 link-local sender (`fe80::/10`) always carries its interface
     * suffix, e.g. `fe80::1%wlan0`, so the address can be passed to
     * {@link EnergyAppUdpSocket.send} unchanged to answer it.
     */
    remoteAddress: string;
}

/**
 * Represents an active UDP socket bound to a local address/port.
 *
 * Obtained by calling {@link EnergyAppUdp.bind}. Provides methods for sending
 * datagrams, subscribing to inbound messages, querying the resolved local
 * address, and closing the socket.
 */
export interface EnergyAppUdpSocket {
    /**
     * The address the socket is actually bound to.
     * If port 0 was requested, the kernel-assigned port is returned here.
     *
     * @returns The bound local address descriptor.
     * @throws If the socket has been closed.
     */
    address(): { address: string; port: number; family: 'IPv4' | 'IPv6' };

    /**
     * Subscribe to inbound datagrams.
     *
     * Multiple handlers can be attached and each will receive a copy of every
     * inbound message. The returned handle can be passed to {@link off} to
     * stop receiving messages on that subscription.
     *
     * @param handler - Callback invoked for every datagram received.
     * @returns A unique handle that identifies this subscription.
     */
    onMessage(handler: (msg: UdpInboundMessage) => void): string;

    /**
     * Stop listening — removes a previously registered handler.
     *
     * @param handlerId - The id returned by {@link onMessage}. Unknown ids
     *                    are ignored.
     */
    off(handlerId: string): void;

    /**
     * Send a datagram to the given peer.
     *
     * @param data - Raw payload bytes to transmit.
     * @param port - Destination port on the peer.
     * @param address - Destination address on the peer, in the socket's
     *                  {@link UdpBindOptions.family}: an IPv4 dotted-quad, an
     *                  IPv6 address in textual form, or a hostname (resolved
     *                  to the socket's family). An IPv6 link-local address
     *                  (`fe80::/10`) or link-local multicast group
     *                  (`ff02::/16`) may carry an interface suffix
     *                  (`fe80::1%wlan0`, as in
     *                  {@link UdpInboundMessage.remoteAddress}); without one,
     *                  the host sends on the box's LAN interface.
     * @returns A promise that resolves once the kernel has accepted the
     *          datagram and rejects if the underlying send call fails, or if
     *          the address is of the other family than the socket.
     */
    send(data: Buffer, port: number, address: string): Promise<void>;

    /**
     * Close the socket and release the bound port.
     *
     * Subsequent calls to {@link send} reject and {@link address} throws.
     * Idempotent close-after-close resolves without error.
     *
     * @returns A promise that resolves once the underlying socket has emitted
     *          its `close` event.
     */
    close(): Promise<void>;

    /**
     * Join an additional multicast group on this already-bound socket.
     *
     * The group must be a multicast address of the socket's
     * {@link UdpBindOptions.family}, as for
     * {@link UdpBindOptions.multicastGroups}. Implementations forward to the
     * underlying `dgram.Socket.addMembership` call.
     *
     * @param group - Multicast group address to join (`224.0.0.0/4` or
     *                `ff00::/8`).
     * @param interfaceAddress - Optional local interface to bind the
     *                           membership to, in the form described at
     *                           {@link UdpBindOptions.multicastInterface}.
     *                           When omitted, IPv4 lets the operating system
     *                           select an interface and IPv6 uses the box's
     *                           LAN interface.
     * @throws If the address is not a valid multicast address of the socket's
     *         family, the socket has been closed, or the underlying join fails.
     */
    addMembership(group: string, interfaceAddress?: string): void;

    /**
     * Leave a previously joined multicast group.
     *
     * @param group - Multicast group address to leave.
     * @param interfaceAddress - Optional local interface the membership was
     *                           originally bound to, as given to
     *                           {@link addMembership}.
     * @throws If the address is not a valid multicast address of the socket's
     *         family, the socket has been closed, or no matching membership
     *         exists.
     */
    dropMembership(group: string, interfaceAddress?: string): void;
}

/**
 * Interface for raw UDP communication in enyo packages.
 *
 * Provides a thin abstraction over `node:dgram` for binding sockets and
 * exchanging datagrams. Requires the package to declare the `Udp` permission.
 *
 * @example
 * ```typescript
 * const udp = energyApp.useUdp();
 * const socket = await udp.bind({ port: 0 });
 * const handlerId = socket.onMessage((msg) => {
 *     console.log(`Received ${msg.data.length} bytes from ${msg.remoteAddress}:${msg.remotePort}`);
 * });
 * await socket.send(Buffer.from('hello'), 5005, '192.168.1.42');
 * socket.off(handlerId);
 * await socket.close();
 * ```
 *
 * @example IPv6 link-local multicast discovery
 * ```typescript
 * const udp = energyApp.useUdp();
 * const socket = await udp.bind({ port: 0, family: 'IPv6' });
 * socket.onMessage(async (msg) => {
 *     // msg.remoteAddress is e.g. 'fe80::1%wlan0' — answer it unchanged.
 *     await socket.send(Buffer.from('details?'), msg.remotePort, msg.remoteAddress);
 * });
 * // No interface suffix needed: the host sends on the box's LAN interface.
 * await socket.send(Buffer.from('discover'), 5683, 'ff02::158');
 * ```
 *
 * @example Multicast receiver (SMA Speedwire)
 * ```typescript
 * const udp = energyApp.useUdp();
 * const socket = await udp.bind({
 *     port: 9522,
 *     reuseAddr: true,
 *     multicastGroups: ['239.12.255.254'],
 * });
 * socket.onMessage((msg) => {
 *     // Inbound SMA Speedwire datagram on 239.12.255.254:9522
 * });
 * ```
 */
export interface EnergyAppUdp {
    /**
     * Bind a UDP socket on the requested port, in the requested
     * {@link UdpBindOptions.family} (IPv4 by default).
     *
     * Resolves once the underlying socket has emitted its `listening` event.
     * When {@link UdpBindOptions.multicastGroups} is provided, the runtime
     * also joins each listed group before the returned promise resolves.
     *
     * @param options - Bind configuration (see {@link UdpBindOptions}).
     * @returns A bound socket ready to send and receive datagrams.
     * @throws {EnergyAppUdpBindError} If the requested port is already in use
     *         (EADDRINUSE), {@link UdpBindOptions.family} is `'IPv6'` and the
     *         host cannot open an IPv6 socket, any entry in
     *         {@link UdpBindOptions.multicastGroups} is not a valid multicast
     *         address of the socket's family, or joining a requested group
     *         fails. Other errors propagate as their original Error.
     */
    bind(options: UdpBindOptions): Promise<EnergyAppUdpSocket>;
}

/**
 * Thrown by {@link EnergyAppUdp.bind} when the underlying socket cannot be
 * bound — for example `EADDRINUSE`, no IPv6 support on the box for an
 * `'IPv6'` socket, an invalid multicast group address
 * supplied via {@link UdpBindOptions.multicastGroups}, or a failure to join
 * one of the requested groups after the socket starts listening.
 *
 * Implementations should wrap the originating `Error` and preserve its
 * `message` so callers can `instanceof`-check this class while still
 * surfacing the root cause in logs.
 */
export class EnergyAppUdpBindError extends Error {
    /**
     * Create a new `EnergyAppUdpBindError`.
     *
     * @param message - Human-readable description of the bind failure. Should
     *                  include the root cause (e.g. the originating `Error`'s
     *                  `message`) so it is preserved for logging.
     */
    constructor(message: string) {
        super(message);
        this.name = 'EnergyAppUdpBindError';
    }
}

/**
 * Removes an IPv6 interface suffix (`%wlan0`) from an address.
 *
 * @param address - An address, with or without suffix.
 * @returns The address without the suffix.
 */
function stripIpv6Zone(address: string): string {
    const percent = address.indexOf('%');
    return percent === -1 ? address : address.slice(0, percent);
}

/**
 * Whether `group` is a multicast address of the given family, as accepted by
 * {@link UdpBindOptions.multicastGroups} and
 * {@link EnergyAppUdpSocket.addMembership}: `224.0.0.0/4` for IPv4,
 * `ff00::/8` for IPv6 (an interface suffix such as `%wlan0` is allowed).
 *
 * @param group - The address to check.
 * @param family - The socket's address family.
 * @returns `true` when the address is a multicast address of that family.
 */
export function isUdpMulticastGroup(group: string, family: UdpAddressFamily): boolean {
    if (family === 'IPv4') {
        if (!isIPv4(group)) {
            return false;
        }
        const firstOctet = Number(group.split('.')[0]);
        return firstOctet >= 224 && firstOctet <= 239;
    }
    const address = stripIpv6Zone(group);
    return isIPv6(address) && /^ff[0-9a-f]{2}:/i.test(address);
}

/**
 * Whether an IPv6 address is only valid together with a network interface,
 * so the host must add the box's LAN interface when the app gives none (see
 * {@link UdpBindOptions}): a link-local unicast address (`fe80::/10`) or a
 * link-local multicast group (`ff02::/16`, or any `ffx2::` scope).
 *
 * @param address - An IPv6 address, with or without interface suffix.
 * @returns `true` for a link-local address; `false` for other addresses,
 *          including IPv4 and hostnames.
 */
export function isIpv6LinkLocal(address: string): boolean {
    const bare = stripIpv6Zone(address);
    if (!isIPv6(bare)) {
        return false;
    }
    return /^fe[89ab][0-9a-f]:/i.test(bare) || /^ff[0-9a-f]2:/i.test(bare);
}

/**
 * Whether an IPv6 address carries an interface suffix, e.g. `fe80::1%wlan0`.
 *
 * @param address - The address to check.
 * @returns `true` when the address has a non-empty suffix after `%`.
 */
export function hasIpv6Zone(address: string): boolean {
    const percent = address.indexOf('%');
    return percent !== -1 && percent < address.length - 1;
}
