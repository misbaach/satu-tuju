import {
  RouteSkeleton,
  SkeletonPanel,
  SkeletonRows,
} from "@/components/customer/route-skeleton";

export default function Loading() {
  return (
    <RouteSkeleton
      title="Daftar tamu"
      description="Menyiapkan daftar tamu dan statistik."
      width="max-w-5xl"
    >
      <SkeletonPanel rows={1} />
      <SkeletonRows count={5} />
    </RouteSkeleton>
  );
}
