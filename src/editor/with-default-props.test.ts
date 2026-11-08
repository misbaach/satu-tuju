import { describe, expect, it } from "vitest";
import { withDefaultProps } from "./with-default-props";

describe("withDefaultProps", () => {
  it("fills missing props without overwriting saved ones", () => {
    const data = withDefaultProps(
      {
        root: { props: {} },
        content: [
          { type: "cover", props: { id: "c1", title: "Andi & Ani" } },
          { type: "unknown", props: { id: "u1" } },
        ],
      },
      [
        {
          key: "cover",
          type: "cover",
          label: "Sampul",
          fields: {},
          defaultProps: { eyebrow: "The Wedding of", title: "Nama & Nama" },
        },
      ],
    );
    expect(data.content).toEqual([
      {
        type: "cover",
        props: { id: "c1", eyebrow: "The Wedding of", title: "Andi & Ani" },
      },
      { type: "unknown", props: { id: "u1" } },
    ]);
  });
});
