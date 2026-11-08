import {
  RouteSkeleton,
  SkeletonPanel,
} from "@/components/customer/route-skeleton";

export default function Loading() {
  return (
    <RouteSkeleton
      title="Pesanan"
      description="Status pembayaran dan langkah berikutnya."
    >
      <SkeletonPanel rows={1} />
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)]">
        <SkeletonPanel rows={5} />
        <SkeletonPanel rows={3} />
      </div>
    </RouteSkeleton>
  );
}
