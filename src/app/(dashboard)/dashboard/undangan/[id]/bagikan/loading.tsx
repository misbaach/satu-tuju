import {
  RouteSkeleton,
  SkeletonPanel,
  SkeletonRows,
} from "@/components/customer/route-skeleton";

export default function Loading() {
  return (
    <RouteSkeleton
      title="Kirim undangan"
      description="Menyiapkan link dan pesan WhatsApp."
      width="max-w-5xl"
    >
      <SkeletonPanel rows={1} />
      <SkeletonRows count={4} />
    </RouteSkeleton>
  );
}
