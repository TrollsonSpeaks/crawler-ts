import { expect, test } from 'vitest';
import { normalizeURL, getH1FromHTML, getFirstParagraphFromHTML, getURLsFromHTML, getImagesFromHTML, extractPageData, type ExtractedPageData } from './crawl';

// normalizeURL tests

test('normalizeURL removes protocol', () => {
	const input = 'https://blog.boot.dev/path';
	const actual = normalizeURL(input);
	const expected = 'blog.boot.dev/path';
	expect(actual).toBe(expected);
});

test('normalizeURL removes trailing slash', () => {
	const input = 'https://blog.boot.dev/path/';
	const actual = normalizeURL(input);
	const expected = 'blog.boot.dev/path';
	expect(actual).toBe(expected);
});

test ('normalizeURL handles http protocol', () => {
	const input = 'https://blog.boot.dev/path';
	const actual = normalizeURL(input);
	const expected = 'blog.boot.dev/path';
	expect(actual).toBe(expected);
});

test('normalizeURL converts to lowercase', () => {
	const input = 'https://BLOG.BOOT.DEV/PATH';
	const actual = normalizeURL(input);
	const expected = 'blog.boot.dev/path';
	expect(actual).toBe(expected);
});

test('normalizeURL handles root path', () => {
	const input = 'https://blog.boot.dev';
	const actual = normalizeURL(input);
	const expected = 'blog.boot.dev';
	expect(actual).toBe(expected);
});

// getH1FromHTML tests

test('geH1FromHTML extract h1 text', () => {
	const inputBody = '<html><body><h1>Test Title</h1></body></html>';
	const actual = getH1FromHTML(inputBody);
	const expected = 'Test Title';
	expect(actual).toEqual(expected);
});

test('getH1FromHTML returns empty string when no h1', () => {
	const inputBody = '<html><body><p>No heading here</p></body></html>';
	const actual = getH1FromHTML(inputBody);
	const expected = '';
	expect(actual).toEqual(expected);
});

test('getH1FromHTML handles multiple h1 tags', () => {
	const inputBody = '<html><body><h1>First Title</h1><h1>Second Title</h1></body></html>';
	const actual = getH1FromHTML(inputBody);
	const expected = 'First Title';
	expect(actual).toEqual(expected);
});

// getFirstParagraphFromHTML tests

test('getFirstParagraphFromHTML extracts first paragraph', () => {
	const inputBody = '<html><body><p>First paragraph.</p><p>Second paragraph.</p></body></html>';
	const actual = getFirstParagraphFromHTML(inputBody);
	const expected = 'First paragraph.';
	expect(actual).toEqual(expected);
});

test('getFirstParagraphFromHTML prioritizes main tag', () => {
	const inputBody = `
	  <html><body>
	    <p>Outside paragraph.</p>
	    <main>
	      <p>Main paragraph.</p>
	    </main>
	  </body></html>
	`;
	const actual = getFirstParagraphFromHTML(inputBody);
	const expected = 'Main paragraph.';
	expect(actual).toEqual(expected);
});

test('getFirstParagraphFromHTML returns empty string when no paragraph', () => {
	const inputBody = '<html><body><h1>Only a heading</h1></body></html>';
	const actual = getFirstParagraphFromHTML(inputBody);
	const expected = '';
	expect(actual).toEqual(expected);
});

test('getFirstParagraphFromHTML falls back when no main tag', () => {
	const inputBody = '<html><body><p>Regular paragraph.</p></body></html>';
	const actual = getFirstParagraphFromHTML(inputBody);
	const expected = 'Regular paragraph.';
	expect(actual).toEqual(expected);
});

// getURLsFromHTML tests

test('getURLsFromHTML absolute', () => {
	const inputURL = 'https://blog.boot.dev';
	const inputBody = '<html><body><a href="https://blog.boot.dev"><span>Boot.dev</span></a></body></html>';

	const actual = getURLsFromHTML(inputBody, inputURL);
	const expected = ['https://blog.boot.dev'];

	expect(actual).toEqual(expected);
});

test('getURLsFromHTML relative', () => {
	const inputURL = 'https://blog.boot.dev';
	const inputBody = '<html><body><a href="/path/to/page">Link</a></body></html>';

	const actual = getURLsFromHTML(inputBody, inputURL);
	const expected = ['https://blog.boot.dev/path/to/page'];

	expect(actual).toEqual(expected);
});

test('getURLsFromHTML multiple links', () => {
	const inputURL = 'https://blog.boot.dev';
	const inputBody = `
	  <html><body>
	    <a href="/path1">Link 1</a>
	    <a href="https://blog.boot.dev/path2">Link 2</a>
	    <a href="/path3">Link 3</a>
	  </body></html>
    `;

    const actual = getURLsFromHTML(inputBody, inputURL);
    const expected = [
    	'https://blog.boot.dev/path1',
    	'https://blog.boot.dev/path2',
    	'https://blog.boot.dev/path3'
    ];

    expect(actual).toEqual(expected);
});

