const STORAGE_KEY = 'zijian-vocabulary-v1';
const seedWords = [
  { id: 'seed-1', word: '漫不經心', phonetic: 'ㄇㄢˋ ㄅㄨˋ ㄐㄧㄥ ㄒㄧㄣ', pos: '副詞', definition: '形容做事隨隨便便，不放在心上。', related: '心不在焉、掉以輕心', example: '他漫不經心地翻著書，沒注意到老師已經走進教室。' },
  { id: 'seed-2', word: '豁然開朗', phonetic: 'ㄏㄨㄛˋ ㄖㄢˊ ㄎㄞ ㄌㄤˇ', pos: '形容詞', definition: '形容由狹窄幽暗突然變得開闊明亮；也比喻對事情忽然明白、領悟。', related: '恍然大悟、茅塞頓開', example: '聽完老師的說明，他對這道難題豁然開朗。' },
  { id: 'seed-3', word: '相得益彰', phonetic: 'ㄒㄧㄤ ㄉㄜˊ ㄧˋ ㄓㄤ', pos: '形容詞', definition: '兩個人或事物互相配合，使彼此的長處更加顯現。', related: '相輔相成、珠聯璧合', example: '古典的木桌搭配簡約花器，兩者相得益彰。' },
  { id: 'seed-4', word: '不言而喻', phonetic: 'ㄅㄨˋ ㄧㄢˊ ㄦˊ ㄩˋ', pos: '形容詞', definition: '不用說明就能明白，形容道理很明顯。', related: '顯而易見、不問可知', example: '他多年來的努力與堅持，成果自然不言而喻。' },
  { id: 'seed-5', word: '韜光養晦', phonetic: 'ㄊㄠ ㄍㄨㄤ ㄧㄤˇ ㄏㄨㄟˋ', pos: '動詞', definition: '隱藏才能，不使外露，等待時機。', related: '藏鋒守拙、養精蓄銳', example: '他選擇暫時韜光養晦，默默累積實力。' },
  { id: 'seed-6', word: '循序漸進', phonetic: 'ㄒㄩㄣˊ ㄒㄩˋ ㄐㄧㄢˋ ㄐㄧㄣˋ', pos: '副詞', definition: '按照一定的順序或步驟逐漸深入、提升。', related: '按部就班、由淺入深', example: '學習古文要循序漸進，先熟悉字詞再理解篇章。' },
  { id: 'seed-7', word: '醍醐灌頂', phonetic: 'ㄊㄧˊ ㄏㄨˊ ㄍㄨㄢˋ ㄉㄧㄥˇ', pos: '形容詞', definition: '比喻灌輸智慧，使人得到啟發，徹底醒悟。', related: '茅塞頓開、當頭棒喝', example: '這番話讓困惑已久的我有如醍醐灌頂。' },
  { id: 'seed-8', word: '舉一反三', phonetic: 'ㄐㄩˇ ㄧ ㄈㄢˇ ㄙㄢ', pos: '動詞', definition: '從一件事情類推而知道其他許多事情。', related: '融會貫通、觸類旁通', example: '掌握了解題原理後，就能舉一反三，應用在其他題目。' }
];

const $ = (selector) => document.querySelector(selector);
const views = { study: $('#study-view'), words: $('#words-view'), editor: $('#editor-view') };
let toastTimer;
let words = loadWords();
let currentIndex = 0;
let knownIds = new Set();

function loadWords() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === null) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(seedWords));
      return [...seedWords];
    }
    const parsed = JSON.parse(saved);
    if (!Array.isArray(parsed) || parsed.some((item) => !item || typeof item.word !== 'string')) {
      throw new Error('字庫資料格式不正確。');
    }
    return parsed;
  } catch (error) {
    console.error('無法讀取本機字庫：', error);
    showToast('無法讀取本機字庫，暫時使用預設字卡。');
    return [...seedWords];
  }
}

function saveWords() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(words));
    return true;
  } catch (error) {
    console.error('無法儲存本機字庫：', error);
    showToast('無法儲存字卡，請確認瀏覽器儲存空間設定。');
    return false;
  }
}

function showToast(message) {
  const toast = $('#toast');
  toast.textContent = message;
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('show'), 2600);
}

