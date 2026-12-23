'use strict';
// Deliberately standalone: no auth SDK, browser storage, user input fields or analytics.
const choices = [...document.querySelectorAll('#choices button')];
const feedback = document.querySelector('#feedback');
function restart() {
  choices.forEach(button => button.setAttribute('aria-pressed','false'));
  feedback.textContent = '';
  document.querySelectorAll('details').forEach(section => section.open = false);
}
choices.forEach(button => button.addEventListener('click', () => {
  choices.forEach(other => other.setAttribute('aria-pressed',String(other === button)));
  feedback.textContent = button.textContent === '666'
    ? 'Верно! Получилось 666.' : 'Пока не совпало. Проверь десятки и попробуй ещё раз.';
}));
document.querySelector('#restart').addEventListener('click', restart);
window.addEventListener('pageshow', restart);

// Fixed, purpose-built sample leaves only. Never fetch family records or schoolbooks.
const materials = {
  'Математика': {
    'Учебник': [
      ['Десятки и единицы','В числе 48 сколько десятков и сколько единиц?','Посмотри на первую и вторую цифры.','4 десятка и 8 единиц: 48 = 40 + 8.'],
      ['Смысл умножения','На трёх полках по 4 книги. Сколько книг на полках?','Сложи три равные группы.','4 + 4 + 4 = 12. Краткая запись: 4 × 3 = 12 книг.']],
    'Рабочая тетрадь': [
      ['Сложение по разрядам','Заполни пропуск: 250 + 30 = …','30 — это 3 десятка.','25 десятков + 3 десятка = 28 десятков. Ответ: 280.'],
      ['Обратная проверка','Проверь вычитание: 34 − 12 = 22.','К разности прибавь вычитаемое.','22 + 12 = 34. Получилось уменьшаемое, значит вычитание верное.']]},
  'Русский язык': {
    'Учебник': [['Ударение','В слове «лимон» назови ударный слог.','Произнеси слово вслух.','Лимо́н: ударение на втором слоге.'],['Предложение','Найди слово, которое называет действие: «В саду растёт дуб».','Что делает дуб?','Дуб растёт. Слово «растёт» называет действие.']],
    'Рабочая тетрадь': [['Слоги','Раздели слово «машина» на слоги.','Найди гласные.','Ма-ши-на. Три гласные, значит три слога.'],['Число','Запиши слово «гора» во множественном числе.','Одна гора, а несколько…','Горы. Это форма множественного числа.']]},
  'Окружающий мир': {
    'Учебник': [['Вода','Во что превращается лёд в тепле?','Вспомни, что остаётся после таяния снежка.','При таянии твёрдый лёд превращается в жидкую воду.'],['Части растения','Какой орган растения поглощает воду из почвы?','Он обычно находится под землёй.','Корень поглощает воду из почвы.']],
    'Рабочая тетрадь': [['Живая природа','Что относится к живой природе: камень или берёза?','Что из них растёт как организм?','Берёза — живое растение; камень относится к неживой природе.'],['Времена года','Расставь по порядку, начиная с зимы: лето, осень, весна, зима.','После зимы становится теплее.','Зима → весна → лето → осень.']]}
};
const catalog=document.querySelector('#catalog'),trainer=document.querySelector('#trainer');
let subject='',kind='',page=0;
const button=(caption,fn)=>{const b=document.createElement('button');b.type='button';b.textContent=caption;b.addEventListener('click',fn);return b};
function node(tag,txt){let e=document.createElement(tag);e.textContent=txt;return e}
function showPanel(title,sub){trainer.hidden=true;catalog.hidden=false;catalog.replaceChildren();let card=document.createElement('article');card.append(node('small','Демонстрационный кабинет · Ученик'),node('h1',title),node('p',sub));let actions=document.createElement('div');actions.className='actions';card.append(actions);catalog.append(card);return {card,actions}}
function homeDemo(){subject='';kind='';page=0;let {actions}=showPanel('Выбери предмет','Это пробные материалы, а не страницы печатного издания. Профиль семьи и личные данные здесь не используются.');for(let s of Object.keys(materials))actions.append(button(s,()=>{subject=s;typesDemo()}))}
function typesDemo(){let {actions}=showPanel(subject,'Какой материал открыть?');for(let k of Object.keys(materials[subject]))actions.append(button(k,()=>{kind=k;pagesDemo()}));actions.append(button('← К предметам',homeDemo))}
function pagesDemo(){let {actions}=showPanel(kind,subject+' · Две демонстрационные страницы');materials[subject][kind].forEach((_,i)=>actions.append(button('Страница '+(i+1),()=>{page=i;leafDemo()})));actions.append(button('← К материалам',typesDemo))}
function leafDemo(){let [title,task,hint,answer]=materials[subject][kind][page];let {card,actions}=showPanel(title,subject+' · '+kind+' · Демо-страница '+(page+1));card.insertBefore(node('h2','Задание 1'),actions);card.insertBefore(node('p',task),actions);for(let [label,txt] of [['Подсказка',hint],['Показать решение',answer]]){let det=document.createElement('details');det.append(node('summary',label),node('p',txt));card.insertBefore(det,actions)}actions.append(button('← Все страницы',pagesDemo),button(page?'Предыдущая страница':'Следующая страница',()=>{page=1-page;leafDemo()}))}
document.querySelector('#cab').addEventListener('click',homeDemo);
document.querySelector('#train').addEventListener('click',()=>{catalog.hidden=true;trainer.hidden=false;restart()});
window.addEventListener('pageshow',homeDemo);
homeDemo();
