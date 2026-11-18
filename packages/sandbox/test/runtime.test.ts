import { SandboxRuntimeConfigSchema } from "@anthropic-ai/sandbox-runtime";
import assert from "node:assert/strict";
import { test } from "vitest";

import { DEFAULT_CONFIG, mergeConfig } from "../src/config.ts";
import {
  buildRuntimeConfig,
  createNetworkAskCallback,
  extractBlockedWritePath,
  initializeSandbox,
  resolveAllowances,
  supportsNodeEnvProxy,
} from "../src/runtime.ts";

test("buildRuntimeConfig adds session allowances without mutating config", () => {
  const runtime = buildRuntimeConfig(DEFAULT_CONFIG, {
    domains: ["example.com"],
    readPaths: ["/read"],
    writePaths: ["/write"],
  });
  assert.equal(runtime.network.allowedDomains.includes("example.com"), true);
  assert.equal(runtime.filesystem.allowRead?.includes("/read"), true);
  assert.equal(runtime.filesystem.allowRead?.includes("/write"), true);
  assert.equal(runtime.filesystem.allowWrite.includes("/write"), true);
  assert.equal(DEFAULT_CONFIG.network.allowedDomains.includes("example.com"), false);
  assert.equal(SandboxRuntimeConfigSchema.safeParse(runtime).success, true);
  assert.equal("enabled" in runtime, false);
});

test("buildRuntimeConfig rejects wildcard allowlists from saved config and session allowances", () => {
  const legacyConfig = mergeConfig(DEFAULT_CONFIG, { network: { allowedDomains: ["*"] } });
  assert.throws(() => buildRuntimeConfig(legacyConfig), /Invalid domain pattern/);
  assert.throws(
    () => buildRuntimeConfig(DEFAULT_CONFIG, { domains: ["*"], readPaths: [], writePaths: [] }),
    /Invalid domain pattern/,
  );
});

test("socket allowances merge into allowUnixSockets without granting filesystem access", () => {
  const config = mergeConfig(DEFAULT_CONFIG, {
    network: { allowUnixSockets: ["/configured.sock"] },
    filesystem: { allowRead: [], allowWrite: [] },
  });
  const before = structuredClone(config);
  const allowances = {
    domains: [],
    readPaths: [],
    writePaths: [],
    socketPaths: ["/configured.sock", "/session.sock", "/session.sock"],
  };
  const runtime = buildRuntimeConfig(config, allowances);
  assert.deepEqual(runtime.network.allowUnixSockets, ["/configured.sock", "/session.sock"]);
  assert.notEqual(runtime.network.allowAllUnixSockets, true);
  assert.deepEqual(runtime.filesystem.allowRead, []);
  assert.deepEqual(runtime.filesystem.allowWrite, []);
  assert.deepEqual(config, before);
  assert.deepEqual(allowances.socketPaths, ["/configured.sock", "/session.sock", "/session.sock"]);
  assert.deepEqual(buildRuntimeConfig(config).network.allowUnixSockets, ["/configured.sock"]);
});

test("initializeSandbox rejects a legacy wildcard allowlist before runtime initialization", async () => {
  const config = mergeConfig(DEFAULT_CONFIG, { network: { allowedDomains: ["*"] } });
  await assert.rejects(initializeSandbox(config), /Invalid domain pattern/);
});

test("network callback respects port-scoped grants", async () => {
  const ask = createNetworkAskCallback(["example.com:443", "*.other.com:8443"]);
  assert.equal(await ask({ host: "example.com", port: 443 }), true);
  assert.equal(await ask({ host: "example.com", port: 80 }), false);
  assert.equal(await ask({ host: "api.other.com", port: 8443 }), true);
  assert.equal(await ask({ host: "example.com", port: undefined }), false);
});

test("buildRuntimeConfig strips obsolete properties before passing config to the runtime", () => {
  const config = {
    ...DEFAULT_CONFIG,
    network: { ...DEFAULT_CONFIG.network, legacyNetworkOption: true },
    legacyOption: true,
  };
  const runtime = buildRuntimeConfig(config);
  assert.equal("legacyOption" in runtime, false);
  assert.equal("legacyNetworkOption" in runtime.network, false);
});

test("resolveAllowances makes configured and session write paths readable", () => {
  const config = {
    ...DEFAULT_CONFIG,
    filesystem: { ...DEFAULT_CONFIG.filesystem, allowRead: [], allowWrite: ["/configured-write"] },
  };
  const effective = resolveAllowances(config, {
    domains: [],
    readPaths: [],
    writePaths: ["/session-write"],
  });
  assert.deepEqual(effective.readPaths, ["/configured-write", "/session-write"]);
  assert.deepEqual(effective.writePaths, ["/configured-write", "/session-write"]);
});

test("extractBlockedWritePath recognizes shell sandbox errors", () => {
  assert.equal(
    extractBlockedWritePath("bash: line 1: /private/file: Operation not permitted"),
    "/private/file",
  );
  assert.equal(extractBlockedWritePath("permission denied"), null);
});

test("supportsNodeEnvProxy observes Node release boundaries", () => {
  assert.equal(supportsNodeEnvProxy("22.20.0"), false);
  assert.equal(supportsNodeEnvProxy("22.21.0"), true);
  assert.equal(supportsNodeEnvProxy("23.9.0"), false);
  assert.equal(supportsNodeEnvProxy("24.0.0"), true);
});
