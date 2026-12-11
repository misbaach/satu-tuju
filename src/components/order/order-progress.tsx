import { StepMarker, type StepMarkerState } from "@/components/ui/step-marker";
import {
  nextOrderStatuses,
  ORDER_STATUSES,
  type OrderStatus,
} from "@/domain/order/order-status";
import { ORDER_STATUS_LABELS } from "./order-status-badge";

const LABEL_CLASSES: Readonly<Record<StepMarkerState, string>> = {
  done: "text-ink",
  current: "font-semibold text-ink",
  suggested: "text-ink",
  todo: "text-ink-soft",
};

/** The order's place in the payment flow: finished steps, the current one, what is left. */
export function OrderProgress({
  status,
  compactOnMobile = false,
}: {
  readonly status: OrderStatus;
  /** Phones get one compact status line instead of five stacked steps. */
  readonly compactOnMobile?: boolean;
}) {
  const currentIndex = ORDER_STATUSES.indexOf(status);
  const isFinished = nextOrderStatuses(status).length === 0;
  const stateOf = (index: number): StepMarkerState => {
    if (index < currentIndex || isFinished) return "done";
    return index === currentIndex ? "current" : "todo";
  };
  const list = (
    <ol
      aria-label="Alur pesanan"
      className={`gap-3 nb-card p-4 sm:grid sm:grid-cols-5 sm:gap-0 ${
        compactOnMobile ? "hidden" : "grid"
      }`}
    >
      {ORDER_STATUSES.map((step, index) => (
        <li
          key={step}
          aria-current={index === currentIndex ? "step" : undefined}
          className="flex items-center gap-3 sm:flex-col sm:items-start sm:gap-2"
        >
          <StepMarker
            state={stateOf(index)}
            number={index + 1}
            isLast={index === ORDER_STATUSES.length - 1}
          />
          <span className={`text-sm sm:pr-3 ${LABEL_CLASSES[stateOf(index)]}`}>
            {ORDER_STATUS_LABELS[step]}
          </span>
        </li>
      ))}
    </ol>
  );

  if (!compactOnMobile) return list;
  return (
    <>
      <div className="nb-card space-y-2 p-4 sm:hidden">
        <div className="flex items-center justify-between gap-2 text-sm">
          <span className="font-semibold text-ink">
            Langkah {currentIndex + 1} dari {ORDER_STATUSES.length}
          </span>
          <span className="text-ink-soft">{ORDER_STATUS_LABELS[status]}</span>
        </div>
        <div className="h-2 overflow-hidden rounded-full bg-muted">
          <span
            className="block h-full bg-brand"
            style={{
              width: `${((currentIndex + 1) / ORDER_STATUSES.length) * 100}%`,
            }}
          />
        </div>
      </div>
      {list}
    </>
  );
}
