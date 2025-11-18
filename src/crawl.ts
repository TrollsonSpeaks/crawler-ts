import { JSDOM } from 'jsdom';
import { normalizeURL, getURLsFromHTML } from './utils.js';
import type { ExtractedPageData } from './report.js';

async function fetchAndExtractPage(
  baseURL: string,
  currentURL: string,
): Promise<{ links: string[]; pageData: ExtractedPageData } | null> {
  const baseURLObj = new URL(baseURL);
  const currentURLObj = new URL(currentURL);

  // Only crawl pages on the same domain
  if (baseURLObj.hostname !== currentURLObj.hostname) {
    return null;
  }

  console.log(`🔍 Crawling: ${currentURL}`);

  try {
    const resp = await fetch(currentURL);

    if (resp.status >= 400) {
      console.log(`❌ HTTP ${resp.status} on: ${currentURL}`);
      return null;
    }

    const contentType = resp.headers.get('content-type');
    if (!contentType || !contentType.includes('text/html')) {
      console.log(`⚠️  Non-HTML (${contentType}) on: ${currentURL}`);
      return null;
    }

    const htmlBody = await resp.text();
    const dom = new JSDOM(htmlBody);
    const document = dom.window.document;

    // Extract page data
    const h1Element = document.querySelector('h1');
    const h1Text = h1Element ? h1Element.textContent?.trim() || '' : '';

    const paragraphs = Array.from(document.querySelectorAll('p'));
    const firstParagraph = paragraphs.length > 0 ? paragraphs[0].textContent?.trim() || '' : '';

    const links = Array.from(document.querySelectorAll('a[href]'));
    const outgoingLinkUrls = links
      .map(link => {
        const href = link.getAttribute('href');
        if (!href) return null;
        try {
          const absoluteURL = new URL(href, currentURL).href;
          return absoluteURL;
        } catch {
          return null;
        }
      })
      .filter((url): url is string => url !== null);

    const images = Array.from(document.querySelectorAll('img[src]'));
    const imageUrls = images
      .map(img => {
        const src = img.getAttribute('src');
        if (!src) return null;
        try {
          const absoluteURL = new URL(src, currentURL).href;
          return absoluteURL;
        } catch {
          return null;
        }
      })
      .filter((url): url is string => url !== null);

    const pageData: ExtractedPageData = {
      url: currentURL,
      h1: h1Text,
      firstParagraph: firstParagraph,
      outgoingLinkUrls: outgoingLinkUrls,
      imageUrls: imageUrls,
    };

    // Extract links for further crawling
    const nextURLs = getURLsFromHTML(htmlBody, baseURL);

    return { links: nextURLs, pageData };
  } catch (err: unknown) {
    if (err instanceof Error) {
      console.log(`❌ Error: ${err.message} on: ${currentURL}`);
    } else {
      console.log(`❌ Unknown error on: ${currentURL}`);
    }
    return null;
  }
}

export async function crawlSiteAsync(
  baseURL: string,
  maxConcurrency: number,
  maxPages: number,
): Promise<{ pages: Record<string, number>; pageData: Record<string, ExtractedPageData> }> {
  console.log(`🚀 Starting crawl of ${baseURL}`);
  console.log(`⚙️  Max concurrency: ${maxConcurrency}, Max pages: ${maxPages}`);
  console.log('');

  const pages: Record<string, number> = {};
  const pageData: Record<string, ExtractedPageData> = {};
  const queue: string[] = [baseURL];
  const visited = new Set<string>([normalizeURL(baseURL)]);
  const activePromises = new Set<Promise<void>>();

  const crawlURL = async (url: string): Promise<void> => {
    const normalizedURL = normalizeURL(url);
    
    try {
      const result = await fetchAndExtractPage(baseURL, url);
      
      if (result) {
        // Store the page data
        pages[normalizedURL] = 1;
        pageData[normalizedURL] = result.pageData;

        // Add new URLs to queue if we haven't hit the limit
        if (Object.keys(pages).length < maxPages) {
          for (const link of result.links) {
            const normalizedLink = normalizeURL(link);
            if (!visited.has(normalizedLink)) {
              visited.add(normalizedLink);
              queue.push(link);
            }
          }
        }
      }
    } catch (err) {
      console.error(`❌ Error crawling ${url}:`, err);
    }
  };

  // Main crawl loop
  while (queue.length > 0 || activePromises.size > 0) {
    // Start new tasks up to maxConcurrency
    while (
      queue.length > 0 &&
      activePromises.size < maxConcurrency &&
      Object.keys(pages).length < maxPages
    ) {
      const currentURL = queue.shift();
      if (!currentURL) continue;

      const normalizedURL = normalizeURL(currentURL);

      // Skip if already crawled
      if (pages[normalizedURL]) {
        continue;
      }

      // Start crawling this URL
      const promise = crawlURL(currentURL).finally(() => {
        activePromises.delete(promise);
      });
      
      activePromises.add(promise);
    }

    // Check if we've hit the page limit
    if (Object.keys(pages).length >= maxPages) {
      console.log('');
      console.log(`⚠️  Reached maximum of ${maxPages} pages`);
      break;
    }

    // If we have active promises but no more URLs in queue, wait for one to complete
    if (activePromises.size > 0) {
      await Promise.race(activePromises);
    }

    // Small delay to prevent tight loop
    if (queue.length === 0 && activePromises.size > 0) {
      await new Promise(resolve => setTimeout(resolve, 10));
    }
  }

  // Wait for all remaining tasks to complete
  if (activePromises.size > 0) {
    console.log('');
    console.log('⏳ Waiting for remaining tasks to complete...');
    await Promise.all(activePromises);
  }

  console.log('');
  console.log('✅ Crawl complete');
  return { pages, pageData };
}

