import Image from "next/image";

/** The supplied agency logo, with the existing official symbol for compact spaces. */
export function AgencyBrand({ compact = false, className = "" }: { compact?: boolean; className?: string }) {
  return <span className={`agency-brand ${compact ? "agency-brand-compact" : "agency-brand-full"} ${className}`}>
    <Image src={compact ? "/earlybird-vacations-mark.png" : "/earlybird-vacations-logo.png"}
      alt="Early Bird Vacations" width={compact ? 44 : 240} height={compact ? 37 : 80}
      sizes={compact ? "44px" : "(max-width: 760px) 200px, 240px"} />
  </span>;
}
