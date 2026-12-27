import NAVIGATION_LINKS from "@/config/navigationLinks";
import { Code2Icon } from "lucide-react";
import CardItem from "../about/CardItem";

const NavigationAiSnippets = () => {
  const snippetsSection = NAVIGATION_LINKS.find(
    (item) => item.label === "AI Snippets",
  );
  const snippetLinks = snippetsSection?.subNavigationLinks || [];

  return (
    <div className="grid w-[400px] grid-cols-1">
      <div className="flex flex-col gap-4 p-4">
        {snippetLinks.map((item) => (
          <CardItem
            key={item.href}
            href={item.href}
            title={item.label}
            description={item.description || ""}
            icon={item.icon || Code2Icon}
            external={item.href.startsWith("http")}
          />
        ))}
      </div>
    </div>
  );
};

export default NavigationAiSnippets;
