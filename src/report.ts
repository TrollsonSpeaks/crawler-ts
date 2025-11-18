import * as fs from "node:fs";
import * as path from "node:path";

export interface ExtractedPageData {
  url: string;
  h1: string;
  firstParagraph: string;
  outgoingLinkUrls: string[];
  imageUrls: string[];
}

function csvEscape(field: string): string {
  const str = field ?? "";
  const needsQuoting = /[",\n]/.test(str);
  const escaped = str.replace(/"/g, '""');
  return needsQuoting ? `"${escaped}"` : escaped;
}

export function writeCSVReport(
  pageData: Record<string, ExtractedPageData>,
  filename = "report.csv",
): void {
  const headers = ["page_url", "h1", "first_paragraph", "outgoing_link_urls", "image_urls"];
  const rows: string[] = [headers.join(",")];

  for (const page of Object.values(pageData)) {
    const row = [
      csvEscape(page.url),
      csvEscape(page.h1),
      csvEscape(page.firstParagraph),
      csvEscape(page.outgoingLinkUrls.join(";")),
      csvEscape(page.imageUrls.join(";")),
    ];
    rows.push(row.join(","));
  }

  const csvContent = rows.join("\n");
  const filePath = path.resolve(process.cwd(), filename);
  
  fs.writeFileSync(filePath, csvContent, "utf-8");
  
  console.log(`📄 CSV report written to: ${filePath}`);
}

export function printReport(pages: Record<string, number>): void {
  console.log('');
  console.log('📄 Pages crawled:');
  console.log('');

  const sortedPages = sortPages(pages);

  for (const [url, count] of sortedPages) {
    console.log(`Found ${count} internal links to ${url}`);
  }

  console.log('');
  console.log(`✅ Total unique pages: ${sortedPages.length}`);
}

export function sortPages(pages: Record<string, number>): [string, number][] {
  const pagesArray = Object.entries(pages);
  
  pagesArray.sort((a, b) => {
    if (b[1] === a[1]) {
      return a[0].localeCompare(b[0]);
    }
    return b[1] - a[1];
  });

  return pagesArray;
}