test('getURLsFromHTML handles missing href', () => {
	const inputURL = 'https://blog.boot.dev';
	const inputBody = '<html><body><a>No href here</a><a href="/valid">Valid</a></body></html>';

	const actual = getURLsFromHTML(inputBody, inputURL);
	const expected = ['https://blog.boot.dev/valid'];

	expect(actual).toEqual(expected);
});

// getImagesFromHTML tests

test('getImagesFromHTML relative', () => {
	const inputURL = 'https://blog.boot.dev';
	const inputBody = '<html><body><img src="/logo.png" alt="Logo"></body></html>';

	const actual = getImagesFromHTML(inputBody, inputURL);
	const expected = ['https://blog.boot.dev/logo.png'];

	expect(actual).toEqual(expected);
});

test('getImagesFromHTML absolute', () => {
	const inputURL = 'https://blog.boot.dev';
	const inputBody = '<html><body><img src="https://blog.boot.dev/image.jpg" alt="Image"></body></html>';

	const actual = getImagesFromHTML(inputBody, inputURL);
	const expected = ['https://blog.boot.dev/image.jpg'];

	expect(actual).toEqual(expected);
});

test('getImagesFromHTML multiple images', () => {
	const inputURL = 'https://blog.boot.dev';
	const inputBody = `
	  <html><body>
	    <img src="/img1.png" alt="Image 1">
	    <img src="https://blog.boot.dev/img2.jpg" alt="Image 2">
	    <img src="/img3.gif" alt="Image 3">
	  </body></html>
	`;

	const actual = getImagesFromHTML(inputBody, inputURL);
	const expected = [
		'https://blog.boot.dev/img1.png',
		'https://blog.boot.dev/img2.jpg',
		'https://blog.boot.dev/img3.gif'
	];

	expect(actual).toEqual(expected);
});

test('getImagesFromHTML handles missing src', () => {
	const inputURL = 'https://blog.boot.dev';
	const inputBody = '<html><body><img alt="No src"><img src="/valid.png" alt="Valid"></body></html>';

	const actual = getImagesFromHTML(inputBody, inputURL);
	const expected = ['https://blog.boot.dev/valid.png'];

	expect(actual).toEqual(expected);
});

// extractPageData tests

test('extractPageData basic', () => {
  const inputURL = 'https://blog.boot.dev';
  const inputBody = `
    <html>
      <body>
        <h1>Test Title</h1>
        <p>This is the first paragraph.</p>
        <img src="/image1.jpg" alt="Image 1">
        <a href="/link1">Link 1</a>
      </body>
    </html>
  `;

  const actual = extractPageData(inputBody, inputURL);
  const expected = {
    url: 'https://blog.boot.dev',
    title: 'Test Title',
    description: 'This is the first paragraph.',
    images: ['https://blog.boot.dev/image1.jpg'],
  };

  expect(actual).toEqual(expected);
});

test('extractPageData with multiple elements', () => {
  const inputURL = 'https://example.com';
  const inputBody = `
    <html>
      <body>
        <h1>Main Heading</h1>
        <p>First paragraph here.</p>
        <p>Second paragraph here.</p>
        <img src="/img1.png" alt="Image 1">
        <img src="/img2.jpg" alt="Image 2">
        <a href="/page1">Page 1</a>
        <a href="/page2">Page 2</a>
        <a href="/page3">Page 3</a>
      </body>
    </html>
  `;

  const actual = extractPageData(inputBody, inputURL);
  const expected = {
    url: 'https://example.com',
    title: 'Main Heading',
    description: 'First paragraph here.',
    images: [
      'https://example.com/img1.png',
      'https://example.com/img2.jpg',
    ],
  };

  expect(actual).toEqual(expected);
});

test('extractPageData with missing elements', () => {
  const inputURL = 'https://test.com';
  const inputBody = `
    <html>
      <body>
        <div>Just a div, no h1, p, img, or links</div>
      </body>
    </html>
  `;

  const actual = extractPageData(inputBody, inputURL);
  const expected = {
    url: 'https://test.com',
    title: '',
    description: '',
    images: [],
  };

  expect(actual).toEqual(expected);
});

test('extractPageData with main tag priority', () => {
  const inputURL = 'https://blog.boot.dev';
  const inputBody = `
    <html>
      <body>
        <h1>Page Title</h1>
        <p>Header paragraph.</p>
        <main>
          <p>Main paragraph.</p>
          <img src="/logo.png" alt="Logo">
          <a href="/main-link">Main Link</a>
        </main>
        <footer>
          <p>Footer paragraph.</p>
          <a href="/footer-link">Footer Link</a>
        </footer>
      </body>
    </html>
  `;

  const actual = extractPageData(inputBody, inputURL);
  const expected = {
    url: 'https://blog.boot.dev',
    title: 'Page Title',
    description: 'Main paragraph.',
    images: ['https://blog.boot.dev/logo.png'],
  };

  expect(actual).toEqual(expected);
});
