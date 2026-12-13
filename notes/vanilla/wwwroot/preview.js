import { connectDesktopClient, defineEndpoint } from './netwiv-desktop.js';
const client = await connectDesktopClient();
try {
  const text = await client.invoke(defineEndpoint('notes.readPreview'), '');
  const [lang, theme, title, ...lines] = text.split('\n');
  document.documentElement.lang = lang;
  document.body.dataset.theme = theme;
  document.querySelector('small').textContent = lang === 'ko' ? '읽기 전용' : 'READ ONLY';
  document.querySelector('h1').textContent = title;
  document.querySelector('p').textContent = lines.join('\n');
} finally { client.dispose(); }