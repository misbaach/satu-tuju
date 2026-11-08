import { describe, expect, it } from "vitest";
import { youTubeId } from "./youtube";

describe("youTubeId", () => {
  it.each([
    ["https://youtu.be/xR-8Z1zmNtY", "xR-8Z1zmNtY"],
    ["https://youtu.be/xR-8Z1zmNtY?si=abc", "xR-8Z1zmNtY"],
    ["https://www.youtube.com/watch?v=xR-8Z1zmNtY&t=10", "xR-8Z1zmNtY"],
    ["https://m.youtube.com/watch?v=xR-8Z1zmNtY", "xR-8Z1zmNtY"],
    ["https://www.youtube.com/embed/xR-8Z1zmNtY", "xR-8Z1zmNtY"],
    ["https://youtube.com/shorts/xR-8Z1zmNtY", "xR-8Z1zmNtY"],
    ["  xR-8Z1zmNtY  ", "xR-8Z1zmNtY"],
  ])("%s -> %s", (input, id) => {
    expect(youTubeId(input)).toBe(id);
  });

  it.each([
    "",
    "https://vimeo.com/12345",
    "https://youtube.com/abc123",
    "https://evil.example/watch?v=xR-8Z1zmNtY",
    "javascript:alert(1)",
    "tooshort",
  ])("rejects %j", (input) => {
    expect(youTubeId(input)).toBeNull();
  });
});
