import { readFileSync, writeFileSync } from 'fs';
import { listPosts, getPost, createPost } from '../lib/ghost.js';
import { htmlToMd, mdToHtml } from '../lib/converters.js';

function generateSlug(filename: string): string {
  const base = filename.replace(/\.md$/, '').replace(/\.markdown$/, '');
  return base.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');
}

interface ListOptions {
  limit?: string;
}

interface GetOptions {
  slug?: string;
  filename?: string;
}

interface PushOptions {
  filename?: string;
  slug?: string;
}

export async function list(ctx: { opts: () => ListOptions }): Promise<void> {
  try {
    const posts = await listPosts(parseInt(ctx.opts().limit || '15', 10));
    console.log(JSON.stringify(posts, null, 2));
  } catch (err) {
    console.error((err as Error).message);
    process.exit(1);
  }
}

export async function get(ctx: { opts: () => GetOptions }): Promise<void> {
  const opts = ctx.opts();

  if (!opts.slug) {
    console.error('Error: --slug is required');
    process.exit(1);
  }

  if (!opts.filename) {
    console.error('Error: --filename is required');
    process.exit(1);
  }

  try {
    const post = await getPost(opts.slug);
    const markdown = htmlToMd(post.html);

    writeFileSync(opts.filename, markdown, 'utf8');

    console.log(JSON.stringify({
      slug: post.slug,
      title: post.title,
      filename: opts.filename,
      success: true
    }));
  } catch (err) {
    console.error((err as Error).message);
    process.exit(1);
  }
}

export async function push(ctx: { opts: () => PushOptions }): Promise<void> {
  const opts = ctx.opts();

  if (!opts.filename) {
    console.error('Error: --filename is required');
    process.exit(1);
  }

  try {
    const markdown = readFileSync(opts.filename, 'utf8');
    const html = mdToHtml(markdown);

    const slug = opts.slug || generateSlug(opts.filename);

    const result = await createPost({
      slug,
      html,
      title: slug.replace(/-/g, ' ').replace(/\b\w/g, c => c.toUpperCase())
    });

    console.log(JSON.stringify({
      slug: result.slug,
      url: result.url,
      id: result.id,
      success: true
    }));
  } catch (err) {
    console.error((err as Error).message);
    process.exit(1);
  }
}