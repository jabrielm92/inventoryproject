import ScanQuantityFlow from "@/components/scan/scan-quantity-flow";
import { SCAN_OUT_REASONS } from "@/lib/constants";

export default function ScanOutPage() {
  return <ScanQuantityFlow direction="out" reasons={SCAN_OUT_REASONS} />;
}
