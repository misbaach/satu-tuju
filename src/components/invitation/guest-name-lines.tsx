/** "Kepada Yth." and the guest's name; shared by the cover and the opening screen. */
export function GuestNameLines({
  greeting,
  name,
  variant,
}: {
  readonly greeting: string;
  readonly name: string;
  readonly variant: "cover" | "opening";
}) {
  return (
    <>
      <p className="text-sm">{greeting}</p>
      <p
        className={`inv-heading font-semibold ${variant === "opening" ? "text-xl" : "text-2xl"}`}
      >
        {name}
      </p>
    </>
  );
}
