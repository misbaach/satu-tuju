import {
  RouteSkeleton,
  SkeletonPanel,
} from "@/components/customer/route-skeleton";

export default function Loading() {
  return (
    <RouteSkeleton
      title="Konfirmasi pesanan"
      description="Periksa paketnya dulu sebelum pesanan dibuat."
      width="max-w-2xl"
    >
      <SkeletonPanel rows={4} />
    </RouteSkeleton>
  );
}
