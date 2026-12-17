/* ミュウのアメ記録：ポケモン公式アート画像追加パッチ
 * index.html の既存 </body> の直前に
 * <script src="./pokemon-images.js"></script>
 * を追加して使用してください。
 * 画像はPokeAPI spritesのofficial-artworkを外部読み込みします。
 */
(() => {
  const CSV_URL = 'https://raw.githubusercontent.com/PokeAPI/pokeapi/master/data/v2/csv/pokemon_species_names.csv';
  const ART_URL = 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/';
  let imageIds = new Map();
  let ready = false;
  let loading = false;

  function parseCsvLine(line) {
    const out = []; let value = ''; let quoted = false;
    for (let i = 0; i < line.length; i++) {
      const c = line[i];
      if (c === '"' && quoted && line[i + 1] === '"') { value += '"'; i++; }
      else if (c === '"') quoted = !quoted;
      else if (c === ',' && !quoted) { out.push(value); value = ''; }
      else value += c;
    }
    out.push(value); return out;
  }

  async function loadNames() {
    if (ready || loading) return;
    loading = true;
    try {
      const response = await fetch(CSV_URL, { cache: 'force-cache' });
      if (!response.ok) throw new Error('species name list unavailable');
      const csv = await response.text();
      const lines = csv.split(/\r?\n/);
      for (let i = 1; i < lines.length; i++) {
        if (!lines[i]) continue;
        const row = parseCsvLine(lines[i]);
        const id = Number(row[0]);
        const name = row[2];
        if (id && name && /[ぁ-んァ-ヶ一-龯]/.test(name) && !imageIds.has(name)) imageIds.set(name, id);
      }
      ready = true;
    } catch (error) {
      console.warn('ポケモン画像一覧を取得できませんでした。文字表示を続けます。', error);
    } finally { loading = false; }
  }

  function imageMarkup(name) {
    const id = imageIds.get(name);
    if (!id) return `<div class="fallback">${name.slice(0, 2)}</div>`;
    const src = `${ART_URL}${id}.png`;
    return `<img src="${src}" alt="${name}" loading="lazy" onerror="this.replaceWith(Object.assign(document.createElement('div'),{className:'fallback',textContent:'${name.slice(0, 2)}'}))">`;
  }

  function install() {
    if (typeof renderGrid !== 'function' || typeof pokemonNames === 'undefined') return;
    const originalRenderGrid = renderGrid;
    renderGrid = function () {
      const q = normalizeSearch($('search').value);
      const found = pokemonNames.filter(n => normalizeSearch(n).includes(q));
      $('pokemonCount').textContent = `${found.length}種類を表示（フォルム違いは同じアメとして統合）`;
      $('pokemonGrid').innerHTML = found.map(n =>
        `<button class="pokemon ${selected === n ? 'selected' : ''}" data-name="${n}">${imageMarkup(n)}${n}</button>`
      ).join('');
      document.querySelectorAll('.pokemon').forEach(b => b.onclick = () => {
        selected = b.dataset.name;
        renderGrid();
        $('selectedLabel').textContent = '選択中：' + selected + (canonicalName(selected) !== selected ? '（集計先：' + canonicalName(selected) + '）' : '');
      });
    };
    renderGrid();
    // 初回表示時に画像一覧を読み込み、取得後に画像表示へ更新
    loadNames().then(() => { if (ready) renderGrid(); });
    // 通信に失敗した場合も元のアプリ操作は維持
    if (!ready && !loading) originalRenderGrid();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', install, { once: true });
  else install();
})();
