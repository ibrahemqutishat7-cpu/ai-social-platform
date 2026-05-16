import { Composer } from "@/components/feed/composer";

export default function ComposePage() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-6 space-y-4">
      <h1 className="text-2xl font-bold">Create a post</h1>
      <Composer />
    </div>
  );
}
