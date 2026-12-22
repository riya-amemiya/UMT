import { cidrToLong } from "./cidrToLong";
import { ipToLong } from "./ipToLong";
import { longToIp } from "./longToIp";

/**
Parses CIDR notation into its network address and prefix length
@param {string} cidr - CIDR notation (e.g., "192.168.0.0/24")
@returns {{ networkAddress: string; prefixLength: number }} Network address with the host bits cleared and the prefix length (0-32)
@throws {TypeError} If the string has no "/". The address and the prefix length are not validated.
@example parseCidr("192.168.0.0/24"); // { networkAddress: "192.168.0.0", prefixLength: 24 }
@example parseCidr("192.168.1.130/25"); // { networkAddress: "192.168.1.128", prefixLength: 25 }
*/
export const parseCidr = (
  cidr: string,
): { networkAddress: string; prefixLength: number } => {
  const [address, prefix] = cidr.split("/") as [string, string | undefined];
  if (prefix === undefined) {
    throw new TypeError("Invalid CIDR notation");
  }
  const prefixLength = Number.parseInt(prefix, 10);
  return {
    networkAddress: longToIp(ipToLong(address) & cidrToLong(prefixLength)),
    prefixLength,
  };
};
