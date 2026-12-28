import crypto from "node:crypto";
import { describe, expect, it } from "vitest";
import { signWalmartRequest } from "../lib/walmart";

describe("signWalmartRequest", () => {
  it("produces an RSA-SHA256 signature over consumerId/timestamp/keyVersion", () => {
    const { publicKey, privateKey } = crypto.generateKeyPairSync("rsa", {
      modulusLength: 2048,
    });
    const privatePem = privateKey.export({ type: "pkcs8", format: "pem" }) as string;
    const consumerId = "test-consumer-id";
    const timestamp = "1798420597135";
    const signature = signWalmartRequest(consumerId, timestamp, "1", privatePem);
    const ok = crypto.verify(
      "sha256",
      Buffer.from(`${consumerId}\n${timestamp}\n1\n`),
      publicKey,
      Buffer.from(signature, "base64"),
    );
    expect(ok).toBe(true);
  });
});
