// 세 방향 공통: 그림 채우기, 해시 전환, 문항 선택지. 판정과 계산은 web 몫이라 고정 예시(모자란 기운 목, 결과 뜨개질)
// 해시: 디자인 변형은 #result-v-<이름>(내 결과 상태로 보임). #start #q #result(내 결과) #result-friend(친구 링크로 와서 마침, #result-friend-low는 낮은 궁합 예시) #result-skip(생년월일 건너뜀) #result-visitor(공유 링크로 결과만 열어 봄)
// data-only="mine friend" 처럼 적힌 요소는 그 상태에서만 보입니다.
{
  window.OPTIONS = ['늘 먹던 아메리카노', '메뉴 설명을 끝까지 읽고 고른다', '처음 보는 시즌 메뉴', '단백질 음료나 제로 음료', '따뜻한 차'];
  // 오행 값은 엔진 element_weights(소수 한 자리, 시각을 알면 합 10.5, core/docs/manseryeok-cases.md). 모자란 기운 = 가장 작은 값
  window.OHAENG = [['목', 'wood', 0.3], ['화', 'fire', 3.6], ['토', 'earth', 2.4], ['금', 'metal', 2.7], ['수', 'water', 1.5]];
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
  // 화면은 v-<해시> 요소, 없으면 해시 앞부분(start-random이면 v-start). body[data-variant]에 해시 전체를 둬 변형을 CSS로 고릅니다
  const route = () => {
    const key = location.hash.slice(1) || 'result';
    const view = document.getElementById(`v-${key}`) || document.getElementById(`v-${key.split('-')[0]}`) || document.getElementById('v-result');
    const state = key === 'result' || key.startsWith('result-v-') ? 'mine' : key.startsWith('result-') ? key.replace('result-', '').split('-')[0] : key;
    document.querySelectorAll('.view').forEach(v => v.classList.toggle('on', v === view));
    document.querySelectorAll('[data-only]').forEach(el => { el.hidden = !el.dataset.only.split(' ').includes(state); });
    document.body.dataset.variant = key;
    window.scrollTo(0, 0);
    window.dispatchEvent(new CustomEvent('routed', { detail: key }));
  };
  window.addEventListener('DOMContentLoaded', () => { fill(); route(); });
  window.addEventListener('hashchange', route);
}
