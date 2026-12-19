import { ContentError, loadContent } from './lib/content.js';

try {
  const { projects, experience, posts } = loadContent();
  const published = posts.filter(post => post.published).length;
  console.log(`Content is valid: ${projects.length} projects, ${experience.length} experience entries, ${published}/${posts.length} posts published.`);
} catch (error) {
  if (!(error instanceof ContentError)) throw error;
  console.error(error.message);
  process.exitCode = 1;
}
