import ScanQuantityFlow from "@/components/scan/scan-quantity-flow";
import { SCAN_IN_REASONS } from "@/lib/constants";

export default function ScanInPage() {
  return <ScanQuantityFlow direction="in" reasons={SCAN_IN_REASONS} />;
}
