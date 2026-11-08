import {
  RouteSkeleton,
  SkeletonPanel,
} from "@/components/customer/route-skeleton";

export default function Loading() {
  return (
    <RouteSkeleton
      title="Daftar tamu"
      description="Unduh template, isi, lalu unggah kembali."
      width="max-w-5xl"
    >
      <SkeletonPanel rows={3} />
      <SkeletonPanel rows={5} />
    </RouteSkeleton>
  );
}