// Legacy function - kept for backward compatibility
export async function crawlPage(
  baseURL: string,
  currentURL: string,
  pages: Record<string, number>,
  pageData: Record<string, ExtractedPageData>,
): Promise<Record<string, number>> {
  const baseURLObj = new URL(baseURL);
  const currentURLObj = new URL(currentURL);

  if (baseURLObj.hostname !== currentURLObj.hostname) {
    return pages;
  }

  const normalizedCurrentURL = normalizeURL(currentURL);
  if (pages[normalizedCurrentURL] > 0) {
    pages[normalizedCurrentURL]++;
    return pages;
  }

  pages[normalizedCurrentURL] = 1;

  console.log(`Crawling: ${currentURL}`);

  try {
    const resp = await fetch(currentURL);

    if (resp.status >= 400) {
      console.log(`Error in fetch with status code: ${resp.status} on page: ${currentURL}`);
      return pages;
    }

    const contentType = resp.headers.get('content-type');
    if (!contentType || !contentType.includes('text/html')) {
      console.log(`Non-HTML response, content type: ${contentType}, on page: ${currentURL}`);
      return pages;
    }

    const htmlBody = await resp.text();
    const dom = new JSDOM(htmlBody);
    const document = dom.window.document;

    // Extract page data
    const h1Element = document.querySelector('h1');
    const h1Text = h1Element ? h1Element.textContent?.trim() || '' : '';

    const paragraphs = Array.from(document.querySelectorAll('p'));
    const firstParagraph = paragraphs.length > 0 ? paragraphs[0].textContent?.trim() || '' : '';

    const links = Array.from(document.querySelectorAll('a[href]'));
    const outgoingLinkUrls = links
      .map(link => {
        const href = link.getAttribute('href');
        if (!href) return null;
        try {
          const absoluteURL = new URL(href, currentURL).href;
          return absoluteURL;
        } catch {
          return null;
        }
      })
      .filter((url): url is string => url !== null);

    const images = Array.from(document.querySelectorAll('img[src]'));
    const imageUrls = images
      .map(img => {
        const src = img.getAttribute('src');
        if (!src) return null;
        try {
          const absoluteURL = new URL(src, currentURL).href;
          return absoluteURL;
        } catch {
          return null;
        }
      })
      .filter((url): url is string => url !== null);

    // Store extracted data
    pageData[normalizedCurrentURL] = {
      url: currentURL,
      h1: h1Text,
      firstParagraph: firstParagraph,
      outgoingLinkUrls: outgoingLinkUrls,
      imageUrls: imageUrls,
    };

    const nextURLs = getURLsFromHTML(htmlBody, baseURL);

    for (const nextURL of nextURLs) {
      pages = await crawlPage(baseURL, nextURL, pages, pageData);
    }
  } catch (err: unknown) {
    if (err instanceof Error) {
      console.log(`Error in fetch: ${err.message}, on page: ${currentURL}`);
    } else {
      console.log(`Unknown error on page: ${currentURL}`);
    }
  }

  return pages;
}
