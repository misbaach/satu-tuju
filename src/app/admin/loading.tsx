import {
  RouteSkeleton,
  SkeletonPanel,
  SkeletonRows,
} from "@/components/customer/route-skeleton";

export default function Loading() {
  return (
    <RouteSkeleton
      title="Memuat halaman"
      description="Menyiapkan data terbaru."
    >
      <SkeletonPanel rows={1} />
      <SkeletonRows count={5} />
    </RouteSkeleton>
  );
}
