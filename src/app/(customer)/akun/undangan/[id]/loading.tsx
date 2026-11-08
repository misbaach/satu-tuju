import {
  RouteSkeleton,
  SkeletonPanel,
} from "@/components/customer/route-skeleton";

export default function Loading() {
  return (
    <RouteSkeleton
      title="Status undangan"
      description="Status dan hal yang perlu kamu lengkapi."
      width="max-w-4xl"
    >
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div className="space-y-5">
          <SkeletonPanel rows={2} />
          <SkeletonPanel rows={4} />
        </div>
        <SkeletonPanel rows={2} />
      </div>
    </RouteSkeleton>
  );
}
