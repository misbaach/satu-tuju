import {
  RouteSkeleton,
  SkeletonPanel,
} from "@/components/customer/route-skeleton";

export default function Loading() {
  return (
    <RouteSkeleton title="Pilih paket undanganmu">
      <div className="grid gap-3 md:grid-cols-3">
        <SkeletonPanel rows={4} />
        <SkeletonPanel rows={4} />
        <SkeletonPanel rows={4} />
      </div>
    </RouteSkeleton>
  );
}
