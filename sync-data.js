// NightBefore Automatic Curriculum Synchronizer
// Reads pure Markdown from subjects/ and compiles to offline-safe Zero-CORS data/*.js scripts.
const fs = require('fs');
const path = require('path');

const subjectsDir = path.join(__dirname, 'subjects');
const dataDir = path.join(__dirname, 'data');

if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

// Map filenames to subject keys
const subjectMap = {
  'java-prep.md': 'java',
  'python-prep.md': 'python',
  'cpp-prep.md': 'cpp',
  'php-prep.md': 'php',
  'os-prep.md': 'os',
  'networking-prep.md': 'networking',
  'sql-prep.md': 'sql',
  'postgres-prep.md': 'postgres',
  'mysql-prep.md': 'mysql',
  'mongodb-prep.md': 'mongodb',
  'dsa-prep.md': 'dsa',
  'dsa-code-python-prep.md': 'dsa-code-python',
  'dsa-code-cpp-prep.md': 'dsa-code-cpp',
  'dsa-code-java-prep.md': 'dsa-code-java',
  'dsa-code-js-prep.md': 'dsa-code-js',
  'dsa-algo-python-prep.md': 'dsa-algo-python',
  'dsa-algo-cpp-prep.md': 'dsa-algo-cpp',
  'dsa-algo-js-prep.md': 'dsa-algo-js',
  'dsa-algo-java-prep.md': 'dsa-algo-java',
  'git-prep.md': 'git',
  'docker-prep.md': 'docker',
  'k8s-prep.md': 'k8s',
  'postman-prep.md': 'postman',
  'js-ts-prep.md': 'js-ts',
  'html-css-prep.md': 'html-css',
  'react-prep.md': 'react',
  'nextjs-prep.md': 'nextjs',
  'vue-prep.md': 'vue',
  'node-prep.md': 'node',
  'django-prep.md': 'django',
  'numpy-prep.md': 'numpy',
  'pandas-prep.md': 'pandas',
  'viz-prep.md': 'viz',
  'sklearn-prep.md': 'sklearn',
  'tensorflow-prep.md': 'tensorflow',
  'rag-prep.md': 'rag',
  'langchain-prep.md': 'langchain',
  'langgraph-prep.md': 'langgraph',
  'langsmith-prep.md': 'langsmith',
  'hld-prep.md': 'hld',
  'lld-prep.md': 'lld'
};

console.log('🌙 NightBefore: Syncing subjects/ -> data/*.js ...');

Object.entries(subjectMap).forEach(([file, key]) => {
  const filePath = path.join(subjectsDir, file);
  if (!fs.existsSync(filePath)) return;

  const rawMd = fs.readFileSync(filePath, 'utf8');
  // Safe JS template escaping
  const escaped = rawMd
    .replace(/\\/g, '\\\\')
    .replace(/`/g, '\\`')
    .replace(/\$\{/g, '\\${');

  const jsContent = `// Auto-generated from subjects/${file} - 100% Offline Zero-CORS safe
window.SYNAPSE_DATA = window.SYNAPSE_DATA || {};
window.SYNAPSE_DATA['${key}'] = \`${escaped}\`;
`;

  const targetPath = path.join(dataDir, `${key}.js`);
  fs.writeFileSync(targetPath, jsContent, 'utf8');
  console.log(`  ✓ Synced ${file} -> data/${key}.js (${(jsContent.length / 1024).toFixed(1)} KB)`);
});

console.log('✨ All subjects synchronized successfully!');
