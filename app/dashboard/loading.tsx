import Spinner from "@/components/ui/Spinner";

// Renders inside the dashboard layout (nav + tabs stay visible).
export default function Loading() {
  return <Spinner label="Loading…" />;
}
