import { runMigration } from "./engine/run";
import type { Diagnostic, MigrationReport } from "./engine/types";

export const CMS_MIGRATION_EXAMPLE_XML = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0"
  xmlns:excerpt="http://wordpress.org/export/1.2/excerpt/"
  xmlns:content="http://purl.org/rss/1.0/modules/content/"
  xmlns:dc="http://purl.org/dc/elements/1.1/"
  xmlns:wp="http://wordpress.org/export/1.2/">
  <channel>
    <title>Example archive</title>
    <wp:wxr_version>1.2</wp:wxr_version>
    <item>
      <title>Choosing a headless CMS without losing the archive</title>
      <link>https://example.com/2024/choosing-a-headless-cms/</link>
      <dc:creator><![CDATA[Matt]]></dc:creator>
      <pubDate>Tue, 12 Mar 2024 09:00:00 +0000</pubDate>
      <content:encoded><![CDATA[
        <!-- wp:paragraph -->
        <p>Moving a site to a headless CMS starts with the content, not the framework.</p>
        <!-- /wp:paragraph -->
        <!-- wp:heading -->
        <h2>Keep the archive useful</h2>
        <!-- /wp:heading -->
        <p>Keep the source export. Review the <a href="/services">migration services</a> when the application also needs to change.</p>
        <figure><img src="https://cdn.example.com/archive-cover.jpg" alt="A content archive ready to move"></figure>
        <p>[caption]Legacy shortcode copy stays literal.[/caption]</p>
      ]]></content:encoded>
      <wp:post_id>42</wp:post_id>
      <wp:post_date_gmt>2024-03-12 09:00:00</wp:post_date_gmt>
      <wp:post_name>choosing-a-headless-cms</wp:post_name>
      <wp:status>publish</wp:status>
      <wp:post_type>post</wp:post_type>
      <wp:postmeta>
        <wp:meta_key>_yoast_wpseo_metadesc</wp:meta_key>
        <wp:meta_value>A practical checklist for moving a WordPress archive into structured content.</wp:meta_value>
      </wp:postmeta>
      <wp:postmeta>
        <wp:meta_key>reading_time</wp:meta_key>
        <wp:meta_value>5 minutes</wp:meta_value>
      </wp:postmeta>
      <category domain="category" nicename="migration"><![CDATA[Migration]]></category>
      <category domain="post_tag" nicename="nextjs"><![CDATA[Next.js]]></category>
      <category domain="post_tag" nicename="wordpress"><![CDATA[WordPress]]></category>
    </item>
  </channel>
</rss>`;

export interface CmsMigrationExample {
  source: string;
  sourceLabel: string;
  outputPath: string;
  output: string;
  counts: MigrationReport["counts"];
  diagnostics: Diagnostic[];
  redirects: Array<{ source: string; destination: string; status: 301 }>;
}

let cached: Promise<CmsMigrationExample> | undefined;

async function buildExample(): Promise<CmsMigrationExample> {
  const result = await runMigration(
    {
      source: "wordpress-wxr",
      fileName: "wordpress-example.xml",
      bytes: new TextEncoder().encode(CMS_MIGRATION_EXAMPLE_XML),
    },
    { collection: "posts", postUrlPrefix: "/blog" },
  );
  const file = result.files.find((item) => item.path.startsWith("content/"));
  if (!file) {
    throw new Error("The CMS migration example did not produce a content file.");
  }
  return {
    source: CMS_MIGRATION_EXAMPLE_XML,
    sourceLabel: result.sourceLabel,
    outputPath: file.path,
    output: file.content,
    counts: result.report.counts,
    diagnostics: result.report.diagnostics,
    redirects: result.redirects,
  };
}

export function getCmsMigrationExample(): Promise<CmsMigrationExample> {
  cached ??= buildExample();
  return cached;
}