function goTo(viewName) {
  Object.entries(views).forEach(([name, view]) => view.classList.toggle('active', name === viewName));
  document.querySelectorAll('.nav-link').forEach((link) => link.classList.toggle('active', link.dataset.view === viewName));
  $('#breadcrumb-current').textContent = { study: '開始學習', words: '我的字庫', editor: '新增單字' }[viewName];
  if (viewName === 'words') renderCollection();
  if (viewName === 'study') renderCard();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function renderStats() {
  $('#word-count').textContent = words.length;
  $('#stat-total').textContent = words.length;
  $('#stat-known').textContent = knownIds.size;
  $('#streak-count').textContent = knownIds.size;
  $('#daily-count').textContent = `本次已記住 ${knownIds.size} 個字`;
  $('#daily-track').style.width = `${Math.min(knownIds.size / 10 * 100, 100)}%`;
  $('#collection-count').textContent = `${words.length} 個字`;
}

function renderCard() {
  renderStats();
  const card = $('#flashcard');
  if (!words.length) {
    card.classList.remove('flipped');
    $('#front-word').textContent = '字庫空空';
    $('#front-phonetic').textContent = '新增一張字卡，開始記憶';
    $('#back-word').textContent = '歡迎開始';
    $('#back-phonetic').textContent = '';
    $('#back-pos').textContent = '字間';
    $('#back-definition').textContent = '將喜歡的字詞收進字庫，從今天開始累積。';
    $('#back-related').textContent = '點選右上角「新增單字」';
    $('#back-example').textContent = '每個字，都值得好好記住。';
    $('#card-position').innerHTML = '00 <i>/</i> 00';
    $('#paper-index').textContent = '00';
    $('#flip-dots').innerHTML = '';
    $('#previous-card').disabled = true;
    $('#next-card').disabled = true;
    return;
  }
  currentIndex = (currentIndex + words.length) % words.length;
  const item = words[currentIndex];
  $('#front-word').textContent = item.word;
  $('#front-phonetic').textContent = item.phonetic || '讀音待補充';
  $('#back-word').textContent = item.word;
  $('#back-phonetic').textContent = item.phonetic || '讀音待補充';
  $('#back-pos').textContent = item.pos || '字詞';
  $('#back-definition').textContent = item.definition || '尚未新增字詞解釋。';
  $('#back-related').textContent = item.related || '尚未新增相關詞語。';
  $('#back-example').textContent = item.example || '尚未新增詞語應用。';
  $('#card-position').innerHTML = `${String(currentIndex + 1).padStart(2, '0')} <i>/</i> ${String(words.length).padStart(2, '0')}`;
  $('#paper-index').textContent = String(currentIndex + 1).padStart(2, '0');
  $('#flip-dots').innerHTML = words.slice(0, Math.min(words.length, 12)).map((_, index) => `<button class="flip-dot${index === currentIndex % 12 ? ' active' : ''}" type="button" data-index="${index}" aria-label="第 ${index + 1} 個單字"></button>`).join('');
  $('#previous-card').disabled = false;
  $('#next-card').disabled = false;
}

function renderCollection() {
  renderStats();
  const query = $('#word-search').value.trim().toLocaleLowerCase();
  const filtered = words.map((item, index) => ({ item, index })).filter(({ item }) =>
    [item.word, item.definition, item.related, item.phonetic, item.pos].some((value) => (value || '').toLocaleLowerCase().includes(query))
  );
  $('#collection-summary').textContent = `顯示 ${filtered.length} / ${words.length}`;
  $('#word-grid').innerHTML = filtered.length ? filtered.map(({ item, index }) => `
    <article class="word-tile">
      <div class="tile-top"><div><div class="tile-word">${escapeHTML(item.word)}</div><div class="tile-phonetic">${escapeHTML(item.phonetic || '尚無注音')}</div></div><span class="tile-pos">${escapeHTML(item.pos || '字詞')}</span></div>
      <p class="tile-definition">${escapeHTML(item.definition || '尚未新增字詞解釋。')}</p>
      <div class="tile-bottom"><span>${knownIds.has(item.id) ? '✓ 已記住' : '國文單字'}</span><div class="tile-actions"><button type="button" data-study="${index}" aria-label="學習${escapeHTML(item.word)}">學習</button><button type="button" data-edit="${index}" aria-label="編輯${escapeHTML(item.word)}">編輯</button><button class="delete-word" type="button" data-delete="${index}" aria-label="刪除${escapeHTML(item.word)}">刪除</button></div></div>
    </article>`).join('') : `<div class="empty-state">${words.length ? '找不到符合的字詞，試試別的關鍵字。' : '還沒有收藏的單字，新增一張字卡開始吧。'}</div>`;
}

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]);
}

function resetForm() {
  $('#word-form').reset();
  $('#edit-id').value = '';
  $('#editor-title').textContent = '收進一個新字。';
  $('#preview-word').textContent = '你的新字';
  $('#preview-phonetic').textContent = '注音會顯示在這裡';
  $('#preview-definition').textContent = '字詞解釋會顯示在這裡。';
  $('#preview-example').textContent = '加入例句，讓記憶更深刻。';
}

