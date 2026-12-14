import Link from "next/link";

/* wrap-anywhere: a long unbroken label (the email address) breaks onto a
   second line instead of pushing the page wider than the phone. */
const CLS = "wrap-anywhere text-[rgb(254,254,254)] transition-opacity hover:opacity-60";

export default function FooterCol({
  title,
  links,
  className = "",
}: {
  title: string;
  links: [string, string][];
  className?: string;
}) {
  return (
    <div className={`flex min-w-0 flex-col gap-6 lg:gap-8 ${className}`}>
      <div className="text-base font-semibold text-[rgb(254,254,254)]">{title}</div>
      <div className="flex flex-col gap-5">
        {/* Site routes go through Link for client-side navigation; socials and
            mailto stay plain anchors. */}
        {links.map(([label, href]) =>
          href.startsWith("/") ? (
            <Link key={label} href={href} className={CLS}>
              {label}
            </Link>
          ) : (
            <a key={label} href={href} className={CLS}>
              {label}
            </a>
          ),
        )}
      </div>
    </div>
  );
}
