import { describe, it, expect } from "vitest";
import { isPrivateIp } from "@/lib/ssrf";

describe("SSRF private IP blocking", () => {
  it("blocks IPv4 loopback, private, link-local, CGNAT, and multicast addresses", () => {
    for (const ip of [
      "127.0.0.1",
      "10.0.0.1",
      "172.16.0.5",
      "172.31.255.254",
      "192.168.1.1",
      "169.254.169.254",
      "100.64.0.1",
      "100.127.255.254",
      "0.0.0.0",
      "224.0.0.1",
    ]) {
      expect(isPrivateIp(ip)).toBe(true);
    }
  });

  it("blocks IPv6 loopback, unspecified, ULA, link-local, NAT64, and IPv4-mapped private IPs", () => {
    for (const ip of [
      "::1",
      "::",
      "fc00::1",
      "fd12:3456::1",
      "fe80::1",
      "ff02::1",
      "64:ff9b::10.0.0.1",
      "::ffff:127.0.0.1",
      "::ffff:169.254.169.254",
      "::ffff:10.0.0.5",
      "::ffff:192.168.1.10",
    ]) {
      expect(isPrivateIp(ip)).toBe(true);
    }
  });

  it("allows public IPv4 and IPv6 addresses", () => {
    expect(isPrivateIp("1.1.1.1")).toBe(false);
    expect(isPrivateIp("8.8.8.8")).toBe(false);
    expect(isPrivateIp("172.32.0.1")).toBe(false);
    expect(isPrivateIp("2606:4700:4700::1111")).toBe(false);
    expect(isPrivateIp("::ffff:1.1.1.1")).toBe(false);
  });
});
