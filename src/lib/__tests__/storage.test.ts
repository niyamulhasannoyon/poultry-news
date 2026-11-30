import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { rm } from "node:fs/promises";
import path from "node:path";
import {
  getStorageStatus,
  StorageConfigError,
  uploadImageToStorage,
} from "@/lib/storage";

const ENV_KEYS = [
  "CLOUDINARY_CLOUD_NAME",
  "CLOUDINARY_API_KEY",
  "CLOUDINARY_API_SECRET",
  "CLOUDINARY_URL",
  "CLOUDINARY_FOLDER",
  "SUPABASE_URL",
  "NEXT_PUBLIC_SUPABASE_URL",
  "SUPABASE_SERVICE_ROLE_KEY",
  "SUPABASE_SECRET_KEY",
  "SUPABASE_STORAGE_BUCKET",
  "VERCEL",
  "AWS_LAMBDA_FUNCTION_NAME",
  "NETLIFY",
  "ALLOW_LOCAL_UPLOADS",
] as const;

describe("storage configuration & upload providers", () => {
  const originalEnv: Record<string, string | undefined> = {};
  const createdLocalFiles: string[] = [];

  beforeEach(() => {
    for (const key of ENV_KEYS) {
      originalEnv[key] = process.env[key];
      delete process.env[key];
    }
    vi.restoreAllMocks();
  });

  afterEach(async () => {
    vi.unstubAllEnvs();
    for (const key of ENV_KEYS) {
      if (originalEnv[key] === undefined) {
        delete process.env[key];
      } else {
        process.env[key] = originalEnv[key];
      }
    }
    vi.unstubAllGlobals();
    while (createdLocalFiles.length > 0) {
      const file = createdLocalFiles.pop();
      if (file) {
        await rm(file, { force: true }).catch(() => {});
      }
    }
  });

  it("reports local-fallback in non-serverless dev when cloud vars are unset", async () => {
    vi.stubEnv("NODE_ENV", "development");
    const status = getStorageStatus();
    expect(status).toEqual({
      configured: true,
      provider: "local",
      mode: "local-fallback",
      missingHints: [],
    });

    const result = await uploadImageToStorage(Buffer.from("fake-jpg"), "jpg");
    expect(result.provider).toBe("local");
    expect(result.url).toMatch(/^\/uploads\/[0-9a-f-]+\.jpg$/);

    const diskPath = path.join(process.cwd(), "public", result.url);
    createdLocalFiles.push(diskPath);
  });

  it("fails closed with StorageConfigError on serverless production without cloud env vars", async () => {
    vi.stubEnv("NODE_ENV", "production");
    process.env.VERCEL = "1";

    const status = getStorageStatus();
    expect(status.configured).toBe(false);
    expect(status.mode).toBe("unconfigured");
    expect(status.missingHints.length).toBeGreaterThan(0);

    await expect(
      uploadImageToStorage(Buffer.from("fake-png"), "png")
    ).rejects.toThrow(StorageConfigError);
  });

  it("rejects publishable/anon keys when passed as SUPABASE_SERVICE_ROLE_KEY", () => {
    vi.stubEnv("NODE_ENV", "production");
    process.env.VERCEL = "1";
    process.env.SUPABASE_URL = "https://demo.supabase.co";
    process.env.SUPABASE_SERVICE_ROLE_KEY = "sb_publishable_demo_key";

    const status = getStorageStatus();
    expect(status.configured).toBe(false);
    expect(status.missingHints.some((h) => h.includes("SUPABASE_SERVICE_ROLE_KEY"))).toBe(
      true
    );
  });

  it("supports CLOUDINARY_URL signed uploads", async () => {
    process.env.CLOUDINARY_URL = "cloudinary://my_key:my_secret@my_cloud";
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          secure_url: "https://res.cloudinary.com/my_cloud/image/upload/v1/test.webp",
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      )
    );
    vi.stubGlobal("fetch", fetchMock);

    const result = await uploadImageToStorage(Buffer.from("fake-webp"), "webp");
    expect(result).toEqual({
      url: "https://res.cloudinary.com/my_cloud/image/upload/v1/test.webp",
      provider: "cloudinary",
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0]?.[0]).toBe(
      "https://api.cloudinary.com/v1_1/my_cloud/image/upload"
    );
  });

  it("auto-provisions missing Supabase bucket on 404 and retries upload", async () => {
    process.env.SUPABASE_URL = "https://proj.supabase.co";
    process.env.SUPABASE_SERVICE_ROLE_KEY = "sb_secret_service_role_test";
    process.env.SUPABASE_STORAGE_BUCKET = "news-images";

    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ message: "Bucket not found" }), { status: 404 })
      )
      .mockResolvedValueOnce(new Response(JSON.stringify({ name: "news-images" }), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ Key: "news-images/a.png" }), { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);

    const result = await uploadImageToStorage(Buffer.from("fake-png"), "png");
    expect(result.provider).toBe("supabase");
    expect(result.url).toMatch(
      /^https:\/\/proj\.supabase\.co\/storage\/v1\/object\/public\/news-images\/\d{4}\/\d{2}\/[0-9a-f-]+\.png$/
    );
    expect(fetchMock).toHaveBeenCalledTimes(3);
    expect(fetchMock.mock.calls[1]?.[0]).toBe(
      "https://proj.supabase.co/storage/v1/bucket"
    );
    const uploadHeaders = fetchMock.mock.calls[0]?.[1]?.headers as Record<string, string>;
    expect(uploadHeaders.apikey).toBe("sb_secret_service_role_test");
    expect(uploadHeaders.Authorization).toBeUndefined();
  });
});
