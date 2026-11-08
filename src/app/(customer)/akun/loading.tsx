import {
  RouteSkeleton,
  SkeletonPanel,
  SkeletonRows,
} from "@/components/customer/route-skeleton";

export default function Loading() {
  return (
    <RouteSkeleton
      title="Pesanan saya"
      description="Bayar, isi data undangan, lalu pantau progresnya di satu tempat."
    >
      <SkeletonPanel rows={1} />
      <SkeletonRows />
    </RouteSkeleton>
  );
}
