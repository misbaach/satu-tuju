import {
  RouteSkeleton,
  SkeletonRows,
} from "@/components/customer/route-skeleton";

export default function Loading() {
  return (
    <RouteSkeleton
      title="Undangan saya"
      description="Semua undangan milik akun ini, lengkap dengan statusnya."
      width="max-w-5xl"
    >
      <SkeletonRows count={3} />
    </RouteSkeleton>
  );
}
