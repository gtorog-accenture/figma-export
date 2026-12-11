import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { env } from "node:process";
import test from "node:test";

const require = createRequire(import.meta.url);
env.FIGMA_ACCESS_TOKEN = "test-token";
const { getFiles, getProjects } = require("./lib.js");

const originalFetch = globalThis.fetch;

test("getProjects maps v2 team folders to the existing projects shape", async () => {
  let requestUrl;
  globalThis.fetch = async (url) => {
    requestUrl = url;
    return {
      ok: true,
      json: async () => ({
        folders: [{ id: "folder-1", name: "Project" }],
      }),
    };
  };

  try {
    const result = await getProjects("team-1");

    assert.equal(requestUrl, "https://api.figma.com/v2/teams/team-1/folders");
    assert.deepEqual(result.projects, [{ id: "folder-1", name: "Project" }]);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("getProjects reports an invalid v2 response shape", async () => {
  globalThis.fetch = async () => ({
    ok: true,
    json: async () => ({}),
  });

  try {
    await assert.rejects(getProjects("team-1"), /folders array/);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("getFiles requests files from a v2 folder", async () => {
  let requestUrl;
  globalThis.fetch = async (url) => {
    requestUrl = url;
    return {
      ok: true,
      json: async () => ({
        name: "Project",
        files: [{ key: "file-1", name: "Design" }],
      }),
    };
  };

  try {
    const result = await getFiles("folder-1");

    assert.equal(requestUrl, "https://api.figma.com/v2/folders/folder-1/files");
    assert.equal(result.name, "Project");
    assert.deepEqual(result.files, [{ key: "file-1", name: "Design" }]);
  } finally {
    globalThis.fetch = originalFetch;
  }
});
