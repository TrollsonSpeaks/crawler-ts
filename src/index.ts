import { crawlSiteAsync } from './crawl.js';
import { writeCSVReport } from './report.js';

async function main() {
  const args = process.argv.slice(2);

  if (args.length < 1) {
    console.error('❌ Error: No URL provided');
    console.log('Usage: npm run start <URL> [maxConcurrency] [maxPages]');
    console.log('Example: npm run start https://example.com 3 10');
    process.exit(1);
  }

  const baseURL = args[0];
  const maxConcurrency = args[1] ? parseInt(args[1], 10) : 3;
  const maxPages = args[2] ? parseInt(args[2], 10) : 50;

  if (isNaN(maxConcurrency) || maxConcurrency < 1) {
    console.error('❌ Error: maxConcurrency must be a positive number');
    process.exit(1);
  }

  if (isNaN(maxPages) || maxPages < 1) {
    console.error('❌ Error: maxPages must be a positive number');
    process.exit(1);
  }

  console.log(`🌐 Starting crawl of: ${baseURL}`);
  console.log(`⚙️  Settings: maxConcurrency=${maxConcurrency}, maxPages=${maxPages}`);
  console.log('');

  try {
    const result = await crawlSiteAsync(baseURL, maxConcurrency, maxPages);
    
    console.log('DEBUG: result =', result);
    console.log('DEBUG: result.pages =', result?.pages);
    console.log('DEBUG: result.pageData =', result?.pageData);
    
    if (!result || !result.pages || !result.pageData) {
      console.error('❌ Error: Crawler returned invalid data');
      process.exit(1);
    }

    const { pages, pageData } = result;
    
    console.log('');
    console.log('='.repeat(60));
    console.log('📊 CRAWL SUMMARY');
    console.log('='.repeat(60));
    console.log(`✅ Total pages crawled: ${Object.keys(pages).length}`);
    console.log(`✅ Total page data extracted: ${Object.keys(pageData).length}`);
    console.log('');

    // Write CSV report
    writeCSVReport(pageData);
    
    console.log('');
    console.log('🎉 Crawl complete!');
  } catch (error) {
    if (error instanceof Error) {
      console.error(`❌ Error during crawl: ${error.message}`);
      console.error(error.stack);
    } else {
      console.error('❌ Unknown error during crawl');
    }
    process.exit(1);
  }
}

main();
