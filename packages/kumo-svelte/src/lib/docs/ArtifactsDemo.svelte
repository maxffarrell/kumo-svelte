<script lang="ts">
  import { Artifacts, type ArtifactsProps, type ArtifactsDiffFile } from '../../blocks/artifacts';
  const repo = { name: 'edge-worker', description: 'A small worker', default_branch: 'main' };
  const files: Record<string,string> = {
    'README.md': '# Edge worker\n\nA small **Cloudflare Worker**.\n\n## Development\nRun locally with Wrangler.',
    'src/index.ts': 'export default {\n  fetch() { return new Response("Hello"); }\n};',
    'data.csv': 'Region,Requests\nLondon,123\nLisbon,98',
    'package.json': '{"name":"edge-worker","private":true}'
  };
  const commit = { hash: '8ab241d', author: { name: 'Alex', email: 'alex@example.com' }, message: 'Update greeting', committedAt: '2026-01-01' };
  const changes: ArtifactsDiffFile[] = [{
    path: 'src/index.ts', status: 'modified', kind: 'text', additions: 1, deletions: 1, patch: '',
    oldFile: { contents: files['src/index.ts'].replace('Hello','Welcome') },
    newFile: { contents: files['src/index.ts'] }
  }];
  const loaders: ArtifactsProps = {
    repos: async ({query}) => ({items: repo.name.includes(query) ? [repo] : []}),
    repo: async () => repo,
    refs: async () => ({ defaultBranch: 'main', branches: ['main','feature'].map(name => ({ name, hash: commit.hash })), tags: [] }),
    paths: async () => Object.keys(files),
    tree: async ({path}) => path ? [{name:'index.ts',type:'blob'}] : [
      {name:'src',type:'tree'}, {name:'README.md',type:'blob'}, {name:'data.csv',type:'blob'}, {name:'package.json',type:'blob'}
    ],
    file: async ({path}) => ({path, file: {contents:files[path]}}),
    commits: async () => ({items:[commit]}),
    commit: async () => ({commit}),
    commitDiff: async () => ({commit, files:changes}),
    compare: async () => ({base:commit,head:commit,files:changes}),
    tokens: async () => ({items:[]})
  };
</script>
<Artifacts {...loaders} defaultLocation={{repo:repo.name}} />
