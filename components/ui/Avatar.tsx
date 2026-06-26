import { clsx } from "clsx";

interface AvatarProps {
  src?: string | null;
  name?: string;
  size?: "xs" | "sm" | "md" | "lg" | "xl";
  className?: string;
  online?: boolean;
}

const sizes = {
  xs: "w-6 h-6 text-xs",
  sm: "w-8 h-8 text-xs",
  md: "w-10 h-10 text-sm",
  lg: "w-12 h-12 text-base",
  xl: "w-16 h-16 text-xl",
};

function getInitials(name?: string): string {
  if (!name) return "?";
  return name.split(" ").map((n) => n[0]).join("").toUpperCase().slice(0, 2);
}

function getColor(name?: string): string {
  const colors = [
    "from-purple-600 to-indigo-600",
    "from-cyan-500 to-blue-600",
    "from-pink-500 to-rose-600",
    "from-amber-500 to-orange-600",
    "from-emerald-500 to-teal-600",
    "from-violet-500 to-purple-600",
  ];
  if (!name) return colors[0];
  const idx = name.charCodeAt(0) % colors.length;
  return colors[idx];
}

export default function Avatar({ src, name, size = "md", className, online }: AvatarProps) {
  return (
    <div className={clsx("relative shrink-0", className)}>
      <div className={clsx("rounded-full overflow-hidden ring-2 ring-bg-border", sizes[size])}>
        {src ? (
          <img src={src} alt={name || "avatar"} className="w-full h-full object-cover" />
        ) : (
          <div className={clsx("w-full h-full bg-gradient-to-br flex items-center justify-center font-semibold text-white", getColor(name))}>
            {getInitials(name)}
          </div>
        )}
      </div>
      {online && (
        <span className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-accent-green rounded-full ring-2 ring-bg" />
      )}
    </div>
  );
}
