// 화면 시안의 해시 전환과 그림 채우기(#1417). 실제 판정과 사주 계산은 web 몫이라 여기서는 고정 예시만 보여 줍니다.
{
  const img = id => `img/${id}.webp`;
  const fillImages = root => root.querySelectorAll('[data-img]').forEach(el => { el.src = img(el.dataset.img); });

  // 문항 예시 하나(4번). 문장은 자리 문구, 대응은 신년 취미 메모 2절
  const options = ['늘 먹던 아메리카노', '메뉴 설명을 끝까지 읽고 고른다', '처음 보는 시즌 메뉴', '단백질 음료나 제로 음료', '따뜻한 차'];
  const opts = document.getElementById('opts');
  opts.innerHTML = options.map((t, i) => `<button class="opt" type="button" aria-pressed="${i === 1}">${t}</button>`).join('');
  opts.addEventListener('click', e => {
    const b = e.target.closest('.opt'); if (!b) return;
    opts.querySelectorAll('.opt').forEach(o => o.setAttribute('aria-pressed', String(o === b)));
  });

  // ohaeng-bar: 목 화 토 금 수 순서, 0개는 막대 칸 없음과 흐린 견본
  const counts = [['목', 'wood', 2], ['화', 'fire', 3], ['토', 'earth', 2], ['금', 'metal', 0], ['수', 'water', 1]];
  const total = counts.reduce((s, c) => s + c[2], 0);
  document.getElementById('obar').innerHTML = counts.filter(c => c[2] > 0)
    .map(c => `<i style="flex:${c[2] / total};background:var(--color-ohaeng-${c[1]}-swatch)"></i>`).join('');
  document.getElementById('legend').innerHTML = counts
    .map(c => `<span class="${c[2] ? '' : 'zero'}"><i style="background:var(--color-ohaeng-${c[1]}-swatch)"></i>${c[0]} <b>${c[2]}</b></span>`).join('');

  // 49개 둘러보기
  document.getElementById('allgrid').innerHTML = window.HOBBY_CATS.map(cat => `<section><h2>${cat.name}</h2><div class="grid">${
    cat.results.map(([id, name]) => `<a class="mini${id === 'knitting' ? ' me' : ''}" href="#result"><img src="${img(id)}" alt="" loading="lazy"><b>${name}</b></a>`).join('')
  }</div></section>`).join('');

  fillImages(document);

  const views = { start: 'v-start', 'start-friend': 'v-start', q: 'v-q', wait: 'v-wait', result: 'v-result', 'result-friend': 'v-result', all: 'v-all' };
  const route = () => {
    const key = location.hash.slice(1) in views ? location.hash.slice(1) : 'start';
    document.querySelectorAll('.view').forEach(v => v.classList.toggle('on', v.id === views[key]));
    const friend = key.endsWith('-friend');
    document.querySelectorAll('[data-only=friend]').forEach(el => { el.hidden = !friend; });
    window.scrollTo(0, 0);
  };
  window.addEventListener('hashchange', route);
  route();
}
