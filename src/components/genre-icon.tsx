import {
  Feather,
  BookOpen,
  FileText,
  Library,
  Sparkles,
  Bird,
  Sun,
  Drama,
  Mic,
  Smile,
  Landmark,
  Layers,
} from "lucide-react";

export function GenreIcon({
  iconKey,
  className = "h-5 w-5",
}: {
  iconKey: string;
  className?: string;
}) {
  switch (iconKey) {
    case "feather":
      return <Feather className={className} />;
    case "book-open":
      return <BookOpen className={className} />;
    case "file-text":
      return <FileText className={className} />;
    case "library":
      return <Library className={className} />;
    case "sparkles":
      return <Sparkles className={className} />;
    case "bird":
      return <Bird className={className} />;
    case "sun":
      return <Sun className={className} />;
    case "theater":
      return <Drama className={className} />;
    case "mic":
      return <Mic className={className} />;
    case "smile":
      return <Smile className={className} />;
    case "landmark":
      return <Landmark className={className} />;
    default:
      return <Layers className={className} />;
  }
}
