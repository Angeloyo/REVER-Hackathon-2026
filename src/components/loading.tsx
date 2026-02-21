import Image from "next/image";

export function Loading() {
  return (
    <div
      className="h-screen w-screen flex items-center justify-center"
      style={{ backgroundColor: "#000D1F" }}
    >
      <Image
        src="/rever-logo-white.svg"
        alt="REVER"
        width={160}
        height={64}
        priority
        className="animate-pulse"
      />
    </div>
  );
}
