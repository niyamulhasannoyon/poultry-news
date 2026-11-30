import net from "node:net";

export function isPrivateIpv4Octets(a: number, b: number, c: number): boolean {
  if (a === 0 || a === 10 || a === 127) return true;
  if (a === 100 && b >= 64 && b <= 127) return true; // CGNAT 100.64.0.0/10
  if (a === 169 && b === 254) return true; // Link-local / metadata 169.254.0.0/16
  if (a === 172 && b >= 16 && b <= 31) return true; // Private 172.16.0.0/12
  if (a === 192 && b === 0 && (c === 0 || c === 2)) return true; // IETF / TEST-NET-1
  if (a === 192 && b === 168) return true; // Private 192.168.0.0/16
  if (a === 198 && (b === 18 || b === 19)) return true; // Benchmark 198.18.0.0/15
  if (a === 198 && b === 51 && c === 100) return true; // TEST-NET-2
  if (a === 203 && b === 0 && c === 113) return true; // TEST-NET-3
  if (a >= 224) return true; // Multicast & reserved
  return false;
}

export function parseIpv6ToGroups(ip: string): number[] | null {
  const withoutZone = ip.split("%")[0].toLowerCase();
  const doubleColonParts = withoutZone.split("::");
  if (doubleColonParts.length > 2) return null;

  const parseSegmentList = (segment: string): number[] | null => {
    if (!segment) return [];
    const tokens = segment.split(":");
    const out: number[] = [];
    for (let i = 0; i < tokens.length; i += 1) {
      const token = tokens[i];
      if (token.includes(".")) {
        if (i !== tokens.length - 1 || !net.isIPv4(token)) return null;
        const [a, b, c, d] = token.split(".").map(Number);
        out.push((a << 8) | b, (c << 8) | d);
      } else {
        if (!/^[0-9a-f]{1,4}$/i.test(token)) return null;
        out.push(Number.parseInt(token, 16));
      }
    }
    return out;
  };

  if (doubleColonParts.length === 1) {
    const groups = parseSegmentList(doubleColonParts[0]);
    return groups && groups.length === 8 ? groups : null;
  }

  const left = parseSegmentList(doubleColonParts[0]);
  const right = parseSegmentList(doubleColonParts[1]);
  if (!left || !right) return null;

  const missing = 8 - (left.length + right.length);
  if (missing < 1) return null;

  return [...left, ...new Array<number>(missing).fill(0), ...right];
}

/**
 * Determine whether an IPv4/IPv6 address belongs to a private, loopback,
 * link-local, CGNAT, NAT64, or reserved range that must be blocked for SSRF protection.
 */
export function isPrivateIp(rawIp: string): boolean {
  const cleanIp = rawIp.replace(/^\[|\]$/g, "").split("%")[0];

  if (net.isIPv4(cleanIp)) {
    const [a, b, c] = cleanIp.split(".").map(Number);
    return isPrivateIpv4Octets(a, b, c);
  }

  if (net.isIPv6(cleanIp)) {
    const groups = parseIpv6ToGroups(cleanIp);
    if (!groups) return true;

    const allZero = groups.every((g) => g === 0);
    if (allZero) return true; // :: unspecified

    const isLoopback =
      groups.slice(0, 7).every((g) => g === 0) && groups[7] === 1;
    if (isLoopback) return true; // ::1

    const g0 = groups[0];
    if ((g0 & 0xfe00) === 0xfc00) return true; // fc00::/7 ULA
    if ((g0 & 0xffc0) === 0xfe80) return true; // fe80::/10 link-local
    if ((g0 & 0xff00) === 0xff00) return true; // ff00::/8 multicast
    if (g0 === 0x0100 && groups[1] === 0 && groups[2] === 0 && groups[3] === 0) {
      return true; // 100::/64 discard-only
    }
    if (g0 === 0x0064 && groups[1] === 0xff9b) {
      return true; // 64:ff9b::/96 & 64:ff9b:1::/48 NAT64
    }

    // IPv4-mapped IPv6 (::ffff:0:0/96) or IPv4-compatible IPv6 (::/96)
    const isIpv4Mapped =
      groups.slice(0, 5).every((g) => g === 0) && groups[5] === 0xffff;
    const isIpv4Compatible = groups.slice(0, 6).every((g) => g === 0);
    if (isIpv4Mapped || isIpv4Compatible) {
      const a = (groups[6] >> 8) & 0xff;
      const b = groups[6] & 0xff;
      const c = (groups[7] >> 8) & 0xff;
      return isPrivateIpv4Octets(a, b, c);
    }

    return false;
  }

  return true;
}
