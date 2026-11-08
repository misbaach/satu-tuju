import {
  RouteSkeleton,
  SkeletonPanel,
} from "@/components/customer/route-skeleton";

export default function Loading() {
  return (
    <RouteSkeleton
      title="Data undangan"
      description="Isi data mempelai, acara, dan hadiah."
      width="max-w-4xl"
    >
      <SkeletonPanel rows={8} />
      <SkeletonPanel rows={4} />
    </RouteSkeleton>
  );
}
