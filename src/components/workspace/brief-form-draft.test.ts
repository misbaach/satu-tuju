import { describe, expect, it } from "vitest";
import { groupDraftEntries, parseDraftEntries } from "./brief-form-draft";

describe("parseDraftEntries", () => {
  it("reads a saved draft", () => {
    expect(
      parseDraftEntries(
        JSON.stringify([
          ["groomNickname", "Andi"],
          ["rsvpShow", "on"],
        ]),
      ),
    ).toEqual([
      ["groomNickname", "Andi"],
      ["rsvpShow", "on"],
    ]);
  });

  it("drops what is not a name and a text value", () => {
    expect(
      parseDraftEntries(
        JSON.stringify([["a", "1"], ["b", 2], ["c"], "d", ["e", "5", "x"]]),
      ),
    ).toEqual([["a", "1"]]);
  });

  it("ignores a broken or foreign value", () => {
    expect(parseDraftEntries("{not json")).toEqual([]);
    expect(parseDraftEntries(JSON.stringify({ a: "1" }))).toEqual([]);
  });
});

describe("groupDraftEntries", () => {
  it("keeps every value of a repeated name, in order", () => {
    const grouped = groupDraftEntries([
      ["tag", "a"],
      ["name", "Andi"],
      ["tag", "b"],
    ]);
    expect(grouped.get("tag")).toEqual(["a", "b"]);
    expect(grouped.get("name")).toEqual(["Andi"]);
  });
});
