import { LogoMark } from "@/components/Logo";

// Initial application loading screen
export default function Loading() {
  return (
    <div className="grid min-h-[70vh] place-items-center">
      <div className="flex flex-col items-center gap-4">
        <div className="animate-bounce">
          <LogoMark className="h-14 w-14" />
        </div>
        <span className="loading loading-dots loading-md text-primary" />
      </div>
    </div>
  );
}
