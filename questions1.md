Html, css
1.	Какие препроцессоры вы использовали?
2.	В чем разница между class и id
3.	Что такое псевдоклассы в css?
4.	Селекторы дочерних элементов (body > div, body div)
5.	Что такое всплытие и погружение событий в DOM?
6.	Как остановить всплытие? (event.stopPropagation())

JavaScript
1.	Сравните ключевые слова var, let, const.
2.	В чем разница между map и forEach?
3.	Что такое замыкание в JavaScript?
4.	Что такое NaN? Какого типа это значение? ("Not A Number")
5.	Что такое промис и как его использовать?
6.	Как подождать массив промисов?
7.	Для чего предназначены методы setTimeout и setInterval?
8.	Что такое цикл событий (event loop) и как он работает?
9.	Что означает глубокая (deep) и поверхностная (shallow) копия объекта?
10.	Реализовать функцию, суммирующую все цифры числа. Учитывать отрицательное число. sumOfNumber(32) → 5. sumOfNumber(-123) → 6.

const sum =(dec)=> Math.abs(dec).toString().split('').reduce((s, it)=>s + parseInt(it), 0);
console.log(sum(123));

11.	Функция проверяет, является ли первая строка подпоследовательностью второй (нечеткий поиск — fuzzysearch или approximate string matching).  Нужно реализовать функцию с использованием только одного прохода по символам строки, без использования регулярных выражений
	
  fuzzysearch(‘abc’, ‘abcdefgh’)    // true
  fuzzysearch(‘abd’, ‘abcdefgh’)    // true
fuzzysearch(‘ach’, ‘abcdefgh’)    // true
  fuzzysearch(‘df’, ‘abcdefgh’)      // true
  fuzzysearch(‘aea’, ‘abcdefgh’)   // false
  fuzzysearch(‘fea’, ‘abcdefgh’)    // false

12.	Что будет выведено в консоль? 
console.log(1);
setTimeout(() => {
  console.log(2);
}, 0);

Promise.resolve()
  .then(() => {
    console.log(3);
  })
  .then(() => {
    console.log(4);
  });
console.log(5);
(1,5,3,4,2)

12.2.Что будет выведено в консоль?
let isLoading = true
fetch('https://api.com').then((result) => {
    isLoading = false
    console.log(result)
})
 
while (isLoading) {
    console.log('Loading')
}

13.	const arr = [1, 2, 3, [4, 5, 6, [7, 8, 9]]]; Нужно сделать функцию, которая бы делала этот массив плоским.

TypeScript
1.	Для чего нужен any?
2.	Что будет если не указывать тип при объявлении переменной?
3.	Как объявить унаследованный тип, при этом исключив реквизит родительского элемента? (Omit)
4.	Написать простейший дженерик интерфейс.
Interface Help<T> {
    field: T
}

React, Redux
1.	Для чего нужен React?
2.	Для чего нужены хуки useRef, useCallback, useMemo?
3.	Использовал ли пользовательские хуки, например usePrevios?
4.	Как бы ты сконструировал большую компоненту с множеством состояний?
5.	Что такое Virtual DOM?
6.	Каким способом можно передать данные для вложенных дочерних компонентов в React?
7.	Реализовать методы жизненного цикла классового компонента React.
8.	Зачем нужен Redux?
9.	Как избежать лишних ререндеров при изменении состояния в redux?
10.	Пользовался ли redux-toolkit?
11.	Что делает React.memo() ?
12.	Зачем нужны порталы? RactDOM.createPortal(child, container). Пример испольтзования.

Git, webpack
1.	Что позволяют делать команды cherry-pick, rebase?
2.	Чем merge отличается от rebase
3.	Для чего нужен вебпак?
4.	Какой ОС пользуешься?
