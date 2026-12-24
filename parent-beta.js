/* Family report: read only the currently authorized and selected child's scoped training history. */
const familyReport = (() => {
  const ops = Object.freeze({'+':'Сложение','−':'Вычитание','×':'Умножение','÷':'Деление'});
  const whole = n => Number.isSafeInteger(n) && n >= 0;
  function summarize(raw, now = Date.now()) {
    const start = new Date(now); start.setHours(0,0,0,0); start.setDate(start.getDate()-6);
    const all = (Array.isArray(raw) ? raw : []).filter(r => r && Object.hasOwn(ops,r.op) &&
      Number.isFinite(r.date) && r.date>0 && r.date<=now && whole(r.count) && r.count>0 &&
      whole(r.correct) && r.correct<=r.count).map(r=>({...r,
      skip:whole(r.skipped) && r.skipped<=r.count-r.correct ? r.skipped : (r.count===r.correct ? 0 : null)
    })).sort((a,b)=>b.date-a.date);
    const week = all.filter(r=>r.date>=+start);
    const totals = rows => rows.reduce((a,r)=>{
      a.count+=r.count; a.correct+=r.correct;
      if(r.skip===null){a.unknown+=r.count-r.correct}else{a.wrong+=r.count-r.correct-r.skip; a.skip+=r.skip}
      return a;
    },{count:0,correct:0,wrong:0,skip:0,unknown:0});
    const byOp = Object.entries(ops).map(([op,title])=>({op,title,...totals(week.filter(r=>r.op===op))}));
    const weak=byOp.filter(x=>x.wrong>0).sort((a,b)=>b.wrong-a.wrong||a.correct/a.count-b.correct/b.count)[0];
    const skipped=byOp.filter(x=>x.skip>0).sort((a,b)=>b.skip-a.skip)[0];
    return {all,week,total:totals(week),byOp,weak,skipped,awards:[
      ['Первое занятие','Завершить одну тренировку',all.length>=1],
      ['Пять занятий','Завершить пять тренировок',all.length>=5],
      ['Без ошибок','Верно решить все примеры в занятии из 10 или более',all.some(r=>r.count>=10&&r.count===r.correct)]
    ]};
  }
  function render() {
    if(!session602 || role!=='parent' || !parentAllowed605()) return parentGate605();
    const profile=student603 && students603.find(p=>p.id===student603.id);
    const choose='<div role="group" class="pb-children" aria-label="Выбор ребёнка">'+students603.map((p,i)=>
      '<button aria-pressed="'+(profile?.id===p.id)+'" onclick="parentSelect605('+i+')">'+esc(p.name)+'</button>').join('')+'</div>';
    const top='<section class="pb-root"><p class="pb-eyebrow">Семья · Учебный прогресс</p><h1>Кабинет родителя</h1>'+choose;
    if(!profile || !context604())return top+'<p>Выберите профиль ребёнка, чтобы увидеть его занятия.</p>'+btn('profiles','К профилям')+'</section>';
    const v=summarize(read603('eduTrain515',[])), t=v.total;
    const metric=(label,note,n)=>'<div class="pb-metric"><span>'+label+'</span><strong>'+n+'</strong><small>'+note+'</small></div>';
    const target=v.weak||v.skipped;
    const tips=v.weak?'Предложите короткую тренировку: '+v.weak.title.toLowerCase()+'. Ошибочных ответов за неделю: '+v.weak.wrong+'.':
      v.skipped?'Попробуйте ещё раз: '+v.skipped.title.toLowerCase()+'. Пропущено за неделю: '+v.skipped.skip+'. Пропуск не считается ошибкой.':
      !v.week.length?'Начните с короткой тренировки. Рекомендация появится после первых ответов.':
      t.unknown?'В части прежних занятий ошибки и пропуски не разделялись. Новая тренировка поможет уточнить рекомендацию.':
      'За неделю нет ошибок и пропусков. Можно выбрать следующую тему.';
    const opRows=v.byOp.filter(x=>x.count).map(x=>'<tr><th scope="row">'+x.title+'</th><td>'+x.correct+'/'+x.count+'</td><td>'+x.wrong+'</td><td>'+x.skip+'</td></tr>').join('');
    const history=v.all.slice(0,7).map(r=>'<li><span><b>'+ops[r.op]+'</b><small>'+new Date(r.date).toLocaleDateString('ru-RU',{day:'numeric',month:'short',year:'numeric'})+'</small></span><strong>'+r.correct+' из '+r.count+'</strong></li>').join('');
    return top+'<h2>'+esc(profile.name)+' <small>· '+esc(profile.grade)+' класс</small></h2><p>Тренажёр математики · последние 7 дней</p><div class="pb-metrics">'+
      metric('Занятия','завершено',v.week.length)+metric('Решено верно','из '+t.count+' примеров',t.correct)+metric('Точность','от всех примеров',t.count?Math.round(t.correct/t.count*100)+'%':'—')+'</div>'+
      '<div class="pb-layout"><section class="pb-card"><h3>Что получается</h3>'+(opRows?'<table><caption>Ответы по операциям за неделю</caption><thead><tr><th scope="col">Тема</th><th scope="col">Верно</th><th scope="col">Ошибки</th><th scope="col">Пропуски</th></tr></thead><tbody>'+opRows+'</tbody></table>'+(t.unknown?'<p>Ещё '+t.unknown+' ответов в прежних занятиях не разделены на ошибки и пропуски.</p>':''):'<p>За эти семь дней нет завершённых тренировок.</p>')+
      '</section><section class="pb-card pb-next"><p class="pb-eyebrow">Следующий шаг</p><h3>Что потренировать</h3><p>'+tips+'</p><button class="primary" onclick="familyReport.assign('+Object.keys(ops).indexOf(target?.op)+')">Назначить занятие</button></section>'+
      '<section class="pb-card"><h3>Достижения</h3><p>За всё время · получено '+v.awards.filter(a=>a[2]).length+' из '+v.awards.length+'</p><ul>'+v.awards.map(([n,d,ok])=>'<li><span><b>'+n+'</b><small>'+d+'</small></span><strong>'+(ok?'Получено':'Впереди')+'</strong></li>').join('')+'</ul></section>'+
      '<section class="pb-card"><h3>Последние занятия</h3>'+(history?'<ul>'+history+'</ul>':'<p>Здесь появятся результаты завершённых тренировок этого ребёнка.</p>')+'</section></div>'+
      assignmentsView605()+'<div class="pb-actions">'+btn('profiles','К профилям')+'<button onclick="returnChild()">В кабинет ученика</button></div></section>';
  }
  function assign(i){
    if(role!=='parent'||!session602||!student603||!parentAllowed605())return go('parentgate');
    go('assign'); const op=Object.keys(ops)[i], select=document.querySelector('#assignment');
    if(select&&op) select.value=op==='×'?'Таблица умножения':ops[op];
  }
  return {render,assign,summarize};
})();
