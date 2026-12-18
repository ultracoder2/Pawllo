import { describe, expect, it } from "vitest";
import { buildPhotoPath, validatePhoto } from "@/lib/storage";

function fakeFile(name: string, type: string, size: number): File {
  return new File([new Uint8Array(size)], name, { type });
}

describe("validatePhoto", () => {
  it("accepts a small image", () => {
    expect(validatePhoto(fakeFile("truffle.jpg", "image/jpeg", 1024))).toBeNull();
  });
  it("rejects non-images", () => {
    expect(validatePhoto(fakeFile("notes.pdf", "application/pdf", 1024))).toMatch(
      /isn't an image/i
    );
  });
  it("rejects images over 10 MB", () => {
    expect(
      validatePhoto(fakeFile("big.png", "image/png", 10 * 1024 * 1024 + 1))
    ).toMatch(/10 MB/);
  });
});

describe("buildPhotoPath", () => {
  it("puts the file under the owner's folder with kind prefix", () => {
    const path = buildPhotoPath("user-1", "profile", fakeFile("a.JPG", "image/jpeg", 1), "uuid-1");
    expect(path).toBe("user-1/profile-uuid-1.jpg");
  });
  it("falls back to mime type when filename has no extension", () => {
    const path = buildPhotoPath("user-1", "post", fakeFile("photo", "image/png", 1), "uuid-2");
    expect(path).toBe("user-1/post-uuid-2.png");
  });
  it("maps jpeg mime to jpg", () => {
    const path = buildPhotoPath("user-1", "post", fakeFile("photo", "image/jpeg", 1), "uuid-3");
    expect(path).toBe("user-1/post-uuid-3.jpg");
  });
});
