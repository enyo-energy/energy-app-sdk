import {describe, expect, it} from 'vitest';
import {hasIpv6Zone, isIpv6LinkLocal, isUdpMulticastGroup} from '../energy-app-udp.js';

describe('isUdpMulticastGroup', () => {
    it('accepts 224.0.0.0/4 for IPv4 only', () => {
        expect(isUdpMulticastGroup('239.12.255.254', 'IPv4')).toBe(true);
        expect(isUdpMulticastGroup('224.0.0.1', 'IPv4')).toBe(true);
        expect(isUdpMulticastGroup('192.168.1.1', 'IPv4')).toBe(false);
        expect(isUdpMulticastGroup('240.0.0.1', 'IPv4')).toBe(false);
        expect(isUdpMulticastGroup('ff02::158', 'IPv4')).toBe(false);
    });

    it('accepts ff00::/8 for IPv6 only, with or without interface suffix', () => {
        expect(isUdpMulticastGroup('ff02::158', 'IPv6')).toBe(true);
        expect(isUdpMulticastGroup('FF05::1:3', 'IPv6')).toBe(true);
        expect(isUdpMulticastGroup('ff02::158%wlan0', 'IPv6')).toBe(true);
        expect(isUdpMulticastGroup('fe80::1', 'IPv6')).toBe(false);
        expect(isUdpMulticastGroup('239.12.255.254', 'IPv6')).toBe(false);
        expect(isUdpMulticastGroup('ff02::zz', 'IPv6')).toBe(false);
    });
});

describe('isIpv6LinkLocal', () => {
    it('is true for fe80::/10 and link-local multicast', () => {
        expect(isIpv6LinkLocal('fe80::1')).toBe(true);
        expect(isIpv6LinkLocal('febf::1')).toBe(true);
        expect(isIpv6LinkLocal('fe80::1%wlan0')).toBe(true);
        expect(isIpv6LinkLocal('ff02::158')).toBe(true);
        expect(isIpv6LinkLocal('ff12::1')).toBe(true);
    });

    it('is false for other scopes, IPv4 and hostnames', () => {
        expect(isIpv6LinkLocal('fec0::1')).toBe(false);
        expect(isIpv6LinkLocal('ff05::1:3')).toBe(false);
        expect(isIpv6LinkLocal('2001:db8::1')).toBe(false);
        expect(isIpv6LinkLocal('fd00::1')).toBe(false);
        expect(isIpv6LinkLocal('192.168.1.1')).toBe(false);
        expect(isIpv6LinkLocal('box.local')).toBe(false);
    });
});

describe('hasIpv6Zone', () => {
    it('detects a non-empty interface suffix', () => {
        expect(hasIpv6Zone('fe80::1%wlan0')).toBe(true);
        expect(hasIpv6Zone('fe80::1')).toBe(false);
        expect(hasIpv6Zone('fe80::1%')).toBe(false);
    });
});
