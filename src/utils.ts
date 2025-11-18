import { JSDOM } from 'jsdom';

export function normalizeURL(urlString: string): string {
  try {
    const urlObj = new URL(urlString);
    const hostPath = `${urlObj.hostname}${urlObj.pathname}`;
    
    // Remove trailing slash if present
    if (hostPath.endsWith('/') && hostPath.length > 1) {
      return hostPath.slice(0, -1);
    }
    
    return hostPath;
  } catch (error) {
    throw new Error(`Invalid URL: ${urlString}`);
  }
}

export function getURLsFromHTML(htmlBody: string, baseURL: string): string[] {
  const urls: string[] = [];
  const dom = new JSDOM(htmlBody);
  const linkElements = dom.window.document.querySelectorAll('a');

  for (const linkElement of linkElements) {
    const href = linkElement.getAttribute('href');
    
    if (!href) {
      continue;
    }

    try {
      // Convert relative URLs to absolute
      const urlObj = new URL(href, baseURL);
      urls.push(urlObj.href);
    } catch (err) {
      console.log(`Invalid absolute URL: ${href}`);
    }
  }

  return urls;
}
