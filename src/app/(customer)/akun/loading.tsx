import {
  RouteSkeleton,
  SkeletonPanel,
  SkeletonRows,
} from "@/components/customer/route-skeleton";

export default function Loading() {
  return (
    <RouteSkeleton title="Undangan saya">
      <SkeletonPanel rows={1} />
      <SkeletonRows />
    </RouteSkeleton>
  );
}
