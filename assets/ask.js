// "Ask my resume": matches a question to an answer written from the facts on this page.
// It runs in the browser. There is no model behind it and nothing is sent anywhere.
// In an answer, [words](id) links to a section, and lights up the timeline bar that points there.
{
  const $ = s => document.querySelector(s);
  const form = $('#ask'), input = $('#q'), out = $('#answer'), career = $('.career'), lines = $('#lines');
  const bars = [...career.querySelectorAll('li')];
  const first = out.innerHTML, games = $('nav a[href^="games/"]').getAttribute('href');
  const mail = 'mailto:fernandogoerl@gmail.com';

  const unknown = `That isn't on my resume, and I'd rather not make something up. [Email me](${mail}) and I'll answer it myself.`;
  // The first pattern that matches wins, so the specific ones come first
  const answers = [
    [/\b(java|php|laravel|vue|svelte|ruby|rails|golang|rust|kotlin|swift|c\+\+|c#|\.net|django|azure|gcp|kubernetes|docker|mongo\w*|postgres\w*|salary|age)(?!\w)/, unknown],
    [/\b(hire|hiring|available|availability|freelance|contact|e-?mail|phone|call|reach|linkedin|talk|open to work|looking for|new job|job offer)\b/, `The best way to reach me is [email](${mail}). I'm also on [LinkedIn](https://www.linkedin.com/in/fernandogoerl/).`],
    [/\b(ai|a\.i\.|artificial|llms?|gpt|claude|copilot|machine learning|vibe|agents?|prompts?)\b/, `I lead AI development at [TinyEYE](tinyeye) and own the architecture, so the product can keep growing. That covers AI-powered development, and cleaning up vibe code too.`],
    [/\b(react|next\.?js|udacity)\b/, `I finished the [React Development Nanodegree](study) at Udacity in 2018, and I list React and Next.js among my [skills](skills). Angular is what I've used at [Numo](numo), [RCA Digital](rca) and [TinyEYE](tinyeye).`],
    [/\btypescript\b/, `I've used TypeScript with Angular at [TinyEYE](tinyeye-dev), where I build and maintain the company's applications.`],
    [/\b(angular|front-?end|front end|spa)\b/, `Since 2017. I started with mobile apps and websites in Angular at [Numo](numo), then built single-page apps at [RCA Digital](rca). At TinyEYE I've used it as a [developer](tinyeye-dev) and now as [team lead](tinyeye).`],
    [/\b(python|flask|mysql|sql|databases?|back-?end|back end|aws|amazon|cloud|full-?stack|servers?)\b/, `At [TinyEYE](tinyeye) I work with Python, Flask and MySQL behind an Angular front end, and use AWS where it helps.`],
    [/\bnumo\b/, `At [Numo](numo), a startup in Porto Alegre, I built mobile apps and websites in Angular and worked directly with clients.`],
    [/\brca\b/, `At [RCA Digital](rca) I was a senior front-end developer, building single-page apps in Angular with Sass and Bootstrap.`],
    [/\bsortimentos\b/, `At [Grupo Sortimentos](sortimentos) I built sites for an online news group covering technology, entertainment and fashion.`],
    [/\b(tests?|testing|qa|refactor\w*|bugs?|debug\w*)\b/, `At [TinyEYE](tinyeye) I work with QA, UX and project management, and lead the way on testing, refactoring and hard bugs.`],
    [/\b(html|css|sass|javascript|jquery|wordpress|bootstrap|websites?)\b/, `I made sites in HTML, CSS, JavaScript, jQuery and WordPress for [Grupo Sortimentos](sortimentos), and used Sass and Bootstrap at [RCA Digital](rca). Before that, every trade fair at [Cia das Feiras](feiras) needed its own website.`],
    [/\b(lead|led|leads|leader|leadership|manage\w*|mentor\w*|teams?|scrum|agile|review\w*|architect\w*)\b/, `At [TinyEYE](tinyeye) I lead the team and own the architecture. I run stand-ups, sprint planning and retrospectives, and mentor through pair programming and code reviews. Earlier I was IT manager at [Expovest](expovest) and [Cia das Feiras](feiras).`],
    [/\b(design\w*|ux|ui|photoshop|adobe|graphics?)\b/, `I was a web and graphic designer at [Expovest](expovest) and the main web designer at [Cia das Feiras](feiras). I also studied [multimedia production](study:7) and hold two Adobe certificates.`],
    [/\b(games?|hobb\w+|fun|outside work|free time|matemax|last car out|stuck car)\b/, `Yes, outside work. Last Car Out, Food Champions, Matemax and O Tesouro Perdido all run in your browser, on [the games page](${games}).`],
    [/\b(stud\w+|degrees?|education|university|college|school|certificat\w+|courses?|computer science|multimedia|unisinos|senac)\b/, `I studied [computer science at Unisinos](study:0) from 2007 to 2012, and [multimedia production at Senac](study:4) from 2014 to 2017.`],
    [/\b(languages?|speak|english|portuguese|spanish|french)\b/, `Portuguese and English, plus limited working Spanish and elementary French. They're listed under [education](education).`],
    [/\b(start\w*|begin|began|first|beginning|early|feiras|expovest|trade fairs?)\b/, `In 2010, at two trade fair companies: [Cia das Feiras](feiras) and [Expovest](expovest). I was studying [computer science](study:0) at the same time.`],
    [/\b(where|country|canada|brazil|remote|location|based)\b/, `I work remotely for [TinyEYE](tinyeye) in Saskatoon, Canada. Before that I worked for companies in Porto Alegre, Brazil, most recently [RCA Digital](rca) and [Numo](numo).`],
    [/\b(experience|years|career|jobs?|history|worked)\b/, `I've worked in tech since 2010, first at [Cia das Feiras](feiras) and [Expovest](expovest), then at [Sortimentos](sortimentos), [Numo](numo) and [RCA Digital](rca). I joined [TinyEYE](tinyeye-dev) in 2019 and have [led the team](tinyeye) since 2023.`],
    [/\b(tinyeye|tiny eye|now|today|current\w*|do you do|who are you|about you|yourself|fernando|hi|hello|hey)\b/, null]
  ];

  // Study bars share one section, so study:0 and study:4 say which bar is meant
  const barFor = to => {
    const [id, n] = to.split(':');
    return n ? bars[n === '0' ? 0 : 4] : bars.find(b => b.firstElementChild.hash === '#' + id && !b.matches('.study'));
  };

  const render = text => {
    out.textContent = '';
    let i = 0;
    const words = (s, parent) => s.split(/(\s+)/).forEach(w => {
      if (!w.trim()) return parent.append(w);
      const t = document.createElement('span');
      t.className = 't'; t.style.setProperty('--i', i++); t.textContent = w; parent.append(t);
    });
    text.split(/(\[[^\]]+\]\([^)]+\))/).forEach(part => {
      const m = part.match(/^\[(.+)\]\((.+)\)$/);
      if (!m) return words(part, out);
      const a = document.createElement('a');
      const page = /^(mailto:|https:|games\/)/.test(m[2]);
      a.href = page ? m[2] : '#' + m[2].split(':')[0];
      if (!page) a.dataset.to = m[2];
      words(m[1], a); out.append(a);
    });
  };

  // A curve from each linked word to the bar it came from
  const draw = () => {
    const box = lines.getBoundingClientRect(), wide = matchMedia('(min-width:821px)').matches;
    const last = document.createRange();
    last.selectNodeContents(out);
    const end = last.getBoundingClientRect().bottom - box.top;
    lines.textContent = '';
    bars.forEach(b => b.classList.remove('lit'));
    for (const a of out.querySelectorAll('[data-to]')) {
      const bar = barFor(a.dataset.to);
      if (!bar) continue;
      bar.classList.add('lit');
      if (!wide) continue;
      const w = [...a.getClientRects()].pop(), b = bar.getBoundingClientRect();
      const x = w.left + w.width / 2 - box.left, y = w.bottom - box.top + 1;
      const X = b.left + Math.min(b.width / 2, 90) - box.left, Y = b.top - box.top, mid = (end + Y) / 2;
      const p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      p.setAttribute('d', `M${x} ${y}V${end}C${x} ${mid} ${X} ${mid} ${X} ${Y}`);
      p.setAttribute('pathLength', 1);
      lines.append(p);
    }
  };

  const ask = question => {
    const q = question.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
    if (!q) return input.focus();
    const hit = answers.find(([re]) => re.test(q));
    if (hit && !hit[1]) out.innerHTML = first; else render(hit ? hit[1] : unknown);
    career.classList.toggle('asked', !hit || !!hit[1]);
    lines.classList.remove('go'); draw(); void lines.getBoundingClientRect(); lines.classList.add('go');
    if (matchMedia('(pointer:coarse)').matches) input.blur(); // puts the phone keyboard away
    out.scrollIntoView({block: 'nearest'});
  };

  form.hidden = false;
  form.addEventListener('submit', e => { e.preventDefault(); ask(input.value); });
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-q]');
    if (!b) return;
    input.value = b.dataset.q || b.textContent;
    ask(input.value);
    if (!form.contains(b)) { out.focus({preventScroll: true}); form.scrollIntoView({block: 'start'}); }
  });
  // The printed resume always carries the normal introduction
  addEventListener('beforeprint', () => { out.innerHTML = first; career.classList.remove('asked'); draw(); });
  new ResizeObserver(draw).observe($('.top'));
  document.fonts.ready.then(draw);
}
