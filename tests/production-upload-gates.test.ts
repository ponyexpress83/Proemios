import { afterEach, describe, expect, it, vi } from "vitest";
import { scannerConfigured } from "@/lib/platform/scanner-config";
import { inspectedUploadsAllowed, binaryUploadsAvailable } from "@/lib/platform/file-safety";
import { featureEnabled } from "@/lib/platform/launch";

afterEach(()=>vi.unstubAllEnvs());
function production() {
  vi.stubEnv("VERCEL_ENV","production");
  vi.stubEnv("MANUSCRIPT_UPLOADS_ENABLED","1");
  vi.stubEnv("UPLOAD_ALLOW_INSPECTED","1");
  vi.stubEnv("FILE_SCANNER_URL","");
  vi.stubEnv("FILE_SCANNER_TOKEN","");
  vi.stubEnv("BLOB_READ_WRITE_TOKEN","");
  vi.stubEnv("BLOB_STORE_ID","");
  vi.stubEnv("VERCEL_OIDC_TOKEN","");
}
describe("production manuscript reception",()=>{
  it("cannot bypass the scanner with the preview inspection flag",()=>{
    production();
    expect(inspectedUploadsAllowed()).toBe(false);
    expect(binaryUploadsAvailable()).toBe(false);
    expect(featureEnabled("manuscripts")).toBe(false);
    vi.stubEnv("VERCEL_ENV","preview");
    expect(inspectedUploadsAllowed()).toBe(true);
    expect(binaryUploadsAvailable()).toBe(true);
  });
  it("requires HTTPS, a token, a private storage credential and the production flag",()=>{
    production();
    vi.stubEnv("FILE_SCANNER_URL","http://scanner.example.test/scan");
    vi.stubEnv("FILE_SCANNER_TOKEN","synthetic");
    expect(scannerConfigured()).toBe(false);
    vi.stubEnv("FILE_SCANNER_URL","https://scanner.example.test/scan");
    expect(scannerConfigured()).toBe(true);
    expect(featureEnabled("manuscripts")).toBe(false);
    vi.stubEnv("BLOB_READ_WRITE_TOKEN","synthetic-blob-token");
    expect(featureEnabled("manuscripts")).toBe(true);
    vi.stubEnv("MANUSCRIPT_UPLOADS_ENABLED","0");
    expect(featureEnabled("manuscripts")).toBe(false);
  });
  it("rejects scanner URLs containing user credentials",()=>{
    production();
    vi.stubEnv("FILE_SCANNER_TOKEN","synthetic");
    vi.stubEnv("FILE_SCANNER_URL","https://secret:secret@scanner.example.test/scan");
    expect(scannerConfigured()).toBe(false);
  });
});
