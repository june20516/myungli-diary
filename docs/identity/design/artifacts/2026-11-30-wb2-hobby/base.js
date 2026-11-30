// 세 방향 공통: 그림 채우기, 해시 전환, 문항 선택지. 판정과 계산은 web 몫이라 고정 예시(모자란 기운 목, 결과 뜨개질)
// 해시: #start #q #result(내 결과) #result-friend(친구 링크로 와서 마침) #result-skip(생년월일 건너뜀) #result-visitor(공유 링크로 결과만 열어 봄)
// data-only="mine friend" 처럼 적힌 요소는 그 상태에서만 보입니다.
{
  window.OPTIONS = ['늘 먹던 아메리카노', '메뉴 설명을 끝까지 읽고 고른다', '처음 보는 시즌 메뉴', '단백질 음료나 제로 음료', '따뜻한 차'];
  window.OHAENG = [['목', 'wood', 0], ['화', 'fire', 3], ['토', 'earth', 2], ['금', 'metal', 2], ['수', 'water', 1]];
  window.renderOptions = (box, tpl) => {
    box.innerHTML = window.OPTIONS.map(tpl).join('');
    const items = [...box.children];
    items.forEach((el, i) => el.setAttribute('aria-pressed', String(i === 1)));
    box.addEventListener('click', e => {
      const hit = items.find(el => el.contains(e.target)); if (!hit) return;
      items.forEach(el => el.setAttribute('aria-pressed', String(el === hit)));
    });
  };
  const fill = () => document.querySelectorAll('[data-img]').forEach(el => { el.src = `img/${el.dataset.img}.webp`; });
  const views = { start: 'v-start', q: 'v-q', result: 'v-result', 'result-friend': 'v-result', 'result-skip': 'v-result', 'result-visitor': 'v-result' };
  const route = () => {
    const key = location.hash.slice(1) in views ? location.hash.slice(1) : 'result';
    const state = key === 'result' ? 'mine' : key.replace('result-', '');
    document.querySelectorAll('.view').forEach(v => v.classList.toggle('on', v.id === views[key]));
    document.querySelectorAll('[data-only]').forEach(el => { el.hidden = !el.dataset.only.split(' ').includes(state); });
    window.scrollTo(0, 0);
  };
  window.addEventListener('DOMContentLoaded', () => { fill(); route(); });
  window.addEventListener('hashchange', route);
}
