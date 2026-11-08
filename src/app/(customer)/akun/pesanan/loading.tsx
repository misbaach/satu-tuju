import {
  RouteSkeleton,
  SkeletonRows,
} from "@/components/customer/route-skeleton";

export default function Loading() {
  return (
    <RouteSkeleton
      title="Semua pesanan"
      description="Buka pesanan untuk melihat pembayaran, undangan, dan progresnya."
      width="max-w-4xl"
    >
      <SkeletonRows count={5} />
    </RouteSkeleton>
  );
}