function editWord(index) {
  const item = words[index];
  if (!item) return;
  $('#edit-id').value = item.id;
  $('#word-input').value = item.word;
  $('#phonetic-input').value = item.phonetic || '';
  $('#pos-input').value = item.pos || '';
  $('#definition-input').value = item.definition || '';
  $('#related-input').value = item.related || '';
  $('#example-input').value = item.example || '';
  $('#editor-title').textContent = '修改這張字卡。';
  updatePreview();
  goTo('editor');
}

function updatePreview() {
  $('#preview-word').textContent = $('#word-input').value.trim() || '你的新字';
  $('#preview-phonetic').textContent = $('#phonetic-input').value.trim() || '注音會顯示在這裡';
  $('#preview-definition').textContent = $('#definition-input').value.trim() || '字詞解釋會顯示在這裡。';
  $('#preview-example').textContent = $('#example-input').value.trim() || '加入例句，讓記憶更深刻。';
}

function detectPartOfSpeech(text) {
  const match = text.match(/名詞|動詞|形容詞|副詞|代詞|連詞|介詞|成語|熟語/);
  return match ? match[0] : '';
}

function findPronunciation(text) {
  const match = text.match(/(?:注音|讀音|發音)\s*[:：]?\s*([ㄅ-ㄩˊˇˋ˙ㄧㄨㄩㄚ-ㄦ\s]{2,45})/);
  return match ? match[1].trim().replace(/\s+/g, ' ') : '';
}

async function autoFillWord() {
  const word = $('#word-input').value.trim();
  if (!word) {
    showToast('請先輸入一個單字。');
    $('#word-input').focus();
    return;
  }
  const button = $('#auto-fill');
  button.disabled = true;
  button.innerHTML = '<span class="auto-spark">✳</span> 查找中…';
  try {
    const params = new URLSearchParams({ action: 'query', format: 'json', prop: 'extracts', explaintext: '1', redirects: '1', titles: word, origin: '*' });
    params.delete('explaintext');
    params.set('explaintext', '1');
    const response = await fetch(`https://zh.wiktionary.org/w/api.php?${params.toString()}`);
    if (!response.ok) throw new Error(`字典服務回應 ${response.status}`);
    const payload = await response.json();
    const page = Object.values(payload.query?.pages || {})[0];
    const extract = (page?.extract || '').replace(/\r/g, '').trim();
    if (!extract || page?.missing !== undefined) {
      showToast('線上字典沒有找到這個詞，仍可自行填寫資料。');
      return;
    }
    const sections = [];
    let activeSection = '';
    extract.split('\n').forEach((line) => {
      const heading = line.trim().match(/^={2,}\s*(.*?)\s*={2,}$/);
      if (heading) {
        activeSection = heading[1];
        sections.push({ title: activeSection, lines: [] });
      } else if (line.trim() && sections.length) {
        sections[sections.length - 1].lines.push(line.trim());
      }
    });
    const pronunciation = findPronunciation(extract);
    const posSection = sections.find((section) => /名詞|動詞|形容詞|副詞|代詞|連詞|介詞|成語|熟語/.test(section.title));
    const pos = posSection ? detectPartOfSpeech(posSection.title) : detectPartOfSpeech(extract);
    const definitionSections = sections.filter((section) => /^(?:名詞|動詞|形容詞|副詞|代詞|連詞|介詞|成語|熟語|詞義)$/.test(section.title));
    const definitionLines = (definitionSections.length ? definitionSections : sections).flatMap((section) => section.lines)
      .filter((line) => line !== word && !/^(?:注音|讀音|發音|詞源|相關詞語|近義詞|反義詞|同義詞|參見|另見)\s*[:：]?/.test(line))
      .filter((line) => !/^(?:\[\d+\]\s*)?$/.test(line));
    const relatedMatch = extract.match(/(?:近義詞|同義詞|相關詞語|近義|參見|另見)\s*[:：]?\s*([^\n。；]+)/);
    const exampleMatch = extract.split('\n').map((line) => line.trim()).find((line) => /[「」『』“”]/.test(line) && line.length > word.length + 3);
    const definition = definitionLines.slice(0, 3).join('；').replace(/\s+/g, ' ').slice(0, 320);
    let filled = false;
    if (pronunciation && !$('#phonetic-input').value.trim()) { $('#phonetic-input').value = pronunciation; filled = true; }
    if (pos && !$('#pos-input').value.trim()) { $('#pos-input').value = pos; filled = true; }
    if (definition && !$('#definition-input').value.trim()) { $('#definition-input').value = definition; filled = true; }
    if (relatedMatch && !$('#related-input').value.trim()) { $('#related-input').value = relatedMatch[1].trim().slice(0, 200); filled = true; }
    if (exampleMatch && !$('#example-input').value.trim()) { $('#example-input').value = exampleMatch.slice(0, 500); filled = true; }
    updatePreview();
    showToast(filled ? '查找完成，請確認並補充自動帶入的資料。' : '找到詞條，但沒有足夠欄位可自動帶入；請查看解釋並自行整理。');
  } catch (error) {
    console.error('線上字典查找失敗：', error);
    showToast('無法連線至線上字典，請檢查網路後再試。');
  } finally {
    button.disabled = false;
    button.innerHTML = '<span class="auto-spark">✳</span> 自動填入';
  }
}

