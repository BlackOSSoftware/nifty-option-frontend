import Image from "next/image";
import logoMark from "@/assets/logo-mark.png";

export function Brand({ className = "" }: { className?: string }) {
  return (
    <div className={`flex items-center gap-2 ${className}`}>
      <Image src={logoMark} alt="" width={40} height={40} className="size-10" />
      <span className="text-lg font-bold tracking-tight">
        Intra<span className="text-primary">Trade</span>
      </span>
    </div>
  );
}
