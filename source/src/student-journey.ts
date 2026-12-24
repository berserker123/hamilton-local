import { ScrollTrigger } from 'gsap/ScrollTrigger';

/**
 * Plays the opening scene of the new student guide. Built as its own file (journey.js) and loaded on that page only.
 * Rule: nothing in the article is ever hidden. Cards below only start lower and tilted, so they can be read
 * even if a trigger never fires.
 */
window.hlJourney = ({ gsap, scene, body }) => {
  gsap.registerPlugin(ScrollTrigger);
  const q = <E extends Element>(selector: string) => Array.from(scene.querySelectorAll<E>(selector));
  const stage = scene.querySelector<HTMLElement>('.jr-stage')!;
  const roads = q<SVGPathElement>('.jr-road');
  const rider = scene.querySelector<SVGGElement>('.jr-rider')!;
  const riderHome = rider.getAttribute('transform')!;
  const lengths = roads.map(path => path.getTotalLength());
  const total = lengths.reduce((sum, n) => sum + n, 0);
  const reached = lengths.map((_, i) => lengths.slice(0, i + 1).reduce((sum, n) => sum + n, 0) / total);

  function travel(progress: number) {
    let left = progress * total, leg = 0;
    roads.forEach((path, i) => {
      const done = Math.max(0, Math.min(lengths[i], left));
      path.style.strokeDasharray = `${done} ${lengths[i] + 1}`;
      if (left > 0) leg = i;
      if (i === leg) { const p = path.getPointAtLength(done); rider.setAttribute('transform', `translate(${p.x} ${p.y})`); }
      left -= lengths[i];
    });
    // By plane until the first week, by bus until the first month, then on foot.
    scene.dataset.ride = leg < 2 ? '0' : leg < 4 ? '1' : '2';
  }

  scene.dataset.live = '';
  const context = gsap.context(() => {
    const END = .94;
    const from = Number(scene.dataset.from), road = { p: from };
    travel(road.p);
    const timeline = gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: { trigger: scene, start: () => 'top ' + parseFloat(getComputedStyle(stage).top), end: () => '+=' + (scene.offsetHeight - stage.offsetHeight), scrub: .5, invalidateOnRefresh: true },
    });
    timeline.to(road, { p: 1, duration: END, onUpdate: () => travel(road.p) }, 0)
      .fromTo('.jr-sun', { yPercent: 130, scale: .8 }, { yPercent: 0, scale: 1, duration: 1 }, 0)
      .fromTo('.jr-hill-far', { x: 60 }, { x: -60, duration: 1 }, 0)
      .fromTo('.jr-hill-near', { x: 150 }, { x: -150, duration: 1 }, 0)
      .to('.jr-hint', { autoAlpha: 0, duration: .08 }, .06)
      .to({}, { duration: .001 }, 1);
    const at = (fraction: number) => Math.max(0, (fraction - from) / (1 - from) * END);
    q('.jr-stop').forEach((stop, i) => {
      timeline.fromTo(stop.querySelector('.jr-on'), { autoAlpha: 0, scale: .55, transformOrigin: '50% 50%' }, { autoAlpha: 1, scale: 1, duration: .07, ease: 'back.out(1.8)' }, at(reached[i]) - .045)
        .to(stop.querySelector('.jr-off'), { opacity: 0, duration: .02 }, at(reached[i]) - .01)
        .fromTo(stop.querySelector('.jr-dot'), { scale: .6, transformOrigin: '50% 50%' }, { scale: 1, duration: .05 }, at(reached[i]) - .04);
    });
    const trees = q('.jr-tree');
    trees.forEach((tree, i) => timeline.fromTo(tree, { scale: 0, transformOrigin: '50% 100%' }, { scale: 1, duration: .08, ease: 'back.out(2)' }, .05 + .8 * i / trees.length));

    if (!body) return;
    // The road carries on beside the article: the line grows and each section lights its stop.
    gsap.fromTo(body.querySelector('.jr-rail i'), { scaleY: 0 }, { scaleY: 1, ease: 'none', scrollTrigger: { trigger: body, start: 'top 65%', end: 'bottom 65%', scrub: .3 } });
    body.querySelectorAll('h2').forEach(heading => ScrollTrigger.create({ trigger: heading, start: 'top 65%', end: 'max', toggleClass: 'jr-here' }));
    // Cards slide up into place as they come into view. The number of cards changes as articles are released.
    const cards = Array.from(body.querySelectorAll<HTMLElement>('.hl-guide-card')).filter(card => card.getBoundingClientRect().top > window.innerHeight);
    cards.forEach((card, i) => gsap.set(card, { y: 90, rotation: i % 2 ? 4 : -4, scale: .9 }));
    // `end: 'max'` so a jump straight past a card still puts it in place.
    cards.forEach(card => ScrollTrigger.create({
      trigger: card.parentElement, start: () => `top+=${card.offsetTop - card.parentElement!.offsetTop} 90%`, end: 'max', once: true,
      onEnter: () => gsap.to(card, { y: 0, rotation: 0, scale: 1, duration: .6, delay: .2 * (card.offsetLeft - card.parentElement!.offsetLeft) / card.parentElement!.offsetWidth, ease: 'back.out(1.5)', clearProps: 'transform' }),
    }));
  }, scene);

  // Images and the language switch change the height of the article.
  let timer = 0;
  const resize = new ResizeObserver(() => { clearTimeout(timer); timer = window.setTimeout(() => ScrollTrigger.refresh(), 150); });
  if (body) { resize.observe(body); body.classList.add('jr-body-live'); }

  return () => {
    clearTimeout(timer);
    resize.disconnect();
    context.revert();
    delete scene.dataset.live;
    body?.classList.remove('jr-body-live');
    body?.querySelectorAll('.jr-here').forEach(el => el.classList.remove('jr-here'));
    roads.forEach(path => { path.style.strokeDasharray = ''; });
    rider.setAttribute('transform', riderHome);
    delete scene.dataset.ride;
  };
};
export {};
