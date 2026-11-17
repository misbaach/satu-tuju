import {
  RouteSkeleton,
  SkeletonRows,
} from "@/components/customer/route-skeleton";

export default function Loading() {
  return (
    <RouteSkeleton title="Pesanan" width="max-w-4xl">
      <SkeletonRows count={5} />
    </RouteSkeleton>
  );
}
