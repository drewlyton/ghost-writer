interface PostOutput {
  id: string;
  title: string;
  slug: string;
  status: string;
  updated_at: string;
}

interface PostDetail extends PostOutput {
  html: string;
}

interface CreatedPost {
  id: string;
  slug: string;
  url: string;
}

function getClient(): any {
  const url = process.env.GHOST_URL;
  const key = process.env.GHOST_ADMIN_API_KEY;

  if (!url || !key) {
    throw new Error('Missing GHOST_URL or GHOST_ADMIN_API_KEY environment variables');
  }

  const GhostAdminAPI = require('@tryghost/admin-api');
  return new GhostAdminAPI({
    url,
    key,
    version: 'v5.0'
  });
}

export async function listPosts(limit = 15): Promise<PostOutput[]> {
  const ghost = getClient();
  const result = await ghost.posts.browse({ limit, order: 'updated_at desc' });
  return result.map((post: any) => ({
    id: post.id,
    title: post.title,
    slug: post.slug,
    status: post.status,
    updated_at: post.updated_at
  }));
}

export async function getPost(slug: string): Promise<PostDetail> {
  const ghost = getClient();
  const post = await ghost.posts.read({ slug }, { formats: 'html' });
  return {
    id: post.id,
    title: post.title,
    slug: post.slug,
    html: post.html ?? '',
    status: post.status,
    updated_at: post.updated_at
  };
}

export async function createPost(params: { slug: string; html: string; title: string }): Promise<CreatedPost> {
  const ghost = getClient();
  const post = await ghost.posts.add({
    slug: params.slug,
    html: params.html,
    title: params.title
  }, { source: 'html' });
  return {
    id: post.id,
    slug: post.slug,
    url: post.url ?? ''
  };
}