export const prerender = true;

const pages = import.meta.glob<string>('../**/+page.md', {
  query: '?raw', import: 'default', eager: true
});

export function GET() {
  const content = Object.entries(pages).sort(([a], [b]) => a.localeCompare(b)).map(([path, text]) => {
    const slug = path.slice(2, -'/+page.md'.length);
    return `# ${slug}\n\n${text.trim()}`;
  });
  return new Response(content.join('\n\n'), { headers: { 'content-type': 'text/plain; charset=utf-8' } });
}
