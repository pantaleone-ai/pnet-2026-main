import NAVIGATION_LINKS from "@/config/navigationLinks";
import { RssIcon } from "lucide-react";

import CardItem from "../about/CardItem";

const NavigationBlog = () => {
  const blogSection = NAVIGATION_LINKS.find((item) => item.label === "Blog");
  const blogLinks = blogSection?.subNavigationLinks || [];

  return (
    <div className="grid w-[400px] grid-cols-1">
      <div className="flex flex-col gap-4 p-4">
        {blogLinks.map((item) => (
          <CardItem
            key={item.href}
            href={item.href}
            title={item.label}
            description={item.description || ""}
            icon={item.icon || RssIcon}
            external={item.href.startsWith("http")}
          />
        ))}
      </div>
    </div>
  );
};

export default NavigationBlog;
