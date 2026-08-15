const destinations = [
  { id: "membership", label: "Membership", href: "/" },
  { id: "done4u", label: "Done4U", href: "/done-for-you" },
  { id: "masterminds", label: "Masterminds", href: "/masterminds" },
] as const;

export default function ProductNav({
  current,
}: {
  current: (typeof destinations)[number]["id"];
}) {
  return (
    <nav className="product-nav" aria-label="ECOM SA services">
      {destinations.map((destination) => (
        <a
          key={destination.id}
          href={destination.href}
          aria-current={current === destination.id ? "page" : undefined}
        >
          {destination.label}
        </a>
      ))}
    </nav>
  );
}