document.querySelectorAll('[data-view]').forEach((button) => button.addEventListener('click', () => {
  if (button.dataset.view === 'editor') resetForm();
  goTo(button.dataset.view);
}));
$('#top-add').addEventListener('click', () => { resetForm(); goTo('editor'); });
$('#collection-add').addEventListener('click', () => { resetForm(); goTo('editor'); });
$('#flashcard').addEventListener('click', () => { if (words.length) $('#flashcard').classList.toggle('flipped'); });
$('#previous-card').addEventListener('click', () => { currentIndex--; $('#flashcard').classList.remove('flipped'); renderCard(); });
$('#next-card').addEventListener('click', () => { currentIndex++; $('#flashcard').classList.remove('flipped'); renderCard(); });
$('#flip-dots').addEventListener('click', (event) => {
  const dot = event.target.closest('[data-index]');
  if (dot) { currentIndex = Number(dot.dataset.index); $('#flashcard').classList.remove('flipped'); renderCard(); }
});
$('#remembered').addEventListener('click', () => {
  if (!words.length) { showToast('先新增一張字卡，再開始記憶吧。'); return; }
  knownIds.add(words[currentIndex].id);
  renderCard();
  showToast('太好了，又多記住一個字！');
});
$('#review-again').addEventListener('click', () => {
  if (!words.length) { showToast('先新增一張字卡，再開始複習吧。'); return; }
  knownIds.delete(words[currentIndex].id);
  renderCard();
  showToast('已放進本次複習，再看一次就會更熟悉。');
});
$('#word-search').addEventListener('input', renderCollection);
$('#word-grid').addEventListener('click', (event) => {
  const target = event.target.closest('button');
  if (!target) return;
  if (target.dataset.study !== undefined) { currentIndex = Number(target.dataset.study); goTo('study'); }
  if (target.dataset.edit !== undefined) editWord(Number(target.dataset.edit));
  if (target.dataset.delete !== undefined) {
    const index = Number(target.dataset.delete);
    const item = words[index];
    if (!item || !window.confirm(`確定要刪除「${item.word}」這張字卡嗎？`)) return;
    words.splice(index, 1);
    knownIds.delete(item.id);
    currentIndex = Math.min(currentIndex, words.length - 1);
    if (saveWords()) { renderCollection(); showToast(`已刪除「${item.word}」字卡。`); }
  }
});
$('#auto-fill').addEventListener('click', autoFillWord);
$('#word-form').addEventListener('submit', (event) => {
  event.preventDefault();
  const id = $('#edit-id').value;
  const existingIndex = words.findIndex((item) => item.id === id);
  const item = {
    id: id || `word-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    word: $('#word-input').value.trim(),
    phonetic: $('#phonetic-input').value.trim(),
    pos: $('#pos-input').value.trim(),
    definition: $('#definition-input').value.trim(),
    related: $('#related-input').value.trim(),
    example: $('#example-input').value.trim()
  };
  if (!item.word) { showToast('請先填寫單字。'); $('#word-input').focus(); return; }
  if (existingIndex >= 0) words[existingIndex] = item;
  else words.push(item);
  if (saveWords()) {
    currentIndex = existingIndex >= 0 ? existingIndex : words.length - 1;
    renderStats();
    resetForm();
    goTo('words');
    showToast(existingIndex >= 0 ? '字卡已更新並儲存。' : '新字卡已加入字庫。');
  }
});
$('#cancel-edit').addEventListener('click', () => { resetForm(); goTo('words'); });
['word-input', 'phonetic-input', 'definition-input', 'example-input'].forEach((id) => $(`#${id}`).addEventListener('input', updatePreview));
document.addEventListener('keydown', (event) => {
  if ($('#study-view').classList.contains('active') && !['INPUT', 'TEXTAREA'].includes(document.activeElement.tagName)) {
    if (event.key === 'ArrowRight' && words.length) { currentIndex++; $('#flashcard').classList.remove('flipped'); renderCard(); }
    if (event.key === 'ArrowLeft' && words.length) { currentIndex--; $('#flashcard').classList.remove('flipped'); renderCard(); }
    if (event.key === ' ' && words.length) { event.preventDefault(); $('#flashcard').classList.toggle('flipped'); }
  }
});

$('#today-date').textContent = new Intl.DateTimeFormat('zh-TW', { year: 'numeric', month: 'long', day: 'numeric' }).format(new Date());
renderCard();
