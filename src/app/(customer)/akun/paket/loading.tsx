import {
  RouteSkeleton,
  SkeletonPanel,
} from "@/components/customer/route-skeleton";

export default function Loading() {
  return (
    <RouteSkeleton
      title="Paket"
      description="Pilih paket, buat pesanan, lalu bayar."
    >
      <div className="grid gap-4 md:grid-cols-3">
        <SkeletonPanel rows={4} />
        <SkeletonPanel rows={4} />
        <SkeletonPanel rows={4} />
      </div>
    </RouteSkeleton>
  );
}
